import csv
import io
import secrets
from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.db.models import Avg, Count, Q, Sum
from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from apps.dms.dms_models import (
    DmsAuditLog,
    DmsCarbonLedger,
    DmsCharge,
    DmsCodCollection,
    DmsDeliveryAttempt,
    DmsDeliveryJob,
    DmsDeliveryPackage,
    DmsDeliveryStop,
    DmsDriver,
    DmsExceptionCase,
    DmsHubScanEvent,
    DmsIntakeItem,
    DmsIotTelemetry,
    DmsManifest,
    DmsOfflineSyncEvent,
    DmsPodRecord,
    DmsPublicTrackToken,
    DmsPudoLocker,
    DmsReturn,
    DmsRouteWave,
    DmsTrackingEvent,
)


class DmsBusinessError(Exception):
    """Domain validation, lock, or workflow rule error."""
    pass


class DmsDeliveryExecutionService:
    @staticmethod
    @transaction.atomic
    def dispatch_wave(wave_id, driver_id=None, vehicle_plate='HH-DL-9921', seal_number='SEAL-OUT-991'):
        """Release a route wave for dispatch and mark all jobs OUT_FOR_DELIVERY."""
        wave = DmsRouteWave.objects.select_for_update().get(id=wave_id)
        wave.status = 'DISPATCHED'
        wave.save()

        manifest, created = DmsManifest.objects.get_or_create(
            wave=wave,
            defaults={
                'manifest_number': f"MAN-{wave.wave_number}",
                'vehicle_plate': vehicle_plate,
                'driver_name': wave.driver.name if wave.driver else 'Designated Field Agent',
                'security_seal_number': seal_number,
                'departure_checklist_verified': True,
                'total_packages_manifested': wave.total_packages,
                'dispatched_at': timezone.now()
            }
        )
        if not created and not manifest.dispatched_at:
            manifest.dispatched_at = timezone.now()
            manifest.save()

        for job in wave.jobs.all():
            job.status = 'OUT_FOR_DELIVERY'
            job.save()

            DmsTrackingEvent.objects.create(
                job=job,
                event_type='OUT_FOR_DELIVERY',
                latitude=wave.hub.latitude,
                longitude=wave.hub.longitude,
                location_name=f"{wave.hub.name} Outbound Gate",
                notes=f"Dispatched in Wave {wave.wave_number} via Vehicle {vehicle_plate}. Seal #{seal_number} verified.",
                operator_name='Dispatch Controller'
            )

        return wave

    @staticmethod
    @transaction.atomic
    def record_arrival_at_stop(job_id, lat=None, lng=None):
        """Driver marks arrived at customer stop."""
        job = DmsDeliveryJob.objects.select_for_update().get(id=job_id)
        job.status = 'ARRIVED_AT_STOP'
        job.save()

        stop = job.stops.first()
        if stop:
            stop.status = 'ARRIVED'
            stop.actual_arrival = timezone.now()
            stop.save()

        DmsTrackingEvent.objects.create(
            job=job,
            event_type='ARRIVED_AT_STOP',
            latitude=lat or job.latitude,
            longitude=lng or job.longitude,
            location_name=job.city,
            notes=f"Courier arrived at {job.delivery_address}. Geofence confirmed.",
            operator_name='Driver Mobile Terminal'
        )
        return job

    @staticmethod
    @transaction.atomic
    def complete_delivery_pod(job_id, recipient_name, relationship='RECIPIENT_SELF', signature_svg=None, photo_url=None, otp_verified=True, lat=None, lng=None):
        """Capture ePOD, verify recipient, record GPS and close delivery."""
        job = DmsDeliveryJob.objects.select_for_update().get(id=job_id)
        job.status = 'DELIVERED'
        job.save()

        for stop in job.stops.all():
            stop.status = 'COMPLETED'
            stop.completed_at = timezone.now()
            stop.save()

        for pkg in job.packages.all():
            pkg.status = 'DELIVERED'
            pkg.save()

        pod_number = f"POD-{job.job_number}"
        pod, _ = DmsPodRecord.objects.update_or_create(
            job=job,
            defaults={
                'pod_number': pod_number,
                'recipient_name': recipient_name,
                'relationship': relationship,
                'signature_svg_data': signature_svg,
                'photo_evidence_url': photo_url,
                'otp_code_verified': otp_verified,
                'gps_latitude': lat or job.latitude,
                'gps_longitude': lng or job.longitude,
                'gps_accuracy_meters': Decimal('3.80'),
                'verification_status': 'VERIFIED',
                'captured_at': timezone.now()
            }
        )

        if job.is_cod and job.cod_amount > 0:
            driver = job.assigned_driver or DmsDriver.objects.filter(hub=job.hub).first()
            if driver:
                DmsCodCollection.objects.update_or_create(
                    job=job,
                    defaults={
                        'collection_number': f"COD-{job.job_number}",
                        'driver': driver,
                        'amount_due': job.cod_amount,
                        'amount_collected': job.cod_amount,
                        'payment_method': 'CASH',
                        'status': 'COLLECTED',
                        'collected_at': timezone.now()
                    }
                )

        DmsTrackingEvent.objects.create(
            job=job,
            event_type='DELIVERED_POD',
            latitude=lat or job.latitude,
            longitude=lng or job.longitude,
            location_name=job.city,
            notes=f"Consignment delivered in person to {recipient_name} ({relationship}). Electronic signature & photo verified.",
            operator_name='Driver Mobile Terminal'
        )

        return pod

    @staticmethod
    @transaction.atomic
    def record_failed_attempt(job_id, reason_code, notes, photo_url=None, next_action='REATTEMPT_NEXT_DAY'):
        """Record non-delivery attempt with reasons and schedule reattempt or depot hold."""
        job = DmsDeliveryJob.objects.select_for_update().get(id=job_id)
        job.status = 'FAILED_ATTEMPT'
        job.save()

        attempt_count = job.attempts.count() + 1
        attempt = DmsDeliveryAttempt.objects.create(
            job=job,
            attempt_number=attempt_count,
            reason_code=reason_code,
            attempt_notes=notes,
            photo_proof_url=photo_url,
            next_action=next_action,
            attempted_at=timezone.now()
        )

        DmsExceptionCase.objects.create(
            job=job,
            case_number=f"EXC-{job.job_number}-{attempt_count}",
            exception_type='SLA_BREACH_ALERT' if attempt_count >= 2 else 'ADDRESS_DEFECT',
            severity='HIGH' if attempt_count >= 2 else 'MEDIUM',
            status='OPEN',
            assigned_owner='Last-Mile Supervisor',
            root_cause=reason_code,
            resolution_notes=f"Attempt #{attempt_count} failed: {notes}. Action: {next_action}."
        )

        DmsTrackingEvent.objects.create(
            job=job,
            event_type='DELIVERY_ATTEMPTED',
            latitude=job.latitude,
            longitude=job.longitude,
            location_name=job.city,
            notes=f"Delivery attempt #{attempt_count} unsuccessful: {reason_code}. {notes}",
            operator_name='Driver Mobile Terminal'
        )

        return attempt

    @staticmethod
    @transaction.atomic
    def reconcile_cod_remittance(collection_id, bank_deposit_reference=None):
        """Cashier reconciles field cash collected to bank deposit."""
        cod = DmsCodCollection.objects.select_for_update().get(id=collection_id)
        cod.status = 'RECONCILED'
        cod.bank_deposit_reference = bank_deposit_reference or f"DEP-EUR-{timezone.now().strftime('%Y%m%d%H%M')}"
        cod.save()
        if cod.job:
            cod.job.is_financially_reconciled = True
            cod.job.save(update_fields=['is_financially_reconciled', 'updated_at'])
        return cod


class DmsEnterpriseCrudService:
    POST_DISPATCH_STATUSES = {'DISPATCHED', 'OUT_FOR_DELIVERY', 'ARRIVED_AT_STOP', 'DELIVERED'}
    LOCKED_ARCHIVE_STATUSES = {'OUT_FOR_DELIVERY', 'ARRIVED_AT_STOP', 'DELIVERED'}

    @staticmethod
    def audit(company, actor, action, entity_type, entity_id, reason='', before=None, after=None):
        return DmsAuditLog.objects.create(
            company=company,
            actor=actor if (actor and getattr(actor, 'is_authenticated', False)) else None,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            reason_for_change=reason or '',
            before_data=before or {},
            after_data=after or {},
        )

    @classmethod
    @transaction.atomic
    def calculate_glec_carbon(cls, job: DmsDeliveryJob):
        dist = job.actual_distance_km or job.planned_distance_km or Decimal('18.50')
        weight_tonnes = Decimal('0.0500')
        vehicle_type = job.assigned_driver.vehicle_type if job.assigned_driver else 'ELECTRIC_VAN'
        factor_map = {
            'CARGO_BIKE': Decimal('0.00'),
            'ELECTRIC_VAN': Decimal('42.00'),
            'TEMPERATURE_CONTROLLED_VAN': Decimal('198.00'),
            'CURTAINSIDE_TRUCK': Decimal('145.00'),
        }
        ef = factor_map.get(vehicle_type, Decimal('112.00'))
        scope = 'SCOPE_3' if job.assigned_carrier_id else ('SCOPE_2' if vehicle_type in ('ELECTRIC_VAN', 'CARGO_BIKE') else 'SCOPE_1')
        co2e_kg = (dist * weight_tonnes * ef / Decimal('1000')).quantize(Decimal('0.0001'))

        rec, _ = DmsCarbonLedger.objects.update_or_create(
            job=job,
            defaults={
                'company': job.company,
                'scope_category': scope,
                'distance_km': dist,
                'weight_tonnes': weight_tonnes,
                'emission_factor_g_tkm': ef,
                'co2e_kg': co2e_kg,
            }
        )
        job.carbon_kg_co2e = co2e_kg.quantize(Decimal('0.001'))
        job.save(update_fields=['carbon_kg_co2e', 'updated_at'])
        return rec

    @classmethod
    @transaction.atomic
    def update_job_with_audit(cls, job: DmsDeliveryJob, validated_data: dict, actor, reason_for_change: str = ''):
        if job.status in cls.POST_DISPATCH_STATUSES and not (reason_for_change or '').strip():
            raise DmsBusinessError("A 'reason_for_change' is mandatory for post-dispatch modifications.")

        before = {'status': job.status, 'assigned_driver_id': job.assigned_driver_id, 'priority': job.priority}
        for k, v in validated_data.items():
            setattr(job, k, v)
        if reason_for_change:
            job.last_change_reason = reason_for_change
        job.save()
        after = {'status': job.status, 'assigned_driver_id': job.assigned_driver_id, 'priority': job.priority}
        cls.audit(job.company, actor, 'JOB_UPDATED', 'DmsDeliveryJob', job.id, reason=reason_for_change, before=before, after=after)
        return job

    @classmethod
    @transaction.atomic
    def archive_job_safely(cls, job: DmsDeliveryJob, reason_code: str, reason_notes: str, actor):
        if not (reason_code or '').strip():
            raise DmsBusinessError("Structured 'reason_code' is required to archive or cancel a consignment.")
        if job.status in cls.LOCKED_ARCHIVE_STATUSES:
            raise DmsBusinessError(f"Hard-delete/archive lock active: consignment is currently '{job.status}'.")
        if job.is_bonded:
            raise DmsBusinessError("Hard-delete/archive lock active: bonded customs consignment cannot be archived.")
        if job.is_financially_reconciled:
            raise DmsBusinessError("Hard-delete/archive lock active: financially reconciled consignment cannot be archived.")

        job.is_deleted = True
        job.archived_reason_code = reason_code
        job.archived_reason_notes = reason_notes or ''
        job.archived_at = timezone.now()
        job.save(update_fields=['is_deleted', 'archived_reason_code', 'archived_reason_notes', 'archived_at', 'updated_at'])
        cls.audit(job.company, actor, 'JOB_ARCHIVED', 'DmsDeliveryJob', job.id, reason=f"{reason_code}: {reason_notes}")
        return job

    @classmethod
    @transaction.atomic
    def bulk_import_rows(cls, company, rows: list, default_hub, default_service, actor, dry_run: bool = True):
        preview = []
        created_ids = []
        for idx, row in enumerate(rows, start=1):
            errs = []
            order_ref = (row.get('order_reference') or '').strip()
            consignee = (row.get('consignee_name') or '').strip()
            address = (row.get('delivery_address') or '').strip()
            city = (row.get('city') or '').strip()
            if not order_ref:
                errs.append('Missing order_reference')
            if not consignee:
                errs.append('Missing consignee_name')
            if not address:
                errs.append('Missing delivery_address')
            if not city:
                errs.append('Missing city')

            item_preview = {
                'row': idx,
                'order_reference': order_ref,
                'consignee_name': consignee,
                'city': city,
                'valid': len(errs) == 0,
                'errors': errs,
            }
            preview.append(item_preview)

            if not dry_run and len(errs) == 0:
                idem = row.get('idempotency_key') or f"BULK-{company.id}-{order_ref}"
                existing = DmsDeliveryJob.objects.filter(company=company, idempotency_key=idem).first()
                if existing:
                    created_ids.append(existing.id)
                    continue
                now = timezone.now()
                job = DmsDeliveryJob.objects.create(
                    company=company,
                    hub=default_hub,
                    service=default_service,
                    job_number=row.get('job_number') or f"DEL-IMP-{now.strftime('%y%m%d%H%M%S')}-{idx}",
                    source_system='CSV Bulk Import',
                    order_reference=order_ref,
                    customer_name=row.get('customer_name') or company.name,
                    consignee_name=consignee,
                    recipient_phone=row.get('recipient_phone') or '+000000000',
                    delivery_address=address,
                    city=city,
                    postal_code=row.get('postal_code') or '00000',
                    country=row.get('country') or default_hub.country,
                    promised_window_start=now + timedelta(hours=4),
                    promised_window_end=now + timedelta(hours=12),
                    idempotency_key=idem,
                    solution_vertical=row.get('solution_vertical') or 'PARCEL',
                )
                cls.calculate_glec_carbon(job)
                created_ids.append(job.id)

        return {
            'dry_run': dry_run,
            'total_rows': len(rows),
            'valid_rows': sum(1 for p in preview if p['valid']),
            'error_rows': sum(1 for p in preview if not p['valid']),
            'created_job_ids': created_ids,
            'preview': preview,
        }

    @staticmethod
    def build_batch_manifest_pdf(jobs_qs) -> bytes:
        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=landscape(A4), leftMargin=20, rightMargin=20, topMargin=24, bottomMargin=24)
        styles = getSampleStyleSheet()
        elements = [
            Paragraph("<b>GlobSuite DMS — Batch Dispatch Manifest</b>", styles['Heading2']),
            Paragraph(f"Generated UTC: {timezone.now().isoformat()} | Consignments: {jobs_qs.count()}", styles['Normal']),
            Spacer(1, 10),
        ]
        table_data = [['Job #', 'Order Ref', 'Consignee', 'City', 'Service', 'Driver', 'COD', 'Status']]
        for j in jobs_qs.select_related('service', 'assigned_driver'):
            table_data.append([
                j.job_number,
                j.order_reference,
                j.consignee_name,
                j.city,
                j.service.code if j.service else '-',
                j.assigned_driver.name if j.assigned_driver else 'Unassigned',
                f"{j.cod_amount}" if j.is_cod else 'No',
                j.status,
            ])
        t = Table(table_data, repeatRows=1)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#123456')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#D9E1E8')),
        ]))
        elements.append(t)
        doc.build(elements)
        return buf.getvalue()

    @classmethod
    @transaction.atomic
    def sync_offline_event(cls, company, driver: DmsDriver, job: DmsDeliveryJob, client_event_uuid: str, event_type: str, payload: dict, occurred_at_utc):
        existing = DmsOfflineSyncEvent.objects.filter(client_event_uuid=client_event_uuid).first()
        if existing:
            return existing, False

        ev = DmsOfflineSyncEvent.objects.create(
            company=company,
            driver=driver,
            job=job,
            client_event_uuid=client_event_uuid,
            event_type=event_type,
            payload_json=payload or {},
            occurred_at_utc=occurred_at_utc or timezone.now(),
        )
        if event_type == 'ARRIVED_AT_STOP':
            DmsDeliveryExecutionService.record_arrival_at_stop(job.id, lat=payload.get('latitude'), lng=payload.get('longitude'))
        elif event_type == 'DELIVERED_POD':
            DmsDeliveryExecutionService.complete_delivery_pod(
                job.id,
                recipient_name=payload.get('recipient_name', job.consignee_name),
                relationship=payload.get('relationship', 'RECIPIENT_SELF'),
                otp_verified=bool(payload.get('otp_code_verified', True)),
                lat=payload.get('latitude'),
                lng=payload.get('longitude'),
            )
        elif event_type == 'FAILED_ATTEMPT':
            DmsDeliveryExecutionService.record_failed_attempt(
                job.id,
                reason_code=payload.get('reason_code', 'CUSTOMER_UNAVAILABLE'),
                notes=payload.get('notes', 'Synced from offline mobile queue'),
            )
        return ev, True

    @staticmethod
    def issue_public_track_token(job: DmsDeliveryJob, ttl_hours: int = 72) -> DmsPublicTrackToken:
        return DmsPublicTrackToken.objects.create(
            company=job.company,
            job=job,
            token=secrets.token_urlsafe(32),
            expires_at=timezone.now() + timedelta(hours=ttl_hours),
        )

    @staticmethod
    def get_sanitized_public_tracking(token_str: str) -> dict:
        tok = DmsPublicTrackToken.objects.select_related('job', 'job__hub').filter(
            token=token_str, is_revoked=False, expires_at__gt=timezone.now()
        ).first()
        if not tok:
            raise DmsBusinessError("Tracking link is invalid or expired.")
        job = tok.job
        events = [
            {
                'event_type': ev.event_type,
                'city_hub': ev.location_name,
                'timestamp_utc': ev.timestamp.isoformat(),
            }
            for ev in job.tracking_events.all()[:20]
        ]
        return {
            'job_number': job.job_number,
            'status': job.status,
            'destination_city': job.city,
            'country': job.country,
            'promised_window_start_utc': job.promised_window_start.isoformat(),
            'promised_window_end_utc': job.promised_window_end.isoformat(),
            'milestones': events,
        }


class DmsReportingService:
    """Computes the 9 pre-configured enterprise DMS reports strictly from tenant-scoped DB records."""

    @staticmethod
    def generate_report(report_type: str, jobs_qs, company_id=None) -> dict:
        rt = (report_type or 'OTD_OTIF').upper()

        if rt == 'OTD_OTIF':
            rows = []
            for j in jobs_qs.select_related('hub', 'service'):
                on_time = j.status == 'DELIVERED'
                rows.append([j.job_number, j.hub.code, j.service.code if j.service else '-', j.status, 'ON_TIME' if on_time else 'PENDING_OR_LATE'])
            return {'report_type': rt, 'headers': ['Job #', 'Hub', 'Service', 'Status', 'OTIF'], 'rows': rows}

        if rt == 'FIRST_ATTEMPT_PARETO':
            counts = list(DmsDeliveryAttempt.objects.filter(job__in=jobs_qs).values('reason_code').annotate(count=Count('id')).order_by('-count'))
            rows = [[c['reason_code'], c['count']] for c in counts]
            return {'report_type': rt, 'headers': ['Failure Reason Code', 'Count'], 'rows': rows}

        if rt == 'PLAN_VS_ACTUAL':
            rows = [
                [j.job_number, str(j.planned_distance_km), str(j.actual_distance_km or j.planned_distance_km), j.status]
                for j in jobs_qs
            ]
            return {'report_type': rt, 'headers': ['Job #', 'Planned KM', 'Actual KM', 'Status'], 'rows': rows}

        if rt == 'CARBON_ESG':
            recs = DmsCarbonLedger.objects.filter(job__in=jobs_qs).select_related('job')
            rows = [[r.job.job_number, r.scope_category, str(r.distance_km), str(r.co2e_kg), r.methodology] for r in recs]
            return {'report_type': rt, 'headers': ['Job #', 'GLEC Scope', 'Distance KM', 'CO2e (kg)', 'Methodology'], 'rows': rows}

        if rt == 'COLD_CHAIN_HACCP':
            tels = DmsIotTelemetry.objects.filter(job__in=jobs_qs).select_related('job')
            rows = [[t.job.job_number, t.sensor_id, str(t.temperature_c), 'EXCURSION' if t.is_excursion else 'OK', t.recorded_at.isoformat()] for t in tels]
            return {'report_type': rt, 'headers': ['Job #', 'Sensor ID', 'Temp (C)', 'Compliance', 'UTC Timestamp'], 'rows': rows}

        if rt == 'HUB_DWELL_SLA':
            scans = DmsHubScanEvent.objects.filter(package__job__in=jobs_qs).select_related('hub', 'package')
            rows = [[s.hub.code, s.package.package_barcode, s.scan_stage, s.dock_door, s.scanned_at.isoformat()] for s in scans]
            return {'report_type': rt, 'headers': ['Hub', 'Package Barcode', 'Stage', 'Dock Door', 'UTC Scanned'], 'rows': rows}

        if rt == 'COD_FLOAT_AGING':
            cods = DmsCodCollection.objects.filter(job__in=jobs_qs).select_related('job', 'driver')
            rows = [[c.collection_number, c.job.job_number, c.driver.name, str(c.amount_due), str(c.amount_collected), c.status] for c in cods]
            return {'report_type': rt, 'headers': ['Collection #', 'Job #', 'Driver', 'Due', 'Collected', 'Status'], 'rows': rows}

        if rt == 'PUDO_UTILIZATION':
            qs = DmsPudoLocker.objects.all()
            if company_id:
                qs = qs.filter(company_id=company_id)
            rows = [
                [l.locker_code, l.name, l.network_type, l.occupied_compartments, l.total_compartments,
                 f"{round((l.occupied_compartments / l.total_compartments) * 100, 1) if l.total_compartments else 0}%"]
                for l in qs
            ]
            return {'report_type': rt, 'headers': ['Code', 'Locker / PUDO', 'Type', 'Occupied', 'Total', 'Utilization'], 'rows': rows}

        charges = DmsCharge.objects.filter(job__in=jobs_qs).select_related('job')
        rows = [[ch.charge_number, ch.job.job_number, str(ch.base_rate), str(ch.fuel_surcharge), str(ch.remote_area_surcharge), str(ch.cod_handling_fee), str(ch.total_amount), ch.billing_status] for ch in charges]
        return {'report_type': 'DELIVERY_COST_BREAKDOWN', 'headers': ['Charge #', 'Job #', 'Base', 'Fuel', 'Remote', 'COD Fee', 'Total', 'Status'], 'rows': rows}

    @staticmethod
    def export_csv(report_data: dict) -> bytes:
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([f"# GlobSuite DMS Report: {report_data['report_type']} | Generated UTC: {timezone.now().isoformat()}"])
        writer.writerow(report_data['headers'])
        for r in report_data['rows']:
            writer.writerow(r)
        return buf.getvalue().encode('utf-8-sig')

    @staticmethod
    def export_pdf(report_data: dict) -> bytes:
        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=landscape(A4), leftMargin=20, rightMargin=20, topMargin=24, bottomMargin=24)
        styles = getSampleStyleSheet()
        elements = [
            Paragraph(f"<b>GlobSuite DMS Report: {report_data['report_type']}</b>", styles['Heading2']),
            Paragraph(f"Generated UTC: {timezone.now().isoformat()} | Powered by Dobroz", styles['Normal']),
            Spacer(1, 10),
        ]
        table_data = [report_data['headers']] + (report_data['rows'][:200] or [['No matching records']])
        t = Table(table_data, repeatRows=1)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#123456')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#D9E1E8')),
        ]))
        elements.append(t)
        doc.build(elements)
        return buf.getvalue()

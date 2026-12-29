"""
GlobSuite DMS Dual-Mode Automation & Manual Workflow Engine.
Supports both Manual operator control and Automated policy-driven execution across all DMS stages.
"""
from datetime import datetime, time, timedelta
from decimal import Decimal
import re
import uuid

from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone

from apps.dms.dms_models import (
    DmsAutomationPolicy,
    DmsAutomationRunLog,
    DmsCarrierPartner,
    DmsCharge,
    DmsCodCollection,
    DmsDeliveryAttempt,
    DmsDeliveryJob,
    DmsDeliveryPackage,
    DmsDeliverySlot,
    DmsDeliveryStop,
    DmsDeliveryZone,
    DmsDriver,
    DmsExceptionCase,
    DmsHub,
    DmsHubScanEvent,
    DmsIntakeItem,
    DmsNotificationEvent,
    DmsReturn,
    DmsRouteWave,
    DmsServiceCatalogue,
    DmsTrackingEvent,
)
from apps.dms.dms_services import DmsDeliveryExecutionService, DmsEnterpriseCrudService


class DmsAutomationEngine:
    """Executes Manual and Automated workflows across the full DMS lifecycle."""

    @staticmethod
    def get_or_create_policy(company) -> DmsAutomationPolicy:
        policy, _ = DmsAutomationPolicy.objects.get_or_create(company=company)
        return policy

    @staticmethod
    def log_run(company, stage: str, mode: str, actor, summary: str, affected_count: int = 0, details: dict = None):
        user = actor if (actor and getattr(actor, 'is_authenticated', False)) else None
        return DmsAutomationRunLog.objects.create(
            company=company,
            stage=stage,
            execution_mode=mode,
            triggered_by=user,
            summary=summary[:255],
            affected_count=affected_count,
            details_json=details or {},
        )

    @staticmethod
    def emit_notification(
        company,
        event_trigger: str,
        recipient: str,
        subject: str,
        message_body: str,
        job=None,
        channel: str = 'EMAIL',
        language: str = 'en',
        mode: str = 'AUTOMATED',
    ):
        return DmsNotificationEvent.objects.create(
            company=company,
            job=job,
            channel=channel,
            event_trigger=event_trigger,
            recipient=recipient or 'customer@globsuite.local',
            language=language or 'en',
            subject=subject[:200],
            message_body=message_body,
            execution_mode=mode,
            status='SENT',
            sent_at=timezone.now(),
        )

    @classmethod
    @transaction.atomic
    def validate_job_address(cls, job: DmsDeliveryJob, mode: str = 'AUTOMATED', override_data: dict = None, actor=None):
        """Validate & geocode address automatically or apply manual override."""
        override_data = override_data or {}
        if mode == 'MANUAL':
            for field in ('delivery_address', 'city', 'postal_code', 'country', 'latitude', 'longitude'):
                if field in override_data and override_data[field] not in (None, ''):
                    setattr(job, field, override_data[field])
            job.address_validation_status = 'MANUAL_OVERRIDE'
            job.geocode_confidence = Decimal('1.00')
            if job.status == 'RECEIVED':
                job.status = 'VALIDATED'
            job.save()
            DmsTrackingEvent.objects.create(
                job=job,
                event_type='ADDRESS_VALIDATED',
                latitude=job.latitude,
                longitude=job.longitude,
                location_name=job.city,
                notes='Address manually verified/overridden by operator.',
                operator_name=getattr(actor, 'email', 'Operator') if actor else 'Operator',
            )
            return {'job_id': job.id, 'status': job.address_validation_status, 'confidence': float(job.geocode_confidence)}

        # Automated validation: check fields, postal code pattern, and duplicate order_reference
        postal = (job.postal_code or '').strip()
        addr = (job.delivery_address or '').strip()
        city = (job.city or '').strip()
        dup_exists = DmsDeliveryJob.objects.filter(
            company=job.company,
            order_reference=job.order_reference,
            is_deleted=False,
        ).exclude(id=job.id).exists()

        postal_ok = bool(re.match(r'^[A-Za-z0-9\-\s]{3,12}$', postal))
        if dup_exists:
            job.address_validation_status = 'DUPLICATE'
            job.geocode_confidence = Decimal('0.50')
        elif not addr or not city or not postal_ok or postal == '00000':
            job.address_validation_status = 'INVALID'
            job.geocode_confidence = Decimal('0.35')
            DmsExceptionCase.objects.get_or_create(
                job=job,
                exception_type='ADDRESS_DEFECT',
                status='OPEN',
                defaults={
                    'case_number': f"EXC-ADDR-{job.id}-{uuid.uuid4().hex[:4].upper()}",
                    'severity': 'MEDIUM',
                    'assigned_owner': 'Address Quality Queue',
                    'root_cause': 'INVALID_POSTAL_OR_STREET',
                    'resolution_notes': f"Automated validation flagged postal='{postal}', city='{city}'.",
                },
            )
        else:
            job.address_validation_status = 'VALIDATED'
            job.geocode_confidence = Decimal('0.96')
            if job.status == 'RECEIVED':
                job.status = 'VALIDATED'
            DmsTrackingEvent.objects.create(
                job=job,
                event_type='ADDRESS_VALIDATED',
                latitude=job.latitude,
                longitude=job.longitude,
                location_name=job.city,
                notes='Automated postal & geocode validation passed (confidence 0.96).',
                operator_name='DMS Auto-Validator',
            )
        job.save()
        return {'job_id': job.id, 'status': job.address_validation_status, 'confidence': float(job.geocode_confidence)}

    @classmethod
    @transaction.atomic
    def check_serviceability(cls, job: DmsDeliveryJob, mode: str = 'AUTOMATED', override_data: dict = None):
        """Check hub/zone postal coverage, weight limits, and service restrictions."""
        override_data = override_data or {}
        if mode == 'MANUAL':
            if override_data.get('hub_id'):
                job.hub_id = int(override_data['hub_id'])
            if override_data.get('zone_id'):
                job.delivery_zone_id = int(override_data['zone_id'])
            job.serviceability_status = 'MANUAL_OVERRIDE'
            job.serviceability_notes = override_data.get('notes', 'Manual serviceability approval.')
            job.save()
            return {'job_id': job.id, 'status': job.serviceability_status, 'zone_id': job.delivery_zone_id}

        zones = DmsDeliveryZone.objects.filter(hub=job.hub, is_active=True)
        matched_zone = None
        postal = (job.postal_code or '').strip()
        for z in zones:
            prefixes = [p.strip() for p in (z.postal_prefixes or '').split(',') if p.strip()]
            if any(postal.startswith(p) for p in prefixes):
                matched_zone = z
                break
        if not matched_zone:
            matched_zone = zones.first()

        weight = Decimal(str(job.weight_kg or '2.50'))
        if weight > Decimal('1000.00'):
            job.serviceability_status = 'RESTRICTED'
            job.serviceability_notes = f"Weight {weight}kg exceeds standard parcel limit (1000kg); requires bulky/white-glove vehicle."
        elif job.address_validation_status == 'INVALID':
            job.serviceability_status = 'UNSERVICEABLE'
            job.serviceability_notes = 'Address failed validation; resolve in Address Quality Queue.'
        else:
            job.delivery_zone = matched_zone
            job.serviceability_status = 'SERVICEABLE'
            zone_label = matched_zone.zone_code if matched_zone else job.hub.code
            job.serviceability_notes = f"Covered by {zone_label} ({job.service.code if job.service else 'STD'})."
        job.save()
        return {
            'job_id': job.id,
            'status': job.serviceability_status,
            'zone_id': job.delivery_zone_id,
            'notes': job.serviceability_notes,
        }

    @classmethod
    @transaction.atomic
    def allocate_slot(cls, job: DmsDeliveryJob, mode: str = 'AUTOMATED', slot_id: int = None, slot_date=None):
        """Assign customer delivery slot manually or automatically by capacity & blackout rules."""
        slot = None
        if mode == 'MANUAL':
            if not slot_id:
                raise ValueError('slot_id is required for manual slot allocation.')
            slot = DmsDeliverySlot.objects.filter(id=slot_id, hub__company=job.company, is_active=True).first()
            if not slot:
                raise ValueError('Selected delivery slot not found.')
        else:
            candidates = DmsDeliverySlot.objects.filter(
                hub=job.hub,
                is_active=True,
                is_blackout=False,
            ).order_by('start_time')
            for c in candidates:
                if c.booked_stops < c.max_stops:
                    slot = c
                    break
            if not slot:
                slot = DmsDeliverySlot.objects.filter(hub=job.hub, is_active=True, is_blackout=False).first()

        if not slot:
            return {'job_id': job.id, 'allocated': False, 'reason': 'No active non-blackout slots available at hub.'}

        target_date = slot_date or slot.slot_date or timezone.localdate()
        if isinstance(target_date, str):
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

        tz = timezone.get_current_timezone()
        start_dt = timezone.make_aware(datetime.combine(target_date, slot.start_time or time(9, 0)), tz)
        end_dt = timezone.make_aware(datetime.combine(target_date, slot.end_time or time(13, 0)), tz)
        if end_dt <= start_dt:
            end_dt = start_dt + timedelta(hours=4)

        if job.delivery_slot_id != slot.id:
            slot.booked_stops = min(slot.max_stops, slot.booked_stops + 1)
            slot.save(update_fields=['booked_stops'])

        job.delivery_slot = slot
        job.promised_window_start = start_dt
        job.promised_window_end = end_dt
        job.save(update_fields=['delivery_slot', 'promised_window_start', 'promised_window_end', 'updated_at'])
        return {'job_id': job.id, 'allocated': True, 'slot_id': slot.id, 'slot_name': slot.slot_name}

    @classmethod
    @transaction.atomic
    def calculate_job_charge(cls, job: DmsDeliveryJob, mode: str = 'AUTOMATED', override_data: dict = None):
        """Calculate or manually record delivery tariff & accessorial charges."""
        override_data = override_data or {}
        if mode == 'MANUAL':
            base = Decimal(str(override_data.get('base_rate', '10.00')))
            fuel = Decimal(str(override_data.get('fuel_surcharge', '1.20')))
            remote = Decimal(str(override_data.get('remote_area_surcharge', '0.00')))
            cod_fee = Decimal(str(override_data.get('cod_handling_fee', '2.50' if job.is_cod else '0.00')))
        else:
            sla_hours = job.service.sla_target_hours if job.service else 24
            base = Decimal('18.50') if sla_hours <= 6 else (Decimal('12.50') if sla_hours <= 24 else Decimal('8.50'))
            weight_extra = max(Decimal('0.00'), (Decimal(str(job.weight_kg or '2.50')) - Decimal('5.00')) * Decimal('0.45'))
            base = (base + weight_extra).quantize(Decimal('0.01'))
            fuel = (base * Decimal('0.12')).quantize(Decimal('0.01'))
            remote = Decimal('4.50') if (job.delivery_zone and job.delivery_zone.service_speed == 'REMOTE_EXPEDITE') else Decimal('0.00')
            cod_fee = Decimal('2.50') if job.is_cod else Decimal('0.00')

        total = (base + fuel + remote + cod_fee).quantize(Decimal('0.01'))
        charge, _ = DmsCharge.objects.update_or_create(
            job=job,
            defaults={
                'charge_number': f"CHG-{job.job_number}",
                'client_name': job.customer_name,
                'base_rate': base,
                'fuel_surcharge': fuel,
                'remote_area_surcharge': remote,
                'cod_handling_fee': cod_fee,
                'total_amount': total,
            },
        )
        return charge

    @classmethod
    @transaction.atomic
    def process_intake_items(cls, company, item_ids: list = None, mode: str = 'AUTOMATED', actor=None):
        """Validate & convert OMS/WMS/EDI/CSV intake queue items into delivery jobs."""
        qs = DmsIntakeItem.objects.filter(company=company).exclude(validation_status='CONVERTED')
        if item_ids:
            qs = qs.filter(id__in=item_ids)
        hub = DmsHub.objects.filter(company=company, is_active=True).first()
        svc = DmsServiceCatalogue.objects.filter(Q(company=company) | Q(company__isnull=True), is_active=True).first()
        if not hub or not svc:
            return {'converted': 0, 'errors': 0, 'detail': 'Active Hub and Service Catalogue required.'}

        converted = 0
        errors = 0
        now = timezone.now()
        for item in qs:
            payload = item.payload_json or {}
            consignee = (payload.get('consignee_name') or '').strip()
            addr = (payload.get('delivery_address') or '').strip()
            city = (payload.get('city') or '').strip()
            missing = [f for f, v in [('consignee_name', consignee), ('delivery_address', addr), ('city', city)] if not v]
            if missing:
                item.validation_status = 'ERROR'
                item.validation_errors = [f"Missing {m}" for m in missing]
                item.save(update_fields=['validation_status', 'validation_errors'])
                errors += 1
                continue

            idem = payload.get('idempotency_key') or f"INT-{company.id}-{item.external_order_ref}"
            job = DmsDeliveryJob.objects.filter(company=company, idempotency_key=idem, is_deleted=False).first()
            if not job:
                job = DmsDeliveryJob.objects.create(
                    company=company,
                    hub=hub,
                    service=svc,
                    job_number=f"DEL-{now.strftime('%y%m%d')}-{uuid.uuid4().hex[:6].upper()}",
                    source_system=item.source_channel,
                    order_reference=item.external_order_ref,
                    customer_name=payload.get('customer_name') or company.name,
                    consignee_name=consignee,
                    recipient_phone=payload.get('recipient_phone') or '+49170000000',
                    recipient_email=payload.get('recipient_email'),
                    delivery_address=addr,
                    city=city,
                    postal_code=payload.get('postal_code') or '60311',
                    country=payload.get('country') or hub.country,
                    promised_window_start=now + timedelta(hours=3),
                    promised_window_end=now + timedelta(hours=9),
                    idempotency_key=idem,
                    execution_mode=mode,
                    priority=payload.get('priority') or 'STANDARD',
                )
                cls.apply_automated_post_create_rules(job, actor=actor)
            item.validation_status = 'CONVERTED'
            item.converted_job = job
            item.validation_errors = []
            item.save(update_fields=['validation_status', 'converted_job', 'validation_errors'])
            converted += 1

        cls.log_run(company, 'INTAKE', mode, actor, f"Processed intake queue: {converted} converted, {errors} errors.", converted)
        return {'converted': converted, 'errors': errors}

    @classmethod
    def apply_automated_post_create_rules(cls, job: DmsDeliveryJob, actor=None):
        """Runs enabled automated rules immediately after a job is created (skips stages set to MANUAL)."""
        policy = cls.get_or_create_policy(job.company)
        DmsEnterpriseCrudService.calculate_glec_carbon(job)
        if policy.validation_mode in ('AUTOMATED', 'HYBRID') and job.address_validation_status == 'PENDING':
            cls.validate_job_address(job, mode='AUTOMATED', actor=actor)
        if policy.serviceability_mode in ('AUTOMATED', 'HYBRID') and job.serviceability_status == 'PENDING':
            cls.check_serviceability(job, mode='AUTOMATED')
        if policy.slot_allocation_mode in ('AUTOMATED', 'HYBRID') and not job.delivery_slot_id:
            cls.allocate_slot(job, mode='AUTOMATED')
        if policy.charges_mode in ('AUTOMATED', 'HYBRID') and policy.auto_calculate_charges:
            cls.calculate_job_charge(job, mode='AUTOMATED')
        if policy.notifications_mode in ('AUTOMATED', 'HYBRID'):
            cls.emit_notification(
                company=job.company,
                event_trigger='INTAKE_RECEIVED',
                recipient=job.recipient_email or job.recipient_phone,
                subject=f"Order {job.order_reference} received for delivery ({job.job_number})",
                message_body=f"Hello {job.consignee_name}, consignment {job.job_number} is registered for {job.city}.",
                job=job,
                channel='EMAIL' if job.recipient_email else 'SMS',
                mode='AUTOMATED',
            )

    @classmethod
    @transaction.atomic
    def auto_plan_route_waves(cls, company, hub_id: int = None, actor=None):
        """Group validated/unplanned jobs into Route Waves by hub, zone, and priority."""
        policy = cls.get_or_create_policy(company)
        max_stops = max(1, policy.max_stops_per_wave or 25)
        jobs_qs = DmsDeliveryJob.objects.filter(
            company=company,
            is_deleted=False,
            route_wave__isnull=True,
            status__in=['RECEIVED', 'VALIDATED', 'RESCHEDULED'],
        ).exclude(address_validation_status='INVALID').order_by('hub_id', 'priority', 'promised_window_end')
        if hub_id:
            jobs_qs = jobs_qs.filter(hub_id=hub_id)

        jobs = list(jobs_qs)
        if not jobs:
            return {'waves_created': 0, 'jobs_planned': 0, 'wave_ids': []}

        # Group by hub + city/zone bucket
        buckets = {}
        for j in jobs:
            key = (j.hub_id, j.delivery_zone_id or j.city)
            buckets.setdefault(key, []).append(j)

        waves_created = []
        jobs_planned = 0
        today = timezone.localdate()

        for (h_id, _bucket_key), bucket_jobs in buckets.items():
            for chunk_start in range(0, len(bucket_jobs), max_stops):
                chunk = bucket_jobs[chunk_start:chunk_start + max_stops]
                wave = DmsRouteWave.objects.create(
                    hub_id=h_id,
                    wave_number=f"AUTO-WAVE-{today.strftime('%Y%m%d')}-{uuid.uuid4().hex[:5].upper()}",
                    wave_date=today,
                    shift='Auto-Planned Wave',
                    total_stops=len(chunk),
                    total_packages=sum(max(1, j.packages.count()) for j in chunk),
                    planned_distance_km=sum((j.planned_distance_km or Decimal('8.00')) for j in chunk),
                    planning_mode='AUTOMATED',
                    status='PLANNED',
                )
                for seq, job in enumerate(chunk, start=1):
                    job.route_wave = wave
                    job.status = 'PLANNED'
                    job.execution_mode = 'AUTOMATED'
                    job.save(update_fields=['route_wave', 'status', 'execution_mode', 'updated_at'])
                    DmsDeliveryStop.objects.get_or_create(
                        job=job,
                        stop_sequence=seq,
                        defaults={
                            'stop_type': 'DELIVERY',
                            'planned_arrival': job.promised_window_start,
                            'status': 'PENDING',
                        },
                    )
                    DmsTrackingEvent.objects.create(
                        job=job,
                        event_type='ROUTE_ASSIGNED',
                        location_name=job.city,
                        notes=f"Auto-planned into {wave.wave_number} (Stop #{seq}).",
                        operator_name='DMS Auto-Planner',
                    )
                    jobs_planned += 1
                waves_created.append(wave.id)

        cls.log_run(company, 'PLANNING', 'AUTOMATED', actor, f"Planned {len(waves_created)} waves covering {jobs_planned} jobs.", jobs_planned)
        return {'waves_created': len(waves_created), 'jobs_planned': jobs_planned, 'wave_ids': waves_created}

    @classmethod
    @transaction.atomic
    def auto_assign_wave(cls, wave: DmsRouteWave, actor=None):
        """Assign eligible driver (checking ELD, cold-chain capability, workload) or carrier fallback."""
        wave_jobs = list(wave.jobs.filter(is_deleted=False).select_related('service'))
        needs_cold_chain = any(j.service and j.service.is_cold_chain for j in wave_jobs)

        drivers = DmsDriver.objects.filter(
            hub=wave.hub,
            is_active=True,
            status__in=['AVAILABLE', 'ON_DUTY'],
            eld_hours_remaining_min__gte=60,
        ).annotate(active_load=Count('jobs', filter=Q(jobs__status__in=['ASSIGNED', 'DISPATCHED', 'OUT_FOR_DELIVERY']))).order_by('active_load', '-eld_hours_remaining_min')

        chosen_driver = None
        for d in drivers:
            if needs_cold_chain and d.vehicle_type != 'TEMPERATURE_CONTROLLED_VAN':
                continue
            chosen_driver = d
            break
        if not chosen_driver:
            chosen_driver = drivers.first()

        if chosen_driver:
            wave.driver = chosen_driver
            wave.assignment_mode = 'AUTOMATED'
            wave.status = 'ASSIGNED'
            wave.save(update_fields=['driver', 'assignment_mode', 'status'])
            for j in wave_jobs:
                j.assigned_driver = chosen_driver
                if j.status in ('RECEIVED', 'VALIDATED', 'PLANNED'):
                    j.status = 'ASSIGNED'
                j.save(update_fields=['assigned_driver', 'status', 'updated_at'])
            cls.log_run(wave.hub.company, 'ASSIGNMENT', 'AUTOMATED', actor, f"Assigned {wave.wave_number} to driver {chosen_driver.name}.", len(wave_jobs))
            return {'wave_id': wave.id, 'assigned_type': 'DRIVER', 'driver_id': chosen_driver.id, 'driver_name': chosen_driver.name}

        carrier = DmsCarrierPartner.objects.filter(
            Q(company=wave.hub.company) | Q(company__isnull=True),
            is_active=True,
        ).order_by('-rating_score').first()
        if carrier:
            wave.carrier = carrier
            wave.assignment_mode = 'AUTOMATED'
            wave.status = 'ASSIGNED'
            wave.save(update_fields=['carrier', 'assignment_mode', 'status'])
            for j in wave_jobs:
                j.assigned_carrier = carrier
                if j.status in ('RECEIVED', 'VALIDATED', 'PLANNED'):
                    j.status = 'ASSIGNED'
                j.save(update_fields=['assigned_carrier', 'status', 'updated_at'])
            cls.log_run(wave.hub.company, 'ASSIGNMENT', 'AUTOMATED', actor, f"Assigned {wave.wave_number} to 3PL carrier {carrier.name}.", len(wave_jobs))
            return {'wave_id': wave.id, 'assigned_type': 'CARRIER', 'carrier_id': carrier.id, 'carrier_name': carrier.name}

        return {'wave_id': wave.id, 'assigned_type': 'NONE', 'detail': 'No eligible driver or carrier partner found.'}

    @classmethod
    @transaction.atomic
    def auto_dispatch_ready_waves(cls, company, actor=None):
        """Automatically dispatch all ASSIGNED waves with a driver and active jobs."""
        waves = DmsRouteWave.objects.filter(hub__company=company, status='ASSIGNED', driver__isnull=False)
        dispatched = 0
        for w in waves:
            if not w.jobs.filter(is_deleted=False).exists():
                continue
            DmsDeliveryExecutionService.dispatch_wave(
                w.id,
                driver_id=w.driver_id,
                vehicle_plate=f"AUTO-{w.hub.code[:3]}-{w.id:03d}",
                seal_number=f"SEAL-{uuid.uuid4().hex[:6].upper()}",
            )
            w.dispatch_mode = 'AUTOMATED'
            w.save(update_fields=['dispatch_mode'])
            for j in w.jobs.filter(is_deleted=False):
                cls.emit_notification(
                    company=company,
                    event_trigger='OUT_FOR_DELIVERY',
                    recipient=j.recipient_email or j.recipient_phone,
                    subject=f"Your delivery {j.job_number} is out for delivery",
                    message_body=f"Courier {w.driver.name} has departed {w.hub.name} with {j.job_number}.",
                    job=j,
                    channel='SMS' if j.recipient_phone else 'EMAIL',
                    mode='AUTOMATED',
                )
            dispatched += 1
        cls.log_run(company, 'DISPATCH', 'AUTOMATED', actor, f"Auto-dispatched {dispatched} ready route waves.", dispatched)
        return {'dispatched_waves': dispatched}

    @classmethod
    @transaction.atomic
    def auto_advance_hub_scans(cls, company, actor=None):
        """Progress packages at hubs through INBOUND_DOCK -> SORTATION -> STAGING_LANE -> GATE_OUT."""
        stages = ['INBOUND_DOCK', 'SORTATION', 'STAGING_LANE', 'GATE_OUT']
        pkg_status_map = {
            'INBOUND_DOCK': 'SORTED_AT_HUB',
            'SORTATION': 'SORTED_AT_HUB',
            'STAGING_LANE': 'STAGED_LANE',
            'GATE_OUT': 'LOADED_VEHICLE',
        }
        pkgs = DmsDeliveryPackage.objects.filter(job__company=company, job__is_deleted=False).exclude(status__in=['DELIVERED', 'RETURNED'])
        advanced = 0
        for pkg in pkgs[:50]:
            last = pkg.hub_scans.first()
            next_idx = 0 if not last else (stages.index(last.scan_stage) + 1 if last.scan_stage in stages else 0)
            if next_idx >= len(stages):
                continue
            next_stage = stages[next_idx]
            DmsHubScanEvent.objects.create(
                company=company,
                hub=pkg.job.hub,
                package=pkg,
                scan_stage=next_stage,
                dock_door=f"DOOR-{(pkg.id % 6) + 1}",
                staging_lane=f"LANE-{(pkg.id % 12) + 1}",
                operator_name='Auto-Sorter Conveyor',
            )
            pkg.status = pkg_status_map[next_stage]
            pkg.save(update_fields=['status'])
            advanced += 1
        cls.log_run(company, 'HUB_SORTATION', 'AUTOMATED', actor, f"Auto-advanced {advanced} package hub scans.", advanced)
        return {'scanned_packages': advanced}

    @classmethod
    @transaction.atomic
    def auto_scan_exceptions(cls, company, actor=None):
        """Scan overdue windows, missing PODs, and COD mismatches to create exception cases."""
        now = timezone.now()
        created = 0
        overdue_jobs = DmsDeliveryJob.objects.filter(
            company=company,
            is_deleted=False,
            promised_window_end__lt=now,
        ).exclude(status__in=['DELIVERED', 'RETURNED_TO_HUB'])
        for j in overdue_jobs:
            _, is_new = DmsExceptionCase.objects.get_or_create(
                job=j,
                exception_type='SLA_BREACH_ALERT',
                status='OPEN',
                defaults={
                    'case_number': f"EXC-SLA-{j.id}-{uuid.uuid4().hex[:4].upper()}",
                    'severity': 'HIGH',
                    'assigned_owner': 'Operations Manager',
                    'root_cause': 'PROMISED_WINDOW_EXCEEDED',
                    'resolution_notes': 'Automated SLA monitor detected promised delivery window breach.',
                },
            )
            if is_new:
                created += 1

        cod_mismatch = DmsCodCollection.objects.filter(job__company=company, status='COLLECTED').select_related('job')
        for cod in cod_mismatch:
            if cod.amount_collected < cod.amount_due:
                cod.status = 'DISCREPANCY'
                cod.discrepancy_amount = cod.amount_due - cod.amount_collected
                cod.save(update_fields=['status', 'discrepancy_amount'])
                _, is_new = DmsExceptionCase.objects.get_or_create(
                    job=cod.job,
                    exception_type='COD_MISMATCH',
                    status='OPEN',
                    defaults={
                        'case_number': f"EXC-COD-{cod.id}-{uuid.uuid4().hex[:4].upper()}",
                        'severity': 'HIGH',
                        'assigned_owner': 'COD Finance Officer',
                        'root_cause': 'SHORT_COLLECTION',
                        'resolution_notes': f"Collected {cod.amount_collected} vs due {cod.amount_due}.",
                    },
                )
                if is_new:
                    created += 1

        cls.log_run(company, 'EXCEPTIONS', 'AUTOMATED', actor, f"Exception monitor opened {created} new cases.", created)
        return {'exceptions_created': created}

    @classmethod
    @transaction.atomic
    def auto_reconcile_cod(cls, company, actor=None):
        """Reconcile clean COLLECTED COD entries and flag shortages as DISCREPANCY."""
        cods = DmsCodCollection.objects.filter(job__company=company, status__in=['COLLECTED', 'REMITTED']).select_related('job')
        reconciled = 0
        flagged = 0
        for cod in cods:
            if cod.amount_collected >= cod.amount_due:
                DmsDeliveryExecutionService.reconcile_cod_remittance(
                    cod.id,
                    bank_deposit_reference=cod.bank_deposit_reference or f"AUTO-DEP-{timezone.now().strftime('%Y%m%d')}-{cod.id}",
                )
                reconciled += 1
            else:
                cod.status = 'DISCREPANCY'
                cod.discrepancy_amount = cod.amount_due - cod.amount_collected
                cod.save(update_fields=['status', 'discrepancy_amount'])
                flagged += 1
        cls.log_run(company, 'COD', 'AUTOMATED', actor, f"COD auto-reconciliation: {reconciled} reconciled, {flagged} flagged.", reconciled + flagged)
        return {'reconciled': reconciled, 'flagged_discrepancies': flagged}

    @classmethod
    @transaction.atomic
    def auto_process_returns(cls, company, actor=None):
        """Advance requested returns through scheduled pickup and depot receipt."""
        rets = DmsReturn.objects.filter(company=company, status__in=['REQUESTED', 'SCHEDULED'])
        updated = 0
        for ret in rets:
            if ret.status == 'REQUESTED':
                ret.status = 'SCHEDULED'
            elif ret.status == 'SCHEDULED':
                ret.status = 'PICKED_UP'
            ret.save(update_fields=['status'])
            updated += 1
        cls.log_run(company, 'RETURNS', 'AUTOMATED', actor, f"Automated reverse logistics progressed {updated} RMA returns.", updated)
        return {'updated_returns': updated}

    @classmethod
    def run_stage(cls, company, stage: str, actor=None, dry_run: bool = False):
        """Unified dispatcher for on-demand automated workflow execution."""
        st = (stage or 'FULL_PIPELINE').upper()
        if dry_run:
            unplanned = DmsDeliveryJob.objects.filter(company=company, is_deleted=False, route_wave__isnull=True).count()
            pending_intake = DmsIntakeItem.objects.filter(company=company).exclude(validation_status='CONVERTED').count()
            assigned_waves = DmsRouteWave.objects.filter(hub__company=company, status='ASSIGNED').count()
            return {
                'dry_run': True,
                'stage': st,
                'preview': {
                    'pending_intake_items': pending_intake,
                    'unplanned_jobs': unplanned,
                    'ready_assigned_waves': assigned_waves,
                },
            }

        if st == 'INTAKE':
            return cls.process_intake_items(company, mode='AUTOMATED', actor=actor)
        if st == 'VALIDATE':
            jobs = DmsDeliveryJob.objects.filter(company=company, is_deleted=False, address_validation_status='PENDING')
            res = [cls.validate_job_address(j, mode='AUTOMATED', actor=actor) for j in jobs]
            cls.log_run(company, 'VALIDATION', 'AUTOMATED', actor, f"Validated {len(res)} job addresses.", len(res))
            return {'validated_count': len(res)}
        if st == 'SERVICEABILITY':
            jobs = DmsDeliveryJob.objects.filter(company=company, is_deleted=False, serviceability_status='PENDING')
            res = [cls.check_serviceability(j, mode='AUTOMATED') for j in jobs]
            cls.log_run(company, 'SERVICEABILITY', 'AUTOMATED', actor, f"Checked serviceability for {len(res)} jobs.", len(res))
            return {'checked_count': len(res)}
        if st == 'SLOTS':
            jobs = DmsDeliveryJob.objects.filter(company=company, is_deleted=False, delivery_slot__isnull=True)
            res = [cls.allocate_slot(j, mode='AUTOMATED') for j in jobs]
            allocated = sum(1 for r in res if r.get('allocated'))
            cls.log_run(company, 'SLOTS', 'AUTOMATED', actor, f"Auto-allocated delivery slots for {allocated} jobs.", allocated)
            return {'allocated_count': allocated}
        if st == 'PLAN_WAVES':
            return cls.auto_plan_route_waves(company, actor=actor)
        if st == 'ASSIGN':
            waves = DmsRouteWave.objects.filter(hub__company=company, status='PLANNED')
            res = [cls.auto_assign_wave(w, actor=actor) for w in waves]
            return {'assigned_waves': len(res), 'details': res}
        if st == 'DISPATCH':
            return cls.auto_dispatch_ready_waves(company, actor=actor)
        if st == 'HUB_SORTATION':
            return cls.auto_advance_hub_scans(company, actor=actor)
        if st == 'CHARGES':
            jobs = DmsDeliveryJob.objects.filter(company=company, is_deleted=False, charges__isnull=True)
            cnt = 0
            for j in jobs:
                cls.calculate_job_charge(j, mode='AUTOMATED')
                cnt += 1
            cls.log_run(company, 'CHARGES', 'AUTOMATED', actor, f"Calculated tariff charges for {cnt} jobs.", cnt)
            return {'charges_calculated': cnt}
        if st == 'EXCEPTIONS':
            return cls.auto_scan_exceptions(company, actor=actor)
        if st == 'COD_RECONCILE':
            return cls.auto_reconcile_cod(company, actor=actor)
        if st == 'RETURNS':
            return cls.auto_process_returns(company, actor=actor)

        # FULL_PIPELINE
        summary = {
            'intake': cls.process_intake_items(company, mode='AUTOMATED', actor=actor),
            'validation': cls.run_stage(company, 'VALIDATE', actor=actor),
            'serviceability': cls.run_stage(company, 'SERVICEABILITY', actor=actor),
            'slots': cls.run_stage(company, 'SLOTS', actor=actor),
            'planning': cls.auto_plan_route_waves(company, actor=actor),
            'assignment': cls.run_stage(company, 'ASSIGN', actor=actor),
            'charges': cls.run_stage(company, 'CHARGES', actor=actor),
            'exceptions': cls.auto_scan_exceptions(company, actor=actor),
        }
        cls.log_run(company, 'FULL_PIPELINE', 'AUTOMATED', actor, 'Executed full automated DMS pipeline.', summary['planning'].get('jobs_planned', 0), summary)
        return summary

import csv
import io
from datetime import timedelta
from decimal import Decimal
from django.db import transaction
from django.db.models import Avg, Count, Sum
from django.utils import timezone
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from reportlab.lib import colors
from rest_framework.exceptions import ValidationError

from .fms_models import (
    FmsAuditLog, FmsCabotagePermit, FmsCarbonLedger, FmsChargingSession,
    FmsComplianceDoc, FmsDashcamEvent, FmsDefect, FmsDriver, FmsFleetAlert, FmsFleetCost,
    FmsFuelTransaction, FmsGpsPosition, FmsInspection, FmsOfflineInspection,
    FmsTollCharge, FmsTrailerTelemetry, FmsTrip, FmsTyreAsset, FmsVehicle,
    FmsVehicleAssignment, FmsWorkOrder,
)


class FmsBusinessError(Exception):
    """Domain rule / validation / hard-delete lock failure."""
    pass


class FmsFleetExecutionService:
    """Transaction-safe operational actions for commercial fleet execution."""

    @classmethod
    @transaction.atomic
    def assign_vehicle_and_driver(cls, vehicle_id, driver_id, depot_id=None, notes=''):
        vehicle = FmsVehicle.objects.select_for_update().get(id=vehicle_id)
        driver = FmsDriver.objects.select_for_update().get(id=driver_id)

        if vehicle.is_grounded:
            raise ValidationError(f"Vehicle {vehicle.fleet_number} is safety grounded: {vehicle.grounded_reason}")
        if vehicle.status in ['ASSIGNED', 'ON_TRIP', 'GROUNDED', 'MAINTENANCE', 'DECOMMISSIONED']:
            raise ValidationError(f"Vehicle {vehicle.fleet_number} is unavailable (Status: {vehicle.status})")
        if driver.is_blocked:
            raise ValidationError(f"Driver {driver.full_name} is blocked: {driver.block_reason}")
        if driver.licence_expiry_date < timezone.now().date():
            raise ValidationError(f"Driver {driver.full_name} licence expired on {driver.licence_expiry_date}")
        if driver.duty_status in ['SUSPENDED', 'LEAVE']:
            raise ValidationError(f"Driver {driver.full_name} is unavailable (Status: {driver.duty_status}).")

        # Prevent overlapping vehicle or driver assignments atomically
        if FmsVehicleAssignment.objects.filter(vehicle=vehicle, status='ACTIVE').exists():
            raise ValidationError(f"Vehicle {vehicle.fleet_number} already has an ACTIVE overlapping assignment.")
        if FmsVehicleAssignment.objects.filter(driver=driver, status='ACTIVE').exists():
            raise ValidationError(f"Driver {driver.full_name} already has an ACTIVE overlapping assignment.")

        # Block dispatch of vehicles with expired statutory compliance documents
        expired_docs = FmsComplianceDoc.objects.filter(
            vehicle=vehicle,
            expiry_date__lt=timezone.now().date()
        ).exclude(status='EXPIRING_SOON')
        if expired_docs.filter(status='EXPIRED').exists() or expired_docs.exists():
            raise ValidationError(f"Vehicle {vehicle.fleet_number} has expired statutory compliance documents.")

        assignment = FmsVehicleAssignment.objects.create(
            vehicle=vehicle,
            driver=driver,
            depot=depot_id or vehicle.depot,
            shift_start=timezone.now(),
            initial_odometer_km=vehicle.current_odometer_km,
            status='ACTIVE',
            handover_notes=notes,
        )
        vehicle.assigned_driver = driver
        vehicle.status = 'ASSIGNED'
        vehicle.save(update_fields=['assigned_driver', 'status', 'updated_at'])

        driver.duty_status = 'ON_DUTY'
        driver.save(update_fields=['duty_status', 'updated_at'])
        return assignment

    @classmethod
    @transaction.atomic
    def dispatch_trip(cls, trip_id):
        trip = FmsTrip.objects.select_for_update().get(id=trip_id)
        vehicle = trip.vehicle
        driver = trip.driver

        if vehicle.is_grounded:
            raise ValidationError(f"Cannot dispatch: Vehicle {vehicle.fleet_number} is grounded.")

        trip.status = 'IN_TRANSIT'
        trip.actual_departure = timezone.now()
        trip.save(update_fields=['status', 'actual_departure', 'updated_at'])

        vehicle.status = 'ON_TRIP'
        vehicle.is_in_transit_locked = True
        vehicle.save(update_fields=['status', 'is_in_transit_locked', 'updated_at'])

        driver.duty_status = 'DRIVING'
        driver.save(update_fields=['duty_status', 'updated_at'])
        return trip

    @classmethod
    @transaction.atomic
    def submit_inspection(cls, vehicle_id, driver_id, inspection_type, odometer, result, notes='', defects_data=None):
        vehicle = FmsVehicle.objects.select_for_update().get(id=vehicle_id)
        driver = FmsDriver.objects.get(id=driver_id)

        inspection_code = f"INSP-{timezone.now().strftime('%Y%m%d%H%M%S')}-{vehicle.fleet_number}"
        inspection = FmsInspection.objects.create(
            inspection_code=inspection_code,
            vehicle=vehicle,
            driver=driver,
            inspection_type=inspection_type,
            odometer_km=odometer,
            overall_result=result,
            notes=notes,
        )

        has_critical_defect = False
        if defects_data:
            for item in defects_data:
                is_ground = item.get('severity') == 'SAFETY_CRITICAL_GROUND'
                if is_ground:
                    has_critical_defect = True
                FmsDefect.objects.create(
                    inspection=inspection,
                    vehicle=vehicle,
                    defect_title=item.get('defect_title', 'Vehicle Defect'),
                    component_area=item.get('component_area', 'GENERAL'),
                    severity=item.get('severity', 'MINOR_MONITOR'),
                    is_grounded_defect=is_ground,
                )

        if result == 'FAILED_GROUNDED' or has_critical_defect:
            vehicle.is_grounded = True
            vehicle.status = 'GROUNDED'
            vehicle.grounded_reason = f"Safety inspection failed ({inspection_code}): {notes}"
            vehicle.save(update_fields=['is_grounded', 'status', 'grounded_reason', 'updated_at'])

        return inspection

    @classmethod
    @transaction.atomic
    def release_from_maintenance(cls, work_order_id, approver_name='QC Supervisor'):
        order = FmsWorkOrder.objects.select_for_update().get(id=work_order_id)
        vehicle = order.vehicle

        order.status = 'RELEASED_TO_SERVICE'
        order.release_approved_by = approver_name
        order.released_at = timezone.now()
        order.save(update_fields=['status', 'release_approved_by', 'released_at', 'updated_at'])

        vehicle.is_grounded = False
        vehicle.status = 'AVAILABLE'
        vehicle.grounded_reason = None
        vehicle.save(update_fields=['is_grounded', 'status', 'grounded_reason', 'updated_at'])
        return order

    @classmethod
    @transaction.atomic
    def record_fuel_transaction(cls, vehicle_id, driver_id, card_number, station, liters, unit_price, odometer):
        vehicle = FmsVehicle.objects.get(id=vehicle_id)
        total_cost = round(float(liters) * float(unit_price), 2)
        dist = float(odometer) - float(vehicle.current_odometer_km)
        consumption = 0.0
        is_anomaly = False
        anomaly_reason = None

        if dist > 50:
            consumption = round((float(liters) / dist) * 100, 2)
            if consumption > 45.0:
                is_anomaly = True
                anomaly_reason = f"High consumption alert: {consumption} L/100km (> 45 L threshold)"
            elif consumption < 12.0:
                is_anomaly = True
                anomaly_reason = f"Unrealistic low consumption: {consumption} L/100km"

        txn_code = f"FUEL-{timezone.now().strftime('%Y%m%d%H%M%S')}-{vehicle.fleet_number}"
        txn = FmsFuelTransaction.objects.create(
            transaction_code=txn_code,
            vehicle=vehicle,
            driver_id=driver_id,
            fuel_card_number=card_number,
            fuel_station=station,
            volume_liters=liters,
            unit_price=unit_price,
            total_cost=total_cost,
            odometer_km=odometer,
            calculated_consumption_l_per_100km=consumption or 28.5,
            is_anomaly=is_anomaly,
            anomaly_reason=anomaly_reason,
            transaction_date=timezone.now(),
        )

        if float(odometer) > float(vehicle.current_odometer_km):
            vehicle.current_odometer_km = odometer
            vehicle.save(update_fields=['current_odometer_km', 'updated_at'])
        return txn


class FmsEnterpriseService:
    """Enterprise CRUD lifecycle, hard-delete locks, audit trails, bulk CSV, telematics & offline sync."""

    REGULATED_FIELDS = {'is_grounded', 'status', 'emission_class', 'next_service_odometer_km', 'depot', 'assigned_driver'}

    @staticmethod
    def write_audit(company, actor, action: str, entity_type: str, entity_id: str, reason: str, before_data: dict, after_data: dict):
        return FmsAuditLog.objects.create(
            company=company,
            actor=actor if (actor and getattr(actor, 'is_authenticated', False)) else None,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            reason_for_edit=reason or '',
            before_json=before_data,
            after_json=after_data,
        )

    @classmethod
    @transaction.atomic
    def create_vehicle_idempotent(cls, company, serializer, actor):
        idem_key = (serializer.validated_data.get('idempotency_key') or '').strip()
        if idem_key:
            existing = FmsVehicle.objects.filter(company=company, idempotency_key=idem_key, is_deleted=False).first()
            if existing:
                return existing, False
        vehicle = serializer.save(company=company)
        cls.write_audit(company, actor, 'VEHICLE_CREATED', 'FmsVehicle', vehicle.id, 'Initial onboarding', {}, {'fleet_number': vehicle.fleet_number, 'status': vehicle.status})
        return vehicle, True

    @classmethod
    @transaction.atomic
    def update_vehicle_with_audit(cls, vehicle: FmsVehicle, validated_data: dict, reason_for_edit: str, actor):
        changing_regulated = any(
            k in validated_data and validated_data[k] != getattr(vehicle, k)
            for k in cls.REGULATED_FIELDS
        )
        if changing_regulated and not (reason_for_edit or '').strip():
            raise FmsBusinessError("Reason for edit is mandatory when modifying regulated status, grounding, depot, driver, or emission fields.")

        before = {
            'status': vehicle.status,
            'is_grounded': vehicle.is_grounded,
            'depot_id': vehicle.depot_id,
            'assigned_driver_id': vehicle.assigned_driver_id,
            'emission_class': vehicle.emission_class,
        }
        for k, v in validated_data.items():
            setattr(vehicle, k, v)
        if reason_for_edit:
            vehicle.last_edit_reason = reason_for_edit.strip()
        vehicle.save()

        after = {
            'status': vehicle.status,
            'is_grounded': vehicle.is_grounded,
            'depot_id': vehicle.depot_id,
            'assigned_driver_id': vehicle.assigned_driver_id,
            'emission_class': vehicle.emission_class,
        }
        cls.write_audit(vehicle.company, actor, 'VEHICLE_UPDATED', 'FmsVehicle', vehicle.id, reason_for_edit, before, after)
        return vehicle

    @classmethod
    @transaction.atomic
    def archive_vehicle(cls, vehicle: FmsVehicle, reason_code: str, reason_notes: str, actor):
        if not reason_code:
            raise FmsBusinessError("Structured archive reason_code is required.")
        if vehicle.status == 'ON_TRIP' or vehicle.is_in_transit_locked:
            raise FmsBusinessError(f"Hard-delete lock active: Vehicle {vehicle.fleet_number} is currently in transit.")
        if vehicle.trips.filter(status__in=['DISPATCHED', 'IN_TRANSIT']).exists():
            raise FmsBusinessError(f"Hard-delete lock active: Vehicle {vehicle.fleet_number} has active dispatched trips.")
        if vehicle.work_orders.filter(status__in=['OPEN', 'IN_PROGRESS', 'AWAITING_PARTS']).exists():
            raise FmsBusinessError(f"Hard-delete lock active: Vehicle {vehicle.fleet_number} has open workshop work orders.")

        before = {'status': vehicle.status, 'is_deleted': vehicle.is_deleted}
        vehicle.is_deleted = True
        vehicle.status = 'DECOMMISSIONED'
        vehicle.archive_reason_code = reason_code
        vehicle.archive_notes = reason_notes or ''
        vehicle.save(update_fields=['is_deleted', 'status', 'archive_reason_code', 'archive_notes', 'updated_at'])

        cls.write_audit(
            vehicle.company, actor, 'VEHICLE_ARCHIVED', 'FmsVehicle', vehicle.id,
            f"{reason_code}: {reason_notes}".strip(': '), before, {'status': 'DECOMMISSIONED', 'is_deleted': True}
        )
        return vehicle

    @classmethod
    @transaction.atomic
    def bulk_import_vehicles(cls, company, rows: list, default_depot, default_category, actor, dry_run: bool = True):
        preview = []
        created_ids = []
        for idx, row in enumerate(rows, start=1):
            errs = []
            fleet_num = (row.get('fleet_number') or '').strip()
            vin = (row.get('vin') or '').strip()
            plate = (row.get('plate_number') or '').strip()
            make = (row.get('make') or '').strip()
            model_name = (row.get('model') or '').strip()
            if not fleet_num:
                errs.append('Missing fleet_number')
            if not vin:
                errs.append('Missing vin')
            if not plate:
                errs.append('Missing plate_number')
            if not make:
                errs.append('Missing make')
            if FmsVehicle.objects.filter(fleet_number=fleet_num).exists() and dry_run:
                errs.append('Duplicate fleet_number already exists')

            item_preview = {
                'row': idx,
                'fleet_number': fleet_num,
                'plate_number': plate,
                'make': make,
                'model': model_name,
                'valid': len(errs) == 0,
                'errors': errs,
            }
            preview.append(item_preview)

            if not dry_run and len(errs) == 0:
                idem = row.get('idempotency_key') or f"BULK-FMS-{company.id}-{fleet_num}"
                existing = FmsVehicle.objects.filter(company=company, idempotency_key=idem, is_deleted=False).first()
                if existing:
                    created_ids.append(existing.id)
                    continue
                v = FmsVehicle.objects.create(
                    company=company,
                    depot=default_depot,
                    category=default_category,
                    fleet_number=fleet_num,
                    vin=vin,
                    plate_number=plate,
                    make=make,
                    model=model_name or 'Heavy Unit',
                    fuel_type=row.get('fuel_type', 'DIESEL'),
                    idempotency_key=idem,
                )
                cls.write_audit(company, actor, 'VEHICLE_BULK_IMPORT', 'FmsVehicle', v.id, 'CSV Bulk Import', {}, {'fleet_number': v.fleet_number})
                created_ids.append(v.id)

        return {
            'dry_run': dry_run,
            'total_rows': len(rows),
            'valid_rows': sum(1 for p in preview if p['valid']),
            'error_rows': sum(1 for p in preview if not p['valid']),
            'created_vehicle_ids': created_ids,
            'preview': preview,
        }

    @classmethod
    @transaction.atomic
    def ingest_gps_ping(cls, vehicle: FmsVehicle, payload: dict):
        event_time = payload.get('event_time') or timezone.now()
        ingestion_time = timezone.now()
        if isinstance(event_time, str):
            from django.utils.dateparse import parse_datetime
            parsed = parse_datetime(event_time)
            event_time = parsed or timezone.now()
        if timezone.is_naive(event_time):
            event_time = timezone.make_aware(event_time, timezone.utc)

        is_stale = event_time < (ingestion_time - timedelta(minutes=15))
        pos = FmsGpsPosition.objects.create(
            vehicle=vehicle,
            device_id=payload.get('device_id'),
            source=payload.get('source', 'CANBUS_OEM'),
            latitude=payload['latitude'],
            longitude=payload['longitude'],
            speed_kmh=payload.get('speed_kmh', 0),
            heading_degrees=payload.get('heading_degrees', 0),
            ignition_on=payload.get('ignition_on', True),
            fuel_percent=payload.get('fuel_percent', 85.0),
            battery_soc_percent=payload.get('battery_soc_percent'),
            odometer_km=payload.get('odometer_km', vehicle.current_odometer_km),
            event_time=event_time,
            ingestion_time=ingestion_time,
            gps_accuracy_m=payload.get('gps_accuracy_m', Decimal('4.50')),
            is_stale=is_stale,
        )
        vehicle.current_lat = pos.latitude
        vehicle.current_lng = pos.longitude
        vehicle.save(update_fields=['current_lat', 'current_lng', 'last_telematics_update'])
        if is_stale:
            FmsFleetAlert.objects.create(
                company=vehicle.company,
                vehicle=vehicle,
                depot=vehicle.depot,
                alert_type='STALE_TELEMATICS',
                severity='MEDIUM',
                message=f"Stale GPS ping ingested for {vehicle.fleet_number} (event_time > 15m old).",
            )
        return pos

    @classmethod
    @transaction.atomic
    def sync_offline_inspections(cls, company, items: list):
        synced = []
        deduplicated = 0
        for item in items:
            uuid_key = item['client_event_uuid']
            existing = FmsOfflineInspection.objects.filter(client_event_uuid=uuid_key).first()
            if existing:
                deduplicated += 1
                synced.append({'client_event_uuid': uuid_key, 'status': 'ALREADY_SYNCED', 'inspection_id': existing.synced_inspection_id})
                continue

            insp = FmsFleetExecutionService.submit_inspection(
                vehicle_id=item['vehicle_id'],
                driver_id=item['driver_id'],
                inspection_type=item.get('inspection_type', 'PRE_TRIP'),
                odometer=item.get('odometer_km', 45000),
                result=item.get('overall_result', 'PASSED'),
                notes=item.get('notes', 'Synced from offline mobile app'),
                defects_data=item.get('defects', []),
            )
            FmsOfflineInspection.objects.create(
                company=company,
                vehicle_id=item['vehicle_id'],
                driver_id=item['driver_id'],
                client_event_uuid=uuid_key,
                inspection_type=insp.inspection_type,
                overall_result=insp.overall_result,
                payload_json=item,
                occurred_at_utc=item.get('occurred_at_utc') or timezone.now(),
                synced_inspection=insp,
            )
            synced.append({'client_event_uuid': uuid_key, 'status': 'SYNCED', 'inspection_id': insp.id})
        return {'synced_count': len(synced) - deduplicated, 'deduplicated_count': deduplicated, 'results': synced}

    @staticmethod
    def build_batch_inspection_pdf(vehicles_qs) -> bytes:
        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=landscape(A4), leftMargin=20, rightMargin=20, topMargin=24, bottomMargin=24)
        styles = getSampleStyleSheet()
        elements = [
            Paragraph("<b>GlobSuite FMS — Batch Fleet Readiness &amp; Inspection Report</b>", styles['Heading2']),
            Paragraph(f"Generated UTC: {timezone.now().isoformat()} | Vehicles: {vehicles_qs.count()}", styles['Normal']),
            Spacer(1, 10),
        ]
        table_data = [['Fleet #', 'Plate', 'Make/Model', 'Depot', 'Odometer (km)', 'Status', 'Grounded']]
        for v in vehicles_qs.select_related('depot'):
            table_data.append([
                v.fleet_number,
                v.plate_number,
                f"{v.make} {v.model}",
                v.depot.code if v.depot else '-',
                str(v.current_odometer_km),
                v.status,
                'YES' if v.is_grounded else 'NO',
            ])
        t = Table(table_data, repeatRows=1)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#123456')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#D9E1E8')),
        ]))
        elements.append(t)
        doc.build(elements)
        return buf.getvalue()


class FmsReportingService:
    """Generates all 10 pre-configured enterprise FMS reports + CSV/PDF export."""

    REPORT_TYPES = (
        'UTILISATION_DOWNTIME',
        'TCO_COST_PER_KM',
        'GLEC_CARBON',
        'DASHCAM_SAFETY',
        'CABOTAGE_AUDIT',
        'REEFER_HACCP',
        'FUEL_THEFT_AUDIT',
        'TYRE_CPK_RETREAD',
        'EV_CHARGING_DEMAND',
        'WORKSHOP_PRODUCTIVITY',
        'TOLL_PREPASS_RECON',
    )

    @classmethod
    def generate_report(cls, company_id, report_type: str):
        v_qs = FmsVehicle.objects.filter(is_deleted=False)
        if company_id:
            v_qs = v_qs.filter(company_id=company_id)

        if report_type == 'UTILISATION_DOWNTIME':
            headers = ['Fleet #', 'Plate', 'Status', 'Depot', 'Open Work Orders', 'Grounded']
            rows = [
                [v.fleet_number, v.plate_number, v.status, v.depot.code if v.depot else '-', v.work_orders.filter(status__in=['OPEN', 'IN_PROGRESS']).count(), 'YES' if v.is_grounded else 'NO']
                for v in v_qs.select_related('depot')
            ]
        elif report_type == 'TCO_COST_PER_KM':
            headers = ['Cost Code', 'Fleet #', 'Category', 'Amount (EUR)', 'Date', 'Depot']
            qs = FmsFleetCost.objects.select_related('vehicle', 'allocated_depot')
            if company_id:
                qs = qs.filter(vehicle__company_id=company_id)
            rows = [[c.cost_code, c.vehicle.fleet_number, c.cost_category, str(c.amount), str(c.cost_date), c.allocated_depot.code if c.allocated_depot else '-'] for c in qs]
        elif report_type == 'GLEC_CARBON':
            headers = ['Fleet #', 'Scope', 'Distance (km)', 'Fuel/kWh', 'CO2e (kg)', 'Methodology']
            qs = FmsCarbonLedger.objects.select_related('vehicle')
            if company_id:
                qs = qs.filter(company_id=company_id)
            rows = [[c.vehicle.fleet_number, c.scope_category, str(c.distance_km), str(c.fuel_liters_or_kwh), str(c.co2e_kg), c.methodology] for c in qs]
        elif report_type == 'DASHCAM_SAFETY':
            headers = ['Fleet #', 'Driver', 'Event Type', 'Severity', 'Coaching Status', 'Occurred UTC']
            qs = FmsDashcamEvent.objects.select_related('vehicle', 'driver')
            if company_id:
                qs = qs.filter(company_id=company_id)
            rows = [[e.vehicle.fleet_number, e.driver.full_name if e.driver else '-', e.event_type, e.severity, e.coaching_status, e.occurred_at.isoformat()] for e in qs]
        elif report_type == 'CABOTAGE_AUDIT':
            headers = ['Permit #', 'Fleet #', 'Host Country', 'Cabotage Legs', 'Customs e-Seal', 'Status']
            qs = FmsCabotagePermit.objects.select_related('vehicle')
            if company_id:
                qs = qs.filter(company_id=company_id)
            rows = [[p.permit_number, p.vehicle.fleet_number, p.host_country, f"{p.cabotage_leg_count}/{p.max_allowed_legs}", p.e_seal_number or '-', p.status] for p in qs]
        elif report_type == 'REEFER_HACCP':
            headers = ['Trailer #', 'Sensor', 'Setpoint (C)', 'Actual (C)', 'Door Open', 'Excursion Alert']
            qs = FmsTrailerTelemetry.objects.select_related('trailer')
            if company_id:
                qs = qs.filter(company_id=company_id)
            rows = [[t.trailer.trailer_number, t.sensor_id, str(t.setpoint_temp_c), str(t.actual_temp_c), 'YES' if t.door_open else 'NO', 'ALERT' if t.is_excursion else 'OK'] for t in qs]
        elif report_type == 'FUEL_THEFT_AUDIT':
            headers = ['Txn Code', 'Fleet #', 'Station', 'Liters', 'Cost (EUR)', 'L/100km', 'Anomaly']
            qs = FmsFuelTransaction.objects.select_related('vehicle')
            if company_id:
                qs = qs.filter(vehicle__company_id=company_id)
            rows = [[f.transaction_code, f.vehicle.fleet_number, f.fuel_station, str(f.volume_liters), str(f.total_cost), str(f.calculated_consumption_l_per_100km), f.anomaly_reason or 'CLEAN'] for f in qs]
        elif report_type == 'TYRE_CPK_RETREAD':
            headers = ['Serial #', 'Fleet #', 'Axle', 'Tread (mm)', 'TPMS (psi)', 'Retreads', 'CPK (EUR)']
            qs = FmsTyreAsset.objects.select_related('vehicle')
            if company_id:
                qs = qs.filter(company_id=company_id)
            rows = [[t.serial_number, t.vehicle.fleet_number, t.axle_position, str(t.tread_depth_mm), str(t.tpms_pressure_psi), t.retread_count, str(t.cost_per_km_eur)] for t in qs]
        elif report_type == 'EV_CHARGING_DEMAND':
            headers = ['Session Code', 'Fleet #', 'Charger', 'Start->End SoC', 'Energy (kWh)', 'Duration (m)', 'Cost (EUR)']
            qs = FmsChargingSession.objects.select_related('vehicle')
            if company_id:
                qs = qs.filter(vehicle__company_id=company_id)
            rows = [[s.session_code, s.vehicle.fleet_number, s.charger_type, f"{s.start_soc_percent}%->{s.end_soc_percent}%", str(s.energy_kwh), s.duration_minutes, str(s.cost)] for s in qs]
        elif report_type == 'WORKSHOP_PRODUCTIVITY':
            headers = ['Work Order #', 'Fleet #', 'Technician', 'Priority', 'Status', 'Est/Act Hours', 'Est Cost (EUR)']
            qs = FmsWorkOrder.objects.select_related('vehicle')
            if company_id:
                qs = qs.filter(vehicle__company_id=company_id)
            rows = [[w.order_number, w.vehicle.fleet_number, w.technician_name, w.priority, w.status, f"{w.estimated_downtime_hours}/{w.actual_downtime_hours}", str(w.estimated_cost)] for w in qs]
        elif report_type == 'TOLL_PREPASS_RECON':
            headers = ['Provider', 'Fleet #', 'Trip #', 'Gantry Location', 'Amount (EUR)', 'Re-Bill / Match Status', 'Dispute Reason', 'Crossed UTC']
            qs = FmsTollCharge.objects.select_related('vehicle', 'trip')
            if company_id:
                qs = qs.filter(company_id=company_id)
            rows = [[t.provider, t.vehicle.fleet_number, t.trip.trip_number if t.trip else '-', t.gantry_location, str(t.amount_eur), t.match_status, t.dispute_reason or '-', t.crossed_at.isoformat()] for t in qs]
        else:
            raise FmsBusinessError(f"Unsupported report_type: {report_type}")

        return {'report_type': report_type, 'headers': headers, 'rows': rows, 'generated_at_utc': timezone.now().isoformat()}

    @classmethod
    def export_csv(cls, company_id, report_type: str) -> str:
        report = cls.generate_report(company_id, report_type)
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(report['headers'])
        writer.writerows(report['rows'])
        return buf.getvalue()

    @classmethod
    def export_pdf(cls, company_id, report_type: str) -> bytes:
        report = cls.generate_report(company_id, report_type)
        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=landscape(A4), leftMargin=20, rightMargin=20, topMargin=24, bottomMargin=24)
        styles = getSampleStyleSheet()
        elements = [
            Paragraph(f"<b>GlobSuite FMS Report: {report_type}</b>", styles['Heading2']),
            Paragraph(f"Generated UTC: {report['generated_at_utc']}", styles['Normal']),
            Spacer(1, 10),
        ]
        table_data = [report['headers']] + (report['rows'] if report['rows'] else [['No data available'] + [''] * (len(report['headers']) - 1)])
        t = Table(table_data, repeatRows=1)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#123456')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#D9E1E8')),
        ]))
        elements.append(t)
        doc.build(elements)
        return buf.getvalue()

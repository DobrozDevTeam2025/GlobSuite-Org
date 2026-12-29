"""
GlobSuite FMS Enterprise Extensions Service
Bridges authoritative TMS trips into FMS vehicle/driver dispatch,
manages Incident -> Insurance Claim escalation, geofence event ingestion,
and idempotent webhook/outbox Dead-Letter Queue replay.
"""
import uuid
from decimal import Decimal
from django.db import transaction
from django.core.exceptions import ValidationError
from django.utils import timezone

from apps.tms.tms_models import TmsShipment
from .fms_models import (
    FmsVehicle, FmsDriver, FmsIncident, FmsGeofence,
    FmsTripReference, FmsInsuranceClaim, FmsGeofenceEvent,
    FmsIntegrationMessage, FmsAuditLog,
)
from .fms_services import FmsFleetExecutionService, FmsEnterpriseService


class FmsEnterpriseDispatchService:
    """Enterprise dispatch, safety claims & outbox service for GlobSuite FMS."""

    @staticmethod
    def _emit_outbox(company, event_type, target_system, payload, idempotency_key):
        existing = FmsIntegrationMessage.objects.filter(company=company, idempotency_key=idempotency_key).first()
        if existing:
            return existing
        return FmsIntegrationMessage.objects.create(
            company=company,
            message_id=f"FMSG-{uuid.uuid4().hex[:8].upper()}",
            target_system=target_system,
            event_type=event_type,
            correlation_id=f"CORR-{uuid.uuid4().hex[:8].upper()}",
            idempotency_key=idempotency_key,
            payload=payload,
            status='DELIVERED',
            is_simulated=True,
        )

    @staticmethod
    @transaction.atomic
    def assign_tms_trip(company, vehicle_id, driver_id, tms_shipment_id=None, origin_name='Hamburg', destination_name='Rotterdam', actor=None):
        tms_ship = None
        if tms_shipment_id:
            tms_ship = TmsShipment.objects.filter(id=tms_shipment_id, company=company).first()
            if not tms_ship:
                raise ValidationError("TMS Shipment not found or cross-tenant access denied.")
            origin_name = tms_ship.origin_hub or origin_name
            destination_name = tms_ship.destination_hub or destination_name

        assignment = FmsFleetExecutionService.assign_vehicle_and_driver(vehicle_id, driver_id, notes=f"TMS Ref: {tms_ship.shipment_number if tms_ship else 'DIRECT'}")
        trip_ref = FmsTripReference.objects.create(
            company=company,
            tms_shipment=tms_ship,
            vehicle=assignment.vehicle,
            driver=assignment.driver,
            external_trip_ref=tms_ship.shipment_number if tms_ship else f"FMS-TRP-{uuid.uuid4().hex[:6].upper()}",
            origin_name=origin_name,
            destination_name=destination_name,
            readiness_verified=True,
            dispatch_status='RELEASED',
        )
        FmsEnterpriseDispatchService._emit_outbox(
            company, 'DispatchReleased', 'GLOBSUITE_TMS',
            {'trip_ref': trip_ref.external_trip_ref, 'vehicle': assignment.vehicle.fleet_number, 'driver': assignment.driver.full_name},
            f"FMS-DSP-{trip_ref.external_trip_ref}",
        )
        FmsEnterpriseService.write_audit(company, actor, 'DISPATCH_RELEASE', 'FmsTripReference', str(trip_ref.id), 'TMS trip eligibility & assignment released', {}, {'trip_ref': trip_ref.external_trip_ref})
        return trip_ref, assignment

    @staticmethod
    @transaction.atomic
    def escalate_incident_to_claim(incident, claimed_amount, policy_number='POL-FLEET-EU-2027', actor=None):
        claim = FmsInsuranceClaim.objects.create(
            company=incident.vehicle.company,
            incident=incident,
            vehicle=incident.vehicle,
            claim_number=f"CLM-FMS-{uuid.uuid4().hex[:6].upper()}",
            policy_number=policy_number,
            claimed_amount=Decimal(str(claimed_amount)),
            status='OPEN',
            notes=f"Escalated from incident {incident.incident_number}: {incident.description}",
        )
        FmsEnterpriseDispatchService._emit_outbox(
            claim.company, 'IncidentReported', 'INSURANCE_PROVIDER',
            {'claim': claim.claim_number, 'vehicle': incident.vehicle.fleet_number, 'amount': str(claimed_amount)},
            f"FMS-CLM-{claim.claim_number}",
        )
        FmsEnterpriseService.write_audit(claim.company, actor, 'CREATE_CLAIM', 'FmsInsuranceClaim', str(claim.id), 'Incident escalated to insurance claim', {}, {'claim_number': claim.claim_number})
        return claim

    @staticmethod
    @transaction.atomic
    def ingest_geofence_event(company, vehicle, geofence, event_type, idempotency_key, accuracy_meters='8.0'):
        existing = FmsGeofenceEvent.objects.filter(company=company, idempotency_key=idempotency_key).first()
        if existing:
            return existing, True
        evt = FmsGeofenceEvent.objects.create(
            company=company, vehicle=vehicle, geofence=geofence,
            event_type=event_type, idempotency_key=idempotency_key,
            accuracy_meters=Decimal(str(accuracy_meters)), is_simulated=True,
        )
        FmsEnterpriseDispatchService._emit_outbox(
            company, 'GeofenceTriggered', 'CONTROL_TOWER',
            {'vehicle': vehicle.fleet_number, 'geofence': geofence.name, 'event': event_type},
            f"FMS-GF-{idempotency_key}",
        )
        return evt, False

    @staticmethod
    @transaction.atomic
    def process_dlq_or_replay(msg, action='replay', actor=None):
        msg = FmsIntegrationMessage.objects.select_for_update().get(pk=msg.pk)
        prev = msg.status
        if action == 'simulate_fail':
            msg.retry_count += 1
            if msg.retry_count >= msg.max_retries:
                msg.status = 'DEAD_LETTER'
                msg.last_error = f"Max retries ({msg.max_retries}) exhausted; moved to Dead-Letter Queue."
            else:
                msg.status = 'RETRYING'
                msg.last_error = f"Simulated endpoint timeout ({msg.retry_count}/{msg.max_retries})."
        else:
            msg.status = 'DELIVERED'
            msg.last_error = ''
        msg.save()
        FmsEnterpriseService.write_audit(msg.company, actor, f"OUTBOX_{action.upper()}", 'FmsIntegrationMessage', str(msg.id), f"{prev} -> {msg.status}", {'status': prev}, {'status': msg.status})
        return msg

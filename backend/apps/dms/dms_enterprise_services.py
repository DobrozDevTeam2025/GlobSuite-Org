"""
GlobSuite Delivery Management System (DMS) — Phase 2 Enterprise Operations Services
Capacity calendars, TMS/FMS route bridge, hashed OTP & evidence-policy POD,
COD post-dispatch governance, explainable driver payouts, carrier settlements & DLQ replay.
"""
from datetime import timedelta
from decimal import Decimal
import hashlib
import secrets
import uuid

from django.db import transaction
from django.utils import timezone

from apps.dms.dms_enterprise_models import (
    DmsCapacityCalendar,
    DmsCarrierSettlement,
    DmsDriverPayout,
    DmsIntegrationMessage,
    DmsOtpVerification,
    DmsRescheduleRequest,
    DmsRiderProfile,
    DmsRoutePlanRef,
    DmsSlaClock,
)
from apps.dms.dms_models import (
    DmsCodCollection,
    DmsDeliveryJob,
    DmsDeliverySlot,
    DmsDeliveryStop,
    DmsDriver,
    DmsExceptionCase,
    DmsPodRecord,
    DmsRouteWave,
    DmsTrackingEvent,
)
from apps.dms.dms_permissions import DmsRbacService
from apps.dms.dms_services import DmsBusinessError, DmsEnterpriseCrudService


def _hash_otp(raw_otp: str, salt: str) -> str:
    return f"{salt}${hashlib.sha256(f'{salt}:{raw_otp}'.encode('utf-8')).hexdigest()}"


def _verify_otp(raw_otp: str, stored_hash: str) -> bool:
    if '$' not in stored_hash:
        return False
    salt, expected = stored_hash.split('$', 1)
    actual = hashlib.sha256(f'{salt}:{raw_otp}'.encode('utf-8')).hexdigest()
    return secrets.compare_digest(actual, expected)


class DmsEnterpriseOpsService:
    @staticmethod
    def emit_outbox_event(
        company,
        event_type: str,
        target_system: str,
        payload: dict,
        idempotency_key: str = None,
        is_simulated: bool = True,
    ) -> DmsIntegrationMessage:
        key = idempotency_key or f"DMS-{event_type}-{uuid.uuid4().hex[:12]}"
        existing = DmsIntegrationMessage.objects.filter(idempotency_key=key).first()
        if existing:
            return existing
        return DmsIntegrationMessage.objects.create(
            company=company,
            idempotency_key=key,
            source_system='GlobSuite DMS',
            target_system=target_system,
            event_type=event_type,
            payload_json=payload,
            status='PROCESSED',
            is_simulated=is_simulated,
            processed_at=timezone.now(),
        )

    @classmethod
    def reserve_capacity_and_reschedule(
        cls,
        job: DmsDeliveryJob,
        requested_date,
        requested_slot_id=None,
        reason_code: str = 'CUSTOMER_REQUEST',
        notes: str = '',
        actor=None,
    ) -> DmsRescheduleRequest:
        rejection_msg = None
        rejection_status = None
        with transaction.atomic():
            cal, _ = DmsCapacityCalendar.objects.select_for_update().get_or_create(
                company=job.company,
                hub=job.hub,
                zone=job.delivery_zone,
                service_date=requested_date,
                defaults={'max_jobs': 250, 'booked_jobs': 0},
            )
            req = DmsRescheduleRequest(
                company=job.company,
                job=job,
                requested_date=requested_date,
                requested_slot_id=requested_slot_id,
                reason_code=reason_code,
                notes=notes,
                requested_by=getattr(actor, 'email', '') or 'Operator',
            )

            if cal.is_blackout:
                rejection_status = 'REJECTED_BLACKOUT'
                rejection_msg = f"Service date {requested_date} is blacked out at {job.hub.code}: {cal.blackout_reason or 'Holiday/Restriction'}."
            elif cal.booked_jobs >= cal.max_jobs:
                rejection_status = 'REJECTED_CAPACITY'
                rejection_msg = f"Capacity exhausted on {requested_date} ({cal.booked_jobs}/{cal.max_jobs})."
            else:
                if requested_slot_id:
                    slot = DmsDeliverySlot.objects.filter(id=requested_slot_id, hub=job.hub, is_active=True).first()
                    if not slot:
                        raise DmsBusinessError("Selected delivery slot does not belong to job hub or is inactive.")
                    job.delivery_slot = slot

                cal.booked_jobs += 1
                cal.version += 1
                cal.save(update_fields=['booked_jobs', 'version', 'updated_at'])

                req.validation_status = 'CONFIRMED'
                req.save()

                prev_status = job.status
                job.status = 'RESCHEDULED'
                job.last_change_reason = reason_code
                job.save(update_fields=['delivery_slot', 'status', 'last_change_reason', 'updated_at'])

        if rejection_status:
            DmsRescheduleRequest.objects.create(
                company=job.company,
                job=job,
                requested_date=requested_date,
                requested_slot_id=requested_slot_id,
                reason_code=reason_code,
                notes=notes,
                requested_by=getattr(actor, 'email', '') or 'Operator',
                validation_status=rejection_status,
            )
            raise DmsBusinessError(rejection_msg)

        DmsEnterpriseCrudService.audit(
            job.company, actor, 'RESCHEDULE_CONFIRMED', 'DmsDeliveryJob', job.id,
            reason=reason_code,
            before={'status': prev_status},
            after={'status': 'RESCHEDULED', 'requested_date': str(requested_date)},
        )
        cls.emit_outbox_event(
            job.company,
            event_type='Rescheduled',
            target_system='GlobSuite OMS',
            payload={'job_number': job.job_number, 'requested_date': str(requested_date), 'reason_code': reason_code},
        )
        return req

    @classmethod
    @transaction.atomic
    def bind_tms_fms_route(cls, wave: DmsRouteWave, tms_shipment_id=None, fms_vehicle_id=None, eta_source_type='CALCULATED', gps_freshness_status='SIMULATED') -> DmsRoutePlanRef:
        if wave.driver and wave.driver.status == 'OFF_DUTY':
            raise DmsBusinessError(f"Driver {wave.driver.name} is OFF_DUTY and cannot be bound to dispatched route planning.")

        if fms_vehicle_id:
            from apps.fms.fms_models import FmsVehicle
            veh = FmsVehicle.objects.filter(id=fms_vehicle_id, company=wave.hub.company).first()
            if not veh:
                raise DmsBusinessError("FMS vehicle not found inside tenant company scope.")
            if veh.status in ('GROUNDED', 'MAINTENANCE', 'OUT_OF_SERVICE', 'RETIRED'):
                raise DmsBusinessError(f"FMS vehicle {veh.registration_number} cannot be assigned while status is {veh.status}.")

        ref, _ = DmsRoutePlanRef.objects.update_or_create(
            wave=wave,
            defaults={
                'company': wave.hub.company,
                'tms_shipment_id': tms_shipment_id,
                'fms_vehicle_id': fms_vehicle_id,
                'eta_source_type': eta_source_type,
                'gps_freshness_status': gps_freshness_status,
                'last_gps_at_utc': timezone.now(),
                'is_simulated': gps_freshness_status == 'SIMULATED',
            },
        )
        cls.emit_outbox_event(
            wave.hub.company,
            event_type='RouteAssigned',
            target_system='GlobSuite TMS',
            payload={'wave_number': wave.wave_number, 'tms_shipment_id': tms_shipment_id, 'fms_vehicle_id': fms_vehicle_id},
        )
        return ref

    @staticmethod
    def issue_otp(job: DmsDeliveryJob) -> dict:
        raw_otp = f"{secrets.randbelow(900000) + 100000}"
        salt = secrets.token_hex(8)
        DmsOtpVerification.objects.create(
            company=job.company,
            job=job,
            otp_hash=_hash_otp(raw_otp, salt),
            expires_at=timezone.now() + timedelta(hours=24),
        )
        return {
            'job_number': job.job_number,
            'otp_preview_for_demo': raw_otp,
            'expires_in_hours': 24,
            'is_simulated_sms': True,
        }

    @classmethod
    def verify_pod_with_policy(
        cls,
        job: DmsDeliveryJob,
        recipient_name: str,
        relationship: str = 'RECIPIENT_SELF',
        signature_svg: str = '',
        photo_url: str = '',
        otp_code: str = '',
        lat=None,
        lng=None,
        actor=None,
    ) -> DmsPodRecord:
        svc = job.service
        missing = []
        if svc.requires_signature and not (signature_svg or '').strip():
            missing.append('recipient signature')
        if svc.requires_photo_pod and not (photo_url or '').strip():
            missing.append('delivery photo evidence')

        otp_verified = False
        challenge = None
        if svc.requires_otp:
            challenge = DmsOtpVerification.objects.filter(job=job, verified_at__isnull=True, expires_at__gt=timezone.now()).order_by('-created_at').first()
            if not challenge or not otp_code:
                missing.append('valid OTP verification')
            elif challenge.attempts >= challenge.max_attempts:
                missing.append('OTP attempts exhausted')
            elif not _verify_otp(str(otp_code).strip(), challenge.otp_hash):
                challenge.attempts += 1
                challenge.save(update_fields=['attempts'])
                raise DmsBusinessError("Invalid delivery OTP code.")
            else:
                otp_verified = True

        if missing:
            case_num = f"EXC-POD-{job.job_number}-{uuid.uuid4().hex[:4].upper()}"
            DmsExceptionCase.objects.create(
                job=job,
                case_number=case_num,
                exception_type='MISSING_POD',
                severity='HIGH',
                root_cause=f"Blocked POD capture; missing required policy evidence: {', '.join(missing)}",
            )
            raise DmsBusinessError(f"Service '{svc.name}' POD policy requires: {', '.join(missing)}. Exception case opened.")

        with transaction.atomic():
            if challenge and otp_verified:
                challenge.verified_at = timezone.now()
                challenge.save(update_fields=['verified_at'])

            pod, _ = DmsPodRecord.objects.update_or_create(
                job=job,
                defaults={
                    'pod_number': f"POD-{job.job_number}",
                    'recipient_name': recipient_name,
                    'relationship': relationship,
                    'signature_svg_data': signature_svg or '',
                    'photo_evidence_url': photo_url or '',
                    'otp_code_verified': otp_verified or not svc.requires_otp,
                    'gps_latitude': lat or job.latitude,
                    'gps_longitude': lng or job.longitude,
                    'verification_status': 'VERIFIED',
                    'captured_at': timezone.now(),
                },
            )
            job.status = 'DELIVERED'
            job.save(update_fields=['status', 'updated_at'])

            DmsDeliveryStop.objects.filter(job=job, stop_type='DELIVERY').update(
                status='COMPLETED', completed_at=timezone.now()
            )
            DmsSlaClock.objects.filter(job=job).update(status='MET')
            DmsTrackingEvent.objects.create(
                job=job,
                event_type='DELIVERED_POD',
                latitude=pod.gps_latitude,
                longitude=pod.gps_longitude,
                location_name=job.city,
                notes=f"Delivered & policy-verified ePOD ({pod.pod_number}) for {recipient_name}.",
                operator_name=getattr(actor, 'email', '') or (job.assigned_driver.name if job.assigned_driver else 'Courier'),
            )
            cls.emit_outbox_event(
                job.company,
                event_type='PODCaptured',
                target_system='GlobSuite OMS',
                payload={'job_number': job.job_number, 'pod_number': pod.pod_number, 'recipient_name': recipient_name},
            )
            return pod

    @classmethod
    @transaction.atomic
    def adjust_cod_with_approval(cls, cod: DmsCodCollection, new_amount_collected: Decimal, reason: str, actor, bank_deposit_reference: str = '') -> DmsCodCollection:
        if not (reason or '').strip():
            raise DmsBusinessError("COD adjustment requires an explicit audit reason.")
        post_dispatch_states = {'DISPATCHED', 'OUT_FOR_DELIVERY', 'ARRIVED_AT_STOP', 'DELIVERED'}
        if cod.job.status in post_dispatch_states and not DmsRbacService.has_perm(actor, 'dms.cod_reconcile'):
            raise DmsBusinessError("Post-dispatch COD adjustments require COD Officer / Supervisor reconciliation permission.")

        prev = {'amount_collected': str(cod.amount_collected), 'status': cod.status}
        cod.amount_collected = Decimal(str(new_amount_collected))
        cod.discrepancy_amount = max(Decimal('0.00'), cod.amount_due - cod.amount_collected)
        if bank_deposit_reference:
            cod.bank_deposit_reference = bank_deposit_reference
        cod.status = 'RECONCILED' if cod.discrepancy_amount == Decimal('0.00') else 'DISCREPANCY'
        cod.collected_at = cod.collected_at or timezone.now()
        cod.save()

        DmsEnterpriseCrudService.audit(
            cod.job.company, actor, 'COD_ADJUSTMENT', 'DmsCodCollection', cod.id,
            reason=reason,
            before=prev,
            after={'amount_collected': str(cod.amount_collected), 'status': cod.status, 'discrepancy': str(cod.discrepancy_amount)},
        )
        if cod.status == 'RECONCILED':
            cls.emit_outbox_event(
                cod.job.company,
                event_type='CODRemitted',
                target_system='GlobSuite Billing/ERP',
                payload={'collection_number': cod.collection_number, 'amount_collected': str(cod.amount_collected)},
            )
        return cod

    @classmethod
    @transaction.atomic
    def calculate_driver_payout(cls, driver: DmsDriver, period_date=None, waiting_minutes: int = 0, wave_id=None) -> DmsDriverPayout:
        period_date = period_date or timezone.now().date()
        profile, _ = DmsRiderProfile.objects.get_or_create(
            company=driver.hub.company,
            driver=driver,
        )
        jobs_qs = DmsDeliveryJob.objects.filter(assigned_driver=driver, is_deleted=False)
        if wave_id:
            jobs_qs = jobs_qs.filter(route_wave_id=wave_id)

        delivered_count = jobs_qs.filter(status='DELIVERED').count()
        reattempt_count = jobs_qs.filter(status='FAILED_ATTEMPT').count()
        distance_km = sum((j.actual_distance_km or j.planned_distance_km for j in jobs_qs), Decimal('0.00'))

        base_amt = profile.base_shift_rate if profile.pay_model in ('HYBRID_BASE_KM', 'SHIFT_FLAT') else Decimal('0.00')
        stop_amt = (Decimal(delivered_count) * profile.per_stop_rate).quantize(Decimal('0.01'))
        dist_amt = (distance_km * profile.per_km_rate).quantize(Decimal('0.01')) if profile.pay_model != 'SHIFT_FLAT' else Decimal('0.00')
        wait_amt = (Decimal(max(0, waiting_minutes)) * Decimal('0.25')).quantize(Decimal('0.01'))
        reattempt_amt = (Decimal(reattempt_count) * profile.reattempt_bonus).quantize(Decimal('0.01'))
        total_amt = (base_amt + stop_amt + dist_amt + wait_amt + reattempt_amt).quantize(Decimal('0.01'))

        notes = (
            f"Pay Model={profile.pay_model} | Base={base_amt} | Stops={delivered_count}x{profile.per_stop_rate}={stop_amt} | "
            f"Distance={distance_km}kmx{profile.per_km_rate}={dist_amt} | Waiting={waiting_minutes}m={wait_amt} | Reattempts={reattempt_count}={reattempt_amt}"
        )
        payout = DmsDriverPayout.objects.create(
            company=driver.hub.company,
            driver=driver,
            wave_id=wave_id,
            payout_number=f"PAY-{driver.driver_code}-{uuid.uuid4().hex[:6].upper()}",
            period_date=period_date,
            delivered_stops_count=delivered_count,
            reattempt_count=reattempt_count,
            distance_km=distance_km,
            waiting_minutes=waiting_minutes,
            base_amount=base_amt,
            stop_amount=stop_amt,
            distance_amount=dist_amt,
            waiting_amount=wait_amt,
            adjustment_amount=reattempt_amt,
            total_amount=total_amt,
            currency=profile.payout_currency,
            explanation_notes=notes,
        )
        return payout

    @staticmethod
    def process_outbox_or_replay(msg: DmsIntegrationMessage, action: str, error_text: str = '') -> DmsIntegrationMessage:
        if action == 'simulate_failure':
            msg.status = 'DLQ'
            msg.last_error = error_text or 'Simulated downstream webhook timeout (504)'
            msg.is_simulated = True
            msg.save(update_fields=['status', 'last_error', 'is_simulated'])
            return msg
        msg.retry_count += 1
        msg.status = 'PROCESSED'
        msg.last_error = ''
        msg.processed_at = timezone.now()
        msg.save(update_fields=['retry_count', 'status', 'last_error', 'processed_at'])
        return msg

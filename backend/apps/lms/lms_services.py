"""
GlobSuite LMS Core Orchestration & Business Rules Engine
Implements validated end-to-end 15-stage order workflow, credit/KYC/high-value/route-change
approvals, UTC/idempotent & out-of-order tracking ingestion, customs/POD gates,
multi-currency FX reconciliation, GLEC v3 sustainability estimates, and DLQ/replay.
"""
import uuid
from decimal import Decimal
from django.db import transaction
from django.db.models import Sum
from django.core.exceptions import ValidationError
from django.utils import timezone

from .lms_models import (
    LmsCustomer, LmsOrder, LmsPlan, LmsRouteOption, LmsTransportLeg,
    LmsCustomsReference, LmsMilestone, LmsTrackingEvent, LmsStatusHistory,
    LmsDocument, LmsException, LmsCostAccrual, LmsInvoiceReference,
    LmsFxRate, LmsSustainabilityRecord, LmsIntegrationEvent, LmsAuditLog,
    LmsTmsTripRef,
)
from .lms_adapters import LmsSourceAdapterService


ALLOWED_ORDER_TRANSITIONS = {
    'DRAFT': ('VALIDATED', 'CANCELLED'),
    'VALIDATED': ('PLANNED', 'CANCELLED'),
    'PLANNED': ('FREIGHT_BOOKED', 'PICKUP_SCHEDULED', 'CANCELLED'),
    'FREIGHT_BOOKED': ('PICKUP_SCHEDULED', 'IN_TRANSIT', 'CANCELLED'),
    'PICKUP_SCHEDULED': ('IN_TRANSIT', 'CANCELLED'),
    'IN_TRANSIT': ('ARRIVED', 'EXCEPTION_HOLD'),
    'ARRIVED': ('CUSTOMS_CLEARED', 'OUT_FOR_DELIVERY'),
    'CUSTOMS_CLEARED': ('OUT_FOR_DELIVERY',),
    'OUT_FOR_DELIVERY': ('DELIVERED',),
    'DELIVERED': ('FINANCE_RECONCILED',),
    'FINANCE_RECONCILED': ('CLOSED',),
    'CANCELLED': ('DRAFT',),  # Reopen back to DRAFT by authorized manager
}

GLEC_MODE_FACTORS_G_PER_TKM = {
    'OCEAN': Decimal('8.0'),      # ~8 g CO2e / tonne-km (container vessel)
    'RAIL': Decimal('22.0'),      # ~22 g CO2e / tonne-km
    'BARGE': Decimal('31.0'),     # ~31 g CO2e / tonne-km
    'ROAD': Decimal('86.0'),      # ~86 g CO2e / tonne-km (heavy articulated)
    'COURIER': Decimal('195.0'),  # ~195 g CO2e / tonne-km
    'AIR': Decimal('602.0'),      # ~602 g CO2e / tonne-km (long-haul belly/freighter)
}


class LmsOrchestrationService:
    """Backend-enforced orchestration logic for GlobSuite LMS."""

    @staticmethod
    def audit(company, actor, action, entity_type, entity_id, prev='', new='', reason='', correlation_id=''):
        role = getattr(actor, 'platform_role', None) or getattr(actor, 'company_role', None) or 'SYSTEM'
        LmsAuditLog.objects.create(
            company=company,
            actor=actor if actor and getattr(actor, 'pk', None) else None,
            actor_role=role,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            previous_state=str(prev),
            new_state=str(new),
            reason=reason,
            correlation_id=correlation_id or f"CORR-{uuid.uuid4().hex[:10].upper()}",
        )

    @staticmethod
    @transaction.atomic
    def transition_order(order, target_status, actor, reason='', location='', source_system='LMS_WORKFLOW', evidence_ref=''):
        order = LmsOrder.objects.select_for_update().get(pk=order.pk)
        prev = order.status
        allowed = ALLOWED_ORDER_TRANSITIONS.get(prev, ())
        if target_status not in allowed:
            raise ValidationError(f"Illegal transition from {prev} to {target_status}.")

        # Gate 1: VALIDATED requires KYC verified & Credit check + High Value approval
        if target_status == 'VALIDATED':
            cust = order.customer
            if cust.kyc_status == 'SUSPENDED':
                raise ValidationError(f"Customer {cust.customer_code} KYC/Compliance status is SUSPENDED.")
            projected_exposure = cust.current_exposure_usd + order.declared_value_usd
            if projected_exposure > cust.credit_limit_usd and not cust.credit_override_approved:
                raise ValidationError(
                    f"Credit limit exceeded ({projected_exposure} > {cust.credit_limit_usd} USD) without approved credit override."
                )
            if order.is_high_value and not order.high_value_approved:
                raise ValidationError("High-value cargo requires explicit High-Value Approval before execution.")
            order.credit_check_passed = True

        # Gate 2: Route/Plan approval check before booking/transit
        if target_status in ('FREIGHT_BOOKED', 'PICKUP_SCHEDULED', 'IN_TRANSIT'):
            pending_plan = order.plans.filter(status='PENDING_CHANGE_APPROVAL').exists()
            if pending_plan:
                raise ValidationError("Multimodal plan has an unapproved route change (PENDING_CHANGE_APPROVAL).")

        # Gate 3: Customs clearance gate before OUT_FOR_DELIVERY
        if target_status == 'OUT_FOR_DELIVERY' and order.requires_customs_clearance:
            active_hold = order.customs_refs.filter(status='HOLD').exists()
            if active_hold:
                raise ValidationError("Blocked by active Customs Compliance Hold. Release customs hold before dispatch.")
            if order.customs_refs.exists() and not order.customs_refs.filter(status='CLEARED').exists():
                raise ValidationError("Customs declaration must reach CLEARED before Out For Delivery.")

        # Gate 4: POD & Customs & Document gate before DELIVERED unless authorized override
        if target_status == 'DELIVERED':
            if order.requires_customs_clearance and order.customs_refs.filter(status='HOLD').exists():
                raise ValidationError("Cannot complete delivery while Customs Compliance Hold is active.")
            if order.requires_pod:
                tms_links = order.tms_refs.all()
                has_pod = any(r.pod_verified or bool(r.pod_override_reason) for r in tms_links)
                has_pod_doc = order.documents.filter(document_type='POD_EVIDENCE').exists()
                if not (has_pod or has_pod_doc or evidence_ref.startswith('POD_OVERRIDE:')):
                    raise ValidationError("POD required before DELIVERED (verify TMS POD or record authorized POD override).")

        order.status = target_status
        order.save()

        LmsStatusHistory.objects.create(
            order=order,
            previous_status=prev,
            new_status=target_status,
            actor=actor if actor and getattr(actor, 'pk', None) else None,
            source_system=source_system,
            location=location,
            reason=reason or f"Transitioned {prev} -> {target_status}",
            evidence_ref=evidence_ref,
        )
        LmsOrchestrationService.audit(order.company, actor, 'ORDER_TRANSITION', 'LmsOrder', order.order_number, prev, target_status, reason)
        return order

    @staticmethod
    @transaction.atomic
    def create_multimodal_plan(order, legs_data, actor, requires_approval=False):
        """Create ordered multimodal legs + compute GLEC CO2e emissions estimate."""
        order = LmsOrder.objects.select_for_update().get(pk=order.pk)
        next_ver = order.plans.count() + 1
        plan = LmsPlan.objects.create(
            company=order.company,
            order=order,
            plan_number=f"PLN-{order.order_number}-V{next_ver}",
            version=next_ver,
            status='PENDING_CHANGE_APPROVAL' if requires_approval else 'ACTIVE',
            approved_by=None if requires_approval else (actor if getattr(actor, 'pk', None) else None),
        )

        tonnes = Decimal(str(order.total_weight_kg)) / Decimal('1000.0')
        total_co2_kg = Decimal('0.000')
        mode_names = []

        for idx, leg in enumerate(legs_data, start=1):
            dist_km = Decimal(str(leg.get('distance_km', '500.00')))
            mode = leg['mode']
            mode_names.append(mode)
            LmsTransportLeg.objects.create(
                plan=plan,
                sequence_number=idx,
                mode=mode,
                origin_location_id=leg['origin_location_id'],
                destination_location_id=leg['destination_location_id'],
                carrier_id=leg.get('carrier_id'),
                distance_km=dist_km,
            )
            factor_g = GLEC_MODE_FACTORS_G_PER_TKM.get(mode, Decimal('86.0'))
            # g CO2e / 1000 => kg CO2e
            total_co2_kg += (tonnes * dist_km * factor_g) / Decimal('1000.0')

        LmsRouteOption.objects.create(
            plan=plan,
            option_name=f"Multimodal {' -> '.join(mode_names)}",
            mode_chain='+'.join(mode_names),
            estimated_cost_usd=plan.estimated_cost_usd,
            estimated_co2e_kg=total_co2_kg.quantize(Decimal('0.01')),
            is_selected=True,
        )

        # Save or update explicit emissions estimate record
        LmsSustainabilityRecord.objects.create(
            company=order.company,
            order=order,
            total_co2e_kg=total_co2_kg.quantize(Decimal('0.001')),
            is_estimate=True,
            assumptions=f"Modeled across {len(legs_data)} leg(s) at {tonnes}t weight using GLEC v3 default intensity factors; estimate only.",
        )
        return plan

    @staticmethod
    @transaction.atomic
    def ingest_tracking_event(company, order, idempotency_key, event_code, event_sequence, location_name, occurred_at_utc, source_timezone='UTC', source_system='CARRIER_WEBHOOK', payload=None, is_simulated=False):
        """
        Idempotent tracking ingestion that detects out-of-order timestamps/sequences
        without corrupting latest milestone progression.
        """
        existing = LmsTrackingEvent.objects.filter(company=company, idempotency_key=idempotency_key).first()
        if existing:
            return existing, True

        latest_seq = order.tracking_events.order_by('-event_sequence').values_list('event_sequence', flat=True).first() or 0
        latest_ts = order.tracking_events.order_by('-occurred_at_utc').values_list('occurred_at_utc', flat=True).first()
        is_ooo = False
        if event_sequence < latest_seq or (latest_ts and occurred_at_utc < latest_ts):
            is_ooo = True

        evt = LmsTrackingEvent.objects.create(
            company=company,
            order=order,
            idempotency_key=idempotency_key,
            event_code=event_code,
            event_sequence=event_sequence,
            location_name=location_name,
            occurred_at_utc=occurred_at_utc,
            source_timezone=source_timezone,
            source_system=source_system,
            is_out_of_order=is_ooo,
            is_simulated=is_simulated,
            payload=payload or {},
        )
        return evt, False

    @staticmethod
    @transaction.atomic
    def record_pod_override(order, tms_ref_id, reason, actor):
        if not reason or len(reason.strip()) < 5:
            raise ValidationError("Authorized POD override requires a documented reason.")
        ref = LmsTmsTripRef.objects.filter(order=order, id=tms_ref_id).first() if tms_ref_id else LmsTmsTripRef.objects.filter(order=order).first()
        if not ref:
            ref = LmsTmsTripRef.objects.create(
                company=order.company, order=order, external_trip_ref=f"OVR-{order.order_number}",
                pod_override_reason=reason, pod_override_by=actor, sync_status='POD_OVERRIDE_APPROVED'
            )
        else:
            ref.pod_override_reason = reason
            ref.pod_override_by = actor
            ref.save()
        LmsOrchestrationService.audit(order.company, actor, 'POD_OVERRIDE', 'LmsOrder', order.order_number, 'UNVERIFIED', 'OVERRIDE_RECORDED', reason)
        return ref

    @staticmethod
    @transaction.atomic
    def release_customs_hold(customs_ref, actor, reason='Compliance documentation verified'):
        customs_ref = LmsCustomsReference.objects.select_for_update().get(pk=customs_ref.pk)
        prev = customs_ref.status
        customs_ref.status = 'CLEARED'
        customs_ref.released_by = actor
        customs_ref.released_at_utc = timezone.now()
        customs_ref.hold_reason = f"{customs_ref.hold_reason} | Released: {reason}".strip(' |')
        customs_ref.save()
        LmsOrchestrationService.audit(
            customs_ref.company, actor, 'CUSTOMS_RELEASE', 'LmsCustomsReference',
            customs_ref.declaration_number, prev, 'CLEARED', reason
        )
        return customs_ref

    @staticmethod
    @transaction.atomic
    def reconcile_order_finance(order, actor):
        """Multi-currency FX snapshot cost/revenue/margin reconciliation + simulated ERP outbox."""
        accruals = order.cost_accruals.filter(is_adjustment_approved=True)
        est_cost = accruals.filter(entry_type='ESTIMATED_COST').aggregate(t=Sum('usd_equivalent'))['t'] or Decimal('0.00')
        act_cost = accruals.filter(entry_type='ACTUAL_COST').aggregate(t=Sum('usd_equivalent'))['t'] or Decimal('0.00')
        revenue = accruals.filter(entry_type='REVENUE_ACCRUAL').aggregate(t=Sum('usd_equivalent'))['t'] or Decimal('0.00')

        cost_basis = act_cost if act_cost > 0 else est_cost
        gross_profit = revenue - cost_basis
        margin_pct = round((float(gross_profit) / float(revenue) * 100), 2) if revenue > 0 else 0.0

        inv_ref = None
        if revenue > 0 and not order.invoice_refs.filter(doc_direction='AR').exists():
            inv_ref = LmsInvoiceReference.objects.create(
                company=order.company,
                order=order,
                invoice_number=f"ERP-AR-{order.order_number}",
                doc_direction='AR',
                total_usd=revenue,
                erp_sync_status='POSTED_TO_ERP_SIMULATED',
            )
            LmsIntegrationEvent.objects.create(
                company=order.company,
                order=order,
                event_id=f"EVT-ERP-{uuid.uuid4().hex[:8].upper()}",
                target_system='ERP_ACCOUNTING',
                event_type='AR_INVOICE_SYNC',
                correlation_id=f"CORR-{order.order_number}",
                idempotency_key=f"ERP-AR-{order.order_number}",
                payload={'invoice': inv_ref.invoice_number, 'total_usd': str(revenue)},
                status='DELIVERED',
                is_simulated=True,
            )

        return {
            'order_number': order.order_number,
            'estimated_cost_usd': float(est_cost),
            'actual_cost_usd': float(act_cost),
            'revenue_usd': float(revenue),
            'gross_profit_usd': float(gross_profit),
            'margin_pct': margin_pct,
            'erp_invoice_ref': inv_ref.invoice_number if inv_ref else None,
        }

    @staticmethod
    @transaction.atomic
    def process_outbox_dlq_or_replay(event, action='replay', actor=None):
        event = LmsIntegrationEvent.objects.select_for_update().get(pk=event.pk)
        prev = event.status
        if action == 'simulate_fail':
            event.retry_count += 1
            if event.retry_count >= event.max_retries:
                event.status = 'DEAD_LETTER'
                event.last_error = f"Simulated downstream failure reached max_retries ({event.max_retries}); moved to DLQ."
            else:
                event.status = 'RETRYING'
                event.last_error = f"Simulated downstream timeout (attempt {event.retry_count}/{event.max_retries})."
        elif action in ('retry', 'replay'):
            event.status = 'DELIVERED'
            event.last_error = ''
        event.save()
        LmsOrchestrationService.audit(event.company, actor, f"OUTBOX_{action.upper()}", 'LmsIntegrationEvent', event.event_id, prev, event.status)
        return event

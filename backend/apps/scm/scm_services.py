"""
GlobSuite SCM Domain Services
Implements demand forecast versioning, multi-echelon MOQ/safety-stock netting,
procurement PO release gating, idempotent supplier ASN ingestion, ATP check against
live WMS stock, multi-currency landed cost/PPV, and DLQ/replay outbox handling.
"""
import math
import uuid
from decimal import Decimal
from django.db import transaction
from django.db.models import Sum
from django.core.exceptions import ValidationError
from django.utils import timezone

from .scm_models import (
    ScmForecast, ScmForecastVersion, ScmSupplyPlan, ScmRequisition,
    ScmRfq, ScmBid, ScmSourcingAward, ScmPurchaseOrder, ScmPoLine,
    ScmReplenishment, ScmCustomerOrder, ScmAtpResult, ScmTradeComplianceRef,
    ScmQualityResult, ScmLandedCost, ScmInvoiceReference,
    ScmIntegrationEvent, ScmAuditLog, ScmRiskAssessment,
)
from .scm_adapters import ScmSourceAdapterService


class ScmPlanningProcurementService:
    """Backend-enforced business logic for GlobSuite SCM."""

    @staticmethod
    def audit(company, actor, action, entity_type, entity_id, prev='', new='', reason=''):
        role = getattr(actor, 'platform_role', None) or getattr(actor, 'company_role', None) or 'SYSTEM'
        ScmAuditLog.objects.create(
            company=company,
            actor=actor if actor and getattr(actor, 'pk', None) else None,
            actor_role=role,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            previous_state=str(prev),
            new_state=str(new),
            reason=reason,
        )

    @staticmethod
    @transaction.atomic
    def override_forecast(forecast, new_consensus_qty, reason, actor):
        forecast = ScmForecast.objects.select_for_update().get(pk=forecast.pk)
        if forecast.is_locked:
            raise ValidationError(f"Forecast {forecast.forecast_code} is locked after S&OP publication.")
        prev_qty = forecast.consensus_qty
        next_ver = forecast.current_version + 1
        ScmForecastVersion.objects.create(
            forecast=forecast,
            version_number=next_ver,
            baseline_qty=forecast.statistical_baseline_qty,
            override_qty=Decimal(str(new_consensus_qty)),
            reason=reason or 'Planner consensus override',
            created_by=actor if getattr(actor, 'pk', None) else None,
            approved_by=actor if getattr(actor, 'pk', None) else None,
        )
        forecast.consensus_qty = Decimal(str(new_consensus_qty))
        forecast.current_version = next_ver
        # Recompute MAPE and Bias against historical baseline if available
        if forecast.historical_actual_qty > 0:
            err = abs(forecast.consensus_qty - forecast.historical_actual_qty)
            forecast.mape_pct = ((err / forecast.historical_actual_qty) * Decimal('100')).quantize(Decimal('0.01'))
            forecast.bias_pct = (((forecast.consensus_qty - forecast.historical_actual_qty) / forecast.historical_actual_qty) * Decimal('100')).quantize(Decimal('0.01'))
        forecast.save()
        ScmPlanningProcurementService.audit(forecast.company, actor, 'FORECAST_OVERRIDE', 'ScmForecast', forecast.forecast_code, str(prev_qty), str(new_consensus_qty), reason)
        return forecast

    @staticmethod
    @transaction.atomic
    def run_supply_netting(company, plant, sku, gross_demand_qty, forecast=None, actor=None):
        """
        Net demand against live WMS usable stock + open PO in-transit + safety stock,
        then apply MOQ and pack_multiple rules cleanly.
        """
        stock_info = ScmSourceAdapterService.get_wms_usable_stock(company, sku.sku_code)
        usable = int(stock_info['usable_available_qty'])
        in_transit = ScmPoLine.objects.filter(
            purchase_order__company=company,
            purchase_order__plant=plant,
            sku=sku,
            purchase_order__status__in=('RELEASED', 'ACKNOWLEDGED', 'ASN_SHIPPED'),
        ).aggregate(t=Sum('quantity'))['t'] or 0

        gross = int(gross_demand_qty)
        safety = int(sku.safety_stock_qty)
        net_req = max(0, (gross + safety) - (usable + in_transit))

        rec_qty = 0
        if net_req > 0:
            qty_with_moq = max(net_req, int(sku.moq))
            pack = max(1, int(sku.pack_multiple))
            rec_qty = int(math.ceil(qty_with_moq / pack) * pack)

        plan = ScmSupplyPlan.objects.create(
            company=company,
            plant=plant,
            sku=sku,
            forecast=forecast,
            plan_number=f"SPL-{sku.sku_code}-{uuid.uuid4().hex[:5].upper()}",
            gross_demand_qty=gross,
            on_hand_usable_qty=usable,
            in_transit_qty=in_transit,
            safety_stock_qty=safety,
            net_requirement_qty=net_req,
            recommended_order_qty=rec_qty,
            is_shortage_flagged=(usable < safety),
        )
        if rec_qty > 0:
            ScmReplenishment.objects.create(
                company=company, plant=plant, sku=sku,
                replenishment_number=f"REP-{uuid.uuid4().hex[:7].upper()}",
                quantity=rec_qty, status='RECOMMENDED',
            )
        ScmPlanningProcurementService.audit(company, actor, 'SUPPLY_NETTING', 'ScmSupplyPlan', plan.plan_number, '0', str(rec_qty), f"NetReq={net_req}, Usable={usable}")
        return plan

    @staticmethod
    @transaction.atomic
    def approve_requisition(req, approver):
        req = ScmRequisition.objects.select_for_update().get(pk=req.pk)
        prev = req.status
        req.status = 'APPROVED'
        req.approved_by = approver if getattr(approver, 'pk', None) else None
        req.save()
        ScmPlanningProcurementService.audit(req.company, approver, 'APPROVE_REQUISITION', 'ScmRequisition', req.req_number, prev, 'APPROVED')
        return req

    @staticmethod
    @transaction.atomic
    def award_rfq(rfq, bid, approver):
        rfq = ScmRfq.objects.select_for_update().get(pk=rfq.pk)
        if bid.rfq_id != rfq.id:
            raise ValidationError("Bid does not belong to selected RFQ.")
        if bid.supplier.status != 'APPROVED':
            raise ValidationError(f"Supplier {bid.supplier.supplier_code} is {bid.supplier.status} and cannot receive sourcing award.")

        ScmBid.objects.filter(rfq=rfq).update(is_awarded=False)
        bid.is_awarded = True
        bid.save()
        rfq.status = 'AWARDED'
        rfq.save()

        savings = max(Decimal('0.00'), (rfq.target_price_usd - bid.unit_price) * Decimal(str(rfq.quantity)))
        award = ScmSourcingAward.objects.create(
            company=rfq.company, rfq=rfq, winning_bid=bid, supplier=bid.supplier,
            award_number=f"AWD-{uuid.uuid4().hex[:7].upper()}",
            savings_usd=savings.quantize(Decimal('0.01')),
            approved_by=approver if getattr(approver, 'pk', None) else None,
        )
        ScmPlanningProcurementService.audit(rfq.company, approver, 'AWARD_RFQ', 'ScmSourcingAward', award.award_number, 'EVALUATING', 'AWARDED', f"Supplier={bid.supplier.supplier_code}")
        return award

    @staticmethod
    @transaction.atomic
    def release_purchase_order(po, releaser):
        """
        Enforce procurement governance:
        - Supplier must be APPROVED and have no unapproved bank_change_pending_approval
        - PO must have approved Requisition AND/OR SourcingAward (or already be APPROVED)
        - Trade Compliance hold must not be active
        """
        po = ScmPurchaseOrder.objects.select_for_update().get(pk=po.pk)
        if po.supplier.status != 'APPROVED':
            raise ValidationError(f"Cannot release PO to {po.supplier.status} supplier {po.supplier.supplier_code}.")
        if po.supplier.bank_change_pending_approval:
            raise ValidationError("Blocked: supplier bank change awaits finance approval.")
        if po.requisition and po.requisition.status != 'APPROVED':
            raise ValidationError("Cannot release PO before linked requisition receives budget approval.")
        if not po.sourcing_award and po.status != 'APPROVED':
            raise ValidationError("PO release requires a Sourcing Award or explicit Spend Approval (APPROVED status).")
        if ScmTradeComplianceRef.objects.filter(purchase_order=po, hold_active=True).exists():
            raise ValidationError("Blocked by active Trade Compliance Hold on PO.")

        prev = po.status
        po.status = 'RELEASED'
        po.approved_by = releaser if getattr(releaser, 'pk', None) else po.approved_by
        po.save()
        ScmPlanningProcurementService.audit(po.company, releaser, 'RELEASE_PO', 'ScmPurchaseOrder', po.po_number, prev, 'RELEASED')
        return po

    @staticmethod
    @transaction.atomic
    def supplier_submit_asn(po, idempotency_key, asn_ref, promised_date, actor=None):
        """Idempotent supplier collaboration event: ACK + ASN dispatch -> WMS ASN creation."""
        existing = ScmIntegrationEvent.objects.filter(company=po.company, idempotency_key=idempotency_key).first()
        if existing:
            return po, None, True

        po = ScmPurchaseOrder.objects.select_for_update().get(pk=po.pk)
        if po.status not in ('RELEASED', 'ACKNOWLEDGED'):
            raise ValidationError(f"Supplier ASN requires PO in RELEASED or ACKNOWLEDGED state (current: {po.status}).")

        wms_asn = ScmSourceAdapterService.create_wms_asn_from_po(po, actor=actor)
        po.status = 'ASN_SHIPPED'
        po.asn_reference = asn_ref or (wms_asn.asn_number if wms_asn else f"ASN-{po.po_number}")
        if promised_date:
            po.supplier_promised_date = promised_date
        po.linked_wms_asn = wms_asn
        po.save()

        ScmIntegrationEvent.objects.create(
            company=po.company,
            event_id=f"EVT-ASN-{uuid.uuid4().hex[:7].upper()}",
            source_system='SUPPLIER_PORTAL',
            event_type='SUPPLIER_ASN_SUBMITTED',
            correlation_id=po.po_number,
            idempotency_key=idempotency_key,
            payload={'po_number': po.po_number, 'asn_ref': po.asn_reference},
            status='DELIVERED',
            is_simulated=True,
        )
        ScmPlanningProcurementService.audit(po.company, actor, 'SUPPLIER_ASN', 'ScmPurchaseOrder', po.po_number, 'RELEASED', 'ASN_SHIPPED', po.asn_reference)
        return po, wms_asn, False

    @staticmethod
    @transaction.atomic
    def check_atp_and_allocate_order(cust_order, actor=None):
        """Check live WMS usable stock excluding holds/expired, confirm ATP & link LMS shipment."""
        cust_order = ScmCustomerOrder.objects.select_for_update().get(pk=cust_order.pk)
        stock = ScmSourceAdapterService.get_wms_usable_stock(cust_order.company, cust_order.sku.sku_code)
        avail = int(stock['usable_available_qty'])
        promised = min(cust_order.ordered_qty, avail)
        shortfall = max(0, cust_order.ordered_qty - promised)

        atp = ScmAtpResult.objects.create(
            company=cust_order.company,
            customer_order=cust_order,
            requested_qty=cust_order.ordered_qty,
            wms_available_qty=avail,
            promised_qty=promised,
            shortfall_qty=shortfall,
        )
        if promised > 0:
            cust_order.allocated_qty = promised
            cust_order.status = 'ATP_CONFIRMED'
            cust_order.save()
        ScmSourceAdapterService.link_execution_shipment(customer_order=cust_order)
        ScmPlanningProcurementService.audit(cust_order.company, actor, 'ATP_CHECK', 'ScmCustomerOrder', cust_order.order_number, 'OPEN', cust_order.status, f"Promised={promised}/{cust_order.ordered_qty}")
        return atp, cust_order

    @staticmethod
    @transaction.atomic
    def post_landed_cost_and_erp_invoice(po, material_cost, freight_cost, duty_cost, insurance_cost, currency, fx_rate, actor=None):
        lc = ScmLandedCost.objects.create(
            company=po.company,
            purchase_order=po,
            material_cost=Decimal(str(material_cost)),
            freight_cost=Decimal(str(freight_cost)),
            customs_duty_cost=Decimal(str(duty_cost)),
            insurance_cost=Decimal(str(insurance_cost)),
            currency=currency,
            fx_rate_to_usd=Decimal(str(fx_rate)),
        )
        inv = ScmInvoiceReference.objects.create(
            company=po.company,
            purchase_order=po,
            invoice_number=f"ERP-AP-{po.po_number}-{uuid.uuid4().hex[:4].upper()}",
            amount_usd=lc.total_landed_usd,
        )
        ScmPlanningProcurementService.audit(po.company, actor, 'LANDED_COST_ERP_MATCH', 'ScmPurchaseOrder', po.po_number, '', str(lc.total_landed_usd), inv.invoice_number)
        return lc, inv

    @staticmethod
    @transaction.atomic
    def ingest_event_or_dlq(company, idempotency_key, event_sequence, source_system='SUPPLIER_PORTAL', event_type='ASN_UPDATE', payload=None, action='ingest'):
        existing = ScmIntegrationEvent.objects.filter(company=company, idempotency_key=idempotency_key).first()
        if existing and action == 'ingest':
            return existing, True

        latest_seq = ScmIntegrationEvent.objects.filter(company=company).order_by('-event_sequence').values_list('event_sequence', flat=True).first() or 0
        evt = ScmIntegrationEvent.objects.create(
            company=company,
            event_id=f"EVT-{uuid.uuid4().hex[:8].upper()}",
            source_system=source_system,
            event_type=event_type,
            correlation_id=f"CORR-{uuid.uuid4().hex[:8].upper()}",
            idempotency_key=idempotency_key,
            event_sequence=event_sequence,
            is_out_of_order=(event_sequence < latest_seq),
            payload=payload or {},
            status='DELIVERED',
            is_simulated=True,
        )
        return evt, False

    @staticmethod
    @transaction.atomic
    def process_dlq_replay(event, action='replay', actor=None):
        event = ScmIntegrationEvent.objects.select_for_update().get(pk=event.pk)
        prev = event.status
        if action == 'simulate_fail':
            event.retry_count += 1
            if event.retry_count >= event.max_retries:
                event.status = 'DEAD_LETTER'
                event.last_error = f"Max retries ({event.max_retries}) exhausted -> Dead-Letter Queue."
            else:
                event.status = 'RETRYING'
                event.last_error = f"Simulated connector timeout ({event.retry_count}/{event.max_retries})."
        else:
            event.status = 'DELIVERED'
            event.last_error = ''
        event.save()
        ScmPlanningProcurementService.audit(event.company, actor, f"SCM_OUTBOX_{action.upper()}", 'ScmIntegrationEvent', event.event_id, prev, event.status)
        return event

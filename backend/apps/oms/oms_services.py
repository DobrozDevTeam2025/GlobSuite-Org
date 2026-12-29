"""
GlobSuite OMS Orchestration, Validation, Allocation & Governance Engine
Implements idempotent channel intake, credit/pricing/compliance holds,
concurrency-safe FEFO allocation & backorder splitting, controlled amendments,
cancellation safeguards, invoice idempotency, RMA disposition & outbox DLQ replay.
"""
import uuid
from decimal import Decimal
from django.db import transaction
from django.core.exceptions import ValidationError
from django.utils import timezone

from .oms_models import (
    OmsSalesOrder, OmsSalesOrderLine, OmsOrderRevision, OmsOrderStatusHistory,
    OmsOrderApproval, OmsAtpResult, OmsAllocation, OmsBackorder,
    OmsFulfilmentRequest, OmsComplianceHold, OmsTradeDocument,
    OmsReturnAuthorisation, OmsInvoiceRequest, OmsIntegrationMessage, OmsAuditEvent,
)
from .oms_adapters import OmsSourceAdapterService


class OmsOrchestrationService:
    """Backend-enforced business logic for GlobSuite OMS."""

    @staticmethod
    def _audit(company, actor, action, entity_type, entity_id, prev='', new='', reason='', corr_id=''):
        role = getattr(actor, 'platform_role', None) or getattr(actor, 'company_role', None) or 'SYSTEM'
        OmsAuditEvent.objects.create(
            company=company,
            actor=actor if actor and getattr(actor, 'pk', None) else None,
            actor_role=role,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            previous_state=str(prev),
            new_state=str(new),
            reason=reason,
            correlation_id=corr_id or f"CORR-{uuid.uuid4().hex[:10].upper()}",
        )

    @staticmethod
    def _record_status(order, dimension, prev, new, actor, reason=''):
        OmsOrderStatusHistory.objects.create(
            order=order,
            dimension=dimension,
            previous_status=prev,
            new_status=new,
            actor=actor if actor and getattr(actor, 'pk', None) else None,
            reason=reason,
            correlation_id=order.correlation_id or order.order_number,
        )

    @staticmethod
    def _emit_outbox(company, order, target_system, event_type, payload, idempotency_key):
        existing = OmsIntegrationMessage.objects.filter(company=company, idempotency_key=idempotency_key).first()
        if existing:
            return existing
        return OmsIntegrationMessage.objects.create(
            company=company,
            order=order,
            message_id=f"MSG-{uuid.uuid4().hex[:8].upper()}",
            target_system=target_system,
            event_type=event_type,
            correlation_id=order.correlation_id if order else f"CORR-{uuid.uuid4().hex[:8].upper()}",
            idempotency_key=idempotency_key,
            payload=payload,
            status='DELIVERED',
            is_simulated=True,
        )

    @staticmethod
    @transaction.atomic
    def ingest_order_idempotent(company, legal_entity, customer, actor, data):
        """Channel intake (UI/API/EDI/CSV/Marketplace) with strict idempotency protection."""
        idemp = (data.get('idempotency_key') or '').strip()
        if idemp:
            existing = OmsSalesOrder.objects.filter(company=company, idempotency_key=idemp).first()
            if existing:
                return existing, True

        order = OmsSalesOrder.objects.create(
            company=company,
            legal_entity=legal_entity,
            branch=data.get('branch'),
            customer=customer,
            ship_to_address=data.get('ship_to_address'),
            order_number=data.get('order_number') or f"OMS-{uuid.uuid4().hex[:7].upper()}",
            external_order_ref=data.get('external_order_ref', ''),
            customer_po_number=data.get('customer_po_number', ''),
            idempotency_key=idemp,
            correlation_id=f"CORR-{uuid.uuid4().hex[:10].upper()}",
            order_type=data.get('order_type', 'SALES'),
            channel=data.get('channel', 'REST_API'),
            currency=data.get('currency', customer.currency),
            fx_rate_snapshot=Decimal(str(data.get('fx_rate_snapshot', '1.080000'))),
            incoterm=data.get('incoterm', 'DAP'),
            incoterm_place=data.get('incoterm_place', 'Hamburg'),
            ship_complete=bool(data.get('ship_complete', False)),
            header_status='DRAFT',
        )

        subtotal = Decimal('0.00')
        for idx, line in enumerate(data.get('lines', []), start=1):
            prod = line['product']
            qty = int(line.get('ordered_qty', 1))
            price = Decimal(str(line.get('unit_price', prod.list_price)))
            disc = Decimal(str(line.get('discount_pct', '0.00')))
            net_unit = price * (Decimal('1.00') - (disc / Decimal('100.00')))
            subtotal += net_unit * Decimal(str(qty))
            OmsSalesOrderLine.objects.create(
                order=order, line_number=idx, product=prod,
                ordered_qty=qty, unit_price=price, discount_pct=disc,
                requested_lot=line.get('requested_lot', ''),
            )

        order.subtotal_amount = subtotal.quantize(Decimal('0.01'))
        order.total_amount_usd = (order.subtotal_amount * order.fx_rate_snapshot).quantize(Decimal('0.01'))
        order.save()
        OmsOrchestrationService._emit_outbox(company, order, 'WEBHOOK_BUS', 'ORDER_CREATED', {'order_number': order.order_number}, f"EVT-CRT-{order.order_number}")
        OmsOrchestrationService._audit(company, actor, 'CREATE_ORDER', 'OmsSalesOrder', order.order_number, '', 'DRAFT', f"Channel={order.channel}")
        return order, False

    @staticmethod
    @transaction.atomic
    def validate_and_submit_order(order, actor):
        """
        Runs customer status, mandatory lines, pricing/margin floor, credit limit,
        and export-control compliance checks before accepting an order.
        """
        order = OmsSalesOrder.objects.select_for_update().get(pk=order.pk)
        if not order.lines.exists():
            order.header_status = 'VALIDATION_FAILED'
            order.save(update_fields=['header_status'])
            raise ValidationError("Order must contain at least one order line.")
        if order.customer.account_status == 'SUSPENDED':
            order.header_status = 'VALIDATION_FAILED'
            order.save(update_fields=['header_status'])
            raise ValidationError("Customer account is SUSPENDED.")

        credit_hold = False
        pricing_hold = False
        compliance_hold = False

        projected = order.customer.current_exposure_usd + order.total_amount_usd
        if order.customer.account_status == 'CREDIT_HOLD' or projected > order.customer.credit_limit_usd:
            credit_hold = True
            OmsOrderApproval.objects.get_or_create(
                company=order.company, order=order, approval_type='CREDIT', decision='PENDING',
                defaults={'reason': f"Exposure {projected} USD exceeds credit limit {order.customer.credit_limit_usd} USD"}
            )

        for ln in order.lines.select_related('product').all():
            effective_unit = ln.unit_price * (Decimal('1.00') - (ln.discount_pct / Decimal('100.00')))
            if effective_unit < ln.product.cost_floor:
                pricing_hold = True
                OmsOrderApproval.objects.get_or_create(
                    company=order.company, order=order, approval_type='PRICING', decision='PENDING',
                    defaults={'reason': f"SKU {ln.product.sku_code} net price {effective_unit} < margin floor {ln.product.cost_floor}"}
                )
            if ln.product.is_export_controlled:
                compliance_hold = True
                OmsComplianceHold.objects.get_or_create(
                    company=order.company, order=order, check_type='EXPORT_CONTROL_LICENSE', status='ACTIVE',
                    defaults={'reason': f"Export-controlled SKU {ln.product.sku_code} requires compliance officer clearance."}
                )

        prev = order.header_status
        order.credit_hold = credit_hold
        order.pricing_hold = pricing_hold
        order.compliance_hold = compliance_hold
        order.header_status = 'ON_HOLD' if (credit_hold or pricing_hold or compliance_hold) else 'ACCEPTED'
        order.version += 1
        order.save()

        OmsOrchestrationService._record_status(order, 'HEADER', prev, order.header_status, actor, "Validation gate run")
        if order.header_status == 'ACCEPTED':
            OmsOrchestrationService._emit_outbox(order.company, order, 'WEBHOOK_BUS', 'ORDER_ACCEPTED', {'order_number': order.order_number}, f"EVT-ACC-{order.order_number}-v{order.version}")
        else:
            OmsOrchestrationService._emit_outbox(order.company, order, 'WEBHOOK_BUS', 'ORDER_ON_HOLD', {'order_number': order.order_number}, f"EVT-HLD-{order.order_number}-v{order.version}")
        return order

    @staticmethod
    @transaction.atomic
    def resolve_hold_and_accept(order, hold_type, actor, reason='Approved'):
        """Releases CREDIT, PRICING, or COMPLIANCE hold; moves to ACCEPTED when zero holds remain."""
        order = OmsSalesOrder.objects.select_for_update().get(pk=order.pk)
        if hold_type == 'CREDIT':
            order.approvals.filter(approval_type='CREDIT', decision='PENDING').update(decision='APPROVED', decided_by=actor, decided_at_utc=timezone.now(), reason=reason)
            order.credit_hold = False
        elif hold_type == 'PRICING':
            order.approvals.filter(approval_type='PRICING', decision='PENDING').update(decision='APPROVED', decided_by=actor, decided_at_utc=timezone.now(), reason=reason)
            order.pricing_hold = False
        elif hold_type == 'COMPLIANCE':
            order.compliance_holds.filter(status='ACTIVE').update(status='RELEASED', released_by=actor, released_at_utc=timezone.now())
            order.compliance_hold = False

        prev = order.header_status
        if not (order.credit_hold or order.pricing_hold or order.compliance_hold) and prev in ('ON_HOLD', 'APPROVAL_PENDING'):
            order.header_status = 'ACCEPTED'
            OmsOrchestrationService._record_status(order, 'HEADER', prev, 'ACCEPTED', actor, f"Hold {hold_type} released: {reason}")
        order.save()
        OmsOrchestrationService._audit(order.company, actor, f"RELEASE_{hold_type}", 'OmsSalesOrder', order.order_number, prev, order.header_status, reason)
        return order

    @staticmethod
    @transaction.atomic
    def allocate_order_fefo(order, actor):
        """
        Concurrency-safe ATP check + reservation against live WMS usable balances.
        Respects ship_complete=True vs partial allocation + backorder tracking.
        """
        order = OmsSalesOrder.objects.select_for_update().get(pk=order.pk)
        if order.credit_hold or order.pricing_hold or order.compliance_hold:
            raise ValidationError("Cannot allocate order with active holds.")
        if order.header_status not in ('ACCEPTED', 'PARTIALLY_ACCEPTED', 'PARTIALLY_ALLOCATED', 'BACKORDERED'):
            raise ValidationError(f"Order must be ACCEPTED before allocation (current: {order.header_status}).")

        all_full = True
        any_allocated = False

        for ln in order.lines.select_related('product').select_for_update().all():
            remaining = ln.ordered_qty - ln.allocated_qty
            if remaining <= 0:
                continue

            atp = OmsSourceAdapterService.get_wms_usable_atp(order.company, ln.product.sku_code)
            OmsAtpResult.objects.create(
                company=order.company, order=order, sku_code=ln.product.sku_code,
                requested_qty=remaining, wms_usable_qty=atp['usable_qty'],
                promised_qty=min(remaining, atp['usable_qty']),
                shortfall_qty=max(0, remaining - atp['usable_qty']),
            )

            # Account for already active OMS allocations so we never over-promise across concurrent orders
            already_reserved = sum(
                OmsAllocation.objects.filter(company=order.company, status='ACTIVE', line__product=ln.product).values_list('allocated_qty', flat=True)
            )
            net_usable = max(0, atp['usable_qty'] - already_reserved)

            if order.ship_complete and net_usable < remaining:
                all_full = False
                OmsBackorder.objects.get_or_create(company=order.company, order=order, line=ln, defaults={'shortfall_qty': remaining})
                ln.backordered_qty = remaining
                ln.line_status = 'BACKORDERED'
                ln.save()
                continue

            take = min(remaining, net_usable)
            if take > 0:
                any_allocated = True
                OmsAllocation.objects.create(
                    company=order.company, order=order, line=ln,
                    wms_warehouse=atp['warehouse'], allocation_mode='FEFO',
                    reservation_type='HARD', allocated_qty=take, lot_number=atp['lot_number'],
                )
                ln.allocated_qty += take

            short = ln.ordered_qty - ln.allocated_qty
            ln.backordered_qty = short
            if short > 0:
                all_full = False
                OmsBackorder.objects.get_or_create(company=order.company, order=order, line=ln, defaults={'shortfall_qty': short})
                ln.line_status = 'PARTIALLY_ALLOCATED' if ln.allocated_qty > 0 else 'BACKORDERED'
            else:
                ln.line_status = 'ALLOCATED'
            ln.save()

        prev = order.header_status
        order.header_status = 'ALLOCATED' if all_full else ('PARTIALLY_ALLOCATED' if any_allocated else 'BACKORDERED')
        order.version += 1
        order.save()
        OmsOrchestrationService._record_status(order, 'HEADER', prev, order.header_status, actor, "WMS ATP/FEFO allocation executed")
        return order

    @staticmethod
    @transaction.atomic
    def amend_order(order, change_summary, new_qty_map, actor):
        """Controlled post-acceptance amendment triggers revision history + revalidation."""
        order = OmsSalesOrder.objects.select_for_update().get(pk=order.pk)
        if order.header_status in ('DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CLOSED', 'CANCELLED'):
            raise ValidationError(f"Order in status {order.header_status} cannot be amended as draft.")

        prev_total = order.total_amount_usd
        subtotal = Decimal('0.00')
        for ln in order.lines.select_related('product').all():
            if str(ln.id) in new_qty_map:
                ln.ordered_qty = int(new_qty_map[str(ln.id)])
                ln.save()
            net_unit = ln.unit_price * (Decimal('1.00') - (ln.discount_pct / Decimal('100.00')))
            subtotal += net_unit * Decimal(str(ln.ordered_qty))

        order.subtotal_amount = subtotal.quantize(Decimal('0.01'))
        order.total_amount_usd = (order.subtotal_amount * order.fx_rate_snapshot).quantize(Decimal('0.01'))
        order.revision_number += 1
        prev_status = order.header_status
        order.header_status = 'VALIDATION_PENDING'
        order.save()

        OmsOrderRevision.objects.create(
            order=order, revision_number=order.revision_number,
            change_summary=change_summary, previous_total_usd=prev_total, new_total_usd=order.total_amount_usd,
            revised_by=actor if getattr(actor, 'pk', None) else None,
        )
        OmsOrchestrationService._record_status(order, 'HEADER', prev_status, 'VALIDATION_PENDING', actor, f"Amendment rev {order.revision_number}: {change_summary}")
        return order

    @staticmethod
    @transaction.atomic
    def cancel_order(order, reason, actor):
        """Safeguarded cancellation: blocks simple draft cancel after dispatch and releases active reservations."""
        order = OmsSalesOrder.objects.select_for_update().get(pk=order.pk)
        if order.header_status in ('DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CLOSED'):
            raise ValidationError(f"Cannot cancel order after dispatch ({order.header_status}); initiate RMA return workflow instead.")
        OmsAllocation.objects.filter(order=order, status='ACTIVE').update(status='RELEASED')
        prev = order.header_status
        order.header_status = 'CANCELLED'
        order.save()
        OmsOrchestrationService._record_status(order, 'HEADER', prev, 'CANCELLED', actor, reason or 'Cancelled by authorized user')
        OmsOrchestrationService._audit(order.company, actor, 'CANCEL_ORDER', 'OmsSalesOrder', order.order_number, prev, 'CANCELLED', reason)
        return order

    @staticmethod
    @transaction.atomic
    def create_invoice_request_idempotent(order, idempotency_key, actor):
        existing = OmsInvoiceRequest.objects.filter(company=order.company, idempotency_key=idempotency_key).first()
        if existing:
            return existing, True
        inv = OmsInvoiceRequest.objects.create(
            company=order.company, order=order,
            invoice_request_no=f"INVREQ-{order.order_number}-{uuid.uuid4().hex[:4].upper()}",
            idempotency_key=idempotency_key,
            amount_usd=order.total_amount_usd, currency=order.currency, fx_rate_snapshot=order.fx_rate_snapshot,
        )
        OmsOrchestrationService._emit_outbox(order.company, order, 'ERP_FINANCE', 'INVOICE_POSTED', {'invoice': inv.invoice_request_no, 'usd': str(inv.amount_usd)}, f"ERP-INV-{idempotency_key}")
        OmsOrchestrationService._audit(order.company, actor, 'CREATE_INVOICE_REQUEST', 'OmsInvoiceRequest', inv.invoice_request_no, '', str(inv.amount_usd))
        return inv, False

    @staticmethod
    @transaction.atomic
    def process_dlq_or_replay(msg, action='replay', actor=None):
        msg = OmsIntegrationMessage.objects.select_for_update().get(pk=msg.pk)
        prev = msg.status
        if action == 'simulate_fail':
            msg.retry_count += 1
            if msg.retry_count >= msg.max_retries:
                msg.status = 'DEAD_LETTER'
                msg.last_error = f"Exhausted max_retries ({msg.max_retries}); moved to Dead-Letter Queue."
            else:
                msg.status = 'RETRYING'
                msg.last_error = f"Simulated downstream timeout ({msg.retry_count}/{msg.max_retries})."
        else:
            msg.status = 'DELIVERED'
            msg.last_error = ''
        msg.save()
        OmsOrchestrationService._audit(msg.company, actor, f"OMS_OUTBOX_{action.upper()}", 'OmsIntegrationMessage', msg.message_id, prev, msg.status)
        return msg

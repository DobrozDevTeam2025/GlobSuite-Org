"""
GlobSuite WMS Enterprise Domain Services
Enforces concurrency safety (select_for_update), idempotency keys,
directed put-away capacity/temperature/hazard rules, immutable ledger reversals,
RMA lot/serial traceability, 3PL billing accruals, and outbox integration DLQ/replay.
"""
import uuid
from decimal import Decimal
from django.db import transaction
from django.db.models import Sum
from django.core.exceptions import ValidationError
from django.utils import timezone

from .wms_models import (
    WmsWarehouse, WmsZone, WmsBin, WmsItem, WmsLpn,
    WmsInventoryBalance, WmsInventoryLedger, WmsInventoryHold,
    WmsAsn, WmsAsnLine, WmsReceipt, WmsReceiptLine,
    WmsOrder, WmsOrderLine, WmsTask, WmsCountPlan, WmsCountLine,
    WmsRma, WmsBillingActivity, WmsRateCard,
    WmsTransferOrder, WmsStockAdjustment, WmsQualityInspection,
    WmsDocumentRecord, WmsNotification, WmsIntegrationEvent, WmsAuditLog,
)


class WmsEnterpriseService:
    """Hardened transactional operations for GlobSuite WMS."""

    @staticmethod
    def _audit(company, actor, action, entity_type, entity_id, prev_state='', new_state='', reason='', correlation_id=''):
        role_name = getattr(actor, 'platform_role', None) or getattr(actor, 'company_role', None) or 'SYSTEM'
        WmsAuditLog.objects.create(
            company=company,
            actor=actor if actor and getattr(actor, 'pk', None) else None,
            actor_role=role_name,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            previous_state=str(prev_state),
            new_state=str(new_state),
            reason=reason,
            correlation_id=correlation_id or f"CORR-{uuid.uuid4().hex[:10].upper()}",
        )

    @staticmethod
    def _emit_outbox(company, warehouse, event_type, target_system, payload, idempotency_key='', simulate_timeout=False):
        corr_id = f"CORR-{uuid.uuid4().hex[:12].upper()}"
        if idempotency_key:
            existing = WmsIntegrationEvent.objects.filter(
                company=company,
                idempotency_key=idempotency_key,
                event_type=event_type,
            ).first()
            if existing:
                return existing

        return WmsIntegrationEvent.objects.create(
            company=company,
            warehouse=warehouse,
            event_id=f"EVT-{uuid.uuid4().hex[:10].upper()}",
            event_type=event_type,
            target_system=target_system,
            correlation_id=corr_id,
            idempotency_key=idempotency_key,
            payload=payload,
            status='RETRYING' if simulate_timeout else 'DELIVERED',
            retry_count=1 if simulate_timeout else 0,
            last_error='Simulated downstream timeout: awaiting retry' if simulate_timeout else '',
            is_simulated=True,
            dispatched_at=None if simulate_timeout else timezone.now(),
        )

    @staticmethod
    @transaction.atomic
    def process_inbound_receipt_idempotent(
        company, warehouse, user, asn=None, dock=None,
        vehicle_plate='', seal_number='', container_number='',
        idempotency_key='', lines=None
    ):
        """
        Idempotent inbound receiving workflow.
        Duplicate idempotency_key returns existing receipt without double-posting stock.
        """
        lines = lines or []
        if idempotency_key:
            existing = WmsReceipt.objects.select_for_update().filter(
                company=company, idempotency_key=idempotency_key
            ).first()
            if existing:
                return existing, True

        staging_zone = WmsZone.objects.filter(
            warehouse=warehouse, zone_type='RECEIVING_STAGING'
        ).first() or WmsZone.objects.filter(warehouse=warehouse).first()
        staging_bin = WmsBin.objects.filter(
            zone=staging_zone, is_blocked=False
        ).first() if staging_zone else WmsBin.objects.filter(warehouse=warehouse, is_blocked=False).first()

        if not staging_bin:
            raise ValidationError("No active receiving/staging bin configured in warehouse.")

        receipt = WmsReceipt.objects.create(
            company=company,
            warehouse=warehouse,
            asn=asn,
            receipt_number=f"GRN-{uuid.uuid4().hex[:8].upper()}",
            dock=dock,
            vehicle_plate=vehicle_plate,
            seal_number=seal_number,
            container_number=container_number,
            status='CLOSED',
            idempotency_key=idempotency_key or '',
            received_by=user if getattr(user, 'pk', None) else None,
            receiving_end=timezone.now(),
        )

        total_lines_count = 0
        for line_data in lines:
            item = line_data['item']
            if item.company_id != company.id:
                raise ValidationError(f"Item {item.sku_code} belongs to another tenant.")
            qty = int(line_data.get('received_quantity', 0) or line_data.get('quantity_received', 0))
            damaged = int(line_data.get('damaged_quantity', 0) or line_data.get('quantity_damaged', 0))
            lot_no = line_data.get('lot_number', '') or ''
            serial_no = line_data.get('serial_number', '') or ''
            expiry = line_data.get('expiry_date')
            good_qty = max(0, qty - damaged)

            lpn = WmsLpn.objects.create(
                warehouse=warehouse,
                lpn_code=f"SSCC-{uuid.uuid4().hex[:10].upper()}",
                current_bin=staging_bin,
                status='RECEIVED',
            )
            WmsReceiptLine.objects.create(
                receipt=receipt,
                item=item,
                lpn=lpn,
                quantity_received=qty,
                quantity_damaged=damaged,
                lot_number=lot_no,
                serial_number=serial_no,
                expiry_date=expiry,
                destination_bin=staging_bin,
            )

            if good_qty > 0:
                bal, _ = WmsInventoryBalance.objects.select_for_update().get_or_create(
                    warehouse=warehouse,
                    zone=staging_bin.zone,
                    item=item,
                    bin=staging_bin,
                    lpn=lpn,
                    lot_number=lot_no,
                    serial_number=serial_no,
                    stock_status='AVAILABLE',
                    defaults={
                        'client_owner_name': item.client_owner_name,
                        'expiry_date': expiry,
                        'quantity_on_hand': 0,
                        'quantity_available': 0,
                    }
                )
                bal.quantity_on_hand += good_qty
                bal.quantity_available += good_qty
                bal.save()

                WmsInventoryLedger.objects.create(
                    warehouse=warehouse,
                    item=item,
                    bin_destination=staging_bin,
                    lpn=lpn.lpn_code,
                    lot_number=lot_no,
                    transaction_type='RECEIPT',
                    quantity=good_qty,
                    reference_doc_type='GRN',
                    reference_doc_number=receipt.receipt_number,
                    reason_code=idempotency_key or 'INBOUND_RECEIPT',
                    operator=user if getattr(user, 'pk', None) else None,
                )

            if damaged > 0:
                dmg_bal, _ = WmsInventoryBalance.objects.select_for_update().get_or_create(
                    warehouse=warehouse,
                    zone=staging_bin.zone,
                    item=item,
                    bin=staging_bin,
                    lpn=lpn,
                    lot_number=lot_no,
                    serial_number=serial_no,
                    stock_status='DAMAGED',
                    defaults={
                        'client_owner_name': item.client_owner_name,
                        'expiry_date': expiry,
                        'quantity_on_hand': 0,
                        'quantity_available': 0,
                    }
                )
                dmg_bal.quantity_on_hand += damaged
                dmg_bal.save()
                WmsInventoryLedger.objects.create(
                    warehouse=warehouse,
                    item=item,
                    bin_destination=staging_bin,
                    lpn=lpn.lpn_code,
                    lot_number=lot_no,
                    transaction_type='HOLD',
                    quantity=damaged,
                    reference_doc_type='GRN',
                    reference_doc_number=receipt.receipt_number,
                    reason_code='DAMAGED_ON_RECEIPT',
                    operator=user if getattr(user, 'pk', None) else None,
                )

            WmsTask.objects.create(
                warehouse=warehouse,
                task_number=f"TSK-PA-{uuid.uuid4().hex[:7].upper()}",
                task_type='PUTAWAY',
                status='PENDING',
                source_bin=staging_bin,
                item=item,
                lpn=lpn,
                lot_number=lot_no,
                quantity_requested=good_qty if good_qty > 0 else qty,
            )
            total_lines_count += 1

        if asn:
            asn.status = 'CLOSED'
            asn.save(update_fields=['status'])

        rate_card = WmsRateCard.objects.filter(
            company=company, charge_basis='PER_RECEIPT_LINE', is_active=True
        ).first()
        unit_rate = rate_card.unit_rate if rate_card else Decimal('3.50')
        client_name = asn.supplier_name if asn else (rate_card.client_name if rate_card else '3PL Client')
        if total_lines_count > 0:
            WmsBillingActivity.objects.create(
                company=company,
                warehouse=warehouse,
                activity_number=f"BIL-{uuid.uuid4().hex[:8].upper()}",
                client_name=client_name,
                activity_type='PALLET_RECEIVING',
                quantity=Decimal(str(total_lines_count)),
                unit_rate=unit_rate,
                invoice_reference=receipt.receipt_number,
            )

        WmsDocumentRecord.objects.create(
            company=company,
            warehouse=warehouse,
            document_number=f"DOC-{uuid.uuid4().hex[:8].upper()}",
            document_type='RECEIPT_CONFIRMATION',
            reference_number=receipt.receipt_number,
            client_owner_name=client_name,
            payload_summary={'lines': total_lines_count, 'vehicle_plate': vehicle_plate},
        )
        WmsEnterpriseService._emit_outbox(
            company=company,
            warehouse=warehouse,
            event_type='INBOUND_RECEIPT_CLOSED',
            target_system='ERP_FINANCE',
            payload={'receipt_number': receipt.receipt_number, 'lines': total_lines_count},
            idempotency_key=idempotency_key,
        )
        WmsEnterpriseService._audit(
            company, user, 'PROCESS_RECEIPT', 'WmsReceipt', receipt.receipt_number,
            'IN_PROGRESS', 'CLOSED', f"Lines={total_lines_count}", idempotency_key
        )
        return receipt, False

    @staticmethod
    def validate_bin_compatibility(item, target_bin, quantity):
        """
        Enforce warehouse business rules:
        - Bin must not be blocked or frozen in an active cycle count
        - Bin weight & volume capacity must not be exceeded
        - Temperature & hazard compatibility (COLD_CHAIN vs AMBIENT; HAZMAT vs non-HAZMAT)
        """
        if target_bin.is_blocked:
            raise ValidationError(f"Bin {target_bin.bin_code} is blocked.")

        frozen_count = WmsCountPlan.objects.filter(
            warehouse=target_bin.warehouse,
            status='IN_PROGRESS',
        ).exists()
        if frozen_count:
            raise ValidationError(f"Bin {target_bin.bin_code} is in an active cycle count warehouse freeze.")

        zone = target_bin.zone
        item_cls = (item.storage_class or 'STANDARD').upper()
        zone_temp = (zone.temperature_class or 'AMBIENT').upper()
        zone_type = (zone.zone_type or '').upper()

        if item_cls == 'COLD_CHAIN' and zone_temp == 'AMBIENT' and zone_type != 'COLD_CHAIN':
            raise ValidationError(
                f"Incompatible storage climate: COLD_CHAIN item {item.sku_code} cannot be placed in AMBIENT zone {zone.code}."
            )
        if item_cls == 'HAZMAT' and zone_type not in ('HAZMAT_SECURE', 'RETURNS_QUARANTINE'):
            raise ValidationError(
                f"Dangerous goods segregation violation: HAZMAT item {item.sku_code} requires HAZMAT_SECURE zone (attempted {zone_type})."
            )

        existing_weight = Decimal('0.00')
        existing_vol = Decimal('0.0000')
        for b in WmsInventoryBalance.objects.filter(bin=target_bin, quantity_on_hand__gt=0).select_related('item'):
            existing_weight += Decimal(str(b.quantity_on_hand)) * b.item.weight_kg
            existing_vol += Decimal(str(b.quantity_on_hand)) * b.item.volume_cbm

        added_weight = Decimal(str(quantity)) * item.weight_kg
        added_vol = Decimal(str(quantity)) * item.volume_cbm

        if target_bin.max_weight_kg and (existing_weight + added_weight) > target_bin.max_weight_kg:
            raise ValidationError(
                f"Bin {target_bin.bin_code} weight limit exceeded: {existing_weight + added_weight}kg > max {target_bin.max_weight_kg}kg."
            )
        if target_bin.max_volume_cbm and (existing_vol + added_vol) > target_bin.max_volume_cbm:
            raise ValidationError(
                f"Bin {target_bin.bin_code} volume limit exceeded: {existing_vol + added_vol}cbm > max {target_bin.max_volume_cbm}cbm."
            )

    @staticmethod
    @transaction.atomic
    def confirm_putaway_validated(task, target_bin, user):
        """Confirm put-away task with bin capacity & storage compatibility enforcement."""
        if target_bin.warehouse_id != task.warehouse_id:
            raise ValidationError("Target bin belongs to a different warehouse.")

        qty = int(task.quantity_requested)
        WmsEnterpriseService.validate_bin_compatibility(task.item, target_bin, qty)

        source_bal = WmsInventoryBalance.objects.select_for_update().filter(
            warehouse=task.warehouse,
            item=task.item,
            bin=task.source_bin,
            lpn=task.lpn,
            stock_status='AVAILABLE',
            quantity_available__gte=qty,
        ).first()
        if not source_bal:
            raise ValidationError("Insufficient available inventory at staging bin for put-away.")

        lot_no = source_bal.lot_number
        serial_no = source_bal.serial_number
        expiry = source_bal.expiry_date

        source_bal.quantity_on_hand -= qty
        source_bal.quantity_available -= qty
        source_bal.save()

        dest_bal, _ = WmsInventoryBalance.objects.select_for_update().get_or_create(
            warehouse=task.warehouse,
            zone=target_bin.zone,
            item=task.item,
            bin=target_bin,
            lpn=task.lpn,
            lot_number=lot_no,
            serial_number=serial_no,
            stock_status='AVAILABLE',
            defaults={
                'client_owner_name': task.item.client_owner_name,
                'expiry_date': expiry,
                'quantity_on_hand': 0,
                'quantity_available': 0,
            }
        )
        dest_bal.quantity_on_hand += qty
        dest_bal.quantity_available += qty
        dest_bal.save()

        lpn_code = task.lpn.lpn_code if task.lpn else ''
        WmsInventoryLedger.objects.create(
            warehouse=task.warehouse,
            item=task.item,
            bin_source=task.source_bin,
            bin_destination=target_bin,
            lpn=lpn_code,
            lot_number=lot_no,
            transaction_type='PUTAWAY',
            quantity=qty,
            reference_doc_type='TASK',
            reference_doc_number=task.task_number,
            reason_code='DIRECTED_PUTAWAY',
            operator=user if getattr(user, 'pk', None) else None,
        )

        if task.lpn:
            task.lpn.current_bin = target_bin
            task.lpn.status = 'PUTAWAY'
            task.lpn.save()

        task.dest_bin = target_bin
        task.quantity_confirmed = qty
        task.status = 'COMPLETED'
        task.completed_at = timezone.now()
        if user and getattr(user, 'pk', None):
            task.assigned_user = user
        task.save()
        return task

    @staticmethod
    @transaction.atomic
    def allocate_order_fefo_locked(order, user=None):
        """
        Concurrency-safe FEFO/FIFO order allocation using select_for_update().
        Strictly blocks:
        - EXPIRED lots (expiry_date <= today)
        - Non-AVAILABLE statuses (QUARANTINE, QUALITY_HOLD, DAMAGED, EXPIRED, BLOCKED)
        - Bins or Items or Lots with ACTIVE WmsInventoryHold
        - Frozen cycle-count zones
        """
        today = timezone.now().date()
        order = WmsOrder.objects.select_for_update().get(pk=order.pk)
        if order.status in ('ALLOCATED', 'PICKING', 'PACKING', 'STAGED', 'DISPATCHED'):
            raise ValidationError(f"Order {order.order_number} is already in status {order.status}.")

        active_holds = WmsInventoryHold.objects.filter(warehouse=order.warehouse, status='ACTIVE')
        held_bin_ids = set(active_holds.filter(bin__isnull=False, lot_number='').values_list('bin_id', flat=True))
        held_lots = set(active_holds.exclude(lot_number='').values_list('lot_number', flat=True))
        has_active_count = WmsCountPlan.objects.filter(
            warehouse=order.warehouse, status='IN_PROGRESS'
        ).exists()

        allocated_tasks = []
        for line in order.lines.select_related('item').all():
            needed = line.ordered_quantity - line.allocated_quantity
            if needed <= 0:
                continue

            # If item itself has a warehouse-wide active hold without specific lot
            if active_holds.filter(item=line.item, lot_number='').exists():
                continue

            balances = (
                WmsInventoryBalance.objects
                .select_for_update()
                .filter(
                    warehouse=order.warehouse,
                    item=line.item,
                    stock_status='AVAILABLE',
                    quantity_available__gt=0,
                    bin__is_blocked=False,
                )
                .exclude(expiry_date__isnull=False, expiry_date__lte=today)
            )
            if held_bin_ids:
                balances = balances.exclude(bin_id__in=held_bin_ids)
            if held_lots:
                balances = balances.exclude(lot_number__in=held_lots)
            if has_active_count:
                counted_bin_ids = set(
                    WmsCountLine.objects.filter(count_plan__warehouse=order.warehouse, count_plan__status='IN_PROGRESS')
                    .values_list('bin_id', flat=True)
                )
                if counted_bin_ids:
                    balances = balances.exclude(bin_id__in=counted_bin_ids)

            balances = balances.order_by('expiry_date', 'created_at')

            for bal in balances:
                if needed <= 0:
                    break
                take = min(needed, bal.quantity_available)
                bal.quantity_available -= take
                bal.quantity_allocated += take
                bal.save()

                line.allocated_quantity += take
                needed -= take

                task = WmsTask.objects.create(
                    warehouse=order.warehouse,
                    task_number=f"TSK-PK-{uuid.uuid4().hex[:7].upper()}",
                    task_type='PICK',
                    status='PENDING',
                    source_bin=bal.bin,
                    item=line.item,
                    lpn=bal.lpn,
                    lot_number=bal.lot_number,
                    quantity_requested=take,
                    order=order,
                )
                allocated_tasks.append(task)

            line.save()

        total_allocated = order.lines.aggregate(total=Sum('allocated_quantity'))['total'] or 0
        if total_allocated > 0:
            prev_status = order.status
            order.status = 'ALLOCATED'
            order.save(update_fields=['status'])
            WmsEnterpriseService._audit(
                order.company, user, 'ALLOCATE_ORDER', 'WmsOrder', order.order_number,
                prev_status, 'ALLOCATED', f"Allocated {total_allocated} units via FEFO lock"
            )
        return order, allocated_tasks

    @staticmethod
    @transaction.atomic
    def dispatch_order_idempotent(order, user=None, idempotency_key=''):
        """Dispatch order, deduct allocated stock cleanly, accrue 3PL billing, and queue TMS outbox event."""
        order = WmsOrder.objects.select_for_update().get(pk=order.pk)
        if order.status == 'DISPATCHED':
            return order, True

        picked_total = 0
        for line in order.lines.select_related('item').all():
            ship_qty = line.picked_quantity if line.picked_quantity > 0 else line.allocated_quantity
            if ship_qty <= 0:
                continue
            picked_total += ship_qty

            alloc_bals = WmsInventoryBalance.objects.select_for_update().filter(
                warehouse=order.warehouse, item=line.item, quantity_allocated__gt=0
            ).order_by('expiry_date', 'created_at')
            rem = ship_qty
            for bal in alloc_bals:
                if rem <= 0:
                    break
                deduct = min(rem, bal.quantity_allocated)
                bal.quantity_allocated -= deduct
                bal.quantity_on_hand = max(0, bal.quantity_on_hand - deduct)
                bal.save()
                rem -= deduct
                WmsInventoryLedger.objects.create(
                    warehouse=order.warehouse,
                    item=line.item,
                    bin_source=bal.bin,
                    lpn=bal.lpn.lpn_code if bal.lpn else '',
                    lot_number=bal.lot_number,
                    transaction_type='DISPATCH',
                    quantity=-deduct,
                    reference_doc_type='ORDER',
                    reference_doc_number=order.order_number,
                    reason_code='ORDER_DISPATCHED',
                    operator=user if getattr(user, 'pk', None) else None,
                )

        prev = order.status
        order.status = 'DISPATCHED'
        order.actual_dispatch_date = timezone.now().date()
        if idempotency_key:
            order.idempotency_key = idempotency_key
        order.save()

        rate_card = WmsRateCard.objects.filter(company=order.company, charge_basis='PER_PICK_UNIT', is_active=True).first()
        unit_rate = rate_card.unit_rate if rate_card else Decimal('1.25')
        if picked_total > 0:
            WmsBillingActivity.objects.create(
                company=order.company,
                warehouse=order.warehouse,
                activity_number=f"BIL-{uuid.uuid4().hex[:8].upper()}",
                client_name=order.client_owner_name or order.customer_name,
                activity_type='CARTON_PICK',
                quantity=Decimal(str(picked_total)),
                unit_rate=unit_rate,
                invoice_reference=order.order_number,
            )

        WmsDocumentRecord.objects.create(
            company=order.company,
            warehouse=order.warehouse,
            document_number=f"DN-{uuid.uuid4().hex[:8].upper()}",
            document_type='DELIVERY_NOTE',
            reference_number=order.order_number,
            client_owner_name=order.client_owner_name or order.customer_name,
            payload_summary={'customer': order.customer_name, 'carrier': order.carrier_name, 'units': picked_total},
        )
        WmsEnterpriseService._emit_outbox(
            company=order.company,
            warehouse=order.warehouse,
            event_type='ORDER_DISPATCHED',
            target_system='GLOBSUITE_TMS',
            payload={'order_number': order.order_number, 'carrier': order.carrier_name, 'shipped_units': picked_total},
            idempotency_key=idempotency_key or f"DISP-{order.order_number}",
        )
        WmsEnterpriseService._audit(order.company, user, 'DISPATCH_ORDER', 'WmsOrder', order.order_number, prev, 'DISPATCHED', f"Units={picked_total}")
        return order, False

    @staticmethod
    @transaction.atomic
    def execute_transfer(company, warehouse, item, from_bin, to_bin, quantity, user, lot_number='', reason='Stock transfer', destination_warehouse=None):
        """Atomic bin-to-bin or inter-warehouse stock transfer with compatibility check."""
        qty = int(Decimal(str(quantity)))
        if qty <= 0:
            raise ValidationError("Transfer quantity must be positive integer.")

        WmsEnterpriseService.validate_bin_compatibility(item, to_bin, qty)

        src_qs = WmsInventoryBalance.objects.select_for_update().filter(
            warehouse=warehouse, item=item, bin=from_bin,
            stock_status='AVAILABLE', quantity_available__gte=qty
        )
        if lot_number:
            src_qs = src_qs.filter(lot_number=lot_number)
        src_bal = src_qs.first()
        if not src_bal:
            raise ValidationError(f"Insufficient available balance of {item.sku_code} in {from_bin.bin_code}.")

        src_bal.quantity_on_hand -= qty
        src_bal.quantity_available -= qty
        src_bal.save()

        dest_wh = destination_warehouse or to_bin.warehouse
        dest_bal, _ = WmsInventoryBalance.objects.select_for_update().get_or_create(
            warehouse=dest_wh, zone=to_bin.zone, item=item, bin=to_bin,
            lot_number=src_bal.lot_number, serial_number=src_bal.serial_number,
            stock_status='AVAILABLE',
            defaults={
                'client_owner_name': item.client_owner_name,
                'expiry_date': src_bal.expiry_date,
                'quantity_on_hand': 0,
                'quantity_available': 0,
            }
        )
        dest_bal.quantity_on_hand += qty
        dest_bal.quantity_available += qty
        dest_bal.save()

        transfer = WmsTransferOrder.objects.create(
            company=company, warehouse=warehouse, destination_warehouse=dest_wh,
            transfer_number=f"TRF-{uuid.uuid4().hex[:8].upper()}",
            transfer_type='INTER_WAREHOUSE' if dest_wh.id != warehouse.id else 'BIN_TO_BIN',
            item=item, from_bin=from_bin, to_bin=to_bin,
            lot_number=src_bal.lot_number, quantity=Decimal(str(qty)), reason=reason,
            status='COMPLETED', executed_by=user if getattr(user, 'pk', None) else None,
            executed_at=timezone.now(),
        )

        WmsInventoryLedger.objects.create(
            warehouse=warehouse, item=item, bin_source=from_bin, bin_destination=to_bin,
            lot_number=src_bal.lot_number, transaction_type='INTERNAL_TRANSFER', quantity=qty,
            reference_doc_type='TRANSFER', reference_doc_number=transfer.transfer_number,
            reason_code=reason, operator=user if getattr(user, 'pk', None) else None,
        )
        WmsEnterpriseService._audit(company, user, 'STOCK_TRANSFER', 'WmsTransferOrder', transfer.transfer_number, 'PLANNED', 'COMPLETED', reason)
        return transfer

    @staticmethod
    @transaction.atomic
    def approve_and_post_adjustment(adjustment, approver):
        """Approve a stock adjustment and post immutable ledger adjustment."""
        adjustment = WmsStockAdjustment.objects.select_for_update().get(pk=adjustment.pk)
        if adjustment.status != 'PENDING_APPROVAL':
            raise ValidationError(f"Adjustment {adjustment.adjustment_number} is already {adjustment.status}.")

        delta_int = int(adjustment.quantity_delta)
        bal, _ = WmsInventoryBalance.objects.select_for_update().get_or_create(
            warehouse=adjustment.warehouse,
            zone=adjustment.bin.zone,
            item=adjustment.item,
            bin=adjustment.bin,
            lot_number=adjustment.lot_number,
            stock_status='AVAILABLE',
            defaults={'client_owner_name': adjustment.item.client_owner_name, 'quantity_on_hand': 0, 'quantity_available': 0}
        )
        new_on_hand = bal.quantity_on_hand + delta_int
        if new_on_hand < 0:
            raise ValidationError("Adjustment would cause negative on-hand stock.")
        bal.quantity_on_hand = new_on_hand
        bal.quantity_available = max(0, bal.quantity_available + delta_int)
        bal.save()

        WmsInventoryLedger.objects.create(
            warehouse=adjustment.warehouse,
            item=adjustment.item,
            bin_destination=adjustment.bin,
            lot_number=adjustment.lot_number,
            transaction_type='ADJUSTMENT_PLUS' if delta_int >= 0 else 'ADJUSTMENT_MINUS',
            quantity=delta_int,
            reference_doc_type='ADJUSTMENT',
            reference_doc_number=adjustment.adjustment_number,
            reason_code=f"{adjustment.reason_code} | {adjustment.evidence_ref}".strip(' |'),
            operator=approver if getattr(approver, 'pk', None) else None,
        )
        adjustment.status = 'APPROVED_POSTED'
        adjustment.approved_by = approver if getattr(approver, 'pk', None) else None
        adjustment.posted_at = timezone.now()
        adjustment.save()
        WmsEnterpriseService._audit(
            adjustment.company, approver, 'APPROVE_ADJUSTMENT', 'WmsStockAdjustment',
            adjustment.adjustment_number, 'PENDING_APPROVAL', 'APPROVED_POSTED', adjustment.reason_code
        )
        return adjustment

    @staticmethod
    @transaction.atomic
    def process_rma_disposition(rma, disposition, user, inspection_notes=''):
        """Execute RMA inspection & disposition preserving lot_number and serial_number traceability."""
        rma = WmsRma.objects.select_for_update().get(pk=rma.pk)
        if rma.status == 'CLOSED':
            raise ValidationError(f"RMA {rma.rma_number} is already closed.")

        prev_disp = rma.disposition
        rma.disposition = disposition
        rma.inspection_notes = inspection_notes or rma.inspection_notes
        rma.status = 'CLOSED'
        rma.received_date = rma.received_date or timezone.now().date()
        rma.save()

        qty_int = int(rma.quantity)
        if rma.item and qty_int > 0:
            target_status = 'AVAILABLE' if disposition == 'RESTOCK_AVAILABLE' else (
                'QUARANTINE' if disposition == 'QUARANTINE_REWORK' else 'DAMAGED'
            )
            dest_bin = WmsBin.objects.filter(warehouse=rma.warehouse, is_blocked=False).first()
            if dest_bin and disposition in ('RESTOCK_AVAILABLE', 'QUARANTINE_REWORK'):
                bal, _ = WmsInventoryBalance.objects.select_for_update().get_or_create(
                    warehouse=rma.warehouse,
                    zone=dest_bin.zone,
                    item=rma.item,
                    bin=dest_bin,
                    lot_number=rma.lot_number,
                    serial_number=rma.serial_number,
                    stock_status=target_status,
                    defaults={
                        'client_owner_name': rma.item.client_owner_name,
                        'quantity_on_hand': 0,
                        'quantity_available': 0,
                    }
                )
                bal.quantity_on_hand += qty_int
                if target_status == 'AVAILABLE':
                    bal.quantity_available += qty_int
                bal.save()

                WmsInventoryLedger.objects.create(
                    warehouse=rma.warehouse,
                    item=rma.item,
                    bin_destination=dest_bin,
                    lot_number=rma.lot_number,
                    transaction_type='RETURN' if disposition == 'RESTOCK_AVAILABLE' else 'HOLD',
                    quantity=qty_int,
                    reference_doc_type='RMA',
                    reference_doc_number=rma.rma_number,
                    reason_code=disposition,
                    operator=user if getattr(user, 'pk', None) else None,
                )

        WmsBillingActivity.objects.create(
            company=rma.company,
            warehouse=rma.warehouse,
            activity_number=f"BIL-{uuid.uuid4().hex[:8].upper()}",
            client_name=rma.customer_name,
            activity_type='QUALITY_INSPECTION',
            quantity=rma.quantity,
            unit_rate=Decimal('4.00'),
            invoice_reference=rma.rma_number,
        )
        WmsEnterpriseService._audit(rma.company, user, 'RMA_DISPOSITION', 'WmsRma', rma.rma_number, prev_disp, disposition, inspection_notes)
        return rma

    @staticmethod
    @transaction.atomic
    def record_quality_inspection(company, warehouse, item, inspector, sample_size=5, defect_count=0, temperature_c=None, humidity_pct=None, result='PASSED', capa_notes='', lot_number='', receipt=None):
        """Record quality inspection; automatically create quarantine hold on FAILED_QUARANTINE."""
        insp = WmsQualityInspection.objects.create(
            company=company, warehouse=warehouse,
            inspection_number=f"QC-{uuid.uuid4().hex[:8].upper()}",
            item=item, receipt=receipt, lot_number=lot_number,
            sample_size=sample_size, defect_count=defect_count,
            temperature_c=temperature_c, humidity_pct=humidity_pct,
            result=result, capa_notes=capa_notes,
            inspector=inspector if getattr(inspector, 'pk', None) else None,
            inspected_at=timezone.now(),
        )
        if result == 'FAILED_QUARANTINE':
            target_bin = WmsBin.objects.filter(warehouse=warehouse).first()
            if target_bin:
                WmsInventoryHold.objects.create(
                    warehouse=warehouse,
                    hold_number=f"HLD-{uuid.uuid4().hex[:7].upper()}",
                    item=item,
                    bin=target_bin,
                    lot_number=lot_number,
                    hold_type='QUALITY_QUARANTINE',
                    reason=f"Auto-quarantine from QC {insp.inspection_number}: {capa_notes}",
                    status='ACTIVE',
                )
            WmsInventoryBalance.objects.filter(
                warehouse=warehouse, item=item, lot_number=lot_number, stock_status='AVAILABLE'
            ).update(stock_status='QUARANTINE', quantity_available=0)
            WmsNotification.objects.create(
                company=company,
                title=f"QC Quarantine Hold Triggered: {item.sku_code}",
                message=f"Inspection {insp.inspection_number} failed with {defect_count} defects. Stock placed on QUARANTINE.",
                severity='CRITICAL',
                correlation_id=insp.inspection_number,
            )
        return insp

    @staticmethod
    @transaction.atomic
    def process_integration_retry_or_replay(event, action='retry', user=None):
        """Handle retry -> DLQ after max_retries, or manual replay of dead-letter events."""
        event = WmsIntegrationEvent.objects.select_for_update().get(pk=event.pk)
        prev = event.status
        if action == 'simulate_fail':
            event.retry_count += 1
            if event.retry_count >= event.max_retries:
                event.status = 'DEAD_LETTER'
                event.last_error = f"Exceeded max_retries ({event.max_retries}); moved to DLQ."
            else:
                event.status = 'RETRYING'
                event.last_error = f"Simulated transport timeout (attempt {event.retry_count}/{event.max_retries})."
        elif action in ('retry', 'replay'):
            event.status = 'DELIVERED'
            event.dispatched_at = timezone.now()
            event.last_error = ''
        event.save()
        WmsEnterpriseService._audit(event.company, user, f"INTEGRATION_{action.upper()}", 'WmsIntegrationEvent', event.event_id, prev, event.status)
        return event

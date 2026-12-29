from decimal import Decimal
from django.utils import timezone
from django.db import transaction
from .wms_models import (
    WmsWarehouse, WmsZone, WmsBin, WmsItem, WmsLpn,
    WmsInventoryBalance, WmsInventoryLedger, WmsDock,
    WmsAsn, WmsAsnLine, WmsReceipt, WmsReceiptLine,
    WmsOrder, WmsOrderLine, WmsWave, WmsTask,
    WmsCountPlan, WmsCountLine, WmsInventoryHold,
    WmsRma, WmsGateVisit, WmsBillingActivity
)


class WmsInventoryService:
    """
    Business logic for inventory movements, transactional ledger updates,
    and stock integrity controls across all warehouse operations.
    """

    @staticmethod
    @transaction.atomic
    def process_inbound_receipt(receipt: WmsReceipt, lines_data: list, operator=None):
        """
        Receives goods at the dock, posts into receiving staging, creates putaway tasks,
        and logs immutable inventory ledger records.
        """
        staging_bin = WmsBin.objects.filter(
            warehouse=receipt.warehouse,
            zone__zone_type='RECEIVING_STAGING'
        ).first()

        if not staging_bin:
            # Fallback to any bin in warehouse
            staging_bin = WmsBin.objects.filter(warehouse=receipt.warehouse).first()

        for item_data in lines_data:
            item_id = item_data['item_id']
            qty = int(item_data['quantity_received'])
            damaged = int(item_data.get('quantity_damaged', 0))
            lot = item_data.get('lot_number', '')
            expiry = item_data.get('expiry_date')
            condition = item_data.get('cargo_condition', 'INTACT')

            item = WmsItem.objects.get(id=item_id)

            # Generate LPN for pallet
            lpn_code = f"LPN-{receipt.warehouse.code}-{timezone.now().strftime('%m%d')}-{WmsLpn.objects.count() + 101}"
            lpn, _ = WmsLpn.objects.get_or_create(
                warehouse=receipt.warehouse,
                lpn_code=lpn_code,
                defaults={
                    'lpn_type': 'EURO_PALLET',
                    'current_bin': staging_bin,
                    'status': 'STAGED',
                    'total_weight_kg': item.weight_kg * qty
                }
            )

            # Record Receipt Line
            r_line = WmsReceiptLine.objects.create(
                receipt=receipt,
                item=item,
                lpn=lpn,
                quantity_received=qty,
                quantity_damaged=damaged,
                lot_number=lot,
                expiry_date=expiry,
                cargo_condition=condition,
                destination_bin=staging_bin
            )

            # Update / Create Inventory Balance
            stock_status = 'QUARANTINE' if condition != 'INTACT' else 'AVAILABLE'
            bal, created = WmsInventoryBalance.objects.get_or_create(
                warehouse=receipt.warehouse,
                zone=staging_bin.zone if staging_bin else None,
                bin=staging_bin,
                lpn=lpn,
                item=item,
                lot_number=lot,
                defaults={
                    'client_owner_name': item.client_owner_name,
                    'expiry_date': expiry,
                    'quantity_on_hand': qty,
                    'stock_status': stock_status
                }
            )
            if not created:
                bal.quantity_on_hand += qty
                bal.stock_status = stock_status
                bal.save()
            bal.recalculate_available()

            # Record Ledger Transaction
            WmsInventoryLedger.objects.create(
                warehouse=receipt.warehouse,
                item=item,
                bin_destination=staging_bin,
                lpn=lpn.lpn_code,
                lot_number=lot,
                transaction_type='RECEIPT',
                quantity=qty,
                reference_doc_type='RECEIPT',
                reference_doc_number=receipt.receipt_number,
                operator=operator
            )

            # Create Putaway Task to high-bay rack
            rack_bin = WmsBin.objects.filter(
                warehouse=receipt.warehouse,
                zone__zone_type='STORAGE_RACK',
                is_occupied=False
            ).first() or staging_bin

            task_num = f"TSK-PUT-{timezone.now().strftime('%Y%m%d')}-{WmsTask.objects.count() + 101}"
            WmsTask.objects.create(
                warehouse=receipt.warehouse,
                task_number=task_num,
                task_type='PUTAWAY',
                status='PENDING',
                source_bin=staging_bin,
                dest_bin=rack_bin,
                item=item,
                lpn=lpn,
                lot_number=lot,
                quantity_requested=qty
            )

        receipt.status = 'COMPLETED'
        receipt.receiving_end = timezone.now()
        receipt.save(update_fields=['status', 'receiving_end', 'updated_at'])

        if receipt.asn:
            receipt.asn.status = 'COMPLETED'
            receipt.asn.actual_arrival_date = timezone.now().date()
            receipt.asn.save(update_fields=['status', 'actual_arrival_date', 'updated_at'])

        return receipt

    @staticmethod
    @transaction.atomic
    def confirm_putaway(task: WmsTask, operator=None):
        """
        Executes and confirms directed putaway movement from dock/staging to destination storage bin.
        """
        task.status = 'COMPLETED'
        task.quantity_confirmed = task.quantity_requested
        task.assigned_user = operator
        task.completed_at = timezone.now()
        task.save()

        # Update Inventory Balance location
        bal = WmsInventoryBalance.objects.filter(
            warehouse=task.warehouse,
            bin=task.source_bin,
            item=task.item,
            lpn=task.lpn
        ).first()

        if bal:
            bal.bin = task.dest_bin
            bal.zone = task.dest_bin.zone if task.dest_bin else bal.zone
            bal.save(update_fields=['bin', 'zone', 'updated_at'])

        if task.lpn and task.dest_bin:
            task.lpn.current_bin = task.dest_bin
            task.lpn.status = 'PUTAWAY'
            task.lpn.save(update_fields=['current_bin', 'status', 'updated_at'])

        if task.dest_bin:
            task.dest_bin.is_occupied = True
            task.dest_bin.save(update_fields=['is_occupied'])

        # Post Ledger
        WmsInventoryLedger.objects.create(
            warehouse=task.warehouse,
            item=task.item,
            bin_source=task.source_bin,
            bin_destination=task.dest_bin,
            lpn=task.lpn.lpn_code if task.lpn else '',
            lot_number=task.lot_number,
            transaction_type='PUTAWAY',
            quantity=task.quantity_confirmed,
            reference_doc_type='TASK',
            reference_doc_number=task.task_number,
            operator=operator
        )
        return task

    @staticmethod
    @transaction.atomic
    def allocate_order_fefo(order: WmsOrder, operator=None):
        """
        Allocates inventory using FEFO (First-Expired, First-Out) or FIFO.
        Creates picking tasks for floor operators.
        """
        for line in order.lines.all():
            needed = line.ordered_quantity - line.allocated_quantity
            if needed <= 0:
                continue

            # Find available inventory ordered by expiry_date ASC (FEFO)
            balances = WmsInventoryBalance.objects.filter(
                warehouse=order.warehouse,
                item=line.item,
                stock_status='AVAILABLE',
                quantity_available__gt=0
            ).order_by('expiry_date', 'created_at')

            for bal in balances:
                if needed <= 0:
                    break
                alloc_qty = min(bal.quantity_available, needed)
                bal.quantity_allocated += alloc_qty
                bal.recalculate_available()

                line.allocated_quantity += alloc_qty
                needed -= alloc_qty

                # Create Pick Task
                task_num = f"TSK-PCK-{timezone.now().strftime('%Y%m%d')}-{WmsTask.objects.count() + 101}"
                packing_bin = WmsBin.objects.filter(
                    warehouse=order.warehouse,
                    zone__zone_type='PACKING_STAGING'
                ).first()

                WmsTask.objects.create(
                    warehouse=order.warehouse,
                    task_number=task_num,
                    task_type='PICK',
                    status='PENDING',
                    source_bin=bal.bin,
                    dest_bin=packing_bin,
                    item=line.item,
                    lpn=bal.lpn,
                    lot_number=bal.lot_number,
                    quantity_requested=alloc_qty,
                    order=order
                )

            line.save(update_fields=['allocated_quantity', 'updated_at'])

        order.status = 'ALLOCATED'
        order.save(update_fields=['status', 'updated_at'])
        return order

    @staticmethod
    @transaction.atomic
    def confirm_pick(task: WmsTask, picked_qty=None, operator=None):
        """
        Confirms item picked by handheld barcode scanner and updates order progress.
        """
        qty = picked_qty if picked_qty is not None else task.quantity_requested
        task.quantity_confirmed = qty
        task.status = 'COMPLETED'
        task.assigned_user = operator
        task.completed_at = timezone.now()
        task.save()

        # Update balance
        bal = WmsInventoryBalance.objects.filter(
            warehouse=task.warehouse,
            bin=task.source_bin,
            item=task.item,
            lpn=task.lpn
        ).first()

        if bal:
            bal.quantity_allocated = max(0, bal.quantity_allocated - qty)
            bal.quantity_on_hand = max(0, bal.quantity_on_hand - qty)
            bal.recalculate_available()

        if task.order:
            for o_line in task.order.lines.filter(item=task.item):
                o_line.picked_quantity += qty
                o_line.save(update_fields=['picked_quantity'])
            task.order.status = 'PICKING'
            task.order.save(update_fields=['status'])

        # Post Ledger
        WmsInventoryLedger.objects.create(
            warehouse=task.warehouse,
            item=task.item,
            bin_source=task.source_bin,
            bin_destination=task.dest_bin,
            lpn=task.lpn.lpn_code if task.lpn else '',
            lot_number=task.lot_number,
            transaction_type='PICK',
            quantity=-qty,
            reference_doc_type='TASK',
            reference_doc_number=task.task_number,
            operator=operator
        )
        return task

    @staticmethod
    @transaction.atomic
    def dispatch_order(order: WmsOrder, operator=None):
        """
        Finalizes packing, confirms scan-to-load onto transport carrier, and archives order.
        """
        order.status = 'DISPATCHED'
        order.actual_dispatch_date = timezone.now().date()
        order.save(update_fields=['status', 'actual_dispatch_date', 'updated_at'])

        # Post Ledger for all lines
        for line in order.lines.all():
            WmsInventoryLedger.objects.create(
                warehouse=order.warehouse,
                item=line.item,
                transaction_type='DISPATCH',
                quantity=-line.ordered_quantity,
                reference_doc_type='ORDER',
                reference_doc_number=order.order_number,
                operator=operator
            )

        return order

    @staticmethod
    @transaction.atomic
    def post_cycle_count_adjustment(count_plan: WmsCountPlan, approved_by=None):
        """
        Posts stock adjustment variances from cycle counting into the immutable ledger and balances.
        """
        for line in count_plan.lines.filter(is_reconciled=False):
            variance = line.variance_qty
            if variance != 0:
                bal, created = WmsInventoryBalance.objects.get_or_create(
                    warehouse=count_plan.warehouse,
                    bin=line.bin,
                    item=line.item,
                    lot_number=line.lot_number,
                    defaults={
                        'zone': line.bin.zone,
                        'quantity_on_hand': line.counted_qty,
                        'stock_status': 'AVAILABLE'
                    }
                )
                if not created:
                    bal.quantity_on_hand = line.counted_qty
                    bal.recalculate_available()

                # Post Ledger
                tx_type = 'ADJUSTMENT_PLUS' if variance > 0 else 'ADJUSTMENT_MINUS'
                WmsInventoryLedger.objects.create(
                    warehouse=count_plan.warehouse,
                    item=line.item,
                    bin_source=line.bin,
                    transaction_type=tx_type,
                    quantity=variance,
                    reference_doc_type='CYCLE_COUNT',
                    reference_doc_number=count_plan.count_number,
                    reason_code='AUDIT_PHYSICAL_VARIANCE',
                    operator=approved_by
                )

            line.is_reconciled = True
            line.save(update_fields=['is_reconciled'])

        count_plan.status = 'POSTED'
        count_plan.approved_by = approved_by
        count_plan.save(update_fields=['status', 'approved_by', 'updated_at'])
        return count_plan


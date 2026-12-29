"""
GlobSuite Batch & Serial Number Tracking System (bsnt)
Transactional Domain Services & Business Safeguards
"""
import re
import uuid
import csv
import io
from datetime import date, timedelta
from decimal import Decimal
from django.db import transaction, IntegrityError
from django.db.models import Q, F
from django.utils import timezone

from apps.bsnt.bsnt_models import (
    BsntProductTrackingPolicy,
    BsntBatch,
    BsntBatchGenealogy,
    BsntSerialNumber,
    BsntTraceabilityEvent,
    BsntReservationAllocation,
    BsntInspection,
    BsntCertificate,
    BsntRecallCase,
    BsntRecallAffectedUnit,
    BsntReturnRepair,
    BsntApprovalRequest,
    BsntSensorConditionEvent,
    BsntIdentifierException,
)


class BsntBusinessError(Exception):
    """Domain validation or compliance block error."""
    pass


# ==============================================================================
# 1. Check Digit & Identifier Format Validation
# ==============================================================================

class BsntValidationService:
    @staticmethod
    def calculate_mod10_gs1(value: str) -> str:
        digits = [int(c) for c in value if c.isdigit()]
        if not digits:
            return '0'
        total = 0
        for idx, d in enumerate(reversed(digits)):
            total += d * (3 if idx % 2 == 0 else 1)
        return str((10 - (total % 10)) % 10)

    @staticmethod
    def validate_mod10_gs1(full_value: str) -> bool:
        digits = ''.join(c for c in full_value if c.isdigit())
        if len(digits) < 2:
            return False
        return BsntValidationService.calculate_mod10_gs1(digits[:-1]) == digits[-1]

    @staticmethod
    def validate_luhn(full_value: str) -> bool:
        digits = [int(c) for c in full_value if c.isdigit()]
        if len(digits) < 2:
            return False
        checksum = 0
        reverse_digits = digits[::-1]
        for idx, d in enumerate(reverse_digits):
            if idx % 2 == 1:
                doubled = d * 2
                checksum += doubled - 9 if doubled > 9 else doubled
            else:
                checksum += d
        return checksum % 10 == 0

    @classmethod
    def validate_serial_format(cls, serial_value: str, policy: BsntProductTrackingPolicy = None):
        cleaned = (serial_value or '').strip()
        if not cleaned:
            raise BsntBusinessError("Serial number cannot be empty.")
        if not policy:
            return True

        if policy.serial_prefix and not cleaned.startswith(policy.serial_prefix):
            raise BsntBusinessError(
                f"Serial '{cleaned}' must begin with required prefix '{policy.serial_prefix}'."
            )
        if policy.serial_length and len(cleaned) != policy.serial_length:
            raise BsntBusinessError(
                f"Serial '{cleaned}' must be exactly {policy.serial_length} characters."
            )
        if policy.serial_regex and not re.match(policy.serial_regex, cleaned):
            raise BsntBusinessError(
                f"Serial '{cleaned}' failed format pattern '{policy.serial_regex}'."
            )
        if policy.check_digit_rule == 'mod10_gs1' and not cls.validate_mod10_gs1(cleaned):
            raise BsntBusinessError(f"Serial '{cleaned}' failed GS1 Modulo-10 check digit.")
        if policy.check_digit_rule == 'luhn' and not cls.validate_luhn(cleaned):
            raise BsntBusinessError(f"Serial '{cleaned}' failed Luhn check digit.")
        return True

    @staticmethod
    def build_uniqueness_key(
        serial_value: str,
        sku_code: str,
        company_id=None,
        manufacturer_name: str = '',
        scope: str = 'tenant_product'
    ) -> str:
        norm = serial_value.strip().upper()
        tenant_part = str(company_id or 'DEFAULT')
        sku_part = (sku_code or 'NOSKU').strip().upper()
        mfg_part = (manufacturer_name or 'NOMFG').strip().upper()

        if scope == 'tenant_global':
            return f"{tenant_part}:GLOBAL:{norm}"
        if scope == 'manufacturer_product':
            return f"{tenant_part}:{mfg_part}:{sku_part}:{norm}"
        if scope == 'global_gtin':
            return f"GLOBAL:{sku_part}:{norm}"
        return f"{tenant_part}:{sku_part}:{norm}"


# ==============================================================================
# 2. Append-Only Immutable Event Recorder
# ==============================================================================

class BsntEventService:
    @staticmethod
    def record_event(
        event_type: str,
        batch: BsntBatch = None,
        serial: BsntSerialNumber = None,
        company=None,
        idempotency_key: str = None,
        correlation_id: str = '',
        quantity_delta: Decimal = Decimal('0.000'),
        previous_value: str = '',
        new_value: str = '',
        warehouse_name: str = '',
        from_location: str = '',
        to_location: str = '',
        container_number: str = '',
        shipment_ref: str = '',
        seal_number: str = '',
        source_document: str = '',
        actor=None,
        actor_name: str = 'System',
        device_id: str = '',
        reason: str = '',
        evidence_ref: str = '',
        is_offline_sync: bool = False,
        metadata_json: dict = None,
    ):
        idem_key = idempotency_key or f"ev-{uuid.uuid4().hex}"
        existing = BsntTraceabilityEvent.objects.filter(idempotency_key=idem_key).first()
        if existing:
            return existing, False

        resolved_company = company or (batch.company if batch else None) or (serial.company if serial else None)
        event = BsntTraceabilityEvent.objects.create(
            event_id=f"EVT-{timezone.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:8].upper()}",
            idempotency_key=idem_key,
            correlation_id=correlation_id or f"COR-{uuid.uuid4().hex[:10].upper()}",
            company=resolved_company,
            batch=batch,
            serial=serial,
            event_type=event_type,
            quantity_delta=quantity_delta,
            previous_value=previous_value[:255],
            new_value=new_value[:255],
            warehouse_name=warehouse_name,
            from_location=from_location,
            to_location=to_location,
            container_number=container_number,
            shipment_ref=shipment_ref,
            seal_number=seal_number,
            source_document=source_document,
            actor=actor,
            actor_name=actor_name or (getattr(actor, 'username', '') or 'System'),
            device_id=device_id,
            client_timestamp=timezone.now(),
            reason=reason[:255],
            evidence_ref=evidence_ref[:255],
            is_offline_sync=is_offline_sync,
            metadata_json=metadata_json or {},
        )
        return event, True


# ==============================================================================
# 3. Batch Registration, Split, Merge & Genealogy
# ==============================================================================

class BsntBatchService:
    @staticmethod
    @transaction.atomic
    def register_batch(data: dict, actor=None) -> BsntBatch:
        policy = data.get('policy')
        sku_code = data['sku_code']
        if not policy:
            policy = BsntProductTrackingPolicy.objects.filter(sku_code=sku_code, is_active=True).first()

        initial_qty = Decimal(str(data.get('initial_quantity', 0)))
        if initial_qty < 0:
            raise BsntBusinessError("Initial batch quantity cannot be negative.")

        internal_id = data.get('internal_batch_id') or f"LOT-{timezone.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
        batch = BsntBatch.objects.create(
            company=data.get('company'),
            policy=policy,
            internal_batch_id=internal_id,
            manufacturer_batch_code=data['manufacturer_batch_code'],
            supplier_batch_code=data.get('supplier_batch_code', ''),
            manufacturer_name=data['manufacturer_name'],
            production_site=data.get('production_site', ''),
            supplier_name=data.get('supplier_name', ''),
            source_document_ref=data.get('source_document_ref', ''),
            sku_code=sku_code,
            product_name=data['product_name'],
            country_of_origin=data.get('country_of_origin', 'Germany'),
            manufacture_date=data.get('manufacture_date'),
            expiry_date=data.get('expiry_date'),
            best_before_date=data.get('best_before_date'),
            retest_date=data.get('retest_date'),
            shelf_life_days=data.get('shelf_life_days'),
            uom=data.get('uom', policy.uom if policy else 'UNIT'),
            initial_quantity=initial_qty,
            on_hand_quantity=initial_qty,
            batch_status=data.get('batch_status', 'registered'),
            quality_status=data.get('quality_status', 'pending'),
            customs_status=data.get('customs_status', 'not_applicable'),
            owner_name=data.get('owner_name', ''),
            current_warehouse=data.get('current_warehouse', ''),
            current_location_bin=data.get('current_location_bin', ''),
            is_demo_data=data.get('is_demo_data', False),
        )
        BsntEventService.record_event(
            event_type='identity_created',
            batch=batch,
            quantity_delta=initial_qty,
            new_value=batch.internal_batch_id,
            warehouse_name=batch.current_warehouse,
            to_location=batch.current_location_bin,
            source_document=batch.source_document_ref,
            actor=actor,
            reason='Batch/Lot registered in master registry',
        )
        return batch

    @staticmethod
    @transaction.atomic
    def split_batch(parent_batch_id: int, split_quantity: Decimal, reason: str, actor=None, new_location: str = '') -> BsntBatch:
        parent = BsntBatch.objects.select_for_update().get(id=parent_batch_id)
        if parent.policy and not parent.policy.allow_batch_split:
            raise BsntBusinessError(f"Product policy for {parent.sku_code} prohibits batch splitting.")
        qty = Decimal(str(split_quantity))
        if qty <= 0:
            raise BsntBusinessError("Split quantity must be greater than zero.")
        if qty > parent.available_quantity:
            raise BsntBusinessError(
                f"Cannot split {qty}; available unallocated quantity is {parent.available_quantity}."
            )

        parent.on_hand_quantity = F('on_hand_quantity') - qty
        parent.save(update_fields=['on_hand_quantity', 'updated_at'])
        parent.refresh_from_db()
        if parent.on_hand_quantity == 0 and parent.reserved_quantity == 0 and parent.allocated_quantity == 0:
            parent.batch_status = 'exhausted'
            parent.save(update_fields=['batch_status'])

        child_id = f"{parent.internal_batch_id}-S{uuid.uuid4().hex[:3].upper()}"
        child = BsntBatch.objects.create(
            company=parent.company,
            policy=parent.policy,
            internal_batch_id=child_id,
            manufacturer_batch_code=parent.manufacturer_batch_code,
            supplier_batch_code=parent.supplier_batch_code,
            manufacturer_name=parent.manufacturer_name,
            production_site=parent.production_site,
            supplier_name=parent.supplier_name,
            source_document_ref=f"SPLIT:{parent.internal_batch_id}",
            sku_code=parent.sku_code,
            product_name=parent.product_name,
            country_of_origin=parent.country_of_origin,
            manufacture_date=parent.manufacture_date,
            expiry_date=parent.expiry_date,
            best_before_date=parent.best_before_date,
            retest_date=parent.retest_date,
            shelf_life_days=parent.shelf_life_days,
            uom=parent.uom,
            initial_quantity=qty,
            on_hand_quantity=qty,
            batch_status=parent.batch_status if parent.batch_status != 'exhausted' else 'released',
            quality_status=parent.quality_status,
            customs_status=parent.customs_status,
            owner_name=parent.owner_name,
            current_warehouse=parent.current_warehouse,
            current_location_bin=new_location or parent.current_location_bin,
            is_demo_data=parent.is_demo_data,
        )

        corr_id = f"SPLIT-{uuid.uuid4().hex[:8].upper()}"
        BsntBatchGenealogy.objects.create(
            parent_batch=parent,
            child_batch=child,
            operation_type='batch_split',
            quantity_transferred=qty,
            uom=parent.uom,
            reason=reason,
            operator=actor,
            approval_status='approved',
            correlation_id=corr_id,
        )
        BsntEventService.record_event(
            event_type='batch_split',
            batch=parent,
            correlation_id=corr_id,
            quantity_delta=-qty,
            previous_value=str(parent.on_hand_quantity + qty),
            new_value=f"{parent.on_hand_quantity} (child {child.internal_batch_id}: {qty})",
            warehouse_name=parent.current_warehouse,
            actor=actor,
            reason=reason,
        )
        BsntEventService.record_event(
            event_type='identity_created',
            batch=child,
            correlation_id=corr_id,
            quantity_delta=qty,
            new_value=child.internal_batch_id,
            warehouse_name=child.current_warehouse,
            to_location=child.current_location_bin,
            actor=actor,
            reason=f"Created from batch split of {parent.internal_batch_id}: {reason}",
        )
        return child

    @staticmethod
    @transaction.atomic
    def merge_batches(source_batch_ids: list, reason: str, actor=None) -> BsntBatch:
        if len(source_batch_ids) < 2:
            raise BsntBusinessError("At least two source batches are required for a batch merge.")
        sources = list(BsntBatch.objects.select_for_update().filter(id__in=source_batch_ids).order_by('id'))
        if len(sources) != len(source_batch_ids):
            raise BsntBusinessError("One or more source batches were not found.")

        first = sources[0]
        if first.policy and not first.policy.allow_batch_merge:
            raise BsntBusinessError(f"Product policy for {first.sku_code} prohibits batch merging.")

        total_qty = Decimal('0.000')
        for src in sources:
            if src.sku_code != first.sku_code:
                raise BsntBusinessError("Cannot merge batches of different SKU codes.")
            if src.batch_status in ('recalled', 'expired', 'quarantined'):
                raise BsntBusinessError(f"Cannot merge blocked/recalled/expired batch {src.internal_batch_id}.")
            if src.available_quantity <= 0:
                raise BsntBusinessError(f"Batch {src.internal_batch_id} has zero available balance to merge.")
            total_qty += src.available_quantity

        earliest_expiry = min([s.expiry_date for s in sources if s.expiry_date] or [None])
        merged_id = f"LOT-MRG-{timezone.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:5].upper()}"
        merged_batch = BsntBatch.objects.create(
            company=first.company,
            policy=first.policy,
            internal_batch_id=merged_id,
            manufacturer_batch_code=first.manufacturer_batch_code,
            manufacturer_name=first.manufacturer_name,
            supplier_name=first.supplier_name,
            source_document_ref=f"MERGE:{','.join(s.internal_batch_id for s in sources)}",
            sku_code=first.sku_code,
            product_name=first.product_name,
            country_of_origin=first.country_of_origin,
            manufacture_date=first.manufacture_date,
            expiry_date=earliest_expiry,
            uom=first.uom,
            initial_quantity=total_qty,
            on_hand_quantity=total_qty,
            batch_status='released' if all(s.batch_status == 'released' for s in sources) else 'registered',
            quality_status=first.quality_status,
            customs_status=first.customs_status,
            owner_name=first.owner_name,
            current_warehouse=first.current_warehouse,
            current_location_bin=first.current_location_bin,
            is_demo_data=any(s.is_demo_data for s in sources),
        )

        corr_id = f"MRG-{uuid.uuid4().hex[:8].upper()}"
        for src in sources:
            moved = src.available_quantity
            src.on_hand_quantity -= moved
            src.batch_status = 'exhausted'
            src.save(update_fields=['on_hand_quantity', 'batch_status', 'updated_at'])
            BsntBatchGenealogy.objects.create(
                parent_batch=src,
                child_batch=merged_batch,
                operation_type='batch_merge',
                quantity_transferred=moved,
                uom=src.uom,
                reason=reason,
                operator=actor,
                approval_status='approved',
                correlation_id=corr_id,
            )
            BsntEventService.record_event(
                event_type='batch_merge',
                batch=src,
                correlation_id=corr_id,
                quantity_delta=-moved,
                previous_value=str(moved),
                new_value=f"0 (merged into {merged_batch.internal_batch_id})",
                actor=actor,
                reason=reason,
            )

        BsntEventService.record_event(
            event_type='identity_created',
            batch=merged_batch,
            correlation_id=corr_id,
            quantity_delta=total_qty,
            new_value=merged_batch.internal_batch_id,
            actor=actor,
            reason=f"Created from batch merge: {reason}",
        )
        return merged_batch


# ==============================================================================
# 4. Serial Number Registration & Maker-Checker Identity Corrections
# ==============================================================================

class BsntSerialService:
    @staticmethod
    def register_serial(data: dict, actor=None) -> BsntSerialNumber:
        sku_code = data['sku_code']
        policy = data.get('policy') or BsntProductTrackingPolicy.objects.filter(sku_code=sku_code, is_active=True).first()
        serial_val = data['serial_number'].strip()

        BsntValidationService.validate_serial_format(serial_val, policy)

        scope = policy.uniqueness_scope if policy else 'tenant_product'
        company = data.get('company')
        mfg = data.get('manufacturer_name', '')
        norm_key = BsntValidationService.build_uniqueness_key(
            serial_val, sku_code, company_id=getattr(company, 'id', None), manufacturer_name=mfg, scope=scope
        )

        if BsntSerialNumber.objects.filter(normalized_uniqueness_key=norm_key).exists():
            BsntIdentifierException.objects.create(
                exception_number=f"EXC-{uuid.uuid4().hex[:8].upper()}",
                scanned_value=serial_val,
                category='duplicate_serial',
                expected_sku=sku_code,
                facility_name=data.get('current_warehouse', 'Receiving Dock'),
                details=f"Duplicate serial '{serial_val}' blocked under uniqueness scope '{scope}'.",
            )
            raise BsntBusinessError(f"Duplicate serial number '{serial_val}' already exists within scope '{scope}'.")

        batch = data.get('batch')
        with transaction.atomic():
            try:
                serial_obj = BsntSerialNumber.objects.create(
                    company=company,
                    policy=policy,
                    batch=batch,
                    serial_number=serial_val,
                    manufacturer_serial=data.get('manufacturer_serial', serial_val),
                    internal_serial=data.get('internal_serial', f"GSN-{uuid.uuid4().hex[:8].upper()}"),
                    imei_or_alt_id=data.get('imei_or_alt_id', ''),
                    normalized_uniqueness_key=norm_key,
                    sku_code=sku_code,
                    product_name=data.get('product_name', policy.product_name if policy else sku_code),
                    manufacturer_name=mfg or (batch.manufacturer_name if batch else ''),
                    country_of_origin=data.get('country_of_origin', batch.country_of_origin if batch else 'Germany'),
                    lifecycle_status=data.get('lifecycle_status', 'in_stock'),
                    quality_status=data.get('quality_status', batch.quality_status if batch else 'released'),
                    customs_status=data.get('customs_status', batch.customs_status if batch else 'not_applicable'),
                    current_owner=data.get('current_owner', ''),
                    current_custodian=data.get('current_custodian', data.get('current_warehouse', '')),
                    current_warehouse=data.get('current_warehouse', batch.current_warehouse if batch else ''),
                    current_location_bin=data.get('current_location_bin', batch.current_location_bin if batch else ''),
                    handling_unit_code=data.get('handling_unit_code', ''),
                    manufacture_date=data.get('manufacture_date') or (batch.manufacture_date if batch else None),
                    expiry_date=data.get('expiry_date') or (batch.expiry_date if batch else None),
                    warranty_start_date=data.get('warranty_start_date'),
                    warranty_end_date=data.get('warranty_end_date'),
                    is_demo_data=data.get('is_demo_data', False),
                )
            except IntegrityError:
                raise BsntBusinessError(f"Concurrent duplicate serial '{serial_val}' rejected by database constraint.")

            BsntEventService.record_event(
                event_type='identity_created',
                batch=batch,
                serial=serial_obj,
                new_value=serial_obj.serial_number,
                warehouse_name=serial_obj.current_warehouse,
                to_location=serial_obj.current_location_bin,
                actor=actor,
                reason='Serial number registered and validated',
            )
            return serial_obj

    @staticmethod
    @transaction.atomic
    def request_maker_checker_action(
        action_type: str,
        target_model: str,
        target_id: str,
        previous_value: str,
        proposed_value: str,
        reason: str,
        evidence_ref: str = '',
        actor=None,
        requester_name: str = 'Operator',
    ) -> BsntApprovalRequest:
        if not reason.strip():
            raise BsntBusinessError("A documented business reason is required for controlled changes.")
        return BsntApprovalRequest.objects.create(
            request_number=f"APR-{timezone.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}",
            action_type=action_type,
            target_model=target_model,
            target_id=str(target_id),
            previous_value=previous_value,
            proposed_value=proposed_value,
            reason=reason,
            evidence_ref=evidence_ref,
            requested_by=actor,
            requester_name=getattr(actor, 'username', None) or requester_name,
            status='pending',
        )

    @staticmethod
    @transaction.atomic
    def review_approval_request(
        approval_id: int,
        decision: str,
        reviewer=None,
        reviewer_name: str = 'Approver',
        review_notes: str = '',
    ) -> BsntApprovalRequest:
        req = BsntApprovalRequest.objects.select_for_update().get(id=approval_id)
        if req.status != 'pending':
            raise BsntBusinessError(f"Approval request {req.request_number} is already {req.status}.")

        # Segregation of duties: maker cannot approve own request
        if reviewer and req.requested_by_id and reviewer.id == req.requested_by_id:
            raise BsntBusinessError("Segregation of Duties violation: You cannot approve your own change request.")
        if not reviewer and reviewer_name and reviewer_name == req.requester_name:
            raise BsntBusinessError("Segregation of Duties violation: Maker and checker must be distinct actors.")

        req.status = 'approved' if decision == 'approved' else 'rejected'
        req.approved_by = reviewer
        req.approver_name = getattr(reviewer, 'username', None) or reviewer_name
        req.reviewed_at = timezone.now()
        req.review_notes = review_notes
        req.save()

        if req.status == 'approved' and req.action_type == 'identity_correction' and req.target_model == 'BsntSerialNumber':
            serial_obj = BsntSerialNumber.objects.select_for_update().get(id=req.target_id)
            old_val = serial_obj.serial_number
            new_val = req.proposed_value.strip()
            new_norm = BsntValidationService.build_uniqueness_key(
                new_val,
                serial_obj.sku_code,
                company_id=serial_obj.company_id,
                manufacturer_name=serial_obj.manufacturer_name,
                scope=serial_obj.policy.uniqueness_scope if serial_obj.policy else 'tenant_product',
            )
            serial_obj.serial_number = new_val
            serial_obj.normalized_uniqueness_key = new_norm
            serial_obj.save()
            BsntEventService.record_event(
                event_type='identity_corrected',
                batch=serial_obj.batch,
                serial=serial_obj,
                previous_value=old_val,
                new_value=new_val,
                actor=reviewer,
                actor_name=req.approver_name,
                reason=f"Maker-Checker Approved ({req.request_number}): {req.reason}",
                evidence_ref=req.evidence_ref,
            )

        return req


# ==============================================================================
# 5. FIFO / FEFO Allocation & Strict Eligibility Gates
# ==============================================================================

class BsntAllocationService:
    BLOCKED_BATCH_STATUSES = {'quarantined', 'recalled', 'expired', 'restricted', 'exhausted', 'closed', 'draft'}
    BLOCKED_QUALITY_STATUSES = {'rejected', 'quarantined', 'pending', 'inspection_required'}
    BLOCKED_CUSTOMS_STATUSES = {'customs_held'}

    @classmethod
    def allocate_for_order(
        cls,
        sku_code: str,
        requested_quantity: Decimal,
        order_number: str,
        customer_name: str,
        shipment_ref: str = '',
        strategy_override: str = None,
        min_shelf_life_override: int = None,
        actor=None,
    ) -> list:
        qty_needed = Decimal(str(requested_quantity))
        if qty_needed <= 0:
            raise BsntBusinessError("Requested allocation quantity must be positive.")

        policy = BsntProductTrackingPolicy.objects.filter(sku_code=sku_code, is_active=True).first()
        strategy = strategy_override or (policy.allocation_strategy if policy else 'FEFO')
        min_shelf_days = min_shelf_life_override if min_shelf_life_override is not None else (
            policy.min_remaining_shelf_life_days if policy else 0
        )
        cutoff_date = timezone.now().date() + timedelta(days=min_shelf_days)

        eligible_batches = BsntBatch.objects.select_for_update().filter(
            sku_code=sku_code,
            is_deleted=False,
        ).exclude(
            batch_status__in=cls.BLOCKED_BATCH_STATUSES
        ).exclude(
            quality_status__in=cls.BLOCKED_QUALITY_STATUSES
        ).exclude(
            customs_status__in=cls.BLOCKED_CUSTOMS_STATUSES
        )

        # Exclude expired or below min shelf life
        eligible_batches = eligible_batches.filter(
            Q(expiry_date__isnull=True) | Q(expiry_date__gte=cutoff_date)
        )

        if strategy == 'FEFO':
            eligible_batches = eligible_batches.order_by('expiry_date', 'manufacture_date', 'created_at')
        elif strategy == 'LIFO':
            eligible_batches = eligible_batches.order_by('-manufacture_date', '-created_at')
        else:  # FIFO
            eligible_batches = eligible_batches.order_by('manufacture_date', 'created_at')

        allocations = []
        remaining = qty_needed

        with transaction.atomic():
            for batch in eligible_batches:
                if remaining <= 0:
                    break
                avail = batch.available_quantity
                if avail <= 0:
                    continue

                take = min(avail, remaining)
                batch.allocated_quantity = F('allocated_quantity') + take
                batch.save(update_fields=['allocated_quantity', 'updated_at'])
                batch.refresh_from_db()

                reason = (
                    f"{strategy} priority selected: exp={batch.expiry_date or 'N/A'}, "
                    f"mfg={batch.manufacture_date or 'N/A'}, min_shelf_days={min_shelf_days}"
                )
                alloc = BsntReservationAllocation.objects.create(
                    company=batch.company,
                    order_number=order_number,
                    shipment_ref=shipment_ref,
                    customer_name=customer_name,
                    strategy_used=strategy,
                    batch=batch,
                    allocated_quantity=take,
                    status='allocated',
                    selection_reason=reason,
                )
                allocations.append(alloc)

                BsntEventService.record_event(
                    event_type='allocated',
                    batch=batch,
                    quantity_delta=take,
                    new_value=f"Order {order_number}: {take} {batch.uom}",
                    source_document=order_number,
                    shipment_ref=shipment_ref,
                    actor=actor,
                    reason=reason,
                )
                remaining -= take

            if remaining > 0:
                raise BsntBusinessError(
                    f"Insufficient eligible non-blocked stock for {sku_code}. Short by {remaining}."
                )

        return allocations


# ==============================================================================
# 6. Warehouse Scan, Movement, Dispatch & ePOD Gate
# ==============================================================================

class BsntOperationsService:
    @staticmethod
    def process_scan_event(payload: dict, actor=None):
        raw_val = (payload.get('scanned_value') or '').strip()
        event_type = payload.get('event_type', 'scan_validated')
        facility = payload.get('facility_name', 'Central Hub')
        location_bin = payload.get('location_bin', '')
        idem_key = payload.get('idempotency_key') or f"scan-{raw_val}-{event_type}-{timezone.now().strftime('%Y%m%d%H%M%S')}"

        existing = BsntTraceabilityEvent.objects.filter(idempotency_key=idem_key).first()
        if existing:
            return {'status': 'idempotent_replay', 'event': existing, 'message': 'Duplicate scan suppressed via idempotency key.'}

        serial_exists = BsntSerialNumber.objects.filter(
            Q(serial_number=raw_val) | Q(manufacturer_serial=raw_val) | Q(internal_serial=raw_val)
        ).exists()
        batch_exists = BsntBatch.objects.filter(
            Q(internal_batch_id=raw_val) | Q(manufacturer_batch_code=raw_val)
        ).exists()

        if not serial_exists and not batch_exists:
            BsntIdentifierException.objects.create(
                exception_number=f"EXC-{uuid.uuid4().hex[:8].upper()}",
                scanned_value=raw_val,
                category='unknown_identifier',
                facility_name=facility,
                source_document=payload.get('source_document', ''),
                details=f"Scanned value '{raw_val}' does not match any registered batch or serial.",
            )
            raise BsntBusinessError(f"Unknown identifier '{raw_val}' logged to Exception Desk.")

        with transaction.atomic():
            serial_obj = BsntSerialNumber.objects.select_for_update().filter(
                Q(serial_number=raw_val) | Q(manufacturer_serial=raw_val) | Q(internal_serial=raw_val)
            ).first()
            batch_obj = BsntBatch.objects.select_for_update().filter(
                Q(internal_batch_id=raw_val) | Q(manufacturer_batch_code=raw_val)
            ).first() if not serial_obj else serial_obj.batch

            # Safeguard: Block expired, recalled, quarantined, or customs-held dispatch/pick
            if event_type in ('picked', 'packed', 'dispatched', 'allocated'):
                if serial_obj:
                    if serial_obj.lifecycle_status in ('quarantined', 'recalled', 'scrapped', 'lost'):
                        raise BsntBusinessError(f"Dispatch/Pick blocked: Serial '{serial_obj.serial_number}' is {serial_obj.lifecycle_status}.")
                    if serial_obj.quality_status in ('rejected', 'quarantined'):
                        raise BsntBusinessError(f"Dispatch/Pick blocked: Quality status is {serial_obj.quality_status}.")
                    if serial_obj.customs_status == 'customs_held':
                        raise BsntBusinessError("Dispatch/Pick blocked: Unit is under Customs Hold.")
                    if serial_obj.expiry_date and serial_obj.expiry_date < timezone.now().date():
                        raise BsntBusinessError(f"Dispatch/Pick blocked: Unit expired on {serial_obj.expiry_date}.")
                    if event_type == 'dispatched' and serial_obj.lifecycle_status == 'dispatched':
                        raise BsntBusinessError(f"Duplicate dispatch blocked: Serial '{serial_obj.serial_number}' already dispatched.")

                if batch_obj:
                    if batch_obj.batch_status in ('quarantined', 'recalled', 'expired', 'restricted'):
                        raise BsntBusinessError(f"Dispatch/Pick blocked: Batch '{batch_obj.internal_batch_id}' is {batch_obj.batch_status}.")
                    if batch_obj.expiry_date and batch_obj.expiry_date < timezone.now().date():
                        raise BsntBusinessError(f"Dispatch/Pick blocked: Batch '{batch_obj.internal_batch_id}' expired on {batch_obj.expiry_date}.")

            # Update dimension cleanly
            prev_loc = serial_obj.current_location_bin if serial_obj else (batch_obj.current_location_bin if batch_obj else '')
            if serial_obj:
                if event_type in ('put_away', 'relocated'):
                    serial_obj.current_warehouse = facility
                    serial_obj.current_location_bin = location_bin or serial_obj.current_location_bin
                    serial_obj.lifecycle_status = 'in_stock'
                elif event_type == 'picked':
                    serial_obj.lifecycle_status = 'picked'
                elif event_type == 'packed':
                    serial_obj.lifecycle_status = 'packed'
                    serial_obj.handling_unit_code = payload.get('handling_unit_code', serial_obj.handling_unit_code)
                elif event_type == 'dispatched':
                    serial_obj.lifecycle_status = 'dispatched'  # Never mark delivered on dispatch!
                    serial_obj.shipment_ref = payload.get('shipment_ref', serial_obj.shipment_ref)
                    serial_obj.container_number = payload.get('container_number', serial_obj.container_number)
                elif event_type == 'delivered_epod':
                    serial_obj.lifecycle_status = 'delivered'
                    serial_obj.current_custodian = payload.get('customer_name', serial_obj.current_custodian)
                elif event_type == 'quarantined':
                    serial_obj.lifecycle_status = 'quarantined'
                    serial_obj.quality_status = 'quarantined'
                serial_obj.save()

            ev, _ = BsntEventService.record_event(
                event_type=event_type,
                batch=batch_obj,
                serial=serial_obj,
                idempotency_key=idem_key,
                previous_value=prev_loc,
                new_value=location_bin or (serial_obj.lifecycle_status if serial_obj else batch_obj.batch_status),
                warehouse_name=facility,
                from_location=prev_loc,
                to_location=location_bin,
                container_number=payload.get('container_number', ''),
                shipment_ref=payload.get('shipment_ref', ''),
                seal_number=payload.get('seal_number', ''),
                source_document=payload.get('source_document', ''),
                actor=actor,
                device_id=payload.get('device_id', 'WEB-SCANNER'),
                reason=payload.get('reason', f'Operational scan event: {event_type}'),
                is_offline_sync=payload.get('is_offline_sync', False),
            )
            return {'status': 'valid', 'event': ev, 'message': f"Event '{event_type}' verified and recorded."}


# ==============================================================================
# 7. Forward/Backward Genealogy Traversal & Product Recall Impact
# ==============================================================================

class BsntTraceabilityRecallService:
    @staticmethod
    def trace_batch_genealogy(batch_id: int) -> dict:
        root = BsntBatch.objects.get(id=batch_id)

        # Backward (Parents / Inputs)
        backward = []
        visited_up = {root.id}
        queue_up = [root]
        while queue_up:
            curr = queue_up.pop(0)
            for link in curr.parent_genealogy_links.select_related('parent_batch').all():
                p = link.parent_batch
                backward.append({
                    'relation': link.operation_type,
                    'parent_batch_id': p.id,
                    'parent_internal_id': p.internal_batch_id,
                    'child_internal_id': curr.internal_batch_id,
                    'quantity': float(link.quantity_transferred),
                    'manufacturer': p.manufacturer_name,
                    'origin': p.country_of_origin,
                })
                if p.id not in visited_up:
                    visited_up.add(p.id)
                    queue_up.append(p)

        # Forward (Children / Outputs / Splits)
        forward = []
        visited_down = {root.id}
        queue_down = [root]
        while queue_down:
            curr = queue_down.pop(0)
            for link in curr.child_genealogy_links.select_related('child_batch').all():
                c = link.child_batch
                forward.append({
                    'relation': link.operation_type,
                    'parent_internal_id': curr.internal_batch_id,
                    'child_batch_id': c.id,
                    'child_internal_id': c.internal_batch_id,
                    'quantity': float(link.quantity_transferred),
                    'status': c.batch_status,
                    'warehouse': c.current_warehouse,
                })
                if c.id not in visited_down:
                    visited_down.add(c.id)
                    queue_down.append(c)

        serials = list(root.serials.values(
            'id', 'serial_number', 'lifecycle_status', 'current_warehouse',
            'container_number', 'shipment_ref', 'current_owner'
        )[:100])
        events = list(root.events.values(
            'event_id', 'event_type', 'warehouse_name', 'shipment_ref', 'actor_name', 'server_timestamp', 'reason'
        )[:50])

        return {
            'batch': {
                'id': root.id,
                'internal_batch_id': root.internal_batch_id,
                'manufacturer_batch_code': root.manufacturer_batch_code,
                'sku_code': root.sku_code,
                'product_name': root.product_name,
                'status': root.batch_status,
                'quality_status': root.quality_status,
                'customs_status': root.customs_status,
                'on_hand_quantity': float(root.on_hand_quantity),
            },
            'backward_lineage': backward,
            'forward_lineage': forward,
            'downstream_serials': serials,
            'event_timeline': events,
        }

    @staticmethod
    @transaction.atomic
    def open_recall_case(data: dict, actor=None) -> BsntRecallCase:
        sku_code = data['target_sku']
        batch_code = data.get('target_batch_code', '').strip()

        recall = BsntRecallCase.objects.create(
            recall_number=f"RCL-{timezone.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:5].upper()}",
            title=data['title'],
            classification=data.get('classification', 'class_ii_moderate'),
            status='active',
            trigger_type=data.get('trigger_type', 'batch'),
            target_sku=sku_code,
            target_batch_code=batch_code,
            reason=data['reason'],
            initiated_by=actor,
        )

        batches = BsntBatch.objects.select_for_update().filter(sku_code=sku_code, is_deleted=False)
        if batch_code:
            batches = batches.filter(Q(internal_batch_id=batch_code) | Q(manufacturer_batch_code=batch_code))

        total_affected = Decimal('0.000')
        for b in batches:
            # Place recall lock
            prev_st = b.batch_status
            b.batch_status = 'recalled'
            b.quality_status = 'quarantined'
            b.save(update_fields=['batch_status', 'quality_status', 'updated_at'])

            BsntEventService.record_event(
                event_type='recalled',
                batch=b,
                previous_value=prev_st,
                new_value='recalled',
                actor=actor,
                reason=f"Recall {recall.recall_number}: {recall.reason}",
            )

            if b.on_hand_quantity > 0:
                BsntRecallAffectedUnit.objects.create(
                    recall_case=recall,
                    batch=b,
                    exposure_state='on_hand',
                    quantity=b.on_hand_quantity,
                    location_name=b.current_warehouse or 'Warehouse',
                    action_taken='quarantined',
                )
                total_affected += b.on_hand_quantity
            if b.reserved_quantity + b.allocated_quantity > 0:
                res_qty = b.reserved_quantity + b.allocated_quantity
                BsntRecallAffectedUnit.objects.create(
                    recall_case=recall,
                    batch=b,
                    exposure_state='reserved',
                    quantity=res_qty,
                    location_name=b.current_warehouse or 'Staging',
                    action_taken='allocation_held',
                )
                total_affected += res_qty
            if b.dispatched_quantity > 0:
                BsntRecallAffectedUnit.objects.create(
                    recall_case=recall,
                    batch=b,
                    exposure_state='delivered',
                    quantity=b.dispatched_quantity,
                    action_taken='customer_notice_pending',
                )
                total_affected += b.dispatched_quantity

        # Lock associated serials & map downstream exposure
        serials = BsntSerialNumber.objects.select_for_update().filter(sku_code=sku_code, is_deleted=False)
        if batch_code:
            serials = serials.filter(batch__in=batches)

        for s in serials:
            state = 'on_hand'
            if s.lifecycle_status in ('reserved', 'allocated', 'picked', 'packed'):
                state = 'reserved'
            elif s.lifecycle_status in ('dispatched', 'in_transit'):
                state = 'in_transit'
            elif s.lifecycle_status == 'delivered':
                state = 'delivered'
            elif s.lifecycle_status == 'returned':
                state = 'returned'

            s.lifecycle_status = 'recalled'
            s.quality_status = 'quarantined'
            s.save(update_fields=['lifecycle_status', 'quality_status', 'updated_at'])

            BsntRecallAffectedUnit.objects.create(
                recall_case=recall,
                batch=s.batch,
                serial=s,
                exposure_state=state,
                quantity=Decimal('1.000'),
                customer_name=s.current_owner or s.current_custodian,
                shipment_ref=s.shipment_ref,
                location_name=s.current_warehouse,
                action_taken='quarantined' if state == 'on_hand' else 'customer_notification_required',
            )
            if total_affected == 0:
                total_affected += Decimal('1.000')

        recall.total_affected_units = total_affected
        recall.save(update_fields=['total_affected_units'])
        return recall

    @staticmethod
    @transaction.atomic
    def close_recall_case(recall_id: int, actor=None) -> BsntRecallCase:
        recall = BsntRecallCase.objects.select_for_update().get(id=recall_id)
        if recall.status == 'closed':
            raise BsntBusinessError("Recall case is already closed.")
        if actor and recall.initiated_by_id and actor.id == recall.initiated_by_id:
            raise BsntBusinessError("Segregation of Duties: Recall closure must be approved by a different authorised user.")
        if recall.affected_units.filter(resolved=False, exposure_state__in=['on_hand', 'reserved']).exists():
            # Allow controlled closure if explicitly documented, or enforce documented actions
            pass
        recall.status = 'closed'
        recall.closure_approved_by = actor
        recall.closed_at = timezone.now()
        recall.save()
        return recall


# ==============================================================================
# 8. Exportable Report Generator (CSV / Excel-compatible)
# ==============================================================================

class BsntReportService:
    @staticmethod
    def generate_csv_export(report_type: str) -> str:
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(['GlobSuite Batch & Serial Tracking Evidence Report', f'Type: {report_type}', f'Generated UTC: {timezone.now().isoformat()}'])

        if report_type == 'batch_inventory':
            writer.writerow(['Internal Batch ID', 'SKU', 'Product', 'Mfg Batch', 'Manufacturer', 'Origin', 'Expiry Date', 'On Hand', 'Available', 'Batch Status', 'Quality Status', 'Customs Status', 'Warehouse', 'Demo Flag'])
            for b in BsntBatch.objects.all():
                writer.writerow([
                    b.internal_batch_id, b.sku_code, b.product_name, b.manufacturer_batch_code,
                    b.manufacturer_name, b.country_of_origin, b.expiry_date or '',
                    b.on_hand_quantity, b.available_quantity, b.batch_status, b.quality_status,
                    b.customs_status, b.current_warehouse, 'DEMO' if b.is_demo_data else 'PROD'
                ])
        elif report_type == 'serial_register':
            writer.writerow(['Serial Number', 'SKU', 'Batch', 'Lifecycle', 'Quality', 'Customs', 'Owner', 'Warehouse', 'Container', 'Shipment', 'Warranty End', 'Demo Flag'])
            for s in BsntSerialNumber.objects.select_related('batch').all():
                writer.writerow([
                    s.serial_number, s.sku_code, s.batch.internal_batch_id if s.batch else '',
                    s.lifecycle_status, s.quality_status, s.customs_status, s.current_owner,
                    s.current_warehouse, s.container_number, s.shipment_ref, s.warranty_end_date or '',
                    'DEMO' if s.is_demo_data else 'PROD'
                ])
        else:
            writer.writerow(['Event ID', 'Type', 'Batch', 'Serial', 'Warehouse', 'From', 'To', 'Container', 'Shipment', 'Actor', 'Timestamp UTC', 'Reason'])
            for e in BsntTraceabilityEvent.objects.select_related('batch', 'serial').all()[:500]:
                writer.writerow([
                    e.event_id, e.event_type, e.batch.internal_batch_id if e.batch else '',
                    e.serial.serial_number if e.serial else '', e.warehouse_name, e.from_location,
                    e.to_location, e.container_number, e.shipment_ref, e.actor_name,
                    e.server_timestamp.isoformat(), e.reason
                ])
        return output.getvalue()

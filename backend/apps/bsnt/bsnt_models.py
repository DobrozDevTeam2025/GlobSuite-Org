"""
GlobSuite Batch & Serial Number Tracking System (bsnt)
Enterprise Data Models — Every table strictly prefixed with 'bsnt_'.
"""
import uuid
from decimal import Decimal
from django.db import models
from django.contrib.auth import get_user_model
from common.models import BaseModel

User = get_user_model()

# ==============================================================================
# Domain Choice Enumerations
# ==============================================================================

TRACKING_MODE_CHOICES = (
    ('none', 'Non-Tracked'),
    ('batch', 'Batch / Lot Controlled'),
    ('serial', 'Serial Controlled'),
    ('batch_serial', 'Batch + Serial Controlled'),
    ('expiry_controlled', 'Expiry / Best-Before Controlled'),
)

UNIQUENESS_SCOPE_CHOICES = (
    ('tenant_product', 'Tenant + Product / SKU Scope'),
    ('tenant_global', 'Tenant Global Scope'),
    ('manufacturer_product', 'Manufacturer + Product Namespace'),
    ('global_gtin', 'Global GS1 / GTIN Scope'),
)

ALLOCATION_STRATEGY_CHOICES = (
    ('FIFO', 'First-In First-Out (FIFO)'),
    ('FEFO', 'First-Expired First-Out (FEFO)'),
    ('LIFO', 'Last-In First-Out (LIFO)'),
    ('CUSTOMER_LOT', 'Customer-Specific Lot Allocation'),
)

CHECK_DIGIT_RULE_CHOICES = (
    ('none', 'None'),
    ('mod10_gs1', 'GS1 Modulo 10'),
    ('luhn', 'Luhn Mod 10'),
    ('mod43', 'Code 39 Mod 43'),
)

BATCH_STATUS_CHOICES = (
    ('draft', 'Draft'),
    ('registered', 'Registered'),
    ('awaiting_inspection', 'Awaiting Inspection'),
    ('quarantined', 'Quarantined'),
    ('released', 'Released'),
    ('restricted', 'Restricted'),
    ('recalled', 'Recalled'),
    ('exhausted', 'Exhausted'),
    ('expired', 'Expired'),
    ('closed', 'Closed'),
)

SERIAL_LIFECYCLE_CHOICES = (
    ('expected', 'Expected'),
    ('received', 'Received'),
    ('in_stock', 'In Stock'),
    ('reserved', 'Reserved'),
    ('allocated', 'Allocated'),
    ('picked', 'Picked'),
    ('packed', 'Packed'),
    ('dispatched', 'Dispatched'),
    ('in_transit', 'In Transit'),
    ('delivered', 'Delivered'),
    ('returned', 'Returned'),
    ('under_repair', 'Under Repair'),
    ('quarantined', 'Quarantined'),
    ('recalled', 'Recalled'),
    ('scrapped', 'Scrapped'),
    ('lost', 'Lost'),
)

QUALITY_STATUS_CHOICES = (
    ('pending', 'Pending'),
    ('inspection_required', 'Inspection Required'),
    ('accepted', 'Accepted'),
    ('conditional', 'Conditional Release'),
    ('rejected', 'Rejected'),
    ('quarantined', 'Quarantined'),
    ('released', 'Released'),
)

CUSTOMS_STATUS_CHOICES = (
    ('not_applicable', 'Not Applicable'),
    ('bonded', 'Bonded Warehouse'),
    ('customs_held', 'Customs Held'),
    ('customs_cleared', 'Customs Cleared'),
    ('duty_paid', 'Duty Paid'),
    ('in_transit', 'In Customs Transit'),
)

GENEALOGY_OP_CHOICES = (
    ('production_input_output', 'Production Input -> Output'),
    ('batch_split', 'Batch Split'),
    ('batch_merge', 'Batch Merge'),
    ('repack', 'Repack / Re-lot'),
)

APPROVAL_STATUS_CHOICES = (
    ('pending', 'Pending Approval'),
    ('approved', 'Approved'),
    ('rejected', 'Rejected'),
)

EVENT_TYPE_CHOICES = (
    ('identity_created', 'Identity Created'),
    ('asn_expected', 'ASN / PO Expected'),
    ('received', 'Inbound Received'),
    ('scan_validated', 'Scan Validated'),
    ('scan_rejected', 'Scan Rejected'),
    ('put_away', 'Warehouse Put-Away'),
    ('relocated', 'Bin / Zone Relocation'),
    ('allocated', 'Stock Allocated'),
    ('deallocated', 'Allocation Released'),
    ('picked', 'Order Picked'),
    ('packed', 'Packed into Handling Unit'),
    ('dispatched', 'Dispatched'),
    ('in_transit', 'In Transit Milestone'),
    ('delivered_epod', 'Delivered (Authorised ePOD)'),
    ('inspection_recorded', 'Quality Inspection Recorded'),
    ('quality_released', 'Quality Released'),
    ('quarantined', 'Quarantined / Held'),
    ('customs_hold', 'Customs Hold Applied'),
    ('customs_cleared', 'Customs Cleared'),
    ('batch_split', 'Batch Split Executed'),
    ('batch_merge', 'Batch Merge Executed'),
    ('identity_corrected', 'Controlled Identity Correction'),
    ('recalled', 'Recall Lock Applied'),
    ('returned_rma', 'Customer / Supplier Return (RMA)'),
    ('repaired', 'Repair / Refurbishment Completed'),
    ('scrapped', 'Disposed / Scrapped'),
    ('sensor_excursion', 'IoT Condition Excursion'),
)

CERTIFICATE_TYPE_CHOICES = (
    ('coa', 'Certificate of Analysis (CoA)'),
    ('coo', 'Certificate of Origin (CoO)'),
    ('conformity', 'Certificate of Conformity'),
    ('calibration', 'Calibration Certificate'),
    ('safety_msds', 'Safety / MSDS Sheet'),
    ('customs_permit', 'Customs / Regulatory Permit'),
)

RECALL_CLASS_CHOICES = (
    ('class_i_critical', 'Class I - Critical Health / Safety'),
    ('class_ii_moderate', 'Class II - Moderate / Regulatory Defect'),
    ('class_iii_advisory', 'Class III - Advisory / Labelling'),
)

RECALL_STATUS_CHOICES = (
    ('draft', 'Draft'),
    ('assessment', 'Assessment'),
    ('approved', 'Approved'),
    ('active', 'Active'),
    ('containment', 'Containment'),
    ('customer_notification', 'Customer Notification'),
    ('recovery', 'Recovery'),
    ('verification', 'Verification'),
    ('closed', 'Closed'),
)

RMA_DISPOSITION_CHOICES = (
    ('pending_inspection', 'Pending Inspection'),
    ('restock', 'Restock to Available'),
    ('repair', 'Repair'),
    ('refurbish', 'Refurbish'),
    ('replace', 'Replace Unit'),
    ('quarantine', 'Quarantine'),
    ('scrap', 'Scrap / Dispose'),
    ('return_to_supplier', 'Return to Supplier'),
)


# ==============================================================================
# 1. Product Tracking Policy & Identifier Format Rules
# ==============================================================================

class BsntProductTrackingPolicy(BaseModel):
    """SKU/Product-level traceability policy, identifier format, and FIFO/FEFO rules."""
    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='bsnt_policies'
    )
    sku_code = models.CharField(max_length=80, db_index=True)
    product_name = models.CharField(max_length=200)
    product_category = models.CharField(max_length=100, default='General Regulated Goods')
    uom = models.CharField(max_length=30, default='UNIT')
    hs_code = models.CharField(max_length=40, blank=True, default='')

    tracking_mode = models.CharField(max_length=30, choices=TRACKING_MODE_CHOICES, default='batch_serial')
    uniqueness_scope = models.CharField(max_length=30, choices=UNIQUENESS_SCOPE_CHOICES, default='tenant_product')
    allocation_strategy = models.CharField(max_length=20, choices=ALLOCATION_STRATEGY_CHOICES, default='FEFO')

    min_remaining_shelf_life_days = models.PositiveIntegerField(default=30)
    expiry_alert_threshold_days = models.PositiveIntegerField(default=60)

    serial_prefix = models.CharField(max_length=30, blank=True, default='')
    serial_regex = models.CharField(max_length=150, blank=True, default=r'^[A-Z0-9\-]{6,40}$')
    serial_length = models.PositiveIntegerField(null=True, blank=True)
    check_digit_rule = models.CharField(max_length=20, choices=CHECK_DIGIT_RULE_CHOICES, default='none')
    batch_format_regex = models.CharField(max_length=150, blank=True, default=r'^[A-Z0-9\-]{4,40}$')

    allow_batch_split = models.BooleanField(default=True)
    allow_batch_merge = models.BooleanField(default=False)
    require_coa_certificate = models.BooleanField(default=False)
    require_origin_evidence = models.BooleanField(default=True)
    require_cold_chain_iot = models.BooleanField(default=False)
    mandatory_fields_json = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'bsnt_tracking_policies'
        ordering = ['sku_code']
        unique_together = ('company', 'sku_code')

    def __str__(self):
        return f"{self.sku_code} - {self.product_name} ({self.tracking_mode})"


# ==============================================================================
# 2. Batch / Lot Master & Genealogy
# ==============================================================================

class BsntBatch(BaseModel):
    """Master batch/lot record with separated lifecycle, quality, customs, and location state."""
    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='bsnt_batches'
    )
    policy = models.ForeignKey(
        BsntProductTrackingPolicy,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='batches'
    )
    internal_batch_id = models.CharField(max_length=80, unique=True, db_index=True)
    manufacturer_batch_code = models.CharField(max_length=100, db_index=True)
    supplier_batch_code = models.CharField(max_length=100, blank=True, default='')
    manufacturer_name = models.CharField(max_length=160)
    production_site = models.CharField(max_length=160, blank=True, default='')
    supplier_name = models.CharField(max_length=160, blank=True, default='')
    source_document_ref = models.CharField(max_length=100, blank=True, default='')

    sku_code = models.CharField(max_length=80, db_index=True)
    product_name = models.CharField(max_length=200)
    country_of_origin = models.CharField(max_length=80, default='Germany')

    manufacture_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True, db_index=True)
    best_before_date = models.DateField(null=True, blank=True)
    retest_date = models.DateField(null=True, blank=True)
    shelf_life_days = models.PositiveIntegerField(null=True, blank=True)

    uom = models.CharField(max_length=30, default='UNIT')
    initial_quantity = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    on_hand_quantity = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    reserved_quantity = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    allocated_quantity = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    dispatched_quantity = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    quarantined_quantity = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))

    batch_status = models.CharField(max_length=30, choices=BATCH_STATUS_CHOICES, default='registered', db_index=True)
    quality_status = models.CharField(max_length=30, choices=QUALITY_STATUS_CHOICES, default='pending', db_index=True)
    customs_status = models.CharField(max_length=30, choices=CUSTOMS_STATUS_CHOICES, default='not_applicable', db_index=True)

    owner_name = models.CharField(max_length=160, blank=True, default='')
    current_warehouse = models.CharField(max_length=160, blank=True, default='')
    current_location_bin = models.CharField(max_length=100, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    is_demo_data = models.BooleanField(default=False)

    class Meta:
        db_table = 'bsnt_batches'
        ordering = ['expiry_date', '-created_at']
        indexes = [
            models.Index(fields=['sku_code', 'manufacturer_batch_code']),
            models.Index(fields=['batch_status', 'quality_status']),
        ]

    @property
    def available_quantity(self):
        avail = self.on_hand_quantity - self.reserved_quantity - self.allocated_quantity - self.quarantined_quantity
        return max(avail, Decimal('0.000'))

    def __str__(self):
        return f"{self.internal_batch_id} ({self.sku_code} / MFG: {self.manufacturer_batch_code})"


class BsntBatchGenealogy(BaseModel):
    """Parent-child batch lineage for manufacturing inputs, splits, merges, and repacks."""
    parent_batch = models.ForeignKey(BsntBatch, on_delete=models.CASCADE, related_name='child_genealogy_links')
    child_batch = models.ForeignKey(BsntBatch, on_delete=models.CASCADE, related_name='parent_genealogy_links')
    operation_type = models.CharField(max_length=35, choices=GENEALOGY_OP_CHOICES, db_index=True)
    quantity_transferred = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    uom = models.CharField(max_length=30, default='UNIT')
    reason = models.CharField(max_length=255)
    operator = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='bsnt_genealogy_ops')
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='bsnt_genealogy_approvals')
    approval_status = models.CharField(max_length=25, choices=APPROVAL_STATUS_CHOICES, default='approved')
    correlation_id = models.CharField(max_length=80, blank=True, default='')

    class Meta:
        db_table = 'bsnt_batch_genealogy'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.parent_batch.internal_batch_id} -> {self.child_batch.internal_batch_id} ({self.operation_type})"


# ==============================================================================
# 3. Serial Number Master & Warranty
# ==============================================================================

class BsntSerialNumber(BaseModel):
    """Individual serialised unit identity linked optionally to batch, handling unit, and warranty."""
    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='bsnt_serials'
    )
    policy = models.ForeignKey(
        BsntProductTrackingPolicy,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='serials'
    )
    batch = models.ForeignKey(
        BsntBatch,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='serials'
    )
    serial_number = models.CharField(max_length=120, db_index=True)
    manufacturer_serial = models.CharField(max_length=120, blank=True, default='', db_index=True)
    internal_serial = models.CharField(max_length=120, blank=True, default='', db_index=True)
    imei_or_alt_id = models.CharField(max_length=120, blank=True, default='')
    normalized_uniqueness_key = models.CharField(max_length=220, unique=True, db_index=True)

    sku_code = models.CharField(max_length=80, db_index=True)
    product_name = models.CharField(max_length=200)
    manufacturer_name = models.CharField(max_length=160, blank=True, default='')
    country_of_origin = models.CharField(max_length=80, default='Germany')

    lifecycle_status = models.CharField(max_length=30, choices=SERIAL_LIFECYCLE_CHOICES, default='received', db_index=True)
    quality_status = models.CharField(max_length=30, choices=QUALITY_STATUS_CHOICES, default='pending', db_index=True)
    customs_status = models.CharField(max_length=30, choices=CUSTOMS_STATUS_CHOICES, default='not_applicable', db_index=True)

    current_owner = models.CharField(max_length=160, blank=True, default='')
    current_custodian = models.CharField(max_length=160, blank=True, default='')
    current_warehouse = models.CharField(max_length=160, blank=True, default='')
    current_location_bin = models.CharField(max_length=100, blank=True, default='')
    handling_unit_code = models.CharField(max_length=100, blank=True, default='')
    container_number = models.CharField(max_length=80, blank=True, default='', db_index=True)
    shipment_ref = models.CharField(max_length=80, blank=True, default='', db_index=True)

    manufacture_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    warranty_start_date = models.DateField(null=True, blank=True)
    warranty_end_date = models.DateField(null=True, blank=True)
    warranty_status = models.CharField(max_length=40, default='active')
    is_demo_data = models.BooleanField(default=False)

    class Meta:
        db_table = 'bsnt_serial_numbers'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.serial_number} [{self.sku_code}] ({self.lifecycle_status})"


# ==============================================================================
# 4. Append-Only Immutable Traceability Event Ledger
# ==============================================================================

class BsntTraceabilityEvent(BaseModel):
    """Append-only event history. Never overwrite; identity corrections create new events."""
    event_id = models.CharField(max_length=80, unique=True, db_index=True)
    idempotency_key = models.CharField(max_length=120, unique=True, db_index=True)
    correlation_id = models.CharField(max_length=80, blank=True, default='', db_index=True)

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='bsnt_events'
    )
    batch = models.ForeignKey(BsntBatch, on_delete=models.SET_NULL, null=True, blank=True, related_name='events')
    serial = models.ForeignKey(BsntSerialNumber, on_delete=models.SET_NULL, null=True, blank=True, related_name='events')

    event_type = models.CharField(max_length=40, choices=EVENT_TYPE_CHOICES, db_index=True)
    quantity_delta = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    previous_value = models.CharField(max_length=255, blank=True, default='')
    new_value = models.CharField(max_length=255, blank=True, default='')

    warehouse_name = models.CharField(max_length=160, blank=True, default='')
    from_location = models.CharField(max_length=120, blank=True, default='')
    to_location = models.CharField(max_length=120, blank=True, default='')
    container_number = models.CharField(max_length=80, blank=True, default='')
    shipment_ref = models.CharField(max_length=80, blank=True, default='')
    seal_number = models.CharField(max_length=80, blank=True, default='')
    source_document = models.CharField(max_length=100, blank=True, default='')

    actor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='bsnt_events')
    actor_name = models.CharField(max_length=160, default='System')
    device_id = models.CharField(max_length=100, blank=True, default='')
    source_system = models.CharField(max_length=60, default='GlobSuite BSNT')
    client_timestamp = models.DateTimeField(null=True, blank=True)
    server_timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    reason = models.CharField(max_length=255, blank=True, default='')
    evidence_ref = models.CharField(max_length=255, blank=True, default='')
    is_offline_sync = models.BooleanField(default=False)
    metadata_json = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'bsnt_traceability_events'
        ordering = ['-server_timestamp']

    def __str__(self):
        return f"{self.event_id} | {self.event_type}"


# ==============================================================================
# 5. FIFO / FEFO Stock Allocation & Serial Reservation
# ==============================================================================

class BsntReservationAllocation(BaseModel):
    """Order reservations & explainable FIFO/FEFO batch/serial allocations."""
    ALLOC_STATUS = (
        ('reserved', 'Reserved'),
        ('allocated', 'Allocated'),
        ('picked', 'Picked'),
        ('dispatched', 'Dispatched'),
        ('released_cancelled', 'Released / Cancelled'),
    )
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, null=True, blank=True)
    order_number = models.CharField(max_length=80, db_index=True)
    shipment_ref = models.CharField(max_length=80, blank=True, default='')
    customer_name = models.CharField(max_length=160)
    strategy_used = models.CharField(max_length=20, choices=ALLOCATION_STRATEGY_CHOICES, default='FEFO')
    batch = models.ForeignKey(BsntBatch, on_delete=models.SET_NULL, null=True, blank=True, related_name='allocations')
    serial = models.ForeignKey(BsntSerialNumber, on_delete=models.SET_NULL, null=True, blank=True, related_name='allocations')
    allocated_quantity = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('1.000'))
    status = models.CharField(max_length=30, choices=ALLOC_STATUS, default='allocated', db_index=True)
    selection_reason = models.CharField(max_length=255, default='FEFO shortest valid shelf-life selected')
    expires_at = models.DateTimeField(null=True, blank=True)
    override_approved_by = models.CharField(max_length=160, blank=True, default='')

    class Meta:
        db_table = 'bsnt_allocations'
        ordering = ['-created_at']


# ==============================================================================
# 6. Quality Inspections & Regulatory Certificates
# ==============================================================================

class BsntInspection(BaseModel):
    """Quality inspection plan execution, sampling, and batch/serial release decisions."""
    inspection_number = models.CharField(max_length=80, unique=True, db_index=True)
    batch = models.ForeignKey(BsntBatch, on_delete=models.CASCADE, null=True, blank=True, related_name='inspections')
    serial = models.ForeignKey(BsntSerialNumber, on_delete=models.CASCADE, null=True, blank=True, related_name='inspections')
    inspection_plan = models.CharField(max_length=160)
    sample_size = models.PositiveIntegerField(default=5)
    test_summary = models.TextField(blank=True, default='')
    decision = models.CharField(max_length=30, choices=QUALITY_STATUS_CHOICES, default='pending')
    inspector_name = models.CharField(max_length=160)
    lab_name = models.CharField(max_length=160, blank=True, default='')
    inspected_at = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'bsnt_inspections'
        ordering = ['-inspected_at']


class BsntCertificate(BaseModel):
    """CoA, CoO, Conformity, Calibration, and Customs Permit links."""
    VERIF_STATUS = (
        ('verified', 'Verified'),
        ('pending', 'Pending Verification'),
        ('expired', 'Expired'),
        ('revoked', 'Revoked'),
    )
    certificate_number = models.CharField(max_length=100, unique=True, db_index=True)
    certificate_type = models.CharField(max_length=30, choices=CERTIFICATE_TYPE_CHOICES, default='coa')
    batch = models.ForeignKey(BsntBatch, on_delete=models.CASCADE, null=True, blank=True, related_name='certificates')
    serial = models.ForeignKey(BsntSerialNumber, on_delete=models.CASCADE, null=True, blank=True, related_name='certificates')
    issuer_name = models.CharField(max_length=160)
    issue_date = models.DateField()
    expiry_date = models.DateField(null=True, blank=True)
    verification_status = models.CharField(max_length=25, choices=VERIF_STATUS, default='verified')
    document_url = models.CharField(max_length=255, blank=True, default='')
    hs_code = models.CharField(max_length=40, blank=True, default='')
    country_of_origin = models.CharField(max_length=80, blank=True, default='')

    class Meta:
        db_table = 'bsnt_certificates'
        ordering = ['-issue_date']


# ==============================================================================
# 7. Product Recall Management & Affected Exposure
# ==============================================================================

class BsntRecallCase(BaseModel):
    """Product recall governance with classification, containment, and closure approval."""
    recall_number = models.CharField(max_length=80, unique=True, db_index=True)
    title = models.CharField(max_length=200)
    classification = models.CharField(max_length=30, choices=RECALL_CLASS_CHOICES, default='class_ii_moderate')
    status = models.CharField(max_length=30, choices=RECALL_STATUS_CHOICES, default='active', db_index=True)
    trigger_type = models.CharField(max_length=40, default='batch')
    target_sku = models.CharField(max_length=80, db_index=True)
    target_batch_code = models.CharField(max_length=100, blank=True, default='')
    reason = models.TextField()

    initiated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='bsnt_recalls_initiated')
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='bsnt_recalls_approved')
    closure_approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='bsnt_recalls_closed')

    total_affected_units = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    recovered_units = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    opened_at = models.DateTimeField(auto_now_add=True)
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'bsnt_recall_cases'
        ordering = ['-opened_at']


class BsntRecallAffectedUnit(BaseModel):
    """Specific batches/serials and downstream exposure impacted by a RecallCase."""
    EXPOSURE_STATES = (
        ('on_hand', 'On Hand Warehouse'),
        ('reserved', 'Reserved / Allocated'),
        ('in_transit', 'In Transit Shipment'),
        ('delivered', 'Delivered to Customer'),
        ('returned', 'Returned / Recovered'),
    )
    recall_case = models.ForeignKey(BsntRecallCase, on_delete=models.CASCADE, related_name='affected_units')
    batch = models.ForeignKey(BsntBatch, on_delete=models.SET_NULL, null=True, blank=True)
    serial = models.ForeignKey(BsntSerialNumber, on_delete=models.SET_NULL, null=True, blank=True)
    exposure_state = models.CharField(max_length=25, choices=EXPOSURE_STATES, default='on_hand')
    quantity = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('1.000'))
    customer_name = models.CharField(max_length=160, blank=True, default='')
    shipment_ref = models.CharField(max_length=80, blank=True, default='')
    location_name = models.CharField(max_length=160, blank=True, default='')
    action_taken = models.CharField(max_length=60, default='quarantined')
    notification_sent = models.BooleanField(default=False)
    resolved = models.BooleanField(default=False)

    class Meta:
        db_table = 'bsnt_recall_affected_units'


# ==============================================================================
# 8. Returns, Repair, Replacement & Warranty Claims
# ==============================================================================

class BsntReturnRepair(BaseModel):
    """RMA verification, repair/component lineage, and disposition workflow."""
    rma_number = models.CharField(max_length=80, unique=True, db_index=True)
    return_source = models.CharField(max_length=30, default='customer')
    batch = models.ForeignKey(BsntBatch, on_delete=models.SET_NULL, null=True, blank=True, related_name='returns')
    serial = models.ForeignKey(BsntSerialNumber, on_delete=models.SET_NULL, null=True, blank=True, related_name='returns')
    original_shipment_ref = models.CharField(max_length=80, blank=True, default='')
    customer_name = models.CharField(max_length=160)
    warranty_claim_eligible = models.BooleanField(default=True)
    condition_notes = models.TextField(blank=True, default='')
    disposition = models.CharField(max_length=30, choices=RMA_DISPOSITION_CHOICES, default='pending_inspection')
    replacement_serial = models.ForeignKey(
        BsntSerialNumber,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='replaced_for_returns'
    )
    removed_component_serial = models.CharField(max_length=120, blank=True, default='')
    installed_component_serial = models.CharField(max_length=120, blank=True, default='')
    service_notes = models.TextField(blank=True, default='')
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'bsnt_returns_repairs'
        ordering = ['-created_at']


# ==============================================================================
# 9. Maker-Checker Governance Approvals
# ==============================================================================

class BsntApprovalRequest(BaseModel):
    """Dual-control maker-checker workflow for high-risk identity and recall operations."""
    ACTION_TYPES = (
        ('identity_correction', 'Controlled Identity Correction'),
        ('batch_split', 'Batch Split'),
        ('batch_merge', 'Batch Merge'),
        ('recall_closure', 'Recall Case Closure'),
        ('quality_release', 'Quality Quarantine Release'),
        ('fefo_override', 'FEFO Shelf-Life Override'),
    )
    request_number = models.CharField(max_length=80, unique=True, db_index=True)
    action_type = models.CharField(max_length=35, choices=ACTION_TYPES, db_index=True)
    target_model = models.CharField(max_length=60)
    target_id = models.CharField(max_length=80)
    previous_value = models.CharField(max_length=255, blank=True, default='')
    proposed_value = models.CharField(max_length=255, blank=True, default='')
    reason = models.TextField()
    evidence_ref = models.CharField(max_length=255, blank=True, default='')

    requested_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='bsnt_approvals_requested')
    requester_name = models.CharField(max_length=160, default='Operator')
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='bsnt_approvals_reviewed')
    approver_name = models.CharField(max_length=160, blank=True, default='')
    status = models.CharField(max_length=25, choices=APPROVAL_STATUS_CHOICES, default='pending', db_index=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    review_notes = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'bsnt_approval_requests'
        ordering = ['-created_at']


# ==============================================================================
# 10. Optional IoT Sensor Condition Readings & Identifier Exceptions
# ==============================================================================

class BsntSensorConditionEvent(BaseModel):
    """Cold-chain / shock IoT condition tracking with calibration validity enforcement."""
    sensor_id = models.CharField(max_length=80, db_index=True)
    batch = models.ForeignKey(BsntBatch, on_delete=models.SET_NULL, null=True, blank=True, related_name='sensor_events')
    serial = models.ForeignKey(BsntSerialNumber, on_delete=models.SET_NULL, null=True, blank=True, related_name='sensor_events')
    container_number = models.CharField(max_length=80, blank=True, default='')
    metric_type = models.CharField(max_length=30, default='temperature_c')
    reading_value = models.DecimalField(max_digits=10, decimal_places=2)
    threshold_min = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('2.00'))
    threshold_max = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('8.00'))
    is_excursion = models.BooleanField(default=False, db_index=True)
    calibration_valid = models.BooleanField(default=True)
    calibration_expires_at = models.DateField(null=True, blank=True)
    recorded_at = models.DateTimeField(db_index=True)
    location_name = models.CharField(max_length=160, blank=True, default='')

    class Meta:
        db_table = 'bsnt_sensor_events'
        ordering = ['-recorded_at']


class BsntIdentifierException(BaseModel):
    """Receiving and scanning mismatches, duplicates, expired, and unknown identifiers."""
    EXCEPTION_CATEGORIES = (
        ('duplicate_serial', 'Duplicate Serial Detected'),
        ('malformed_format', 'Malformed / Invalid Check Digit'),
        ('unknown_identifier', 'Unknown Identifier'),
        ('wrong_product', 'Product / SKU Mismatch'),
        ('expired_stock', 'Expired / Below Min Shelf-Life'),
        ('blocked_quarantined', 'Quarantined / Recalled Lock'),
        ('wrong_location', 'Unauthorized Location'),
    )
    exception_number = models.CharField(max_length=80, unique=True, db_index=True)
    scanned_value = models.CharField(max_length=255)
    category = models.CharField(max_length=35, choices=EXCEPTION_CATEGORIES, db_index=True)
    expected_sku = models.CharField(max_length=80, blank=True, default='')
    facility_name = models.CharField(max_length=160)
    source_document = models.CharField(max_length=100, blank=True, default='')
    details = models.TextField()
    is_resolved = models.BooleanField(default=False, db_index=True)
    resolution_notes = models.TextField(blank=True, default='')
    detected_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'bsnt_identifier_exceptions'
        ordering = ['-detected_at']

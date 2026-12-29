from decimal import Decimal
from django.db import models
from django.utils import timezone
from common.models import TenantAwareModel, BaseModel


# ==========================================
# 1. ORGANIZATION, LEGAL ENTITIES, MASTERS & FX
# ==========================================
class OmsLegalEntity(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_legal_entities', db_index=True)
    code = models.CharField(max_length=32, db_index=True)
    name = models.CharField(max_length=255)
    country_iso = models.CharField(max_length=8, default='DE')
    default_currency = models.CharField(max_length=8, default='EUR')
    timezone_name = models.CharField(max_length=64, default='Europe/Berlin')
    tax_registration_no = models.CharField(max_length=80, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'oms_legal_entities'
        unique_together = ('company', 'code')
        ordering = ['name']

    def __str__(self):
        return f"{self.code} - {self.name}"


class OmsBranch(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_branches', db_index=True)
    legal_entity = models.ForeignKey(OmsLegalEntity, on_delete=models.CASCADE, related_name='branches')
    default_warehouse = models.ForeignKey('wms.WmsWarehouse', on_delete=models.SET_NULL, null=True, blank=True)
    code = models.CharField(max_length=32, db_index=True)
    name = models.CharField(max_length=200)
    country_iso = models.CharField(max_length=8, default='DE')
    timezone_name = models.CharField(max_length=64, default='Europe/Berlin')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'oms_branches'
        unique_together = ('company', 'code')

    def __str__(self):
        return f"{self.code} - {self.name}"


class OmsCustomer(TenantAwareModel):
    ACCOUNT_STATUSES = (('ACTIVE', 'Active'), ('CREDIT_HOLD', 'Credit Hold'), ('SUSPENDED', 'Suspended'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_customers', db_index=True)
    legal_entity = models.ForeignKey(OmsLegalEntity, on_delete=models.SET_NULL, null=True, blank=True)
    customer_code = models.CharField(max_length=48, db_index=True)
    name = models.CharField(max_length=255)
    segment = models.CharField(max_length=32, default='B2B_WHOLESALE')  # B2B, B2C, DISTRIBUTOR, MARKETPLACE
    country_iso = models.CharField(max_length=8, default='DE')
    currency = models.CharField(max_length=8, default='EUR')
    credit_limit_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('250000.00'))
    current_exposure_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    account_status = models.CharField(max_length=24, choices=ACCOUNT_STATUSES, default='ACTIVE')
    portal_email = models.EmailField(blank=True)
    payment_terms = models.CharField(max_length=32, default='NET_30')

    class Meta:
        db_table = 'oms_customers'
        unique_together = ('company', 'customer_code')
        ordering = ['name']

    def __str__(self):
        return f"{self.customer_code} - {self.name}"


class OmsAddress(BaseModel):
    customer = models.ForeignKey(OmsCustomer, on_delete=models.CASCADE, related_name='addresses')
    address_type = models.CharField(max_length=16, default='SHIP_TO')  # SHIP_TO, BILL_TO
    label = models.CharField(max_length=120)
    street = models.CharField(max_length=255)
    city = models.CharField(max_length=120)
    postal_code = models.CharField(max_length=32)
    country_iso = models.CharField(max_length=8, default='DE')

    class Meta:
        db_table = 'oms_addresses'


class OmsSupplier(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_suppliers', db_index=True)
    supplier_code = models.CharField(max_length=48, db_index=True)
    name = models.CharField(max_length=255)
    country_iso = models.CharField(max_length=8, default='CN')
    portal_email = models.EmailField(blank=True)
    lead_time_days = models.PositiveIntegerField(default=10)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'oms_suppliers'
        unique_together = ('company', 'supplier_code')


class OmsProduct(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_products', db_index=True)
    preferred_supplier = models.ForeignKey(OmsSupplier, on_delete=models.SET_NULL, null=True, blank=True)
    sku_code = models.CharField(max_length=64, db_index=True)
    name = models.CharField(max_length=255)
    uom = models.CharField(max_length=16, default='EACH')
    hs_code = models.CharField(max_length=20, blank=True)
    country_of_origin = models.CharField(max_length=8, default='DE')
    list_price = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('100.00'))
    cost_floor = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('65.00'))
    is_dangerous_goods = models.BooleanField(default=False)
    is_export_controlled = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'oms_products'
        unique_together = ('company', 'sku_code')

    def __str__(self):
        return f"{self.sku_code} - {self.name}"


class OmsFxRate(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_fx_rates', db_index=True)
    from_currency = models.CharField(max_length=8)
    to_currency = models.CharField(max_length=8, default='USD')
    rate = models.DecimalField(max_digits=14, decimal_places=6)
    fx_source = models.CharField(max_length=64, default='ECB_REFERENCE_SIMULATED')
    effective_utc = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'oms_fx_rates'


# ==========================================
# 2. SALES ORDERS, LINES, REVISIONS, APPROVALS & HISTORY
# ==========================================
class OmsSalesOrder(TenantAwareModel):
    ORDER_TYPES = (
        ('SALES', 'Commercial Sales Order'),
        ('REPLENISHMENT', 'Replenishment Reference Order'),
        ('RETURN', 'Return Replacement Order'),
        ('DROP_SHIP', 'Drop-Ship Direct Vendor Order'),
        ('CROSS_DOCK', 'Cross-Dock Flow Order'),
        ('INTERCOMPANY', 'Intercompany Transfer Order'),
        ('STOCK_TRANSFER', 'Warehouse Stock Transfer'),
        ('PROJECT', 'Project / Contract Order'),
        ('CHARGE_ONLY', 'Charge / Service Only Order'),
    )
    CHANNELS = (
        ('MANUAL_UI', 'Manual Backoffice UI'),
        ('CUSTOMER_PORTAL', 'Customer Self-Service Portal'),
        ('REST_API', 'Enterprise REST API'),
        ('EDI', 'EDI 850 / ORDERS'),
        ('CSV_IMPORT', 'Batch CSV / XLSX Intake'),
        ('MARKETPLACE', 'E-Commerce / Marketplace'),
    )
    HEADER_STATUSES = (
        ('DRAFT', 'Draft'),
        ('VALIDATION_PENDING', 'Imported / Validation Pending'),
        ('VALIDATION_FAILED', 'Validation Failed'),
        ('APPROVAL_PENDING', 'Approval Pending'),
        ('ON_HOLD', 'Credit / Pricing / Compliance Hold'),
        ('SUBMITTED', 'Submitted'),
        ('ACCEPTED', 'Accepted'),
        ('PARTIALLY_ACCEPTED', 'Partially Accepted'),
        ('ALLOCATED', 'Allocated / Reserved'),
        ('PARTIALLY_ALLOCATED', 'Partially Allocated'),
        ('BACKORDERED', 'Backordered'),
        ('FULFILMENT_REQUESTED', 'Fulfilment Requested (WMS)'),
        ('DISPATCHED', 'Dispatched'),
        ('IN_TRANSIT', 'In Transit'),
        ('DELIVERED', 'Delivered'),
        ('COMPLETED', 'Completed & Invoiced'),
        ('CLOSED', 'Closed'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_orders', db_index=True)
    legal_entity = models.ForeignKey(OmsLegalEntity, on_delete=models.PROTECT, related_name='orders')
    branch = models.ForeignKey(OmsBranch, on_delete=models.SET_NULL, null=True, blank=True, related_name='orders')
    customer = models.ForeignKey(OmsCustomer, on_delete=models.PROTECT, related_name='orders')
    ship_to_address = models.ForeignKey(OmsAddress, on_delete=models.SET_NULL, null=True, blank=True, related_name='ship_to_orders')

    order_number = models.CharField(max_length=64, unique=True, db_index=True)
    external_order_ref = models.CharField(max_length=120, blank=True, db_index=True)
    customer_po_number = models.CharField(max_length=100, blank=True)
    idempotency_key = models.CharField(max_length=128, blank=True, default='', db_index=True)
    correlation_id = models.CharField(max_length=100, blank=True, db_index=True)

    order_type = models.CharField(max_length=24, choices=ORDER_TYPES, default='SALES')
    channel = models.CharField(max_length=24, choices=CHANNELS, default='MANUAL_UI')
    header_status = models.CharField(max_length=32, choices=HEADER_STATUSES, default='DRAFT', db_index=True)
    fulfilment_status = models.CharField(max_length=32, default='UNSTARTED')
    shipment_status = models.CharField(max_length=32, default='NOT_BOOKED')

    currency = models.CharField(max_length=8, default='EUR')
    fx_rate_snapshot = models.DecimalField(max_digits=14, decimal_places=6, default=Decimal('1.080000'))
    fx_source = models.CharField(max_length=64, default='ECB_REFERENCE_SIMULATED')
    incoterm = models.CharField(max_length=16, default='DAP')
    incoterm_place = models.CharField(max_length=120, default='Hamburg')
    ship_complete = models.BooleanField(default=False)

    subtotal_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    total_amount_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    requested_delivery_utc = models.DateTimeField(null=True, blank=True)
    promised_delivery_utc = models.DateTimeField(null=True, blank=True)

    credit_hold = models.BooleanField(default=False)
    pricing_hold = models.BooleanField(default=False)
    compliance_hold = models.BooleanField(default=False)
    revision_number = models.PositiveIntegerField(default=1)
    version = models.PositiveIntegerField(default=1)  # Optimistic locking counter

    class Meta:
        db_table = 'oms_sales_orders'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.order_number} [{self.header_status}]"


class OmsSalesOrderLine(BaseModel):
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='lines')
    line_number = models.PositiveIntegerField(default=1)
    product = models.ForeignKey(OmsProduct, on_delete=models.PROTECT)
    ordered_qty = models.PositiveIntegerField(default=1)
    allocated_qty = models.PositiveIntegerField(default=0)
    backordered_qty = models.PositiveIntegerField(default=0)
    dispatched_qty = models.PositiveIntegerField(default=0)
    delivered_qty = models.PositiveIntegerField(default=0)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    discount_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('0.00'))
    line_status = models.CharField(max_length=32, default='OPEN')
    requested_lot = models.CharField(max_length=80, blank=True)

    class Meta:
        db_table = 'oms_sales_order_lines'
        ordering = ['line_number']


class OmsOrderRevision(BaseModel):
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='revisions')
    revision_number = models.PositiveIntegerField()
    change_summary = models.TextField()
    previous_total_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    new_total_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    revalidation_required = models.BooleanField(default=True)
    revised_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        db_table = 'oms_order_revisions'
        ordering = ['-revision_number']


class OmsOrderStatusHistory(BaseModel):
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='status_history')
    dimension = models.CharField(max_length=24, default='HEADER')  # HEADER, FULFILMENT, SHIPMENT
    previous_status = models.CharField(max_length=32)
    new_status = models.CharField(max_length=32)
    actor = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    reason = models.TextField(blank=True)
    correlation_id = models.CharField(max_length=100, blank=True)
    changed_at_utc = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'oms_order_status_history'
        ordering = ['-changed_at_utc']


class OmsOrderApproval(TenantAwareModel):
    APPROVAL_TYPES = (('CREDIT', 'Credit Limit Exception'), ('PRICING', 'Discount / Margin Floor Override'), ('COMPLIANCE', 'Export Control Release'))
    DECISIONS = (('PENDING', 'Pending Decision'), ('APPROVED', 'Approved'), ('REJECTED', 'Rejected'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_approvals', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='approvals')
    approval_type = models.CharField(max_length=24, choices=APPROVAL_TYPES)
    decision = models.CharField(max_length=16, choices=DECISIONS, default='PENDING')
    reason = models.TextField(blank=True)
    decided_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    decided_at_utc = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'oms_order_approvals'


# ==========================================
# 3. ATP, ALLOCATIONS, BACKORDERS & FULFILMENT / WMS / TMS / FMS HANDOFF
# ==========================================
class OmsAtpResult(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_atp_results', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='atp_results')
    sku_code = models.CharField(max_length=64)
    requested_qty = models.PositiveIntegerField()
    wms_usable_qty = models.PositiveIntegerField(default=0)
    promised_qty = models.PositiveIntegerField(default=0)
    shortfall_qty = models.PositiveIntegerField(default=0)
    source_system = models.CharField(max_length=32, default='GLOBSUITE_WMS')
    checked_at_utc = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'oms_atp_results'


class OmsAllocation(TenantAwareModel):
    RES_TYPES = (('HARD', 'Hard Reservation'), ('SOFT', 'Soft Reservation'), ('DROP_SHIP', 'Drop-Ship Supplier Allocation'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_allocations', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='allocations')
    line = models.ForeignKey(OmsSalesOrderLine, on_delete=models.CASCADE, related_name='allocations')
    wms_warehouse = models.ForeignKey('wms.WmsWarehouse', on_delete=models.SET_NULL, null=True, blank=True)
    allocation_mode = models.CharField(max_length=16, default='FEFO')
    reservation_type = models.CharField(max_length=16, choices=RES_TYPES, default='HARD')
    allocated_qty = models.PositiveIntegerField()
    lot_number = models.CharField(max_length=80, blank=True)
    status = models.CharField(max_length=20, default='ACTIVE')  # ACTIVE, RELEASED, CONSUMED

    class Meta:
        db_table = 'oms_allocations'


class OmsBackorder(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_backorders', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='backorders')
    line = models.ForeignKey(OmsSalesOrderLine, on_delete=models.CASCADE)
    shortfall_qty = models.PositiveIntegerField()
    expected_restock_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=24, default='AWAITING_SUPPLY')

    class Meta:
        db_table = 'oms_backorders'


class OmsFulfilmentRequest(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_fulfilment_reqs', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='fulfilment_requests')
    wms_warehouse = models.ForeignKey('wms.WmsWarehouse', on_delete=models.SET_NULL, null=True, blank=True)
    wms_order = models.ForeignKey('wms.WmsOrder', on_delete=models.SET_NULL, null=True, blank=True)
    request_number = models.CharField(max_length=64, unique=True, db_index=True)
    idempotency_key = models.CharField(max_length=128, db_index=True)
    status = models.CharField(max_length=24, default='REQUESTED')  # REQUESTED, PICKING, PACKED, DISPATCHED

    class Meta:
        db_table = 'oms_fulfilment_requests'
        unique_together = ('company', 'idempotency_key')


class OmsFreightRequest(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_freight_reqs', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='freight_requests')
    lms_order = models.ForeignKey('lms.LmsOrder', on_delete=models.SET_NULL, null=True, blank=True)
    fms_booking = models.ForeignKey('freight.FreightBooking', on_delete=models.SET_NULL, null=True, blank=True)
    tms_shipment = models.ForeignKey('tms.TmsShipment', on_delete=models.SET_NULL, null=True, blank=True)
    request_number = models.CharField(max_length=64, unique=True)
    mode = models.CharField(max_length=32, default='MULTIMODAL')
    carrier_name = models.CharField(max_length=150, blank=True)
    tracking_ref = models.CharField(max_length=100, blank=True)
    pod_verified = models.BooleanField(default=False)
    status = models.CharField(max_length=24, default='REQUESTED')

    class Meta:
        db_table = 'oms_freight_requests'


class OmsTrackingEvent(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_tracking_events', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='tracking_events')
    idempotency_key = models.CharField(max_length=128, db_index=True)
    event_code = models.CharField(max_length=48)
    location_name = models.CharField(max_length=160)
    occurred_at_utc = models.DateTimeField(default=timezone.now)
    source_system = models.CharField(max_length=48, default='GLOBSUITE_TMS')
    is_simulated = models.BooleanField(default=True)

    class Meta:
        db_table = 'oms_tracking_events'
        unique_together = ('company', 'idempotency_key')
        ordering = ['-occurred_at_utc']


# ==========================================
# 4. TRADE COMPLIANCE, DOCUMENTS, RETURNS, EXCEPTIONS, FINANCE & OUTBOX
# ==========================================
class OmsComplianceHold(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_compliance_holds', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='compliance_holds')
    check_type = models.CharField(max_length=48, default='EXPORT_SANCTIONS_SCREENING')
    status = models.CharField(max_length=20, default='ACTIVE')  # ACTIVE, RELEASED
    reason = models.TextField()
    released_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    released_at_utc = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'oms_compliance_holds'


class OmsTradeDocument(TenantAwareModel):
    DOC_TYPES = (('ORDER_CONFIRMATION', 'Order Confirmation'), ('PROFORMA_INVOICE', 'Pro Forma / Commercial Invoice'), ('PACKING_LIST', 'Packing List'), ('EXPORT_PERMIT', 'Export / Trade Permit'), ('POD', 'Proof of Delivery'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_documents', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='documents')
    document_number = models.CharField(max_length=64, unique=True)
    document_type = models.CharField(max_length=32, choices=DOC_TYPES)
    version = models.PositiveIntegerField(default=1)
    shared_with_customer = models.BooleanField(default=True)
    shared_with_supplier = models.BooleanField(default=False)

    class Meta:
        db_table = 'oms_trade_documents'


class OmsReturnAuthorisation(TenantAwareModel):
    DISPOSITIONS = (('PENDING', 'Pending Inspection'), ('RESTOCK', 'Restock Available'), ('SCRAP', 'Scrap'), ('REPLACE', 'Send Replacement'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_rmas', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='rmas')
    rma_number = models.CharField(max_length=64, unique=True, db_index=True)
    reason_code = models.CharField(max_length=64, default='DAMAGED_IN_TRANSIT')
    returned_qty = models.PositiveIntegerField(default=1)
    disposition = models.CharField(max_length=24, choices=DISPOSITIONS, default='PENDING')
    status = models.CharField(max_length=24, default='REQUESTED')  # REQUESTED, APPROVED, INSPECTED, CLOSED

    class Meta:
        db_table = 'oms_return_authorisations'


class OmsExceptionCase(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_exceptions', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='exceptions')
    case_number = models.CharField(max_length=64, unique=True)
    category = models.CharField(max_length=48, default='STOCK_SHORTAGE')
    severity = models.CharField(max_length=16, default='HIGH')
    status = models.CharField(max_length=20, default='OPEN')
    description = models.TextField()
    resolution_notes = models.TextField(blank=True)

    class Meta:
        db_table = 'oms_exception_cases'


class OmsInvoiceRequest(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_invoice_reqs', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.CASCADE, related_name='invoice_requests')
    invoice_request_no = models.CharField(max_length=64, unique=True)
    idempotency_key = models.CharField(max_length=128, db_index=True)
    amount_usd = models.DecimalField(max_digits=14, decimal_places=2)
    currency = models.CharField(max_length=8, default='EUR')
    fx_rate_snapshot = models.DecimalField(max_digits=14, decimal_places=6, default=Decimal('1.080000'))
    erp_sync_status = models.CharField(max_length=32, default='POSTED_TO_ERP_SIMULATED')

    class Meta:
        db_table = 'oms_invoice_requests'
        unique_together = ('company', 'idempotency_key')


class OmsIntegrationMessage(TenantAwareModel):
    STATUSES = (('PENDING', 'Pending'), ('RETRYING', 'Retrying'), ('DELIVERED', 'Delivered'), ('DEAD_LETTER', 'Dead-Letter Queue'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_integration_msgs', db_index=True)
    order = models.ForeignKey(OmsSalesOrder, on_delete=models.SET_NULL, null=True, blank=True)
    message_id = models.CharField(max_length=64, unique=True)
    target_system = models.CharField(max_length=48, default='GLOBSUITE_WMS')
    event_type = models.CharField(max_length=64)
    correlation_id = models.CharField(max_length=100)
    idempotency_key = models.CharField(max_length=128, db_index=True)
    payload = models.JSONField(default=dict)
    status = models.CharField(max_length=20, choices=STATUSES, default='DELIVERED')
    retry_count = models.PositiveIntegerField(default=0)
    max_retries = models.PositiveIntegerField(default=3)
    last_error = models.TextField(blank=True)
    is_simulated = models.BooleanField(default=True)

    class Meta:
        db_table = 'oms_integration_messages'
        ordering = ['-created_at']


class OmsAuditEvent(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='oms_audit_events', db_index=True)
    actor = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    actor_role = models.CharField(max_length=64, blank=True)
    action = models.CharField(max_length=64, db_index=True)
    entity_type = models.CharField(max_length=64)
    entity_id = models.CharField(max_length=64)
    previous_state = models.CharField(max_length=64, blank=True)
    new_state = models.CharField(max_length=64, blank=True)
    reason = models.TextField(blank=True)
    correlation_id = models.CharField(max_length=100, blank=True)

    class Meta:
        db_table = 'oms_audit_events'
        ordering = ['-created_at']

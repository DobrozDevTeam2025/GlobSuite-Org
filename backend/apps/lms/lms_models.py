from decimal import Decimal
from django.db import models
from django.utils import timezone
from common.models import TenantAwareModel, BaseModel


# ==========================================
# 1. TENANT / BRANCH / GLOBAL MASTER DATA
# ==========================================
class LmsBranch(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_branches', db_index=True)
    code = models.CharField(max_length=32, db_index=True)
    name = models.CharField(max_length=200)
    legal_entity_name = models.CharField(max_length=255, blank=True)
    country_iso = models.CharField(max_length=8, default='DE', db_index=True)
    city = models.CharField(max_length=120, default='Hamburg')
    timezone_name = models.CharField(max_length=64, default='Europe/Berlin')
    default_currency = models.CharField(max_length=8, default='EUR')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'lms_branches'
        unique_together = ('company', 'code')
        ordering = ['name']

    def __str__(self):
        return f"{self.code} - {self.name}"


class LmsLocation(TenantAwareModel):
    LOCATION_TYPES = (
        ('PORT', 'Maritime Seaport'),
        ('AIRPORT', 'International Airport'),
        ('RAIL_TERMINAL', 'Intermodal Rail Terminal'),
        ('WAREHOUSE', 'Warehouse / CFS Facility'),
        ('HUB', 'Cross-Dock Logistics Hub'),
        ('CUSTOMER_SITE', 'Customer Dock / Plant'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_locations', db_index=True)
    unlocode = models.CharField(max_length=16, db_index=True)
    name = models.CharField(max_length=200)
    location_type = models.CharField(max_length=24, choices=LOCATION_TYPES, default='PORT')
    country_iso = models.CharField(max_length=8, db_index=True)
    city = models.CharField(max_length=120)
    timezone_name = models.CharField(max_length=64, default='UTC')
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'lms_locations'
        unique_together = ('company', 'unlocode')
        ordering = ['unlocode']

    def __str__(self):
        return f"{self.unlocode} ({self.name})"


class LmsService(TenantAwareModel):
    MODES = (
        ('MULTIMODAL', 'Multimodal Door-to-Door'),
        ('OCEAN', 'Ocean Freight FCL/LCL'),
        ('AIR', 'Air Freight Express/Cargo'),
        ('ROAD', 'Road FTL/LTL'),
        ('RAIL', 'Intermodal Rail'),
        ('COURIER', 'International Courier'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_services', db_index=True)
    service_code = models.CharField(max_length=32, db_index=True)
    name = models.CharField(max_length=200)
    primary_mode = models.CharField(max_length=24, choices=MODES, default='MULTIMODAL')
    sla_transit_days = models.PositiveIntegerField(default=14)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'lms_services'
        unique_together = ('company', 'service_code')

    def __str__(self):
        return f"{self.service_code} - {self.name}"


class LmsLane(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_lanes', db_index=True)
    lane_code = models.CharField(max_length=48, db_index=True)
    origin_location = models.ForeignKey(LmsLocation, on_delete=models.CASCADE, related_name='outbound_lanes')
    destination_location = models.ForeignKey(LmsLocation, on_delete=models.CASCADE, related_name='inbound_lanes')
    standard_transit_hours = models.PositiveIntegerField(default=240)
    distance_km = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('1500.00'))
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'lms_lanes'
        unique_together = ('company', 'lane_code')

    def __str__(self):
        return f"{self.lane_code}: {self.origin_location.unlocode} -> {self.destination_location.unlocode}"


class LmsFxRate(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_fx_rates', db_index=True)
    from_currency = models.CharField(max_length=8)
    to_currency = models.CharField(max_length=8, default='USD')
    rate = models.DecimalField(max_digits=14, decimal_places=6)
    fx_source = models.CharField(max_length=64, default='ECB_REFERENCE_SIMULATED')
    effective_date = models.DateField(default=timezone.now, db_index=True)

    class Meta:
        db_table = 'lms_fx_rates'
        ordering = ['-effective_date']

    def __str__(self):
        return f"{self.from_currency}/{self.to_currency} @ {self.rate} ({self.effective_date})"


# ==========================================
# 2. CRM, CUSTOMERS & PARTNER ECOSYSTEM
# ==========================================
class LmsCustomer(TenantAwareModel):
    KYC_STATUSES = (
        ('PENDING', 'Pending KYC Screening'),
        ('VERIFIED', 'KYC Verified'),
        ('SUSPENDED', 'Compliance / Credit Hold'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_customers', db_index=True)
    branch = models.ForeignKey(LmsBranch, on_delete=models.SET_NULL, null=True, blank=True, related_name='customers')
    customer_code = models.CharField(max_length=48, db_index=True)
    name = models.CharField(max_length=255)
    country_iso = models.CharField(max_length=8, default='DE')
    kyc_status = models.CharField(max_length=24, choices=KYC_STATUSES, default='VERIFIED')
    credit_limit_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('250000.00'))
    current_exposure_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    credit_override_approved = models.BooleanField(default=False)
    account_manager_email = models.EmailField(blank=True)
    sla_tier = models.CharField(max_length=32, default='ENTERPRISE_GOLD')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'lms_customers'
        unique_together = ('company', 'customer_code')
        ordering = ['name']

    def __str__(self):
        return f"{self.customer_code} - {self.name}"


class LmsPartner(TenantAwareModel):
    PARTNER_ROLES = (
        ('CARRIER', 'Ocean / Air / Road / Rail Carrier'),
        ('AGENT', 'Overseas Destination Agent'),
        ('SUPPLIER', 'Shipper / Vendor Supplier'),
        ('BROKER', 'Customs Brokerage Partner'),
        ('WAREHOUSE_3PL', 'External 3PL Facility Partner'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_partners', db_index=True)
    partner_code = models.CharField(max_length=48, db_index=True)
    name = models.CharField(max_length=255)
    partner_role = models.CharField(max_length=24, choices=PARTNER_ROLES, default='CARRIER')
    country_iso = models.CharField(max_length=8, default='NL')
    contact_email = models.EmailField(blank=True)
    on_time_score_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('96.50'))
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'lms_partners'
        unique_together = ('company', 'partner_code')

    def __str__(self):
        return f"{self.partner_code} ({self.name} - {self.partner_role})"


# ==========================================
# 3. GLOBAL ORDERS, LINES, PARTIES & CARGO
# ==========================================
class LmsOrder(TenantAwareModel):
    ORDER_TYPES = (
        ('IMPORT', 'International Import'),
        ('EXPORT', 'International Export'),
        ('DOMESTIC', 'Domestic Corridor'),
        ('CROSS_TRADE', 'Cross-Trade Triangular'),
        ('PROJECT_CARGO', 'Out-of-Gauge Project Cargo'),
        ('ECOMMERCE', 'E-Commerce Fulfillment'),
        ('RETURN', 'Reverse Return Order'),
    )
    ORDER_STATUSES = (
        ('DRAFT', 'Customer Request / Draft'),
        ('VALIDATED', 'Validated & Credit Cleared'),
        ('PLANNED', 'Multimodal Plan Created'),
        ('FREIGHT_BOOKED', 'Freight Booked (FMS)'),
        ('PICKUP_SCHEDULED', 'Pickup & Origin Ready (TMS/WMS)'),
        ('IN_TRANSIT', 'Departed / In Multimodal Transit'),
        ('ARRIVED', 'Arrived Destination Hub/Port'),
        ('CUSTOMS_CLEARED', 'Destination Customs & WMS Cleared'),
        ('OUT_FOR_DELIVERY', 'Final Mile Delivery Dispatched'),
        ('DELIVERED', 'Delivered & POD Verified'),
        ('FINANCE_RECONCILED', 'Cost/Revenue Reconciled'),
        ('CLOSED', 'Closed & Reviewed'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_orders', db_index=True)
    branch = models.ForeignKey(LmsBranch, on_delete=models.SET_NULL, null=True, blank=True, related_name='orders')
    customer = models.ForeignKey(LmsCustomer, on_delete=models.PROTECT, related_name='orders')
    service = models.ForeignKey(LmsService, on_delete=models.SET_NULL, null=True, blank=True, related_name='orders')
    origin_location = models.ForeignKey(LmsLocation, on_delete=models.PROTECT, related_name='origin_orders')
    destination_location = models.ForeignKey(LmsLocation, on_delete=models.PROTECT, related_name='destination_orders')
    parent_order = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='split_children')

    order_number = models.CharField(max_length=64, unique=True, db_index=True)
    order_type = models.CharField(max_length=24, choices=ORDER_TYPES, default='EXPORT')
    incoterm = models.CharField(max_length=16, default='CIF')
    mode_mix = models.CharField(max_length=64, default='ROAD+OCEAN+ROAD')
    status = models.CharField(max_length=32, choices=ORDER_STATUSES, default='DRAFT', db_index=True)
    version = models.PositiveIntegerField(default=1)

    requested_pickup_utc = models.DateTimeField(default=timezone.now)
    promised_delivery_utc = models.DateTimeField(null=True, blank=True)
    current_eta_utc = models.DateTimeField(null=True, blank=True)
    eta_source = models.CharField(max_length=24, default='CALCULATED')  # LIVE_PROVIDER, CALCULATED, MANUAL

    total_weight_kg = models.DecimalField(max_digits=12, decimal_places=3, default=Decimal('1000.000'))
    total_volume_cbm = models.DecimalField(max_digits=10, decimal_places=4, default=Decimal('4.5000'))
    declared_value_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('50000.00'))
    is_high_value = models.BooleanField(default=False)
    is_dangerous_goods = models.BooleanField(default=False)
    requires_pod = models.BooleanField(default=True)
    requires_customs_clearance = models.BooleanField(default=True)

    high_value_approved = models.BooleanField(default=False)
    credit_check_passed = models.BooleanField(default=False)
    customer_reference = models.CharField(max_length=120, blank=True)

    class Meta:
        db_table = 'lms_orders'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.order_number} [{self.status}]"


class LmsOrderLine(BaseModel):
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='lines')
    line_number = models.PositiveIntegerField(default=1)
    sku_code = models.CharField(max_length=64)
    description = models.CharField(max_length=255)
    quantity = models.DecimalField(max_digits=12, decimal_places=3, default=Decimal('1.000'))
    uom = models.CharField(max_length=20, default='CARTONS')
    weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('100.00'))
    volume_cbm = models.DecimalField(max_digits=10, decimal_places=4, default=Decimal('0.5000'))

    class Meta:
        db_table = 'lms_order_lines'
        ordering = ['line_number']


class LmsOrderParty(BaseModel):
    PARTY_TYPES = (('SHIPPER', 'Shipper'), ('CONSIGNEE', 'Consignee'), ('NOTIFY', 'Notify Party'), ('BROKER', 'Customs Broker'))
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='parties')
    party_type = models.CharField(max_length=20, choices=PARTY_TYPES)
    name = models.CharField(max_length=255)
    country_iso = models.CharField(max_length=8, default='DE')
    address = models.TextField(blank=True)

    class Meta:
        db_table = 'lms_order_parties'


class LmsCargoItem(BaseModel):
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='cargo_items')
    cargo_code = models.CharField(max_length=64)
    hs_code = models.CharField(max_length=20, blank=True)
    packaging_type = models.CharField(max_length=40, default='EURO_PALLET')
    un_number = models.CharField(max_length=16, blank=True)
    dg_class = models.CharField(max_length=16, blank=True)
    temperature_range = models.CharField(max_length=32, blank=True)
    gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('250.00'))

    class Meta:
        db_table = 'lms_cargo_items'


# ==========================================
# 4. MULTIMODAL PLANNING, LEGS & ADAPTER REFERENCES
# ==========================================
class LmsPlan(TenantAwareModel):
    PLAN_STATUSES = (('DRAFT', 'Draft Plan'), ('PENDING_CHANGE_APPROVAL', 'Route Change Awaiting Approval'), ('ACTIVE', 'Approved & Active'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_plans', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='plans')
    plan_number = models.CharField(max_length=64, unique=True, db_index=True)
    version = models.PositiveIntegerField(default=1)
    selected_carrier = models.ForeignKey(LmsPartner, on_delete=models.SET_NULL, null=True, blank=True, related_name='plans')
    planned_departure_utc = models.DateTimeField(default=timezone.now)
    planned_arrival_utc = models.DateTimeField(default=timezone.now)
    estimated_cost_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('2400.00'))
    status = models.CharField(max_length=32, choices=PLAN_STATUSES, default='ACTIVE')
    approved_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'lms_plans'
        ordering = ['-created_at']


class LmsRouteOption(BaseModel):
    plan = models.ForeignKey(LmsPlan, on_delete=models.CASCADE, related_name='route_options')
    option_name = models.CharField(max_length=120)
    mode_chain = models.CharField(max_length=80, default='ROAD+OCEAN+ROAD')
    transit_hours = models.PositiveIntegerField(default=320)
    estimated_cost_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('2400.00'))
    estimated_co2e_kg = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('410.00'))
    is_selected = models.BooleanField(default=False)

    class Meta:
        db_table = 'lms_route_options'


class LmsTransportLeg(BaseModel):
    MODES = (('ROAD', 'Road Trucking'), ('OCEAN', 'Ocean Vessel'), ('AIR', 'Air Cargo'), ('RAIL', 'Intermodal Rail'), ('BARGE', 'Inland Barge'), ('COURIER', 'Courier'))
    LEG_STATUSES = (('PLANNED', 'Planned'), ('BOOKED', 'Carrier Booked'), ('IN_TRANSIT', 'In Transit'), ('COMPLETED', 'Handover Completed'), ('DELAYED', 'Delayed'))

    plan = models.ForeignKey(LmsPlan, on_delete=models.CASCADE, related_name='legs')
    sequence_number = models.PositiveIntegerField(default=1)
    mode = models.CharField(max_length=20, choices=MODES)
    origin_location = models.ForeignKey(LmsLocation, on_delete=models.PROTECT, related_name='leg_origins')
    destination_location = models.ForeignKey(LmsLocation, on_delete=models.PROTECT, related_name='leg_destinations')
    carrier = models.ForeignKey(LmsPartner, on_delete=models.SET_NULL, null=True, blank=True)
    carrier_ref = models.CharField(max_length=100, blank=True)
    distance_km = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('500.00'))
    planned_start_utc = models.DateTimeField(default=timezone.now)
    planned_end_utc = models.DateTimeField(default=timezone.now)
    actual_start_utc = models.DateTimeField(null=True, blank=True)
    actual_end_utc = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=LEG_STATUSES, default='PLANNED')

    class Meta:
        db_table = 'lms_transport_legs'
        ordering = ['sequence_number']


class LmsCapacityRequest(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_capacity_requests', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='capacity_requests')
    partner = models.ForeignKey(LmsPartner, on_delete=models.SET_NULL, null=True, blank=True)
    mode = models.CharField(max_length=24, default='OCEAN')
    requested_units = models.CharField(max_length=64, default='1 x 40HC')
    status = models.CharField(max_length=24, default='CONFIRMED')

    class Meta:
        db_table = 'lms_capacity_requests'


class LmsFreightJobRef(TenantAwareModel):
    """Links LMS Order to authoritative GlobSuite FMS / Freight record (no duplicate freight ledger)."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_freight_refs', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='freight_refs')
    fms_booking = models.ForeignKey('freight.FreightBooking', on_delete=models.SET_NULL, null=True, blank=True, related_name='lms_links')
    fms_master_job = models.ForeignKey('freight.FreightMasterJob', on_delete=models.SET_NULL, null=True, blank=True, related_name='lms_links')
    external_job_number = models.CharField(max_length=100, db_index=True)
    house_bill_no = models.CharField(max_length=100, blank=True)
    master_bill_no = models.CharField(max_length=100, blank=True)
    source_system = models.CharField(max_length=32, default='GLOBSUITE_FMS')
    sync_status = models.CharField(max_length=24, default='LINKED')

    class Meta:
        db_table = 'lms_freight_job_refs'


class LmsTmsTripRef(TenantAwareModel):
    """Links LMS Order to authoritative GlobSuite TMS shipment/trip/POD (no duplicate transport ledger)."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_tms_refs', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='tms_refs')
    tms_shipment = models.ForeignKey('tms.TmsShipment', on_delete=models.SET_NULL, null=True, blank=True, related_name='lms_links')
    tms_trip = models.ForeignKey('tms.TmsTrip', on_delete=models.SET_NULL, null=True, blank=True, related_name='lms_links')
    external_trip_ref = models.CharField(max_length=100, db_index=True)
    pod_verified = models.BooleanField(default=False)
    pod_override_reason = models.TextField(blank=True)
    pod_override_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    source_system = models.CharField(max_length=32, default='GLOBSUITE_TMS')
    sync_status = models.CharField(max_length=24, default='LINKED')

    class Meta:
        db_table = 'lms_tms_trip_refs'


class LmsWmsActivityRef(TenantAwareModel):
    """Links LMS Order to authoritative GlobSuite WMS ASN/Outbound Order (no duplicate inventory ledger)."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_wms_refs', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='wms_refs')
    wms_warehouse = models.ForeignKey('wms.WmsWarehouse', on_delete=models.SET_NULL, null=True, blank=True)
    wms_asn = models.ForeignKey('wms.WmsAsn', on_delete=models.SET_NULL, null=True, blank=True)
    wms_order = models.ForeignKey('wms.WmsOrder', on_delete=models.SET_NULL, null=True, blank=True)
    activity_ref = models.CharField(max_length=100, db_index=True)
    wms_stage = models.CharField(max_length=32, default='LINKED')
    source_system = models.CharField(max_length=32, default='GLOBSUITE_WMS')

    class Meta:
        db_table = 'lms_wms_activity_refs'


# ==========================================
# 5. CUSTOMS, TRACKING, MILESTONES, DOCS, EXCEPTIONS
# ==========================================
class LmsCustomsReference(TenantAwareModel):
    CLEARANCE_STATUSES = (('PENDING', 'Pending Filing'), ('FILED', 'Declaration Filed'), ('HOLD', 'Customs Compliance Hold'), ('CLEARED', 'Customs Released'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_customs_refs', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='customs_refs')
    declaration_number = models.CharField(max_length=64, unique=True, db_index=True)
    jurisdiction_country_iso = models.CharField(max_length=8, default='DE')
    hs_codes_summary = models.CharField(max_length=255, blank=True)
    permit_reference = models.CharField(max_length=120, blank=True)
    customs_value_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('50000.00'))
    status = models.CharField(max_length=24, choices=CLEARANCE_STATUSES, default='PENDING', db_index=True)
    hold_reason = models.TextField(blank=True)
    released_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    released_at_utc = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'lms_customs_references'


class LmsMilestone(BaseModel):
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='milestones')
    milestone_code = models.CharField(max_length=48)
    title = models.CharField(max_length=160)
    location_code = models.CharField(max_length=24, blank=True)
    sequence_order = models.PositiveIntegerField(default=1)
    planned_utc = models.DateTimeField(null=True, blank=True)
    estimated_utc = models.DateTimeField(null=True, blank=True)
    actual_utc = models.DateTimeField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)

    class Meta:
        db_table = 'lms_milestones'
        ordering = ['sequence_order']


class LmsTrackingEvent(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_tracking_events', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='tracking_events')
    idempotency_key = models.CharField(max_length=128, db_index=True)
    event_code = models.CharField(max_length=48)
    event_sequence = models.PositiveIntegerField(default=1)
    location_name = models.CharField(max_length=160)
    occurred_at_utc = models.DateTimeField(default=timezone.now, db_index=True)
    source_timezone = models.CharField(max_length=64, default='UTC')
    source_system = models.CharField(max_length=48, default='LMS_CONTROL_TOWER')
    is_out_of_order = models.BooleanField(default=False)
    is_simulated = models.BooleanField(default=False)
    payload = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'lms_tracking_events'
        unique_together = ('company', 'idempotency_key')
        ordering = ['-occurred_at_utc']


class LmsStatusHistory(BaseModel):
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='status_history')
    previous_status = models.CharField(max_length=32)
    new_status = models.CharField(max_length=32)
    actor = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    source_system = models.CharField(max_length=48, default='LMS_WORKFLOW')
    location = models.CharField(max_length=120, blank=True)
    reason = models.TextField(blank=True)
    evidence_ref = models.CharField(max_length=255, blank=True)
    changed_at_utc = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'lms_status_history'
        ordering = ['-changed_at_utc']


class LmsDocument(TenantAwareModel):
    DOC_TYPES = (
        ('COMMERCIAL_INVOICE', 'Commercial Invoice'),
        ('PACKING_LIST', 'Packing List'),
        ('BILL_OF_LADING', 'HBL / MBL Ocean Bill of Lading'),
        ('AIR_WAYBILL', 'HAWB / MAWB Air Waybill'),
        ('CMR_CONSIGNMENT', 'Road CMR Consignment Note'),
        ('RAIL_CONSIGNMENT', 'Rail Consignment Note'),
        ('CERTIFICATE_OF_ORIGIN', 'Certificate of Origin (COO)'),
        ('CUSTOMS_PERMIT', 'Customs & Regulatory Permit'),
        ('POD_EVIDENCE', 'Signed Proof of Delivery'),
        ('INSURANCE_CERT', 'Cargo Insurance Certificate'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_documents', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='documents')
    document_number = models.CharField(max_length=64, unique=True, db_index=True)
    document_type = models.CharField(max_length=32, choices=DOC_TYPES)
    version = models.PositiveIntegerField(default=1)
    is_approved = models.BooleanField(default=False)
    shared_with_customer = models.BooleanField(default=False)
    shared_with_partner = models.BooleanField(default=False)
    storage_uri = models.CharField(max_length=400, default='s3://globsuite-lms-docs/')

    class Meta:
        db_table = 'lms_documents'
        ordering = ['-created_at']


class LmsException(TenantAwareModel):
    SEVERITIES = (('LOW', 'Low'), ('MEDIUM', 'Medium'), ('HIGH', 'High'), ('CRITICAL', 'Critical Disruption'))
    STATUSES = (('OPEN', 'Open'), ('IN_PROGRESS', 'Action Assigned'), ('ESCALATED', 'Escalated'), ('RESOLVED', 'Resolved'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_exceptions', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='exceptions')
    exception_code = models.CharField(max_length=64, unique=True, db_index=True)
    category = models.CharField(max_length=64, default='CUSTOMS_HOLD')  # DELAY, ROLLOVER, PORT_CLOSURE, DAMAGE, TEMPERATURE
    severity = models.CharField(max_length=16, choices=SEVERITIES, default='HIGH')
    status = models.CharField(max_length=20, choices=STATUSES, default='OPEN')
    owner = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    due_at_utc = models.DateTimeField(null=True, blank=True)
    description = models.TextField()
    resolution_notes = models.TextField(blank=True)

    class Meta:
        db_table = 'lms_exceptions'
        ordering = ['-created_at']


# ==========================================
# 6. FINANCE VISIBILITY, CLAIMS, SUSTAINABILITY & OUTBOX
# ==========================================
class LmsCostAccrual(TenantAwareModel):
    TYPES = (('ESTIMATED_COST', 'Estimated Buy Cost'), ('ACTUAL_COST', 'Actual Vendor Cost'), ('REVENUE_ACCRUAL', 'Customer Sell Revenue'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_cost_accruals', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='cost_accruals')
    entry_type = models.CharField(max_length=24, choices=TYPES)
    charge_code = models.CharField(max_length=32, default='FREIGHT_BASE')
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    currency = models.CharField(max_length=8, default='EUR')
    fx_rate_snapshot = models.DecimalField(max_digits=14, decimal_places=6, default=Decimal('1.080000'))
    fx_source = models.CharField(max_length=64, default='ECB_REFERENCE_SIMULATED')
    fx_effective_date = models.DateField(default=timezone.now)
    usd_equivalent = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    version = models.PositiveIntegerField(default=1)
    is_adjustment_approved = models.BooleanField(default=True)
    source_module = models.CharField(max_length=32, default='GLOBSUITE_FMS')

    class Meta:
        db_table = 'lms_cost_accruals'

    def save(self, *args, **kwargs):
        self.usd_equivalent = (Decimal(str(self.amount)) * Decimal(str(self.fx_rate_snapshot))).quantize(Decimal('0.01'))
        super().save(*args, **kwargs)


class LmsInvoiceReference(TenantAwareModel):
    """Reference pointer to authoritative ERP AR/AP postings (ERP stays ledger of record)."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_invoice_refs', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='invoice_refs')
    invoice_number = models.CharField(max_length=64, unique=True, db_index=True)
    doc_direction = models.CharField(max_length=8, default='AR')  # AR Customer Invoice, AP Vendor Bill
    erp_system = models.CharField(max_length=48, default='SAP_ERP_SIMULATED')
    total_usd = models.DecimalField(max_digits=14, decimal_places=2)
    erp_sync_status = models.CharField(max_length=24, default='POSTED_TO_ERP')

    class Meta:
        db_table = 'lms_invoice_references'


class LmsClaim(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_claims', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='claims')
    claim_number = models.CharField(max_length=64, unique=True, db_index=True)
    claim_type = models.CharField(max_length=48, default='CARGO_DAMAGE')
    claimed_amount_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    reserve_amount_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    settled_amount_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    status = models.CharField(max_length=24, default='OPEN')
    evidence_summary = models.TextField(blank=True)

    class Meta:
        db_table = 'lms_claims'


class LmsSustainabilityRecord(TenantAwareModel):
    """Explicitly labeled emissions estimate; never misrepresented as primary metered verification."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_sustainability', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.CASCADE, related_name='sustainability_records')
    total_co2e_kg = models.DecimalField(max_digits=12, decimal_places=3, default=Decimal('0.000'))
    factor_source = models.CharField(max_length=120, default='GLEC Framework v3.0 / DEFRA 2025')
    factor_version = models.CharField(max_length=32, default='v3.0')
    methodology = models.CharField(max_length=120, default='WTW Distance-Weight Activity Estimate')
    assumptions = models.TextField(default='Default load factor 70%; modeled great-circle/lane distances; estimate only.')
    is_estimate = models.BooleanField(default=True)

    class Meta:
        db_table = 'lms_sustainability_records'


class LmsIntegrationEvent(TenantAwareModel):
    STATUSES = (('PENDING', 'Pending Outbox'), ('RETRYING', 'Retrying After Timeout'), ('DELIVERED', 'Delivered'), ('DEAD_LETTER', 'Dead-Letter Queue'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_integration_events', db_index=True)
    order = models.ForeignKey(LmsOrder, on_delete=models.SET_NULL, null=True, blank=True, related_name='integration_events')
    event_id = models.CharField(max_length=64, unique=True, db_index=True)
    target_system = models.CharField(max_length=48, default='ERP_ACCOUNTING')
    event_type = models.CharField(max_length=64)
    correlation_id = models.CharField(max_length=100, db_index=True)
    idempotency_key = models.CharField(max_length=128, db_index=True)
    payload = models.JSONField(default=dict)
    status = models.CharField(max_length=20, choices=STATUSES, default='DELIVERED')
    retry_count = models.PositiveIntegerField(default=0)
    max_retries = models.PositiveIntegerField(default=3)
    last_error = models.TextField(blank=True)
    is_simulated = models.BooleanField(default=True)

    class Meta:
        db_table = 'lms_integration_events'
        ordering = ['-created_at']


class LmsAuditLog(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='lms_audit_logs', db_index=True)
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
        db_table = 'lms_audit_logs'
        ordering = ['-created_at']

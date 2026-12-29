"""
GlobSuite Bill of Entry (BOE) Management System
Core Multi-Tenant Relational Data Models (all tables prefixed with boe_)
"""
import uuid
from decimal import Decimal
from django.db import models
from django.utils import timezone as dj_timezone
from common.models import BaseModel, TenantAwareModel


# ==============================================================================
# 1. JURISDICTION, MASTER & REFERENCE DATA (Effective-Dated, Source-Attributed)
# ==============================================================================

class BoeJurisdiction(BaseModel):
    """
    Configurable country/customs regime rules.
    BOE terminology, forms, fields, tax components and legal capabilities vary by country.
    """
    APPROVAL_STATUS_CHOICES = (
        ('DRAFT', 'Draft'),
        ('APPROVED', 'Approved'),
        ('ARCHIVED', 'Archived'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='boe_jurisdictions',
        help_text="Null indicates a baseline template; tenant records override per company.",
    )
    country_code = models.CharField(max_length=3, db_index=True)
    country_name = models.CharField(max_length=120)
    declaration_term = models.CharField(max_length=120, default='Bill of Entry')
    form_code = models.CharField(max_length=60, default='BOE-IMPORT')
    customs_authority_name = models.CharField(max_length=160, default='National Customs Authority')
    currency_code = models.CharField(max_length=3, default='USD')
    timezone = models.CharField(max_length=64, default='UTC')

    supports_partial_clearance = models.BooleanField(default=True)
    supports_refund_claims = models.BooleanField(default=True)
    supports_multi_shipment_boe = models.BooleanField(default=True)
    require_original_docs_before_closure = models.BooleanField(default=False)
    require_exam_evidence_to_close = models.BooleanField(default=True)
    require_query_evidence_to_close = models.BooleanField(default=True)

    mandatory_header_fields = models.JSONField(default=list, blank=True)
    mandatory_line_fields = models.JSONField(default=list, blank=True)
    tax_components_schema = models.JSONField(default=list, blank=True)
    procedures_schema = models.JSONField(default=list, blank=True)
    retention_years = models.PositiveIntegerField(default=7)

    effective_from = models.DateField(default=dj_timezone.localdate)
    effective_to = models.DateField(null=True, blank=True)
    source_reference = models.CharField(max_length=255, blank=True)
    approval_status = models.CharField(max_length=20, choices=APPROVAL_STATUS_CHOICES, default='APPROVED')
    approved_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_approved_jurisdictions'
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'boe_jurisdictions'
        ordering = ['country_code', 'form_code']
        indexes = [
            models.Index(fields=['company', 'country_code', 'is_active']),
        ]

    def __str__(self):
        return f"{self.country_code} - {self.declaration_term} ({self.form_code})"


class BoeParty(TenantAwareModel):
    """Importer, exporter, supplier, shipper, consignee, broker, carrier, warehouse, customs office."""
    PARTY_TYPE_CHOICES = (
        ('IMPORTER', 'Importer / IOR'),
        ('EXPORTER', 'Exporter'),
        ('SUPPLIER', 'Supplier / Vendor'),
        ('SHIPPER', 'Shipper'),
        ('CONSIGNEE', 'Consignee'),
        ('NOTIFY_PARTY', 'Notify Party'),
        ('DECLARANT', 'Declarant'),
        ('CUSTOMS_BROKER', 'Customs Broker / Licensed Agent'),
        ('CARRIER', 'Carrier / Shipping Line / Airline'),
        ('WAREHOUSE', 'Warehouse / Terminal / CFS'),
        ('CUSTOMS_OFFICE', 'Customs Office / Port Station'),
    )
    SCREENING_STATUS_CHOICES = (
        ('NOT_SCREENED', 'Not Screened'),
        ('CLEAR', 'Clear'),
        ('MATCH_REVIEW', 'Potential Match - Review Required'),
        ('BLOCKED', 'Blocked / Restricted Party'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_parties')
    party_type = models.CharField(max_length=30, choices=PARTY_TYPE_CHOICES, db_index=True)
    party_code = models.CharField(max_length=60, db_index=True)
    legal_name = models.CharField(max_length=255)
    tax_registration_no = models.CharField(max_length=100, blank=True)
    customs_registration_no = models.CharField(max_length=100, blank=True, help_text="IEC, EORI, IOR, etc.")
    broker_licence_no = models.CharField(max_length=100, blank=True)
    country_code = models.CharField(max_length=3, default='US', db_index=True)
    port_or_locode = models.CharField(max_length=20, blank=True)
    city = models.CharField(max_length=120, blank=True)
    address = models.TextField(blank=True)
    contact_name = models.CharField(max_length=150, blank=True)
    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=50, blank=True)

    screening_status = models.CharField(max_length=25, choices=SCREENING_STATUS_CHOICES, default='NOT_SCREENED')
    screening_source = models.CharField(max_length=120, blank=True)
    screened_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'boe_parties'
        unique_together = ('company', 'party_code')
        ordering = ['legal_name']

    def __str__(self):
        return f"{self.party_code} - {self.legal_name} ({self.party_type})"


class BoeTariffReference(BaseModel):
    """
    Effective-dated, source-attributed HS/Tariff reference per country.
    Never hard-code universal duty rates or legal rulings.
    """
    APPROVAL_STATUS_CHOICES = (
        ('DRAFT', 'Draft'),
        ('APPROVED', 'Approved'),
        ('SUPERSEDED', 'Superseded'),
    )

    company = models.ForeignKey(
        'companies.Company', on_delete=models.CASCADE, null=True, blank=True, related_name='boe_tariff_references'
    )
    jurisdiction = models.ForeignKey(
        BoeJurisdiction, on_delete=models.SET_NULL, null=True, blank=True, related_name='tariff_references'
    )
    country_code = models.CharField(max_length=3, db_index=True)
    nomenclature_version = models.CharField(max_length=40, default='HS 2022')
    hs_code = models.CharField(max_length=20, db_index=True)
    description = models.TextField()
    uom = models.CharField(max_length=20, default='PCS')
    supplementary_unit = models.CharField(max_length=20, blank=True)
    duty_components_rates = models.JSONField(
        default=list,
        help_text="List of {code, name, rate_pct, basis} approved for this jurisdiction & effective window"
    )
    concession_code = models.CharField(max_length=80, blank=True)
    is_restricted = models.BooleanField(default=False)
    permit_requirements = models.JSONField(default=list, blank=True)

    effective_from = models.DateField(default=dj_timezone.localdate)
    effective_to = models.DateField(null=True, blank=True)
    source_authority = models.CharField(max_length=200)
    source_url_or_ref = models.CharField(max_length=255, blank=True)
    approval_status = models.CharField(max_length=20, choices=APPROVAL_STATUS_CHOICES, default='DRAFT')
    approved_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_approved_tariffs'
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    rationale = models.TextField(blank=True)

    class Meta:
        db_table = 'boe_tariff_references'
        ordering = ['country_code', 'hs_code']
        indexes = [
            models.Index(fields=['country_code', 'hs_code', 'approval_status']),
        ]

    def __str__(self):
        return f"{self.country_code} {self.hs_code} ({self.nomenclature_version})"


class BoeExchangeRate(BaseModel):
    """Effective-dated customs/bank exchange rate with source attribution."""
    RATE_TYPE_CHOICES = (
        ('CUSTOMS_GAZETTE', 'Official Customs Gazette'),
        ('CENTRAL_BANK', 'Central Bank Reference'),
        ('COMMERCIAL', 'Commercial / Bank Rate'),
    )
    APPROVAL_STATUS_CHOICES = (
        ('DRAFT', 'Draft'),
        ('APPROVED', 'Approved'),
    )

    company = models.ForeignKey(
        'companies.Company', on_delete=models.CASCADE, null=True, blank=True, related_name='boe_exchange_rates'
    )
    country_code = models.CharField(max_length=3, db_index=True)
    from_currency = models.CharField(max_length=3, db_index=True)
    to_currency = models.CharField(max_length=3, db_index=True)
    rate = models.DecimalField(max_digits=16, decimal_places=6)
    rate_type = models.CharField(max_length=30, choices=RATE_TYPE_CHOICES, default='CUSTOMS_GAZETTE')
    source_name = models.CharField(max_length=160)
    effective_from = models.DateField(default=dj_timezone.localdate)
    effective_to = models.DateField(null=True, blank=True)
    approval_status = models.CharField(max_length=20, choices=APPROVAL_STATUS_CHOICES, default='APPROVED')

    class Meta:
        db_table = 'boe_exchange_rates'
        ordering = ['-effective_from', 'from_currency']

    def __str__(self):
        return f"{self.country_code}: {self.from_currency}/{self.to_currency}={self.rate}"


class BoeChecklistTemplate(BaseModel):
    """Conditional checklist rules by country, procedure, commodity, importer, mode and threshold."""
    company = models.ForeignKey(
        'companies.Company', on_delete=models.CASCADE, null=True, blank=True, related_name='boe_checklist_templates'
    )
    country_code = models.CharField(max_length=3, blank=True, db_index=True)
    procedure_code = models.CharField(max_length=50, blank=True, db_index=True)
    transport_mode = models.CharField(max_length=25, blank=True)
    hs_prefix = models.CharField(max_length=12, blank=True)
    importer_party = models.ForeignKey(
        BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='checklist_templates'
    )
    min_value_usd = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    regulatory_agency = models.CharField(max_length=100, blank=True)
    document_type = models.CharField(max_length=50)
    document_label = models.CharField(max_length=150)
    is_mandatory = models.BooleanField(default=True)
    requires_original = models.BooleanField(default=False)
    due_offset_days = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'boe_checklist_templates'
        ordering = ['country_code', 'document_type']


class BoeWorkflowDefinition(BaseModel):
    """Configurable workflow stage, transitions, SLA and maker-checker definition."""
    ENTITY_CHOICES = (
        ('IMPORT_FILE', 'Import File'),
        ('DECLARATION', 'Declaration / BOE'),
        ('CLEARANCE', 'Clearance & Release'),
        ('AMENDMENT', 'Amendment'),
        ('EXCEPTION', 'Exception / Query'),
    )

    company = models.ForeignKey(
        'companies.Company', on_delete=models.CASCADE, null=True, blank=True, related_name='boe_workflow_definitions'
    )
    entity_type = models.CharField(max_length=30, choices=ENTITY_CHOICES, db_index=True)
    country_code = models.CharField(max_length=3, blank=True, db_index=True)
    name = models.CharField(max_length=150)
    stages_config = models.JSONField(default=dict)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'boe_workflow_definitions'
        ordering = ['entity_type', 'country_code']


# ==============================================================================
# 2. SCOPED RBAC & AUDITED SUPPORT ELEVATION
# ==============================================================================

class BoeRoleScope(TenantAwareModel):
    """
    Scoped BOE role assignment by company, branch, customs office, and customer party.
    """
    BOE_ROLE_CHOICES = (
        ('PLATFORM_SUPER_ADMIN', 'Platform Super Admin'),
        ('TENANT_ADMIN', 'Tenant Admin'),
        ('IMPORT_OPS_MANAGER', 'Import Operations Manager'),
        ('IMPORT_DOC_EXEC', 'Import Documentation Executive'),
        ('CUSTOMS_BROKER', 'Customs Broker / Licensed Agent'),
        ('CUSTOMS_SUPERVISOR', 'Customs Supervisor'),
        ('COMPLIANCE_OFFICER', 'Compliance Officer'),
        ('FINANCE_USER', 'Finance User'),
        ('WAREHOUSE_USER', 'Warehouse / Terminal User'),
        ('IMPORTER_CUSTOMER', 'Importer / Customer'),
        ('AUDITOR_READONLY', 'Auditor / Read-only'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_role_scopes')
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.CASCADE, related_name='boe_role_scopes')
    boe_role_code = models.CharField(max_length=40, choices=BOE_ROLE_CHOICES, db_index=True)
    branch_code = models.CharField(max_length=40, blank=True, db_index=True)
    customs_office_code = models.CharField(max_length=40, blank=True, db_index=True)
    customer_party = models.ForeignKey(
        BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='customer_user_scopes'
    )
    permissions_override = models.JSONField(default=list, blank=True)
    valid_from = models.DateTimeField(default=dj_timezone.now)
    valid_until = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'boe_role_scopes'
        indexes = [
            models.Index(fields=['company', 'user', 'is_active']),
        ]


class BoeSupportElevation(BaseModel):
    """Time-limited, reason-coded, explicitly authorised support elevation."""
    support_user = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.CASCADE, related_name='boe_support_elevations'
    )
    target_company = models.ForeignKey(
        'companies.Company', on_delete=models.CASCADE, related_name='boe_support_elevations'
    )
    authorized_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_granted_elevations'
    )
    reason_code = models.CharField(max_length=60)
    justification = models.TextField()
    granted_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    revoked_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'boe_support_elevations'
        ordering = ['-granted_at']


# ==============================================================================
# 3. IMPORT FILE INTAKE, SHIPMENTS & CONTAINERS
# ==============================================================================

class BoeImportFile(TenantAwareModel):
    """Master import file linking intake source, parties, route, and declarations."""
    INTAKE_SOURCE_CHOICES = (
        ('MANUAL', 'Manual Entry'),
        ('CUSTOMER_PORTAL', 'Customer Portal'),
        ('ERP_API', 'ERP / Procurement API'),
        ('TMS_API', 'TMS / Freight API'),
        ('EDI', 'EDI Feed'),
        ('EMAIL', 'Email Intake'),
        ('PRE_ALERT', 'Pre-Alert'),
    )
    TRANSPORT_MODE_CHOICES = (
        ('FCL', 'Sea FCL'),
        ('LCL', 'Sea LCL'),
        ('AIR', 'Air Freight'),
        ('ROAD', 'Road Freight'),
        ('RAIL', 'Rail Freight'),
        ('COURIER', 'Express / Courier'),
        ('BREAKBULK', 'Breakbulk'),
        ('BULK', 'Bulk Cargo'),
        ('MULTIMODAL', 'Multimodal'),
    )
    WORKFLOW_STATUS_CHOICES = (
        ('DRAFT', 'Draft'),
        ('PRE_ALERT_RECEIVED', 'Pre-alert Received'),
        ('ARRIVAL_CONFIRMED', 'Arrival Confirmed'),
        ('DOCUMENTS_REQUESTED', 'Documents Requested'),
        ('DOCUMENTS_RECEIVED', 'Documents Received'),
        ('BOE_PREPARATION', 'BOE Preparation'),
        ('REVIEW', 'Review'),
        ('BROKER_ASSIGNED', 'Broker Assigned'),
        ('CLOSED', 'Closed'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_import_files')
    branch_code = models.CharField(max_length=40, default='HQ', db_index=True)
    import_ref = models.CharField(max_length=60, db_index=True)
    intake_source = models.CharField(max_length=30, choices=INTAKE_SOURCE_CHOICES, default='MANUAL')
    external_reference = models.CharField(max_length=100, blank=True)
    booking_ref = models.CharField(max_length=100, blank=True)
    purchase_order_ref = models.CharField(max_length=100, blank=True)
    supplier_invoice_ref = models.CharField(max_length=100, blank=True)

    jurisdiction = models.ForeignKey(
        BoeJurisdiction, on_delete=models.PROTECT, related_name='import_files'
    )
    importer = models.ForeignKey(BoeParty, on_delete=models.PROTECT, related_name='importer_files')
    buyer = models.ForeignKey(BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='buyer_files')
    supplier = models.ForeignKey(BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='supplier_files')
    shipper = models.ForeignKey(BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='shipper_files')
    consignee = models.ForeignKey(BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='consignee_files')
    notify_party = models.ForeignKey(BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='notify_files')
    broker = models.ForeignKey(BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='broker_files')

    country_of_export = models.CharField(max_length=3)
    country_of_origin = models.CharField(max_length=3)
    port_of_loading = models.CharField(max_length=40)
    port_of_discharge = models.CharField(max_length=40)
    customs_office_code = models.CharField(max_length=40, db_index=True)
    final_destination = models.CharField(max_length=120, blank=True)

    transport_mode = models.CharField(max_length=25, choices=TRANSPORT_MODE_CHOICES, default='FCL')
    incoterm = models.CharField(max_length=10, default='CIF')
    workflow_status = models.CharField(max_length=30, choices=WORKFLOW_STATUS_CHOICES, default='DRAFT', db_index=True)
    assigned_to = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_assigned_import_files'
    )

    pre_alert_received_at = models.DateTimeField(null=True, blank=True)
    arrival_confirmed_at = models.DateTimeField(null=True, blank=True)
    sla_due_at = models.DateTimeField(null=True, blank=True)
    is_split_shipment = models.BooleanField(default=False)
    allows_partial_clearance = models.BooleanField(default=False)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'boe_import_files'
        unique_together = ('company', 'import_ref')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.import_ref} ({self.workflow_status})"


class BoeShipment(TenantAwareModel):
    """Transport consignment linked to an import file; supports split and multimodal shipments."""
    CARGO_STATUS_CHOICES = (
        ('PRE_ALERT', 'Pre-Alert'),
        ('IN_TRANSIT', 'In Transit'),
        ('ARRIVAL_NOTICED', 'Arrival Notice Issued'),
        ('ARRIVED', 'Cargo Arrived'),
        ('AT_EXAM_YARD', 'At Examination Yard'),
        ('RELEASED', 'Released'),
        ('DELIVERED', 'Delivered'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_shipments')
    import_file = models.ForeignKey(BoeImportFile, on_delete=models.CASCADE, related_name='shipments')
    shipment_ref = models.CharField(max_length=60, db_index=True)
    transport_mode = models.CharField(max_length=25, default='FCL')
    master_doc_no = models.CharField(max_length=80, help_text="MBL / MAWB / CMR")
    house_doc_no = models.CharField(max_length=80, blank=True, help_text="HBL / HAWB")
    manifest_reference = models.CharField(max_length=80, blank=True)
    carrier_party = models.ForeignKey(
        BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='carrier_shipments'
    )
    vessel_or_flight = models.CharField(max_length=120, blank=True)
    voyage_or_flight_no = models.CharField(max_length=60, blank=True)
    etd = models.DateTimeField(null=True, blank=True)
    eta = models.DateTimeField(null=True, blank=True)
    ata = models.DateTimeField(null=True, blank=True)
    arrival_notice_no = models.CharField(max_length=80, blank=True)
    package_count = models.PositiveIntegerField(default=1)
    gross_weight_kg = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    net_weight_kg = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    volume_cbm = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    cargo_type = models.CharField(max_length=60, default='GENERAL')
    examination_location = models.CharField(max_length=160, blank=True)
    delivery_order_no = models.CharField(max_length=80, blank=True)
    warehouse_terminal_ref = models.CharField(max_length=120, blank=True)
    cargo_status = models.CharField(max_length=30, choices=CARGO_STATUS_CHOICES, default='PRE_ALERT')

    class Meta:
        db_table = 'boe_shipments'
        unique_together = ('company', 'shipment_ref')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.shipment_ref} ({self.master_doc_no})"


class BoeContainer(TenantAwareModel):
    """ISO container or ULD equipment linked to a shipment."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_containers')
    shipment = models.ForeignKey(BoeShipment, on_delete=models.CASCADE, related_name='containers')
    container_number = models.CharField(max_length=30, db_index=True)
    container_size_type = models.CharField(max_length=20, default='40HC')
    seal_number = models.CharField(max_length=40, blank=True)
    packages = models.PositiveIntegerField(default=0)
    gross_weight_kg = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    net_weight_kg = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    volume_cbm = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    empty_return_due_date = models.DateField(null=True, blank=True)
    empty_returned_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'boe_containers'
        ordering = ['container_number']


# ==============================================================================
# 4. BOE / IMPORT DECLARATION HEADER, ITEM LINES & IMMUTABLE VERSIONS
# ==============================================================================

class BoeDeclaration(TenantAwareModel):
    """
    Import declaration header (BOE / SAD / Entry Summary depending on jurisdiction).
    Internal workflow status is strictly separated from official customs status.
    """
    DECLARATION_TYPE_CHOICES = (
        ('HOME_CONSUMPTION', 'Home Consumption'),
        ('WAREHOUSE_BOND', 'Into-Bond / Warehouse'),
        ('EX_BOND', 'Ex-Bond Clearance'),
        ('TEMPORARY_IMPORT', 'Temporary Import'),
        ('RE_IMPORT', 'Re-Import'),
        ('TRANSIT', 'Customs Transit'),
    )
    INTERNAL_STATUS_CHOICES = (
        ('DRAFT', 'Draft'),
        ('VALIDATION', 'Validation'),
        ('INTERNAL_APPROVAL', 'Internal Approval'),
        ('BROKER_REVIEW', 'Broker Review'),
        ('READY_TO_SUBMIT', 'Ready to Submit'),
        ('SUBMITTED', 'Submitted'),
        ('ACCEPTED', 'Accepted'),
        ('REJECTED', 'Rejected'),
        ('QUERY_RAISED', 'Query Raised'),
        ('ASSESSED', 'Assessed'),
        ('PAYMENT_PENDING', 'Payment Pending'),
        ('PAYMENT_VERIFIED', 'Payment Verified'),
        ('EXAMINATION', 'Examination'),
        ('CUSTOMS_RELEASED', 'Customs Released'),
        ('CARRIER_RELEASED', 'Carrier / Terminal Released'),
        ('DELIVERED', 'Delivered'),
        ('CLOSED', 'Closed'),
        ('WITHDRAWN', 'Withdrawn'),
        ('ARCHIVED', 'Archived'),
    )
    OFFICIAL_STATUS_CHOICES = (
        ('NOT_SUBMITTED', 'Not Submitted'),
        ('TRANSMITTED', 'Transmitted to Authorised Channel'),
        ('ACKNOWLEDGED', 'Officially Acknowledged'),
        ('QUERY_RAISED', 'Customs Query Raised'),
        ('UNDER_EXAMINATION', 'Under Customs Examination'),
        ('ASSESSED_PROVISIONAL', 'Provisional Official Assessment'),
        ('ASSESSED_FINAL', 'Final Official Assessment'),
        ('PAYMENT_CONFIRMED', 'Official Payment Confirmed'),
        ('PARTIALLY_RELEASED', 'Partially Released'),
        ('RELEASED', 'Customs Release / Out of Charge'),
        ('REJECTED', 'Officially Rejected'),
        ('WITHDRAWN', 'Withdrawn'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_declarations')
    branch_code = models.CharField(max_length=40, default='HQ', db_index=True)
    import_file = models.ForeignKey(BoeImportFile, on_delete=models.CASCADE, related_name='declarations')
    jurisdiction = models.ForeignKey(BoeJurisdiction, on_delete=models.PROTECT, related_name='declarations')

    internal_boe_number = models.CharField(max_length=60, db_index=True)
    official_boe_number = models.CharField(max_length=80, blank=True, db_index=True)
    declaration_name = models.CharField(max_length=120, default='Bill of Entry')
    declaration_type = models.CharField(max_length=30, choices=DECLARATION_TYPE_CHOICES, default='HOME_CONSUMPTION')
    customs_procedure_code = models.CharField(max_length=40, default='4000')
    import_regime = models.CharField(max_length=60, default='STANDARD_IMPORT')
    customs_office_code = models.CharField(max_length=40, db_index=True)
    port_code = models.CharField(max_length=40)
    filing_date = models.DateField(null=True, blank=True)

    declarant_party = models.ForeignKey(BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='declarant_boes')
    broker_party = models.ForeignKey(BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='broker_boes')
    importer_party = models.ForeignKey(BoeParty, on_delete=models.PROTECT, related_name='importer_boes')
    consignee_party = models.ForeignKey(BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='consignee_boes')
    supplier_party = models.ForeignKey(BoeParty, on_delete=models.SET_NULL, null=True, blank=True, related_name='supplier_boes')

    country_of_export = models.CharField(max_length=3)
    country_of_origin = models.CharField(max_length=3)
    destination_country = models.CharField(max_length=3)

    bl_awb_number = models.CharField(max_length=80, blank=True)
    manifest_reference = models.CharField(max_length=80, blank=True)
    vessel_flight = models.CharField(max_length=120, blank=True)
    voyage_no = models.CharField(max_length=60, blank=True)
    arrival_date = models.DateField(null=True, blank=True)
    warehouse_code = models.CharField(max_length=60, blank=True)
    cargo_location = models.CharField(max_length=160, blank=True)

    invoice_number = models.CharField(max_length=80, blank=True)
    invoice_date = models.DateField(null=True, blank=True)
    invoice_currency = models.CharField(max_length=3, default='USD')
    invoice_amount = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal('0.00'))
    freight_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    insurance_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    other_additions = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    other_deductions = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    valuation_reference = models.CharField(max_length=120, blank=True)

    incoterm = models.CharField(max_length=10, default='CIF')
    payment_terms = models.CharField(max_length=60, blank=True)
    exchange_rate_value = models.DecimalField(max_digits=16, decimal_places=6, default=Decimal('1.000000'))
    exchange_rate_source = models.CharField(max_length=160, blank=True)
    exchange_rate_date = models.DateField(null=True, blank=True)

    transport_mode = models.CharField(max_length=25, default='FCL')
    total_packages = models.PositiveIntegerField(default=0)
    gross_weight_kg = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    net_weight_kg = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    total_quantity = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))

    internal_status = models.CharField(max_length=30, choices=INTERNAL_STATUS_CHOICES, default='DRAFT', db_index=True)
    official_customs_status = models.CharField(max_length=30, choices=OFFICIAL_STATUS_CHOICES, default='NOT_SUBMITTED', db_index=True)
    current_version_no = models.PositiveIntegerField(default=1)

    prepared_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_prepared_declarations'
    )
    reviewed_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_reviewed_declarations'
    )
    approved_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_approved_declarations'
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    closed_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_closed_declarations'
    )
    closed_at = models.DateTimeField(null=True, blank=True)
    retention_until_date = models.DateField(null=True, blank=True)

    validation_summary = models.JSONField(default=dict, blank=True)
    last_validated_at = models.DateTimeField(null=True, blank=True)
    shipments = models.ManyToManyField(
        BoeShipment, through='BoeDeclarationShipment', related_name='declarations', blank=True
    )

    class Meta:
        db_table = 'boe_declarations'
        unique_together = ('company', 'internal_boe_number')
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['company', 'internal_status']),
            models.Index(fields=['company', 'official_customs_status']),
            models.Index(fields=['company', 'customs_office_code']),
        ]

    def __str__(self):
        return f"{self.internal_boe_number} ({self.internal_status} / {self.official_customs_status})"


class BoeDeclarationShipment(TenantAwareModel):
    """Many-to-many linkage supporting multiple declarations per shipment and multiple shipments per declaration."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_declaration_shipments')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='shipment_links')
    shipment = models.ForeignKey(BoeShipment, on_delete=models.CASCADE, related_name='declaration_links')
    allocated_packages = models.PositiveIntegerField(default=0)
    allocated_gross_weight_kg = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))

    class Meta:
        db_table = 'boe_declaration_shipments'
        unique_together = ('declaration', 'shipment')


class BoeDeclarationVersion(TenantAwareModel):
    """Immutable snapshot of declaration header and item lines on filing, acceptance, or amendment."""
    SNAPSHOT_REASON_CHOICES = (
        ('SUBMISSION', 'Authorised Submission'),
        ('RESUBMISSION', 'Resubmission'),
        ('AUTHORITY_ACCEPTANCE', 'Authority Acceptance'),
        ('AMENDMENT_APPROVED', 'Amendment Approved'),
        ('MANUAL_SNAPSHOT', 'Manual Snapshot'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_declaration_versions')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='versions')
    version_number = models.PositiveIntegerField()
    snapshot_reason = models.CharField(max_length=30, choices=SNAPSHOT_REASON_CHOICES, default='SUBMISSION')
    header_snapshot = models.JSONField(default=dict)
    lines_snapshot = models.JSONField(default=list)
    created_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_created_versions'
    )
    is_locked = models.BooleanField(default=True)

    class Meta:
        db_table = 'boe_declaration_versions'
        unique_together = ('declaration', 'version_number')
        ordering = ['-version_number']


class BoeItemLine(TenantAwareModel):
    """Individual cargo tariff line on a BOE declaration with valuation, origin and compliance review."""
    VALUATION_METHOD_CHOICES = (
        ('METHOD_1_TRANSACTION', 'Method 1 - Transaction Value'),
        ('METHOD_2_IDENTICAL', 'Method 2 - Identical Goods'),
        ('METHOD_3_SIMILAR', 'Method 3 - Similar Goods'),
        ('METHOD_4_DEDUCTIVE', 'Method 4 - Deductive Value'),
        ('METHOD_5_COMPUTED', 'Method 5 - Computed Value'),
        ('METHOD_6_FALLBACK', 'Method 6 - Fallback Method'),
    )
    REVIEW_STATUS_CHOICES = (
        ('PENDING_REVIEW', 'Pending Qualified Review'),
        ('APPROVED', 'Approved'),
        ('CHANGES_REQUESTED', 'Changes Requested'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_item_lines')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='item_lines')
    line_number = models.PositiveIntegerField()
    commercial_description = models.TextField()
    product_code = models.CharField(max_length=80, blank=True)

    hs_code = models.CharField(max_length=20, db_index=True)
    tariff_reference = models.ForeignKey(
        BoeTariffReference, on_delete=models.SET_NULL, null=True, blank=True, related_name='item_lines'
    )
    classification_source = models.CharField(max_length=30, default='MANUAL')
    is_ai_suggested = models.BooleanField(default=False)
    classification_review_status = models.CharField(max_length=25, choices=REVIEW_STATUS_CHOICES, default='PENDING_REVIEW')
    classification_rationale = models.TextField(blank=True)
    classification_reviewed_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_classified_lines'
    )
    classification_reviewed_at = models.DateTimeField(null=True, blank=True)

    country_of_origin = models.CharField(max_length=3)
    preferential_origin_claim = models.CharField(max_length=80, blank=True)
    certificate_of_origin_ref = models.CharField(max_length=80, blank=True)
    origin_review_status = models.CharField(max_length=25, default='PENDING_REVIEW')

    quantity = models.DecimalField(max_digits=14, decimal_places=3)
    uom = models.CharField(max_length=20, default='PCS')
    supplementary_quantity = models.DecimalField(max_digits=14, decimal_places=3, null=True, blank=True)
    supplementary_uom = models.CharField(max_length=20, blank=True)
    package_count = models.PositiveIntegerField(default=1)
    gross_weight_kg = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))
    net_weight_kg = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))

    item_invoice_value = models.DecimalField(max_digits=16, decimal_places=2)
    customs_procedure_code = models.CharField(max_length=40, default='4000')
    valuation_method = models.CharField(max_length=30, choices=VALUATION_METHOD_CHOICES, default='METHOD_1_TRANSACTION')
    freight_allocated = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    insurance_allocated = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    assists_royalties_adjustments = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    declared_customs_value = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal('0.00'))
    estimated_customs_value = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal('0.00'))
    official_customs_value = models.DecimalField(max_digits=16, decimal_places=2, null=True, blank=True)
    valuation_review_status = models.CharField(max_length=25, choices=REVIEW_STATUS_CHOICES, default='PENDING_REVIEW')
    valuation_reviewed_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_valued_lines'
    )

    applicable_tax_scheme = models.JSONField(default=list, blank=True)
    exemption_concession_ref = models.CharField(max_length=100, blank=True)
    licence_permit_ref = models.CharField(max_length=100, blank=True)
    regulatory_agency_data = models.JSONField(default=dict, blank=True)
    validation_result = models.JSONField(default=dict, blank=True)
    risk_flags = models.JSONField(default=list, blank=True)
    released_quantity = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('0.000'))

    class Meta:
        db_table = 'boe_item_lines'
        unique_together = ('declaration', 'line_number')
        ordering = ['line_number']

    def __str__(self):
        return f"{self.declaration.internal_boe_number} L{self.line_number}: {self.hs_code}"


# ==============================================================================
# 5. DOCUMENTS, VERSIONS, OCR & CONDITIONAL CHECKLISTS
# ==============================================================================

class BoeDocument(TenantAwareModel):
    """Customs & shipment supporting document metadata (binaries kept outside MySQL)."""
    DOC_TYPE_CHOICES = (
        ('COMMERCIAL_INVOICE', 'Commercial Invoice'),
        ('PACKING_LIST', 'Packing List'),
        ('PURCHASE_ORDER', 'Purchase Order'),
        ('BILL_OF_LADING', 'Bill of Lading'),
        ('SEA_WAYBILL', 'Sea Waybill'),
        ('AIR_WAYBILL', 'Air Waybill'),
        ('ROAD_CONSIGNMENT_NOTE', 'Road Consignment Note (CMR)'),
        ('CERTIFICATE_OF_ORIGIN', 'Certificate of Origin'),
        ('INSURANCE_CERTIFICATE', 'Insurance Certificate'),
        ('FREIGHT_INVOICE', 'Freight Invoice'),
        ('ARRIVAL_NOTICE', 'Arrival Notice'),
        ('MANIFEST', 'Manifest'),
        ('IMPORT_LICENCE', 'Import Licence'),
        ('PRODUCT_REGISTRATION', 'Product Registration'),
        ('INSPECTION_CERTIFICATE', 'Inspection Certificate'),
        ('HEALTH_PHYTOSANITARY_CERT', 'Health / Phytosanitary Certificate'),
        ('CONFORMITY_CERTIFICATE', 'Conformity Certificate'),
        ('EXEMPTION_RELIEF_APPROVAL', 'Exemption / Relief Approval'),
        ('VALUATION_EVIDENCE', 'Valuation Evidence'),
        ('PAYMENT_PROOF', 'Duty / Payment Proof'),
        ('AUTHORITY_CORRESPONDENCE', 'Authority Correspondence'),
        ('OTHER', 'Other Supporting Document'),
    )
    STATUS_CHOICES = (
        ('REQUESTED', 'Requested'),
        ('PENDING_UPLOAD', 'Pending Upload'),
        ('UPLOADED', 'Uploaded'),
        ('OCR_PROCESSING', 'OCR Processing'),
        ('VALIDATION_REQUIRED', 'Validation Required'),
        ('UNDER_REVIEW', 'Under Review'),
        ('CHANGES_REQUESTED', 'Changes Requested'),
        ('APPROVED', 'Approved'),
        ('SUBMITTED', 'Submitted'),
        ('ACCEPTED', 'Accepted'),
        ('REJECTED', 'Rejected'),
        ('EXPIRED', 'Expired'),
        ('SUPERSEDED', 'Superseded'),
        ('ARCHIVED', 'Archived'),
    )
    ORIGINAL_STATUS_CHOICES = (
        ('NOT_REQUIRED', 'Not Required'),
        ('PENDING_PHYSICAL', 'Pending Physical Original'),
        ('RECEIVED_AT_OFFICE', 'Original Received at Office'),
        ('VERIFIED_ORIGINAL', 'Original / Certified Copy Verified'),
        ('SUBMITTED_TO_CUSTOMS', 'Original Submitted to Customs'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_documents')
    import_file = models.ForeignKey(BoeImportFile, on_delete=models.CASCADE, null=True, blank=True, related_name='documents')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, null=True, blank=True, related_name='documents')
    item_line = models.ForeignKey(BoeItemLine, on_delete=models.SET_NULL, null=True, blank=True, related_name='documents')

    document_type = models.CharField(max_length=40, choices=DOC_TYPE_CHOICES, db_index=True)
    document_number = models.CharField(max_length=100, blank=True)
    title = models.CharField(max_length=255)
    issue_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    issuer_name = models.CharField(max_length=180, blank=True)
    issuer_country = models.CharField(max_length=3, blank=True)
    language_code = models.CharField(max_length=10, default='en')
    source_channel = models.CharField(max_length=40, default='UPLOAD')

    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='REQUESTED', db_index=True)
    original_required = models.BooleanField(default=False)
    original_status = models.CharField(max_length=30, choices=ORIGINAL_STATUS_CHOICES, default='NOT_REQUIRED')
    current_version_no = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'boe_documents'
        ordering = ['-created_at']


class BoeDocumentVersion(TenantAwareModel):
    """Immutable uploaded file version with private object storage key, SHA-256 hash and separate OCR data."""
    MALWARE_SCAN_CHOICES = (
        ('PENDING', 'Pending Scan'),
        ('CLEAN', 'Clean'),
        ('INFECTED', 'Infected - Quarantined'),
        ('FAILED', 'Scan Failed'),
    )
    OCR_STATUS_CHOICES = (
        ('NOT_REQUESTED', 'Not Requested'),
        ('QUEUED', 'Queued'),
        ('COMPLETED', 'Completed - Review Required'),
        ('VERIFIED', 'Human Verified'),
        ('FAILED', 'Failed'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_document_versions')
    document = models.ForeignKey(BoeDocument, on_delete=models.CASCADE, related_name='versions')
    version_number = models.PositiveIntegerField()
    original_filename = models.CharField(max_length=255)
    mime_type = models.CharField(max_length=120, default='application/pdf')
    file_size_bytes = models.BigIntegerField(default=0)
    storage_object_key = models.CharField(max_length=500)
    file_hash_sha256 = models.CharField(max_length=64, db_index=True)
    is_duplicate_hash = models.BooleanField(default=False)

    malware_scan_status = models.CharField(max_length=20, choices=MALWARE_SCAN_CHOICES, default='CLEAN')
    malware_scanned_at = models.DateTimeField(null=True, blank=True)

    ocr_status = models.CharField(max_length=20, choices=OCR_STATUS_CHOICES, default='NOT_REQUESTED')
    ocr_extracted_data = models.JSONField(
        default=dict,
        blank=True,
        help_text="Extracted fields stored separately from source file with confidence and source references"
    )
    ocr_confidence_avg = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    ocr_crosscheck_warnings = models.JSONField(default=list, blank=True)
    ocr_verified_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_verified_ocr_versions'
    )
    ocr_verified_at = models.DateTimeField(null=True, blank=True)

    uploaded_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_uploaded_doc_versions'
    )
    is_immutable = models.BooleanField(default=True)

    class Meta:
        db_table = 'boe_document_versions'
        unique_together = ('document', 'version_number')
        ordering = ['-version_number']


class BoeChecklistItem(TenantAwareModel):
    """Evaluated checklist requirement attached to a specific BOE declaration."""
    COMPLETION_CHOICES = (
        ('PENDING', 'Pending'),
        ('UPLOADED', 'Uploaded'),
        ('APPROVED', 'Approved'),
        ('WAIVED', 'Waived'),
        ('EXPIRED', 'Expired'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_checklist_items')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='checklist_items')
    template = models.ForeignKey(
        BoeChecklistTemplate, on_delete=models.SET_NULL, null=True, blank=True, related_name='checklist_instances'
    )
    document_type = models.CharField(max_length=40)
    document_label = models.CharField(max_length=150)
    is_mandatory = models.BooleanField(default=True)
    requires_original = models.BooleanField(default=False)
    due_date = models.DateField(null=True, blank=True)
    linked_document = models.ForeignKey(
        BoeDocument, on_delete=models.SET_NULL, null=True, blank=True, related_name='checklist_links'
    )
    completion_status = models.CharField(max_length=20, choices=COMPLETION_CHOICES, default='PENDING')
    waiver_reason = models.TextField(blank=True)
    verified_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_verified_checklists'
    )
    verified_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'boe_checklist_items'
        ordering = ['-is_mandatory', 'document_type']


# ==============================================================================
# 6. BROKER WORKSPACE, AUTHORISED FILING & QUERIES / EXAMINATIONS
# ==============================================================================

class BoeBrokerAssignment(TenantAwareModel):
    """Allocation of declaration to a licensed customs broker / agent."""
    STATUS_CHOICES = (
        ('ASSIGNED', 'Assigned'),
        ('ACCEPTED_BY_BROKER', 'Accepted by Broker'),
        ('CHANGES_REQUESTED', 'Changes Requested'),
        ('READY_TO_SUBMIT', 'Ready to Submit'),
        ('COMPLETED', 'Completed'),
        ('REASSIGNED', 'Reassigned'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_broker_assignments')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='broker_assignments')
    broker_party = models.ForeignKey(BoeParty, on_delete=models.PROTECT, related_name='assignments')
    assigned_user = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_broker_tasks'
    )
    country_code = models.CharField(max_length=3)
    customs_office_code = models.CharField(max_length=40)
    service_agreement_ref = models.CharField(max_length=100, blank=True)
    due_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=25, choices=STATUS_CHOICES, default='ASSIGNED')
    instructions = models.TextField(blank=True)
    assigned_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_assigned_brokers'
    )

    class Meta:
        db_table = 'boe_broker_assignments'
        ordering = ['-created_at']


class BoeFilingEvent(TenantAwareModel):
    """
    Idempotent customs gateway / authorised broker filing & response tracking.
    Preserves raw gateway responses and message correlation IDs.
    """
    CHANNEL_CHOICES = (
        ('CUSTOMS_GATEWAY', 'Authorised Customs Gateway'),
        ('BROKER_API', 'Authorised Broker Platform API'),
        ('EDI_EDIFACT', 'Customs EDI / EDIFACT'),
        ('PORTAL_RECEIPT', 'Official Portal Filing Receipt'),
    )
    EVENT_TYPE_CHOICES = (
        ('SUBMIT', 'Initial Submission'),
        ('RESUBMIT', 'Resubmission'),
        ('WITHDRAW', 'Withdrawal Request'),
        ('ACKNOWLEDGE', 'Official Acknowledgement'),
        ('REJECT', 'Official Rejection'),
        ('STATUS_SYNC', 'Status Reconciliation'),
    )
    STATUS_CHOICES = (
        ('QUEUED', 'Queued'),
        ('SENT', 'Sent to Authorised Channel'),
        ('ACKNOWLEDGED', 'Acknowledged'),
        ('ACCEPTED', 'Accepted'),
        ('REJECTED', 'Rejected'),
        ('FAILED_RETRY', 'Failed - Retry Scheduled'),
        ('DEAD_LETTER', 'Dead Letter - Manual Intervention'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_filing_events')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='filing_events')
    declaration_version = models.ForeignKey(
        BoeDeclarationVersion, on_delete=models.SET_NULL, null=True, blank=True, related_name='filing_events'
    )
    broker_assignment = models.ForeignKey(
        BoeBrokerAssignment, on_delete=models.SET_NULL, null=True, blank=True, related_name='filing_events'
    )
    idempotency_key = models.CharField(max_length=120, db_index=True)
    correlation_id = models.CharField(max_length=100, db_index=True)
    submission_channel = models.CharField(max_length=30, choices=CHANNEL_CHOICES, default='CUSTOMS_GATEWAY')
    gateway_provider = models.CharField(max_length=100)
    message_id = models.CharField(max_length=120, blank=True, db_index=True)
    official_declaration_ref = models.CharField(max_length=100, blank=True, db_index=True)
    event_type = models.CharField(max_length=25, choices=EVENT_TYPE_CHOICES, default='SUBMIT')
    status = models.CharField(max_length=25, choices=STATUS_CHOICES, default='QUEUED', db_index=True)
    attempt_count = models.PositiveIntegerField(default=1)
    submitted_at = models.DateTimeField(null=True, blank=True)
    acknowledged_at = models.DateTimeField(null=True, blank=True)
    request_payload_ref = models.JSONField(default=dict, blank=True)
    raw_response_payload = models.JSONField(default=dict, blank=True)
    error_message = models.TextField(blank=True)
    initiated_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_filing_events'
    )

    class Meta:
        db_table = 'boe_filing_events'
        unique_together = ('company', 'idempotency_key')
        ordering = ['-created_at']


class BoeCustomsQuery(TenantAwareModel):
    """Official customs query, deadline tracking, response approval, and closure evidence."""
    STATUS_CHOICES = (
        ('OPEN', 'Open'),
        ('IN_REVIEW', 'Internal Review'),
        ('RESPONSE_DRAFTED', 'Response Drafted'),
        ('APPROVED', 'Response Approved'),
        ('SUBMITTED', 'Submitted to Authority'),
        ('FURTHER_QUERY', 'Further Query Raised'),
        ('CLOSED', 'Closed'),
        ('OVERDUE', 'Overdue'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_customs_queries')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='customs_queries')
    query_number = models.CharField(max_length=80, db_index=True)
    authority_name = models.CharField(max_length=160)
    query_date = models.DateTimeField(default=dj_timezone.now)
    response_deadline = models.DateTimeField()
    issue_category = models.CharField(max_length=80, default='VALUATION_CLASSIFICATION')
    affected_line_numbers = models.JSONField(default=list, blank=True)
    query_text = models.TextField()
    requested_evidence = models.JSONField(default=list, blank=True)
    assigned_owner = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_owned_queries'
    )

    draft_response = models.TextField(blank=True)
    approved_response = models.TextField(blank=True)
    response_prepared_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_drafted_queries'
    )
    approved_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_approved_queries'
    )
    submitted_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=25, choices=STATUS_CHOICES, default='OPEN', db_index=True)
    closure_outcome = models.TextField(blank=True)
    closure_evidence_doc = models.ForeignKey(
        BoeDocument, on_delete=models.SET_NULL, null=True, blank=True, related_name='query_closures'
    )
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'boe_customs_queries'
        unique_together = ('company', 'query_number')
        ordering = ['response_deadline']


class BoeExamination(TenantAwareModel):
    """Customs examination, scanning, laboratory testing, findings and holds."""
    EXAM_TYPE_CHOICES = (
        ('PHYSICAL_INSPECTION', 'Physical Inspection'),
        ('SCANNING_XRAY', 'Non-Intrusive X-Ray / Scanner'),
        ('LAB_TEST', 'Laboratory Sampling & Test'),
        ('VALUATION_REVIEW', 'Valuation Review'),
        ('CLASSIFICATION_REVIEW', 'Classification Review'),
        ('DOCUMENT_CHECK', 'Document Verification Check'),
        ('OTHER', 'Other Control'),
    )
    STATUS_CHOICES = (
        ('ORDERED', 'Ordered'),
        ('SCHEDULED', 'Scheduled'),
        ('IN_PROGRESS', 'In Progress'),
        ('HOLD_PLACED', 'Hold Placed'),
        ('COMPLETED', 'Completed'),
        ('CLOSED', 'Closed'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_examinations')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='examinations')
    examination_order_no = models.CharField(max_length=80, db_index=True)
    examination_type = models.CharField(max_length=30, choices=EXAM_TYPE_CHOICES, default='PHYSICAL_INSPECTION')
    location = models.CharField(max_length=160)
    scheduled_at = models.DateTimeField(null=True, blank=True)
    inspector_authority = models.CharField(max_length=160, blank=True)
    attendee_name = models.CharField(max_length=150, blank=True)

    findings = models.TextField(blank=True)
    discrepancy_found = models.BooleanField(default=False)
    discrepancy_details = models.TextField(blank=True)
    samples_taken = models.BooleanField(default=False)
    photo_document_ids = models.JSONField(default=list, blank=True)
    report_document = models.ForeignKey(
        BoeDocument, on_delete=models.SET_NULL, null=True, blank=True, related_name='examination_reports'
    )

    hold_active = models.BooleanField(default=False)
    hold_reason = models.TextField(blank=True)
    release_conditions = models.TextField(blank=True)
    status = models.CharField(max_length=25, choices=STATUS_CHOICES, default='ORDERED', db_index=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'boe_examinations'
        unique_together = ('company', 'examination_order_no')
        ordering = ['-created_at']


# ==============================================================================
# 7. ASSESSMENT, DUTY COMPONENTS & PAYMENT RECONCILIATION
# ==============================================================================

class BoeAssessment(TenantAwareModel):
    """
    Visibly separates internal/broker estimates from provisional/final official customs assessments.
    """
    ASSESSMENT_KIND_CHOICES = (
        ('ESTIMATE_INTERNAL', 'Internal Estimate (Non-Official)'),
        ('ESTIMATE_BROKER', 'Broker Estimate (Non-Official)'),
        ('PROVISIONAL_OFFICIAL', 'Official Provisional Assessment'),
        ('FINAL_OFFICIAL', 'Official Final Assessment'),
    )
    STATUS_CHOICES = (
        ('DRAFT', 'Draft'),
        ('VERIFIED', 'Verified'),
        ('SUPERSEDED', 'Superseded'),
        ('FINAL', 'Final'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_assessments')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='assessments')
    assessment_kind = models.CharField(max_length=30, choices=ASSESSMENT_KIND_CHOICES, db_index=True)
    assessment_reference = models.CharField(max_length=100, blank=True)
    authority_timestamp = models.DateTimeField(null=True, blank=True)
    currency_code = models.CharField(max_length=3, default='USD')
    assessed_customs_value = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal('0.00'))
    total_duty_tax_amount = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal('0.00'))
    payment_due_date = models.DateField(null=True, blank=True)
    calculation_assumptions = models.JSONField(default=dict, blank=True)
    is_official = models.BooleanField(default=False, db_index=True)

    recorded_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_recorded_assessments'
    )
    verified_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_verified_assessments'
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DRAFT')

    class Meta:
        db_table = 'boe_assessments'
        ordering = ['-created_at']


class BoeDutyComponent(TenantAwareModel):
    """Jurisdiction-configured duty/tax/levy component line mapped to assessment and optional BOE item line."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_duty_components')
    assessment = models.ForeignKey(BoeAssessment, on_delete=models.CASCADE, related_name='components')
    item_line = models.ForeignKey(BoeItemLine, on_delete=models.SET_NULL, null=True, blank=True, related_name='duty_components')
    component_code = models.CharField(max_length=40)
    component_name = models.CharField(max_length=120)
    taxable_base = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal('0.00'))
    rate_applied = models.DecimalField(max_digits=8, decimal_places=4, default=Decimal('0.0000'))
    rate_source = models.CharField(max_length=200, blank=True)
    amount = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal('0.00'))
    exemption_amount = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal('0.00'))
    net_payable = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal('0.00'))

    class Meta:
        db_table = 'boe_duty_components'
        ordering = ['id']


class BoePayment(TenantAwareModel):
    """Duty/tax payment instructions, partial payments, bank references, verification & financial holds."""
    VERIFICATION_STATUS_CHOICES = (
        ('INITIATED', 'Initiated'),
        ('RECORDED', 'Recorded'),
        ('VERIFIED', 'Verified Against Bank/Portal'),
        ('MISMATCH', 'Amount / Reference Mismatch'),
        ('REVERSED', 'Reversed'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_payments')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='payments')
    assessment = models.ForeignKey(BoeAssessment, on_delete=models.SET_NULL, null=True, blank=True, related_name='payments')
    payment_reference = models.CharField(max_length=100, db_index=True)
    payment_provider = models.CharField(max_length=120)
    transaction_id = models.CharField(max_length=120, blank=True)
    payer_name = models.CharField(max_length=160)
    currency_code = models.CharField(max_length=3, default='USD')
    amount = models.DecimalField(max_digits=16, decimal_places=2)
    payment_date = models.DateTimeField(default=dj_timezone.now)
    is_partial = models.BooleanField(default=False)
    verification_status = models.CharField(max_length=20, choices=VERIFICATION_STATUS_CHOICES, default='RECORDED')
    bank_confirmation_ref = models.CharField(max_length=120, blank=True)
    receipt_document = models.ForeignKey(
        BoeDocument, on_delete=models.SET_NULL, null=True, blank=True, related_name='payment_receipts'
    )

    financial_hold_active = models.BooleanField(default=False)
    financial_hold_reason = models.TextField(blank=True)
    hold_released_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_released_fin_holds'
    )
    hold_released_at = models.DateTimeField(null=True, blank=True)

    recorded_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_recorded_payments'
    )
    verified_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_verified_payments'
    )

    class Meta:
        db_table = 'boe_payments'
        ordering = ['-payment_date']


# ==============================================================================
# 8. RELEASE MILESTONES, DELIVERY & CLOSURE
# ==============================================================================

class BoeReleaseEvent(TenantAwareModel):
    """
    Distinct release milestones: Customs Release, Carrier Release, Terminal Release,
    Warehouse Release, and Gate-Out. Supports partial clearance.
    """
    RELEASE_TYPE_CHOICES = (
        ('CUSTOMS_RELEASE', 'Official Customs Release / OOC'),
        ('CARRIER_RELEASE', 'Carrier Delivery Order Release'),
        ('TERMINAL_RELEASE', 'Port / Terminal Release'),
        ('WAREHOUSE_RELEASE', 'Warehouse / CFS Release'),
        ('GATE_OUT', 'Gate-Out'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_release_events')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='release_events')
    release_type = models.CharField(max_length=30, choices=RELEASE_TYPE_CHOICES, db_index=True)
    release_reference = models.CharField(max_length=100)
    authority_or_issuer = models.CharField(max_length=160)
    source_response_ref = models.CharField(max_length=120, blank=True)
    released_at = models.DateTimeField(default=dj_timezone.now)
    is_partial_release = models.BooleanField(default=False)
    released_lines_summary = models.JSONField(default=list, blank=True)
    evidence_document = models.ForeignKey(
        BoeDocument, on_delete=models.SET_NULL, null=True, blank=True, related_name='release_evidences'
    )
    recorded_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_recorded_releases'
    )

    class Meta:
        db_table = 'boe_release_events'
        ordering = ['released_at']


class BoeDelivery(TenantAwareModel):
    """Final delivery coordination, transport dispatch, POD and empty container return."""
    DELIVERY_STATUS_CHOICES = (
        ('PENDING', 'Pending Dispatch'),
        ('DO_ISSUED', 'Delivery Order Issued'),
        ('DISPATCHED', 'Dispatched'),
        ('DELIVERED', 'Delivered (POD Received)'),
        ('EXCEPTION', 'Shortage / Damage Exception'),
        ('COMPLETED', 'Completed & Container Returned'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_deliveries')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='deliveries')
    delivery_order_no = models.CharField(max_length=80)
    transport_booking_ref = models.CharField(max_length=80, blank=True)
    vehicle_no = models.CharField(max_length=40, blank=True)
    driver_name = models.CharField(max_length=120, blank=True)
    warehouse_appointment_at = models.DateTimeField(null=True, blank=True)
    gate_pass_no = models.CharField(max_length=80, blank=True)
    pod_received_at = models.DateTimeField(null=True, blank=True)
    pod_signed_by = models.CharField(max_length=120, blank=True)
    shortage_damage_notes = models.TextField(blank=True)
    empty_container_returned = models.BooleanField(default=False)
    empty_return_ref = models.CharField(max_length=80, blank=True)
    empty_return_at = models.DateTimeField(null=True, blank=True)
    delivery_status = models.CharField(max_length=25, choices=DELIVERY_STATUS_CHOICES, default='PENDING')

    class Meta:
        db_table = 'boe_deliveries'
        ordering = ['-created_at']


# ==============================================================================
# 9. AMENDMENTS, REFUND/DRAWBACK CLAIMS & POST-CLEARANCE AUDIT
# ==============================================================================

class BoeAmendment(TenantAwareModel):
    """Amendment request comparing original and proposed values without overwriting immutable versions."""
    AMENDMENT_TYPE_CHOICES = (
        ('PRE_ASSESSMENT', 'Pre-Assessment Amendment'),
        ('POST_ASSESSMENT', 'Post-Assessment Amendment'),
        ('POST_CLEARANCE', 'Post-Clearance Amendment'),
        ('VOLUNTARY_DISCLOSURE', 'Voluntary Disclosure'),
    )
    STATUS_CHOICES = (
        ('REQUESTED', 'Requested'),
        ('REVIEW', 'Under Review'),
        ('APPROVED', 'Internally Approved'),
        ('REJECTED', 'Rejected'),
        ('SUBMITTED', 'Submitted to Customs'),
        ('AUTHORITY_QUERY', 'Authority Query'),
        ('REASSESSED', 'Reassessed'),
        ('CLOSED', 'Closed'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_amendments')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='amendments')
    amendment_ref = models.CharField(max_length=80, db_index=True)
    amendment_type = models.CharField(max_length=30, choices=AMENDMENT_TYPE_CHOICES, default='POST_ASSESSMENT')
    reason = models.TextField()
    original_values = models.JSONField(default=dict)
    proposed_values = models.JSONField(default=dict)
    evidence_document = models.ForeignKey(
        BoeDocument, on_delete=models.SET_NULL, null=True, blank=True, related_name='amendment_evidences'
    )
    requested_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_requested_amendments'
    )
    approved_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_approved_amendments'
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    authority_reference = models.CharField(max_length=100, blank=True)
    reassessment_delta_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    status = models.CharField(max_length=25, choices=STATUS_CHOICES, default='REQUESTED', db_index=True)

    class Meta:
        db_table = 'boe_amendments'
        unique_together = ('company', 'amendment_ref')
        ordering = ['-created_at']


class BoeRefundClaim(TenantAwareModel):
    """Duty refund / drawback / rebate claim tracked only where jurisdiction permits."""
    CLAIM_TYPE_CHOICES = (
        ('REFUND', 'Duty Refund'),
        ('DRAWBACK', 'Duty Drawback'),
        ('REBATE', 'Rebate'),
        ('EXEMPTION_RECOVERY', 'Exemption / Relief Recovery'),
    )
    STATUS_CHOICES = (
        ('DRAFT', 'Draft'),
        ('FINANCE_REVIEW', 'Finance / Legal Review'),
        ('SUBMITTED', 'Submitted to Authority'),
        ('UNDER_AUTHORITY_REVIEW', 'Under Authority Review'),
        ('APPROVED', 'Approved'),
        ('PARTIALLY_APPROVED', 'Partially Approved'),
        ('REJECTED', 'Rejected'),
        ('PAID', 'Refund Paid'),
        ('CLOSED', 'Closed'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_refund_claims')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='refund_claims')
    claim_ref = models.CharField(max_length=80, db_index=True)
    claim_type = models.CharField(max_length=30, choices=CLAIM_TYPE_CHOICES, default='REFUND')
    jurisdiction_rule_ref = models.CharField(max_length=120)
    claimed_amount = models.DecimalField(max_digits=14, decimal_places=2)
    approved_amount = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    currency_code = models.CharField(max_length=3, default='USD')
    reason = models.TextField()
    supporting_evidence = models.JSONField(default=list, blank=True)
    filed_at = models.DateTimeField(null=True, blank=True)
    decision_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='DRAFT')
    prepared_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_prepared_refunds'
    )
    approved_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_approved_refunds'
    )

    class Meta:
        db_table = 'boe_refund_claims'
        unique_together = ('company', 'claim_ref')
        ordering = ['-created_at']


class BoeAuditCase(TenantAwareModel):
    """Post-clearance audit, voluntary disclosure and customs audit requests."""
    CASE_TYPE_CHOICES = (
        ('POST_CLEARANCE_AUDIT', 'Post-Clearance Audit (PCA)'),
        ('VOLUNTARY_DISCLOSURE', 'Voluntary Disclosure'),
        ('INTERNAL_COMPLIANCE_AUDIT', 'Internal Compliance Audit'),
    )
    STATUS_CHOICES = (
        ('OPEN', 'Open'),
        ('EVIDENCE_GATHERING', 'Evidence Gathering'),
        ('RESPONSE_SUBMITTED', 'Response Submitted'),
        ('CLOSED', 'Closed'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_audit_cases')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='audit_cases')
    case_ref = models.CharField(max_length=80, db_index=True)
    case_type = models.CharField(max_length=35, choices=CASE_TYPE_CHOICES, default='POST_CLEARANCE_AUDIT')
    authority_name = models.CharField(max_length=160)
    notice_date = models.DateField(default=dj_timezone.localdate)
    evidence_due_date = models.DateField()
    findings = models.TextField(blank=True)
    response_summary = models.TextField(blank=True)
    financial_impact_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    status = models.CharField(max_length=25, choices=STATUS_CHOICES, default='OPEN', db_index=True)
    owner = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_audit_cases'
    )
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'boe_audit_cases'
        unique_together = ('company', 'case_ref')
        ordering = ['evidence_due_date']


# ==============================================================================
# 10. WORKFLOW, APPROVALS, TASKS, COMMENTS, INTEGRATIONS, REPORTS & AUDIT LOGS
# ==============================================================================

class BoeApproval(TenantAwareModel):
    """Maker-checker approval records across declaration finalisation, amendments, overrides, refunds & holds."""
    TARGET_TYPE_CHOICES = (
        ('DECLARATION', 'Declaration Finalisation'),
        ('AMENDMENT', 'Amendment Request'),
        ('COMPLIANCE_OVERRIDE', 'Compliance Override'),
        ('REFUND_CLAIM', 'Refund / Drawback Claim'),
        ('FINANCIAL_HOLD_RELEASE', 'Financial Hold Release'),
        ('QUERY_RESPONSE', 'Customs Query Response'),
    )
    DECISION_CHOICES = (
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
        ('DELEGATED', 'Delegated'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_approvals')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='approvals')
    target_type = models.CharField(max_length=30, choices=TARGET_TYPE_CHOICES)
    target_id = models.PositiveIntegerField()
    step_order = models.PositiveIntegerField(default=1)
    requested_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_requested_approvals'
    )
    assigned_approver = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_assigned_approvals'
    )
    decided_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_decided_approvals'
    )
    decision = models.CharField(max_length=20, choices=DECISION_CHOICES, default='PENDING', db_index=True)
    decision_reason = models.TextField(blank=True)
    decided_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'boe_approvals'
        ordering = ['step_order', '-created_at']


class BoeTask(TenantAwareModel):
    """Operational SLA task assignment and escalation."""
    STATUS_CHOICES = (
        ('OPEN', 'Open'),
        ('IN_PROGRESS', 'In Progress'),
        ('COMPLETED', 'Completed'),
        ('ESCALATED', 'Escalated'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_tasks')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, null=True, blank=True, related_name='tasks')
    import_file = models.ForeignKey(BoeImportFile, on_delete=models.CASCADE, null=True, blank=True, related_name='tasks')
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    assigned_to = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_tasks'
    )
    due_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='OPEN')
    escalated_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'boe_tasks'
        ordering = ['due_at', '-created_at']


class BoeComment(TenantAwareModel):
    """Collaboration comment separating internal operational notes from customer-visible messages."""
    VISIBILITY_CHOICES = (
        ('INTERNAL', 'Internal Team Only'),
        ('CUSTOMER_VISIBLE', 'Customer & Partner Visible'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_comments')
    declaration = models.ForeignKey(BoeDeclaration, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_comments'
    )
    visibility = models.CharField(max_length=20, choices=VISIBILITY_CHOICES, default='INTERNAL', db_index=True)
    body = models.TextField()
    mentions = models.JSONField(default=list, blank=True)
    attachment_document = models.ForeignKey(
        BoeDocument, on_delete=models.SET_NULL, null=True, blank=True, related_name='comment_attachments'
    )

    class Meta:
        db_table = 'boe_comments'
        ordering = ['created_at']


class BoeIntegrationConfig(TenantAwareModel):
    """Configured external provider adapter (Customs Gateway, Broker, ERP, TMS, Carrier, Bank, OCR, Storage)."""
    PROVIDER_TYPE_CHOICES = (
        ('CUSTOMS_GATEWAY', 'Customs / Government Gateway'),
        ('BROKER_PLATFORM', 'Customs Broker Platform'),
        ('ERP_PROCUREMENT', 'ERP / Procurement'),
        ('TMS_WMS', 'TMS / WMS / Freight'),
        ('CARRIER', 'Carrier / Shipping Line / Airline'),
        ('BANK_PAYMENT', 'Bank / Payment Provider'),
        ('OCR_ENGINE', 'OCR Extraction Provider'),
        ('OBJECT_STORAGE', 'Private Object Storage'),
        ('IDENTITY_SSO', 'Identity / SAML / OIDC'),
    )
    HEALTH_STATUS_CHOICES = (
        ('CONFIGURED_SANDBOX', 'Configured (Sandbox / Mock)'),
        ('HEALTHY', 'Healthy (Verified Live)'),
        ('DEGRADED', 'Degraded / Retrying'),
        ('OFFLINE', 'Offline / Unreachable'),
        ('UNCONFIGURED', 'Not Configured'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_integration_configs')
    provider_type = models.CharField(max_length=30, choices=PROVIDER_TYPE_CHOICES, db_index=True)
    provider_code = models.CharField(max_length=60)
    provider_name = models.CharField(max_length=150)
    country_code = models.CharField(max_length=3, blank=True)
    endpoint_url = models.CharField(max_length=255, blank=True)
    auth_mode = models.CharField(max_length=40, default='OAUTH2_MTLS')
    webhook_secret_ref = models.CharField(max_length=120, blank=True)
    is_sandbox = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    health_status = models.CharField(max_length=30, choices=HEALTH_STATUS_CHOICES, default='CONFIGURED_SANDBOX')
    last_health_check_at = models.DateTimeField(null=True, blank=True)
    settings_json = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'boe_integration_configs'
        unique_together = ('company', 'provider_code')
        ordering = ['provider_type', 'provider_name']


class BoeIntegrationEvent(TenantAwareModel):
    """Outbound/inbound integration log with idempotency, retries and dead-letter queue."""
    DIRECTION_CHOICES = (
        ('OUTBOUND', 'Outbound'),
        ('INBOUND_WEBHOOK', 'Inbound Webhook'),
    )
    STATUS_CHOICES = (
        ('PENDING', 'Pending'),
        ('SUCCESS', 'Success'),
        ('RETRYING', 'Retrying'),
        ('DEAD_LETTER', 'Dead Letter'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_integration_events')
    config = models.ForeignKey(
        BoeIntegrationConfig, on_delete=models.SET_NULL, null=True, blank=True, related_name='events'
    )
    direction = models.CharField(max_length=20, choices=DIRECTION_CHOICES, default='OUTBOUND')
    correlation_id = models.CharField(max_length=100, db_index=True)
    idempotency_key = models.CharField(max_length=120, db_index=True)
    event_name = models.CharField(max_length=100)
    payload_json = models.JSONField(default=dict)
    response_json = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING', db_index=True)
    retry_count = models.PositiveIntegerField(default=0)
    next_retry_at = models.DateTimeField(null=True, blank=True)
    error_detail = models.TextField(blank=True)

    class Meta:
        db_table = 'boe_integration_events'
        ordering = ['-created_at']


class BoeReportJob(TenantAwareModel):
    """Scheduled or asynchronous report export job with applied filter, timezone & currency metadata."""
    EXPORT_FORMAT_CHOICES = (
        ('CSV', 'CSV'),
        ('XLSX', 'Excel (XLSX)'),
        ('PDF', 'PDF'),
    )
    STATUS_CHOICES = (
        ('QUEUED', 'Queued'),
        ('PROCESSING', 'Processing'),
        ('COMPLETED', 'Completed'),
        ('FAILED', 'Failed'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='boe_report_jobs')
    report_type = models.CharField(max_length=60, db_index=True)
    export_format = models.CharField(max_length=10, choices=EXPORT_FORMAT_CHOICES, default='CSV')
    filters_json = models.JSONField(default=dict, blank=True)
    timezone_name = models.CharField(max_length=64, default='UTC')
    currency_basis = models.CharField(max_length=3, default='USD')
    schedule_cron = models.CharField(max_length=60, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='COMPLETED')
    file_object_key = models.CharField(max_length=500, blank=True)
    generated_at = models.DateTimeField(null=True, blank=True)
    requested_by = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_report_jobs'
    )

    class Meta:
        db_table = 'boe_report_jobs'
        ordering = ['-created_at']


class BoeAuditLog(models.Model):
    """Immutable BOE audit trail for views, downloads, status transitions, submissions, overrides and edits."""
    uuid = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    company = models.ForeignKey(
        'companies.Company', on_delete=models.CASCADE, null=True, blank=True, related_name='boe_audit_logs'
    )
    actor = models.ForeignKey(
        'accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='boe_audit_events'
    )
    action = models.CharField(max_length=80, db_index=True)
    entity_type = models.CharField(max_length=60, db_index=True)
    entity_id = models.CharField(max_length=64, db_index=True)
    correlation_id = models.CharField(max_length=100, blank=True)
    before_data = models.JSONField(default=dict, blank=True)
    after_data = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'boe_audit_logs'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['company', 'entity_type', 'created_at']),
        ]

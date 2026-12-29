from django.db import models
from django.contrib.auth import get_user_model
from common.models import BaseModel

User = get_user_model()

# ==============================================================================
# Symbology, Format and Standard Choices
# ==============================================================================

SYMBOLOGY_FAMILY_CHOICES = (
    ('1d_linear', '1D Linear Barcode (Code 128, ITF-14, Code 39, EAN)'),
    ('2d_matrix', '2D Matrix Code (QR Code, DataMatrix, GS1 QR)'),
    ('composite', 'GS1 Composite Symbology'),
    ('rfid_adjacent', 'RFID / EPC Adjacent Identifier'),
)

CHECK_DIGIT_ALGORITHM_CHOICES = (
    ('mod10_gs1', 'GS1 Standard Modulo 10 (Weight 3/1 Alternate)'),
    ('mod43', 'Modulo 43 (Code 39 Standard)'),
    ('luhn', 'Luhn Algorithm (Mod 10 General)'),
    ('none', 'No Mathematical Check Digit Required'),
)

OBJECT_TYPE_CHOICES = (
    ('product_sku', 'Individual Product Trade Item (GTIN / SKU)'),
    ('carton', 'Inner Pack / Master Shipping Carton'),
    ('pallet_sscc', 'Serial Shipping Container Code (SSCC-18 Pallet)'),
    ('container', 'ISO Freight Container (BIC ISO 6346)'),
    ('shipment_job', 'International Shipment / Consignment Leg'),
    ('location_bin', 'Warehouse Aisle / Rack / Bin Location (GLN)'),
    ('vehicle', 'Fleet Commercial Truck / Trailer / Van'),
    ('asset', 'Returnable Transport Item (RTI / Tote / Cage)'),
    ('document', 'Operational Waybill / Customs Clearance Bill'),
    ('return_item', 'Reverse Logistics Return Authorization (RMA)'),
)

IDENTIFIER_STATUS_CHOICES = (
    ('draft', 'Draft / Provisionally Allocated'),
    ('active', 'Active & Printed in Circulation'),
    ('suspended', 'Temporarily Suspended / Quarantined'),
    ('revoked', 'Revoked / Damaged / Invalidated'),
    ('retired', 'Retired / Fulfilled / Archived'),
)

LABEL_ORIENTATION_CHOICES = (
    ('portrait', 'Portrait Orientation'),
    ('landscape', 'Landscape Orientation'),
)

LABEL_OUTPUT_FORMAT_CHOICES = (
    ('pdf', 'Adobe PDF Document'),
    ('zpl', 'Zebra Programming Language (ZPL II)'),
    ('epl', 'Eltron Programming Language (EPL)'),
)

PRINT_JOB_STATUS_CHOICES = (
    ('queued', 'Queued in Print Dispatcher'),
    ('sending', 'Transmitting to Network Printer'),
    ('completed', 'Print Job Confirmed by Spooler'),
    ('failed', 'Transmission Failed / Printer Error'),
    ('cancelled', 'Cancelled by Operator'),
)

SCAN_EVENT_TYPE_CHOICES = (
    ('asn_receiving', 'Inbound ASN Gate-In & Dock Receiving'),
    ('putaway', 'Warehouse Put-Away to Storage Bin'),
    ('inventory_count', 'Cycle Counting & Stock Audit Scan'),
    ('picking', 'Wave & Order Pick Verification'),
    ('packing', 'Carton Consolidation & Packing'),
    ('palletization', 'Pallet Aggregation & SSCC Build'),
    ('dock_loading', 'Outbound Vehicle / Container Loading'),
    ('seal_check', 'Container High-Security Seal Verification'),
    ('dispatch', 'Terminal Gate-Out & Departure Dispatch'),
    ('in_transit_hub', 'Cross-Dock & Transshipment Custody Scan'),
    ('delivery_pod', 'Final Delivery Proof-of-Delivery (ePOD)'),
    ('return_receipt', 'Reverse Logistics Return Receiving'),
    ('verification', 'Public / Customer Integrity Verification'),
)

SCAN_INPUT_METHOD_CHOICES = (
    ('camera_mobile', 'Mobile Device Camera Scanner (PWA/App)'),
    ('bluetooth_laser', 'Cordless Bluetooth 2D Imager'),
    ('usb_industrial', 'Fixed / USB Industrial Handheld Scanner'),
    ('fixed_tunnel', 'Automated Overhead Sorter / Portal Tunnel'),
    ('manual_keyboard', 'Manual Keyboard Override (Audited)'),
)

SCAN_RESULT_CHOICES = (
    ('valid', 'Valid / Operational Step Verified'),
    ('warning', 'Warning / Secondary Check Required'),
    ('invalid', 'Invalid / Unrecognized Format'),
    ('duplicate', 'Duplicate Scan Ignored (Idempotent)'),
    ('mismatch', 'Mismatch / Wrong Object or Task Location'),
    ('blocked', 'Blocked / Quarantined or Held Item'),
)

HANDLING_UNIT_RELATION_CHOICES = (
    ('item_in_carton', 'Trade Item Packaged in Master Carton'),
    ('carton_on_pallet', 'Master Carton Stacked on SSCC Pallet'),
    ('pallet_in_container', 'SSCC Pallet Stowed in ISO Shipping Container'),
    ('container_on_vessel', 'Container Stowed on Vessel / Rail Wagon'),
    ('parcel_in_sack', 'Courier Parcel Packed in Consolidation Sack'),
)

EXCEPTION_TYPE_CHOICES = (
    ('duplicate_scan', 'Duplicate Scan Within Cooldown Window'),
    ('unknown_barcode', 'Unregistered or External Barcode Scanned'),
    ('wrong_facility', 'Scanned at Unauthorized / Foreign Facility'),
    ('wrong_shipment', 'Item Belonging to Different Shipment/Order'),
    ('quantity_mismatch', 'Scanned Quantity Exceeds Expected Manifest'),
    ('out_of_sequence', 'Workflow Sequence Violation (e.g. Load before Pick)'),
    ('revoked_token', 'Scan on Revoked / Quarantined Barcode'),
    ('clock_skew', 'Significant Client-Server Clock Discrepancy'),
)

EXCEPTION_SEVERITY_CHOICES = (
    ('low', 'Low / Informational Advisory'),
    ('medium', 'Medium / Operational Mismatch'),
    ('high', 'High / Shipment Blocking Error'),
    ('critical', 'Critical / Security or Compliance Breach'),
)

DEVICE_TYPE_CHOICES = (
    ('handheld_terminal', 'Rugged Enterprise Handheld Terminal'),
    ('mobile_pwa', 'Smartphone Mobile PWA Scanner'),
    ('tablet_mount', 'Vehicle / Forklift Mounted Tablet'),
    ('fixed_scanner', 'Stationary Conveyor / Tunnel Scanner'),
)


# ==============================================================================
# 1. Barcode & QR Symbology Scheme Definition
# ==============================================================================

class BarqrScheme(BaseModel):
    """Supported 1D, 2D, and GS1 barcode symbologies and data encoding formats."""
    code = models.CharField(max_length=50, unique=True, db_index=True)
    name = models.CharField(max_length=150)
    symbology_family = models.CharField(max_length=30, choices=SYMBOLOGY_FAMILY_CHOICES, default='1d_linear')
    is_gs1_compliant = models.BooleanField(default=False)
    has_check_digit = models.BooleanField(default=False)
    check_digit_algorithm = models.CharField(max_length=30, choices=CHECK_DIGIT_ALGORITHM_CHOICES, default='none')
    max_payload_length = models.PositiveIntegerField(default=255)
    encoding_charset = models.CharField(max_length=50, default='ASCII')
    description = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'barqr_schemes'
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.code})"


# ==============================================================================
# 2. Numbering Profile Series & Sequence Generator Configuration
# ==============================================================================

class BarqrNumberingProfile(BaseModel):
    """Configurable numbering series, namespaces, prefixes, and sequence ranges."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='barqr_profiles', null=True, blank=True)
    profile_code = models.CharField(max_length=64, unique=True, db_index=True)
    name = models.CharField(max_length=150)
    object_type = models.CharField(max_length=40, choices=OBJECT_TYPE_CHOICES, default='carton')
    scheme = models.ForeignKey(BarqrScheme, on_delete=models.PROTECT, related_name='numbering_profiles')
    prefix = models.CharField(max_length=30, blank=True, default='')
    suffix = models.CharField(max_length=30, blank=True, default='')
    sequence_length = models.PositiveIntegerField(default=9)
    current_sequence = models.PositiveIntegerField(default=1000)
    min_sequence = models.PositiveIntegerField(default=1)
    max_sequence = models.PositiveIntegerField(default=999999999)
    include_date_segment = models.BooleanField(default=False)
    date_format = models.CharField(max_length=20, default='YYYYMMDD')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'barqr_profiles'
        ordering = ['profile_code']

    def __str__(self):
        return f"{self.name} [{self.profile_code}] -> {self.object_type}"


# ==============================================================================
# 3. Master Identifier Registry
# ==============================================================================

class BarqrIdentifier(BaseModel):
    """Central registry of issued barcodes, QR codes, and SSCC logistics units."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='barqr_identifiers', null=True, blank=True)
    identifier_value = models.CharField(max_length=128, unique=True, db_index=True)  # Strictly VARCHAR to preserve leading zeroes
    human_readable_text = models.CharField(max_length=150)
    object_type = models.CharField(max_length=40, choices=OBJECT_TYPE_CHOICES, db_index=True)
    linked_object_id = models.CharField(max_length=100, blank=True, null=True, db_index=True)
    linked_object_name = models.CharField(max_length=200, blank=True, null=True)
    profile = models.ForeignKey(BarqrNumberingProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name='issued_identifiers')
    scheme = models.ForeignKey(BarqrScheme, on_delete=models.PROTECT, related_name='identifiers')
    namespace = models.CharField(max_length=50, default='GLOBSUITE_GLOBAL')
    issuer = models.CharField(max_length=100, default='GlobSuite Platform')
    status = models.CharField(max_length=30, choices=IDENTIFIER_STATUS_CHOICES, default='active', db_index=True)
    verification_token = models.CharField(max_length=64, unique=True, db_index=True)  # Opaque secure random token
    barcode_svg_base64 = models.TextField(blank=True, null=True)
    qr_payload = models.TextField(blank=True, null=True)
    print_count = models.PositiveIntegerField(default=0)
    scan_count = models.PositiveIntegerField(default=0)
    last_scanned_at = models.DateTimeField(null=True, blank=True)
    last_location = models.CharField(max_length=150, blank=True, null=True)
    expires_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'barqr_identifiers'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.human_readable_text} [{self.object_type}] ({self.status})"


# ==============================================================================
# 4. Label Design Templates & Print Layouts
# ==============================================================================

class BarqrLabelTemplate(BaseModel):
    """Logistics label design templates supporting standard industrial thermal dimensions."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='barqr_templates', null=True, blank=True)
    template_code = models.CharField(max_length=64, unique=True, db_index=True)
    name = models.CharField(max_length=150)
    object_type = models.CharField(max_length=40, choices=OBJECT_TYPE_CHOICES)
    width_mm = models.DecimalField(max_digits=6, decimal_places=1, default=101.6)  # Default 4 inches (101.6 mm)
    height_mm = models.DecimalField(max_digits=6, decimal_places=1, default=152.4) # Default 6 inches (152.4 mm)
    orientation = models.CharField(max_length=20, choices=LABEL_ORIENTATION_CHOICES, default='portrait')
    target_dpi = models.PositiveIntegerField(default=203)
    output_format = models.CharField(max_length=20, choices=LABEL_OUTPUT_FORMAT_CHOICES, default='pdf')
    template_version = models.PositiveIntegerField(default=1)
    layout_json = models.JSONField(default=dict, blank=True)
    is_approved = models.BooleanField(default=True)
    status = models.CharField(max_length=30, default='published')

    class Meta:
        db_table = 'barqr_templates'
        ordering = ['name']

    def __str__(self):
        return f"{self.name} v{self.template_version} ({self.width_mm}x{self.height_mm}mm)"


# ==============================================================================
# 5. Print Queue Jobs & Hardware Spooler Management
# ==============================================================================

class BarqrPrintJob(BaseModel):
    """Spooler queue entries managing batch printing and audited label reprints."""
    job_number = models.CharField(max_length=64, unique=True, db_index=True)
    template = models.ForeignKey(BarqrLabelTemplate, on_delete=models.PROTECT, related_name='print_jobs')
    identifier = models.ForeignKey(BarqrIdentifier, on_delete=models.CASCADE, null=True, blank=True, related_name='print_jobs')
    target_printer = models.CharField(max_length=150)
    printer_ip = models.CharField(max_length=50, blank=True, null=True)
    copies = models.PositiveIntegerField(default=1)
    is_reprint = models.BooleanField(default=False)
    reprint_reason = models.CharField(max_length=255, blank=True, null=True)
    status = models.CharField(max_length=30, choices=PRINT_JOB_STATUS_CHOICES, default='queued', db_index=True)
    queued_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    error_message = models.TextField(blank=True, null=True)
    operator = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='barqr_print_jobs')

    class Meta:
        db_table = 'barqr_print_jobs'
        ordering = ['-queued_at']

    def __str__(self):
        return f"{self.job_number} -> {self.target_printer} ({self.status})"


# ==============================================================================
# 6. Immutable Logistics Scan Event Audit Log
# ==============================================================================

class BarqrScanEvent(BaseModel):
    """Immutable scan events across receiving, picking, packing, loading, and ePOD."""
    event_number = models.CharField(max_length=64, unique=True, db_index=True)
    scanned_raw_value = models.CharField(max_length=255, db_index=True)
    identifier = models.ForeignKey(BarqrIdentifier, on_delete=models.SET_NULL, null=True, blank=True, related_name='scan_events')
    event_type = models.CharField(max_length=40, choices=SCAN_EVENT_TYPE_CHOICES, db_index=True)
    workflow_task_id = models.CharField(max_length=100, blank=True, null=True)
    facility_name = models.CharField(max_length=150)
    location_bin = models.CharField(max_length=100, blank=True, null=True)
    scan_input_method = models.CharField(max_length=30, choices=SCAN_INPUT_METHOD_CHOICES, default='camera_mobile')
    scan_result = models.CharField(max_length=30, choices=SCAN_RESULT_CHOICES, default='valid', db_index=True)
    validation_message = models.CharField(max_length=255, default='Scan Verified')
    is_offline_sync = models.BooleanField(default=False)
    client_timestamp = models.DateTimeField()
    server_timestamp = models.DateTimeField(auto_now_add=True)
    idempotency_key = models.CharField(max_length=100, unique=True, db_index=True)
    operator = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='barqr_scans')
    device = models.ForeignKey('BarqrDevice', on_delete=models.SET_NULL, null=True, blank=True, related_name='scans')

    class Meta:
        db_table = 'barqr_scan_events'
        ordering = ['-server_timestamp']

    def __str__(self):
        return f"{self.event_number} - {self.event_type} ({self.scan_result})"


# ==============================================================================
# 7. Handling Unit Aggregation & Genealogy (Item -> Carton -> Pallet -> Container)
# ==============================================================================

class BarqrHandlingUnitRelation(BaseModel):
    """Multi-tier logistics containerization and parent-child package aggregation."""
    parent_identifier = models.ForeignKey(BarqrIdentifier, on_delete=models.CASCADE, related_name='child_relations')
    child_identifier = models.ForeignKey(BarqrIdentifier, on_delete=models.CASCADE, related_name='parent_relations')
    relation_type = models.CharField(max_length=40, choices=HANDLING_UNIT_RELATION_CHOICES, default='carton_on_pallet')
    quantity = models.PositiveIntegerField(default=1)
    is_aggregated = models.BooleanField(default=True)
    aggregated_at = models.DateTimeField(auto_now_add=True)
    deaggregated_at = models.DateTimeField(null=True, blank=True)
    operator = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        db_table = 'barqr_handling_units'
        ordering = ['-aggregated_at']

    def __str__(self):
        return f"{self.child_identifier.identifier_value} inside {self.parent_identifier.identifier_value}"


# ==============================================================================
# 8. Operational Exception Case Management
# ==============================================================================

class BarqrExceptionCase(BaseModel):
    """Investigation tickets for scanning anomalies, mismatches, and duplicates."""
    case_number = models.CharField(max_length=64, unique=True, db_index=True)
    exception_type = models.CharField(max_length=40, choices=EXCEPTION_TYPE_CHOICES, db_index=True)
    severity = models.CharField(max_length=20, choices=EXCEPTION_SEVERITY_CHOICES, default='medium')
    scan_event = models.ForeignKey(BarqrScanEvent, on_delete=models.SET_NULL, null=True, blank=True, related_name='exceptions')
    scanned_value = models.CharField(max_length=255)
    description = models.TextField()
    resolution_status = models.CharField(max_length=30, default='open', db_index=True)
    resolution_notes = models.TextField(blank=True, null=True)
    assigned_to = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='barqr_assigned_exceptions')
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'barqr_exceptions'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.case_number}: {self.exception_type} ({self.severity.upper()})"


# ==============================================================================
# 9. Hardware Terminal & Device Administration
# ==============================================================================

class BarqrDevice(BaseModel):
    """Registered industrial barcode scanners, mobile terminals, and forklift tablets."""
    device_uuid = models.CharField(max_length=64, unique=True, db_index=True)
    device_name = models.CharField(max_length=150)
    device_model = models.CharField(max_length=100)
    device_type = models.CharField(max_length=30, choices=DEVICE_TYPE_CHOICES, default='handheld_terminal')
    assigned_facility = models.CharField(max_length=150)
    app_version = models.CharField(max_length=30, default='v2.4.0')
    battery_level = models.PositiveIntegerField(default=100)
    is_online = models.BooleanField(default=True)
    is_authorized = models.BooleanField(default=True)
    last_heartbeat = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'barqr_devices'
        ordering = ['device_name']

    def __str__(self):
        return f"{self.device_name} ({self.device_model})"


# ==============================================================================
# 10. Customer & Partner Public QR Verification Record
# ==============================================================================

class BarqrPublicVerification(BaseModel):
    """Privacy-safe verification token exposing authoritative milestone data without database keys."""
    verification_token = models.CharField(max_length=64, unique=True, db_index=True)
    public_title = models.CharField(max_length=200)
    shipment_reference = models.CharField(max_length=100)
    origin_country = models.CharField(max_length=100)
    destination_country = models.CharField(max_length=100)
    current_milestone = models.CharField(max_length=100)
    verified_issuer = models.CharField(max_length=150, default='GlobSuite Verified Logistics')
    access_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    revocation_reason = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        db_table = 'barqr_verifications'
        ordering = ['-created_at']

    def __str__(self):
        return f"Verify: {self.shipment_reference} ({self.current_milestone})"

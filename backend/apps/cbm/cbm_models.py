from django.db import models
from django.contrib.auth import get_user_model
from common.models import BaseModel

User = get_user_model()

TRANSPORT_MODE_CHOICES = (
    ('ocean_fcl', 'Ocean Freight - Full Container Load (FCL)'),
    ('ocean_lcl', 'Ocean Freight - Less than Container Load (LCL)'),
    ('air', 'International Air Cargo'),
    ('road', 'Road Freight / Cross-Border Trucking'),
    ('rail', 'Intermodal Rail Freight'),
    ('courier', 'Express Courier / Parcel Service'),
    ('multimodal', 'Multimodal / Combined Transport Leg'),
)

SERVICE_LEVEL_CHOICES = (
    ('standard', 'Standard Commercial Service'),
    ('express', 'Express / Time-Definite Priority'),
    ('deferred', 'Economy / Deferred Transit'),
    ('priority', 'Critical AOG / Hand-Carry Priority'),
)

ENQUIRY_STATUS_CHOICES = (
    ('draft', 'Draft Enquiry'),
    ('submitted', 'Submitted by Customer/Desk'),
    ('assigned', 'Assigned to Pricing Specialist'),
    ('quoting', 'Quotation in Progress'),
    ('quoted', 'Quotation Provided'),
    ('accepted', 'Quotation Accepted'),
    ('rejected', 'Quotation Rejected'),
    ('expired', 'Enquiry Expired'),
)

QUOTATION_STATUS_CHOICES = (
    ('draft', 'Draft Quote'),
    ('pending_approval', 'Pending Commercial Approval'),
    ('approved', 'Approved for Dispatch'),
    ('sent', 'Dispatched to Customer'),
    ('accepted', 'Accepted by Customer'),
    ('rejected', 'Declined by Customer'),
    ('expired', 'Quote Expired'),
)

BOOKING_LIFECYCLE_CHOICES = (
    ('draft', 'Draft Booking'),
    ('validation_required', 'Validation Required'),
    ('pending_approval', 'Pending Desk Approval'),
    ('approved', 'Approved for Carrier Submission'),
    ('submitted_to_carrier', 'Submitted to Carrier / Line'),
    ('pending_carrier_response', 'Pending Carrier Allocation Response'),
    ('provisionally_held', 'Provisionally Held by Carrier'),
    ('confirmed', 'Confirmed by Authoritative Carrier'),
    ('partially_confirmed', 'Partially Confirmed / Split'),
    ('waitlisted', 'Waitlisted on Sailing/Flight'),
    ('alternative_offered', 'Alternative Vessel/Flight Offered'),
    ('rejected', 'Carrier Space Rejected'),
    ('cargo_pending', 'Cargo Readiness Pending'),
    ('cargo_ready', 'Cargo Inspected & Staged Ready'),
    ('amendment_requested', 'Booking Amendment in Review'),
    ('cancelled', 'Booking Cancelled'),
    ('handover_ready', 'Ready for Shipment Execution Handover'),
    ('handed_over', 'Handed Over to Operations & Tracking'),
)

CUTOFF_RISK_CHOICES = (
    ('normal', 'Comfortable / On Track'),
    ('warning', 'Cut-off Within 24h'),
    ('critical', 'Imminent Cut-off Risk (<6h)'),
    ('breached', 'Cut-off Window Breached'),
)

PACKAGE_TYPE_CHOICES = (
    ('carton', 'Cartons / Corrugated Boxes'),
    ('pallet', 'Euro / Standard Wooden Pallets'),
    ('crate', 'Reinforced Heavy Wooden Crates'),
    ('drum', 'Steel / Plastic Chemical Drums'),
    ('container_20ft', '20ft Dry ISO Container'),
    ('container_40ft', '40ft High Cube ISO Container'),
    ('loose', 'Loose / Breakbulk Cargo'),
    ('other', 'Specialised Unit Load Device (ULD)'),
)

CAPACITY_HOLD_STATUS_CHOICES = (
    ('active', 'Active Concurrency Hold'),
    ('confirmed', 'Converted to Confirmed Booking'),
    ('released', 'Released back to Inventory'),
    ('expired', 'Expired Capacity Hold'),
)

DOCUMENT_TYPE_CHOICES = (
    ('booking_confirmation', 'Authoritative Booking Confirmation Note'),
    ('shipping_instruction', 'Shipping Instructions (SI)'),
    ('vgm_declaration', 'Verified Gross Mass (VGM) Declaration'),
    ('dg_declaration', 'Dangerous Goods Declaration (DGD / IATA / IMO)'),
    ('commercial_invoice', 'Commercial Invoice & Packing List'),
    ('packing_list', 'Detailed Cargo Manifest & Packing List'),
    ('carrier_note', 'Carrier Space Release & Depot Pass'),
    ('air_waybill', 'Master / House Air Waybill (MAWB/HAWB)'),
    ('bill_of_lading', 'Master / House Bill of Lading (MBL/HBL)'),
)

HANDOVER_STATUS_CHOICES = (
    ('not_started', 'Not Started'),
    ('ready', 'Pre-Handover Validated'),
    ('completed', 'Handover Completed'),
)


class CbmEnquiry(BaseModel):
    """Customer enquiries and rate requests across multi-modal lanes."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='cbm_enquiries', null=True, blank=True)
    enquiry_number = models.CharField(max_length=64, unique=True, db_index=True)
    customer_name = models.CharField(max_length=200)
    customer_email = models.EmailField(blank=True, null=True)
    customer_phone = models.CharField(max_length=50, blank=True, null=True)
    transport_mode = models.CharField(max_length=30, choices=TRANSPORT_MODE_CHOICES, default='ocean_fcl')
    service_level = models.CharField(max_length=30, choices=SERVICE_LEVEL_CHOICES, default='standard')
    origin_location = models.CharField(max_length=150)
    origin_port_code = models.CharField(max_length=20, blank=True, null=True)
    destination_location = models.CharField(max_length=150)
    destination_port_code = models.CharField(max_length=20, blank=True, null=True)
    cargo_ready_date = models.DateField()
    target_departure_date = models.DateField(blank=True, null=True)
    incoterm = models.CharField(max_length=10, default='FOB')
    commodity_summary = models.CharField(max_length=255)
    total_pieces = models.PositiveIntegerField(default=1)
    estimated_gross_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    estimated_volume_cbm = models.DecimalField(max_digits=10, decimal_places=3, default=0.000)
    is_dangerous_goods = models.BooleanField(default=False)
    is_temperature_controlled = models.BooleanField(default=False)
    temperature_min_c = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    temperature_max_c = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    status = models.CharField(max_length=30, choices=ENQUIRY_STATUS_CHOICES, default='submitted')
    assigned_to = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='cbm_assigned_enquiries')
    notes = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'cbm_enquiries'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.enquiry_number} - {self.customer_name} ({self.origin_location} -> {self.destination_location})"


class CbmQuotation(BaseModel):
    """Commercial rate quotations with transparent surcharge breakdowns and validity."""
    enquiry = models.ForeignKey(CbmEnquiry, on_delete=models.CASCADE, related_name='quotations')
    quotation_number = models.CharField(max_length=64, unique=True, db_index=True)
    version = models.PositiveIntegerField(default=1)
    carrier_name = models.CharField(max_length=150)
    routing_details = models.CharField(max_length=255, blank=True, null=True)
    base_freight_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    fuel_surcharge_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    security_surcharge_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    terminal_handling_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    other_charges_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_quoted_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    currency = models.CharField(max_length=10, default='USD')
    estimated_transit_days = models.PositiveIntegerField(default=7)
    valid_until = models.DateField()
    status = models.CharField(max_length=30, choices=QUOTATION_STATUS_CHOICES, default='draft')
    inclusions_exclusions = models.TextField(blank=True, null=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    rate_snapshot_json = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'cbm_quotations'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.quotation_number} v{self.version} - {self.carrier_name} (${self.total_quoted_amount} {self.currency})"


class CbmBooking(BaseModel):
    """Master Cargo Booking record managing the end-to-end operational lifecycle."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='cbm_bookings', null=True, blank=True)
    booking_number = models.CharField(max_length=64, unique=True, db_index=True)
    quotation = models.ForeignKey(CbmQuotation, on_delete=models.SET_NULL, null=True, blank=True, related_name='bookings')
    enquiry = models.ForeignKey(CbmEnquiry, on_delete=models.SET_NULL, null=True, blank=True, related_name='bookings')
    customer_name = models.CharField(max_length=200)
    customer_reference_po = models.CharField(max_length=100, blank=True, null=True)
    carrier_name = models.CharField(max_length=150)
    carrier_booking_number = models.CharField(max_length=100, blank=True, null=True, db_index=True)
    transport_mode = models.CharField(max_length=30, choices=TRANSPORT_MODE_CHOICES, default='ocean_fcl')
    service_level = models.CharField(max_length=30, choices=SERVICE_LEVEL_CHOICES, default='standard')
    origin_location = models.CharField(max_length=150)
    origin_port_code = models.CharField(max_length=20, blank=True, null=True)
    destination_location = models.CharField(max_length=150)
    destination_port_code = models.CharField(max_length=20, blank=True, null=True)
    cargo_ready_date = models.DateField()
    requested_departure_date = models.DateField()
    confirmed_departure_date = models.DateField(blank=True, null=True)
    estimated_arrival_date = models.DateField(blank=True, null=True)
    shipper_name = models.CharField(max_length=200)
    consignee_name = models.CharField(max_length=200)
    notify_party = models.CharField(max_length=200, blank=True, null=True)
    payment_term = models.CharField(max_length=30, default='prepaid')
    total_pieces = models.PositiveIntegerField(default=1)
    total_gross_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_net_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_volume_cbm = models.DecimalField(max_digits=10, decimal_places=3, default=0.000)
    chargeable_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    
    # Mode-specific execution attributes
    vessel_name = models.CharField(max_length=150, blank=True, null=True)
    voyage_number = models.CharField(max_length=50, blank=True, null=True)
    airline_name = models.CharField(max_length=150, blank=True, null=True)
    flight_number = models.CharField(max_length=50, blank=True, null=True)
    mawb_number = models.CharField(max_length=50, blank=True, null=True)
    hawb_number = models.CharField(max_length=50, blank=True, null=True)
    equipment_size_type = models.CharField(max_length=50, blank=True, null=True)
    equipment_quantity = models.PositiveIntegerField(default=1)
    empty_pickup_depot = models.CharField(max_length=150, blank=True, null=True)
    laden_gatein_terminal = models.CharField(max_length=150, blank=True, null=True)

    # Status attributes
    lifecycle_status = models.CharField(max_length=40, choices=BOOKING_LIFECYCLE_CHOICES, default='draft')
    capacity_status = models.CharField(max_length=40, default='pending_carrier_response')
    readiness_status = models.CharField(max_length=40, default='cargo_pending')
    cutoff_risk = models.CharField(max_length=20, choices=CUTOFF_RISK_CHOICES, default='normal')
    handover_status = models.CharField(max_length=30, choices=HANDOVER_STATUS_CHOICES, default='not_started')

    # Financial & Margins
    total_cost_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    client_price_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    estimated_margin_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)

    # Maker-Checker / Authoritative confirmation governance
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='cbm_created_bookings')
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='cbm_approved_bookings')
    approved_at = models.DateTimeField(null=True, blank=True)
    carrier_confirmed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='cbm_carrier_confirmed_bookings')
    carrier_confirmed_at = models.DateTimeField(null=True, blank=True)
    manual_confirmation_evidence = models.TextField(blank=True, null=True)
    internal_notes = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'cbm_bookings'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.booking_number} - {self.customer_name} ({self.origin_location} -> {self.destination_location})"


class CbmCargoLine(BaseModel):
    """Detailed cargo items with mode-specific CBM and chargeable weight calculations."""
    booking = models.ForeignKey(CbmBooking, on_delete=models.CASCADE, related_name='cargo_lines')
    line_number = models.PositiveIntegerField(default=1)
    commodity_name = models.CharField(max_length=200)
    hs_code = models.CharField(max_length=30, blank=True, null=True)
    package_type = models.CharField(max_length=40, choices=PACKAGE_TYPE_CHOICES, default='carton')
    quantity_pieces = models.PositiveIntegerField(default=1)
    gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    net_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    length_cm = models.DecimalField(max_digits=8, decimal_places=1, default=0.0)
    width_cm = models.DecimalField(max_digits=8, decimal_places=1, default=0.0)
    height_cm = models.DecimalField(max_digits=8, decimal_places=1, default=0.0)
    calculated_cbm = models.DecimalField(max_digits=10, decimal_places=3, default=0.000)
    volumetric_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    chargeable_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    is_stackable = models.BooleanField(default=True)
    is_fragile = models.BooleanField(default=False)
    is_dangerous_goods = models.BooleanField(default=False)
    dg_un_number = models.CharField(max_length=20, blank=True, null=True)
    dg_class = models.CharField(max_length=20, blank=True, null=True)
    dg_packing_group = models.CharField(max_length=10, blank=True, null=True)
    shipping_marks = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        db_table = 'cbm_cargo_lines'
        ordering = ['line_number']

    def __str__(self):
        return f"Line {self.line_number}: {self.commodity_name} ({self.quantity_pieces} {self.package_type})"


class CbmCapacityHold(BaseModel):
    """Atomic capacity reservation preventing space over-allocation."""
    booking = models.ForeignKey(CbmBooking, on_delete=models.CASCADE, related_name='capacity_holds')
    hold_reference = models.CharField(max_length=64, unique=True, db_index=True)
    carrier_name = models.CharField(max_length=150)
    held_pieces = models.PositiveIntegerField(default=1)
    held_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    held_volume_cbm = models.DecimalField(max_digits=10, decimal_places=3, default=0.000)
    equipment_type = models.CharField(max_length=50, blank=True, null=True)
    equipment_quantity = models.PositiveIntegerField(default=1)
    expires_at = models.DateTimeField()
    status = models.CharField(max_length=30, choices=CAPACITY_HOLD_STATUS_CHOICES, default='active')
    confirmed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'cbm_capacity_holds'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.hold_reference} - {self.carrier_name} ({self.held_volume_cbm} CBM)"


class CbmCarrierSubmission(BaseModel):
    """Outbound carrier booking submission requests, response tracking and audit evidence."""
    booking = models.ForeignKey(CbmBooking, on_delete=models.CASCADE, related_name='carrier_submissions')
    carrier_code = models.CharField(max_length=50)
    carrier_name = models.CharField(max_length=150)
    channel = models.CharField(max_length=30, default='api')
    external_transaction_id = models.CharField(max_length=100, blank=True, null=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    response_received_at = models.DateTimeField(null=True, blank=True)
    carrier_response_status = models.CharField(max_length=40, default='pending')
    carrier_confirmation_number = models.CharField(max_length=100, blank=True, null=True)
    response_message = models.TextField(blank=True, null=True)
    evidence_file_url = models.CharField(max_length=255, blank=True, null=True)
    verified_by_user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        db_table = 'cbm_carrier_submissions'
        ordering = ['-submitted_at']

    def __str__(self):
        return f"{self.carrier_name} Submission ({self.carrier_response_status}) - Ref: {self.carrier_confirmation_number or 'Pending'}"


class CbmCutoffSchedule(BaseModel):
    """Cut-off monitoring for cargo readiness, shipping instructions, VGM, and terminal gate-in."""
    booking = models.OneToOneField(CbmBooking, on_delete=models.CASCADE, related_name='cutoff_schedule')
    cargo_ready_datetime = models.DateTimeField()
    documentation_cutoff = models.DateTimeField()
    vgm_cutoff = models.DateTimeField(null=True, blank=True)
    si_cutoff = models.DateTimeField(null=True, blank=True)
    cy_cutoff = models.DateTimeField(null=True, blank=True)
    cfs_cutoff = models.DateTimeField(null=True, blank=True)
    departure_datetime = models.DateTimeField()
    overall_status = models.CharField(max_length=20, choices=CUTOFF_RISK_CHOICES, default='normal')

    class Meta:
        db_table = 'cbm_cutoff_schedules'

    def __str__(self):
        return f"Cutoff for {self.booking.booking_number} ({self.overall_status})"


class CbmDocument(BaseModel):
    """Booking documents, shipping instructions, VGM slips, and hazardous cargo declarations."""
    booking = models.ForeignKey(CbmBooking, on_delete=models.CASCADE, related_name='documents')
    document_type = models.CharField(max_length=50, choices=DOCUMENT_TYPE_CHOICES)
    document_name = models.CharField(max_length=200)
    file_url = models.CharField(max_length=255)
    file_size_kb = models.PositiveIntegerField(default=120)
    version = models.PositiveIntegerField(default=1)
    is_mandatory = models.BooleanField(default=True)
    status = models.CharField(max_length=30, default='uploaded')
    uploaded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        db_table = 'cbm_documents'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.document_name} ({self.document_type}) v{self.version}"


class CbmAmendment(BaseModel):
    """Audited booking amendment trail preserving complete before/after commercial states."""
    booking = models.ForeignKey(CbmBooking, on_delete=models.CASCADE, related_name='amendments')
    amendment_number = models.CharField(max_length=50)
    change_reason = models.TextField()
    requester_name = models.CharField(max_length=150)
    field_changes_json = models.JSONField(default=dict)
    status = models.CharField(max_length=30, default='requested')
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    approved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'cbm_amendments'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.amendment_number} for {self.booking.booking_number} ({self.status})"


class CbmHandover(BaseModel):
    """Seamless transition record handing over confirmed booking to operational shipment execution."""
    booking = models.OneToOneField(CbmBooking, on_delete=models.CASCADE, related_name='handover')
    handover_number = models.CharField(max_length=64, unique=True, db_index=True)
    target_module = models.CharField(max_length=50, default='shipment_tracking')
    created_shipment_id = models.CharField(max_length=100, blank=True, null=True)
    handover_timestamp = models.DateTimeField(auto_now_add=True)
    handover_operator = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    transferred_payload_summary = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=30, default='completed')

    class Meta:
        db_table = 'cbm_handovers'

    def __str__(self):
        return f"{self.handover_number} -> {self.created_shipment_id} ({self.target_module})"

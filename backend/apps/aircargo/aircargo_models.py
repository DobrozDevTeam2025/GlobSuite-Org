from django.db import models
from common.models import BaseModel


class AircargoStation(BaseModel):
    """Airport stations, IATA/ICAO codes, cargo terminals, and operating facilities."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='aircargo_stations', null=True, blank=True)
    iata_code = models.CharField(max_length=3, unique=True, db_index=True)  # e.g., FRA, DXB, ORD, SIN
    icao_code = models.CharField(max_length=4, unique=True, db_index=True)  # e.g., EDDF, OMDB, KORD, WSSS
    name = models.CharField(max_length=150)
    city = models.CharField(max_length=100)
    country = models.CharField(max_length=100)
    timezone = models.CharField(max_length=50, default='UTC')
    is_hub = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'aircargo_stations'
        ordering = ['iata_code']

    def __str__(self):
        return f"{self.iata_code} - {self.name} ({self.city}, {self.country})"


class AircargoPartner(BaseModel):
    """Airlines, GSSAs, ground handling agents, forwarders, customs brokers, and shippers."""
    PARTNER_TYPE_CHOICES = (
        ('AIRLINE', 'Cargo Airline / Air Carrier'),
        ('GSSA', 'General Sales & Service Agent (GSSA)'),
        ('GROUND_HANDLER', 'Ground Handling Agent (GHA) / Terminal Operator'),
        ('SHIPPER', 'Shipper / Cargo Manufacturer'),
        ('CONSIGNEE', 'Consignee / Importer'),
        ('CUSTOMS_BROKER', 'Air Cargo Customs Broker'),
        ('TRUCKING_PARTNER', 'Air Cargo Road Feeder / Drayage Partner'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='aircargo_partners', null=True, blank=True)
    partner_code = models.CharField(max_length=50, unique=True, db_index=True)
    company_name = models.CharField(max_length=200)
    partner_type = models.CharField(max_length=40, choices=PARTNER_TYPE_CHOICES, default='AIRLINE')
    iata_airline_code = models.CharField(max_length=3, blank=True, null=True)  # e.g., EK, LH, QR, SQ
    airline_prefix = models.CharField(max_length=3, blank=True, null=True)     # e.g., 176, 020, 157, 618
    contact_name = models.CharField(max_length=150, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    phone = models.CharField(max_length=50, blank=True, null=True)
    city = models.CharField(max_length=100)
    country = models.CharField(max_length=100)
    credit_limit_usd = models.DecimalField(max_digits=12, decimal_places=2, default=500000.00)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'aircargo_partners'
        ordering = ['company_name']

    def __str__(self):
        return f"{self.company_name} ({self.partner_type})"


class AircargoEnquiry(BaseModel):
    """Air freight rate inquiry and commercial quotation request."""
    SERVICE_LEVEL_CHOICES = (
        ('EXPRESS', 'Time-Critical Express (Next Flight Out)'),
        ('STANDARD', 'Standard Air Freight (1-3 Days)'),
        ('DEFERRED', 'Deferred Economy Consolidation (4-6 Days)'),
        ('CHARTER', 'Full / Part Aircraft Charter'),
    )
    STATUS_CHOICES = (
        ('DRAFT', 'Draft Inquiry'),
        ('SUBMITTED', 'Submitted for Airline Quoting'),
        ('QUOTED', 'Commercial Quote Issued'),
        ('CONVERTED', 'Converted to Air Booking'),
        ('EXPIRED', 'Expired'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='aircargo_enquiries', null=True, blank=True)
    enquiry_number = models.CharField(max_length=50, unique=True, db_index=True)
    customer = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='aircargo_enquiries')
    origin_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='origin_enquiries')
    destination_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='destination_enquiries')
    cargo_ready_date = models.DateField()
    target_flight_date = models.DateField()
    service_level = models.CharField(max_length=30, choices=SERVICE_LEVEL_CHOICES, default='STANDARD')
    commodity_summary = models.CharField(max_length=255)
    pieces = models.PositiveIntegerField(default=1)
    gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    volumetric_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    chargeable_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    special_handling_codes = models.CharField(max_length=100, blank=True, null=True)  # e.g., PER, DGR, VAL, PIL
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='DRAFT')

    class Meta:
        db_table = 'aircargo_enquiries'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.enquiry_number} | {self.origin_station.iata_code} -> {self.destination_station.iata_code}"


class AircargoQuotation(BaseModel):
    """Airline rate option, margin calculation, and customer quotation."""
    enquiry = models.ForeignKey(AircargoEnquiry, on_delete=models.CASCADE, related_name='quotations')
    quotation_number = models.CharField(max_length=50, unique=True, db_index=True)
    quote_version = models.PositiveIntegerField(default=1)
    airline = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='aircargo_quotes')
    routing_summary = models.CharField(max_length=200)  # e.g., FRA-DXB-SIN via EK046/EK354
    chargeable_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    rate_per_kg_usd = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    air_freight_charge_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    fuel_surcharge_usd = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    security_surcharge_usd = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    handling_charge_usd = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    total_amount_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    validity_end_date = models.DateField()
    transit_time_hours = models.PositiveIntegerField(default=24)
    approval_status = models.CharField(max_length=30, default='APPROVED')

    class Meta:
        db_table = 'aircargo_quotations'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.quotation_number} (v{self.quote_version}) - ${self.total_amount_usd}"


class AircargoBooking(BaseModel):
    """Master Air Cargo Booking order managing space allocation and flight execution."""
    BOOKING_TYPE_CHOICES = (
        ('DIRECT', 'Direct Master AWB Booking'),
        ('CONSOLIDATION', 'Consolidation Master (Co-load)'),
        ('BACK_TO_BACK', 'Back-to-Back Direct AWB'),
        ('SPLIT', 'Split Shipment over Multiple Flights'),
        ('INTERLINE', 'Interline Carrier Connecting Flight'),
    )
    STATUS_CHOICES = (
        ('DRAFT', 'Booking Drafted'),
        ('SUBMITTED_TO_AIRLINE', 'Submitted to Airline / Space Requested'),
        ('PENDING_AIRLINE_RESPONSE', 'Pending Airline Confirmation'),
        ('PROVISIONALLY_HELD', 'Space Held by Carrier Allotment'),
        ('CONFIRMED', 'Space Authoritatively Confirmed'),
        ('PARTIALLY_CONFIRMED', 'Partially Confirmed (Pieces/Weight Split)'),
        ('WAITLISTED', 'Waitlisted on Requested Flight'),
        ('REJECTED', 'Airline Space Rejected'),
        ('READY_FOR_CARRIAGE', 'Cargo Accepted & Ready for Carriage'),
        ('DEPARTED', 'Cargo Departed on Flight'),
        ('ARRIVED', 'Flight Arrived at Destination Hub'),
        ('DELIVERED', 'Cargo Released & Delivered'),
        ('CANCELLED', 'Booking Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='aircargo_bookings', null=True, blank=True)
    booking_reference = models.CharField(max_length=50, unique=True, db_index=True)
    enquiry = models.ForeignKey(AircargoEnquiry, on_delete=models.SET_NULL, null=True, blank=True, related_name='bookings')
    quotation = models.ForeignKey(AircargoQuotation, on_delete=models.SET_NULL, null=True, blank=True, related_name='bookings')
    customer = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='client_bookings')
    shipper = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='shipper_bookings')
    consignee = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='consignee_bookings')
    airline = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='airline_bookings')
    origin_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='booking_origins')
    destination_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='booking_destinations')
    booking_type = models.CharField(max_length=30, choices=BOOKING_TYPE_CHOICES, default='DIRECT')
    service_level = models.CharField(max_length=30, default='STANDARD')
    booking_priority = models.CharField(max_length=30, default='STANDARD')
    target_flight_date = models.DateField()
    total_pieces = models.PositiveIntegerField(default=1)
    gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    volumetric_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    chargeable_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    commodity_summary = models.CharField(max_length=255)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='DRAFT')
    special_handling_codes = models.CharField(max_length=100, blank=True, null=True)
    is_temperature_controlled = models.BooleanField(default=False)
    target_temp_c = models.CharField(max_length=30, blank=True, null=True)
    is_dangerous_goods = models.BooleanField(default=False)
    airline_allotment_ref = models.CharField(max_length=100, blank=True, null=True)
    space_confirmation_source = models.CharField(max_length=100, blank=True, null=True)  # e.g., "LH Cargo API (e-Booking)", "IATA Cargo-XML FFR"
    confirmed_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = 'aircargo_bookings'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.booking_reference} | {self.origin_station.iata_code} -> {self.destination_station.iata_code} ({self.status})"


class AircargoCargoLine(BaseModel):
    """Detailed packaging pieces, dimensions, and volumetric calculations."""
    booking = models.ForeignKey(AircargoBooking, on_delete=models.CASCADE, related_name='cargo_lines')
    line_number = models.PositiveIntegerField(default=1)
    package_type = models.CharField(max_length=50, default='CARTON')  # CARTON, WOODEN_CRATE, DRUM, PALLET, ENVIROTAINER
    piece_count = models.PositiveIntegerField(default=1)
    length_cm = models.DecimalField(max_digits=8, decimal_places=2, default=100.00)
    width_cm = models.DecimalField(max_digits=8, decimal_places=2, default=80.00)
    height_cm = models.DecimalField(max_digits=8, decimal_places=2, default=120.00)
    gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=150.00)
    volumetric_divisor = models.PositiveIntegerField(default=6000)  # Standard IATA 6000 cm3/kg
    volume_cbm = models.DecimalField(max_digits=8, decimal_places=3, default=0.960)
    volumetric_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=160.00)
    chargeable_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=160.00)
    hs_code = models.CharField(max_length=20, blank=True, null=True)
    is_stackable = models.BooleanField(default=True)
    is_fragile = models.BooleanField(default=False)

    class Meta:
        db_table = 'aircargo_cargo_lines'
        ordering = ['line_number']

    def __str__(self):
        return f"Line {self.line_number}: {self.piece_count}x {self.package_type} ({self.chargeable_weight_kg} kg chg)"


class AircargoFlightSchedule(BaseModel):
    """Airline flight schedules, routing, aircraft types, and cutoff milestones."""
    airline = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='flight_schedules')
    flight_number = models.CharField(max_length=20, db_index=True)  # e.g., EK0047, LH8220
    origin_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='departing_flights')
    destination_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='arriving_flights')
    operating_carrier = models.CharField(max_length=100)
    aircraft_type = models.CharField(max_length=50, default='B777F')  # B777F, A330-200F, B747-8F, B787-9
    scheduled_departure = models.DateTimeField()
    scheduled_arrival = models.DateTimeField()
    transit_stops_count = models.PositiveIntegerField(default=0)
    transit_route = models.CharField(max_length=150, blank=True, null=True)
    cargo_capacity_kg = models.DecimalField(max_digits=10, decimal_places=2, default=45000.00)
    allotted_capacity_kg = models.DecimalField(max_digits=10, decimal_places=2, default=15000.00)
    booking_cutoff_hours = models.PositiveIntegerField(default=12)
    acceptance_cutoff_hours = models.PositiveIntegerField(default=6)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'aircargo_schedules'
        ordering = ['scheduled_departure']

    def __str__(self):
        return f"{self.flight_number} | {self.origin_station.iata_code} -> {self.destination_station.iata_code}"


class AircargoCapacityAllotment(BaseModel):
    """Airline allotment contracts, block space agreements (BSA), and quotas."""
    airline = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='capacity_allotments')
    station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='capacity_allotments')
    allotment_code = models.CharField(max_length=50, unique=True)
    trade_lane = models.CharField(max_length=100)  # e.g., "FRA -> DXB Daily Maindeck"
    agreed_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=10000.00)
    used_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    available_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=10000.00)
    validity_start = models.DateField()
    validity_end = models.DateField()
    status = models.CharField(max_length=30, default='ACTIVE')

    class Meta:
        db_table = 'aircargo_capacity_allotments'
        ordering = ['validity_start']

    def __str__(self):
        return f"{self.allotment_code} ({self.trade_lane}) - {self.available_weight_kg} kg remaining"


class AircargoMawb(BaseModel):
    """Master Air Waybill (MAWB) conforming to IATA numbering & Modulo-7 check digit."""
    DOCUMENT_STATUS_CHOICES = (
        ('DRAFT', 'Draft MAWB'),
        ('VERIFIED', 'Weight & Charges Verified'),
        ('ISSUED', 'Authoritatively Issued / e-AWB'),
        ('MANIFESTED', 'Allocated to Flight Manifest'),
        ('AMENDED', 'Amended Post-Issuance'),
        ('VOIDED', 'Voided'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='aircargo_mawbs', null=True, blank=True)
    airline = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='issued_mawbs')
    mawb_number = models.CharField(max_length=12, unique=True, db_index=True)  # e.g., 176-92817264
    shipper = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='mawb_shippers')
    consignee = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='mawb_consignees')
    origin_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='mawb_origins')
    destination_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='mawb_destinations')
    issuing_agent_name = models.CharField(max_length=150, default='GlobSuite Air Cargo Logistics')
    issuing_agent_iata = models.CharField(max_length=20, default='07-4-1234')
    accounting_info = models.CharField(max_length=255, blank=True, null=True)
    flight_number = models.CharField(max_length=20)
    flight_date = models.DateField()
    pieces = models.PositiveIntegerField(default=1)
    gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    chargeable_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    nature_and_quantity_of_goods = models.TextField()
    rate_charge_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    prepaid_collect = models.CharField(max_length=10, default='PREPAID')
    document_status = models.CharField(max_length=30, choices=DOCUMENT_STATUS_CHOICES, default='DRAFT')
    is_e_awb = models.BooleanField(default=True)
    issued_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = 'aircargo_mawb'
        ordering = ['-created_at']

    def __str__(self):
        return f"MAWB {self.mawb_number} ({self.document_status})"


class AircargoHawb(BaseModel):
    """House Air Waybill (HAWB) for consolidation items."""
    mawb = models.ForeignKey(AircargoMawb, on_delete=models.CASCADE, related_name='hawbs')
    hawb_number = models.CharField(max_length=50, unique=True, db_index=True)
    booking = models.ForeignKey(AircargoBooking, on_delete=models.SET_NULL, null=True, blank=True, related_name='hawbs')
    shipper = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='hawb_shippers')
    consignee = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='hawb_consignees')
    origin_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='hawb_origins')
    destination_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='hawb_destinations')
    pieces = models.PositiveIntegerField(default=1)
    gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    chargeable_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    nature_of_goods = models.CharField(max_length=255)
    rate_per_kg_usd = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    total_freight_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    document_status = models.CharField(max_length=30, default='ISSUED')

    class Meta:
        db_table = 'aircargo_hawb'
        ordering = ['-created_at']

    def __str__(self):
        return f"HAWB {self.hawb_number} -> MAWB {self.mawb.mawb_number}"


class AircargoWarehouseReceipt(BaseModel):
    """Origin terminal receiving, piece verification, and barcode scanning."""
    receipt_number = models.CharField(max_length=50, unique=True, db_index=True)
    booking = models.ForeignKey(AircargoBooking, on_delete=models.CASCADE, related_name='warehouse_receipts')
    receiving_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='cargo_receipts')
    received_pieces = models.PositiveIntegerField(default=1)
    received_gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    warehouse_location_bin = models.CharField(max_length=50, default='STAGE-A-01')
    has_discrepancy = models.BooleanField(default=False)
    discrepancy_details = models.TextField(blank=True, null=True)
    cargo_condition = models.CharField(max_length=30, default='SOUND')  # SOUND, DAMAGED, WET, REPACKED
    barcode_scanned_tag = models.CharField(max_length=100, blank=True, null=True)
    received_at = models.DateTimeField(auto_now_add=True)
    inspector_name = models.CharField(max_length=150, default='Origin Ramp Lead')

    class Meta:
        db_table = 'aircargo_warehouse_receipts'
        ordering = ['-received_at']

    def __str__(self):
        return f"{self.receipt_number} ({self.received_pieces} pcs @ {self.receiving_station.iata_code})"


class AircargoScreening(BaseModel):
    """Aviation security screening audit, method applied, and clearance confirmation."""
    SCREENING_METHOD_CHOICES = (
        ('X_RAY_DUAL_VIEW', 'X-Ray Dual-View Inspection'),
        ('EXPLOSIVE_TRACE_DETECTION', 'Explosive Trace Detection (ETD Swab)'),
        ('CANINE_DETECTION', 'Free Running Explosive Detection Canine (EDD)'),
        ('PHYSICAL_INSPECTION', 'Physical Hand Search / Inspection'),
        ('KNOWN_CONSIGNOR', 'Known Consignor Validated Chain'),
    )
    RESULT_CHOICES = (
        ('CLEARED', 'Security Screened & Cleared (SPX)'),
        ('SECURITY_HOLD', 'Security Hold / Suspicious Item'),
        ('REJECTED', 'Screening Failed / Rejected'),
        ('RESCREEN_REQUIRED', 'Re-Screening Required'),
    )

    screening_reference = models.CharField(max_length=50, unique=True, db_index=True)
    booking = models.ForeignKey(AircargoBooking, on_delete=models.CASCADE, related_name='screenings')
    mawb = models.ForeignKey(AircargoMawb, on_delete=models.SET_NULL, null=True, blank=True, related_name='screenings')
    screening_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='screenings')
    screening_method = models.CharField(max_length=50, choices=SCREENING_METHOD_CHOICES, default='X_RAY_DUAL_VIEW')
    screening_result = models.CharField(max_length=30, choices=RESULT_CHOICES, default='CLEARED')
    screening_officer_id = models.CharField(max_length=50)
    screening_officer_name = models.CharField(max_length=150)
    authority_certificate_number = models.CharField(max_length=100)
    screened_at = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'aircargo_screenings'
        ordering = ['-screened_at']

    def __str__(self):
        return f"{self.screening_reference} - {self.screening_result} ({self.screening_method})"


class AircargoDangerousGoods(BaseModel):
    """Dangerous Goods (DGR) declarations, UN codes, packing instructions, and compliance reviews."""
    declaration_reference = models.CharField(max_length=50, unique=True, db_index=True)
    booking = models.ForeignKey(AircargoBooking, on_delete=models.CASCADE, related_name='dg_declarations')
    un_number = models.CharField(max_length=10)  # e.g., UN3481, UN1845, UN1263
    proper_shipping_name = models.CharField(max_length=200)
    dg_class_division = models.CharField(max_length=50)  # e.g., Class 9, Class 3, Class 6.2
    subsidiary_risk = models.CharField(max_length=50, blank=True, null=True)
    packing_group = models.CharField(max_length=5, blank=True, null=True)  # I, II, III
    packing_instruction = models.CharField(max_length=20)  # e.g., PI965, PI954
    net_quantity = models.CharField(max_length=50)
    package_type = models.CharField(max_length=50)
    emergency_contact_phone = models.CharField(max_length=50)
    review_status = models.CharField(max_length=40, default='PENDING_COMPLIANCE_REVIEW')
    reviewed_by = models.CharField(max_length=150, blank=True, null=True)
    reviewed_at = models.DateTimeField(blank=True, null=True)
    compliance_notes = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'aircargo_dangerous_goods'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.declaration_reference} | {self.un_number} - {self.proper_shipping_name} ({self.review_status})"


class AircargoUld(BaseModel):
    """Unit Load Device (ULD) tracking, pallet/container build-up status, and tare weights."""
    uld_number = models.CharField(max_length=20, unique=True, db_index=True)  # e.g., PMC12488EK, AKE22019LH
    uld_type = models.CharField(max_length=20)  # PMC, AKE, PAG, ALF, RAP_COOL
    airline = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='ulds')
    station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='station_ulds')
    tare_weight_kg = models.DecimalField(max_digits=8, decimal_places=2, default=110.00)
    max_gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=6800.00)
    current_gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    position_code = models.CharField(max_length=20, blank=True, null=True)  # e.g., FWD-11R, AFT-22L
    contour_type = models.CharField(max_length=20, default='STANDARD')
    build_up_status = models.CharField(max_length=30, default='EMPTY')  # EMPTY, IN_BUILD_UP, COMPLETED_AND_NETTED, LOADED_ON_AIRCRAFT
    last_inspected_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = 'aircargo_ulds'
        ordering = ['uld_number']

    def __str__(self):
        return f"{self.uld_number} ({self.uld_type}) - {self.build_up_status}"


class AircargoManifest(BaseModel):
    """Cargo flight manifest, pieces/weight reconciliation, and departure verification."""
    manifest_number = models.CharField(max_length=50, unique=True, db_index=True)
    flight_schedule = models.ForeignKey(AircargoFlightSchedule, on_delete=models.CASCADE, related_name='manifests')
    flight_date = models.DateField()
    departure_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='departing_manifests')
    arrival_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='arriving_manifests')
    total_mawb_count = models.PositiveIntegerField(default=1)
    total_pieces_manifested = models.PositiveIntegerField(default=1)
    total_weight_manifested_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    is_reconciled = models.BooleanField(default=True)
    reconciliation_variance_kg = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    manifest_status = models.CharField(max_length=30, default='CLOSED')  # DRAFT, CLOSED, LOAD_CONFIRMED, DEPARTED
    manifested_at = models.DateTimeField(auto_now_add=True)
    closed_by = models.CharField(max_length=150, default='Ramp Loadmaster')

    class Meta:
        db_table = 'aircargo_manifests'
        ordering = ['-manifested_at']

    def __str__(self):
        return f"{self.manifest_number} for {self.flight_schedule.flight_number} ({self.manifest_status})"


class AircargoFlightEvent(BaseModel):
    """Flight telemetry, tracking events, delays, offload alerts, and milestone updates."""
    flight_schedule = models.ForeignKey(AircargoFlightSchedule, on_delete=models.CASCADE, related_name='flight_events')
    booking = models.ForeignKey(AircargoBooking, on_delete=models.SET_NULL, null=True, blank=True, related_name='flight_events')
    event_type = models.CharField(max_length=50)  # SCHEDULED, WHEELS_UP_ACTUAL, IN_FLIGHT, TOUCHDOWN_ACTUAL, OFFLOAD_ALERT, DELAY_ALERT
    location_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='station_events')
    event_timestamp = models.DateTimeField(auto_now_add=True)
    scheduled_time = models.DateTimeField()
    actual_time = models.DateTimeField(blank=True, null=True)
    delay_minutes = models.IntegerField(default=0)
    reason_code = models.CharField(max_length=50, blank=True, null=True)
    source_system = models.CharField(max_length=100, default='ACARS_SATELLITE')
    remarks = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'aircargo_flight_events'
        ordering = ['-event_timestamp']

    def __str__(self):
        return f"{self.event_type} @ {self.location_station.iata_code} (+{self.delay_minutes}m)"


class AircargoCustomsDeclaration(BaseModel):
    """Airport customs declarations, import/export release notes, and regulatory inspections."""
    declaration_reference = models.CharField(max_length=50, unique=True, db_index=True)
    booking = models.ForeignKey(AircargoBooking, on_delete=models.CASCADE, related_name='customs_declarations')
    mawb = models.ForeignKey(AircargoMawb, on_delete=models.SET_NULL, null=True, blank=True, related_name='customs_declarations')
    station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='customs_declarations')
    declaration_type = models.CharField(max_length=50, default='EXPORT_DECLARATION')
    customs_broker = models.ForeignKey(AircargoPartner, on_delete=models.CASCADE, related_name='customs_declarations')
    customs_office_name = models.CharField(max_length=150)
    customs_status = models.CharField(max_length=40, default='RELEASED_FOR_FLIGHT')  # SUBMITTED, PHYSICAL_EXAM, HOLD, RELEASED_FOR_FLIGHT
    hold_reason = models.CharField(max_length=255, blank=True, null=True)
    cleared_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = 'aircargo_customs_declarations'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.declaration_reference} ({self.customs_status})"


class AircargoDeliveryPod(BaseModel):
    """Airport-to-door delivery order, proof of delivery (ePOD), signature and photo capture."""
    pod_reference = models.CharField(max_length=50, unique=True, db_index=True)
    booking = models.ForeignKey(AircargoBooking, on_delete=models.CASCADE, related_name='delivery_pods')
    hawb = models.ForeignKey(AircargoHawb, on_delete=models.SET_NULL, null=True, blank=True, related_name='delivery_pods')
    delivery_station = models.ForeignKey(AircargoStation, on_delete=models.CASCADE, related_name='deliveries')
    recipient_name = models.CharField(max_length=150)
    recipient_id_passport = models.CharField(max_length=50, blank=True, null=True)
    signature_data = models.TextField(blank=True, null=True)
    delivered_pieces = models.PositiveIntegerField(default=1)
    delivered_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    delivery_status = models.CharField(max_length=30, default='DELIVERED_CLEAN')
    delivery_lat = models.DecimalField(max_digits=9, decimal_places=6, default=0.000000)
    delivery_lng = models.DecimalField(max_digits=9, decimal_places=6, default=0.000000)
    delivered_at = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'aircargo_delivery_pods'
        ordering = ['-delivered_at']

    def __str__(self):
        return f"{self.pod_reference} - {self.recipient_name} ({self.delivery_status})"


class AircargoIrregularity(BaseModel):
    """Air cargo offload, delay, damage, short landed, temperature excursion and claims."""
    case_number = models.CharField(max_length=50, unique=True, db_index=True)
    booking = models.ForeignKey(AircargoBooking, on_delete=models.CASCADE, related_name='irregularities')
    mawb = models.ForeignKey(AircargoMawb, on_delete=models.SET_NULL, null=True, blank=True, related_name='irregularities')
    irregularity_type = models.CharField(max_length=50)  # CARGO_OFFLOAD, FLIGHT_DELAY, DAMAGE_IN_TRANSIT, SHORT_LANDED, TEMPERATURE_EXCURSION
    severity = models.CharField(max_length=20, default='MEDIUM')  # LOW, MEDIUM, HIGH, CRITICAL
    affected_pieces = models.PositiveIntegerField(default=1)
    affected_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    root_cause = models.CharField(max_length=255, blank=True, null=True)
    corrective_action_plan = models.TextField(blank=True, null=True)
    carrier_claim_lodged = models.BooleanField(default=False)
    claimed_amount_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    settled_amount_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    case_status = models.CharField(max_length=30, default='OPEN')

    class Meta:
        db_table = 'aircargo_irregularities'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.case_number}: {self.irregularity_type} ({self.case_status})"


class AircargoChargeLine(BaseModel):
    """Air freight buy/sell rating lines, fuel surcharges, handling fees, and profitability."""
    booking = models.ForeignKey(AircargoBooking, on_delete=models.CASCADE, related_name='charge_lines')
    charge_type = models.CharField(max_length=50)  # AIR_FREIGHT, FUEL_SURCHARGE, SECURITY_SURCHARGE, SCREENING_FEE, ULD_HANDLING
    rate_per_unit_usd = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    unit_type = models.CharField(max_length=20, default='PER_KG')  # PER_KG, FLAT_FEE, PER_PIECE, PER_ULD
    buy_amount_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    sell_amount_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    margin_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    is_prepaid = models.BooleanField(default=True)

    class Meta:
        db_table = 'aircargo_charge_lines'
        ordering = ['id']

    def __str__(self):
        return f"{self.charge_type}: Buy ${self.buy_amount_usd} / Sell ${self.sell_amount_usd}"


class AircargoDocument(BaseModel):
    """Digital air freight document vault (MAWB, HAWB, SLI, DG Decs, PODs)."""
    document_code = models.CharField(max_length=50, unique=True, db_index=True)
    booking = models.ForeignKey(AircargoBooking, on_delete=models.CASCADE, related_name='documents')
    document_type = models.CharField(max_length=50)  # MAWB, HAWB, SHIPPER_LETTER_OF_INSTRUCTION, DANGEROUS_GOODS_DECLARATION, POD
    title = models.CharField(max_length=255)
    file_url = models.CharField(max_length=500, blank=True, null=True)
    version = models.PositiveIntegerField(default=1)
    verification_status = models.CharField(max_length=30, default='VERIFIED')
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'aircargo_documents'
        ordering = ['-uploaded_at']

    def __str__(self):
        return f"{self.document_code}: {self.title} ({self.document_type})"

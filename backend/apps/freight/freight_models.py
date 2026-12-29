from decimal import Decimal
from django.db import models
from django.utils import timezone
from common.models import BaseModel


class FreightPartner(BaseModel):
    """Shippers, consignees, agents, shipping lines, airlines, co-loaders, customs brokers."""
    PARTNER_TYPE_CHOICES = (
        ('CUSTOMER', 'Customer / Shipper / Consignee'),
        ('OVERSEAS_AGENT', 'Overseas Destination/Origin Agent'),
        ('SHIPPING_LINE', 'Ocean Shipping Line / Carrier'),
        ('AIRLINE', 'Commercial Cargo Airline'),
        ('CO_LOADER', 'NVOCC / Co-Loader Master'),
        ('TRANSPORTER', 'Road Haulier / Trucking Partner'),
        ('CUSTOMS_BROKER', 'Customs Clearance Agent / Broker'),
        ('RAIL_OPERATOR', 'Rail Freight Operator'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_partners', null=True, blank=True)
    partner_code = models.CharField(max_length=50, unique=True, db_index=True)
    company_name = models.CharField(max_length=255)
    partner_type = models.CharField(max_length=50, choices=PARTNER_TYPE_CHOICES, default='CUSTOMER')
    contact_name = models.CharField(max_length=150, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    phone = models.CharField(max_length=50, blank=True, null=True)
    country = models.CharField(max_length=100, default='Germany')
    city = models.CharField(max_length=100)
    address = models.CharField(max_length=255, blank=True, null=True)
    tax_vat_number = models.CharField(max_length=50, blank=True, null=True)
    credit_limit = models.DecimalField(max_digits=12, decimal_places=2, default=50000.00)
    payment_terms_days = models.PositiveIntegerField(default=30)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'freight_partners'
        ordering = ['company_name']

    def __str__(self):
        return f"{self.partner_code} - {self.company_name} ({self.partner_type})"


class FreightEnquiry(BaseModel):
    """Customer enquiry, request for quotation (RFQ), or tender lead."""
    MODE_CHOICES = (
        ('OCEAN', 'Ocean Freight (FCL/LCL)'),
        ('AIR', 'Air Freight (Direct/Consol)'),
        ('ROAD', 'Road Freight (FTL/LTL)'),
        ('RAIL', 'Rail Freight'),
        ('COURIER', 'Courier / Express Parcel'),
        ('MULTIMODAL', 'Multimodal / Intermodal'),
    )
    STATUS_CHOICES = (
        ('NEW', 'New Enquiry Captured'),
        ('PRICING_PENDING', 'Carrier Buy-Rates Sourced'),
        ('QUOTED', 'Official Quotation Dispatched'),
        ('ACCEPTED', 'Customer Accepted (Convert to Booking)'),
        ('REJECTED', 'Lost / Rejected by Customer'),
        ('EXPIRED', 'Validity Expired'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_enquiries', null=True, blank=True)
    enquiry_number = models.CharField(max_length=50, unique=True, db_index=True)
    customer = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='enquiries')
    mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='OCEAN')
    origin_country = models.CharField(max_length=100, default='Germany')
    origin_port = models.CharField(max_length=100)  # e.g., DEHAM (Hamburg) / FRA (Frankfurt)
    destination_country = models.CharField(max_length=100, default='United States')
    destination_port = models.CharField(max_length=100)  # e.g., USNYC (New York) / JFK
    cargo_ready_date = models.DateField()
    incoterms = models.CharField(max_length=10, default='FOB')  # FOB, CIF, DDP, EXW, FCA
    commodity_description = models.CharField(max_length=255)
    hs_code = models.CharField(max_length=20, blank=True, null=True)
    gross_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    chargeable_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    volume_cbm = models.DecimalField(max_digits=10, decimal_places=3, default=0.000)
    total_packages = models.PositiveIntegerField(default=1)
    is_dangerous_goods = models.BooleanField(default=False)
    dg_class = models.CharField(max_length=20, blank=True, null=True)
    is_temperature_controlled = models.BooleanField(default=False)
    target_temperature_c = models.CharField(max_length=30, blank=True, null=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='NEW')
    assigned_sales_rep = models.CharField(max_length=150, blank=True, null=True)

    class Meta:
        db_table = 'freight_enquiries'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.enquiry_number} | {self.origin_port} -> {self.destination_port} ({self.mode})"


class FreightQuotation(BaseModel):
    """Commercial freight quotation with buy/sell costs, margins, and validity."""
    STATUS_CHOICES = (
        ('DRAFT', 'Draft Calculation'),
        ('PENDING_APPROVAL', 'Pending Low Margin Approval'),
        ('ISSUED', 'Dispatched to Customer'),
        ('ACCEPTED', 'Customer Approved'),
        ('REJECTED', 'Declined by Customer'),
        ('EXPIRED', 'Validity Expired'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_quotations', null=True, blank=True)
    quote_number = models.CharField(max_length=50, unique=True, db_index=True)
    enquiry = models.ForeignKey(FreightEnquiry, on_delete=models.CASCADE, related_name='quotations')
    customer = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='quotations')
    validity_start = models.DateField()
    validity_end = models.DateField()
    currency = models.CharField(max_length=10, default='USD')
    total_buy_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_sell_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    margin_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    margin_percent = models.DecimalField(max_digits=5, decimal_places=2, default=15.00)
    estimated_transit_days = models.PositiveIntegerField(default=18)
    terms_and_conditions = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='DRAFT')
    approved_by = models.CharField(max_length=150, blank=True, null=True)

    class Meta:
        db_table = 'freight_quotations'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.quote_number} | {self.customer.company_name} - {self.total_sell_amount} {self.currency}"


class FreightQuotationLine(BaseModel):
    """Individual rate lines in a quotation (Freight, BAF, THC, Customs, Haulage)."""
    quotation = models.ForeignKey(FreightQuotation, on_delete=models.CASCADE, related_name='lines')
    charge_name = models.CharField(max_length=100)
    charge_category = models.CharField(max_length=50, default='BASE_FREIGHT')
    unit_basis = models.CharField(max_length=30, default='PER_CONTAINER')  # PER_CONTAINER, PER_KG, PER_CBM, FLAT
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=1.00)
    buy_unit_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    sell_unit_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    total_buy = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_sell = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)

    class Meta:
        db_table = 'freight_quotation_lines'

    def __str__(self):
        return f"{self.charge_name} ({self.total_sell})"


class FreightRateCard(BaseModel):
    """Carrier procurement tariff or agreed customer contract rate card."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_rate_cards', null=True, blank=True)
    rate_card_code = models.CharField(max_length=50, unique=True, db_index=True)
    carrier = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='rate_cards')
    mode = models.CharField(max_length=20, default='OCEAN')
    origin_port = models.CharField(max_length=100)
    destination_port = models.CharField(max_length=100)
    effective_from = models.DateField()
    effective_to = models.DateField()
    currency = models.CharField(max_length=10, default='USD')
    transit_time_days = models.PositiveIntegerField(default=15)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'freight_rate_cards'

    def __str__(self):
        return f"{self.rate_card_code} | {self.origin_port} -> {self.destination_port} ({self.carrier.company_name})"


class FreightTariffRate(BaseModel):
    """Detailed tier rate break under a rate card."""
    rate_card = models.ForeignKey(FreightRateCard, on_delete=models.CASCADE, related_name='tariff_rates')
    equipment_or_weight_break = models.CharField(max_length=50)  # e.g., 20GP, 40HC, +100KG, +500KG, MIN_CHARGE
    buy_rate = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    sell_rate = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    unit = models.CharField(max_length=20, default='PER_UNIT')

    class Meta:
        db_table = 'freight_tariff_rates'

    def __str__(self):
        return f"{self.equipment_or_weight_break}: Buy {self.buy_rate} / Sell {self.sell_rate}"


class FreightBooking(BaseModel):
    """Carrier space booking confirmation."""
    STATUS_CHOICES = (
        ('REQUESTED', 'Carrier Space Requested'),
        ('CONFIRMED', 'Carrier Space Confirmed'),
        ('REJECTED', 'Space Shortage / Rejected'),
        ('AMENDED', 'Booking Amended / Rolled'),
        ('CANCELLED', 'Cancelled by Customer'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_bookings', null=True, blank=True)
    booking_number = models.CharField(max_length=50, unique=True, db_index=True)
    enquiry = models.ForeignKey(FreightEnquiry, on_delete=models.SET_NULL, null=True, blank=True, related_name='bookings')
    quotation = models.ForeignKey(FreightQuotation, on_delete=models.SET_NULL, null=True, blank=True, related_name='bookings')
    customer = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='customer_bookings')
    carrier = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='carrier_bookings')
    carrier_booking_reference = models.CharField(max_length=100, blank=True, null=True)
    mode = models.CharField(max_length=20, default='OCEAN')
    vessel_or_flight = models.CharField(max_length=100)
    voyage_or_flight_number = models.CharField(max_length=50)
    cargo_cut_off_date = models.DateTimeField(blank=True, null=True)
    doc_si_cut_off_date = models.DateTimeField(blank=True, null=True)
    vgm_cut_off_date = models.DateTimeField(blank=True, null=True)
    equipment_quantity = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='CONFIRMED')

    class Meta:
        db_table = 'freight_bookings'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.booking_number} (Carrier Ref: {self.carrier_booking_reference})"


class FreightMasterJob(BaseModel):
    """Central Master Shipment / Operational Job File."""
    MODE_CHOICES = (
        ('OCEAN', 'Ocean Freight'),
        ('AIR', 'Air Freight'),
        ('ROAD', 'Road Freight'),
        ('RAIL', 'Rail Freight'),
        ('MULTIMODAL', 'Multimodal'),
    )
    DIRECTION_CHOICES = (
        ('EXPORT', 'Export Forwarding'),
        ('IMPORT', 'Import Clearance & Forwarding'),
        ('CROSS_TRADE', 'Cross-Trade / Triangle Freight'),
        ('DOMESTIC', 'Domestic Linehaul'),
    )
    STATUS_CHOICES = (
        ('OPEN', 'Job Opened / In Process'),
        ('CARGO_RECEIVED', 'Cargo Received at Origin CFS'),
        ('CUSTOMS_EXPORT', 'Export Customs Cleared'),
        ('DEPARTED', 'Vessel / Flight Departed'),
        ('IN_TRANSIT', 'Linehaul In Transit'),
        ('ARRIVED', 'Arrived at Destination Port'),
        ('CUSTOMS_CLEARED', 'Import Customs Released'),
        ('DELIVERED', 'Delivered / ePOD Received'),
        ('FINANCIALLY_CLOSED', 'Invoiced & Financially Closed'),
        ('ON_HOLD', 'Job Suspended / On Hold'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_master_jobs', null=True, blank=True)
    job_number = models.CharField(max_length=50, unique=True, db_index=True)
    booking = models.ForeignKey(FreightBooking, on_delete=models.SET_NULL, null=True, blank=True, related_name='master_jobs')
    mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='OCEAN')
    direction = models.CharField(max_length=20, choices=DIRECTION_CHOICES, default='EXPORT')
    master_document_number = models.CharField(max_length=100, db_index=True)  # MBL number or MAWB number
    carrier = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='carrier_master_jobs')
    origin_country = models.CharField(max_length=100, default='Germany')
    origin_port = models.CharField(max_length=100)
    destination_country = models.CharField(max_length=100, default='United States')
    destination_port = models.CharField(max_length=100)
    planned_departure = models.DateTimeField()
    actual_departure = models.DateTimeField(blank=True, null=True)
    planned_arrival = models.DateTimeField()
    actual_arrival = models.DateTimeField(blank=True, null=True)
    total_teu = models.DecimalField(max_digits=6, decimal_places=2, default=1.00)
    total_gross_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_chargeable_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_volume_cbm = models.DecimalField(max_digits=10, decimal_places=3, default=0.000)
    total_packages_count = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='OPEN')
    financial_status = models.CharField(max_length=30, default='PENDING_INVOICE')
    currency = models.CharField(max_length=10, default='USD')
    total_estimated_revenue = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_estimated_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_actual_revenue = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_actual_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    operational_notes = models.TextField(blank=True, null=True)
    branch_code = models.CharField(max_length=40, default='DEHAM-HQ', db_index=True)
    idempotency_key = models.CharField(max_length=80, blank=True, default='', db_index=True)
    is_deleted = models.BooleanField(default=False, db_index=True)
    archive_reason_code = models.CharField(max_length=60, blank=True, default='')
    archive_notes = models.TextField(blank=True, default='')
    last_edit_reason = models.CharField(max_length=255, blank=True, default='')

    class Meta:
        db_table = 'freight_master_jobs'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.job_number} | {self.master_document_number} ({self.origin_port} -> {self.destination_port})"


class FreightHouseShipment(BaseModel):
    """House Bill of Lading (HBL) or House Air Waybill (HAWB) under a Master Job."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_house_shipments', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='house_shipments')
    house_number = models.CharField(max_length=50, unique=True, db_index=True)
    house_document_number = models.CharField(max_length=100, db_index=True)  # e.g., HBL-88291 / HAWB-99120
    shipper = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='shipper_houses')
    consignee = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='consignee_houses')
    notify_party = models.ForeignKey(FreightPartner, on_delete=models.SET_NULL, null=True, blank=True, related_name='notify_houses')
    commodity = models.CharField(max_length=255)
    hs_code = models.CharField(max_length=20, blank=True, null=True)
    packages_count = models.PositiveIntegerField(default=1)
    package_type = models.CharField(max_length=50, default='PALLETS')
    gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    chargeable_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    volume_cbm = models.DecimalField(max_digits=10, decimal_places=3, default=0.000)
    declared_cargo_value = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    incoterm = models.CharField(max_length=10, default='CIF')
    is_pod_received = models.BooleanField(default=False)
    pod_signee = models.CharField(max_length=100, blank=True, null=True)
    pod_timestamp = models.DateTimeField(blank=True, null=True)
    status = models.CharField(max_length=30, default='IN_TRANSIT')

    class Meta:
        db_table = 'freight_house_shipments'
        ordering = ['house_number']

    def __str__(self):
        return f"{self.house_number} ({self.house_document_number})"


class FreightCargoLine(BaseModel):
    """Detailed physical cargo piece dimensions, weights, and packaging."""
    house_shipment = models.ForeignKey(FreightHouseShipment, on_delete=models.CASCADE, related_name='cargo_lines')
    package_description = models.CharField(max_length=150)
    pieces_count = models.PositiveIntegerField(default=1)
    length_cm = models.DecimalField(max_digits=8, decimal_places=2, default=120.00)
    width_cm = models.DecimalField(max_digits=8, decimal_places=2, default=80.00)
    height_cm = models.DecimalField(max_digits=8, decimal_places=2, default=160.00)
    gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=450.00)
    volume_cbm = models.DecimalField(max_digits=8, decimal_places=3, default=1.536)
    marks_and_numbers = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        db_table = 'freight_cargo_lines'

    def __str__(self):
        return f"{self.pieces_count}x {self.package_description} ({self.gross_weight_kg} kg)"


class FreightContainer(BaseModel):
    """Ocean shipping containers and equipment inventory."""
    CONTAINER_TYPES = (
        ('20GP', '20ft Standard Dry Container'),
        ('40GP', '40ft Standard Dry Container'),
        ('40HC', '40ft High Cube Dry Container'),
        ('45HC', '45ft High Cube Dry Container'),
        ('20RF', '20ft Refrigerated Reefer Container'),
        ('40RF', '40ft High Cube Reefer Container'),
        ('20OT', '20ft Open Top Container'),
        ('40FR', '40ft Flat Rack Container'),
    )

    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='containers')
    container_number = models.CharField(max_length=20, db_index=True)  # e.g., MSCU8821940
    container_type = models.CharField(max_length=20, choices=CONTAINER_TYPES, default='40HC')
    seal_number = models.CharField(max_length=50)
    tare_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=3800.00)
    payload_capacity_kg = models.DecimalField(max_digits=10, decimal_places=2, default=28200.00)
    vgm_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=24500.00)  # Verified Gross Mass
    vgm_method = models.CharField(max_length=20, default='METHOD_1')  # Method 1 (Scale) or Method 2 (Sum)
    vgm_signatory = models.CharField(max_length=100, default='Weighmaster Port Authority')
    gate_in_time = models.DateTimeField(blank=True, null=True)
    loaded_on_board_time = models.DateTimeField(blank=True, null=True)
    discharged_time = models.DateTimeField(blank=True, null=True)
    empty_returned_time = models.DateTimeField(blank=True, null=True)
    status = models.CharField(max_length=30, default='ON_BOARD')

    class Meta:
        db_table = 'freight_containers'

    def __str__(self):
        return f"{self.container_number} ({self.container_type}) - Seal: {self.seal_number}"


class FreightTransportLeg(BaseModel):
    """Multimodal routing legs (pre-carriage, main carriage, on-carriage)."""
    LEG_TYPE_CHOICES = (
        ('PRE_CARRIAGE', 'Pre-Carriage (Origin Road/Barge/Rail)'),
        ('MAIN_CARRIAGE', 'Main Carriage (Ocean / Air Corridors)'),
        ('ON_CARRIAGE', 'On-Carriage (Destination Haulage / Rail)'),
    )

    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='legs')
    leg_sequence = models.PositiveIntegerField(default=1)
    leg_type = models.CharField(max_length=30, choices=LEG_TYPE_CHOICES, default='MAIN_CARRIAGE')
    transport_mode = models.CharField(max_length=20, default='OCEAN')
    origin_location = models.CharField(max_length=100)
    destination_location = models.CharField(max_length=100)
    carrier_name = models.CharField(max_length=150)
    vessel_flight_truck = models.CharField(max_length=100)
    planned_departure = models.DateTimeField()
    actual_departure = models.DateTimeField(blank=True, null=True)
    planned_arrival = models.DateTimeField()
    actual_arrival = models.DateTimeField(blank=True, null=True)
    leg_status = models.CharField(max_length=30, default='SCHEDULED')

    class Meta:
        db_table = 'freight_transport_legs'
        ordering = ['leg_sequence']

    def __str__(self):
        return f"Leg {self.leg_sequence}: {self.origin_location} -> {self.destination_location} ({self.transport_mode})"


class FreightOceanShipment(BaseModel):
    """Deep ocean forwarding metadata."""
    BL_RELEASE_CHOICES = (
        ('ORIGINAL', 'Original Bill of Lading (3/3 Set)'),
        ('SEAWAY_BILL', 'Express Seaway Bill (No Original Req.)'),
        ('TELEX_RELEASE', 'Telex / Surrender Release Authorized'),
    )

    master_job = models.OneToOneField(FreightMasterJob, on_delete=models.CASCADE, related_name='ocean_details')
    vessel_name = models.CharField(max_length=150)
    imo_number = models.CharField(max_length=30, blank=True, null=True)
    voyage_number = models.CharField(max_length=50)
    shipping_line = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='ocean_shipments')
    port_of_loading = models.CharField(max_length=100)
    port_of_discharge = models.CharField(max_length=100)
    transshipment_port = models.CharField(max_length=100, blank=True, null=True)
    bl_release_type = models.CharField(max_length=30, choices=BL_RELEASE_CHOICES, default='SEAWAY_BILL')
    demurrage_free_days = models.PositiveIntegerField(default=14)
    detention_free_days = models.PositiveIntegerField(default=14)
    is_fcl = models.BooleanField(default=True)
    is_shippers_owned = models.BooleanField(default=False)

    class Meta:
        db_table = 'freight_ocean_shipments'

    def __str__(self):
        return f"{self.vessel_name} V.{self.voyage_number} ({self.port_of_loading} to {self.port_of_discharge})"


class FreightAirShipment(BaseModel):
    """Air freight forwarding metadata."""
    master_job = models.OneToOneField(FreightMasterJob, on_delete=models.CASCADE, related_name='air_details')
    airline = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='air_shipments')
    flight_number = models.CharField(max_length=50)
    airport_of_departure = models.CharField(max_length=10)  # IATA e.g. FRA
    airport_of_destination = models.CharField(max_length=10)  # IATA e.g. JFK
    chargeable_divisor = models.PositiveIntegerField(default=6000)  # 1:6000 standard IATA
    screening_status = models.CharField(max_length=50, default='SCREENED_PASSED')  # SPX (Secure Cargo)
    uld_positions_count = models.PositiveIntegerField(default=2)
    is_consolidation = models.BooleanField(default=True)

    class Meta:
        db_table = 'freight_air_shipments'

    def __str__(self):
        return f"{self.airline.company_name} {self.flight_number} ({self.airport_of_departure}-{self.airport_of_destination})"


class FreightRoadRailShipment(BaseModel):
    """Road & rail freight consignment note details."""
    master_job = models.OneToOneField(FreightMasterJob, on_delete=models.CASCADE, related_name='road_rail_details')
    transporter = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='road_rail_shipments')
    cmr_number = models.CharField(max_length=100, blank=True, null=True)
    wagon_number = models.CharField(max_length=100, blank=True, null=True)
    driver_name = models.CharField(max_length=100, blank=True, null=True)
    vehicle_plate = models.CharField(max_length=50, blank=True, null=True)
    border_crossing_point = models.CharField(max_length=100, blank=True, null=True)

    class Meta:
        db_table = 'freight_road_rail_shipments'

    def __str__(self):
        return f"CMR: {self.cmr_number or 'N/A'} | Wagon: {self.wagon_number or 'N/A'}"


class FreightCustomsDeclaration(BaseModel):
    """Customs clearance entry, declarations, permits, and release."""
    DECLARATION_TYPES = (
        ('IMPORT_CLEARANCE', 'Standard Import Declaration'),
        ('EXPORT_DECLARATION', 'Export Customs Declaration (AES)'),
        ('BONDED_TRANSIT', 'Customs Bonded Transit (T1 / TIR)'),
        ('FREE_ZONE', 'Free Trade Zone Entry'),
    )
    STATUS_CHOICES = (
        ('DRAFT', 'Declaration Drafted'),
        ('SUBMITTED', 'Lodged with Customs Authority'),
        ('EXAMINATION', 'Physical / Document Inspection Hold'),
        ('CLEARED', 'Customs Release Order Issued'),
        ('REJECTED', 'Query / Duty Discrepancy Held'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_customs', null=True, blank=True)
    declaration_number = models.CharField(max_length=100, unique=True, db_index=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='customs_declarations')
    house_shipment = models.ForeignKey(FreightHouseShipment, on_delete=models.SET_NULL, null=True, blank=True, related_name='customs_declarations')
    broker = models.ForeignKey(FreightPartner, on_delete=models.SET_NULL, null=True, blank=True, related_name='broker_declarations')
    declaration_type = models.CharField(max_length=40, choices=DECLARATION_TYPES, default='IMPORT_CLEARANCE')
    customs_office = models.CharField(max_length=100)  # e.g., Hamburg Port Customs Office
    hs_code = models.CharField(max_length=20)
    duty_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    tax_vat_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_customs_payable = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    currency = models.CharField(max_length=10, default='EUR')
    sanctions_screening_passed = models.BooleanField(default=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='CLEARED')
    release_date = models.DateTimeField(blank=True, null=True)
    last_edit_reason = models.CharField(max_length=255, blank=True, default='')
    is_deleted = models.BooleanField(default=False, db_index=True)

    class Meta:
        db_table = 'freight_customs_declarations'

    def __str__(self):
        return f"{self.declaration_number} ({self.declaration_type}) - {self.status}"


class FreightDocument(BaseModel):
    """Digital document vault (BL, AWB, Commercial Invoice, Packing List, Certificate of Origin)."""
    DOC_TYPES = (
        ('MBL', 'Master Bill of Lading (Ocean)'),
        ('HBL', 'House Bill of Lading (Ocean)'),
        ('MAWB', 'Master Air Waybill (Air)'),
        ('HAWB', 'House Air Waybill (Air)'),
        ('CMR', 'Road Consignment Note (CMR)'),
        ('COMMERCIAL_INVOICE', 'Commercial Invoice'),
        ('PACKING_LIST', 'Cargo Packing List'),
        ('CERTIFICATE_OF_ORIGIN', 'Certificate of Origin (COO)'),
        ('INSURANCE_CERT', 'Marine Cargo Insurance Policy'),
        ('CUSTOMS_RELEASE', 'Customs Assessment / Out-of-Charge Note'),
        ('DELIVERY_ORDER', 'Ocean Delivery Order (DO)'),
        ('EPOD', 'Electronic Proof of Delivery (ePOD)'),
    )
    STATUS_CHOICES = (
        ('DRAFT', 'Draft Document'),
        ('REVIEW_PENDING', 'Under Review'),
        ('APPROVED', 'Verified & Approved'),
        ('ISSUED', 'Issued to Customer/Agent'),
        ('SURRENDERED', 'Surrendered / Accomplished'),
        ('CANCELLED', 'Void / Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_documents', null=True, blank=True)
    document_code = models.CharField(max_length=50, unique=True, db_index=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='documents')
    house_shipment = models.ForeignKey(FreightHouseShipment, on_delete=models.SET_NULL, null=True, blank=True, related_name='documents')
    document_type = models.CharField(max_length=40, choices=DOC_TYPES, default='HBL')
    document_title = models.CharField(max_length=255)
    file_reference_url = models.CharField(max_length=500, blank=True, null=True)
    version = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='ISSUED')
    is_e_signed = models.BooleanField(default=False)
    signed_by = models.CharField(max_length=120, blank=True, default='')
    signed_at_utc = models.DateTimeField(null=True, blank=True)
    sha256_checksum = models.CharField(max_length=64, blank=True, default='')
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'freight_documents'
        ordering = ['-issued_at']

    def __str__(self):
        return f"{self.document_code} - {self.document_title} ({self.document_type})"


class FreightMilestone(BaseModel):
    """Shipment event milestone tracking."""
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='milestones')
    milestone_code = models.CharField(max_length=50)  # e.g., DEPARTED, ARRIVED, CUSTOMS_RELEASED
    milestone_name = models.CharField(max_length=150)
    planned_at = models.DateTimeField(blank=True, null=True)
    estimated_at = models.DateTimeField(blank=True, null=True)
    actual_at = models.DateTimeField(blank=True, null=True)
    location_name = models.CharField(max_length=100)
    is_completed = models.BooleanField(default=False)
    updated_by = models.CharField(max_length=100, default='Carrier Telemetry Feed')
    event_idempotency_key = models.CharField(max_length=100, blank=True, default='', db_index=True)
    source_feed = models.CharField(max_length=50, default='MANUAL_UI')
    event_time_utc = models.DateTimeField(default=timezone.now)
    ingestion_time_utc = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'freight_milestones'
        ordering = ['planned_at', 'id']

    def __str__(self):
        return f"{self.milestone_name} @ {self.location_name} (Done: {self.is_completed})"


class FreightException(BaseModel):
    """Operational exceptions, rollovers, port delays, customs queries."""
    SEVERITY_CHOICES = (
        ('LOW', 'Low Advisory'),
        ('MEDIUM', 'Medium Delay / Surcharge'),
        ('HIGH', 'High Critical Exception'),
        ('CRITICAL', 'Demurrage Risk / Cargo Hold'),
    )

    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='exceptions')
    exception_code = models.CharField(max_length=50, unique=True)
    exception_title = models.CharField(max_length=255)
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, default='MEDIUM')
    description = models.TextField()
    root_cause = models.CharField(max_length=255, blank=True, null=True)
    corrective_action = models.TextField(blank=True, null=True)
    is_resolved = models.BooleanField(default=False)
    resolved_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = 'freight_exceptions'

    def __str__(self):
        return f"{self.exception_code}: {self.exception_title} ({self.severity})"


class FreightChargeCode(BaseModel):
    """Master billing and costing charge catalog."""
    code = models.CharField(max_length=30, unique=True)
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=50, default='OCEAN_FREIGHT')
    currency = models.CharField(max_length=10, default='USD')
    is_taxable = models.BooleanField(default=False)

    class Meta:
        db_table = 'freight_charge_codes'

    def __str__(self):
        return f"{self.code} - {self.name}"


class FreightJobCost(BaseModel):
    """Financial ledger lines allocated against a shipment."""
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='costs')
    charge_code = models.CharField(max_length=50)
    description = models.CharField(max_length=255)
    vendor = models.ForeignKey(FreightPartner, on_delete=models.SET_NULL, null=True, blank=True, related_name='vendor_costs')
    currency = models.CharField(max_length=10, default='USD')
    estimated_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    actual_vendor_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    sell_revenue = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    margin = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    is_invoiced = models.BooleanField(default=False)
    is_reconciled = models.BooleanField(default=False)

    class Meta:
        db_table = 'freight_job_costs'

    def __str__(self):
        return f"{self.charge_code}: Cost {self.actual_vendor_cost} / Rev {self.sell_revenue}"


class FreightInvoice(BaseModel):
    """Customer invoice or vendor carrier bill."""
    INVOICE_TYPES = (
        ('CUSTOMER_INVOICE', 'Commercial Customer Freight Invoice'),
        ('VENDOR_BILL', 'Carrier / Vendor Freight Bill'),
        ('DEBIT_NOTE', 'Debit Note'),
        ('CREDIT_NOTE', 'Credit Note'),
    )
    STATUS_CHOICES = (
        ('DRAFT', 'Draft Invoice'),
        ('ISSUED', 'Dispatched to Debtor'),
        ('PARTIALLY_PAID', 'Partially Paid'),
        ('PAID', 'Settled in Full'),
        ('OVERDUE', 'Past Due Date'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_invoices', null=True, blank=True)
    invoice_number = models.CharField(max_length=50, unique=True, db_index=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='invoices')
    partner = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='invoices')
    invoice_type = models.CharField(max_length=30, choices=INVOICE_TYPES, default='CUSTOMER_INVOICE')
    invoice_date = models.DateField()
    due_date = models.DateField()
    currency = models.CharField(max_length=10, default='USD')
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    paid_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='ISSUED')
    last_edit_reason = models.CharField(max_length=255, blank=True, default='')
    is_deleted = models.BooleanField(default=False, db_index=True)

    class Meta:
        db_table = 'freight_invoices'
        ordering = ['-invoice_date']

    def __str__(self):
        return f"{self.invoice_number} ({self.invoice_type}) - {self.total_amount} {self.currency}"


class FreightClaim(BaseModel):
    """Cargo damage, delay, or shortage claim."""
    CLAIM_TYPES = (
        ('CARGO_DAMAGE', 'Cargo Damage in Transit'),
        ('SHORTAGE', 'Package Count Shortage / Theft'),
        ('DELAY_DEMURRAGE', 'Excessive Transit Delay / Demurrage'),
        ('TEMPERATURE_ABUSE', 'Reefer Temperature Excursion'),
    )
    STATUS_CHOICES = (
        ('SUBMITTED', 'Claim Lodged by Claimant'),
        ('UNDER_INVESTIGATION', 'Surveyor Assessment Ongoing'),
        ('SETTLED', 'Claim Settled / Reimbursed'),
        ('DECLINED', 'Liability Declined'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_claims', null=True, blank=True)
    claim_number = models.CharField(max_length=50, unique=True, db_index=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='claims')
    claimant = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='claims')
    claim_type = models.CharField(max_length=30, choices=CLAIM_TYPES, default='CARGO_DAMAGE')
    claimed_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    settled_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    currency = models.CharField(max_length=10, default='USD')
    incident_date = models.DateField()
    description = models.TextField()
    surveyor_report_number = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='SUBMITTED')

    class Meta:
        db_table = 'freight_claims'

    def __str__(self):
        return f"{self.claim_number} ({self.claim_type}) - {self.claimed_amount} {self.currency}"


# ==============================================================================
# ENTERPRISE FREIGHT FORWARDING EXPANSION MODELS (All prefixed freight_)
# ==============================================================================

class FreightBranch(BaseModel):
    """Operational branches, legal entities & UN-LOCODE port/airport gateways."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_branches', null=True, blank=True)
    branch_code = models.CharField(max_length=40, unique=True)
    name = models.CharField(max_length=150)
    legal_entity_name = models.CharField(max_length=150, default='GlobSuite Forwarding GmbH')
    unlocode = models.CharField(max_length=10, default='DEHAM')
    country = models.CharField(max_length=100, default='Germany')
    timezone = models.CharField(max_length=64, default='Europe/Berlin')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'freight_branches'


class FreightBuyerPo(BaseModel):
    """Buyer's Consolidation & CFS PO / SKU management."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_buyer_pos', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.SET_NULL, null=True, blank=True, related_name='buyer_pos')
    po_number = models.CharField(max_length=60, unique=True)
    vendor_name = models.CharField(max_length=150)
    sku_code = models.CharField(max_length=60)
    ordered_qty = models.PositiveIntegerField(default=100)
    received_cfs_qty = models.PositiveIntegerField(default=100)
    cfs_warehouse = models.CharField(max_length=100, default='Yantian CFS Gate 4')
    status = models.CharField(max_length=30, default='STUFFED_ON_CONTAINER')

    class Meta:
        db_table = 'freight_buyer_pos'


class FreightUldPlan(BaseModel):
    """Airfreight ULD Load Planning, Contour & Pivot-Weight Optimization."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_uld_plans', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='uld_plans')
    uld_number = models.CharField(max_length=40, unique=True)
    uld_type = models.CharField(max_length=20, default='PMC')
    contour_code = models.CharField(max_length=20, default='Q7')
    pivot_weight_kg = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('1650.00'))
    actual_loaded_kg = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('1520.00'))
    utilization_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('92.10'))
    status = models.CharField(max_length=30, default='BUILT_UP')

    class Meta:
        db_table = 'freight_uld_plans'


class FreightPcsGateToken(BaseModel):
    """Port Community Systems (PCS) & Terminal Gate Appointments / Pre-Gate Tokens."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_pcs_tokens', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='pcs_tokens')
    port_unlocode = models.CharField(max_length=10, default='DEHAM')
    pcs_provider = models.CharField(max_length=80, default='DAKOSY / Portbase')
    pre_gate_token = models.CharField(max_length=80, unique=True)
    terminal_name = models.CharField(max_length=120, default='HHLA Container Terminal Altenwerder')
    appointment_utc = models.DateTimeField(default=timezone.now)
    status = models.CharField(max_length=30, default='GREEN_GATE_RELEASED')

    class Meta:
        db_table = 'freight_pcs_tokens'


class FreightRegulatoryManifest(BaseModel):
    """US AMS/ISF, EU ICS2 ENS, Japan AFR & China CCAM security filings."""
    FILING_SYSTEMS = (
        ('US_AMS', 'US CBP Automated Manifest System'),
        ('US_ISF_10_2', 'US Importer Security Filing (10+2)'),
        ('EU_ICS2_ENS', 'EU ICS2 Entry Summary Declaration'),
        ('JP_AFR', 'Japan Advance Filing Rules'),
        ('CN_CCAM', 'China Customs Advance Manifest'),
    )
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_manifests', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='regulatory_manifests')
    filing_system = models.CharField(max_length=30, choices=FILING_SYSTEMS, default='EU_ICS2_ENS')
    filing_reference = models.CharField(max_length=80, unique=True)
    scac_or_eori = models.CharField(max_length=40, default='DE881920441')
    status = models.CharField(max_length=30, default='ASSESSMENT_COMPLETE')
    filed_at_utc = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'freight_regulatory_manifests'


class FreightCbamEudrRecord(BaseModel):
    """EU CBAM Embedded Emissions & EUDR Deforestation Due Diligence Registry."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_cbam_eudr', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='cbam_eudr_records')
    regulation_type = models.CharField(max_length=20, choices=[('CBAM', 'EU CBAM Carbon'), ('EUDR', 'EU Deforestation EUDR')], default='CBAM')
    reference_code = models.CharField(max_length=80, unique=True)
    hs_commodity = models.CharField(max_length=60, default='7208 Steel / Coffee EUDR')
    embedded_emissions_tco2e = models.DecimalField(max_digits=10, decimal_places=3, default=Decimal('4.850'))
    farm_polygon_geojson = models.CharField(max_length=255, default='Polygon((-47.5 -2.3, -47.4 -2.3))')
    compliance_status = models.CharField(max_length=30, default='VERIFIED')

    class Meta:
        db_table = 'freight_cbam_eudr'


class FreightOsraDispute(BaseModel):
    """FMC OSRA 2022 Demurrage & Detention Free-Time Clock & Dispute Filing Portal."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_osra_disputes', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='osra_disputes')
    container_number = models.CharField(max_length=30)
    port_unlocode = models.CharField(max_length=10, default='USNYC')
    free_days_allowed = models.PositiveSmallIntegerField(default=5)
    billable_dwell_days = models.PositiveSmallIntegerField(default=2)
    billed_dd_usd = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('480.00'))
    disputed_recovery_usd = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('480.00'))
    osra_compliant_invoice = models.BooleanField(default=False)
    status = models.CharField(max_length=30, default='DISPUTE_FILED')

    class Meta:
        db_table = 'freight_osra_disputes'


class FreightDutyDrawback(BaseModel):
    """Duty Drawback & Customs 99% Refund Import-to-Export Matching Claims."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_duty_drawbacks', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='duty_drawbacks')
    claim_number = models.CharField(max_length=60, unique=True)
    import_entry_number = models.CharField(max_length=60)
    export_bill_number = models.CharField(max_length=60)
    duty_paid_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('12000.00'))
    eligible_refund_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('11880.00'))
    status = models.CharField(max_length=30, default='APPROVED_FOR_REFUND')

    class Meta:
        db_table = 'freight_duty_drawbacks'


class FreightAtaCarnet(BaseModel):
    """ATA Carnet Temporary Import Tracking & Customs Re-Export Alarms."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_ata_carnets', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='ata_carnets')
    carnet_number = models.CharField(max_length=60, unique=True)
    holder_name = models.CharField(max_length=150)
    vouchers_remaining = models.PositiveSmallIntegerField(default=4)
    reexport_deadline = models.DateField(default=timezone.localdate)
    status = models.CharField(max_length=30, default='ACTIVE_TEMP_IMPORT')

    class Meta:
        db_table = 'freight_ata_carnets'


class FreightDgDeclaration(BaseModel):
    """IMDG / IATA DGR Dangerous Goods Segregation & MDGF Generator."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_dg_declarations', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='dg_declarations')
    un_number = models.CharField(max_length=20)
    imdg_iata_class = models.CharField(max_length=20)
    packing_group = models.CharField(max_length=10, default='II')
    proper_shipping_name = models.CharField(max_length=180)
    segregation_verified = models.BooleanField(default=True)
    mdgf_reference = models.CharField(max_length=60, default='MDGF-2026-001')

    class Meta:
        db_table = 'freight_dg_declarations'


class FreightVgmSubmission(BaseModel):
    """SOLAS VGM Method 1 & 2 Weighing & EDI VERMAS Transmission."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_vgm_submissions', null=True, blank=True)
    container = models.ForeignKey(FreightContainer, on_delete=models.CASCADE, related_name='vgm_submissions')
    weighing_method = models.CharField(max_length=30, choices=[('METHOD_1_WEIGHBRIDGE', 'Method 1 Weighbridge'), ('METHOD_2_CALCULATED', 'Method 2 Calculated')], default='METHOD_1_WEIGHBRIDGE')
    verified_mass_kg = models.DecimalField(max_digits=10, decimal_places=2)
    authorized_signatory = models.CharField(max_length=120, default='Export Ops Lead')
    vermas_edi_ref = models.CharField(max_length=60, unique=True)
    transmitted_at_utc = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'freight_vgm_submissions'


class FreightLcAudit(BaseModel):
    """Letter of Credit (UCP 600) Rule Validation & Document Discrepancy Audits."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_lc_audits', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='lc_audits')
    lc_number = models.CharField(max_length=60, unique=True)
    issuing_bank = models.CharField(max_length=150, default='Deutsche Bank Trade Finance')
    latest_shipment_date = models.DateField(default=timezone.localdate)
    discrepancy_count = models.PositiveSmallIntegerField(default=0)
    discrepancy_summary = models.CharField(max_length=255, default='Zero UCP 600 discrepancies detected')
    compliance_status = models.CharField(max_length=30, default='CLEAN_PRESENTATION')

    class Meta:
        db_table = 'freight_lc_audits'


class FreightGeneralAverage(BaseModel):
    """Marine Cargo Insurance Binding, Subrogation & General Average Bonds/Guarantees."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_ga_cases', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='general_average_cases')
    policy_or_bond_number = models.CharField(max_length=60, unique=True)
    underwriter_name = models.CharField(max_length=150, default='Allianz Global Corporate Marine')
    insured_cargo_value_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('250000.00'))
    ga_contribution_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('12.50'))
    status = models.CharField(max_length=30, default='GUARANTEE_ISSUED')

    class Meta:
        db_table = 'freight_general_average'


class FreightCarbonLedger(BaseModel):
    """Multimodal GLEC Framework v3 / ISO 14083 Scope 3 Carbon Ledger."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_carbon_ledger', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='carbon_records')
    mode = models.CharField(max_length=20, default='OCEAN')
    distance_km = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('7200.00'))
    weight_tonnes = models.DecimalField(max_digits=10, decimal_places=3, default=Decimal('18.500'))
    emission_factor_g_tkm = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('10.20'))
    co2e_kg = models.DecimalField(max_digits=12, decimal_places=3, default=Decimal('1358.640'))
    methodology = models.CharField(max_length=80, default='GLEC v3 / ISO 14083')

    class Meta:
        db_table = 'freight_carbon_ledger'


class FreightAgentSettlement(BaseModel):
    """Overseas Agent 50/50 Profit-Share Accounting & Reciprocal Net Offsets."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_agent_settlements', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='agent_settlements')
    overseas_agent = models.ForeignKey(FreightPartner, on_delete=models.CASCADE, related_name='agent_settlements')
    profit_share_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('50.00'))
    net_job_profit_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('1400.00'))
    agent_share_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('700.00'))
    reciprocal_offset_ref = models.CharField(max_length=60, default='NET-SOA-2026-Q4')
    status = models.CharField(max_length=30, default='SETTLED')

    class Meta:
        db_table = 'freight_agent_settlements'


class FreightFxContract(BaseModel):
    """FX Hedging & Forward Contract Allocation per Currency Exposure."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_fx_contracts', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.SET_NULL, null=True, blank=True, related_name='fx_contracts')
    contract_number = models.CharField(max_length=60, unique=True)
    currency_pair = models.CharField(max_length=15, default='EUR/USD')
    locked_rate = models.DecimalField(max_digits=10, decimal_places=5, default=Decimal('1.08450'))
    allocated_notional = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('50000.00'))
    unrealized_pnl_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('620.00'))
    maturity_date = models.DateField(default=timezone.localdate)

    class Meta:
        db_table = 'freight_fx_contracts'


class FreightCassReconciliation(BaseModel):
    """IATA CASS Airline Billing Reconciliation & Weight/Surcharge Disputes."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_cass_records', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='cass_reconciliations')
    mawb_number = models.CharField(max_length=40)
    billing_period = models.CharField(max_length=30, default='2026-12-P1')
    airline_billed_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('6400.00'))
    expected_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('6150.00'))
    dispute_status = models.CharField(max_length=30, default='SURCHARGE_DISPUTED')

    class Meta:
        db_table = 'freight_cass_reconciliations'


class FreightRoleScope(BaseModel):
    """26-Role RBAC + ABAC scopes (company, legal_entity, branch_code, agent/carrier partner, customer)."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_role_scopes')
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.CASCADE, related_name='freight_role_scopes')
    role_code = models.CharField(max_length=60, db_index=True)
    legal_entity_name = models.CharField(max_length=150, blank=True, default='')
    branch_code = models.CharField(max_length=40, blank=True, default='')
    partner = models.ForeignKey(FreightPartner, on_delete=models.SET_NULL, null=True, blank=True, related_name='scoped_users')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'freight_role_scopes'


class FreightIntegrationEndpoint(BaseModel):
    """Carrier EDI 300/301/304/310/315, IATA Cargo-XML & PCS API Adapters."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_integrations', null=True, blank=True)
    name = models.CharField(max_length=120)
    protocol = models.CharField(max_length=30, default='EDI_315')
    endpoint_url = models.CharField(max_length=255)
    is_active = models.BooleanField(default=True)
    last_ping_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'freight_integrations'


class FreightAuditLog(BaseModel):
    """Immutable audit log capturing before/after values & mandatory reason_for_edit."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_audit_logs', null=True, blank=True)
    actor = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='freight_audit_events')
    action = models.CharField(max_length=60, db_index=True)
    entity_type = models.CharField(max_length=60, db_index=True)
    entity_id = models.CharField(max_length=64, db_index=True)
    reason_for_edit = models.CharField(max_length=255, blank=True, default='')
    before_json = models.JSONField(default=dict, blank=True)
    after_json = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'freight_audit_logs'
        ordering = ['-created_at']


class FreightTelemetryInbox(BaseModel):
    """Idempotent EDI 315 / Cargo-XML / PCS tracking event deduplication inbox."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='freight_telemetry_inbox', null=True, blank=True)
    master_job = models.ForeignKey(FreightMasterJob, on_delete=models.CASCADE, related_name='telemetry_events')
    carrier_event_uuid = models.CharField(max_length=100, unique=True, db_index=True)
    source_protocol = models.CharField(max_length=30, default='EDI_315')
    milestone_code = models.CharField(max_length=50)
    location_unlocode = models.CharField(max_length=20, default='NLRTM')
    event_time_utc = models.DateTimeField()
    payload_json = models.JSONField(default=dict)

    class Meta:
        db_table = 'freight_telemetry_inbox'

import uuid
from decimal import Decimal
from django.db import models
from django.utils import timezone
from common.models import TenantAwareModel, BaseModel


# ==========================================
# 1. TMS CUSTOMER
# ==========================================
class TmsCustomer(TenantAwareModel):
    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_customers',
        db_index=True
    )
    code = models.CharField(max_length=50, db_index=True)
    name = models.CharField(max_length=255)
    contact_person = models.CharField(max_length=150, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    tax_id = models.CharField(max_length=50, blank=True)
    billing_address = models.TextField(blank=True)
    credit_limit = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=10, default='USD')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'tms_customers'
        ordering = ['name']
        unique_together = ('company', 'code')

    def __str__(self):
        return f"{self.name} ({self.code})"


# ==========================================
# 2. TMS ENQUIRY (Lifecycle Step 1)
# ==========================================
class TmsEnquiry(TenantAwareModel):
    TRANSPORT_MODES = (
        ('ROAD_FTL', 'Road Freight (Full Truck Load)'),
        ('ROAD_LTL', 'Road Freight (Less than Truck Load)'),
        ('OCEAN_FCL', 'Ocean Freight (Full Container Load)'),
        ('OCEAN_LCL', 'Ocean Freight (Less than Container Load)'),
        ('AIR_FREIGHT', 'Air Cargo Freight'),
        ('MULTIMODAL', 'Multimodal / Combined Transport'),
    )

    ENQUIRY_STATUSES = (
        ('DRAFT', 'Draft Enquiry'),
        ('SUBMITTED', 'Enquiry Submitted'),
        ('ANALYSIS', 'Under Pricing Analysis'),
        ('QUOTED', 'Quotation Generated'),
        ('WON', 'Enquiry Won (Booked)'),
        ('LOST', 'Enquiry Lost'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_enquiries',
        db_index=True
    )
    customer = models.ForeignKey(
        TmsCustomer,
        on_delete=models.CASCADE,
        related_name='enquiries',
        null=True,
        blank=True
    )
    enquiry_number = models.CharField(max_length=64, unique=True, db_index=True)
    shipper_name = models.CharField(max_length=255)
    consignee_name = models.CharField(max_length=255)
    origin_city = models.CharField(max_length=128)
    origin_country = models.CharField(max_length=64)
    destination_city = models.CharField(max_length=128)
    destination_country = models.CharField(max_length=64)
    transport_mode = models.CharField(max_length=32, choices=TRANSPORT_MODES, default='ROAD_FTL')
    cargo_description = models.TextField()
    package_count = models.PositiveIntegerField(default=1)
    package_type = models.CharField(max_length=64, default='Pallets')
    gross_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    volume_cbm = models.DecimalField(max_digits=10, decimal_places=3, default=Decimal('0.000'))
    incoterm = models.CharField(max_length=16, default='FOB')
    target_pickup_date = models.DateField(null=True, blank=True)
    target_delivery_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=32, choices=ENQUIRY_STATUSES, default='DRAFT')
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'tms_enquiries'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.enquiry_number} - {self.origin_city} to {self.destination_city}"


# ==========================================
# 3. TMS QUOTATION & ITEMS (Lifecycle Step 2)
# ==========================================
class TmsQuotation(TenantAwareModel):
    QUOTATION_STATUSES = (
        ('DRAFT', 'Draft Quote'),
        ('SENT', 'Sent to Customer'),
        ('ACCEPTED', 'Accepted by Customer'),
        ('REJECTED', 'Rejected'),
        ('EXPIRED', 'Expired'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_quotations',
        db_index=True
    )
    enquiry = models.ForeignKey(
        TmsEnquiry,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='quotations'
    )
    customer = models.ForeignKey(
        TmsCustomer,
        on_delete=models.CASCADE,
        related_name='quotations'
    )
    quotation_number = models.CharField(max_length=64, unique=True, db_index=True)
    issue_date = models.DateField(default=timezone.now)
    valid_until = models.DateField()
    currency = models.CharField(max_length=10, default='USD')
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    estimated_transit_days = models.PositiveIntegerField(default=5)
    terms_and_conditions = models.TextField(blank=True)
    status = models.CharField(max_length=32, choices=QUOTATION_STATUSES, default='DRAFT')
    approved_by = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='approved_tms_quotations'
    )

    class Meta:
        db_table = 'tms_quotations'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.quotation_number} - {self.customer.name} ({self.total_amount} {self.currency})"

    def recalculate_totals(self):
        items = self.items.all()
        sub = sum(item.total_amount for item in items)
        tax = sub * Decimal('0.05')  # 5% standard VAT/Tax
        self.subtotal = sub
        self.tax_amount = tax
        self.total_amount = sub + tax
        self.save(update_fields=['subtotal', 'tax_amount', 'total_amount'])


class TmsQuotationItem(BaseModel):
    quotation = models.ForeignKey(
        TmsQuotation,
        on_delete=models.CASCADE,
        related_name='items'
    )
    charge_code = models.CharField(max_length=64)
    description = models.CharField(max_length=255)
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('1.00'))
    unit_rate = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=10, default='USD')

    class Meta:
        db_table = 'tms_quotation_items'
        ordering = ['created_at']

    def save(self, *args, **kwargs):
        self.total_amount = self.quantity * self.unit_rate
        super().save(*args, **kwargs)


# ==========================================
# 4. TMS BOOKING (Lifecycle Step 3)
# ==========================================
class TmsBooking(TenantAwareModel):
    BOOKING_STATUSES = (
        ('PENDING', 'Booking Pending Approval'),
        ('CONFIRMED', 'Booking Confirmed'),
        ('SHIPMENT_CREATED', 'Shipment Created'),
        ('CANCELLED', 'Booking Cancelled'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_bookings',
        db_index=True
    )
    quotation = models.ForeignKey(
        TmsQuotation,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='bookings'
    )
    customer = models.ForeignKey(
        TmsCustomer,
        on_delete=models.CASCADE,
        related_name='bookings'
    )
    booking_number = models.CharField(max_length=64, unique=True, db_index=True)
    booking_date = models.DateField(default=timezone.now)
    cargo_readiness_date = models.DateField()
    service_type = models.CharField(max_length=64, default='DOOR_TO_DOOR')
    carrier_booking_ref = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=32, choices=BOOKING_STATUSES, default='CONFIRMED')
    special_instructions = models.TextField(blank=True)

    class Meta:
        db_table = 'tms_bookings'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.booking_number} ({self.customer.name})"


# ==========================================
# 5. TMS CARRIER, VEHICLE & DRIVER (Master Assets)
# ==========================================
class TmsCarrier(TenantAwareModel):
    CARRIER_TYPES = (
        ('ROAD_HAULIER', 'Road Transport Haulier'),
        ('SHIPPING_LINE', 'Ocean Shipping Line'),
        ('AIRLINE', 'Air Cargo Carrier'),
        ('RAIL_OPERATOR', 'Rail Cargo Operator'),
        ('3PL_PARTNER', '3PL / Forwarding Partner'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_carriers',
        db_index=True
    )
    code = models.CharField(max_length=50, db_index=True)
    name = models.CharField(max_length=255)
    carrier_type = models.CharField(max_length=32, choices=CARRIER_TYPES, default='ROAD_HAULIER')
    contact_name = models.CharField(max_length=150, blank=True)
    phone = models.CharField(max_length=50, blank=True)
    email = models.EmailField(blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=1, default=Decimal('4.5'))
    contract_ref = models.CharField(max_length=100, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'tms_carriers'
        ordering = ['name']
        unique_together = ('company', 'code')

    def __str__(self):
        return f"{self.name} [{self.get_carrier_type_display()}]"


class TmsVehicle(TenantAwareModel):
    VEHICLE_TYPES = (
        ('20FT_CONTAINER', '20ft Standard Container Truck'),
        ('40FT_CONTAINER', '40ft Standard Container Truck'),
        ('REEFER_TRUCK', 'Refrigerated Reefer Truck'),
        ('CURTAINSIDER', 'Curtainsider Box Truck'),
        ('FLATBED', 'Heavy Flatbed Hauler'),
        ('SPRINTER_VAN', 'Last-Mile Express Van'),
        ('CARGO_VESSEL', 'Maritime Container Vessel'),
        ('CARGO_AIRCRAFT', 'Air Cargo Freighter'),
    )

    VEHICLE_STATUSES = (
        ('AVAILABLE', 'Available for Planning'),
        ('ASSIGNED', 'Assigned to Trip'),
        ('IN_TRANSIT', 'Active in Transit'),
        ('MAINTENANCE', 'In Maintenance / Inspection'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_vehicles',
        db_index=True
    )
    carrier = models.ForeignKey(
        TmsCarrier,
        on_delete=models.CASCADE,
        related_name='vehicles'
    )
    plate_number = models.CharField(max_length=64, db_index=True)
    vehicle_type = models.CharField(max_length=32, choices=VEHICLE_TYPES, default='40FT_CONTAINER')
    capacity_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('24000.00'))
    capacity_volume_cbm = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('67.00'))
    vin_number = models.CharField(max_length=100, blank=True)
    current_location = models.CharField(max_length=150, blank=True)
    status = models.CharField(max_length=32, choices=VEHICLE_STATUSES, default='AVAILABLE')

    class Meta:
        db_table = 'tms_vehicles'
        ordering = ['plate_number']
        unique_together = ('company', 'plate_number')

    def __str__(self):
        return f"{self.plate_number} ({self.get_vehicle_type_display()})"


class TmsDriver(TenantAwareModel):
    DRIVER_STATUSES = (
        ('AVAILABLE', 'Available for Dispatch'),
        ('ON_TRIP', 'Active on Trip'),
        ('REST_PERIOD', 'Mandatory Rest Period'),
        ('OFF_DUTY', 'Off Duty'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_drivers',
        db_index=True
    )
    carrier = models.ForeignKey(
        TmsCarrier,
        on_delete=models.CASCADE,
        related_name='drivers'
    )
    user = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tms_driver_profiles'
    )
    driver_code = models.CharField(max_length=64, db_index=True)
    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=50)
    license_number = models.CharField(max_length=100)
    license_expiry = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=32, choices=DRIVER_STATUSES, default='AVAILABLE')

    class Meta:
        db_table = 'tms_drivers'
        ordering = ['full_name']
        unique_together = ('company', 'driver_code')

    def __str__(self):
        return f"{self.full_name} ({self.driver_code})"


# ==========================================
# 6. TMS SHIPMENT (The Core Lifeline Engine)
# ==========================================
class TmsShipment(TenantAwareModel):
    TRANSPORT_MODES = (
        ('ROAD_FTL', 'Road Freight (Full Truck Load)'),
        ('ROAD_LTL', 'Road Freight (Less than Truck Load)'),
        ('OCEAN_FCL', 'Ocean Freight (Full Container Load)'),
        ('OCEAN_LCL', 'Ocean Freight (Less than Container Load)'),
        ('AIR_FREIGHT', 'Air Cargo Freight'),
        ('RAIL_FREIGHT', 'Rail Freight / Block Train'),
        ('BARGE_INLAND', 'Inland Waterway / Barge'),
        ('COURIER_EXPRESS', 'Courier / Parcel Express'),
        ('MULTIMODAL', 'Multimodal Transport'),
    )

    SHIPMENT_LIFECYCLE_STATUSES = (
        ('ENQUIRY_RECEIVED', '1. Customer Enquiry Received'),
        ('QUOTATION_PENDING', '2. Quotation Pending Approval'),
        ('QUOTATION_APPROVED', '3. Quotation Approved'),
        ('BOOKING_CONFIRMED', '4. Booking Confirmed'),
        ('SHIPMENT_CREATED', '5. Master Shipment Created'),
        ('TRANSPORT_PLANNED', '6. Transport & Routing Planned'),
        ('CARRIER_ALLOCATED', '7. Carrier & Assets Allocated'),
        ('PICKUP_SCHEDULED', '8. Cargo Pickup Scheduled'),
        ('PICKED_UP', '9. Cargo Picked Up'),
        ('IN_TRANSIT', '10. In Transit (Linehaul)'),
        ('CUSTOMS_INSPECTION', '11. Under Customs Clearance'),
        ('CUSTOMS_CLEARED', '12. Customs Cleared'),
        ('OUT_FOR_DELIVERY', '13. Out for Last-Mile Delivery'),
        ('DELIVERED', '14. Cargo Delivered'),
        ('POD_VERIFIED', '15. Proof of Delivery Verified'),
        ('CUSTOMER_INVOICED', '16. Customer Invoiced'),
        ('VENDOR_SETTLED', '17. Vendor / Carrier Settled'),
        ('PROFITABILITY_CLOSED', '18. Shipment Profitability Audited & Closed'),
    )

    PRIORITY_LEVELS = (
        ('STANDARD', 'Standard Transit'),
        ('EXPEDITED', 'Expedited Express'),
        ('CRITICAL_AOG', 'Critical Emergency / AOG'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_shipments',
        db_index=True
    )
    branch = models.ForeignKey(
        'organization.OrganizationUnit',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tms_shipments'
    )
    customer = models.ForeignKey(
        TmsCustomer,
        on_delete=models.CASCADE,
        related_name='shipments'
    )
    booking = models.ForeignKey(
        TmsBooking,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='shipments'
    )
    enquiry = models.ForeignKey(
        TmsEnquiry,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='shipments'
    )
    shipment_number = models.CharField(max_length=64, unique=True, db_index=True)
    waybill_number = models.CharField(max_length=100, blank=True, db_index=True, help_text="Master BL / AWB / CMR")
    transport_mode = models.CharField(max_length=32, choices=TRANSPORT_MODES, default='ROAD_FTL')
    status = models.CharField(max_length=40, choices=SHIPMENT_LIFECYCLE_STATUSES, default='SHIPMENT_CREATED', db_index=True)
    priority = models.CharField(max_length=20, choices=PRIORITY_LEVELS, default='STANDARD')

    # Shipper & Consignee
    shipper_name = models.CharField(max_length=255)
    shipper_address = models.TextField()
    consignee_name = models.CharField(max_length=255)
    consignee_address = models.TextField()

    # Route Origin & Destination
    origin_hub = models.CharField(max_length=150)
    origin_country = models.CharField(max_length=64, default='Germany')
    destination_hub = models.CharField(max_length=150)
    destination_country = models.CharField(max_length=64, default='United Kingdom')

    # Cargo Parameters
    package_count = models.PositiveIntegerField(default=1)
    package_type = models.CharField(max_length=64, default='Euro Pallets')
    gross_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    chargeable_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    volume_cbm = models.DecimalField(max_digits=10, decimal_places=3, default=Decimal('0.000'))
    declared_value = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=10, default='USD')
    incoterm = models.CharField(max_length=16, default='DAP')

    # Timeline & Milestones
    etd = models.DateTimeField(null=True, blank=True)
    eta = models.DateTimeField(null=True, blank=True)
    actual_departure = models.DateTimeField(null=True, blank=True)
    actual_delivery = models.DateTimeField(null=True, blank=True)

    # Asset Allocations
    assigned_carrier = models.ForeignKey(
        TmsCarrier,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_shipments'
    )
    assigned_vehicle = models.ForeignKey(
        TmsVehicle,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_shipments'
    )
    assigned_driver = models.ForeignKey(
        TmsDriver,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_shipments'
    )

    # Temperature & Monitoring
    is_temperature_controlled = models.BooleanField(default=False)
    target_temp_celsius = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    current_location = models.CharField(max_length=255, blank=True)
    special_handling_notes = models.TextField(blank=True)
    eta_type = models.CharField(
        max_length=24,
        choices=[('PROVIDER_CONFIRMED', 'Provider Confirmed'), ('CALCULATED', 'Calculated'), ('MANUAL', 'Manual Override')],
        default='CALCULATED'
    )
    source_timezone = models.CharField(max_length=64, default='UTC')
    overseas_agent_name = models.CharField(max_length=150, blank=True, default='')
    custody_party = models.CharField(max_length=150, blank=True, default='Origin Shipper')

    class Meta:
        db_table = 'tms_shipments'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.shipment_number} [{self.get_status_display()}] - {self.origin_hub} to {self.destination_hub}"

    def update_status(self, new_status, remarks="", user=None, trigger_action="SYSTEM"):
        old_status = self.status
        self.status = new_status
        self.save(update_fields=['status', 'updated_at'])

        TmsStatusHistory.objects.create(
            shipment=self,
            previous_status=old_status,
            new_status=new_status,
            trigger_action=trigger_action,
            remarks=remarks,
            changed_by=user
        )


# ==========================================
# 7. TMS SHIPMENT LEGS & MULTIMODAL ROUTING
# ==========================================
class TmsShipmentLeg(BaseModel):
    LEG_TYPES = (
        ('PICKUP_HAUL', 'First-Mile Cargo Pickup'),
        ('PORT_DRAYAGE', 'Origin Port / Rail Drayage'),
        ('MAIN_LINEHAUL', 'Main Long-Distance Carriage'),
        ('CUSTOMS_BORDER', 'Border / Customs Checkpoint'),
        ('LAST_MILE', 'Final Consignee Delivery'),
    )

    LEG_STATUSES = (
        ('PENDING', 'Pending Dispatch'),
        ('BOOKED', 'Provider Capacity Booked'),
        ('WAITLISTED', 'Capacity Waitlisted'),
        ('DISPATCHED', 'Dispatched'),
        ('IN_TRANSIT', 'In Transit'),
        ('COMPLETED', 'Completed'),
        ('EXCEPTIONAL_DELAY', 'Delayed / Exception'),
        ('CANCELLED', 'Cancelled'),
    )

    MODE_CHOICES = (
        ('OCEAN', 'Ocean (FCL/LCL/Breakbulk)'),
        ('AIR', 'Air Freight / Charter'),
        ('ROAD', 'Road (FTL/LTL/Drayage)'),
        ('RAIL', 'Rail / Intermodal Block Train'),
        ('BARGE', 'Inland Waterway / Barge'),
        ('COURIER', 'Courier / Express Parcel'),
    )

    shipment = models.ForeignKey(
        TmsShipment,
        on_delete=models.CASCADE,
        related_name='legs'
    )
    leg_sequence = models.PositiveIntegerField(default=1)
    leg_type = models.CharField(max_length=32, choices=LEG_TYPES, default='MAIN_LINEHAUL')
    origin_location = models.CharField(max_length=255)
    destination_location = models.CharField(max_length=255)
    transport_mode = models.CharField(max_length=32, default='ROAD')
    service_level = models.CharField(max_length=32, default='STANDARD')
    provider_booking_ref = models.CharField(max_length=100, blank=True, default='', db_index=True)
    capacity_status = models.CharField(
        max_length=24,
        choices=[('REQUESTED', 'Requested'), ('CONFIRMED', 'Confirmed'), ('WAITLISTED', 'Waitlisted'), ('AMENDED', 'Amended'), ('CANCELLED', 'Cancelled')],
        default='REQUESTED'
    )
    handover_required = models.BooleanField(default=True)
    handover_status = models.CharField(
        max_length=24,
        choices=[('PENDING', 'Pending'), ('HANDED_OVER', 'Handed Over'), ('RECEIVED', 'Received'), ('DISCREPANCY', 'Discrepancy')],
        default='PENDING'
    )
    source_timezone = models.CharField(max_length=64, default='UTC')
    buy_cost = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    sell_rate = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=10, default='USD')
    carbon_kg_co2e = models.DecimalField(max_digits=10, decimal_places=3, default=Decimal('0.000'))
    mode_details = models.JSONField(default=dict, blank=True)
    carrier = models.ForeignKey(TmsCarrier, on_delete=models.SET_NULL, null=True, blank=True)
    vehicle = models.ForeignKey(TmsVehicle, on_delete=models.SET_NULL, null=True, blank=True)
    driver = models.ForeignKey(TmsDriver, on_delete=models.SET_NULL, null=True, blank=True)
    scheduled_etd = models.DateTimeField(null=True, blank=True)
    scheduled_eta = models.DateTimeField(null=True, blank=True)
    actual_departure = models.DateTimeField(null=True, blank=True)
    actual_arrival = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=32, choices=LEG_STATUSES, default='PENDING')

    class Meta:
        db_table = 'tms_shipment_legs'
        ordering = ['leg_sequence']

    def __str__(self):
        return f"Leg {self.leg_sequence}: {self.origin_location} -> {self.destination_location} ({self.status})"


# ==========================================
# 8. TMS TRIPS & DISPATCH
# ==========================================
class TmsTrip(TenantAwareModel):
    TRIP_STATUSES = (
        ('PLANNED', 'Planned Trip'),
        ('DISPATCHED', 'Dispatched to Driver'),
        ('IN_TRANSIT', 'Active on Route'),
        ('COMPLETED', 'Trip Completed'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_trips',
        db_index=True
    )
    trip_number = models.CharField(max_length=64, unique=True, db_index=True)
    route_name = models.CharField(max_length=255)
    carrier = models.ForeignKey(TmsCarrier, on_delete=models.SET_NULL, null=True, blank=True)
    vehicle = models.ForeignKey(TmsVehicle, on_delete=models.SET_NULL, null=True, blank=True)
    driver = models.ForeignKey(TmsDriver, on_delete=models.SET_NULL, null=True, blank=True)
    start_time = models.DateTimeField(null=True, blank=True)
    end_time = models.DateTimeField(null=True, blank=True)
    origin = models.CharField(max_length=150)
    destination = models.CharField(max_length=150)
    total_distance_km = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    fuel_consumed_liters = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('0.00'))
    status = models.CharField(max_length=32, choices=TRIP_STATUSES, default='PLANNED')

    class Meta:
        db_table = 'tms_trips'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.trip_number}: {self.route_name} ({self.status})"


# ==========================================
# 9. TMS TRACKING EVENTS & MILESTONES
# ==========================================
class TmsTrackingEvent(BaseModel):
    SOURCE_TYPES = (
        ('GPS_IOT', 'IoT GPS Sensor Telematics'),
        ('DRIVER_APP', 'Driver Mobile App Action'),
        ('PORTAL_OPERATOR', 'Operations Console Update'),
        ('EDI_CARRIER', 'Carrier Automated EDI Link'),
    )

    shipment = models.ForeignKey(
        TmsShipment,
        on_delete=models.CASCADE,
        related_name='tracking_events'
    )
    trip = models.ForeignKey(
        TmsTrip,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tracking_events'
    )
    leg = models.ForeignKey(
        TmsShipmentLeg,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tracking_events'
    )
    milestone_code = models.CharField(max_length=64)
    milestone_name = models.CharField(max_length=150)
    location = models.CharField(max_length=255)
    latitude = models.DecimalField(max_digits=10, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=10, decimal_places=6, null=True, blank=True)
    event_time = models.DateTimeField(default=timezone.now)
    source_timezone = models.CharField(max_length=64, default='UTC')
    received_at = models.DateTimeField(default=timezone.now)
    eta_type = models.CharField(
        max_length=24,
        choices=[('PROVIDER_CONFIRMED', 'Provider Confirmed'), ('CALCULATED', 'Calculated'), ('MANUAL', 'Manual')],
        default='MANUAL'
    )
    provider_payload_ref = models.CharField(max_length=120, blank=True, default='')
    is_simulated = models.BooleanField(default=False)
    description = models.TextField(blank=True)
    source = models.CharField(max_length=32, choices=SOURCE_TYPES, default='PORTAL_OPERATOR')
    created_by = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tms_events_created'
    )

    class Meta:
        db_table = 'tms_tracking_events'
        ordering = ['-event_time']

    def __str__(self):
        return f"{self.milestone_name} @ {self.location} ({self.event_time.strftime('%Y-%m-%d %H:%M')})"


# ==========================================
# 10. TMS STATUS HISTORY (Immutable Audit Log)
# ==========================================
class TmsStatusHistory(BaseModel):
    shipment = models.ForeignKey(
        TmsShipment,
        on_delete=models.CASCADE,
        related_name='status_history'
    )
    previous_status = models.CharField(max_length=40)
    new_status = models.CharField(max_length=40)
    trigger_action = models.CharField(max_length=100)
    remarks = models.TextField(blank=True)
    changed_by = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    class Meta:
        db_table = 'tms_status_histories'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.shipment.shipment_number}: {self.previous_status} -> {self.new_status}"


# ==========================================
# 11. TMS CUSTOMS CLEARANCE (Lifecycle Step 8)
# ==========================================
class TmsCustomsDeclaration(TenantAwareModel):
    DECLARATION_TYPES = (
        ('IMPORT_BOE', 'Import Bill of Entry (BOE)'),
        ('EXPORT_SB', 'Export Shipping Bill (SB)'),
        ('TRANSIT_T1', 'European Community Transit T1 Doc'),
        ('ATA_CARNET', 'Temporary Admission ATA Carnet'),
    )

    CUSTOMS_STATUSES = (
        ('DRAFT', 'Draft Declaration'),
        ('SUBMITTED', 'Submitted to Customs Authority'),
        ('EXAMINATION', 'Physical / Document Examination'),
        ('DUTY_PAID', 'Customs Duty & Tax Paid'),
        ('CLEARED', 'Out of Charge / Customs Cleared'),
        ('HELD_DETAINED', 'Customs Hold / Quarantine'),
        ('REJECTED', 'Declaration Rejected'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_customs_declarations',
        db_index=True
    )
    shipment = models.ForeignKey(
        TmsShipment,
        on_delete=models.CASCADE,
        related_name='customs_declarations'
    )
    declaration_number = models.CharField(max_length=64, unique=True, db_index=True)
    declaration_type = models.CharField(max_length=32, choices=DECLARATION_TYPES, default='IMPORT_BOE')
    customs_office = models.CharField(max_length=150)
    bl_awb_number = models.CharField(max_length=100, blank=True)
    hs_code_summary = models.CharField(max_length=255, help_text="e.g. HS 8471.30 (Data processing units)")
    assessable_value = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    customs_duty_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    vat_tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=10, default='USD')
    submission_date = models.DateField(default=timezone.now)
    clearance_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=32, choices=CUSTOMS_STATUSES, default='DRAFT')
    customs_remarks = models.TextField(blank=True)
    cleared_by_officer = models.CharField(max_length=150, blank=True)

    class Meta:
        db_table = 'tms_customs_declarations'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.declaration_number} ({self.get_declaration_type_display()} - {self.status})"


# ==========================================
# 12. TMS PROOF OF DELIVERY (ePOD) (Step 9)
# ==========================================
class TmsPodRecord(TenantAwareModel):
    CARGO_CONDITIONS = (
        ('INTACT', 'Received in Good Condition (Intact)'),
        ('PARTIAL_DAMAGE', 'Partial Outer Package Damage'),
        ('SHORTAGE', 'Package Quantity Shortage'),
        ('REJECTED', 'Delivery Rejected by Consignee'),
    )

    VERIFICATION_STATUSES = (
        ('PENDING', 'Pending Operations Audit'),
        ('VERIFIED', 'Verified & Officially Approved'),
        ('REJECTED', 'POD Rejected (Illegible/Incomplete)'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_pod_records',
        db_index=True
    )
    shipment = models.OneToOneField(
        TmsShipment,
        on_delete=models.CASCADE,
        related_name='pod_record'
    )
    pod_number = models.CharField(max_length=64, unique=True, db_index=True)
    delivered_to_name = models.CharField(max_length=150)
    delivered_to_id_type = models.CharField(max_length=64, default='National ID / Passport')
    delivered_to_id_no = models.CharField(max_length=100, blank=True)
    delivery_datetime = models.DateTimeField(default=timezone.now)
    recipient_signature = models.TextField(blank=True, help_text="Base64 or SVG signature graphic")
    cargo_condition = models.CharField(max_length=32, choices=CARGO_CONDITIONS, default='INTACT')
    gps_latitude = models.DecimalField(max_digits=10, decimal_places=6, null=True, blank=True)
    gps_longitude = models.DecimalField(max_digits=10, decimal_places=6, null=True, blank=True)
    delivery_photos_count = models.PositiveIntegerField(default=1)
    remarks = models.TextField(blank=True)
    verification_status = models.CharField(max_length=32, choices=VERIFICATION_STATUSES, default='PENDING')
    verified_by = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_pods'
    )
    verified_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'tms_pod_records'
        ordering = ['-delivery_datetime']

    def __str__(self):
        return f"{self.pod_number} for {self.shipment.shipment_number} ({self.verification_status})"


# ==========================================
# 13. TMS CUSTOMER INVOICING (Step 10)
# ==========================================
class TmsCustomerInvoice(TenantAwareModel):
    INVOICE_STATUSES = (
        ('DRAFT', 'Draft Invoice'),
        ('ISSUED', 'Issued to Customer'),
        ('PARTIALLY_PAID', 'Partially Paid'),
        ('PAID', 'Paid in Full'),
        ('OVERDUE', 'Overdue'),
        ('CANCELLED', 'Void / Cancelled'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_customer_invoices',
        db_index=True
    )
    customer = models.ForeignKey(
        TmsCustomer,
        on_delete=models.CASCADE,
        related_name='invoices'
    )
    shipment = models.ForeignKey(
        TmsShipment,
        on_delete=models.CASCADE,
        related_name='invoices'
    )
    invoice_number = models.CharField(max_length=64, unique=True, db_index=True)
    issue_date = models.DateField(default=timezone.now)
    due_date = models.DateField()
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    grand_total = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    paid_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    payment_status = models.CharField(max_length=32, choices=INVOICE_STATUSES, default='DRAFT')
    currency = models.CharField(max_length=10, default='USD')
    payment_reference = models.CharField(max_length=100, blank=True)

    class Meta:
        db_table = 'tms_customer_invoices'
        ordering = ['-issue_date']

    def __str__(self):
        return f"{self.invoice_number} - {self.customer.name} ({self.grand_total} {self.currency})"


# ==========================================
# 14. TMS VENDOR BILL & SETTLEMENT (Step 11)
# ==========================================
class TmsVendorBill(TenantAwareModel):
    BILL_STATUSES = (
        ('PENDING', 'Pending Verification'),
        ('APPROVED', 'Approved for Payment'),
        ('PAID', 'Settled / Paid'),
        ('DISPUTED', 'Disputed / On Hold'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='tms_vendor_bills',
        db_index=True
    )
    carrier = models.ForeignKey(
        TmsCarrier,
        on_delete=models.CASCADE,
        related_name='vendor_bills'
    )
    shipment = models.ForeignKey(
        TmsShipment,
        on_delete=models.CASCADE,
        related_name='vendor_bills'
    )
    bill_number = models.CharField(max_length=64, unique=True, db_index=True)
    carrier_invoice_no = models.CharField(max_length=100, blank=True)
    bill_date = models.DateField(default=timezone.now)
    due_date = models.DateField()
    freight_cost = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    detention_cost = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    customs_disbursement = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    other_charges = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    total_bill_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    payment_status = models.CharField(max_length=32, choices=BILL_STATUSES, default='PENDING')
    currency = models.CharField(max_length=10, default='USD')
    approved_by = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='approved_tms_vendor_bills'
    )

    class Meta:
        db_table = 'tms_vendor_bills'
        ordering = ['-bill_date']

    def __str__(self):
        return f"{self.bill_number} - {self.carrier.name} ({self.total_bill_amount} {self.currency})"

    def save(self, *args, **kwargs):
        self.total_bill_amount = self.freight_cost + self.detention_cost + self.customs_disbursement + self.other_charges
        super().save(*args, **kwargs)


# ==========================================
# 15. TMS SHIPMENT PROFITABILITY (Step 12)
# ==========================================
class TmsShipmentProfitability(BaseModel):
    FINANCIAL_STATUSES = (
        ('PROVISIONAL', 'Provisional (In-Transit Estimate)'),
        ('SETTLED', 'Fully Settled (Invoiced & Billed)'),
        ('AUDITED_LOCKED', 'Audited & Financially Locked'),
    )

    shipment = models.OneToOneField(
        TmsShipment,
        on_delete=models.CASCADE,
        related_name='profitability'
    )
    total_revenue = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    carrier_direct_cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    customs_clearance_cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    handling_terminal_cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    other_expenses = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    total_direct_costs = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    gross_profit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    gross_margin_percentage = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('0.00'))
    net_profit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    financial_status = models.CharField(max_length=32, choices=FINANCIAL_STATUSES, default='PROVISIONAL')
    last_recalculated_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'tms_shipment_profitability'

    def __str__(self):
        return f"{self.shipment.shipment_number}: Rev={self.total_revenue}, Cost={self.total_direct_costs}, Profit={self.gross_profit} ({self.gross_margin_percentage}%)"

    def calculate_margin(self):
        self.total_direct_costs = (
            self.carrier_direct_cost +
            self.customs_clearance_cost +
            self.handling_terminal_cost +
            self.other_expenses
        )
        self.gross_profit = self.total_revenue - self.total_direct_costs
        self.net_profit = self.gross_profit  # Net before corporate overhead allocations
        if self.total_revenue > 0:
            self.gross_margin_percentage = (self.gross_profit / self.total_revenue) * Decimal('100.00')
        else:
            self.gross_margin_percentage = Decimal('0.00')
        self.last_recalculated_at = timezone.now()
        self.save()


# ==========================================
# 16. MULTIMODAL NETWORK & LOCATION MASTERS
# ==========================================
class TmsLocation(TenantAwareModel):
    LOCATION_TYPES = (
        ('PORT', 'Maritime Port / Terminal'),
        ('AIRPORT', 'International Airport'),
        ('RAIL_TERMINAL', 'Rail Intermodal Terminal'),
        ('BARGE_TERMINAL', 'Inland Waterway / Barge Terminal'),
        ('DEPOT', 'Container / Fleet Depot'),
        ('WAREHOUSE_CFS', 'Warehouse / CFS'),
        ('BORDER', 'Customs Border Crossing'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='tms_locations', db_index=True)
    code = models.CharField(max_length=32, db_index=True)
    name = models.CharField(max_length=200)
    location_type = models.CharField(max_length=24, choices=LOCATION_TYPES, default='PORT')
    country = models.CharField(max_length=64)
    city = models.CharField(max_length=100)
    timezone_name = models.CharField(max_length=64, default='UTC')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'tms_locations'
        unique_together = ('company', 'code')
        ordering = ['country', 'name']


# ==========================================
# 17. MULTI-MODE BUY/SELL RATE AGREEMENTS
# ==========================================
class TmsRateAgreement(TenantAwareModel):
    MODES = (
        ('OCEAN', 'Ocean'),
        ('AIR', 'Air'),
        ('ROAD', 'Road'),
        ('RAIL', 'Rail'),
        ('BARGE', 'Barge / Inland Waterway'),
        ('COURIER', 'Courier'),
    )
    RATE_BASES = (
        ('PER_CONTAINER', 'Per Container (FCL)'),
        ('PER_WM', 'Per W/M (LCL)'),
        ('PER_KG_CHW', 'Per Chargeable Kg (Air/Courier)'),
        ('PER_VEHICLE', 'Per Vehicle / Distance (FTL/Rail/Barge)'),
        ('PER_PALLET', 'Per Pallet / Handling Unit'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='tms_rate_agreements', db_index=True)
    agreement_code = models.CharField(max_length=50, db_index=True)
    carrier = models.ForeignKey(TmsCarrier, on_delete=models.SET_NULL, null=True, blank=True, related_name='rate_agreements')
    transport_mode = models.CharField(max_length=24, choices=MODES, default='OCEAN')
    origin_code = models.CharField(max_length=64)
    destination_code = models.CharField(max_length=64)
    rate_basis = models.CharField(max_length=24, choices=RATE_BASES, default='PER_CONTAINER')
    buy_rate = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    sell_rate = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    fuel_surcharge_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('10.00'))
    transit_days = models.PositiveIntegerField(default=5)
    reliability_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('96.00'))
    co2e_kg_per_ton_km = models.DecimalField(max_digits=7, decimal_places=4, default=Decimal('0.0150'))
    currency = models.CharField(max_length=10, default='USD')
    valid_from = models.DateField(default=timezone.localdate)
    valid_to = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'tms_rate_agreements'
        unique_together = ('company', 'agreement_code')


# ==========================================
# 18. CARGO ITEMS & HANDLING UNITS
# ==========================================
class TmsCargoItem(BaseModel):
    shipment = models.ForeignKey(TmsShipment, on_delete=models.CASCADE, related_name='cargo_items')
    leg = models.ForeignKey(TmsShipmentLeg, on_delete=models.SET_NULL, null=True, blank=True, related_name='cargo_items')
    handling_unit_no = models.CharField(max_length=80)
    description = models.CharField(max_length=255)
    hs_code = models.CharField(max_length=30, blank=True, default='')
    package_count = models.PositiveIntegerField(default=1)
    package_type = models.CharField(max_length=40, default='Pallet')
    gross_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    volume_cbm = models.DecimalField(max_digits=10, decimal_places=3, default=Decimal('0.000'))
    chargeable_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    is_dangerous_goods = models.BooleanField(default=False)
    dg_un_number = models.CharField(max_length=20, blank=True, default='')
    dg_class = models.CharField(max_length=20, blank=True, default='')
    is_reefer = models.BooleanField(default=False)
    temp_min_c = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    temp_max_c = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    container_or_uld_no = models.CharField(max_length=50, blank=True, default='')
    seal_number = models.CharField(max_length=50, blank=True, default='')
    custody_status = models.CharField(max_length=40, default='IN_ORIGIN_CUSTODY')

    class Meta:
        db_table = 'tms_cargo_items'


# ==========================================
# 19. TRANSPORT DOCUMENTS & RELEASE HOLDS
# ==========================================
class TmsTransportDocument(TenantAwareModel):
    DOC_TYPES = (
        ('HBL', 'House Bill of Lading (HBL)'),
        ('MBL', 'Master Bill of Lading (MBL)'),
        ('SEA_WAYBILL', 'Sea Waybill'),
        ('MAWB', 'Master Air Waybill (MAWB)'),
        ('HAWB', 'House Air Waybill (HAWB)'),
        ('CMR', 'Road Consignment Note (CMR)'),
        ('RAIL_CIM', 'Rail Consignment Note (CIM)'),
        ('BARGE_NOTE', 'Inland Waterway / Barge Note'),
        ('COURIER_LABEL', 'Courier Express Label'),
        ('MULTIMODAL_MTD', 'Multimodal Transport Document (MTD)'),
        ('CUSTOMS', 'Customs & Regulatory Document'),
        ('COMMERCIAL', 'Commercial Invoice / Packing List'),
    )
    HOLD_REASONS = (
        ('NONE', 'No Hold'),
        ('CUSTOMS_HOLD', 'Customs Compliance Hold'),
        ('DOC_HOLD', 'Documentation Discrepancy Hold'),
        ('PAYMENT_HOLD', 'Payment / Credit Hold'),
        ('SECURITY_HOLD', 'Security / DG Screening Hold'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='tms_documents', db_index=True)
    shipment = models.ForeignKey(TmsShipment, on_delete=models.CASCADE, related_name='documents')
    leg = models.ForeignKey(TmsShipmentLeg, on_delete=models.SET_NULL, null=True, blank=True, related_name='documents')
    doc_type = models.CharField(max_length=24, choices=DOC_TYPES, default='MULTIMODAL_MTD')
    document_number = models.CharField(max_length=80, db_index=True)
    version = models.PositiveIntegerField(default=1)
    hold_reason = models.CharField(max_length=24, choices=HOLD_REASONS, default='NONE')
    is_released = models.BooleanField(default=False)
    released_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='released_tms_docs')
    released_at = models.DateTimeField(null=True, blank=True)
    amendment_notes = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'tms_transport_documents'
        ordering = ['-created_at']


# ==========================================
# 20. CARGO HANDOVER & CUSTODY RECONCILIATION
# ==========================================
class TmsHandoverEvent(TenantAwareModel):
    HANDOVER_TYPES = (
        ('PICKUP_RECEIPT', 'Origin Pickup Custody'),
        ('CFS_GATE_IN', 'CFS / Warehouse Gate-In'),
        ('TERMINAL_LOAD', 'Port / Airport / Rail Terminal Load'),
        ('TRANSSHIPMENT', 'Intermodal Transloading / Transfer'),
        ('TERMINAL_DISCHARGE', 'Discharge & Gate-Out'),
        ('FINAL_DELIVERY', 'Final Consignee Handover'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='tms_handovers', db_index=True)
    shipment = models.ForeignKey(TmsShipment, on_delete=models.CASCADE, related_name='handovers')
    leg = models.ForeignKey(TmsShipmentLeg, on_delete=models.SET_NULL, null=True, blank=True, related_name='handovers')
    handover_type = models.CharField(max_length=32, choices=HANDOVER_TYPES, default='CFS_GATE_IN')
    location_name = models.CharField(max_length=200)
    from_party = models.CharField(max_length=150)
    to_party = models.CharField(max_length=150)
    tally_packages = models.PositiveIntegerField(default=1)
    seal_number = models.CharField(max_length=60, blank=True, default='')
    condition_status = models.CharField(max_length=32, default='INTACT')
    discrepancy_notes = models.TextField(blank=True, default='')
    custody_confirmed_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'tms_handover_events'
        ordering = ['-custody_confirmed_at']


# ==========================================
# 21. CONTROL TOWER EXCEPTIONS & ESCALATION
# ==========================================
class TmsException(TenantAwareModel):
    SEVERITIES = (('LOW', 'Low'), ('MEDIUM', 'Medium'), ('HIGH', 'High'), ('CRITICAL', 'Critical'))
    STATUSES = (('OPEN', 'Open'), ('ESCALATED', 'Escalated'), ('RESOLVED', 'Resolved'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='tms_exceptions', db_index=True)
    shipment = models.ForeignKey(TmsShipment, on_delete=models.CASCADE, related_name='exceptions')
    leg = models.ForeignKey(TmsShipmentLeg, on_delete=models.SET_NULL, null=True, blank=True, related_name='exceptions')
    exception_code = models.CharField(max_length=50)
    title = models.CharField(max_length=200)
    severity = models.CharField(max_length=16, choices=SEVERITIES, default='MEDIUM')
    status = models.CharField(max_length=16, choices=STATUSES, default='OPEN')
    assigned_owner = models.CharField(max_length=120, default='Control Tower Analyst')
    sla_due_at = models.DateTimeField(null=True, blank=True)
    root_cause = models.TextField(blank=True, default='')
    resolution_notes = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'tms_exceptions'
        ordering = ['-created_at']


# ==========================================
# 22. LEG-LEVEL CHARGES & CONTROLLED REVERSALS
# ==========================================
class TmsLegCharge(TenantAwareModel):
    CHARGE_TYPES = (
        ('FREIGHT', 'Linehaul / Freight Rate'),
        ('FUEL', 'Fuel / BAF / FSC Surcharge'),
        ('TERMINAL', 'THC / Terminal / Handling'),
        ('CUSTOMS', 'Customs & Compliance Fee'),
        ('ACCESSORIAL', 'Detention / Demurrage / Waiting'),
    )
    BILLING_STATUSES = (('ACCRUED', 'Accrued'), ('POSTED', 'Posted'), ('REVERSED', 'Reversed'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='tms_leg_charges', db_index=True)
    shipment = models.ForeignKey(TmsShipment, on_delete=models.CASCADE, related_name='leg_charges')
    leg = models.ForeignKey(TmsShipmentLeg, on_delete=models.SET_NULL, null=True, blank=True, related_name='charges')
    charge_type = models.CharField(max_length=24, choices=CHARGE_TYPES, default='FREIGHT')
    description = models.CharField(max_length=200)
    buy_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    sell_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=10, default='USD')
    exchange_rate_snapshot = models.DecimalField(max_digits=10, decimal_places=4, default=Decimal('1.0000'))
    billing_status = models.CharField(max_length=16, choices=BILLING_STATUSES, default='ACCRUED')
    is_reversed = models.BooleanField(default=False)
    reversal_of = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='reversals')

    class Meta:
        db_table = 'tms_leg_charges'
        ordering = ['-created_at']


# ==========================================
# 23. CARGO CLAIMS & INTEGRATION MONITOR
# ==========================================
class TmsClaim(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='tms_claims', db_index=True)
    shipment = models.ForeignKey(TmsShipment, on_delete=models.CASCADE, related_name='claims')
    claim_number = models.CharField(max_length=64, unique=True)
    claim_type = models.CharField(max_length=32, default='DAMAGE')
    claimed_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    settled_amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    currency = models.CharField(max_length=10, default='USD')
    status = models.CharField(max_length=24, default='OPEN')
    evidence_notes = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'tms_claims'
        ordering = ['-created_at']


class TmsIntegrationEvent(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='tms_integrations', db_index=True)
    shipment = models.ForeignKey(TmsShipment, on_delete=models.SET_NULL, null=True, blank=True, related_name='integration_events')
    adapter_type = models.CharField(max_length=32, default='OCEAN_EDI')
    direction = models.CharField(max_length=16, default='OUTBOUND')
    external_ref = models.CharField(max_length=120, blank=True, default='')
    payload_json = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=24, default='QUEUED')
    retry_count = models.PositiveIntegerField(default=0)
    is_simulated = models.BooleanField(default=True)
    last_error = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'tms_integration_events'
        ordering = ['-created_at']


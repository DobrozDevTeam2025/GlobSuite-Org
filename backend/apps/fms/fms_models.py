from decimal import Decimal
from django.db import models
from django.utils import timezone
from common.models import BaseModel


class FmsDepot(BaseModel):
    """Regional fleet depot, branch, or workshop facility."""
    DEPOT_TYPE_CHOICES = (
        ('CENTRAL_HUB', 'Central Fleet Hub'),
        ('REGIONAL_DEPOT', 'Regional Depot'),
        ('WORKSHOP_YARD', 'Dedicated Maintenance Workshop'),
        ('PORT_TERMINAL', 'Port/Terminal Shuttle Yard'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_depots', null=True, blank=True)
    code = models.CharField(max_length=50, unique=True, db_index=True)
    name = models.CharField(max_length=255)
    depot_type = models.CharField(max_length=50, choices=DEPOT_TYPE_CHOICES, default='REGIONAL_DEPOT')
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    country = models.CharField(max_length=100, default='Germany')
    postal_code = models.CharField(max_length=30)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, default=50.1109)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, default=8.6821)
    capacity_vehicles = models.PositiveIntegerField(default=50)
    has_workshop = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    timezone = models.CharField(max_length=64, default='Europe/Berlin')
    legal_entity_name = models.CharField(max_length=150, default='GlobSuite Fleet Ops GmbH')
    workshop_bays_count = models.PositiveIntegerField(default=6)

    class Meta:
        db_table = 'fms_depots'
        ordering = ['code']

    def __str__(self):
        return f"{self.code} - {self.name} ({self.city})"


class FmsVehicleCategory(BaseModel):
    """Classification of commercial vehicle types."""
    CATEGORY_TYPES = (
        ('TRACTOR_UNIT', 'Heavy Tractor Unit (4x2 / 6x2 / 6x4)'),
        ('RIGID_TRUCK', 'Rigid Truck (LTL / Box / Curtain)'),
        ('VAN', 'Delivery Van / Light Commercial Vehicle'),
        ('ELECTRIC_VAN', 'Electric Delivery Van (EV)'),
        ('REEFER_TRUCK', 'Temperature Controlled Reefer'),
        ('TANKER', 'Liquid / Bulk Tanker'),
        ('BUS', 'Commercial Passenger Bus / Coach'),
    )

    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=100)
    category_type = models.CharField(max_length=50, choices=CATEGORY_TYPES, default='RIGID_TRUCK')
    description = models.TextField(blank=True)
    axle_count = models.PositiveIntegerField(default=2)
    default_gvw_tonnes = models.DecimalField(max_digits=6, decimal_places=2, default=7.5)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'fms_vehicle_categories'

    def __str__(self):
        return f"{self.name} ({self.code})"


class FmsVehicle(BaseModel):
    """Primary commercial vehicle asset record."""
    OWNERSHIP_CHOICES = (
        ('OWNED', 'Company Owned'),
        ('LEASED', 'Commercial Lease'),
        ('RENTED', 'Short-Term Rental'),
        ('SUBCONTRACTED', 'Subcontractor / Partner'),
    )
    STATUS_CHOICES = (
        ('AVAILABLE', 'Available for Dispatch'),
        ('ASSIGNED', 'Assigned to Trip'),
        ('ON_TRIP', 'Active on Road / In Transit'),
        ('MAINTENANCE', 'In Workshop / Scheduled Service'),
        ('GROUNDED', 'Safety Grounded (Out of Service)'),
        ('DECOMMISSIONED', 'Decommissioned / Sold'),
    )
    FUEL_CHOICES = (
        ('DIESEL', 'Diesel Euro VI'),
        ('ELECTRIC', '100% Battery Electric (BEV)'),
        ('HYBRID', 'Diesel Hybrid'),
        ('CNG_LNG', 'Compressed / Liquefied Natural Gas'),
        ('HYDROGEN', 'Hydrogen Fuel Cell'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_vehicles', null=True, blank=True)
    depot = models.ForeignKey(FmsDepot, on_delete=models.SET_NULL, null=True, related_name='vehicles')
    category = models.ForeignKey(FmsVehicleCategory, on_delete=models.PROTECT, related_name='vehicles')
    fleet_number = models.CharField(max_length=50, unique=True, db_index=True)
    vin = models.CharField(max_length=50, unique=True, db_index=True)
    plate_number = models.CharField(max_length=50, unique=True, db_index=True)
    registration_country = models.CharField(max_length=100, default='Germany')
    make = models.CharField(max_length=100)
    model = models.CharField(max_length=100)
    year = models.PositiveIntegerField(default=2024)
    ownership_type = models.CharField(max_length=30, choices=OWNERSHIP_CHOICES, default='OWNED')
    fuel_type = models.CharField(max_length=30, choices=FUEL_CHOICES, default='DIESEL')
    emission_class = models.CharField(max_length=30, default='EURO_6')
    payload_capacity_kg = models.DecimalField(max_digits=10, decimal_places=2, default=3500.0)
    gvw_kg = models.DecimalField(max_digits=10, decimal_places=2, default=7500.0)
    current_odometer_km = models.DecimalField(max_digits=12, decimal_places=1, default=45000.0)
    current_engine_hours = models.DecimalField(max_digits=10, decimal_places=1, default=1250.0)
    assigned_driver = models.ForeignKey('FmsDriver', on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_vehicles')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='AVAILABLE')
    is_grounded = models.BooleanField(default=False)
    grounded_reason = models.TextField(blank=True, null=True)
    last_inspection_date = models.DateField(null=True, blank=True)
    next_service_odometer_km = models.DecimalField(max_digits=12, decimal_places=1, default=60000.0)
    current_lat = models.DecimalField(max_digits=9, decimal_places=6, default=50.1109)
    current_lng = models.DecimalField(max_digits=9, decimal_places=6, default=8.6821)
    last_telematics_update = models.DateTimeField(auto_now=True)
    idempotency_key = models.CharField(max_length=80, blank=True, default='', db_index=True)
    is_deleted = models.BooleanField(default=False, db_index=True)
    archive_reason_code = models.CharField(max_length=60, blank=True, default='')
    archive_notes = models.TextField(blank=True, default='')
    last_edit_reason = models.CharField(max_length=255, blank=True, default='')
    is_in_transit_locked = models.BooleanField(default=False)

    class Meta:
        db_table = 'fms_vehicles'
        ordering = ['fleet_number']

    def __str__(self):
        return f"{self.fleet_number} - {self.plate_number} ({self.make} {self.model})"


class FmsTrailer(BaseModel):
    """Trailers, chassis, and mobile load carrier assets."""
    TRAILER_TYPES = (
        ('CURTAINSIDER', 'Curtainsider Semi-Trailer (Tautliner)'),
        ('BOX_DRY', 'Dry Freight Box Trailer'),
        ('REEFER', 'Refrigerated Cold Chain Trailer'),
        ('CONTAINER_CHASSIS', 'ISO Container Chassis (20ft / 40ft)'),
        ('TANKER', 'Liquid Bulk Tanker'),
        ('FLATBED', 'Heavy Flatbed / Machinery'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_trailers', null=True, blank=True)
    depot = models.ForeignKey(FmsDepot, on_delete=models.SET_NULL, null=True, related_name='trailers')
    trailer_number = models.CharField(max_length=50, unique=True, db_index=True)
    vin = models.CharField(max_length=50, unique=True)
    plate_number = models.CharField(max_length=50, unique=True)
    trailer_type = models.CharField(max_length=50, choices=TRAILER_TYPES, default='CURTAINSIDER')
    length_meters = models.DecimalField(max_digits=5, decimal_places=2, default=13.6)
    payload_capacity_kg = models.DecimalField(max_digits=10, decimal_places=2, default=24000.0)
    tare_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=6500.0)
    is_coupled = models.BooleanField(default=False)
    coupled_to_vehicle = models.ForeignKey(FmsVehicle, on_delete=models.SET_NULL, null=True, blank=True, related_name='coupled_trailers')
    status = models.CharField(max_length=30, default='AVAILABLE')
    reefer_setpoint_c = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    is_deleted = models.BooleanField(default=False, db_index=True)

    class Meta:
        db_table = 'fms_trailers'

    def __str__(self):
        return f"{self.trailer_number} ({self.trailer_type})"


class FmsDriver(BaseModel):
    """Commercial driver registry and workforce profile."""
    LICENCE_CLASS_CHOICES = (
        ('CLASS_CE', 'Class CE (Articulated Heavy Truck + Trailer)'),
        ('CLASS_C', 'Class C (Rigid Commercial Truck > 3.5t)'),
        ('CLASS_C1', 'Class C1 (Medium Commercial Truck 3.5t-7.5t)'),
        ('CLASS_B', 'Class B (Light Commercial Van <= 3.5t)'),
    )
    DUTY_STATUS_CHOICES = (
        ('OFF_DUTY', 'Off Duty / Rest Period'),
        ('ON_DUTY', 'On Duty (Depot / Pre-Trip)'),
        ('DRIVING', 'Driving (Tachograph Active)'),
        ('RESTING', 'Mandatory Break / Daily Rest'),
        ('LEAVE', 'On Approved Leave'),
        ('SUSPENDED', 'Compliance / Disciplinary Suspension'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_drivers', null=True, blank=True)
    home_depot = models.ForeignKey(FmsDepot, on_delete=models.SET_NULL, null=True, related_name='drivers')
    driver_code = models.CharField(max_length=50, unique=True, db_index=True)
    full_name = models.CharField(max_length=255)
    phone_number = models.CharField(max_length=50)
    email = models.EmailField(blank=True, null=True)
    licence_number = models.CharField(max_length=50, unique=True)
    licence_class = models.CharField(max_length=30, choices=LICENCE_CLASS_CHOICES, default='CLASS_CE')
    licence_country = models.CharField(max_length=100, default='Germany')
    licence_expiry_date = models.DateField()
    duty_status = models.CharField(max_length=30, choices=DUTY_STATUS_CHOICES, default='OFF_DUTY')
    total_driving_hours_today = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    safety_score = models.DecimalField(max_digits=5, decimal_places=2, default=98.5)
    is_active = models.BooleanField(default=True)
    is_blocked = models.BooleanField(default=False)
    block_reason = models.TextField(blank=True, null=True)
    idempotency_key = models.CharField(max_length=80, blank=True, default='', db_index=True)
    is_deleted = models.BooleanField(default=False, db_index=True)
    archive_reason_code = models.CharField(max_length=60, blank=True, default='')
    last_edit_reason = models.CharField(max_length=255, blank=True, default='')

    class Meta:
        db_table = 'fms_drivers'
        ordering = ['driver_code']

    def __str__(self):
        return f"{self.driver_code} - {self.full_name}"


class FmsDriverQualification(BaseModel):
    """Driver certifications, ADR hazard permits, and safety credentials."""
    driver = models.ForeignKey(FmsDriver, on_delete=models.CASCADE, related_name='qualifications')
    qualification_type = models.CharField(max_length=100)
    certificate_number = models.CharField(max_length=100)
    issuing_authority = models.CharField(max_length=150)
    issue_date = models.DateField()
    expiry_date = models.DateField()
    is_valid = models.BooleanField(default=True)

    class Meta:
        db_table = 'fms_driver_qualifications'

    def __str__(self):
        return f"{self.driver.driver_code} - {self.qualification_type}"


class FmsVehicleAssignment(BaseModel):
    """Shift and trip assignment linking vehicle and driver."""
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='assignments')
    driver = models.ForeignKey(FmsDriver, on_delete=models.CASCADE, related_name='assignments')
    depot = models.ForeignKey(FmsDepot, on_delete=models.SET_NULL, null=True)
    shift_start = models.DateTimeField()
    shift_end = models.DateTimeField(null=True, blank=True)
    initial_odometer_km = models.DecimalField(max_digits=12, decimal_places=1)
    return_odometer_km = models.DecimalField(max_digits=12, decimal_places=1, null=True, blank=True)
    status = models.CharField(max_length=30, default='ACTIVE')
    handover_notes = models.TextField(blank=True)

    class Meta:
        db_table = 'fms_vehicle_assignments'


class FmsTrip(BaseModel):
    """Transport movement leg coordinated with TMS."""
    TRIP_STATUS_CHOICES = (
        ('SCHEDULED', 'Trip Scheduled'),
        ('DISPATCHED', 'Dispatched / Rolling'),
        ('IN_TRANSIT', 'In Transit on Highway'),
        ('ARRIVED_DEST', 'Arrived at Destination'),
        ('COMPLETED', 'Completed & Inspected'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_trips', null=True, blank=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.PROTECT, related_name='trips')
    driver = models.ForeignKey(FmsDriver, on_delete=models.PROTECT, related_name='trips')
    trailer = models.ForeignKey(FmsTrailer, on_delete=models.SET_NULL, null=True, blank=True, related_name='trips')
    trip_number = models.CharField(max_length=50, unique=True, db_index=True)
    tms_reference = models.CharField(max_length=100, blank=True, null=True)
    route_name = models.CharField(max_length=255)
    origin_city = models.CharField(max_length=100)
    destination_city = models.CharField(max_length=100)
    planned_departure = models.DateTimeField()
    actual_departure = models.DateTimeField(null=True, blank=True)
    planned_arrival = models.DateTimeField()
    actual_arrival = models.DateTimeField(null=True, blank=True)
    total_distance_km = models.DecimalField(max_digits=8, decimal_places=1, default=320.0)
    cargo_description = models.CharField(max_length=255, default='General Merchandise')
    cargo_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=12500.0)
    status = models.CharField(max_length=30, choices=TRIP_STATUS_CHOICES, default='SCHEDULED')
    idempotency_key = models.CharField(max_length=80, blank=True, default='', db_index=True)
    is_deleted = models.BooleanField(default=False, db_index=True)
    last_edit_reason = models.CharField(max_length=255, blank=True, default='')

    class Meta:
        db_table = 'fms_trips'
        ordering = ['-planned_departure']

    def __str__(self):
        return f"{self.trip_number}: {self.origin_city} -> {self.destination_city}"


class FmsTelematicsDevice(BaseModel):
    """GPS and onboard telematics hardware gateway."""
    device_serial = models.CharField(max_length=100, unique=True)
    imei = models.CharField(max_length=50, unique=True)
    sim_number = models.CharField(max_length=50, blank=True)
    vehicle = models.OneToOneField(FmsVehicle, on_delete=models.SET_NULL, null=True, blank=True, related_name='telematics_device')
    firmware_version = models.CharField(max_length=50, default='v4.12.0')
    protocol_type = models.CharField(max_length=50, default='CANBUS_FMS')
    is_online = models.BooleanField(default=True)
    last_ping_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'fms_telematics_devices'


class FmsGpsPosition(BaseModel):
    """High-frequency GPS and vehicle telemetry feed."""
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='gps_positions')
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    speed_kmh = models.DecimalField(max_digits=6, decimal_places=2, default=0.0)
    heading_degrees = models.PositiveIntegerField(default=0)
    altitude_meters = models.DecimalField(max_digits=6, decimal_places=1, default=110.0)
    ignition_on = models.BooleanField(default=True)
    fuel_percent = models.DecimalField(max_digits=5, decimal_places=2, default=85.0)
    battery_soc_percent = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    odometer_km = models.DecimalField(max_digits=12, decimal_places=1, default=45000.0)
    device = models.ForeignKey(FmsTelematicsDevice, on_delete=models.SET_NULL, null=True, blank=True, related_name='positions')
    source = models.CharField(max_length=40, default='CANBUS_OEM')
    event_time = models.DateTimeField(default=timezone.now, db_index=True)
    ingestion_time = models.DateTimeField(default=timezone.now)
    gps_accuracy_m = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('4.50'))
    is_stale = models.BooleanField(default=False)
    recorded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'fms_gps_positions'
        ordering = ['-recorded_at']


class FmsGeofence(BaseModel):
    """Geofenced zones for arrival detection and route corridors."""
    name = models.CharField(max_length=150)
    geofence_type = models.CharField(max_length=50, default='DEPOT')
    center_lat = models.DecimalField(max_digits=9, decimal_places=6)
    center_lng = models.DecimalField(max_digits=9, decimal_places=6)
    radius_meters = models.PositiveIntegerField(default=500)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'fms_geofences'

    def __str__(self):
        return f"{self.name} ({self.geofence_type})"


class FmsMaintenancePlan(BaseModel):
    """Preventive service schedule templates."""
    name = models.CharField(max_length=150)
    plan_code = models.CharField(max_length=50, unique=True)
    vehicle_category = models.ForeignKey(FmsVehicleCategory, on_delete=models.CASCADE)
    interval_km = models.PositiveIntegerField(default=20000)
    interval_months = models.PositiveIntegerField(default=6)
    checklist_description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'fms_maintenance_plans'

    def __str__(self):
        return f"{self.plan_code} - {self.name}"


class FmsWorkOrder(BaseModel):
    """Preventive and corrective workshop repair orders."""
    PRIORITY_CHOICES = (
        ('CRITICAL', 'Critical Grounding Fault'),
        ('HIGH', 'High Priority Service'),
        ('MEDIUM', 'Medium Routine Work'),
        ('LOW', 'Low / Cosmetic Fix'),
    )
    STATUS_CHOICES = (
        ('OPEN', 'Open Work Order'),
        ('IN_PROGRESS', 'Technician in Bay'),
        ('AWAITING_PARTS', 'Awaiting Spare Parts'),
        ('COMPLETED', 'Repair Completed'),
        ('RELEASED_TO_SERVICE', 'Released to Service by QC'),
    )

    order_number = models.CharField(max_length=50, unique=True, db_index=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='work_orders')
    depot = models.ForeignKey(FmsDepot, on_delete=models.SET_NULL, null=True)
    maintenance_plan = models.ForeignKey(FmsMaintenancePlan, on_delete=models.SET_NULL, null=True, blank=True)
    work_type = models.CharField(max_length=50, default='SCHEDULED_PREVENTIVE')
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='MEDIUM')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='OPEN')
    technician_name = models.CharField(max_length=150, default='Klaus Meyer')
    description = models.TextField()
    estimated_downtime_hours = models.DecimalField(max_digits=5, decimal_places=1, default=4.0)
    actual_downtime_hours = models.DecimalField(max_digits=5, decimal_places=1, default=0.0)
    estimated_cost = models.DecimalField(max_digits=10, decimal_places=2, default=450.00)
    actual_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    release_approved_by = models.CharField(max_length=150, blank=True, null=True)
    released_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'fms_work_orders'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.order_number} ({self.vehicle.fleet_number})"


class FmsInspection(BaseModel):
    """Pre-trip and post-trip digital vehicle inspections."""
    RESULT_CHOICES = (
        ('PASSED', 'Passed (Ready to Drive)'),
        ('PASSED_WITH_DEFECTS', 'Passed with Minor Monitor Items'),
        ('FAILED_GROUNDED', 'Failed - Vehicle Grounded'),
    )

    inspection_code = models.CharField(max_length=50, unique=True, db_index=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='inspections')
    driver = models.ForeignKey(FmsDriver, on_delete=models.CASCADE, related_name='inspections')
    inspection_type = models.CharField(max_length=50, default='PRE_TRIP')
    odometer_km = models.DecimalField(max_digits=12, decimal_places=1)
    overall_result = models.CharField(max_length=30, choices=RESULT_CHOICES, default='PASSED')
    inspector_signature = models.TextField(blank=True)
    notes = models.TextField(blank=True)
    inspected_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'fms_inspections'
        ordering = ['-inspected_at']

    def __str__(self):
        return f"{self.inspection_code} - {self.vehicle.fleet_number} ({self.overall_result})"


class FmsDefect(BaseModel):
    """Individual defect item logged during inspection or road service."""
    inspection = models.ForeignKey(FmsInspection, on_delete=models.CASCADE, related_name='defects')
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='defects')
    defect_title = models.CharField(max_length=255)
    component_area = models.CharField(max_length=100, default='BRAKES')
    severity = models.CharField(max_length=50, default='SAFETY_CRITICAL_GROUND')
    is_grounded_defect = models.BooleanField(default=False)
    is_resolved = models.BooleanField(default=False)
    resolved_work_order = models.ForeignKey(FmsWorkOrder, on_delete=models.SET_NULL, null=True, blank=True)
    reported_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'fms_defects'


class FmsFuelTransaction(BaseModel):
    """Fuel card transactions and diesel consumption records."""
    transaction_code = models.CharField(max_length=50, unique=True, db_index=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='fuel_transactions')
    driver = models.ForeignKey(FmsDriver, on_delete=models.SET_NULL, null=True, blank=True)
    fuel_card_number = models.CharField(max_length=50)
    fuel_station = models.CharField(max_length=150)
    fuel_type = models.CharField(max_length=30, default='DIESEL')
    volume_liters = models.DecimalField(max_digits=8, decimal_places=2)
    unit_price = models.DecimalField(max_digits=6, decimal_places=3, default=1.650)
    total_cost = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default='EUR')
    odometer_km = models.DecimalField(max_digits=12, decimal_places=1)
    calculated_consumption_l_per_100km = models.DecimalField(max_digits=6, decimal_places=2, default=28.5)
    is_anomaly = models.BooleanField(default=False)
    anomaly_reason = models.CharField(max_length=255, blank=True, null=True)
    transaction_date = models.DateTimeField()

    class Meta:
        db_table = 'fms_fuel_transactions'
        ordering = ['-transaction_date']

    def __str__(self):
        return f"{self.transaction_code} ({self.vehicle.fleet_number}): {self.volume_liters}L"


class FmsChargingSession(BaseModel):
    """Electric vehicle charging energy consumption records."""
    session_code = models.CharField(max_length=50, unique=True, db_index=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='charging_sessions')
    charging_station = models.CharField(max_length=150)
    charger_type = models.CharField(max_length=50, default='CCS2_DC_FAST')
    start_soc_percent = models.DecimalField(max_digits=5, decimal_places=2, default=18.0)
    end_soc_percent = models.DecimalField(max_digits=5, decimal_places=2, default=85.0)
    energy_kwh = models.DecimalField(max_digits=8, decimal_places=2, default=65.4)
    duration_minutes = models.PositiveIntegerField(default=45)
    cost = models.DecimalField(max_digits=10, decimal_places=2, default=26.16)
    currency = models.CharField(max_length=10, default='EUR')
    session_date = models.DateTimeField()

    class Meta:
        db_table = 'fms_charging_sessions'
        ordering = ['-session_date']


class FmsComplianceDoc(BaseModel):
    """Statutory vehicle and driver documents with expiration tracking."""
    DOC_STATUS_CHOICES = (
        ('VALID', 'Compliant & Valid'),
        ('EXPIRING_SOON', 'Expiring Within 30 Days'),
        ('EXPIRED', 'Expired - Legal Hold'),
    )

    document_code = models.CharField(max_length=50, unique=True, db_index=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, null=True, blank=True, related_name='compliance_docs')
    driver = models.ForeignKey(FmsDriver, on_delete=models.CASCADE, null=True, blank=True, related_name='compliance_docs')
    document_type = models.CharField(max_length=100)
    document_number = models.CharField(max_length=100)
    issuing_country = models.CharField(max_length=100, default='Germany')
    issue_date = models.DateField()
    expiry_date = models.DateField()
    status = models.CharField(max_length=30, choices=DOC_STATUS_CHOICES, default='VALID')
    document_file_url = models.CharField(max_length=255, blank=True)

    class Meta:
        db_table = 'fms_compliance_docs'
        ordering = ['expiry_date']

    def __str__(self):
        return f"{self.document_code} - {self.document_type} ({self.status})"


class FmsIncident(BaseModel):
    """Safety incidents, accidents, near misses, and claims."""
    INCIDENT_TYPES = (
        ('COLLISION_ACCIDENT', 'Traffic Collision Accident'),
        ('CARGO_DAMAGE', 'Cargo Damage in Transit'),
        ('NEAR_MISS', 'Safety Near-Miss'),
        ('BREAKDOWN', 'Major Mechanical Breakdown'),
        ('SPILL_HAZMAT', 'Hazardous Spill / Environmental'),
    )

    incident_number = models.CharField(max_length=50, unique=True, db_index=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='incidents')
    driver = models.ForeignKey(FmsDriver, on_delete=models.SET_NULL, null=True, blank=True)
    trip = models.ForeignKey(FmsTrip, on_delete=models.SET_NULL, null=True, blank=True)
    incident_type = models.CharField(max_length=50, choices=INCIDENT_TYPES, default='COLLISION_ACCIDENT')
    severity = models.CharField(max_length=30, default='MINOR')
    location = models.CharField(max_length=255)
    incident_date = models.DateTimeField()
    description = models.TextField()
    root_cause = models.TextField(blank=True)
    preventive_actions = models.TextField(blank=True)
    estimated_damage_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    insurance_claim_number = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=30, default='REPORTED')

    class Meta:
        db_table = 'fms_incidents'
        ordering = ['-incident_date']

    def __str__(self):
        return f"{self.incident_number} - {self.incident_type}"


class FmsFleetCost(BaseModel):
    """Cost allocation ledger per vehicle, depot, and trip."""
    cost_code = models.CharField(max_length=50, unique=True, db_index=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='costs')
    trip = models.ForeignKey(FmsTrip, on_delete=models.SET_NULL, null=True, blank=True)
    cost_category = models.CharField(max_length=50)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default='EUR')
    cost_date = models.DateField()
    allocated_depot = models.ForeignKey(FmsDepot, on_delete=models.SET_NULL, null=True)

    class Meta:
        db_table = 'fms_fleet_costs'
        ordering = ['-cost_date']


# ==============================================================================
# ENTERPRISE FMS EXPANSION MODELS (14 New Tables, Prefixed with fms_)
# ==============================================================================

class FmsTrailerTelemetry(BaseModel):
    """Smart trailer cargo sensing: reefer setpoints, door open alerts & load volume."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_trailer_telemetry', null=True, blank=True)
    trailer = models.ForeignKey(FmsTrailer, on_delete=models.CASCADE, related_name='telemetry_logs')
    sensor_id = models.CharField(max_length=80)
    setpoint_temp_c = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('4.00'))
    actual_temp_c = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('4.20'))
    door_open = models.BooleanField(default=False)
    load_volume_pct = models.DecimalField(max_digits=5, decimal_places=1, default=Decimal('78.0'))
    is_excursion = models.BooleanField(default=False, db_index=True)
    event_time = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = 'fms_trailer_telemetry'
        ordering = ['-event_time']


class FmsDashcamEvent(BaseModel):
    """AI Video Safety & Driver Coaching workflow events."""
    EVENT_TYPES = (
        ('HARSH_BRAKING', 'Harsh Braking'),
        ('TAILGATING', 'Forward Collision / Tailgating'),
        ('DISTRACTED_DRIVING', 'Driver Distraction / Phone'),
        ('FATIGUE_DROWSINESS', 'Drowsiness / Yawning Alert'),
        ('LANE_DEPARTURE', 'Unindicated Lane Departure'),
    )
    COACH_STATUS = (
        ('PENDING_REVIEW', 'Pending Review'),
        ('COACHED', 'Coached & Signed'),
        ('DISPUTED', 'Disputed / Cleared'),
    )
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_dashcam_events', null=True, blank=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='dashcam_events')
    driver = models.ForeignKey(FmsDriver, on_delete=models.SET_NULL, null=True, blank=True, related_name='dashcam_events')
    event_type = models.CharField(max_length=40, choices=EVENT_TYPES, default='HARSH_BRAKING')
    severity = models.CharField(max_length=20, default='MEDIUM')
    video_clip_url = models.CharField(max_length=255, blank=True, default='')
    coaching_status = models.CharField(max_length=30, choices=COACH_STATUS, default='PENDING_REVIEW')
    coach_notes = models.TextField(blank=True, default='')
    occurred_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = 'fms_dashcam_events'
        ordering = ['-occurred_at']


class FmsCabotagePermit(BaseModel):
    """Cross-border transit, cabotage 3-leg rules, customs e-seals & ECMT permits."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_cabotage_permits', null=True, blank=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='cabotage_permits')
    trip = models.ForeignKey(FmsTrip, on_delete=models.SET_NULL, null=True, blank=True, related_name='cabotage_permits')
    permit_number = models.CharField(max_length=80, unique=True)
    e_seal_number = models.CharField(max_length=80, blank=True, default='')
    host_country = models.CharField(max_length=80, default='France')
    cabotage_leg_count = models.PositiveSmallIntegerField(default=1)
    max_allowed_legs = models.PositiveSmallIntegerField(default=3)
    border_checkpoint = models.CharField(max_length=120, default='Saarbrucken-Forbach')
    status = models.CharField(max_length=30, default='ACTIVE')
    valid_until = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'fms_cabotage_permits'


class FmsEldLog(BaseModel):
    """Tachograph & Electronic Logging Device (ELD / HOS / rest-break compliance)."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_eld_logs', null=True, blank=True)
    driver = models.ForeignKey(FmsDriver, on_delete=models.CASCADE, related_name='eld_logs')
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='eld_logs')
    log_date = models.DateField(default=timezone.localdate)
    driving_minutes = models.PositiveIntegerField(default=0)
    on_duty_minutes = models.PositiveIntegerField(default=0)
    rest_break_minutes = models.PositiveIntegerField(default=45)
    hos_violation = models.BooleanField(default=False)
    tachograph_download_ref = models.CharField(max_length=100, blank=True, default='')

    class Meta:
        db_table = 'fms_eld_logs'
        ordering = ['-log_date']


class FmsTyreAsset(BaseModel):
    """Tyre lifecycle, tread depth, TPMS sensor pressure & retread CPK tracking."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_tyres', null=True, blank=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='tyres')
    serial_number = models.CharField(max_length=80, unique=True)
    axle_position = models.CharField(max_length=30, default='AXLE_1_LEFT')
    tread_depth_mm = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('9.50'))
    tpms_pressure_psi = models.DecimalField(max_digits=6, decimal_places=1, default=Decimal('118.0'))
    retread_count = models.PositiveSmallIntegerField(default=0)
    cost_per_km_eur = models.DecimalField(max_digits=6, decimal_places=4, default=Decimal('0.0185'))
    status = models.CharField(max_length=30, default='IN_SERVICE')

    class Meta:
        db_table = 'fms_tyre_assets'


class FmsTollCharge(BaseModel):
    """EETS / PrePass / E-ZPass automated toll matching & dispute portal."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_tolls', null=True, blank=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='toll_charges')
    trip = models.ForeignKey(FmsTrip, on_delete=models.SET_NULL, null=True, blank=True, related_name='toll_charges')
    provider = models.CharField(max_length=40, default='TOLL_COLLECT_EETS')
    gantry_location = models.CharField(max_length=150, default='A5 Walldorf-Heidelberg')
    amount_eur = models.DecimalField(max_digits=9, decimal_places=2, default=Decimal('24.80'))
    match_status = models.CharField(max_length=30, default='MATCHED')
    dispute_reason = models.CharField(max_length=255, blank=True, default='')
    crossed_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'fms_toll_charges'
        ordering = ['-crossed_at']


class FmsLeaseContract(BaseModel):
    """Asset procurement, leasing contracts, mileage caps & depreciation."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_leases', null=True, blank=True)
    vehicle = models.OneToOneField(FmsVehicle, on_delete=models.CASCADE, related_name='lease_contract')
    contract_number = models.CharField(max_length=80, unique=True)
    lessor_name = models.CharField(max_length=150, default='Daimler Truck Financial')
    monthly_fee_eur = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('2450.00'))
    annual_km_limit = models.PositiveIntegerField(default=140000)
    residual_value_eur = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('42000.00'))
    start_date = models.DateField(default=timezone.localdate)
    end_date = models.DateField(default=timezone.localdate)
    status = models.CharField(max_length=30, default='ACTIVE')

    class Meta:
        db_table = 'fms_lease_contracts'


class FmsCarbonLedger(BaseModel):
    """GLEC / ISO 14083 Scope 1 & Scope 2 carbon accounting ledger."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_carbon_ledger', null=True, blank=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='carbon_entries')
    trip = models.ForeignKey(FmsTrip, on_delete=models.SET_NULL, null=True, blank=True, related_name='carbon_entries')
    scope_category = models.CharField(max_length=20, choices=[('SCOPE_1', 'Scope 1 Diesel/ICE'), ('SCOPE_2', 'Scope 2 EV Grid')], default='SCOPE_1')
    distance_km = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('320.00'))
    fuel_liters_or_kwh = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('92.00'))
    co2e_kg = models.DecimalField(max_digits=12, decimal_places=3, default=Decimal('244.720'))
    methodology = models.CharField(max_length=80, default='GLEC v3 / ISO 14083')
    recorded_date = models.DateField(default=timezone.localdate)

    class Meta:
        db_table = 'fms_carbon_ledger'
        ordering = ['-recorded_date']


class FmsYardMovement(BaseModel):
    """Yard gate-in/out, dock staging & workshop bay slot control."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_yard_movements', null=True, blank=True)
    depot = models.ForeignKey(FmsDepot, on_delete=models.CASCADE, related_name='yard_movements')
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='yard_movements')
    trailer = models.ForeignKey(FmsTrailer, on_delete=models.SET_NULL, null=True, blank=True)
    movement_type = models.CharField(max_length=30, choices=[('GATE_IN', 'Gate-In'), ('DOCK_STAGING', 'Dock Staging'), ('WORKSHOP_BAY', 'Workshop Bay'), ('GATE_OUT', 'Gate-Out')], default='GATE_IN')
    bay_code = models.CharField(max_length=40, default='BAY-A1')
    gate_timestamp = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'fms_yard_movements'
        ordering = ['-gate_timestamp']


class FmsRoleScope(BaseModel):
    """24-role RBAC + ABAC bounds (company, legal_entity, depot, driver, workshop)."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_role_scopes')
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.CASCADE, related_name='fms_role_scopes')
    role_code = models.CharField(max_length=50, db_index=True)
    legal_entity_name = models.CharField(max_length=150, blank=True, default='')
    depot = models.ForeignKey(FmsDepot, on_delete=models.SET_NULL, null=True, blank=True, related_name='user_scopes')
    driver = models.ForeignKey(FmsDriver, on_delete=models.SET_NULL, null=True, blank=True, related_name='user_scopes')
    workshop_code = models.CharField(max_length=60, blank=True, default='')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'fms_role_scopes'


class FmsIntegrationEndpoint(BaseModel):
    """TMS, WMS, ERP, Fuel Card & EETS API adapter configurations."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_integrations', null=True, blank=True)
    name = models.CharField(max_length=120)
    adapter_type = models.CharField(max_length=40, default='FUEL_CARD_DKV')
    endpoint_url = models.CharField(max_length=255)
    is_active = models.BooleanField(default=True)
    last_sync_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'fms_integrations'


class FmsAuditLog(BaseModel):
    """Immutable audit log capturing before/after values & mandatory reason_for_edit."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_audit_logs', null=True, blank=True)
    actor = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='fms_audit_events')
    action = models.CharField(max_length=60, db_index=True)
    entity_type = models.CharField(max_length=60, db_index=True)
    entity_id = models.CharField(max_length=64, db_index=True)
    reason_for_edit = models.CharField(max_length=255, blank=True, default='')
    before_json = models.JSONField(default=dict, blank=True)
    after_json = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'fms_audit_logs'
        ordering = ['-created_at']


class FmsOfflineInspection(BaseModel):
    """Offline-capable driver pre/post inspection cache synced with client_event_uuid deduplication."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_offline_inspections', null=True, blank=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE)
    driver = models.ForeignKey(FmsDriver, on_delete=models.CASCADE)
    client_event_uuid = models.CharField(max_length=80, unique=True, db_index=True)
    inspection_type = models.CharField(max_length=30, default='PRE_TRIP')
    overall_result = models.CharField(max_length=30, default='PASSED')
    payload_json = models.JSONField(default=dict)
    occurred_at_utc = models.DateTimeField()
    synced_inspection = models.ForeignKey(FmsInspection, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        db_table = 'fms_offline_inspections'


class FmsFleetAlert(BaseModel):
    """Real-time operational exception & telematics alert workbench."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_alerts', null=True, blank=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='alerts')
    depot = models.ForeignKey(FmsDepot, on_delete=models.SET_NULL, null=True, blank=True)
    alert_type = models.CharField(max_length=40, default='GEOFENCE_BREACH')
    severity = models.CharField(max_length=20, default='HIGH')
    message = models.CharField(max_length=255)
    is_acknowledged = models.BooleanField(default=False)
    acknowledged_by = models.CharField(max_length=120, blank=True, default='')
    occurred_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = 'fms_fleet_alerts'
        ordering = ['-occurred_at']


class FmsRtiAsset(BaseModel):
    """Returnable Transport Items & Pallet Pooling (Euro pallets, roll cages, GPS bins, cold totes)."""
    ASSET_TYPES = (
        ('EURO_PALLET', 'EPAL Euro Pallet'),
        ('ROLL_CAGE', 'Nestable Roll Cage'),
        ('INSULATED_TOTE', 'Cold Chain Insulated Tote'),
        ('GPS_STILLAGE', 'GPS-Tracked Heavy Stillage'),
    )
    CUSTODY_STATUS = (
        ('AT_DEPOT', 'At Fleet Depot Pool'),
        ('ON_VEHICLE', 'Loaded on Vehicle / Trailer'),
        ('AT_CUSTOMER', 'At Customer / Consignee Site'),
        ('OVERDUE_RETURN', 'Return Overdue'),
    )
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_rti_assets', null=True, blank=True)
    depot = models.ForeignKey(FmsDepot, on_delete=models.SET_NULL, null=True, blank=True, related_name='rti_assets')
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.SET_NULL, null=True, blank=True, related_name='rti_assets')
    trip = models.ForeignKey(FmsTrip, on_delete=models.SET_NULL, null=True, blank=True, related_name='rti_assets')
    asset_tag = models.CharField(max_length=80, unique=True)
    asset_type = models.CharField(max_length=30, choices=ASSET_TYPES, default='EURO_PALLET')
    pool_partner = models.CharField(max_length=120, default='CHEP / EPAL Pool')
    quantity = models.PositiveIntegerField(default=33)
    custody_status = models.CharField(max_length=30, choices=CUSTODY_STATUS, default='AT_DEPOT')
    last_scanned_utc = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'fms_rti_assets'
        ordering = ['-last_scanned_utc']


# ==========================================
# ENTERPRISE TMS COORDINATION, VENDORS, CLAIMS, GEOFENCE & OUTBOX
# ==========================================
class FmsTripReference(BaseModel):
    """Links FMS fleet assignment to authoritative GlobSuite TMS / OMS trip without duplicating TMS routing."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_trip_refs', db_index=True)
    tms_shipment = models.ForeignKey('tms.TmsShipment', on_delete=models.SET_NULL, null=True, blank=True, related_name='fms_trip_refs')
    wms_warehouse = models.ForeignKey('wms.WmsWarehouse', on_delete=models.SET_NULL, null=True, blank=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.PROTECT, related_name='tms_trip_refs')
    driver = models.ForeignKey(FmsDriver, on_delete=models.PROTECT, related_name='tms_trip_refs')
    external_trip_ref = models.CharField(max_length=80, unique=True, db_index=True)
    origin_name = models.CharField(max_length=160, default='Hamburg Depot')
    destination_name = models.CharField(max_length=160, default='Rotterdam Terminal')
    readiness_verified = models.BooleanField(default=True)
    dispatch_status = models.CharField(max_length=24, default='RELEASED')

    class Meta:
        db_table = 'fms_trip_references'
        ordering = ['-created_at']


class FmsVendorContract(BaseModel):
    VENDOR_TYPES = (('WORKSHOP', 'Maintenance Workshop'), ('FUEL', 'Fuel Card Network'), ('CHARGING', 'EV Charging Network'), ('TYRES', 'Tyre Provider'), ('TELEMATICS', 'Telematics Provider'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_vendor_contracts', db_index=True)
    contract_code = models.CharField(max_length=64, unique=True, db_index=True)
    vendor_name = models.CharField(max_length=255)
    vendor_type = models.CharField(max_length=24, choices=VENDOR_TYPES, default='WORKSHOP')
    sla_response_hours = models.PositiveIntegerField(default=4)
    currency = models.CharField(max_length=8, default='EUR')
    annual_budget = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('50000.00'))
    valid_until = models.DateField(default=timezone.now)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'fms_vendor_contracts'
        ordering = ['vendor_name']


class FmsInsuranceClaim(BaseModel):
    CLAIM_STATUSES = (('OPEN', 'Open / Investigating'), ('REPAIR_QUOTED', 'Repair Estimate Submitted'), ('SETTLED', 'Settled & Recovered'), ('CLOSED', 'Closed'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_claims', db_index=True)
    incident = models.ForeignKey(FmsIncident, on_delete=models.CASCADE, related_name='claims')
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='claims')
    claim_number = models.CharField(max_length=64, unique=True, db_index=True)
    policy_number = models.CharField(max_length=80, default='POL-FLEET-EU-2027')
    claimed_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    excess_deductible = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('1000.00'))
    settled_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=8, default='EUR')
    status = models.CharField(max_length=24, choices=CLAIM_STATUSES, default='OPEN')
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'fms_insurance_claims'
        ordering = ['-created_at']


class FmsGeofenceEvent(BaseModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_geofence_events', db_index=True)
    vehicle = models.ForeignKey(FmsVehicle, on_delete=models.CASCADE, related_name='geofence_events')
    geofence = models.ForeignKey(FmsGeofence, on_delete=models.CASCADE, related_name='events')
    event_type = models.CharField(max_length=24, default='ENTRY')  # ENTRY, EXIT, RESTRICTED_BREACH
    idempotency_key = models.CharField(max_length=128, db_index=True)
    accuracy_meters = models.DecimalField(max_digits=6, decimal_places=1, default=Decimal('8.0'))
    occurred_at_utc = models.DateTimeField(default=timezone.now)
    is_simulated = models.BooleanField(default=True)

    class Meta:
        db_table = 'fms_geofence_events'
        unique_together = ('company', 'idempotency_key')
        ordering = ['-occurred_at_utc']


class FmsIntegrationMessage(BaseModel):
    STATUSES = (('PENDING', 'Pending'), ('RETRYING', 'Retrying'), ('DELIVERED', 'Delivered'), ('DEAD_LETTER', 'Dead-Letter Queue'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fms_integration_msgs', db_index=True)
    message_id = models.CharField(max_length=64, unique=True, db_index=True)
    target_system = models.CharField(max_length=48, default='GLOBSUITE_TMS')
    event_type = models.CharField(max_length=64)  # VehicleCreated, VehicleGrounded, TripAssigned, DispatchReleased, WorkOrderCompleted
    correlation_id = models.CharField(max_length=100)
    idempotency_key = models.CharField(max_length=128, db_index=True)
    payload = models.JSONField(default=dict)
    status = models.CharField(max_length=20, choices=STATUSES, default='DELIVERED')
    retry_count = models.PositiveIntegerField(default=0)
    max_retries = models.PositiveIntegerField(default=3)
    last_error = models.TextField(blank=True)
    is_simulated = models.BooleanField(default=True)

    class Meta:
        db_table = 'fms_integration_messages'
        ordering = ['-created_at']

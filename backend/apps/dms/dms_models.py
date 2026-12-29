from decimal import Decimal
import uuid
from django.db import models
from django.utils import timezone
from apps.companies.models import Company


class DmsHub(models.Model):
    """Network depots, regional hubs and cross-dock centers."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_hubs')
    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=200)
    hub_type = models.CharField(
        max_length=50,
        choices=[
            ('AIR_GATEWAY', 'International Air Cargo Gateway'),
            ('PORT_DEPOT', 'Maritime Port Drayage Depot'),
            ('REGIONAL_CROSSDOCK', 'Regional Cross-Dock Facility'),
            ('METRO_LASTMILE', 'Metropolitan Last-Mile Depot')
        ],
        default='METRO_LASTMILE'
    )
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    country = models.CharField(max_length=100, default='Germany')
    postal_code = models.CharField(max_length=30)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, default=50.1109)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, default=8.6821)
    daily_capacity_parcels = models.PositiveIntegerField(default=5000)
    timezone = models.CharField(max_length=64, default='UTC')
    geofence_radius_m = models.PositiveIntegerField(default=250)
    is_active = models.BooleanField(default=True)
    is_deleted = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_hubs'
        verbose_name = 'DMS Hub & Depot'

    def __str__(self):
        return f"{self.code} - {self.name} ({self.city})"


class DmsDeliveryZone(models.Model):
    """Geographic service territories and postal code clusters."""
    hub = models.ForeignKey(DmsHub, on_delete=models.CASCADE, related_name='zones')
    zone_code = models.CharField(max_length=50)
    name = models.CharField(max_length=150)
    postal_prefixes = models.CharField(max_length=255, help_text="Comma-separated postal code prefixes, e.g. 60311,60313,60329")
    service_speed = models.CharField(
        max_length=50,
        choices=[
            ('SAME_DAY_METRO', 'Same-Day Metro Rapid'),
            ('NEXT_DAY_STANDARD', 'Next-Day Express'),
            ('SCHEDULED_SLOT', 'Time-Definite Appointment Slot'),
            ('REMOTE_EXPEDITE', 'Remote Rural Expedited')
        ],
        default='NEXT_DAY_STANDARD'
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'dms_delivery_zones'
        unique_together = ('hub', 'zone_code')

    def __str__(self):
        return f"{self.zone_code} ({self.name}) - {self.hub.code}"


class DmsServiceCatalogue(models.Model):
    """Available delivery service levels, promised SLAs and special handling."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, null=True, blank=True, related_name='dms_services')
    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=150)
    sla_target_hours = models.PositiveIntegerField(default=24)
    requires_signature = models.BooleanField(default=True)
    requires_photo_pod = models.BooleanField(default=True)
    requires_otp = models.BooleanField(default=False)
    is_cold_chain = models.BooleanField(default=False)
    is_white_glove = models.BooleanField(default=False)
    is_hazmat = models.BooleanField(default=False)
    sla_breach_penalty_eur = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('15.00'))
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'dms_services'

    def __str__(self):
        return f"{self.code} - {self.name}"


class DmsDeliverySlot(models.Model):
    """Customer delivery appointment windows and capacity meters."""
    hub = models.ForeignKey(DmsHub, on_delete=models.CASCADE, related_name='slots')
    slot_name = models.CharField(max_length=100) # e.g. "Morning Express 08:00 - 12:00"
    slot_date = models.DateField(null=True, blank=True)
    start_time = models.TimeField()
    end_time = models.TimeField()
    max_stops = models.PositiveIntegerField(default=35)
    booked_stops = models.PositiveIntegerField(default=0)
    is_blackout = models.BooleanField(default=False)
    cutoff_minutes_before = models.PositiveIntegerField(default=60)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'dms_delivery_slots'

    def __str__(self):
        return f"{self.slot_name} ({self.hub.code})"


class DmsDriver(models.Model):
    """Driver, courier and mobile delivery agent master."""
    hub = models.ForeignKey(DmsHub, on_delete=models.CASCADE, related_name='drivers')
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='dms_driver_profiles')
    driver_code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=150)
    phone = models.CharField(max_length=50)
    license_type = models.CharField(max_length=50, default='Class B Commercial')
    vehicle_type = models.CharField(
        max_length=50,
        choices=[
            ('ELECTRIC_VAN', 'Electric Delivery Van (EV)'),
            ('CURTAINSIDE_TRUCK', 'Curtainside 7.5t Truck'),
            ('TEMPERATURE_CONTROLLED_VAN', 'Reefer Van (-20C to +4C)'),
            ('CARGO_BIKE', 'Urban Cargo e-Bike')
        ],
        default='ELECTRIC_VAN'
    )
    current_lat = models.DecimalField(max_digits=9, decimal_places=6, default=50.1109)
    current_lng = models.DecimalField(max_digits=9, decimal_places=6, default=8.6821)
    eld_hours_remaining_min = models.PositiveIntegerField(default=540)
    status = models.CharField(
        max_length=50,
        choices=[
            ('AVAILABLE', 'Available at Depot'),
            ('ON_DUTY', 'On Duty / Preparing Route'),
            ('OUT_ON_DELIVERY', 'Out on Route Execution'),
            ('OFF_DUTY', 'Off Duty')
        ],
        default='AVAILABLE'
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'dms_drivers'

    def __str__(self):
        return f"{self.driver_code} - {self.name} ({self.status})"


class DmsCarrierPartner(models.Model):
    """3PL, subcontractor and external carrier partner network."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, null=True, blank=True, related_name='dms_carriers')
    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=150)
    contact_email = models.EmailField()
    service_coverage = models.CharField(max_length=255, default='EU Nationwide & Cross-Border')
    sla_target_pct = models.DecimalField(max_digits=5, decimal_places=2, default=98.50)
    rating_score = models.DecimalField(max_digits=3, decimal_places=2, default=4.85)
    edi_supported = models.BooleanField(default=True)
    webhook_url = models.CharField(max_length=255, blank=True, default='')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'dms_carriers'

    def __str__(self):
        return f"{self.code} - {self.name}"


class DmsRouteWave(models.Model):
    """Grouped route wave and dispatch sequence."""
    hub = models.ForeignKey(DmsHub, on_delete=models.CASCADE, related_name='route_waves')
    wave_number = models.CharField(max_length=50, unique=True)
    wave_date = models.DateField(default=timezone.now)
    shift = models.CharField(max_length=50, default='Morning Shift')
    driver = models.ForeignKey(DmsDriver, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_waves')
    carrier = models.ForeignKey(DmsCarrierPartner, on_delete=models.SET_NULL, null=True, blank=True, related_name='carrier_waves')
    total_stops = models.PositiveIntegerField(default=0)
    total_packages = models.PositiveIntegerField(default=0)
    planned_distance_km = models.DecimalField(max_digits=7, decimal_places=2, default=42.50)
    planning_mode = models.CharField(max_length=20, choices=[('MANUAL', 'Manual'), ('AUTOMATED', 'Automated')], default='MANUAL')
    assignment_mode = models.CharField(max_length=20, choices=[('MANUAL', 'Manual'), ('AUTOMATED', 'Automated')], default='MANUAL')
    dispatch_mode = models.CharField(max_length=20, choices=[('MANUAL', 'Manual'), ('AUTOMATED', 'Automated')], default='MANUAL')
    status = models.CharField(
        max_length=50,
        choices=[
            ('PLANNED', 'Route Wave Planned'),
            ('ASSIGNED', 'Assigned to Driver/Carrier'),
            ('DISPATCHED', 'Dispatched / Out for Delivery'),
            ('COMPLETED', 'Route Completed & Reconciled')
        ],
        default='PLANNED'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_route_waves'

    def __str__(self):
        return f"{self.wave_number} - {self.status}"


class DmsDeliveryJob(models.Model):
    """Central delivery consignment and order execution header."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_jobs')
    hub = models.ForeignKey(DmsHub, on_delete=models.CASCADE, related_name='delivery_jobs')
    job_number = models.CharField(max_length=60, unique=True)
    source_system = models.CharField(max_length=50, default='GlobSuite OMS')
    order_reference = models.CharField(max_length=100) # External PO / Sales Order
    customer_name = models.CharField(max_length=200) # Shipper / Merchant
    consignee_name = models.CharField(max_length=200) # End Recipient
    recipient_phone = models.CharField(max_length=50)
    recipient_email = models.EmailField(blank=True, null=True)
    delivery_address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=30)
    country = models.CharField(max_length=100, default='Germany')
    latitude = models.DecimalField(max_digits=9, decimal_places=6, default=50.1109)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, default=8.6821)
    service = models.ForeignKey(DmsServiceCatalogue, on_delete=models.PROTECT, related_name='jobs')
    promised_window_start = models.DateTimeField()
    promised_window_end = models.DateTimeField()
    delivery_slot = models.ForeignKey(DmsDeliverySlot, on_delete=models.SET_NULL, null=True, blank=True, related_name='jobs')
    delivery_zone = models.ForeignKey(DmsDeliveryZone, on_delete=models.SET_NULL, null=True, blank=True, related_name='jobs')
    route_wave = models.ForeignKey(DmsRouteWave, on_delete=models.SET_NULL, null=True, blank=True, related_name='jobs')
    assigned_driver = models.ForeignKey(DmsDriver, on_delete=models.SET_NULL, null=True, blank=True, related_name='jobs')
    assigned_carrier = models.ForeignKey(DmsCarrierPartner, on_delete=models.SET_NULL, null=True, blank=True, related_name='jobs')
    execution_mode = models.CharField(max_length=20, choices=[('MANUAL', 'Manual'), ('AUTOMATED', 'Automated')], default='MANUAL')
    address_validation_status = models.CharField(
        max_length=30,
        choices=[('PENDING', 'Pending'), ('VALIDATED', 'Validated'), ('INVALID', 'Invalid'), ('DUPLICATE', 'Duplicate'), ('MANUAL_OVERRIDE', 'Manual Override')],
        default='PENDING'
    )
    geocode_confidence = models.DecimalField(max_digits=4, decimal_places=2, default=Decimal('0.95'))
    serviceability_status = models.CharField(
        max_length=30,
        choices=[('PENDING', 'Pending'), ('SERVICEABLE', 'Serviceable'), ('RESTRICTED', 'Restricted'), ('UNSERVICEABLE', 'Unserviceable'), ('MANUAL_OVERRIDE', 'Manual Override')],
        default='PENDING'
    )
    serviceability_notes = models.CharField(max_length=255, blank=True, default='')
    weight_kg = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('2.50'))
    dimensions_cm = models.CharField(max_length=50, default='30x20x15')
    declared_value = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    cod_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    is_cod = models.BooleanField(default=False)
    ddp_ddu_fee_due = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    idempotency_key = models.CharField(max_length=120, blank=True, default='', db_index=True)
    legal_entity_name = models.CharField(max_length=150, blank=True, default='Default Legal Entity')
    solution_vertical = models.CharField(max_length=40, default='PARCEL', db_index=True)
    planned_distance_km = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('18.50'))
    actual_distance_km = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    carbon_kg_co2e = models.DecimalField(max_digits=10, decimal_places=3, default=Decimal('0.000'))
    is_bonded = models.BooleanField(default=False)
    is_financially_reconciled = models.BooleanField(default=False)
    is_deleted = models.BooleanField(default=False, db_index=True)
    archived_reason_code = models.CharField(max_length=60, blank=True, default='')
    archived_reason_notes = models.TextField(blank=True, default='')
    archived_at = models.DateTimeField(null=True, blank=True)
    last_change_reason = models.CharField(max_length=255, blank=True, default='')
    special_instructions = models.TextField(blank=True, null=True)
    priority = models.CharField(
        max_length=30,
        choices=[('CRITICAL', 'Critical / Urgent'), ('HIGH', 'High Priority'), ('STANDARD', 'Standard')],
        default='STANDARD'
    )
    status = models.CharField(
        max_length=50,
        choices=[
            ('RECEIVED', 'Order Intake Received'),
            ('VALIDATED', 'Address & Serviceability Validated'),
            ('PLANNED', 'Route Planned'),
            ('ASSIGNED', 'Assigned to Driver'),
            ('DISPATCHED', 'Dispatched from Hub'),
            ('OUT_FOR_DELIVERY', 'Out for Delivery'),
            ('ARRIVED_AT_STOP', 'Driver Arrived at Stop'),
            ('DELIVERED', 'Delivered & ePOD Captured'),
            ('FAILED_ATTEMPT', 'Delivery Attempt Failed'),
            ('RESCHEDULED', 'Customer Rescheduled'),
            ('RETURNED_TO_HUB', 'Returned to Depot')
        ],
        default='RECEIVED'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'dms_delivery_jobs'

    def __str__(self):
        return f"{self.job_number} - {self.consignee_name} ({self.status})"


class DmsDeliveryStop(models.Model):
    """Sequenced waypoint stop within a route."""
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='stops')
    stop_sequence = models.PositiveIntegerField(default=1)
    stop_type = models.CharField(
        max_length=50,
        choices=[
            ('HUB_DEPARTURE', 'Hub Departure'),
            ('DELIVERY', 'Customer Delivery Stop'),
            ('REVERSE_PICKUP', 'Reverse Return Pickup'),
            ('HUB_RETURN', 'Hub Final Check-in')
        ],
        default='DELIVERY'
    )
    planned_arrival = models.DateTimeField()
    actual_arrival = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(
        max_length=50,
        choices=[('PENDING', 'Pending'), ('EN_ROUTE', 'En Route'), ('ARRIVED', 'Arrived'), ('COMPLETED', 'Completed'), ('FAILED', 'Failed')],
        default='PENDING'
    )

    class Meta:
        db_table = 'dms_delivery_stops'
        ordering = ['stop_sequence']

    def __str__(self):
        return f"Stop #{self.stop_sequence}: {self.job.job_number} ({self.status})"


class DmsDeliveryPackage(models.Model):
    """Handling unit, parcel, carton or pallet line item."""
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='packages')
    package_barcode = models.CharField(max_length=100, unique=True)
    package_type = models.CharField(
        max_length=50,
        choices=[('CARTON', 'Carton Parcel'), ('PALLET', 'Euro Pallet'), ('ENVELOPE', 'Secure Document Envelope'), ('TOTE', 'Returnable Tote')],
        default='CARTON'
    )
    weight_kg = models.DecimalField(max_digits=8, decimal_places=2, default=1.50)
    dimensions_cm = models.CharField(max_length=50, default='30x20x15')
    is_damaged = models.BooleanField(default=False)
    status = models.CharField(
        max_length=50,
        choices=[
            ('EXPECTED', 'Expected from WMS'),
            ('SORTED_AT_HUB', 'Scanned & Sorted at Hub'),
            ('STAGED_LANE', 'Staged in Route Lane'),
            ('LOADED_VEHICLE', 'Scanned & Loaded in Van'),
            ('DELIVERED', 'Delivered to Recipient'),
            ('RETURNED', 'Returned to Hub')
        ],
        default='EXPECTED'
    )

    class Meta:
        db_table = 'dms_delivery_packages'

    def __str__(self):
        return f"{self.package_barcode} ({self.package_type}) - {self.status}"


class DmsManifest(models.Model):
    """Vehicle departure manifest with verified cargo and security seal."""
    wave = models.OneToOneField(DmsRouteWave, on_delete=models.CASCADE, related_name='manifest')
    manifest_number = models.CharField(max_length=60, unique=True)
    vehicle_plate = models.CharField(max_length=50)
    driver_name = models.CharField(max_length=150)
    security_seal_number = models.CharField(max_length=50, default='SEAL-DMS-88190')
    departure_checklist_verified = models.BooleanField(default=True)
    total_packages_manifested = models.PositiveIntegerField(default=0)
    dispatched_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'dms_manifests'

    def __str__(self):
        return f"{self.manifest_number} - {self.vehicle_plate}"


class DmsTrackingEvent(models.Model):
    """Milestone event log and telematics breadcrumbs."""
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='tracking_events')
    event_type = models.CharField(
        max_length=60,
        choices=[
            ('INTAKE_RECEIVED', 'Delivery Job Created'),
            ('ADDRESS_VALIDATED', 'Geocode & Address Verified'),
            ('ROUTE_ASSIGNED', 'Assigned to Route Wave'),
            ('LOADED_TO_VEHICLE', 'Scanned into Delivery Van'),
            ('DISPATCHED', 'Dispatched from Hub'),
            ('OUT_FOR_DELIVERY', 'Out for Delivery'),
            ('ARRIVED_AT_STOP', 'Driver Arrived at Destination'),
            ('DELIVERY_ATTEMPTED', 'Delivery Attempt Made'),
            ('DELIVERED_POD', 'Delivered & Proof of Delivery Captured'),
            ('EXCEPTION_FLAGGED', 'Delivery Exception Flagged'),
            ('RESCHEDULED', 'Delivery Rescheduled')
        ]
    )
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    location_name = models.CharField(max_length=150, default='Frankfurt am Main')
    notes = models.TextField(blank=True, null=True)
    operator_name = models.CharField(max_length=100, default='System Director')
    timestamp = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'dms_tracking_events'
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.job.job_number}: {self.event_type} at {self.timestamp}"


class DmsPodRecord(models.Model):
    """Electronic Proof of Delivery (ePOD) with signatures and photos."""
    job = models.OneToOneField(DmsDeliveryJob, on_delete=models.CASCADE, related_name='pod_record')
    pod_number = models.CharField(max_length=60, unique=True)
    recipient_name = models.CharField(max_length=150)
    relationship = models.CharField(
        max_length=50,
        choices=[
            ('RECIPIENT_SELF', 'Recipient in Person'),
            ('FAMILY_MEMBER', 'Family Member / Co-habitant'),
            ('CONCIERGE_RECEPTION', 'Concierge / Front Desk Reception'),
            ('AUTHORIZED_NEIGHBOUR', 'Authorized Neighbour'),
            ('SECURE_SAFE_PLACE', 'Designated Safe Place / Porch')
        ],
        default='RECIPIENT_SELF'
    )
    signature_svg_data = models.TextField(blank=True, null=True)
    photo_evidence_url = models.CharField(max_length=255, blank=True, null=True)
    otp_code_verified = models.BooleanField(default=False)
    gps_latitude = models.DecimalField(max_digits=9, decimal_places=6, default=50.1109)
    gps_longitude = models.DecimalField(max_digits=9, decimal_places=6, default=8.6821)
    gps_accuracy_meters = models.DecimalField(max_digits=5, decimal_places=2, default=4.50)
    verification_status = models.CharField(
        max_length=50,
        choices=[('VERIFIED', 'Verified & Clean'), ('FLAGGED', 'Flagged for Review'), ('REJECTED', 'Audit Rejected')],
        default='VERIFIED'
    )
    captured_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'dms_pod_records'

    def __str__(self):
        return f"{self.pod_number} for {self.job.job_number} ({self.recipient_name})"


class DmsDeliveryAttempt(models.Model):
    """Failed attempt records with reason codes and reattempt planning."""
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='attempts')
    attempt_number = models.PositiveIntegerField(default=1)
    reason_code = models.CharField(
        max_length=60,
        choices=[
            ('CUSTOMER_UNAVAILABLE', 'Customer Unavailable / No Answer'),
            ('ADDRESS_INACCESSIBLE', 'Gated Community / Code Missing'),
            ('REFUSED_BY_RECIPIENT', 'Package Refused by Consignee'),
            ('DAMAGED_IN_TRANSIT', 'Package Damaged - Unfit for Handover'),
            ('COD_FUNDS_NOT_READY', 'Cash-on-Delivery Amount Not Ready'),
            ('TIME_WINDOW_MISSED', 'Traffic Delay - Curfew Exceeded')
        ]
    )
    attempt_notes = models.TextField()
    photo_proof_url = models.CharField(max_length=255, blank=True, null=True)
    next_action = models.CharField(
        max_length=60,
        choices=[
            ('REATTEMPT_NEXT_DAY', 'Auto-Schedule Reattempt Next Business Day'),
            ('HOLD_FOR_CUSTOMER_PICKUP', 'Hold at Local Depot / Parcel Shop'),
            ('RETURN_TO_SENDER', 'Max Attempts Exceeded - Return to Merchant')
        ],
        default='REATTEMPT_NEXT_DAY'
    )
    attempted_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'dms_delivery_attempts'

    def __str__(self):
        return f"Attempt #{self.attempt_number} on {self.job.job_number}: {self.reason_code}"


class DmsExceptionCase(models.Model):
    """Operational exception management workbench."""
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='exceptions')
    case_number = models.CharField(max_length=60, unique=True)
    exception_type = models.CharField(
        max_length=60,
        choices=[
            ('SLA_BREACH_ALERT', 'Predicted SLA Delay / Late Delivery'),
            ('DAMAGED_PARCEL', 'Damaged Packaging in Transit'),
            ('SCAN_GAP', 'Missing Checkpoint Scan Event'),
            ('MISSING_POD', 'Proof of Delivery Incomplete'),
            ('COD_MISMATCH', 'Cash-on-Delivery Amount Discrepancy'),
            ('ADDRESS_DEFECT', 'Invalid Street / Postal Code Mismatch')
        ]
    )
    severity = models.CharField(
        max_length=30,
        choices=[('LOW', 'Low'), ('MEDIUM', 'Medium'), ('HIGH', 'High'), ('CRITICAL', 'Critical')],
        default='MEDIUM'
    )
    status = models.CharField(
        max_length=30,
        choices=[('OPEN', 'Open'), ('INVESTIGATING', 'Under Investigation'), ('RESOLVED', 'Resolved')],
        default='OPEN'
    )
    assigned_owner = models.CharField(max_length=100, default='Last-Mile Supervisor')
    root_cause = models.CharField(max_length=255, blank=True, null=True)
    resolution_notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_exceptions'

    def __str__(self):
        return f"{self.case_number} - {self.exception_type} ({self.status})"


class DmsReturn(models.Model):
    """Reverse logistics, customer returns & RMA tracking."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_returns')
    hub = models.ForeignKey(DmsHub, on_delete=models.CASCADE, related_name='returns')
    return_number = models.CharField(max_length=60, unique=True)
    original_job_number = models.CharField(max_length=60)
    rma_number = models.CharField(max_length=100)
    customer_name = models.CharField(max_length=200)
    pickup_address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    reason_for_return = models.CharField(max_length=200, default='Incorrect Size / Customer Changed Mind')
    status = models.CharField(
        max_length=50,
        choices=[
            ('REQUESTED', 'Return Authorized / Pending Pickup'),
            ('SCHEDULED', 'Pickup Scheduled with Driver'),
            ('PICKED_UP', 'Picked Up from Customer'),
            ('RECEIVED_AT_HUB', 'Received & Scanned at Depot'),
            ('RESTOCKED', 'Returned to WMS Available Stock'),
            ('SCRAPPED', 'Disposed / Scrapped')
        ],
        default='REQUESTED'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_returns'

    def __str__(self):
        return f"{self.return_number} (RMA: {self.rma_number}) - {self.status}"


class DmsCodCollection(models.Model):
    """Cash on Delivery collections, driver balance and reconciliation."""
    job = models.OneToOneField(DmsDeliveryJob, on_delete=models.CASCADE, related_name='cod_collection')
    collection_number = models.CharField(max_length=60, unique=True)
    driver = models.ForeignKey(DmsDriver, on_delete=models.CASCADE, related_name='cod_collections')
    amount_due = models.DecimalField(max_digits=12, decimal_places=2)
    amount_collected = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    payment_method = models.CharField(
        max_length=50,
        choices=[('CASH', 'Physical Currency Cash'), ('CARD_MPOS', 'Mobile Card Terminal'), ('INSTANT_QR', 'Instant QR Pay')],
        default='CASH'
    )
    status = models.CharField(
        max_length=50,
        choices=[
            ('PENDING', 'Pending Delivery Collection'),
            ('COLLECTED', 'Collected by Driver in Field'),
            ('REMITTED', 'Remitted to Depot Cashier'),
            ('RECONCILED', 'Bank Deposit Matched & Reconciled'),
            ('DISCREPANCY', 'Shortage Discrepancy Flagged')
        ],
        default='PENDING'
    )
    discrepancy_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    bank_deposit_reference = models.CharField(max_length=100, blank=True, null=True)
    collected_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'dms_cod_collections'

    def __str__(self):
        return f"{self.collection_number} - €{self.amount_collected} / €{self.amount_due} ({self.status})"


class DmsCharge(models.Model):
    """Delivery tariff billing, remote surcharges and fuel cost allocation."""
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='charges')
    charge_number = models.CharField(max_length=60, unique=True)
    client_name = models.CharField(max_length=200)
    base_rate = models.DecimalField(max_digits=10, decimal_places=2, default=8.50)
    fuel_surcharge = models.DecimalField(max_digits=10, decimal_places=2, default=1.20)
    remote_area_surcharge = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    cod_handling_fee = models.DecimalField(max_digits=10, decimal_places=2, default=2.50)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=12.20)
    currency = models.CharField(max_length=10, default='EUR')
    billing_status = models.CharField(
        max_length=30,
        choices=[('UNBILLED', 'Unbilled Accrual'), ('INVOICED', 'Invoiced to Client'), ('PAID', 'Settled')],
        default='UNBILLED'
    )

    class Meta:
        db_table = 'dms_charges'

    def __str__(self):
        return f"{self.charge_number} - €{self.total_amount} ({self.billing_status})"



# ==============================================================================
# ENTERPRISE DMS EXPANSION MODELS (All tables prefixed with dms_)
# ==============================================================================

class DmsPudoLocker(models.Model):
    """PUDO retail pickup hubs and smart parcel locker network."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_pudo_lockers')
    hub = models.ForeignKey(DmsHub, on_delete=models.CASCADE, related_name='pudo_lockers')
    locker_code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=150)
    network_type = models.CharField(
        max_length=30,
        choices=[('SMART_LOCKER', 'Automated Smart Locker'), ('RETAIL_PUDO', 'Retail PUDO Counter')],
        default='SMART_LOCKER'
    )
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    total_compartments = models.PositiveIntegerField(default=64)
    occupied_compartments = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_pudo_lockers'


class DmsRtiAsset(models.Model):
    """Returnable Transport Items (pallets, totes, roll cages, insulated boxes)."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_rti_assets')
    hub = models.ForeignKey(DmsHub, on_delete=models.SET_NULL, null=True, blank=True, related_name='rti_assets')
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.SET_NULL, null=True, blank=True, related_name='rti_assets')
    asset_tag = models.CharField(max_length=60, unique=True)
    asset_type = models.CharField(
        max_length=40,
        choices=[('EURO_PALLET', 'Euro Pallet'), ('INSULATED_TOTE', 'Cold Chain Tote'), ('ROLL_CAGE', 'Roll Cage'), ('GPS_CRATE', 'Smart Asset Crate')],
        default='INSULATED_TOTE'
    )
    status = models.CharField(
        max_length=30,
        choices=[('AT_HUB', 'At Hub'), ('WITH_DRIVER', 'Loaded on Vehicle'), ('AT_CUSTOMER', 'At Customer Site'), ('RETURN_DUE', 'Return Overdue')],
        default='AT_HUB'
    )
    last_scanned_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'dms_rti_assets'


class DmsIotTelemetry(models.Model):
    """Cold chain temperature & humidity IoT sensor telemetry + HACCP excursion alerts."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_iot_telemetry')
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='iot_telemetry')
    sensor_id = models.CharField(max_length=60)
    temperature_c = models.DecimalField(max_digits=6, decimal_places=2)
    humidity_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('55.00'))
    min_threshold_c = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('2.00'))
    max_threshold_c = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('8.00'))
    is_excursion = models.BooleanField(default=False, db_index=True)
    excursion_notes = models.CharField(max_length=255, blank=True, default='')
    recorded_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = 'dms_iot_telemetry'
        ordering = ['-recorded_at']


class DmsHazmatDeclaration(models.Model):
    """HAZMAT & Dangerous Goods regulatory handling check per delivery job."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_hazmat_declarations')
    job = models.OneToOneField(DmsDeliveryJob, on_delete=models.CASCADE, related_name='hazmat_declaration')
    un_number = models.CharField(max_length=20)
    dg_class = models.CharField(max_length=30)
    packing_group = models.CharField(max_length=10, default='II')
    proper_shipping_name = models.CharField(max_length=200)
    adr_verified = models.BooleanField(default=False)
    verified_by = models.CharField(max_length=120, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_hazmat_declarations'


class DmsEldLog(models.Model):
    """Fleet working hours, tachograph & ELD compliance logs."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_eld_logs')
    driver = models.ForeignKey(DmsDriver, on_delete=models.CASCADE, related_name='eld_logs')
    log_date = models.DateField(default=timezone.localdate)
    driving_minutes = models.PositiveIntegerField(default=0)
    on_duty_minutes = models.PositiveIntegerField(default=0)
    rest_break_minutes = models.PositiveIntegerField(default=0)
    hos_violation = models.BooleanField(default=False)
    tachograph_ref = models.CharField(max_length=80, blank=True, default='')

    class Meta:
        db_table = 'dms_eld_logs'
        ordering = ['-log_date']


class DmsCarbonLedger(models.Model):
    """GLEC / ISO 14083 Scope 1/2/3 carbon emissions ledger per job."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_carbon_ledger')
    job = models.OneToOneField(DmsDeliveryJob, on_delete=models.CASCADE, related_name='carbon_record')
    scope_category = models.CharField(max_length=20, choices=[('SCOPE_1', 'Scope 1 Owned Fleet'), ('SCOPE_2', 'Scope 2 EV Charging'), ('SCOPE_3', 'Scope 3 3PL Carrier')], default='SCOPE_1')
    distance_km = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('18.50'))
    weight_tonnes = models.DecimalField(max_digits=8, decimal_places=4, default=Decimal('0.0500'))
    emission_factor_g_tkm = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('112.00'))
    co2e_kg = models.DecimalField(max_digits=10, decimal_places=4, default=Decimal('0.1036'))
    methodology = models.CharField(max_length=80, default='GLEC Framework v3 / ISO 14083')
    calculated_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_carbon_ledger'


class DmsIntakeItem(models.Model):
    """OMS/WMS/EDI/CSV order intake staging queue prior to job conversion."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_intake_items')
    source_channel = models.CharField(max_length=30, choices=[('OMS', 'OMS'), ('WMS', 'WMS'), ('EDI_204', 'EDI 204'), ('CSV_BULK', 'CSV Bulk Import'), ('REST_API', 'REST API')], default='OMS')
    external_order_ref = models.CharField(max_length=100, db_index=True)
    payload_json = models.JSONField(default=dict)
    validation_status = models.CharField(max_length=25, choices=[('PENDING', 'Pending Validation'), ('VALID', 'Validated'), ('ERROR', 'Validation Error'), ('CONVERTED', 'Converted to Job')], default='PENDING')
    validation_errors = models.JSONField(default=list, blank=True)
    converted_job = models.ForeignKey(DmsDeliveryJob, on_delete=models.SET_NULL, null=True, blank=True, related_name='intake_records')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_intake_items'
        ordering = ['-created_at']


class DmsHubScanEvent(models.Model):
    """Hub inbound receiving, sortation, staging lane & cross-dock checkpoints."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_hub_scans')
    hub = models.ForeignKey(DmsHub, on_delete=models.CASCADE, related_name='scan_events')
    package = models.ForeignKey(DmsDeliveryPackage, on_delete=models.CASCADE, related_name='hub_scans')
    scan_stage = models.CharField(max_length=30, choices=[('INBOUND_DOCK', 'Inbound Dock'), ('SORTATION', 'Sortation Belt'), ('STAGING_LANE', 'Outbound Staging Lane'), ('CROSS_DOCK', 'Cross-Dock Transfer'), ('GATE_OUT', 'Gate-Out Verified')], default='INBOUND_DOCK')
    dock_door = models.CharField(max_length=30, default='DOOR-A1')
    staging_lane = models.CharField(max_length=30, blank=True, default='')
    operator_name = models.CharField(max_length=120, default='Hub Sorter')
    scanned_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'dms_hub_scan_events'
        ordering = ['-scanned_at']


class DmsClaim(models.Model):
    """Cargo incidents, damage/loss claims & financial investigations."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_claims')
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='claims')
    claim_number = models.CharField(max_length=60, unique=True)
    claim_type = models.CharField(max_length=30, choices=[('DAMAGE', 'Cargo Damage'), ('LOSS', 'Lost Parcel'), ('DELAY_SLA', 'SLA Penalty Claim'), ('COLD_EXCURSION', 'Temperature Excursion')], default='DAMAGE')
    claimed_amount_eur = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    approved_amount_eur = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    status = models.CharField(max_length=30, choices=[('OPEN', 'Open'), ('INVESTIGATING', 'Under Investigation'), ('APPROVED', 'Approved'), ('REJECTED', 'Rejected'), ('SETTLED', 'Settled')], default='OPEN')
    description = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_claims'
        ordering = ['-created_at']


class DmsMarketplaceBid(models.Model):
    """Carrier & 3PL marketplace procurement spot tenders and bids."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_marketplace_bids')
    wave = models.ForeignKey(DmsRouteWave, on_delete=models.CASCADE, related_name='marketplace_bids')
    carrier = models.ForeignKey(DmsCarrierPartner, on_delete=models.CASCADE, related_name='marketplace_bids')
    bid_amount_eur = models.DecimalField(max_digits=10, decimal_places=2)
    transit_eta_hours = models.PositiveIntegerField(default=12)
    status = models.CharField(max_length=20, choices=[('SUBMITTED', 'Submitted'), ('AWARDED', 'Awarded'), ('DECLINED', 'Declined')], default='SUBMITTED')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_marketplace_bids'


class DmsRoleScope(models.Model):
    """22-role RBAC + ABAC scopes (company, legal entity, hub, zone, driver, carrier, customer)."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_role_scopes')
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.CASCADE, related_name='dms_role_scopes')
    role_code = models.CharField(max_length=50, db_index=True)
    legal_entity_name = models.CharField(max_length=150, blank=True, default='')
    hub = models.ForeignKey(DmsHub, on_delete=models.SET_NULL, null=True, blank=True, related_name='user_scopes')
    zone = models.ForeignKey(DmsDeliveryZone, on_delete=models.SET_NULL, null=True, blank=True, related_name='user_scopes')
    driver = models.ForeignKey(DmsDriver, on_delete=models.SET_NULL, null=True, blank=True, related_name='user_scopes')
    carrier = models.ForeignKey(DmsCarrierPartner, on_delete=models.SET_NULL, null=True, blank=True, related_name='user_scopes')
    customer_ref = models.CharField(max_length=150, blank=True, default='')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_role_scopes'


class DmsIntegrationEndpoint(models.Model):
    """Configured webhooks and EDI 204/214/310/315 gateway endpoints."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_integrations')
    name = models.CharField(max_length=120)
    protocol = models.CharField(max_length=30, choices=[('REST_WEBHOOK', 'REST Webhook'), ('EDI_204', 'EDI 204 Motor Carrier Load Tender'), ('EDI_214', 'EDI 214 Shipment Status'), ('EDI_310', 'EDI 310 Freight Receipt'), ('EDI_315', 'EDI 315 Ocean Status')], default='REST_WEBHOOK')
    endpoint_url = models.CharField(max_length=255)
    secret_ref = models.CharField(max_length=120, blank=True, default='')
    is_active = models.BooleanField(default=True)
    last_ping_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'dms_integration_endpoints'


class DmsAuditLog(models.Model):
    """Immutable audit log capturing before/after changes and mandatory reason-for-change."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, null=True, blank=True, related_name='dms_audit_logs')
    actor = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='dms_audit_events')
    action = models.CharField(max_length=80, db_index=True)
    entity_type = models.CharField(max_length=60, db_index=True)
    entity_id = models.CharField(max_length=64, db_index=True)
    reason_for_change = models.CharField(max_length=255, blank=True, default='')
    before_data = models.JSONField(default=dict, blank=True)
    after_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'dms_audit_logs'
        ordering = ['-created_at']


class DmsPublicTrackToken(models.Model):
    """Cryptographically random, expiring public tracking token (never exposes PII or driver phone)."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_public_tokens')
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='public_tokens')
    token = models.CharField(max_length=96, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    is_revoked = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_public_track_tokens'


class DmsOfflineSyncEvent(models.Model):
    """Idempotent offline mobile event cache sync queue deduplicated by client_event_uuid."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_offline_events')
    driver = models.ForeignKey(DmsDriver, on_delete=models.CASCADE, related_name='offline_events')
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='offline_events')
    client_event_uuid = models.CharField(max_length=80, unique=True, db_index=True)
    event_type = models.CharField(max_length=40)
    payload_json = models.JSONField(default=dict)
    occurred_at_utc = models.DateTimeField()
    synced_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_offline_sync_events'


class DmsAutomationPolicy(models.Model):
    """Tenant-level Manual / Automated / Hybrid execution policy across all DMS workflow stages."""
    MODE_CHOICES = [
        ('MANUAL', 'Manual Only'),
        ('AUTOMATED', 'Automated'),
        ('HYBRID', 'Hybrid (Manual + Auto Rules)'),
    ]
    company = models.OneToOneField(Company, on_delete=models.CASCADE, related_name='dms_automation_policy')
    intake_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='HYBRID')
    validation_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='AUTOMATED')
    serviceability_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='AUTOMATED')
    slot_allocation_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='HYBRID')
    planning_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='HYBRID')
    assignment_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='HYBRID')
    dispatch_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='HYBRID')
    pod_and_events_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='HYBRID')
    exceptions_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='AUTOMATED')
    returns_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='HYBRID')
    cod_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='HYBRID')
    charges_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='AUTOMATED')
    notifications_mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='AUTOMATED')

    auto_convert_valid_intake = models.BooleanField(default=True)
    auto_calculate_charges = models.BooleanField(default=True)
    auto_create_sla_exceptions = models.BooleanField(default=True)
    auto_reattempt_on_failure = models.BooleanField(default=True)
    max_delivery_attempts = models.PositiveIntegerField(default=3)
    max_stops_per_wave = models.PositiveIntegerField(default=25)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'dms_automation_policies'


class DmsAutomationRunLog(models.Model):
    """Audit trail of manual and automated workflow executions."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_automation_runs')
    stage = models.CharField(max_length=40, db_index=True)
    execution_mode = models.CharField(max_length=20, choices=[('MANUAL', 'Manual'), ('AUTOMATED', 'Automated')], default='AUTOMATED')
    triggered_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='dms_automation_runs')
    summary = models.CharField(max_length=255)
    affected_count = models.PositiveIntegerField(default=0)
    details_json = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'dms_automation_run_logs'
        ordering = ['-created_at']


class DmsNotificationEvent(models.Model):
    """Multilingual customer/partner workflow notifications with manual & automated triggers."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_notifications')
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.SET_NULL, null=True, blank=True, related_name='notifications')
    channel = models.CharField(
        max_length=20,
        choices=[('EMAIL', 'Email'), ('SMS', 'SMS'), ('PUSH', 'Mobile Push'), ('WEBHOOK', 'Webhook'), ('WHATSAPP', 'WhatsApp')],
        default='EMAIL',
    )
    event_trigger = models.CharField(max_length=60, db_index=True)
    recipient = models.CharField(max_length=200)
    language = models.CharField(max_length=10, default='en')
    subject = models.CharField(max_length=200)
    message_body = models.TextField()
    execution_mode = models.CharField(max_length=20, choices=[('MANUAL', 'Manual'), ('AUTOMATED', 'Automated')], default='AUTOMATED')
    status = models.CharField(
        max_length=20,
        choices=[('QUEUED', 'Queued'), ('SENT', 'Sent'), ('FAILED', 'Failed'), ('RETRYING', 'Retrying')],
        default='SENT',
    )
    retry_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'dms_notification_events'
        ordering = ['-created_at']


from apps.dms.dms_enterprise_models import (  # noqa: E402, F401
    DmsCapacityCalendar,
    DmsCarrierSettlement,
    DmsDriverPayout,
    DmsIntegrationMessage,
    DmsOtpVerification,
    DmsRescheduleRequest,
    DmsRiderProfile,
    DmsRoutePlanRef,
    DmsSlaClock,
)

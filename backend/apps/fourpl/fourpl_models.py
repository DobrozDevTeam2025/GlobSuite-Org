from django.db import models
from common.models import BaseModel


class FourplPartner(BaseModel):
    """Customers, 3PL providers, carriers, customs brokers, warehouse operators, and agents."""
    PARTNER_TYPE_CHOICES = (
        ('CLIENT_4PL', '4PL Enterprise Client (Shipper/Brand)'),
        ('PROVIDER_3PL', '3PL Dedicated Logistics Provider'),
        ('OCEAN_CARRIER', 'Ocean Carrier / Shipping Line'),
        ('AIR_CARRIER', 'Air Cargo Airline'),
        ('ROAD_HAULIER', 'Road Transport & Trucking Carrier'),
        ('RAIL_OPERATOR', 'Rail Freight Operator'),
        ('CUSTOMS_BROKER', 'Customs Brokerage Partner'),
        ('WAREHOUSE_PARTNER', '3PL Warehouse / Fulfillment Facility'),
        ('LAST_MILE_COURIER', 'Last-Mile Courier / Parcel Network'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fourpl_partners', null=True, blank=True)
    partner_code = models.CharField(max_length=50, unique=True, db_index=True)
    company_name = models.CharField(max_length=255)
    partner_type = models.CharField(max_length=50, choices=PARTNER_TYPE_CHOICES, default='PROVIDER_3PL')
    contact_name = models.CharField(max_length=150, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    phone = models.CharField(max_length=50, blank=True, null=True)
    country = models.CharField(max_length=100, default='Germany')
    city = models.CharField(max_length=100)
    address = models.CharField(max_length=255, blank=True, null=True)
    tax_vat_number = models.CharField(max_length=50, blank=True, null=True)
    service_score = models.DecimalField(max_digits=4, decimal_places=1, default=95.0)  # e.g., 96.5 / 100
    credit_limit = models.DecimalField(max_digits=12, decimal_places=2, default=100000.00)
    payment_terms_days = models.PositiveIntegerField(default=30)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'fourpl_partners'
        ordering = ['company_name']

    def __str__(self):
        return f"{self.partner_code} - {self.company_name} ({self.partner_type})"


class FourplShipment(BaseModel):
    """Central 3PL execution or 4PL orchestrated shipment order."""
    SERVICE_TYPE_CHOICES = (
        ('4PL_ORCHESTRATION', '4PL Multi-Provider Orchestration'),
        ('3PL_EXECUTION', '3PL Direct Logistics Execution'),
    )
    MODE_CHOICES = (
        ('MULTIMODAL', 'Multimodal / Intermodal Linehaul'),
        ('OCEAN', 'Ocean Freight (FCL/LCL)'),
        ('AIR', 'Air Freight (Express/Consol)'),
        ('ROAD', 'Road Freight (FTL/LTL)'),
        ('RAIL', 'Rail Freight'),
        ('COURIER', 'Courier / Last-Mile Parcel'),
    )
    STATUS_CHOICES = (
        ('PLANNED', 'Orchestration Planned / Routing Selected'),
        ('DISPATCHED', 'Providers Booked & Dispatched'),
        ('ORIGIN_HANDLING', 'Cargo Received at Origin CFS / Warehouse'),
        ('CUSTOMS_EXPORT', 'Export Customs Cleared'),
        ('IN_TRANSIT', 'Linehaul In Transit'),
        ('DESTINATION_HANDLING', 'Arrived at Destination Hub / Terminal'),
        ('CUSTOMS_IMPORT', 'Import Customs Cleared'),
        ('OUT_FOR_DELIVERY', 'Final Leg Out for Delivery'),
        ('DELIVERED', 'Delivered / ePOD Confirmed'),
        ('FINANCIALLY_CLOSED', 'Settled & Closed'),
        ('EXCEPTION_HOLD', 'Exception Hold / At-Risk'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='fourpl_shipments', null=True, blank=True)
    shipment_number = models.CharField(max_length=50, unique=True, db_index=True)
    service_type = models.CharField(max_length=30, choices=SERVICE_TYPE_CHOICES, default='4PL_ORCHESTRATION')
    customer = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='customer_shipments')
    consignee = models.ForeignKey(FourplPartner, on_delete=models.SET_NULL, null=True, blank=True, related_name='consignee_shipments')
    mode = models.CharField(max_length=20, choices=MODE_CHOICES, default='MULTIMODAL')
    origin_country = models.CharField(max_length=100, default='Germany')
    origin_location = models.CharField(max_length=150)  # e.g. Frankfurt Central Logistics Hub
    destination_country = models.CharField(max_length=100, default='United States')
    destination_location = models.CharField(max_length=150)  # e.g. Chicago O'Hare Fulfillment Center
    cargo_ready_date = models.DateField()
    target_delivery_date = models.DateField()
    incoterms = models.CharField(max_length=10, default='DDP')
    commodity_summary = models.CharField(max_length=255)
    hs_code = models.CharField(max_length=20, blank=True, null=True)
    total_packages = models.PositiveIntegerField(default=1)
    total_gross_weight_kg = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_volume_cbm = models.DecimalField(max_digits=10, decimal_places=3, default=0.000)
    is_temperature_controlled = models.BooleanField(default=False)
    target_temperature_c = models.CharField(max_length=30, blank=True, null=True)
    is_dangerous_goods = models.BooleanField(default=False)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='PLANNED')
    is_at_risk = models.BooleanField(default=False)
    risk_reason = models.CharField(max_length=255, blank=True, null=True)
    budgeted_cost_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    actual_cost_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    client_billed_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    net_margin_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)

    class Meta:
        db_table = 'fourpl_shipments'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.shipment_number} | {self.origin_location} -> {self.destination_location} ({self.status})"


class FourplCargoItem(BaseModel):
    """Detailed packaging pieces, dimensions, and cargo specifications."""
    shipment = models.ForeignKey(FourplShipment, on_delete=models.CASCADE, related_name='cargo_items')
    package_description = models.CharField(max_length=200)
    piece_count = models.PositiveIntegerField(default=1)
    package_type = models.CharField(max_length=50, default='PALLET')
    length_cm = models.DecimalField(max_digits=8, decimal_places=2, default=120.00)
    width_cm = models.DecimalField(max_digits=8, decimal_places=2, default=80.00)
    height_cm = models.DecimalField(max_digits=8, decimal_places=2, default=160.00)
    gross_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=500.00)
    volume_cbm = models.DecimalField(max_digits=8, decimal_places=3, default=1.536)
    marks_and_numbers = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        db_table = 'fourpl_cargo_items'
        ordering = ['id']

    def __str__(self):
        return f"{self.piece_count}x {self.package_description} ({self.gross_weight_kg} kg)"


class FourplOrchestrationPlan(BaseModel):
    """4PL strategic routing plan, multi-provider allocation strategy, and target KPIs."""
    STRATEGY_CHOICES = (
        ('LOWEST_COST', 'Lowest Total Landed Cost'),
        ('FASTEST_TRANSIT', 'Fastest Speed / Time-Critical'),
        ('HIGHEST_SLA', 'Highest Historical Reliability / Quality'),
        ('GREEN_LOGISTICS', 'Lowest Carbon Footprint / Low CO2'),
        ('BALANCED', 'Balanced Optimal Multi-Objective'),
    )
    STATUS_CHOICES = (
        ('DRAFT', 'Draft Optimization'),
        ('APPROVED', 'Orchestration Approved by 4PL Manager'),
        ('ACTIVE', 'Active in Execution'),
        ('COMPLETED', 'Successfully Completed'),
    )

    shipment = models.OneToOneField(FourplShipment, on_delete=models.CASCADE, related_name='orchestration_plan')
    plan_code = models.CharField(max_length=50, unique=True, db_index=True)
    strategy = models.CharField(max_length=30, choices=STRATEGY_CHOICES, default='BALANCED')
    total_legs_count = models.PositiveIntegerField(default=3)
    planned_transit_days = models.PositiveIntegerField(default=12)
    budgeted_cost_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    predicted_carbon_kg_co2 = models.DecimalField(max_digits=10, decimal_places=2, default=1450.00)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='ACTIVE')
    approved_by = models.CharField(max_length=150, default='4PL Control Tower Lead')

    class Meta:
        db_table = 'fourpl_orchestration_plans'

    def __str__(self):
        return f"{self.plan_code} ({self.strategy}) - {self.shipment.shipment_number}"


class FourplShipmentLeg(BaseModel):
    """Multi-leg handover across different 3PLs, carriers, and facilities."""
    LEG_TYPE_CHOICES = (
        ('PRE_CARRIAGE', 'Pre-Carriage (Origin Road / Drayage)'),
        ('ORIGIN_CFS', 'Origin Warehouse / CFS Staging'),
        ('MAIN_CARRIAGE', 'Main Carriage (Ocean / Air Corridor)'),
        ('DESTINATION_CFS', 'Destination CFS / Deconsolidation'),
        ('CUSTOMS_CLEARANCE', 'Customs Entry & Examination'),
        ('ON_CARRIAGE', 'On-Carriage (Inland Rail / Trucking)'),
        ('LAST_MILE', 'Final-Mile Delivery & Handover'),
    )
    HANDOVER_STATUS_CHOICES = (
        ('NOT_STARTED', 'Pending Prior Leg Handover'),
        ('READY_FOR_HANDOVER', 'Prior Leg Completed / Ready for Intake'),
        ('IN_PROGRESS', 'Leg Execution In Progress'),
        ('HANDED_OVER', 'Leg Completed & Handed Over to Next Provider'),
        ('EXCEPTION', 'Handover Delayed / Blocked'),
    )

    shipment = models.ForeignKey(FourplShipment, on_delete=models.CASCADE, related_name='legs')
    leg_sequence = models.PositiveIntegerField(default=1)
    leg_type = models.CharField(max_length=30, choices=LEG_TYPE_CHOICES, default='MAIN_CARRIAGE')
    transport_mode = models.CharField(max_length=20, default='OCEAN')
    assigned_provider = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='assigned_legs')
    origin_point = models.CharField(max_length=150)
    destination_point = models.CharField(max_length=150)
    planned_departure = models.DateTimeField()
    actual_departure = models.DateTimeField(blank=True, null=True)
    planned_arrival = models.DateTimeField()
    actual_arrival = models.DateTimeField(blank=True, null=True)
    provider_contract_reference = models.CharField(max_length=100, blank=True, null=True)
    agreed_leg_cost_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    actual_leg_cost_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    handover_status = models.CharField(max_length=30, choices=HANDOVER_STATUS_CHOICES, default='NOT_STARTED')
    handover_signoff_by = models.CharField(max_length=150, blank=True, null=True)

    class Meta:
        db_table = 'fourpl_shipment_legs'
        ordering = ['leg_sequence']

    def __str__(self):
        return f"Leg {self.leg_sequence}: {self.origin_point} -> {self.destination_point} ({self.assigned_provider.company_name})"


class FourplProviderAllocation(BaseModel):
    """Decision log recording candidate 3PLs/carriers evaluated and selected."""
    leg = models.ForeignKey(FourplShipmentLeg, on_delete=models.CASCADE, related_name='allocations')
    candidate_provider = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='evaluations')
    quoted_cost_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    estimated_transit_hours = models.PositiveIntegerField(default=24)
    service_score = models.DecimalField(max_digits=4, decimal_places=1, default=95.0)
    is_selected = models.BooleanField(default=False)
    selection_reason = models.CharField(max_length=255, default='Lowest cost within SLA compliance window')

    class Meta:
        db_table = 'fourpl_provider_allocations'

    def __str__(self):
        return f"{self.candidate_provider.company_name} - Selected: {self.is_selected}"


class FourplControlTowerEvent(BaseModel):
    """Real-time event stream, risk indicators, delay predictions, and escalation queue."""
    SEVERITY_CHOICES = (
        ('INFO', 'Normal Telemetry / Milestone'),
        ('LOW_RISK', 'Low Risk - 2h to 4h Buffer Erosion'),
        ('MEDIUM_RISK', 'Medium Risk - At-Risk of SLA Delay'),
        ('CRITICAL_EXCEPTION', 'Critical Exception - SLA Breach Imminent'),
    )

    shipment = models.ForeignKey(FourplShipment, on_delete=models.CASCADE, related_name='control_tower_events')
    leg = models.ForeignKey(FourplShipmentLeg, on_delete=models.SET_NULL, null=True, blank=True, related_name='events')
    event_type = models.CharField(max_length=50)  # e.g., VESSEL_DELAY, CUSTOMS_HOLD, TRAIN_INTERCHANGE
    event_title = models.CharField(max_length=200)
    location = models.CharField(max_length=150)
    severity = models.CharField(max_length=30, choices=SEVERITY_CHOICES, default='INFO')
    is_delay_risk = models.BooleanField(default=False)
    predicted_delay_hours = models.DecimalField(max_digits=6, decimal_places=1, default=0.0)
    escalation_level = models.PositiveIntegerField(default=1)  # 1: Desk, 2: 4PL Lead, 3: Director
    resolution_notes = models.TextField(blank=True, null=True)
    is_resolved = models.BooleanField(default=True)
    recorded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'fourpl_control_tower_events'
        ordering = ['-recorded_at']

    def __str__(self):
        return f"{self.event_title} @ {self.location} ({self.severity})"


class FourplProviderScorecard(BaseModel):
    """Monthly/quarterly 3PL & carrier performance scorecard."""
    provider = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='scorecards')
    evaluation_period = models.CharField(max_length=30)  # e.g., 2026-Q1
    total_legs_executed = models.PositiveIntegerField(default=0)
    on_time_pickup_pct = models.DecimalField(max_digits=5, decimal_places=2, default=98.50)
    on_time_delivery_pct = models.DecimalField(max_digits=5, decimal_places=2, default=97.80)
    claims_ratio_pct = models.DecimalField(max_digits=5, decimal_places=2, default=0.20)
    sla_compliance_score = models.DecimalField(max_digits=5, decimal_places=2, default=96.40)
    carbon_rating = models.CharField(max_length=10, default='A')  # A, B, C, D
    overall_grade = models.CharField(max_length=20, default='TIER_1_PREFERRED')

    class Meta:
        db_table = 'fourpl_provider_scorecards'

    def __str__(self):
        return f"{self.provider.company_name} - {self.evaluation_period} ({self.overall_grade})"


class FourplProcurementRfq(BaseModel):
    """Multi-provider sourcing tender / RFQ across international trade lanes."""
    rfq_number = models.CharField(max_length=50, unique=True, db_index=True)
    title = models.CharField(max_length=255)
    origin_region = models.CharField(max_length=100)
    destination_region = models.CharField(max_length=100)
    transport_mode = models.CharField(max_length=20, default='OCEAN')
    target_volume_teu = models.DecimalField(max_digits=8, decimal_places=2, default=1200.00)
    validity_start = models.DateField()
    validity_end = models.DateField()
    budget_ceiling_usd = models.DecimalField(max_digits=12, decimal_places=2, default=3200000.00)
    status = models.CharField(max_length=30, default='ACTIVE')

    class Meta:
        db_table = 'fourpl_procurement_rfqs'

    def __str__(self):
        return f"{self.rfq_number}: {self.title}"


class FourplProcurementBid(BaseModel):
    """3PL / Carrier proposal responding to an RFQ."""
    rfq = models.ForeignKey(FourplProcurementRfq, on_delete=models.CASCADE, related_name='bids')
    provider = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='tender_bids')
    bid_unit_rate_usd = models.DecimalField(max_digits=10, decimal_places=2, default=2400.00)
    estimated_transit_days = models.PositiveIntegerField(default=16)
    free_time_days = models.PositiveIntegerField(default=14)
    is_awarded = models.BooleanField(default=False)

    class Meta:
        db_table = 'fourpl_procurement_bids'

    def __str__(self):
        return f"{self.provider.company_name} Bid: ${self.bid_unit_rate_usd} (Awarded: {self.is_awarded})"


class FourplMilestone(BaseModel):
    """Planned vs actual milestone progress across 3PL legs."""
    shipment = models.ForeignKey(FourplShipment, on_delete=models.CASCADE, related_name='milestones')
    leg = models.ForeignKey(FourplShipmentLeg, on_delete=models.SET_NULL, null=True, blank=True, related_name='milestones')
    milestone_code = models.CharField(max_length=50)
    milestone_name = models.CharField(max_length=150)
    planned_at = models.DateTimeField()
    estimated_at = models.DateTimeField(blank=True, null=True)
    actual_at = models.DateTimeField(blank=True, null=True)
    location_name = models.CharField(max_length=150)
    is_completed = models.BooleanField(default=False)
    responsible_provider = models.CharField(max_length=150, default='4PL Orchestration Desk')

    class Meta:
        db_table = 'fourpl_milestones'
        ordering = ['planned_at']

    def __str__(self):
        return f"{self.milestone_name} @ {self.location_name} (Completed: {self.is_completed})"


class FourplException(BaseModel):
    """Operational exceptions and corrective/preventive action (CAPA) tracking."""
    SEVERITY_CHOICES = (
        ('LOW', 'Low Advisory'),
        ('MEDIUM', 'Medium Delay / Risk'),
        ('HIGH', 'High Critical Handover Delay'),
        ('CRITICAL', 'Supply Chain Stoppage / Critical Breach'),
    )

    exception_code = models.CharField(max_length=50, unique=True)
    shipment = models.ForeignKey(FourplShipment, on_delete=models.CASCADE, related_name='exceptions')
    leg = models.ForeignKey(FourplShipmentLeg, on_delete=models.SET_NULL, null=True, blank=True, related_name='exceptions')
    exception_type = models.CharField(max_length=50)  # e.g., CUSTOMS_HOLD, MISSED_VESSEL, REEFER_TEMP
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, default='MEDIUM')
    description = models.TextField()
    root_cause = models.CharField(max_length=255, blank=True, null=True)
    corrective_preventive_action = models.TextField(blank=True, null=True)
    owner = models.CharField(max_length=150, default='4PL Control Tower Operations')
    is_resolved = models.BooleanField(default=False)
    resolved_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = 'fourpl_exceptions'

    def __str__(self):
        return f"{self.exception_code}: {self.exception_type} ({self.severity})"


class FourplCustomsCase(BaseModel):
    """Customs coordination case and release confirmation."""
    case_number = models.CharField(max_length=50, unique=True, db_index=True)
    shipment = models.ForeignKey(FourplShipment, on_delete=models.CASCADE, related_name='customs_cases')
    broker = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='customs_cases')
    customs_office = models.CharField(max_length=150)
    declaration_type = models.CharField(max_length=50, default='IMPORT_CLEARANCE')
    duty_tax_estimate_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    is_sanctions_screened = models.BooleanField(default=True)
    clearance_status = models.CharField(max_length=30, default='CLEARED')
    release_date = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = 'fourpl_customs_cases'

    def __str__(self):
        return f"{self.case_number} ({self.clearance_status})"


class FourplDocument(BaseModel):
    """Digital document vault (BL, AWB, Commercial Invoice, Packing List, Certificate of Origin)."""
    document_code = models.CharField(max_length=50, unique=True, db_index=True)
    shipment = models.ForeignKey(FourplShipment, on_delete=models.CASCADE, related_name='documents')
    document_type = models.CharField(max_length=50, default='BILL_OF_LADING')
    document_title = models.CharField(max_length=255)
    file_url = models.CharField(max_length=500, blank=True, null=True)
    version = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=30, default='ISSUED')
    is_e_signed = models.BooleanField(default=True)

    class Meta:
        db_table = 'fourpl_documents'

    def __str__(self):
        return f"{self.document_code}: {self.document_title}"


class FourplWarehouseOrder(BaseModel):
    """Distributed 3PL warehouse fulfillment orders (Inbound ASN, Outbound Pick/Pack, Cross-Dock)."""
    ORDER_TYPE_CHOICES = (
        ('INBOUND_ASN', 'Advance Shipping Notice (ASN) Intake'),
        ('OUTBOUND_FULFILLMENT', 'Outbound Pick, Pack & Ship'),
        ('CROSS_DOCK', 'Cross-Docking Transshipment'),
    )

    order_number = models.CharField(max_length=50, unique=True, db_index=True)
    shipment = models.ForeignKey(FourplShipment, on_delete=models.CASCADE, related_name='warehouse_orders')
    warehouse_partner = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='warehouse_orders')
    order_type = models.CharField(max_length=30, choices=ORDER_TYPE_CHOICES, default='CROSS_DOCK')
    sku_lines_count = models.PositiveIntegerField(default=5)
    total_units_count = models.PositiveIntegerField(default=450)
    scheduled_date = models.DateField()
    status = models.CharField(max_length=30, default='COMPLETED')

    class Meta:
        db_table = 'fourpl_warehouse_orders'

    def __str__(self):
        return f"{self.order_number} ({self.order_type}) - {self.warehouse_partner.company_name}"


class FourplInventorySnapshot(BaseModel):
    """Stock visibility across distributed 3PL warehouses by SKU/lot/owner."""
    warehouse_partner = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='inventory_snapshots')
    sku_code = models.CharField(max_length=50, db_index=True)
    sku_name = models.CharField(max_length=200)
    lot_batch_number = models.CharField(max_length=100, blank=True, null=True)
    owner_client = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='owned_inventory')
    quantity_on_hand = models.PositiveIntegerField(default=100)
    quantity_allocated = models.PositiveIntegerField(default=20)
    bin_location = models.CharField(max_length=50, default='A-04-12')

    class Meta:
        db_table = 'fourpl_inventory_snapshots'

    def __str__(self):
        return f"{self.sku_code} ({self.quantity_on_hand} on hand) @ {self.warehouse_partner.company_name}"


class FourplTransportOrder(BaseModel):
    """Transport order and vehicle/driver allocation for road haulage legs."""
    transport_order_number = models.CharField(max_length=50, unique=True, db_index=True)
    leg = models.ForeignKey(FourplShipmentLeg, on_delete=models.CASCADE, related_name='transport_orders')
    transporter = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='transport_orders')
    vehicle_plate = models.CharField(max_length=50, blank=True, null=True)
    driver_name = models.CharField(max_length=100, blank=True, null=True)
    driver_phone = models.CharField(max_length=50, blank=True, null=True)
    dispatch_status = models.CharField(max_length=30, default='DISPATCHED')

    class Meta:
        db_table = 'fourpl_transport_orders'

    def __str__(self):
        return f"{self.transport_order_number} - {self.vehicle_plate} ({self.dispatch_status})"


class FourplDeliveryPod(BaseModel):
    """Electronic Proof of Delivery (ePOD) with recipient signature and GPS."""
    shipment = models.OneToOneField(FourplShipment, on_delete=models.CASCADE, related_name='delivery_pod')
    recipient_name = models.CharField(max_length=150)
    recipient_otp = models.CharField(max_length=20, blank=True, null=True)
    signature_url = models.CharField(max_length=500, blank=True, null=True)
    photo_url = models.CharField(max_length=500, blank=True, null=True)
    delivered_at = models.DateTimeField(auto_now_add=True)
    delivery_lat = models.DecimalField(max_digits=9, decimal_places=6, default=41.8781)
    delivery_lng = models.DecimalField(max_digits=9, decimal_places=6, default=-87.6298)
    delivery_status = models.CharField(max_length=30, default='DELIVERED')
    remarks = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'fourpl_delivery_pods'

    def __str__(self):
        return f"POD for {self.shipment.shipment_number} - Signed by {self.recipient_name}"


class FourplInvoice(BaseModel):
    """Customer invoice, 3PL vendor bill, or 4PL management fee."""
    INVOICE_TYPE_CHOICES = (
        ('CLIENT_INVOICE', 'Client Pass-Through Logistics Invoice'),
        ('MANAGEMENT_FEE', '4PL Control Tower Management Fee'),
        ('GAINSHARE', '4PL Value Gainshare Invoice'),
        ('VENDOR_BILL', '3PL / Carrier Vendor Freight Bill'),
    )

    invoice_number = models.CharField(max_length=50, unique=True, db_index=True)
    shipment = models.ForeignKey(FourplShipment, on_delete=models.CASCADE, related_name='invoices')
    partner = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='fourpl_invoices')
    invoice_type = models.CharField(max_length=30, choices=INVOICE_TYPE_CHOICES, default='CLIENT_INVOICE')
    invoice_date = models.DateField()
    due_date = models.DateField()
    currency = models.CharField(max_length=10, default='USD')
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    paid_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    payment_status = models.CharField(max_length=30, default='PAID')

    class Meta:
        db_table = 'fourpl_invoices'

    def __str__(self):
        return f"{self.invoice_number} ({self.invoice_type}) - ${self.total_amount}"


class FourplCostSettlement(BaseModel):
    """4PL end-to-end financial settlement and gainshare ledger."""
    shipment = models.OneToOneField(FourplShipment, on_delete=models.CASCADE, related_name='cost_settlement')
    budgeted_cost_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    actual_provider_cost_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    procurement_savings_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    fourpl_management_fee_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    fourpl_gainshare_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    total_client_billed_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    net_4pl_margin_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    settlement_status = models.CharField(max_length=30, default='SETTLED')

    class Meta:
        db_table = 'fourpl_cost_settlements'

    def __str__(self):
        return f"Settlement for {self.shipment.shipment_number}: Net Margin ${self.net_4pl_margin_usd}"


class FourplClaim(BaseModel):
    """Cargo damage, delay, or SLA breach claim."""
    claim_number = models.CharField(max_length=50, unique=True, db_index=True)
    shipment = models.ForeignKey(FourplShipment, on_delete=models.CASCADE, related_name='claims')
    claimant = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='filed_claims')
    responsible_provider = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='incurred_claims')
    claim_type = models.CharField(max_length=50, default='CARGO_DAMAGE')
    claimed_amount_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    settled_amount_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    surveyor_report = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=30, default='SETTLED')

    class Meta:
        db_table = 'fourpl_claims'

    def __str__(self):
        return f"{self.claim_number} ({self.claim_type}) - ${self.claimed_amount_usd}"


class FourplServiceTicket(BaseModel):
    """Customer service ticket and SLA escalation."""
    ticket_number = models.CharField(max_length=50, unique=True, db_index=True)
    shipment = models.ForeignKey(FourplShipment, on_delete=models.CASCADE, related_name='tickets')
    customer = models.ForeignKey(FourplPartner, on_delete=models.CASCADE, related_name='support_tickets')
    subject = models.CharField(max_length=255)
    priority = models.CharField(max_length=20, default='HIGH')  # LOW, MEDIUM, HIGH, URGENT
    sla_due_at = models.DateTimeField()
    status = models.CharField(max_length=30, default='RESOLVED')
    resolution_notes = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'fourpl_service_tickets'

    def __str__(self):
        return f"{self.ticket_number}: {self.subject} ({self.priority})"

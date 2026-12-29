from decimal import Decimal
from django.db import models
from django.utils import timezone
from common.models import TenantAwareModel, BaseModel


# ==========================================
# 1. ORGANIZATION, SUPPLIER, CUSTOMER & SKU MASTERS
# ==========================================
class ScmBusinessUnit(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_business_units', db_index=True)
    code = models.CharField(max_length=32, db_index=True)
    name = models.CharField(max_length=200)
    country_iso = models.CharField(max_length=8, default='DE')
    timezone_name = models.CharField(max_length=64, default='Europe/Berlin')
    default_currency = models.CharField(max_length=8, default='EUR')
    uom_system = models.CharField(max_length=16, default='METRIC')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'scm_business_units'
        unique_together = ('company', 'code')
        ordering = ['name']

    def __str__(self):
        return f"{self.code} - {self.name}"


class ScmPlant(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_plants', db_index=True)
    business_unit = models.ForeignKey(ScmBusinessUnit, on_delete=models.SET_NULL, null=True, blank=True, related_name='plants')
    linked_wms_warehouse = models.ForeignKey('wms.WmsWarehouse', on_delete=models.SET_NULL, null=True, blank=True)
    code = models.CharField(max_length=32, db_index=True)
    name = models.CharField(max_length=200)
    plant_type = models.CharField(max_length=32, default='MANUFACTURING_AND_DC')
    country_iso = models.CharField(max_length=8, default='DE')
    city = models.CharField(max_length=120, default='Munich')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'scm_plants'
        unique_together = ('company', 'code')

    def __str__(self):
        return f"{self.code} ({self.name})"


class ScmSupplier(TenantAwareModel):
    SUPPLIER_STATUSES = (('ONBOARDING', 'Onboarding'), ('APPROVED', 'Approved Vendor'), ('HOLD', 'Compliance / Quality Hold'), ('BLOCKED', 'Blocked'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_suppliers', db_index=True)
    supplier_code = models.CharField(max_length=48, db_index=True)
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=100, default='Electronic & Industrial')
    country_iso = models.CharField(max_length=8, default='CN')
    status = models.CharField(max_length=20, choices=SUPPLIER_STATUSES, default='APPROVED')
    currency = models.CharField(max_length=8, default='USD')
    portal_email = models.EmailField(blank=True)
    esg_score = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('84.00'))
    risk_score = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('22.00'))
    bank_change_pending_approval = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'scm_suppliers'
        unique_together = ('company', 'supplier_code')
        ordering = ['name']

    def __str__(self):
        return f"{self.supplier_code} - {self.name}"


class ScmSupplierSite(BaseModel):
    supplier = models.ForeignKey(ScmSupplier, on_delete=models.CASCADE, related_name='sites')
    site_code = models.CharField(max_length=40)
    city = models.CharField(max_length=120)
    country_iso = models.CharField(max_length=8)
    lead_time_days = models.PositiveIntegerField(default=21)
    daily_capacity_units = models.PositiveIntegerField(default=5000)

    class Meta:
        db_table = 'scm_supplier_sites'


class ScmCustomer(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_customers', db_index=True)
    customer_code = models.CharField(max_length=48, db_index=True)
    name = models.CharField(max_length=255)
    channel = models.CharField(max_length=32, default='B2B_ENTERPRISE')
    country_iso = models.CharField(max_length=8, default='DE')
    portal_email = models.EmailField(blank=True)
    sla_otif_target_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('98.00'))

    class Meta:
        db_table = 'scm_customers'
        unique_together = ('company', 'customer_code')


class ScmProductSku(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_products', db_index=True)
    preferred_supplier = models.ForeignKey(ScmSupplier, on_delete=models.SET_NULL, null=True, blank=True, related_name='supplied_skus')
    sku_code = models.CharField(max_length=64, db_index=True)
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=100, default='Components')
    uom = models.CharField(max_length=16, default='EACH')
    bom_reference = models.CharField(max_length=80, blank=True)
    hs_code = models.CharField(max_length=20, blank=True)
    standard_cost_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('50.00'))
    moq = models.PositiveIntegerField(default=50)
    pack_multiple = models.PositiveIntegerField(default=10)
    lead_time_days = models.PositiveIntegerField(default=14)
    safety_stock_qty = models.PositiveIntegerField(default=100)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'scm_products'
        unique_together = ('company', 'sku_code')
        ordering = ['sku_code']

    def __str__(self):
        return f"{self.sku_code} - {self.name}"


# ==========================================
# 2. DEMAND PLANNING, S&OP / IBP & SUPPLY PLANNING
# ==========================================
class ScmSopCycle(TenantAwareModel):
    CYCLE_STATUSES = (('DEMAND_REVIEW', 'Demand Review'), ('SUPPLY_REVIEW', 'Supply Review'), ('EXECUTIVE_CONSENSUS', 'Executive S&OP Review'), ('PUBLISHED', 'Approved & Published'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_sop_cycles', db_index=True)
    cycle_code = models.CharField(max_length=48, unique=True, db_index=True)
    planning_period = models.CharField(max_length=32, default='2027-Q1')
    status = models.CharField(max_length=24, choices=CYCLE_STATUSES, default='DEMAND_REVIEW')
    consensus_revenue_usd = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal('0.00'))
    consensus_gap_pct = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('0.00'))
    notes = models.TextField(blank=True)
    published_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        db_table = 'scm_sop_cycles'
        ordering = ['-created_at']


class ScmForecast(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_forecasts', db_index=True)
    business_unit = models.ForeignKey(ScmBusinessUnit, on_delete=models.SET_NULL, null=True, blank=True)
    plant = models.ForeignKey(ScmPlant, on_delete=models.SET_NULL, null=True, blank=True)
    sku = models.ForeignKey(ScmProductSku, on_delete=models.CASCADE, related_name='forecasts')
    sop_cycle = models.ForeignKey(ScmSopCycle, on_delete=models.SET_NULL, null=True, blank=True, related_name='forecasts')
    forecast_code = models.CharField(max_length=64, unique=True, db_index=True)
    period_label = models.CharField(max_length=32, default='2027-01')
    channel = models.CharField(max_length=32, default='GLOBAL_B2B')
    historical_actual_qty = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('500.00'))
    statistical_baseline_qty = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('520.00'))
    promotion_uplift_qty = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    consensus_qty = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('520.00'))
    mape_pct = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('6.40'))
    bias_pct = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('1.80'))
    current_version = models.PositiveIntegerField(default=1)
    is_locked = models.BooleanField(default=False)

    class Meta:
        db_table = 'scm_forecasts'
        ordering = ['-created_at']


class ScmForecastVersion(BaseModel):
    forecast = models.ForeignKey(ScmForecast, on_delete=models.CASCADE, related_name='versions')
    version_number = models.PositiveIntegerField()
    baseline_qty = models.DecimalField(max_digits=14, decimal_places=2)
    override_qty = models.DecimalField(max_digits=14, decimal_places=2)
    reason = models.TextField(blank=True)
    created_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    approved_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='scm_approved_forecast_versions')

    class Meta:
        db_table = 'scm_forecast_versions'
        ordering = ['-version_number']


class ScmDemandPlan(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_demand_plans', db_index=True)
    sop_cycle = models.ForeignKey(ScmSopCycle, on_delete=models.SET_NULL, null=True, blank=True)
    plan_number = models.CharField(max_length=64, unique=True)
    total_demand_units = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    status = models.CharField(max_length=24, default='DRAFT')

    class Meta:
        db_table = 'scm_demand_plans'


class ScmSupplyPlan(TenantAwareModel):
    PLAN_STATUSES = (('DRAFT', 'Draft Netting'), ('APPROVED', 'Approved Supply Plan'), ('RELEASED', 'Released to Procurement & Production'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_supply_plans', db_index=True)
    plant = models.ForeignKey(ScmPlant, on_delete=models.CASCADE, related_name='supply_plans')
    sku = models.ForeignKey(ScmProductSku, on_delete=models.CASCADE, related_name='supply_plans')
    forecast = models.ForeignKey(ScmForecast, on_delete=models.SET_NULL, null=True, blank=True)
    plan_number = models.CharField(max_length=64, unique=True, db_index=True)
    gross_demand_qty = models.PositiveIntegerField(default=0)
    on_hand_usable_qty = models.PositiveIntegerField(default=0)
    in_transit_qty = models.PositiveIntegerField(default=0)
    safety_stock_qty = models.PositiveIntegerField(default=0)
    net_requirement_qty = models.PositiveIntegerField(default=0)
    recommended_order_qty = models.PositiveIntegerField(default=0)
    order_release_date = models.DateField(default=timezone.now)
    status = models.CharField(max_length=24, choices=PLAN_STATUSES, default='DRAFT')
    is_shortage_flagged = models.BooleanField(default=False)

    class Meta:
        db_table = 'scm_supply_plans'
        ordering = ['-created_at']


class ScmScenario(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_scenarios', db_index=True)
    sop_cycle = models.ForeignKey(ScmSopCycle, on_delete=models.SET_NULL, null=True, blank=True, related_name='scenarios')
    scenario_code = models.CharField(max_length=48, unique=True)
    name = models.CharField(max_length=200)
    demand_shock_pct = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('0.00'))
    supplier_capacity_pct = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('100.00'))
    projected_service_level_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('98.50'))
    projected_working_capital_usd = models.DecimalField(max_digits=16, decimal_places=2, default=Decimal('125000.00'))
    is_selected = models.BooleanField(default=False)

    class Meta:
        db_table = 'scm_scenarios'


# ==========================================
# 3. PROCUREMENT, SOURCING, CONTRACTS & SUPPLIER COLLABORATION
# ==========================================
class ScmRequisition(TenantAwareModel):
    STATUSES = (('DRAFT', 'Draft'), ('SUBMITTED', 'Submitted'), ('APPROVED', 'Budget Approved'), ('REJECTED', 'Rejected'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_requisitions', db_index=True)
    plant = models.ForeignKey(ScmPlant, on_delete=models.CASCADE, related_name='requisitions')
    sku = models.ForeignKey(ScmProductSku, on_delete=models.CASCADE, related_name='requisitions')
    req_number = models.CharField(max_length=64, unique=True, db_index=True)
    cost_center = models.CharField(max_length=48, default='CC-MFG-100')
    quantity = models.PositiveIntegerField(default=100)
    estimated_total_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('5000.00'))
    status = models.CharField(max_length=20, choices=STATUSES, default='DRAFT', db_index=True)
    requested_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='scm_reqs_requested')
    approved_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='scm_reqs_approved')

    class Meta:
        db_table = 'scm_requisitions'
        ordering = ['-created_at']


class ScmRfq(TenantAwareModel):
    STATUSES = (('OPEN', 'Open for Bids'), ('EVALUATING', 'Bid Evaluation'), ('AWARDED', 'Sourcing Awarded'), ('CLOSED', 'Closed'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_rfqs', db_index=True)
    requisition = models.ForeignKey(ScmRequisition, on_delete=models.SET_NULL, null=True, blank=True, related_name='rfqs')
    sku = models.ForeignKey(ScmProductSku, on_delete=models.CASCADE, related_name='rfqs')
    rfq_number = models.CharField(max_length=64, unique=True, db_index=True)
    quantity = models.PositiveIntegerField(default=100)
    target_price_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('45.00'))
    closing_date = models.DateField(default=timezone.now)
    status = models.CharField(max_length=20, choices=STATUSES, default='OPEN')

    class Meta:
        db_table = 'scm_rfqs'
        ordering = ['-created_at']


class ScmBid(BaseModel):
    rfq = models.ForeignKey(ScmRfq, on_delete=models.CASCADE, related_name='bids')
    supplier = models.ForeignKey(ScmSupplier, on_delete=models.CASCADE, related_name='bids')
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=8, default='USD')
    lead_time_days = models.PositiveIntegerField(default=14)
    is_awarded = models.BooleanField(default=False)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'scm_bids'


class ScmSourcingAward(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_awards', db_index=True)
    rfq = models.ForeignKey(ScmRfq, on_delete=models.CASCADE, related_name='awards')
    winning_bid = models.ForeignKey(ScmBid, on_delete=models.PROTECT, related_name='awards')
    supplier = models.ForeignKey(ScmSupplier, on_delete=models.PROTECT, related_name='awards')
    award_number = models.CharField(max_length=64, unique=True)
    savings_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    approved_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        db_table = 'scm_sourcing_awards'


class ScmContract(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_contracts', db_index=True)
    supplier = models.ForeignKey(ScmSupplier, on_delete=models.CASCADE, related_name='contracts')
    contract_number = models.CharField(max_length=64, unique=True, db_index=True)
    category = models.CharField(max_length=100, default='Direct Materials')
    effective_from = models.DateField(default=timezone.now)
    expires_on = models.DateField(default=timezone.now)
    annual_commitment_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('100000.00'))
    sla_otd_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('96.00'))
    status = models.CharField(max_length=24, default='ACTIVE')

    class Meta:
        db_table = 'scm_contracts'


class ScmPurchaseOrder(TenantAwareModel):
    PO_STATUSES = (
        ('DRAFT', 'Draft PO'),
        ('APPROVED', 'Approved (Ready to Release)'),
        ('RELEASED', 'Released to Supplier'),
        ('ACKNOWLEDGED', 'Supplier Acknowledged'),
        ('ASN_SHIPPED', 'Supplier ASN Sent'),
        ('RECEIVED', 'WMS Received & Matched'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_purchase_orders', db_index=True)
    plant = models.ForeignKey(ScmPlant, on_delete=models.CASCADE, related_name='purchase_orders')
    supplier = models.ForeignKey(ScmSupplier, on_delete=models.PROTECT, related_name='purchase_orders')
    requisition = models.ForeignKey(ScmRequisition, on_delete=models.SET_NULL, null=True, blank=True)
    sourcing_award = models.ForeignKey(ScmSourcingAward, on_delete=models.SET_NULL, null=True, blank=True)
    contract = models.ForeignKey(ScmContract, on_delete=models.SET_NULL, null=True, blank=True)

    po_number = models.CharField(max_length=64, unique=True, db_index=True)
    version = models.PositiveIntegerField(default=1)
    currency = models.CharField(max_length=8, default='EUR')
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    fx_rate_to_usd = models.DecimalField(max_digits=14, decimal_places=6, default=Decimal('1.080000'))
    fx_source = models.CharField(max_length=64, default='ECB_REFERENCE_SIMULATED')
    incoterm = models.CharField(max_length=16, default='FOB')
    expected_delivery_date = models.DateField(default=timezone.now)
    supplier_promised_date = models.DateField(null=True, blank=True)
    asn_reference = models.CharField(max_length=80, blank=True)
    linked_wms_asn = models.ForeignKey('wms.WmsAsn', on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=24, choices=PO_STATUSES, default='DRAFT', db_index=True)
    approved_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        db_table = 'scm_purchase_orders'
        ordering = ['-created_at']


class ScmPoLine(BaseModel):
    purchase_order = models.ForeignKey(ScmPurchaseOrder, on_delete=models.CASCADE, related_name='lines')
    line_number = models.PositiveIntegerField(default=1)
    sku = models.ForeignKey(ScmProductSku, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    received_quantity = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'scm_po_lines'


class ScmSupplierScorecard(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_scorecards', db_index=True)
    supplier = models.ForeignKey(ScmSupplier, on_delete=models.CASCADE, related_name='scorecards')
    period_label = models.CharField(max_length=24, default='2026-Q4')
    otd_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('94.50'))
    quality_ppm = models.PositiveIntegerField(default=320)
    responsiveness_score = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('90.00'))
    overall_rating = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('92.20'))

    class Meta:
        db_table = 'scm_supplier_scorecards'


class ScmRiskAssessment(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_risks', db_index=True)
    supplier = models.ForeignKey(ScmSupplier, on_delete=models.SET_NULL, null=True, blank=True, related_name='risks')
    risk_code = models.CharField(max_length=48, unique=True)
    risk_domain = models.CharField(max_length=48, default='GEOPOLITICAL_SUPPLY')
    severity = models.CharField(max_length=16, default='HIGH')
    impact_summary = models.TextField()
    mitigation_plan = models.TextField()
    status = models.CharField(max_length=24, default='ACTIVE_MONITORING')

    class Meta:
        db_table = 'scm_risk_assessments'


# ==========================================
# 4. INVENTORY POLICIES, ORDERS, ATP, MANUFACTURING, QUALITY & COMPLIANCE
# ==========================================
class ScmInventoryPolicy(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_inventory_policies', db_index=True)
    plant = models.ForeignKey(ScmPlant, on_delete=models.CASCADE)
    sku = models.ForeignKey(ScmProductSku, on_delete=models.CASCADE)
    safety_stock_qty = models.PositiveIntegerField(default=100)
    reorder_point_qty = models.PositiveIntegerField(default=180)
    max_stock_qty = models.PositiveIntegerField(default=1200)
    days_of_cover_target = models.PositiveIntegerField(default=21)

    class Meta:
        db_table = 'scm_inventory_policies'
        unique_together = ('plant', 'sku')


class ScmReplenishment(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_replenishments', db_index=True)
    plant = models.ForeignKey(ScmPlant, on_delete=models.CASCADE)
    sku = models.ForeignKey(ScmProductSku, on_delete=models.CASCADE)
    replenishment_number = models.CharField(max_length=64, unique=True)
    replenishment_type = models.CharField(max_length=24, default='PURCHASE_REQUISITION')  # INTER_PLANT_TRANSFER, PRODUCTION
    quantity = models.PositiveIntegerField()
    status = models.CharField(max_length=24, default='RECOMMENDED')

    class Meta:
        db_table = 'scm_replenishments'


class ScmProductionRef(TenantAwareModel):
    """Links to external PLM/MES production runs without duplicating MES shop-floor ledger."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_production_refs', db_index=True)
    plant = models.ForeignKey(ScmPlant, on_delete=models.CASCADE)
    sku = models.ForeignKey(ScmProductSku, on_delete=models.CASCADE)
    production_order_no = models.CharField(max_length=64, unique=True)
    bom_version = models.CharField(max_length=24, default='BOM-V1')
    planned_qty = models.PositiveIntegerField(default=200)
    component_shortage = models.BooleanField(default=False)
    yield_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('98.50'))
    mes_status = models.CharField(max_length=24, default='SCHEDULED')
    is_simulated_mes = models.BooleanField(default=True)

    class Meta:
        db_table = 'scm_production_refs'


class ScmCustomerOrder(TenantAwareModel):
    STATUSES = (('OPEN', 'Open'), ('ATP_CONFIRMED', 'ATP Allocated'), ('FULFILLING', 'WMS/LMS Executing'), ('DELIVERED', 'Delivered'), ('CLOSED', 'Closed'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_customer_orders', db_index=True)
    customer = models.ForeignKey(ScmCustomer, on_delete=models.PROTECT, related_name='orders')
    plant = models.ForeignKey(ScmPlant, on_delete=models.PROTECT)
    sku = models.ForeignKey(ScmProductSku, on_delete=models.PROTECT)
    order_number = models.CharField(max_length=64, unique=True, db_index=True)
    ordered_qty = models.PositiveIntegerField()
    allocated_qty = models.PositiveIntegerField(default=0)
    promised_date = models.DateField(default=timezone.now)
    status = models.CharField(max_length=24, choices=STATUSES, default='OPEN', db_index=True)

    class Meta:
        db_table = 'scm_customer_orders'
        ordering = ['-created_at']


class ScmAtpResult(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_atp_results', db_index=True)
    customer_order = models.ForeignKey(ScmCustomerOrder, on_delete=models.CASCADE, related_name='atp_results')
    requested_qty = models.PositiveIntegerField()
    wms_available_qty = models.PositiveIntegerField(default=0)
    promised_qty = models.PositiveIntegerField(default=0)
    shortfall_qty = models.PositiveIntegerField(default=0)
    source_system = models.CharField(max_length=32, default='GLOBSUITE_WMS_LIVE')
    checked_at_utc = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'scm_atp_results'


class ScmShipmentRef(TenantAwareModel):
    """Links SCM Purchase/Customer Orders to GlobSuite LMS/FMS/TMS execution records."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_shipment_refs', db_index=True)
    customer_order = models.ForeignKey(ScmCustomerOrder, on_delete=models.SET_NULL, null=True, blank=True, related_name='shipment_refs')
    purchase_order = models.ForeignKey(ScmPurchaseOrder, on_delete=models.SET_NULL, null=True, blank=True, related_name='shipment_refs')
    lms_order = models.ForeignKey('lms.LmsOrder', on_delete=models.SET_NULL, null=True, blank=True)
    tms_shipment = models.ForeignKey('tms.TmsShipment', on_delete=models.SET_NULL, null=True, blank=True)
    external_shipment_ref = models.CharField(max_length=80, db_index=True)
    mode = models.CharField(max_length=32, default='MULTIMODAL')
    current_status = models.CharField(max_length=32, default='IN_TRANSIT')

    class Meta:
        db_table = 'scm_shipment_refs'


class ScmQualityResult(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_quality_results', db_index=True)
    supplier = models.ForeignKey(ScmSupplier, on_delete=models.SET_NULL, null=True, blank=True)
    sku = models.ForeignKey(ScmProductSku, on_delete=models.CASCADE)
    inspection_code = models.CharField(max_length=64, unique=True)
    lot_number = models.CharField(max_length=80, blank=True)
    result = models.CharField(max_length=24, default='PASSED')  # PASSED, HOLD, CAPA_OPEN
    capa_notes = models.TextField(blank=True)

    class Meta:
        db_table = 'scm_quality_results'


class ScmTradeComplianceRef(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_compliance_refs', db_index=True)
    purchase_order = models.ForeignKey(ScmPurchaseOrder, on_delete=models.SET_NULL, null=True, blank=True)
    customer_order = models.ForeignKey(ScmCustomerOrder, on_delete=models.SET_NULL, null=True, blank=True)
    hs_code = models.CharField(max_length=24)
    origin_country_iso = models.CharField(max_length=8, default='CN')
    destination_country_iso = models.CharField(max_length=8, default='DE')
    sanctions_screening = models.CharField(max_length=24, default='CLEARED')
    hold_active = models.BooleanField(default=False)
    evidence_ref = models.CharField(max_length=255, blank=True)

    class Meta:
        db_table = 'scm_trade_compliance_refs'


# ==========================================
# 5. FINANCE LANDED COST, ERP INVOICE REFS, SUSTAINABILITY & OUTBOX
# ==========================================
class ScmLandedCost(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_landed_costs', db_index=True)
    purchase_order = models.ForeignKey(ScmPurchaseOrder, on_delete=models.CASCADE, related_name='landed_costs')
    material_cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    freight_cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    customs_duty_cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    insurance_cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=8, default='EUR')
    fx_rate_to_usd = models.DecimalField(max_digits=14, decimal_places=6, default=Decimal('1.080000'))
    fx_source = models.CharField(max_length=64, default='ECB_REFERENCE_SIMULATED')
    fx_effective_date = models.DateField(default=timezone.now)
    total_landed_usd = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    ppv_variance_usd = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))

    class Meta:
        db_table = 'scm_landed_costs'

    def save(self, *args, **kwargs):
        native = Decimal(str(self.material_cost)) + Decimal(str(self.freight_cost)) + Decimal(str(self.customs_duty_cost)) + Decimal(str(self.insurance_cost))
        self.total_landed_usd = (native * Decimal(str(self.fx_rate_to_usd))).quantize(Decimal('0.01'))
        super().save(*args, **kwargs)


class ScmInvoiceReference(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_invoice_refs', db_index=True)
    purchase_order = models.ForeignKey(ScmPurchaseOrder, on_delete=models.CASCADE, related_name='invoice_refs')
    invoice_number = models.CharField(max_length=64, unique=True)
    match_status = models.CharField(max_length=24, default='THREE_WAY_MATCHED')
    amount_usd = models.DecimalField(max_digits=14, decimal_places=2)
    erp_sync_status = models.CharField(max_length=32, default='POSTED_TO_ERP_SIMULATED')

    class Meta:
        db_table = 'scm_invoice_references'


class ScmEmissionsRecord(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_emissions', db_index=True)
    supplier = models.ForeignKey(ScmSupplier, on_delete=models.SET_NULL, null=True, blank=True)
    shipment_ref = models.ForeignKey(ScmShipmentRef, on_delete=models.SET_NULL, null=True, blank=True)
    scope_category = models.CharField(max_length=32, default='SCOPE_3_UPSTREAM')
    estimated_co2e_kg = models.DecimalField(max_digits=12, decimal_places=3, default=Decimal('0.000'))
    factor_source = models.CharField(max_length=120, default='GLEC v3.0 / Ecoinvent 3.10 Reference')
    factor_version = models.CharField(max_length=32, default='v3.0')
    data_quality_label = models.CharField(max_length=32, default='SECONDARY_ESTIMATE')
    is_estimate = models.BooleanField(default=True)

    class Meta:
        db_table = 'scm_emissions_records'


class ScmIntegrationEvent(TenantAwareModel):
    STATUSES = (('PENDING', 'Pending'), ('RETRYING', 'Retrying'), ('DELIVERED', 'Delivered'), ('DEAD_LETTER', 'Dead-Letter Queue'))

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_integration_events', db_index=True)
    event_id = models.CharField(max_length=64, unique=True, db_index=True)
    source_system = models.CharField(max_length=48, default='SUPPLIER_PORTAL')
    event_type = models.CharField(max_length=64)
    correlation_id = models.CharField(max_length=100, db_index=True)
    idempotency_key = models.CharField(max_length=128, db_index=True)
    event_sequence = models.PositiveIntegerField(default=1)
    is_out_of_order = models.BooleanField(default=False)
    payload = models.JSONField(default=dict)
    status = models.CharField(max_length=20, choices=STATUSES, default='DELIVERED')
    retry_count = models.PositiveIntegerField(default=0)
    max_retries = models.PositiveIntegerField(default=3)
    last_error = models.TextField(blank=True)
    is_simulated = models.BooleanField(default=True)

    class Meta:
        db_table = 'scm_integration_events'
        unique_together = ('company', 'idempotency_key')
        ordering = ['-created_at']


class ScmAuditLog(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='scm_audit_logs', db_index=True)
    actor = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    actor_role = models.CharField(max_length=64, blank=True)
    action = models.CharField(max_length=64, db_index=True)
    entity_type = models.CharField(max_length=64)
    entity_id = models.CharField(max_length=64)
    previous_state = models.CharField(max_length=64, blank=True)
    new_state = models.CharField(max_length=64, blank=True)
    reason = models.TextField(blank=True)

    class Meta:
        db_table = 'scm_audit_logs'
        ordering = ['-created_at']

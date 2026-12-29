from django.db import models
from common.models import BaseModel


class ProdmgmtCategory(BaseModel):
    """
    Hierarchical International Category Classification Tree.
    Supports multi-level nesting (Parent Category -> Subcategory -> Micro-Domain).
    Maps to UNSPSC and GS1 GPC industry standards.
    """
    code = models.CharField(max_length=60, unique=True, db_index=True)
    name = models.CharField(max_length=150)
    parent = models.ForeignKey(
        'self',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='children'
    )
    unspsc_code = models.CharField(max_length=30, blank=True, null=True, help_text="UNSPSC Classification Code")
    gs1_gpc_brick = models.CharField(max_length=30, blank=True, null=True, help_text="GS1 GPC Brick Code")
    icon_name = models.CharField(max_length=50, default='Layers')
    description = models.TextField(blank=True, null=True)
    sort_order = models.PositiveIntegerField(default=10)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'prodmgmt_categories'
        ordering = ['sort_order', 'name']
        verbose_name = 'Product Category'
        verbose_name_plural = 'Product Categories'

    def __str__(self):
        if self.parent:
            return f"{self.parent.name} > {self.name}"
        return self.name

    @property
    def level(self):
        lvl = 0
        p = self.parent
        while p:
            lvl += 1
            p = p.parent
        return lvl


class ProdmgmtLogicalGroup(BaseModel):
    """
    Logical grouping of products for cross-cutting ecosystem architectures
    (e.g., Global Multimodal Execution, Port & Terminal Operations, Supply Chain Orchestration).
    """
    code = models.CharField(max_length=60, unique=True, db_index=True)
    name = models.CharField(max_length=150)
    tagline = models.CharField(max_length=255, blank=True, null=True)
    color_hex = models.CharField(max_length=20, default='#167D9A')
    badge_text = models.CharField(max_length=50, default='Enterprise')
    description = models.TextField(blank=True, null=True)
    icon_name = models.CharField(max_length=50, default='Boxes')
    sort_order = models.PositiveIntegerField(default=10)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'prodmgmt_logical_groups'
        ordering = ['sort_order', 'name']
        verbose_name = 'Logical Product Group'
        verbose_name_plural = 'Logical Product Groups'

    def __str__(self):
        return f"{self.name} ({self.code})"


class ProdmgmtProduct(BaseModel):
    """
    International Standardized Product Suite Model.
    Adheres strictly to clean branding (no redundant 'Globsuite' in product names)
    and module codes without bracketed numbers.
    """
    STATUS_CHOICES = (
        ('ACTIVE', 'Active / General Availability'),
        ('BETA', 'Private Preview / Beta'),
        ('MAINTENANCE', 'Maintenance / Long-Term Support'),
        ('DEPRECATED', 'Deprecated'),
    )

    TIER_CHOICES = (
        ('ENTERPRISE', 'Enterprise Mission-Critical'),
        ('PROFESSIONAL', 'Professional Business'),
        ('STANDARD', 'Standard Operational'),
        ('STARTER', 'Starter / Regional Branch'),
    )

    DEPLOYMENT_CHOICES = (
        ('MULTI_TENANT_CLOUD', 'Multi-Tenant Global Cloud SaaS'),
        ('HYBRID_DEDICATED', 'Hybrid Dedicated Tenant'),
        ('ON_PREMISES_AIRGAP', 'Private Cloud / On-Premises Air-Gapped'),
    )

    PRICING_MODEL_CHOICES = (
        ('TIERED_SUBSCRIPTION', 'Monthly/Annual Tiered Subscription'),
        ('TRANSACTION_VOLUME', 'Usage-Based / Per-Transaction'),
        ('HYBRID_SEATS', 'Base Platform + Licensed User Seats'),
    )

    code = models.CharField(max_length=50, unique=True, db_index=True)
    name = models.CharField(max_length=200)
    tagline = models.CharField(max_length=255, blank=True, null=True)
    category = models.ForeignKey(
        ProdmgmtCategory,
        on_delete=models.CASCADE,
        related_name='products'
    )
    logical_group = models.ForeignKey(
        ProdmgmtLogicalGroup,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='products'
    )
    version = models.CharField(max_length=30, default='2.4.0')
    standard_tier = models.CharField(max_length=30, choices=TIER_CHOICES, default='ENTERPRISE')
    deployment_model = models.CharField(max_length=40, choices=DEPLOYMENT_CHOICES, default='MULTI_TENANT_CLOUD')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='ACTIVE')
    pricing_model = models.CharField(max_length=40, choices=PRICING_MODEL_CHOICES, default='TIERED_SUBSCRIPTION')
    base_price_monthly_usd = models.DecimalField(max_digits=12, decimal_places=2, default=1200.00)
    minimum_commitment_months = models.PositiveIntegerField(default=12)
    sla_uptime_pct = models.DecimalField(max_digits=5, decimal_places=2, default=99.95)
    icon_name = models.CharField(max_length=50, default='Layers')
    overview_description = models.TextField(blank=True, null=True)
    compliance_certifications = models.JSONField(
        default=list,
        help_text="e.g. ISO 27001, SOC 2 Type II, IATA e-Freight, GDPR, WCO AEO"
    )
    supported_regions = models.JSONField(
        default=list,
        help_text="e.g. Global, North America, EMEA, APAC, LATAM"
    )
    supported_currencies = models.JSONField(
        default=list,
        help_text="e.g. USD, EUR, GBP, AED, SGD, JPY"
    )
    technical_specifications = models.JSONField(
        default=dict,
        help_text="Key architecture metrics: latency SLA, throughput, API protocols"
    )
    sort_order = models.PositiveIntegerField(default=10)

    class Meta:
        db_table = 'prodmgmt_products'
        ordering = ['sort_order', 'name']
        verbose_name = 'Standardized Product'
        verbose_name_plural = 'Standardized Products'

    def __str__(self):
        return f"{self.name} [{self.code}]"

    @property
    def core_modules_count(self):
        return self.modules.filter(is_core=True, is_active=True).count()

    @property
    def total_modules_count(self):
        return self.modules.filter(is_active=True).count()


class ProdmgmtModule(BaseModel):
    """
    Granular feature modules belonging to a product.
    Strictly follows clean naming (NO bracketed numbers like '(MOD-01)').
    """
    product = models.ForeignKey(
        ProdmgmtProduct,
        on_delete=models.CASCADE,
        related_name='modules'
    )
    code = models.CharField(max_length=80, db_index=True)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True, null=True)
    is_core = models.BooleanField(default=True)
    is_license_entitled = models.BooleanField(default=True)
    entitlement_unit = models.CharField(max_length=50, default='USER_SEAT')  # USER_SEAT, FACILITY, SHIPMENT, TRANSACTION
    sort_order = models.PositiveIntegerField(default=10)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'prodmgmt_modules'
        unique_together = ('product', 'code')
        ordering = ['sort_order', 'name']
        verbose_name = 'Product Module'
        verbose_name_plural = 'Product Modules'

    def __str__(self):
        return f"{self.product.code} - {self.name}"


class ProdmgmtAllocation(BaseModel):
    """
    Multi-tenant enterprise license allocation linking a product and authorized
    modules to a customer or distributor company.
    """
    STATUS_CHOICES = (
        ('ACTIVE', 'Active / Provisioned'),
        ('SUSPENDED', 'Suspended'),
        ('EXPIRED', 'Expired'),
        ('REVOKED', 'Revoked'),
    )

    allocator_company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='prodmgmt_allocations_given'
    )
    recipient_company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='prodmgmt_allocations_received'
    )
    product = models.ForeignKey(
        ProdmgmtProduct,
        on_delete=models.CASCADE,
        related_name='company_allocations'
    )
    allocated_license_quota = models.PositiveIntegerField(default=25)
    used_license_quota = models.PositiveIntegerField(default=0)
    authorized_modules = models.JSONField(
        default=list,
        help_text="List of module codes unlocked for this company"
    )
    can_redistribute = models.BooleanField(default=False)
    custom_wholesale_price_monthly = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='ACTIVE')
    valid_until = models.DateField(null=True, blank=True)

    class Meta:
        db_table = 'prodmgmt_allocations'
        unique_together = ('allocator_company', 'recipient_company', 'product')
        verbose_name = 'Product License Allocation'
        verbose_name_plural = 'Product License Allocations'

    def __str__(self):
        return f"{self.recipient_company.name} <- {self.product.name} ({self.allocated_license_quota} Seats)"

    @property
    def remaining_quota(self):
        return max(0, self.allocated_license_quota - self.used_license_quota)

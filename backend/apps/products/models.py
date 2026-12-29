from django.db import models
from django.core.exceptions import ValidationError
from common.models import BaseModel


class Product(BaseModel):
    STATUS_CHOICES = (
        ('active', 'Active'),
        ('inactive', 'Inactive'),
        ('deprecated', 'Deprecated'),
    )

    code = models.CharField(max_length=50, unique=True, db_index=True)
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=100, default='Enterprise Logistics', db_index=True)
    description = models.TextField(blank=True)
    version = models.CharField(max_length=50, default='1.0.0')
    icon_name = models.CharField(max_length=50, default='Layers')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')

    class Meta:
        db_table = 'products'
        verbose_name = 'Product'
        verbose_name_plural = 'Products'

    def __str__(self):
        return f"{self.name} ({self.code})"

    def get_modules(self):
        return self.modules.filter(is_active=True, is_deleted=False)


class ProductModule(BaseModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='modules')
    code = models.CharField(max_length=50, db_index=True)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    is_core = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'product_modules'
        unique_together = ('product', 'code')
        verbose_name = 'Product Module'
        verbose_name_plural = 'Product Modules'

    def __str__(self):
        return f"{self.product.code} - {self.name} ({self.code})"


class ProductAllocation(BaseModel):
    STATUS_CHOICES = (
        ('active', 'Active'),
        ('suspended', 'Suspended'),
        ('revoked', 'Revoked'),
    )

    allocator_company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='allocations_given'
    )
    recipient_company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='allocations_received'
    )
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='allocations')
    allocated_licenses_quota = models.PositiveIntegerField(default=10)
    used_licenses_count = models.PositiveIntegerField(default=0)
    allowed_modules = models.JSONField(default=list, help_text="List of module codes authorized in this allocation")
    can_redistribute = models.BooleanField(default=False)
    custom_wholesale_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')

    class Meta:
        db_table = 'product_allocations'
        unique_together = ('allocator_company', 'recipient_company', 'product')
        verbose_name = 'Product Allocation'
        verbose_name_plural = 'Product Allocations'

    def __str__(self):
        return f"{self.allocator_company.name} -> {self.recipient_company.name} ({self.product.code})"

    @property
    def remaining_quota(self):
        return max(0, self.allocated_licenses_quota - self.used_licenses_count)

    def consume_license_quota(self, count=1):
        if self.remaining_quota < count:
            raise ValidationError(f"Insufficient license quota. Available: {self.remaining_quota}, requested: {count}")
        self.used_licenses_count += count
        self.save(update_fields=['used_licenses_count', 'updated_at'])

    def release_license_quota(self, count=1):
        if self.used_licenses_count >= count:
            self.used_licenses_count -= count
            self.save(update_fields=['used_licenses_count', 'updated_at'])


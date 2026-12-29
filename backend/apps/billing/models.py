import uuid
from django.db import models
from django.utils import timezone
from common.models import BaseModel


class PricingRule(BaseModel):
    product = models.ForeignKey('products.Product', on_delete=models.CASCADE, related_name='pricing_rules')
    currency = models.CharField(max_length=3, default='USD')

    wholesale_price = models.DecimalField(max_digits=12, decimal_places=2, help_text="GlobSuite Floor Price")
    distributor_price = models.DecimalField(max_digits=12, decimal_places=2)
    sub_distributor_price = models.DecimalField(max_digits=12, decimal_places=2)
    reseller_price = models.DecimalField(max_digits=12, decimal_places=2)
    end_customer_price = models.DecimalField(max_digits=12, decimal_places=2)

    min_selling_price = models.DecimalField(max_digits=12, decimal_places=2)
    max_discount_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=15.00)

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'pricing_rules'
        verbose_name = 'Pricing Rule'
        verbose_name_plural = 'Pricing Rules'

    def __str__(self):
        return f"{self.product.code} Pricing ({self.currency})"


class CommissionRule(BaseModel):
    distributor = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='commission_rules')
    product = models.ForeignKey('products.Product', on_delete=models.CASCADE, related_name='commission_rules')

    commission_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=15.00)
    fixed_commission_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    renewal_commission_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=10.00)

    class Meta:
        db_table = 'commission_rules'
        unique_together = ('distributor', 'product')


class Invoice(BaseModel):
    STATUS_CHOICES = (
        ('draft', 'Draft'),
        ('issued', 'Issued'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
        ('cancelled', 'Cancelled'),
        ('refunded', 'Refunded'),
    )

    invoice_number = models.CharField(max_length=50, unique=True, db_index=True)
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='invoices')
    subscription = models.ForeignKey('subscriptions.Subscription', on_delete=models.SET_NULL, null=True, blank=True)
    license = models.ForeignKey('licenses.License', on_delete=models.SET_NULL, null=True, blank=True)

    subtotal = models.DecimalField(max_digits=12, decimal_places=2)
    tax_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    discount_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default='USD')

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='issued')
    issue_date = models.DateField(default=timezone.now)
    due_date = models.DateField()
    paid_date = models.DateField(null=True, blank=True)
    line_items = models.JSONField(default=list)

    class Meta:
        db_table = 'invoices'
        ordering = ['-issue_date']

    def __str__(self):
        return f"{self.invoice_number} - {self.company.name} ({self.total_amount} {self.currency})"


class CommissionTransaction(BaseModel):
    STATUS_CHOICES = (
        ('pending', 'Pending Approval'),
        ('approved', 'Approved'),
        ('paid', 'Paid'),
        ('cancelled', 'Cancelled'),
    )

    distributor = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='commissions_earned')
    source_company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='commissions_generated')
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='commissions')

    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default='USD')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    settled_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'commission_transactions'
        ordering = ['-created_at']


class Payment(BaseModel):
    STATUS_CHOICES = (
        ('initiated', 'Initiated'),
        ('pending_verification', 'Pending Verification'),
        ('successful', 'Successful'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    )

    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='payments')
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='payments')
    transaction_reference = models.CharField(max_length=150, unique=True, db_index=True)
    gateway_name = models.CharField(max_length=50, default='Stripe')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default='USD')
    payment_method = models.CharField(max_length=50, default='credit_card')
    status = models.CharField(max_length=25, choices=STATUS_CHOICES, default='initiated')
    verified_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'payments'
        ordering = ['-created_at']


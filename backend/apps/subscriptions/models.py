from django.db import models
from django.utils import timezone
from datetime import timedelta
from common.models import BaseModel


class SubscriptionPlan(BaseModel):
    CYCLE_CHOICES = (
        ('monthly', 'Monthly (30 Days)'),
        ('quarterly', 'Quarterly (90 Days)'),
        ('annual', 'Annual (365 Days)'),
        ('perpetual', 'Perpetual / Lifetime'),
    )

    product = models.ForeignKey('products.Product', on_delete=models.CASCADE, related_name='subscription_plans')
    name = models.CharField(max_length=100)
    billing_cycle = models.CharField(max_length=20, choices=CYCLE_CHOICES, default='annual')
    base_price = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    currency = models.CharField(max_length=3, default='USD')

    user_limit = models.PositiveIntegerField(default=10)
    device_limit = models.PositiveIntegerField(default=20)
    storage_limit_gb = models.PositiveIntegerField(default=25)
    grace_period_days = models.PositiveIntegerField(default=7)

    features = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'subscription_plans'
        verbose_name = 'Subscription Plan'
        verbose_name_plural = 'Subscription Plans'

    def __str__(self):
        return f"{self.product.code} - {self.name} ({self.billing_cycle})"


class Subscription(BaseModel):
    STATUS_CHOICES = (
        ('trial', 'Trial'),
        ('active', 'Active'),
        ('grace_period', 'Grace Period'),
        ('expired', 'Expired'),
        ('suspended', 'Suspended'),
        ('cancelled', 'Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='subscriptions')
    plan = models.ForeignKey(SubscriptionPlan, on_delete=models.PROTECT, related_name='active_subscriptions')
    start_date = models.DateTimeField(default=timezone.now)
    end_date = models.DateTimeField(null=True, blank=True, help_text="Null for perpetual")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    auto_renew = models.BooleanField(default=True)

    class Meta:
        db_table = 'subscriptions'
        verbose_name = 'Subscription'
        verbose_name_plural = 'Subscriptions'

    def __str__(self):
        return f"{self.company.name} - {self.plan.name} ({self.status})"

    @classmethod
    def calculate_end_date(cls, start_date, cycle):
        if cycle == 'monthly':
            return start_date + timedelta(days=30)
        elif cycle == 'quarterly':
            return start_date + timedelta(days=90)
        elif cycle == 'annual':
            return start_date + timedelta(days=365)
        return None # Perpetual


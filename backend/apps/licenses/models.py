import uuid
import secrets
from django.db import models
from django.utils import timezone
from datetime import timedelta
from common.models import BaseModel


class License(BaseModel):
    LICENSE_TYPE_CHOICES = (
        ('online', 'Online Cloud License'),
        ('offline', 'Offline Air-Gapped License'),
    )

    STATUS_CHOICES = (
        ('draft', 'Draft'),
        ('allocated', 'Allocated'),
        ('active', 'Active'),
        ('grace_period', 'Grace Period'),
        ('expired', 'Expired'),
        ('suspended', 'Suspended'),
        ('revoked', 'Revoked'),
    )

    license_key = models.CharField(max_length=100, unique=True, db_index=True)
    license_type = models.CharField(max_length=20, choices=LICENSE_TYPE_CHOICES, default='online')
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='licenses', db_index=True)
    product = models.ForeignKey('products.Product', on_delete=models.CASCADE, related_name='licenses', db_index=True)
    subscription = models.ForeignKey('subscriptions.Subscription', on_delete=models.SET_NULL, null=True, blank=True, related_name='licenses')

    parent_distributor = models.ForeignKey('companies.Company', on_delete=models.SET_NULL, null=True, blank=True, related_name='parent_licenses')
    direct_distributor = models.ForeignKey('companies.Company', on_delete=models.SET_NULL, null=True, blank=True, related_name='distributed_licenses')

    max_users = models.PositiveIntegerField(default=10)
    max_devices = models.PositiveIntegerField(default=25)
    allowed_modules = models.JSONField(default=list, help_text="Authorized module codes")

    installation_id = models.CharField(max_length=255, blank=True, null=True, db_index=True)
    machine_fingerprint_hash = models.CharField(max_length=255, blank=True, null=True)
    signature_algorithm = models.CharField(max_length=50, default='Ed25519')
    digital_signature = models.TextField(blank=True, null=True)

    issued_at = models.DateTimeField(default=timezone.now)
    expires_at = models.DateTimeField(null=True, blank=True, db_index=True)
    grace_period_days = models.PositiveIntegerField(default=7)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft', db_index=True)

    class Meta:
        db_table = 'licenses'
        verbose_name = 'License'
        verbose_name_plural = 'Licenses'
        indexes = [
            models.Index(fields=['company', 'status']),
            models.Index(fields=['product', 'status']),
            models.Index(fields=['expires_at', 'status']),
        ]

    def __str__(self):
        return f"{self.license_key} - {self.company.name} ({self.product.code})"

    @classmethod
    def generate_key_string(cls, product_code="GS"):
        random_part = secrets.token_hex(4).upper()
        random_part2 = secrets.token_hex(4).upper()
        current_year = timezone.now().year
        return f"{product_code[:6]}-{current_year}-{random_part}-{random_part2}"

    @property
    def is_active_and_valid(self):
        if self.status != 'active':
            return False
        if self.expires_at and timezone.now() > self.expires_at:
            # check grace period
            if timezone.now() <= (self.expires_at + timedelta(days=self.grace_period_days)):
                return True
            return False
        return True


class LicenseActivation(BaseModel):
    STATUS_CHOICES = (
        ('active', 'Active'),
        ('deactivated', 'Deactivated'),
        ('revoked', 'Revoked'),
    )

    license = models.ForeignKey(License, on_delete=models.CASCADE, related_name='activations')
    installation_id = models.CharField(max_length=255, db_index=True)
    machine_fingerprint = models.TextField()
    hardware_specs = models.JSONField(default=dict, blank=True)
    os_info = models.CharField(max_length=255, blank=True, default='')
    activated_ip = models.GenericIPAddressField(null=True, blank=True)
    activated_at = models.DateTimeField(auto_now_add=True)
    last_heartbeat_at = models.DateTimeField(default=timezone.now)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')

    class Meta:
        db_table = 'license_activations'


class LicenseValidationLog(models.Model):
    VALIDATION_TYPES = (
        ('online_api', 'Online API Check'),
        ('offline_file_import', 'Offline File Import'),
        ('heartbeat', 'Heartbeat Ping'),
    )

    license = models.ForeignKey(License, on_delete=models.CASCADE, related_name='validation_logs')
    validation_type = models.CharField(max_length=30, choices=VALIDATION_TYPES)
    request_ip = models.GenericIPAddressField(null=True, blank=True)
    machine_fingerprint = models.CharField(max_length=255, blank=True, null=True)
    is_valid = models.BooleanField(default=True)
    reason = models.CharField(max_length=255, blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'license_validation_logs'
        ordering = ['-timestamp']


class LicenseTransaction(BaseModel):
    TRANSACTION_TYPES = (
        ('generate', 'Generated'),
        ('allocate', 'Allocated'),
        ('activate', 'Activated'),
        ('renew', 'Renewed'),
        ('upgrade', 'Upgraded'),
        ('downgrade', 'Downgraded'),
        ('suspend', 'Suspended'),
        ('revoke', 'Revoked'),
    )

    license = models.ForeignKey(License, on_delete=models.CASCADE, related_name='transactions')
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPES)
    performed_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'license_transactions'
        ordering = ['-created_at']


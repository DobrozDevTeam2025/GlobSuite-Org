from django.db import models
from django.utils import timezone
from common.models import BaseModel


class Notification(BaseModel):
    TYPE_CHOICES = (
        ('info', 'Information'),
        ('success', 'Success'),
        ('warning', 'Warning'),
        ('error', 'Error'),
        ('license_expiry', 'License Expiry'),
        ('approval_needed', 'Approval Needed'),
        ('payment_received', 'Payment Received'),
        ('product_allocated', 'Product Allocated'),
    )

    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.CASCADE, related_name='notifications')
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, null=True, blank=True, related_name='notifications')
    title = models.CharField(max_length=255)
    message = models.TextField()
    notification_type = models.CharField(max_length=30, choices=TYPE_CHOICES, default='info')
    is_read = models.BooleanField(default=False, db_index=True)
    read_at = models.DateTimeField(null=True, blank=True)
    action_url = models.CharField(max_length=500, blank=True, null=True)

    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']

    def mark_as_read(self):
        self.is_read = True
        self.read_at = timezone.now()
        self.save(update_fields=['is_read', 'read_at'])


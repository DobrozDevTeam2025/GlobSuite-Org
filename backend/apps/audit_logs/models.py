from django.db import models
from common.models import BaseModel


class AuditLog(models.Model):
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_entries')
    company = models.ForeignKey('companies.Company', on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_entries')
    action = models.CharField(max_length=100, db_index=True)
    resource_type = models.CharField(max_length=100, db_index=True)
    resource_id = models.CharField(max_length=100, blank=True, null=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=500, blank=True, null=True)
    changes_snapshot = models.JSONField(default=dict, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'audit_logs'
        ordering = ['-timestamp']

    def delete(self, using=None, keep_parents=False):
        raise PermissionError("Audit logs are immutable and cannot be deleted.")

    def __str__(self):
        return f"[{self.timestamp}] {self.user} - {self.action} on {self.resource_type}:{self.resource_id}"


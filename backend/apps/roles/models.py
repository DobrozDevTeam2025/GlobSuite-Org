from django.db import models
from common.models import BaseModel


class TenantPermission(models.Model):
    code = models.CharField(max_length=100, unique=True, db_index=True)
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=100, default='General')
    description = models.TextField(blank=True)

    class Meta:
        db_table = 'tenant_permissions'
        ordering = ['category', 'code']

    def __str__(self):
        return f"{self.category}: {self.name} ({self.code})"


class TenantRole(BaseModel):
    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='roles',
        help_text="Null indicates a global standard role template"
    )
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=50, db_index=True)
    description = models.TextField(blank=True)
    is_system = models.BooleanField(default=False)
    permissions = models.ManyToManyField(TenantPermission, through='TenantRolePermission', related_name='roles')

    class Meta:
        db_table = 'tenant_roles'
        unique_together = ('company', 'code')

    def __str__(self):
        company_tag = self.company.name if self.company else "GLOBAL"
        return f"[{company_tag}] {self.name}"


class TenantRolePermission(models.Model):
    role = models.ForeignKey(TenantRole, on_delete=models.CASCADE)
    permission = models.ForeignKey(TenantPermission, on_delete=models.CASCADE)

    class Meta:
        db_table = 'tenant_role_permissions'
        unique_together = ('role', 'permission')


class TenantUserRole(BaseModel):
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.CASCADE, related_name='assigned_roles')
    role = models.ForeignKey(TenantRole, on_delete=models.CASCADE, related_name='user_assignments')

    class Meta:
        db_table = 'tenant_user_roles'
        unique_together = ('user', 'role')


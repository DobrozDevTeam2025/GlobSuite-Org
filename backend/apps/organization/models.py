from django.db import models
from common.models import BaseModel, TenantAwareModel


class OrganizationLevel(BaseModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='org_levels')
    level_order = models.PositiveIntegerField(help_text="1 for Highest, e.g. Region, 2 for Department, etc.")
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    class Meta:
        db_table = 'organization_levels'
        ordering = ['company', 'level_order']
        unique_together = ('company', 'level_order')

    def __str__(self):
        return f"{self.company.name} - L{self.level_order}: {self.name}"


class OrganizationUnit(BaseModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='org_units')
    level = models.ForeignKey(OrganizationLevel, on_delete=models.CASCADE, related_name='units')
    parent_unit = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='child_units')
    name = models.CharField(max_length=255, db_index=True)
    code = models.CharField(max_length=50, db_index=True)
    manager_user = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='managed_units')

    class Meta:
        db_table = 'organization_units'
        unique_together = ('company', 'code')

    def __str__(self):
        return f"{self.name} ({self.code})"


class Employee(BaseModel):
    STATUS_CHOICES = (
        ('active', 'Active'),
        ('on_leave', 'On Leave'),
        ('terminated', 'Terminated'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='employees')
    user = models.OneToOneField('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='employee_profile')
    unit = models.ForeignKey(OrganizationUnit, on_delete=models.SET_NULL, null=True, blank=True, related_name='employees')
    employee_code = models.CharField(max_length=50, db_index=True)
    first_name = models.CharField(max_length=150)
    last_name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=50, blank=True)
    job_title = models.CharField(max_length=100)
    department = models.CharField(max_length=100, blank=True)
    date_of_joining = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')

    class Meta:
        db_table = 'employees'
        unique_together = ('company', 'employee_code')

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.employee_code})"


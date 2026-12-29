import uuid
from django.db import models
from django.core.exceptions import ValidationError
from common.models import BaseModel, BaseManager


class CompanyType(models.Model):
    CODE_CHOICES = (
        ('product_owner', 'Product Owner (GlobSuite)'),
        ('master_distributor', 'Master Distributor'),
        ('distributor', 'Distributor'),
        ('sub_distributor', 'Sub Distributor'),
        ('reseller', 'Reseller'),
        ('end_customer', 'End Customer'),
    )

    code = models.CharField(max_length=50, unique=True, choices=CODE_CHOICES)
    name = models.CharField(max_length=100)
    can_distribute = models.BooleanField(default=False)
    max_downstream_depth = models.PositiveIntegerField(null=True, blank=True, help_text="Null means unlimited depth")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'company_types'
        verbose_name = 'Company Type'
        verbose_name_plural = 'Company Types'

    def __str__(self):
        return f"{self.name} ({self.code})"


class Company(BaseModel):
    STATUS_CHOICES = (
        ('pending', 'Pending Approval'),
        ('active', 'Active'),
        ('suspended', 'Suspended'),
        ('rejected', 'Rejected'),
        ('terminated', 'Terminated'),
    )

    company_type = models.ForeignKey(CompanyType, on_delete=models.PROTECT, related_name='companies')
    parent_company = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='child_companies',
        db_index=True
    )
    name = models.CharField(max_length=255, db_index=True)
    registration_number = models.CharField(max_length=100, unique=True, db_index=True)
    tax_id = models.CharField(max_length=100, blank=True, null=True)
    website = models.URLField(max_length=255, blank=True, null=True)
    business_email = models.EmailField(db_index=True)
    phone_number = models.CharField(max_length=50)

    country = models.CharField(max_length=100, db_index=True)
    state = models.CharField(max_length=100, blank=True, default='')
    city = models.CharField(max_length=100, blank=True, default='')
    address = models.TextField(blank=True, default='')
    postal_code = models.CharField(max_length=20, blank=True, default='')
    industry = models.CharField(max_length=100, blank=True, default='Logistics & Supply Chain')

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', db_index=True)
    distribution_level = models.PositiveIntegerField(default=0, help_text="0 for GlobSuite, 1 for Master Dist, etc.")

    max_sub_distributor_limit = models.PositiveIntegerField(default=10)
    max_customer_limit = models.PositiveIntegerField(default=50)
    discount_limit_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)

    # Materialized path for high performance hierarchy queries, e.g., '/1/3/8/'
    hierarchy_path = models.CharField(max_length=500, blank=True, db_index=True)

    class Meta:
        db_table = 'companies'
        verbose_name = 'Company'
        verbose_name_plural = 'Companies'
        indexes = [
            models.Index(fields=['status', 'company_type']),
            models.Index(fields=['parent_company', 'status']),
            models.Index(fields=['hierarchy_path']),
        ]

    def __str__(self):
        return f"{self.name} ({self.company_type.code})"

    def clean(self):
        # Anti-circular check
        if self.parent_company:
            if self.pk and self.parent_company.pk == self.pk:
                raise ValidationError("A company cannot be its own parent.")
            if self.pk and self.parent_company.is_descendant_of(self):
                raise ValidationError("Circular distribution hierarchy detected. Parent cannot be a descendant of child.")

    def save(self, *args, **kwargs):
        self.clean()
        if self.parent_company:
            self.distribution_level = self.parent_company.distribution_level + 1
        else:
            self.distribution_level = 0

        super().save(*args, **kwargs)

        # Update materialized hierarchy path
        if self.parent_company:
            new_path = f"{self.parent_company.hierarchy_path or '/'}{self.pk}/"
        else:
            new_path = f"/{self.pk}/"

        if self.hierarchy_path != new_path:
            self.hierarchy_path = new_path
            Company.objects.filter(pk=self.pk).update(hierarchy_path=new_path)

    def is_descendant_of(self, possible_ancestor):
        """Returns True if self is a child/grandchild of possible_ancestor."""
        curr = self.parent_company
        while curr is not None:
            if curr.pk == possible_ancestor.pk:
                return True
            curr = curr.parent_company
        return False

    def get_downstream_company_ids(self):
        """Returns all descendant company IDs including self."""
        if not self.hierarchy_path:
            return [self.pk]
        return list(Company.objects.filter(
            hierarchy_path__startswith=self.hierarchy_path
        ).values_list('id', flat=True))

    def get_child_companies(self):
        return self.child_companies.filter(is_deleted=False)


class CompanyRegistration(BaseModel):
    STATUS_CHOICES = (
        ('pending', 'Pending Review'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    )

    company_name = models.CharField(max_length=255)
    registration_number = models.CharField(max_length=100)
    website = models.URLField(blank=True, null=True)
    country = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    city = models.CharField(max_length=100)
    address = models.TextField()
    industry = models.CharField(max_length=100)

    contact_person = models.CharField(max_length=150)
    business_email = models.EmailField()
    mobile_number = models.CharField(max_length=50)

    company_type = models.ForeignKey(CompanyType, on_delete=models.PROTECT)
    parent_distributor = models.ForeignKey(Company, on_delete=models.SET_NULL, null=True, blank=True, related_name='registration_applications')
    requested_products = models.JSONField(default=list, blank=True)
    terms_accepted = models.BooleanField(default=False)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    reviewed_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_registrations')
    reviewed_at = models.DateTimeField(null=True, blank=True)
    review_notes = models.TextField(blank=True)
    created_company = models.OneToOneField(Company, on_delete=models.SET_NULL, null=True, blank=True, related_name='registration_source')

    class Meta:
        db_table = 'company_registrations'
        verbose_name = 'Company Registration'
        verbose_name_plural = 'Company Registrations'

    def __str__(self):
        return f"{self.company_name} - {self.status}"


class DistributionTerritory(BaseModel):
    distributor = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='territories')
    country = models.CharField(max_length=100)
    region = models.CharField(max_length=100, blank=True)
    is_exclusive = models.BooleanField(default=False)

    class Meta:
        db_table = 'distribution_territories'

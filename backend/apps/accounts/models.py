import uuid
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.db import models
from django.utils import timezone
from datetime import timedelta
from common.models import BaseModel


class PlatformUserManager(BaseUserManager):
    def create_user(self, email, username, password=None, **extra_fields):
        if not email:
            raise ValueError('The Email field must be set')
        if not username:
            raise ValueError('The Username field must be set')
        email = self.normalize_email(email)
        user = self.model(email=email, username=username, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email, username, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_platform_admin', True)
        extra_fields.setdefault('platform_role', 'SUPER_ADMIN')
        extra_fields.setdefault('is_verified', True)

        return self.create_user(email, username, password, **extra_fields)


class PlatformUser(AbstractBaseUser, PermissionsMixin):
    PLATFORM_ROLE_CHOICES = (
        ('SUPER_ADMIN', 'GlobSuite Super Admin'),
        ('PLATFORM_ADMIN', 'Platform Administrator'),
        ('PRODUCT_ADMIN', 'Product Administrator'),
        ('LICENSE_ADMIN', 'License Administrator'),
        ('FINANCE_ADMIN', 'Finance Administrator'),
        ('SUPPORT_ADMIN', 'Support Administrator'),
    )

    COMPANY_ROLE_CHOICES = (
        ('COMPANY_OWNER', 'Company Owner'),
        ('COMPANY_ADMIN', 'Company Admin'),
        ('MASTER_DIST_ADMIN', 'Master Distributor Admin'),
        ('DIST_ADMIN', 'Distributor Admin'),
        ('RESELLER_ADMIN', 'Reseller Admin'),
        ('DEPT_ADMIN', 'Department Admin'),
        ('BRANCH_ADMIN', 'Branch Admin'),
        ('UNIT_ADMIN', 'Unit Admin'),
        ('MANAGER', 'Manager'),
        ('EMPLOYEE', 'Employee'),
    )

    uuid = models.UUIDField(default=uuid.uuid4, editable=False, unique=True, db_index=True)
    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='users',
        db_index=True
    )
    email = models.EmailField(unique=True, db_index=True)
    username = models.CharField(max_length=150, unique=True, db_index=True)
    first_name = models.CharField(max_length=150, blank=True)
    last_name = models.CharField(max_length=150, blank=True)
    phone_number = models.CharField(max_length=50, blank=True, null=True)

    is_platform_admin = models.BooleanField(default=False)
    is_company_admin = models.BooleanField(default=False)
    platform_role = models.CharField(max_length=50, choices=PLATFORM_ROLE_CHOICES, blank=True, null=True)
    company_role = models.CharField(max_length=50, choices=COMPANY_ROLE_CHOICES, default='EMPLOYEE')

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    is_verified = models.BooleanField(default=False)

    mfa_enabled = models.BooleanField(default=False)
    mfa_secret = models.CharField(max_length=255, blank=True, null=True)

    allowed_modules = models.JSONField(
        default=list,
        blank=True,
        help_text="Explicit module codes allowed for this user. Empty list means inherits from company product allocations."
    )

    failed_login_attempts = models.PositiveIntegerField(default=0)
    lockout_until = models.DateTimeField(null=True, blank=True)
    last_login_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = PlatformUserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']

    class Meta:
        db_table = 'platform_users'
        verbose_name = 'User'
        verbose_name_plural = 'Users'
        indexes = [
            models.Index(fields=['email', 'username']),
            models.Index(fields=['company', 'company_role']),
        ]

    def __str__(self):
        return f"{self.username} ({self.email})"

    def get_full_name(self):
        full = f"{self.first_name} {self.last_name}".strip()
        return full if full else self.username

    def get_short_name(self):
        return self.first_name if self.first_name else self.username

    @property
    def is_locked_out(self):
        if self.lockout_until and timezone.now() < self.lockout_until:
            return True
        return False

    def record_failed_attempt(self):
        self.failed_login_attempts += 1
        if self.failed_login_attempts >= 5:
            self.lockout_until = timezone.now() + timedelta(minutes=15)
        self.save(update_fields=['failed_login_attempts', 'lockout_until'])

    def reset_failed_attempts(self):
        if self.failed_login_attempts > 0 or self.lockout_until is not None:
            self.failed_login_attempts = 0
            self.lockout_until = None
            self.save(update_fields=['failed_login_attempts', 'lockout_until'])

    def get_effective_modules(self):
        """
        Returns list of module codes allowed for this user:
        - If platform admin, returns all active module codes.
        - If user has explicit allowed_modules assigned, returns those.
        - Otherwise, inherits from company's active product allocations.
        """
        if self.is_platform_admin:
            from apps.products.models import ProductModule
            return list(ProductModule.objects.filter(is_active=True).values_list('code', flat=True))
        if self.allowed_modules and len(self.allowed_modules) > 0:
            return self.allowed_modules
        if self.company:
            from apps.products.models import ProductAllocation
            allocs = ProductAllocation.objects.filter(recipient_company=self.company, status='active')
            modules = set()
            for a in allocs:
                if a.allowed_modules:
                    modules.update(a.allowed_modules)
            return list(modules)
        return []


import uuid
from django.db import models
from django.utils import timezone


class SecSecurityPolicy(models.Model):
    """Tenant or global configurable security policy settings."""
    company = models.OneToOneField('companies.Company', on_delete=models.CASCADE, null=True, blank=True, related_name='security_policy')
    min_password_length = models.PositiveSmallIntegerField(default=10)
    require_uppercase = models.BooleanField(default=True)
    require_lowercase = models.BooleanField(default=True)
    require_digit = models.BooleanField(default=True)
    require_special_char = models.BooleanField(default=True)
    max_failed_login_attempts = models.PositiveSmallIntegerField(default=5)
    lockout_minutes = models.PositiveSmallIntegerField(default=15)
    captcha_after_failed_attempts = models.PositiveSmallIntegerField(default=3)
    session_idle_timeout_minutes = models.PositiveSmallIntegerField(default=30)
    mfa_enforced_for_admins = models.BooleanField(default=False)
    signed_url_ttl_seconds = models.PositiveIntegerField(default=300)
    data_retention_days = models.PositiveIntegerField(default=365)
    enforce_strict_cors = models.BooleanField(default=True)
    updated_by = models.CharField(max_length=150, blank=True, default='')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sec_security_policies'


class SecLoginEvent(models.Model):
    """Immutable authentication event history (logins, failures, lockouts, MFA, logouts)."""
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='sec_login_events')
    company = models.ForeignKey('companies.Company', on_delete=models.SET_NULL, null=True, blank=True, related_name='sec_login_events')
    identifier_attempted = models.CharField(max_length=200, db_index=True)
    event_type = models.CharField(
        max_length=40,
        choices=[
            ('LOGIN_SUCCESS', 'Successful Login'),
            ('LOGIN_FAILED', 'Failed Login Attempt'),
            ('LOCKOUT_TRIGGERED', 'Account Lockout Triggered'),
            ('MFA_VERIFIED', 'MFA Verified'),
            ('MFA_FAILED', 'MFA Verification Failed'),
            ('LOGOUT', 'Single Session Logout'),
            ('LOGOUT_ALL', 'Global Logout All Devices'),
            ('PASSWORD_RESET', 'Password Reset Completed'),
        ],
        db_index=True,
    )
    success = models.BooleanField(default=False, db_index=True)
    ip_address = models.CharField(max_length=64, blank=True, default='')
    user_agent = models.CharField(max_length=500, blank=True, default='')
    device_summary = models.CharField(max_length=120, blank=True, default='Web Browser')
    is_suspicious = models.BooleanField(default=False, db_index=True)
    failure_reason = models.CharField(max_length=255, blank=True, default='')
    timestamp = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = 'sec_login_events'
        ordering = ['-timestamp']


class SecUserSession(models.Model):
    """Tracked active & revoked user sessions."""
    session_id = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.CASCADE, related_name='sec_sessions')
    company = models.ForeignKey('companies.Company', on_delete=models.SET_NULL, null=True, blank=True)
    jti = models.CharField(max_length=128, blank=True, default='', db_index=True)
    ip_address = models.CharField(max_length=64, blank=True, default='')
    user_agent = models.CharField(max_length=500, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    last_activity_at = models.DateTimeField(default=timezone.now)
    expires_at = models.DateTimeField()
    is_revoked = models.BooleanField(default=False, db_index=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    revoked_reason = models.CharField(max_length=120, blank=True, default='')

    class Meta:
        db_table = 'sec_user_sessions'
        ordering = ['-created_at']


class SecMfaChallenge(models.Model):
    """Server-verified cryptographic MFA challenge (replaces insecure static OTP checks)."""
    challenge_token = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.CASCADE, related_name='sec_mfa_challenges')
    otp_hash = models.CharField(max_length=128, blank=True, default='')
    attempts = models.PositiveSmallIntegerField(default=0)
    max_attempts = models.PositiveSmallIntegerField(default=5)
    expires_at = models.DateTimeField()
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sec_mfa_challenges'


class SecPasswordResetToken(models.Model):
    """Single-use hashed password reset token."""
    token_hash = models.CharField(max_length=128, unique=True, db_index=True)
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.CASCADE, related_name='sec_reset_tokens')
    requested_ip = models.CharField(max_length=64, blank=True, default='')
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sec_password_resets'


class SecUserAccessScope(models.Model):
    """Granular Branch, Warehouse, Department & CRUD/Export/Approve scope matrix."""
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='sec_user_scopes')
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.CASCADE, related_name='sec_access_scopes')
    role_name = models.CharField(max_length=80, default='Employee')
    branch_ref = models.CharField(max_length=120, blank=True, default='ALL')
    warehouse_ref = models.CharField(max_length=120, blank=True, default='ALL')
    department_ref = models.CharField(max_length=120, blank=True, default='ALL')
    module_codes = models.JSONField(default=list, blank=True)
    can_create = models.BooleanField(default=False)
    can_read = models.BooleanField(default=True)
    can_update = models.BooleanField(default=False)
    can_delete = models.BooleanField(default=False)
    can_export = models.BooleanField(default=False)
    can_import = models.BooleanField(default=False)
    can_approve = models.BooleanField(default=False)
    can_reject = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sec_user_scopes'


class SecManagedFile(models.Model):
    """Private tenant-isolated file registry with magic-byte MIME check & SHA-256 verification."""
    file_uuid = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='sec_files')
    uploaded_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True)
    original_filename = models.CharField(max_length=255)
    stored_relpath = models.CharField(max_length=255)
    content_type = models.CharField(max_length=120)
    size_bytes = models.PositiveBigIntegerField(default=0)
    sha256_checksum = models.CharField(max_length=64)
    module_name = models.CharField(max_length=60, default='SECURITY_VAULT')
    av_scan_status = models.CharField(
        max_length=30,
        choices=[('CLEAN', 'Verified Clean'), ('QUARANTINED', 'Quarantined'), ('PENDING_EXTERNAL_AV', 'Pending External AV')],
        default='CLEAN',
    )
    is_private = models.BooleanField(default=True)
    is_deleted = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sec_managed_files'
        ordering = ['-created_at']


class SecFileAccessLog(models.Model):
    """File upload & signed download audit history."""
    managed_file = models.ForeignKey(SecManagedFile, on_delete=models.CASCADE, related_name='access_logs')
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    action = models.CharField(max_length=30, choices=[('UPLOAD', 'Upload'), ('SIGNED_URL_ISSUED', 'Signed URL Issued'), ('DOWNLOAD', 'Download'), ('DENIED', 'Access Denied')])
    ip_address = models.CharField(max_length=64, blank=True, default='')
    success = models.BooleanField(default=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sec_file_access_logs'
        ordering = ['-timestamp']


class SecBackupRecord(models.Model):
    """Database backup & recovery verification status ledger."""
    company = models.ForeignKey('companies.Company', on_delete=models.SET_NULL, null=True, blank=True)
    backup_code = models.CharField(max_length=64, unique=True)
    backup_type = models.CharField(max_length=40, choices=[('FULL_SNAPSHOT', 'Full Snapshot'), ('INCREMENTAL', 'Incremental'), ('SCHEMA_VERIFY', 'Integrity Check')], default='FULL_SNAPSHOT')
    storage_target = models.CharField(max_length=200, default='Encrypted Offsite Vault')
    checksum_sha256 = models.CharField(max_length=64, blank=True, default='')
    size_bytes = models.PositiveBigIntegerField(default=0)
    status = models.CharField(max_length=25, choices=[('COMPLETED', 'Completed'), ('VERIFIED', 'Recovery Tested'), ('FAILED', 'Failed')], default='COMPLETED')
    verified_recovery = models.BooleanField(default=False)
    notes = models.TextField(blank=True, default='')
    created_by = models.CharField(max_length=150, default='System')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sec_backup_records'
        ordering = ['-created_at']


class SecApiActivityLog(models.Model):
    """Structured security API trace log."""
    correlation_id = models.CharField(max_length=64, db_index=True)
    user = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True)
    company = models.ForeignKey('companies.Company', on_delete=models.SET_NULL, null=True, blank=True)
    method = models.CharField(max_length=12)
    path = models.CharField(max_length=255, db_index=True)
    status_code = models.PositiveSmallIntegerField(db_index=True)
    ip_address = models.CharField(max_length=64, blank=True, default='')
    duration_ms = models.PositiveIntegerField(default=0)
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'sec_api_activity_logs'
        ordering = ['-timestamp']

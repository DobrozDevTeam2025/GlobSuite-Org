from decimal import Decimal
import uuid
from django.db import models
from django.utils import timezone
from apps.companies.models import Company
from apps.dms.dms_models import (
    DmsCarrierPartner,
    DmsDeliveryJob,
    DmsDeliverySlot,
    DmsDeliveryZone,
    DmsDriver,
    DmsHub,
    DmsRouteWave,
)


class DmsCapacityCalendar(models.Model):
    """Per-hub and delivery zone daily parcel capacity, blackout & cut-off governance."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_capacity_calendars')
    hub = models.ForeignKey(DmsHub, on_delete=models.CASCADE, related_name='capacity_calendars')
    zone = models.ForeignKey(DmsDeliveryZone, on_delete=models.SET_NULL, null=True, blank=True, related_name='capacity_calendars')
    service_date = models.DateField(db_index=True)
    max_jobs = models.PositiveIntegerField(default=250)
    booked_jobs = models.PositiveIntegerField(default=0)
    cutoff_time = models.TimeField(default='18:00:00')
    is_blackout = models.BooleanField(default=False)
    blackout_reason = models.CharField(max_length=200, blank=True, default='')
    version = models.PositiveIntegerField(default=1)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'dms_capacity_calendars'
        unique_together = ('hub', 'zone', 'service_date')

    def __str__(self):
        return f"{self.hub.code} {self.service_date} ({self.booked_jobs}/{self.max_jobs})"


class DmsRescheduleRequest(models.Model):
    """Auditable delivery slot/address reschedule workflow with capacity revalidation."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_reschedule_requests')
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='reschedule_requests')
    requested_date = models.DateField()
    requested_slot = models.ForeignKey(DmsDeliverySlot, on_delete=models.SET_NULL, null=True, blank=True)
    reason_code = models.CharField(max_length=60, default='CUSTOMER_REQUEST')
    notes = models.TextField(blank=True, default='')
    requested_by = models.CharField(max_length=120, default='System')
    validation_status = models.CharField(
        max_length=30,
        choices=[('PENDING', 'Pending'), ('CONFIRMED', 'Confirmed'), ('REJECTED_CAPACITY', 'Rejected - No Capacity'), ('REJECTED_BLACKOUT', 'Rejected - Blackout')],
        default='PENDING',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_reschedule_requests'


class DmsRoutePlanRef(models.Model):
    """Reference linking a DMS last-mile wave/job to authoritative TMS linehaul & FMS vehicle."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_route_plan_refs')
    wave = models.OneToOneField(DmsRouteWave, on_delete=models.CASCADE, related_name='route_plan_ref')
    tms_shipment = models.ForeignKey('tms.TmsShipment', on_delete=models.SET_NULL, null=True, blank=True, related_name='dms_route_refs')
    fms_vehicle = models.ForeignKey('fms.FmsVehicle', on_delete=models.SET_NULL, null=True, blank=True, related_name='dms_route_refs')
    eta_source_type = models.CharField(
        max_length=30,
        choices=[('LIVE_PROVIDER', 'Live Provider ETA'), ('CALCULATED', 'Calculated Corridor ETA'), ('MANUAL', 'Manual Dispatcher ETA')],
        default='CALCULATED',
    )
    gps_freshness_status = models.CharField(
        max_length=20,
        choices=[('LIVE', 'Live GPS'), ('STALE', 'Stale GPS'), ('SIMULATED', 'Simulated Demo GPS')],
        default='SIMULATED',
    )
    last_gps_at_utc = models.DateTimeField(null=True, blank=True)
    is_simulated = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'dms_route_plan_refs'


class DmsOtpVerification(models.Model):
    """Hashed OTP challenge for high-value / PIN-gated Proof of Delivery."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_otp_verifications')
    job = models.ForeignKey(DmsDeliveryJob, on_delete=models.CASCADE, related_name='otp_verifications')
    otp_hash = models.CharField(max_length=128)
    attempts = models.PositiveSmallIntegerField(default=0)
    max_attempts = models.PositiveSmallIntegerField(default=5)
    expires_at = models.DateTimeField()
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_otp_verifications'


class DmsSlaClock(models.Model):
    """Deadline and breach monitor for delivery jobs and exceptions."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_sla_clocks')
    job = models.OneToOneField(DmsDeliveryJob, on_delete=models.CASCADE, related_name='sla_clock')
    sla_due_utc = models.DateTimeField(db_index=True)
    status = models.CharField(
        max_length=25,
        choices=[('ON_TRACK', 'On Track'), ('AT_RISK', 'At Risk'), ('BREACHED', 'Breached'), ('MET', 'Met'), ('PAUSED', 'Paused')],
        default='ON_TRACK',
    )
    assigned_owner = models.CharField(max_length=120, blank=True, default='Dispatch Desk')
    breached_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'dms_sla_clocks'


class DmsRiderProfile(models.Model):
    """Contractor / Rider compensation profile paired to a DmsDriver record."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_rider_profiles')
    driver = models.OneToOneField(DmsDriver, on_delete=models.CASCADE, related_name='rider_profile')
    contractor_type = models.CharField(
        max_length=30,
        choices=[('EMPLOYED_COURIER', 'Employed Courier'), ('INDEPENDENT_RIDER', 'Independent Contractor Rider'), ('PARTNER_FLEET', '3PL Fleet Driver')],
        default='INDEPENDENT_RIDER',
    )
    pay_model = models.CharField(
        max_length=30,
        choices=[('PER_STOP', 'Per Delivered Stop'), ('HYBRID_BASE_KM', 'Base Shift + Per Stop + KM'), ('SHIFT_FLAT', 'Flat Shift Rate')],
        default='HYBRID_BASE_KM',
    )
    base_shift_rate = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('40.00'))
    per_stop_rate = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('3.25'))
    per_km_rate = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('0.45'))
    reattempt_bonus = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('1.50'))
    payout_currency = models.CharField(max_length=10, default='EUR')
    settlement_account_ref = models.CharField(max_length=120, blank=True, default='IBAN-REDACTED-SEPA')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'dms_rider_profiles'


class DmsDriverPayout(models.Model):
    """Explainable driver/rider settlement ledger item with approval & ERP reference."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_driver_payouts')
    driver = models.ForeignKey(DmsDriver, on_delete=models.CASCADE, related_name='payouts')
    wave = models.ForeignKey(DmsRouteWave, on_delete=models.SET_NULL, null=True, blank=True, related_name='payouts')
    payout_number = models.CharField(max_length=60, unique=True)
    period_date = models.DateField(default=timezone.now)
    delivered_stops_count = models.PositiveIntegerField(default=0)
    reattempt_count = models.PositiveIntegerField(default=0)
    distance_km = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('0.00'))
    waiting_minutes = models.PositiveIntegerField(default=0)
    base_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    stop_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    distance_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    waiting_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    adjustment_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=10, default='EUR')
    status = models.CharField(
        max_length=25,
        choices=[('DRAFT', 'Draft'), ('APPROVED', 'Approved'), ('EXPORTED_ERP', 'Exported to ERP'), ('PAID', 'Paid')],
        default='DRAFT',
    )
    explanation_notes = models.TextField(blank=True, default='')
    approved_by = models.CharField(max_length=120, blank=True, default='')
    erp_reference = models.CharField(max_length=100, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_driver_payouts'


class DmsCarrierSettlement(models.Model):
    """3PL & partner carrier settlement batch with dispute & ERP reconciliation."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_carrier_settlements')
    carrier = models.ForeignKey(DmsCarrierPartner, on_delete=models.CASCADE, related_name='settlements')
    batch_number = models.CharField(max_length=60, unique=True)
    period_start = models.DateField()
    period_end = models.DateField()
    job_count = models.PositiveIntegerField(default=0)
    gross_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    claims_deduction = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    net_payable = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=10, default='EUR')
    status = models.CharField(
        max_length=25,
        choices=[('OPEN', 'Open'), ('APPROVED', 'Approved'), ('DISPUTED', 'Disputed'), ('SETTLED', 'Settled')],
        default='OPEN',
    )
    erp_reference = models.CharField(max_length=100, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'dms_carrier_settlements'


class DmsIntegrationMessage(models.Model):
    """Transactional outbox / inbound replay queue bridging OMS, WMS, TMS, FMS & ERP."""
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='dms_integration_messages')
    correlation_id = models.CharField(max_length=64, default=uuid.uuid4, db_index=True)
    idempotency_key = models.CharField(max_length=120, unique=True)
    source_system = models.CharField(max_length=50, default='GlobSuite DMS')
    target_system = models.CharField(max_length=50, default='GlobSuite OMS')
    event_type = models.CharField(max_length=80)
    payload_json = models.JSONField(default=dict)
    status = models.CharField(
        max_length=20,
        choices=[('PENDING', 'Pending'), ('PROCESSED', 'Processed'), ('RETRY', 'Retry Scheduled'), ('DLQ', 'Dead Letter Queue')],
        default='PENDING',
        db_index=True,
    )
    retry_count = models.PositiveIntegerField(default=0)
    last_error = models.TextField(blank=True, default='')
    is_simulated = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    processed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'dms_integration_messages'

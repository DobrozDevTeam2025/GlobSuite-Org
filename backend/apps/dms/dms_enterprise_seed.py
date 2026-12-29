"""
GlobSuite Delivery Management System (DMS) — Phase 2 Enterprise Demo Data Seeder
Clearly labels simulated telemetry/integration fixtures (is_simulated=True).
"""
import os
import sys
from datetime import date, timedelta
from decimal import Decimal
import django

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.utils import timezone
from apps.companies.models import Company
from apps.dms.dms_models import DmsCarrierPartner, DmsDeliveryJob, DmsDeliveryZone, DmsDriver, DmsHub, DmsRouteWave
from apps.dms.dms_enterprise_models import (
    DmsCapacityCalendar,
    DmsCarrierSettlement,
    DmsIntegrationMessage,
    DmsRiderProfile,
    DmsRoutePlanRef,
    DmsSlaClock,
)
from apps.dms.dms_enterprise_services import DmsEnterpriseOpsService


def seed_dms_enterprise():
    company = Company.objects.filter(dms_hubs__isnull=False).distinct().first() or Company.objects.first()
    if not company:
        print('No tenant company found; skipping DMS enterprise seed.')
        return

    hub = DmsHub.objects.filter(company=company).first()
    zone = DmsDeliveryZone.objects.filter(hub=hub).first() if hub else None
    today = timezone.now().date()

    if hub:
        DmsCapacityCalendar.objects.get_or_create(
            hub=hub,
            zone=zone,
            service_date=today,
            defaults={'company': company, 'max_jobs': 200, 'booked_jobs': 12},
        )
        DmsCapacityCalendar.objects.get_or_create(
            hub=hub,
            zone=zone,
            service_date=today + timedelta(days=7),
            defaults={
                'company': company,
                'max_jobs': 0,
                'booked_jobs': 0,
                'is_blackout': True,
                'blackout_reason': 'Scheduled Public Holiday Depot Freeze (Demo)',
            },
        )

    for drv in DmsDriver.objects.filter(hub__company=company):
        DmsRiderProfile.objects.get_or_create(
            driver=drv,
            defaults={'company': company, 'contractor_type': 'INDEPENDENT_RIDER', 'pay_model': 'HYBRID_BASE_KM'},
        )

    first_drv = DmsDriver.objects.filter(hub__company=company).first()
    if first_drv and not first_drv.payouts.exists():
        DmsEnterpriseOpsService.calculate_driver_payout(first_drv, period_date=today, waiting_minutes=15)

    for carrier in DmsCarrierPartner.objects.filter(company=company):
        DmsCarrierSettlement.objects.get_or_create(
            batch_number=f"CSET-{carrier.code}-DEMO",
            defaults={
                'company': company,
                'carrier': carrier,
                'period_start': today - timedelta(days=14),
                'period_end': today,
                'job_count': 42,
                'gross_amount': Decimal('840.00'),
                'claims_deduction': Decimal('25.00'),
                'net_payable': Decimal('815.00'),
                'status': 'OPEN',
            },
        )

    for wave in DmsRouteWave.objects.filter(hub__company=company):
        DmsRoutePlanRef.objects.get_or_create(
            wave=wave,
            defaults={
                'company': company,
                'eta_source_type': 'CALCULATED',
                'gps_freshness_status': 'SIMULATED',
                'last_gps_at_utc': timezone.now(),
                'is_simulated': True,
            },
        )

    for job in DmsDeliveryJob.objects.filter(company=company, is_deleted=False):
        DmsSlaClock.objects.get_or_create(
            job=job,
            defaults={'company': company, 'sla_due_utc': job.promised_window_end, 'status': 'ON_TRACK'},
        )

    DmsEnterpriseOpsService.emit_outbox_event(
        company,
        event_type='DeliveryReceived',
        target_system='GlobSuite OMS',
        payload={'source': 'demo_seed', 'note': 'Simulated outbox handshake'},
        idempotency_key=f"DMS-SEED-{company.id}-01",
        is_simulated=True,
    )
    print('Seeded GlobSuite DMS Phase 2 enterprise extensions (capacity, rider payouts, settlements, SLA clocks & outbox)!')


if __name__ == '__main__':
    seed_dms_enterprise()

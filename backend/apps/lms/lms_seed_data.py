import os
import sys
from pathlib import Path
from decimal import Decimal
from datetime import timedelta

BASE_DIR = Path(__file__).resolve().parent.parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.utils import timezone
from apps.companies.models import Company, CompanyType
from apps.roles.models import TenantRole
from apps.lms.lms_models import (
    LmsBranch, LmsLocation, LmsService, LmsLane, LmsFxRate,
    LmsCustomer, LmsPartner, LmsOrder, LmsOrderLine, LmsCargoItem,
    LmsCustomsReference, LmsMilestone, LmsTrackingEvent, LmsDocument,
    LmsException, LmsCostAccrual, LmsClaim, LmsIntegrationEvent,
)
from apps.lms.lms_services import LmsOrchestrationService
from apps.lms.lms_adapters import LmsSourceAdapterService


def seed_lms_roles():
    roles = [
        ('LMS_SUPER_ADMIN', 'Platform Super Admin'),
        ('LMS_COMPANY_ADMIN', 'Company Admin'),
        ('LMS_LOGISTICS_DIRECTOR', 'Global Logistics Director'),
        ('LMS_BRANCH_MANAGER', 'Branch Manager'),
        ('LMS_OPS_MANAGER', 'Logistics Operations Manager'),
        ('LMS_CONTROL_TOWER', 'Control Tower Operator'),
        ('LMS_PLANNER', 'Supply Chain Planner'),
        ('LMS_FREIGHT_MANAGER', 'Freight Manager'),
        ('LMS_TRANSPORT_MANAGER', 'Transport Manager'),
        ('LMS_WAREHOUSE_MANAGER', 'Warehouse Manager'),
        ('LMS_CUSTOMS_MANAGER', 'Customs & Compliance Manager'),
        ('LMS_SALES_MANAGER', 'Sales Manager'),
        ('LMS_SALES_EXEC', 'Sales Executive'),
        ('LMS_CS_EXEC', 'Customer Service Executive'),
        ('LMS_IE_COORDINATOR', 'Import/Export Coordinator'),
        ('LMS_DOC_EXEC', 'Documentation Executive'),
        ('LMS_PRICING_EXEC', 'Pricing & Procurement Executive'),
        ('LMS_FINANCE_MANAGER', 'Finance Manager'),
        ('LMS_BILLING_EXEC', 'Accountant/Billing Executive'),
        ('LMS_CUSTOMER', 'Customer/Shipper/Consignee'),
        ('LMS_SUPPLIER', 'Supplier/Vendor'),
        ('LMS_PARTNER', 'Carrier/Agent/Partner'),
        ('LMS_AUDITOR', 'Auditor/Compliance Officer'),
        ('LMS_INTEGRATION', 'Integration Service Account'),
    ]
    for code, name in roles:
        TenantRole.objects.get_or_create(
            code=code, company=None, defaults={'name': name, 'description': f'GlobSuite LMS Role: {name}', 'is_system': True}
        )
    print(f"✓ Seeded {len(roles)} GlobSuite LMS roles.")


def seed_lms_operational_data():
    company = Company.objects.first()
    if not company:
        ct, _ = CompanyType.objects.get_or_create(code='end_customer', defaults={'name': 'End Customer'})
        company = Company.objects.create(
            name='GlobSuite Prime Logistics Ltd', company_type=ct, registration_number='GS-LMS-001',
            business_email='ops@globsuite.example', phone_number='+4940123456', country='Germany', status='active'
        )

    br_ham, _ = LmsBranch.objects.get_or_create(
        company=company, code='BR-HAM',
        defaults={'name': 'Hamburg Maritime Command Branch', 'country_iso': 'DE', 'city': 'Hamburg', 'timezone_name': 'Europe/Berlin', 'default_currency': 'EUR'}
    )
    LmsBranch.objects.get_or_create(
        company=company, code='BR-SIN',
        defaults={'name': 'Singapore APAC Gateway Branch', 'country_iso': 'SG', 'city': 'Singapore', 'timezone_name': 'Asia/Singapore', 'default_currency': 'SGD'}
    )

    locs = {}
    for code, name, ltype, ciso, city, tz in [
        ('CNSHA', 'Port of Shanghai', 'PORT', 'CN', 'Shanghai', 'Asia/Shanghai'),
        ('DEHAM', 'Port of Hamburg', 'PORT', 'DE', 'Hamburg', 'Europe/Berlin'),
        ('NLRTM', 'Port of Rotterdam', 'PORT', 'NL', 'Rotterdam', 'Europe/Amsterdam'),
        ('USNYC', 'Newark Liberty International Hub', 'AIRPORT', 'US', 'Newark', 'America/New_York'),
        ('AEJEA', 'Jebel Ali Free Zone Terminal', 'PORT', 'AE', 'Dubai', 'Asia/Dubai'),
        ('SGSIN', 'Singapore Jurong Logistics Hub', 'WAREHOUSE', 'SG', 'Singapore', 'Asia/Singapore'),
    ]:
        loc, _ = LmsLocation.objects.get_or_create(
            company=company, unlocode=code,
            defaults={'name': name, 'location_type': ltype, 'country_iso': ciso, 'city': city, 'timezone_name': tz}
        )
        locs[code] = loc

    svc, _ = LmsService.objects.get_or_create(
        company=company, service_code='MM-D2D-FCL',
        defaults={'name': 'Multimodal Door-to-Door Priority FCL', 'primary_mode': 'MULTIMODAL', 'sla_transit_days': 24}
    )
    LmsLane.objects.get_or_create(
        company=company, lane_code='CNSHA-DEHAM',
        defaults={'origin_location': locs['CNSHA'], 'destination_location': locs['DEHAM'], 'standard_transit_hours': 520, 'distance_km': Decimal('19800.00')}
    )
    LmsFxRate.objects.get_or_create(
        company=company, from_currency='EUR', to_currency='USD',
        defaults={'rate': Decimal('1.085000'), 'fx_source': 'ECB_REFERENCE_SIMULATED'}
    )

    cust1, _ = LmsCustomer.objects.get_or_create(
        company=company, customer_code='CUST-BOSCH-EU',
        defaults={'branch': br_ham, 'name': 'Bosch Industrial Mobility GmbH', 'country_iso': 'DE', 'kyc_status': 'VERIFIED', 'credit_limit_usd': Decimal('500000.00'), 'account_manager_email': 'bosch-logistics@demo.example'}
    )
    cust2, _ = LmsCustomer.objects.get_or_create(
        company=company, customer_code='CUST-PHARMA-SG',
        defaults={'branch': br_ham, 'name': 'Novartis APAC ColdChain', 'country_iso': 'SG', 'kyc_status': 'VERIFIED', 'credit_limit_usd': Decimal('900000.00'), 'account_manager_email': 'coldchain@novartis-demo.example'}
    )

    car1, _ = LmsPartner.objects.get_or_create(
        company=company, partner_code='CAR-MAERSK',
        defaults={'name': 'Maersk Line Ocean Carriers', 'partner_role': 'CARRIER', 'country_iso': 'DK', 'on_time_score_pct': Decimal('94.80')}
    )
    LmsPartner.objects.get_or_create(
        company=company, partner_code='CAR-LH-CARGO',
        defaults={'name': 'Lufthansa Cargo Air Freight', 'partner_role': 'CARRIER', 'country_iso': 'DE', 'on_time_score_pct': Decimal('97.90')}
    )

    now = timezone.now()
    # Seed 2 richly populated Multimodal Orders
    ord1, created1 = LmsOrder.objects.get_or_create(
        company=company, order_number='LMS-2026-8801',
        defaults={
            'branch': br_ham, 'customer': cust1, 'service': svc,
            'origin_location': locs['CNSHA'], 'destination_location': locs['DEHAM'],
            'order_type': 'IMPORT', 'incoterm': 'CIF', 'mode_mix': 'ROAD+OCEAN+ROAD',
            'status': 'IN_TRANSIT', 'promised_delivery_utc': now + timedelta(days=9),
            'current_eta_utc': now + timedelta(days=10), 'eta_source': 'CALCULATED',
            'total_weight_kg': Decimal('14500.000'), 'total_volume_cbm': Decimal('54.0000'),
            'declared_value_usd': Decimal('145000.00'), 'credit_check_passed': True,
        }
    )
    if created1:
        LmsOrderLine.objects.create(order=ord1, line_number=1, sku_code='ECU-TRUCK-900', description='Automotive ECU Sensor Arrays', quantity=Decimal('240.000'), uom='CARTONS', weight_kg=Decimal('14500.00'))
        LmsCargoItem.objects.create(order=ord1, cargo_code='CNTR-MSKU-9041201', hs_code='85371098', packaging_type='40FT_HIGH_CUBE', gross_weight_kg=Decimal('14500.00'))
        LmsOrchestrationService.create_multimodal_plan(ord1, [
            {'mode': 'ROAD', 'origin_location_id': locs['CNSHA'].id, 'destination_location_id': locs['CNSHA'].id, 'carrier_id': car1.id, 'distance_km': Decimal('65.00')},
            {'mode': 'OCEAN', 'origin_location_id': locs['CNSHA'].id, 'destination_location_id': locs['NLRTM'].id, 'carrier_id': car1.id, 'distance_km': Decimal('19400.00')},
            {'mode': 'RAIL', 'origin_location_id': locs['NLRTM'].id, 'destination_location_id': locs['DEHAM'].id, 'carrier_id': car1.id, 'distance_km': Decimal('460.00')},
        ], actor=None)
        LmsSourceAdapterService.link_fms_freight(ord1)
        LmsSourceAdapterService.link_tms_transport(ord1)
        LmsSourceAdapterService.link_wms_warehouse(ord1)
        LmsCustomsReference.objects.create(company=company, order=ord1, declaration_number='CUS-DE-8801', jurisdiction_country_iso='DE', hs_codes_summary='8537.10', status='FILED', customs_value_usd=Decimal('145000.00'))
        LmsMilestone.objects.create(order=ord1, milestone_code='ORIGIN_PICKUP', title='Picked up Shanghai Plant', location_code='CNSHA', sequence_order=1, planned_utc=now - timedelta(days=12), actual_utc=now - timedelta(days=12), is_completed=True)
        LmsMilestone.objects.create(order=ord1, milestone_code='VESSEL_DEPARTED', title='Vessel Departed Yangshan Terminal', location_code='CNSHA', sequence_order=2, planned_utc=now - timedelta(days=10), actual_utc=now - timedelta(days=10), is_completed=True)
        LmsMilestone.objects.create(order=ord1, milestone_code='PORT_ARRIVAL', title='Arrival Hamburg Eurogate', location_code='DEHAM', sequence_order=3, planned_utc=now + timedelta(days=7), estimated_utc=now + timedelta(days=8), is_completed=False)
        LmsOrchestrationService.ingest_tracking_event(company, ord1, 'SEED-TRK-8801-1', 'VESSEL_AT_SEA', 1, 'South China Sea Waypoint', now - timedelta(days=8), 'UTC', 'AIS_SAT_SIMULATED', is_simulated=True)
        LmsDocument.objects.create(company=company, order=ord1, document_number='DOC-MBL-8801', document_type='BILL_OF_LADING', version=1, is_approved=True, shared_with_customer=True, shared_with_partner=True)
        LmsException.objects.create(company=company, order=ord1, exception_code='EXC-SUEZ-8801', category='DELAY', severity='HIGH', status='OPEN', description='Red Sea re-routing advisory (+24h vessel ETA adjustment).', due_at_utc=now + timedelta(days=2))
        LmsCostAccrual.objects.create(company=company, order=ord1, entry_type='ESTIMATED_COST', charge_code='OCEAN_FREIGHT', amount=Decimal('4200.00'), currency='EUR', fx_rate_snapshot=Decimal('1.085000'))
        LmsCostAccrual.objects.create(company=company, order=ord1, entry_type='REVENUE_ACCRUAL', charge_code='DOOR_TO_DOOR_TARIFF', amount=Decimal('5950.00'), currency='EUR', fx_rate_snapshot=Decimal('1.085000'))

    ord2, created2 = LmsOrder.objects.get_or_create(
        company=company, order_number='LMS-2026-8802',
        defaults={
            'branch': br_ham, 'customer': cust2, 'service': svc,
            'origin_location': locs['DEHAM'], 'destination_location': locs['SGSIN'],
            'order_type': 'EXPORT', 'incoterm': 'DAP', 'mode_mix': 'AIR+ROAD',
            'status': 'ARRIVED', 'promised_delivery_utc': now + timedelta(days=2),
            'current_eta_utc': now + timedelta(days=1), 'eta_source': 'LIVE_PROVIDER',
            'total_weight_kg': Decimal('1200.000'), 'total_volume_cbm': Decimal('6.4000'),
            'declared_value_usd': Decimal('280000.00'), 'is_high_value': True, 'high_value_approved': True,
            'credit_check_passed': True,
        }
    )
    if created2:
        LmsCustomsReference.objects.create(company=company, order=ord2, declaration_number='CUS-SG-8802', jurisdiction_country_iso='SG', hs_codes_summary='3004.90', status='HOLD', hold_reason='Cold-chain GDP import permit verification required')
        LmsClaim.objects.create(company=company, order=ord2, claim_number='CLM-2026-01', claim_type='TEMPERATURE_EXCURSION_REVIEW', claimed_amount_usd=Decimal('3200.00'), reserve_amount_usd=Decimal('1500.00'), status='OPEN', evidence_summary='Data logger calibration check underway')
        LmsCostAccrual.objects.create(company=company, order=ord2, entry_type='ACTUAL_COST', charge_code='AIR_CHARTER', amount=Decimal('6800.00'), currency='USD', fx_rate_snapshot=Decimal('1.000000'))
        LmsCostAccrual.objects.create(company=company, order=ord2, entry_type='REVENUE_ACCRUAL', charge_code='PHARMA_EXPRESS', amount=Decimal('9400.00'), currency='USD', fx_rate_snapshot=Decimal('1.000000'))

    LmsIntegrationEvent.objects.get_or_create(
        company=company, event_id='EVT-LMS-ERP-DLQ',
        defaults={
            'order': ord1, 'target_system': 'SAP_ERP_ACCOUNTING', 'event_type': 'ACCRUAL_SYNC',
            'correlation_id': 'CORR-LMS-SEED-01', 'idempotency_key': 'LMS-SEED-ERP-1',
            'payload': {'order': 'LMS-2026-8801', 'eur_amount': '5950.00'},
            'status': 'DEAD_LETTER', 'retry_count': 3, 'max_retries': 3,
            'last_error': 'Simulated ERP webhook timeout (safe local mode)', 'is_simulated': True,
        }
    )
    print("✓ Seeded GlobSuite LMS demo network, multimodal orders, adapters & outbox events.")


if __name__ == '__main__':
    seed_lms_roles()
    seed_lms_operational_data()

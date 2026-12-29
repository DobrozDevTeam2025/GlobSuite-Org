import os
import sys
from pathlib import Path
from decimal import Decimal

BASE_DIR = Path(__file__).resolve().parent.parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.utils import timezone
from apps.companies.models import Company
from apps.wms.wms_seed_data import seed_wms_roles, seed_wms_operational_data
from apps.wms.wms_models import (
    WmsWarehouse, WmsBin, WmsItem, WmsRma,
    WmsClientPartner, WmsEquipment, WmsLabourShift, WmsRateCard,
    WmsTransferOrder, WmsStockAdjustment, WmsQualityInspection,
    WmsDocumentRecord, WmsNotification, WmsIntegrationEvent, WmsAuditLog,
)


def seed_enterprise_extensions():
    seed_wms_roles()
    seed_wms_operational_data()

    company = Company.objects.first()
    wh1 = WmsWarehouse.objects.filter(company=company).first()
    if not (company and wh1):
        print("! No company or warehouse available to seed extensions.")
        return

    items = list(WmsItem.objects.filter(company=company)[:3])
    bins = list(WmsBin.objects.filter(warehouse=wh1)[:3])

    # 1. 3PL Clients, Suppliers & Carriers
    WmsClientPartner.objects.get_or_create(
        company=company, partner_code='3PL-SIEMENS',
        defaults={
            'name': 'Siemens Industrial Automation',
            'partner_type': '3PL_CLIENT',
            'country_iso': 'DE',
            'timezone_name': 'Europe/Berlin',
            'currency': 'EUR',
            'uom_system': 'METRIC',
            'sla_target_pct': Decimal('99.50'),
            'contact_email': 'wms-client@siemens-demo.example',
        }
    )
    WmsClientPartner.objects.get_or_create(
        company=company, partner_code='3PL-PFIZER-EU',
        defaults={
            'name': 'Pfizer ColdChain BioPharma',
            'partner_type': '3PL_CLIENT',
            'country_iso': 'NL',
            'timezone_name': 'Europe/Amsterdam',
            'currency': 'EUR',
            'uom_system': 'METRIC',
            'sla_target_pct': Decimal('99.90'),
            'contact_email': 'coldchain@pharma-demo.example',
        }
    )
    WmsClientPartner.objects.get_or_create(
        company=company, partner_code='CAR-DHL-EX',
        defaults={
            'name': 'DHL Global Forwarding Freight',
            'partner_type': 'CARRIER',
            'country_iso': 'DE',
            'timezone_name': 'Europe/Berlin',
            'currency': 'EUR',
        }
    )

    # 2. Equipment Master
    eq_specs = [
        ('FLT-FRA-01', 'Linde R16 Reach Truck #01', 'FORKLIFT', 'IN_USE', 88),
        ('AMR-FRA-04', 'Locus Autonomous Picking Bot #04', 'AGV_AMR', 'AVAILABLE', 94),
        ('SCN-FRA-12', 'Zebra MC9300 Cold-Chain RF Scanner', 'RF_SCANNER', 'IN_USE', 76),
        ('PRT-FRA-02', 'Zebra ZT411 SSCC Label Printer Dock 2', 'LABEL_PRINTER', 'AVAILABLE', 100),
    ]
    for code, name, eq_type, st, pct in eq_specs:
        WmsEquipment.objects.get_or_create(
            company=company, asset_code=code,
            defaults={
                'warehouse': wh1,
                'name': name,
                'equipment_type': eq_type,
                'status': st,
                'battery_or_health_pct': pct,
                'last_safety_check_at': timezone.now(),
            }
        )

    # 3. Labour Shifts
    shift_specs = [
        ('Markus Weber', 'Picker', 'SHIFT-A', 'RF_SCANNING,COLD_CHAIN', 42, Decimal('615.00'), Decimal('93.40')),
        ('Elena Ivanova', 'Forklift/Equipment Operator', 'SHIFT-A', 'REACH_FORKLIFT,HIGH_BAY', 28, Decimal('1420.00'), Decimal('89.20')),
        ('Lukas Becker', 'Quality Inspector', 'SHIFT-B', 'GDP_PHARMA,ISO_SAMPLING', 14, Decimal('185.00'), Decimal('91.00')),
    ]
    for w_name, role_title, scode, skills, tasks, units, util in shift_specs:
        WmsLabourShift.objects.get_or_create(
            company=company, warehouse=wh1, worker_name=w_name, shift_code=scode,
            defaults={
                'role_title': role_title,
                'skills': skills,
                'tasks_completed': tasks,
                'units_handled': units,
                'utilization_pct': util,
                'status': 'ON_SHIFT',
            }
        )

    # 4. 3PL Rate Cards
    rc_specs = [
        ('Siemens Industrial Automation', 'RC-SIEMENS-2026', 'PER_PALLET_DAY', Decimal('1.2000'), 'EUR'),
        ('Siemens Industrial Automation', 'RC-SIEMENS-2026', 'PER_PICK_UNIT', Decimal('1.4500'), 'EUR'),
        ('Pfizer ColdChain BioPharma', 'RC-PFIZER-GDP', 'PER_RECEIPT_LINE', Decimal('18.5000'), 'EUR'),
    ]
    for cname, code, basis, rate, curr in rc_specs:
        WmsRateCard.objects.get_or_create(
            company=company, contract_code=code, charge_basis=basis,
            defaults={'client_name': cname, 'unit_rate': rate, 'currency': curr}
        )

    # 5. Enrich RMAs with item & lot traceability if missing
    if items:
        WmsRma.objects.filter(company=company, item__isnull=True).update(
            item=items[0],
            quantity=Decimal('2.000'),
            lot_number='LOT-RMA-2026-01',
            serial_number='SN-RMA-9901',
        )

    # 6. Quality Inspections, Documents, Notifications, Simulated Integration Outbox & Audit
    if items:
        WmsQualityInspection.objects.get_or_create(
            company=company, inspection_number='QC-2026-001',
            defaults={
                'warehouse': wh1,
                'item': items[0],
                'lot_number': 'LOT-2026-IND-A',
                'sample_size': 10,
                'defect_count': 0,
                'temperature_c': Decimal('20.40'),
                'humidity_pct': Decimal('45.00'),
                'result': 'PASSED',
                'capa_notes': 'Sample passed dimensional and seal inspection.',
                'inspected_at': timezone.now(),
            }
        )
    WmsDocumentRecord.objects.get_or_create(
        company=company, document_number='DOC-SSCC-2026-01',
        defaults={
            'warehouse': wh1,
            'document_type': 'SSCC_LPN_LABEL',
            'reference_number': 'ASN-2026-8801',
            'client_owner_name': 'Siemens Industrial Automation',
            'version': 1,
            'reprint_count': 0,
            'payload_summary': {'sscc': 'SSCC-DEMO-0001', 'printer': 'PRT-FRA-02'},
        }
    )
    WmsNotification.objects.get_or_create(
        company=company, title='Cold Chain Zone +2C..+8C Stable',
        defaults={
            'message': 'All cold storage telemetry sensors inside Frankfurt WH-FRA-01 within calibrated thresholds (demo telemetry).',
            'channel': 'IN_APP',
            'severity': 'INFO',
            'correlation_id': 'TELEM-DEMO-01',
        }
    )
    WmsIntegrationEvent.objects.get_or_create(
        company=company, event_id='EVT-TMS-2026-001',
        defaults={
            'warehouse': wh1,
            'event_type': 'ORDER_DISPATCH_READY',
            'target_system': 'GLOBSUITE_TMS',
            'correlation_id': 'CORR-DEMO-TMS-01',
            'idempotency_key': 'SEED-TMS-001',
            'payload': {'order_ref': 'ORD-2026-101', 'carrier': 'DHL Freight'},
            'status': 'DELIVERED',
            'is_simulated': True,
            'dispatched_at': timezone.now(),
        }
    )
    WmsIntegrationEvent.objects.get_or_create(
        company=company, event_id='EVT-ERP-DLQ-002',
        defaults={
            'warehouse': wh1,
            'event_type': 'BILLING_ACCRUAL_SYNC',
            'target_system': 'ERP_FINANCE',
            'correlation_id': 'CORR-DEMO-ERP-02',
            'idempotency_key': 'SEED-ERP-002',
            'payload': {'invoice_batch': 'BATCH-2026-04', 'amount_eur': 231.60},
            'status': 'DEAD_LETTER',
            'retry_count': 3,
            'max_retries': 3,
            'last_error': 'Simulated ERP endpoint timeout (safe local simulation mode)',
            'is_simulated': True,
        }
    )
    WmsAuditLog.objects.get_or_create(
        company=company, action='SYSTEM_SEED', entity_type='WmsWarehouse', entity_id=wh1.code,
        defaults={
            'actor_role': 'Platform Super Admin',
            'previous_state': 'EMPTY',
            'new_state': 'SEEDED',
            'reason': 'Initialized GlobSuite WMS evaluation dataset',
        }
    )

    if items and len(bins) >= 2:
        WmsStockAdjustment.objects.get_or_create(
            company=company, adjustment_number='ADJ-2026-001',
            defaults={
                'warehouse': wh1,
                'item': items[0],
                'bin': bins[0],
                'lot_number': 'LOT-2026-IND-A',
                'quantity_delta': Decimal('2.000'),
                'reason_code': 'CYCLE_COUNT_SURPLUS',
                'evidence_ref': 'CNT-2026-01 Photo Verified',
                'status': 'PENDING_APPROVAL',
            }
        )
    print("✓ Enterprise WMS extensions (clients, equipment, shifts, rate cards, QC, docs, DLQ events) seeded!")


if __name__ == '__main__':
    seed_enterprise_extensions()

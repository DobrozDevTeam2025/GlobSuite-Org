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
from apps.wms.wms_models import WmsWarehouse
from apps.oms.oms_models import (
    OmsLegalEntity, OmsBranch, OmsCustomer, OmsAddress, OmsSupplier,
    OmsProduct, OmsFxRate, OmsSalesOrder, OmsTradeDocument,
    OmsReturnAuthorisation, OmsExceptionCase, OmsIntegrationMessage,
)
from apps.oms.oms_services import OmsOrchestrationService


def seed_oms_roles():
    roles = [
        ('OMS_SUPER_ADMIN', 'Platform Super Admin'),
        ('OMS_COMPANY_ADMIN', 'Company Admin'),
        ('OMS_ADMIN', 'Global OMS Administrator'),
        ('OMS_MANAGER', 'Order Management Manager'),
        ('OMS_ORDER_ENTRY', 'Order Entry Executive'),
        ('OMS_SALES_MANAGER', 'Sales / Account Manager'),
        ('OMS_CS_EXEC', 'Customer Service Executive'),
        ('OMS_CREDIT', 'Credit Controller'),
        ('OMS_PRICING', 'Pricing / Commercial Manager'),
        ('OMS_INV_PLANNER', 'Inventory Planner'),
        ('OMS_WH_MANAGER', 'Warehouse Manager'),
        ('OMS_WH_OPERATOR', 'Warehouse Operator'),
        ('OMS_BUYER', 'Procurement / Buyer'),
        ('OMS_LOGISTICS', 'Logistics Coordinator'),
        ('OMS_FREIGHT_AGENT', 'Freight Forwarder / Agent User'),
        ('OMS_COMPLIANCE', 'Trade Compliance Officer'),
        ('OMS_FINANCE', 'Finance / Billing User'),
        ('OMS_RETURNS_OFFICER', 'Returns / Claims Officer'),
        ('OMS_CUSTOMER', 'Customer Portal User'),
        ('OMS_SUPPLIER', 'Supplier Portal User'),
        ('OMS_AUDITOR', 'Auditor / Read-only User'),
        ('OMS_INTEGRATION', 'Integration Service Account'),
    ]
    for code, name in roles:
        TenantRole.objects.get_or_create(
            code=code, company=None, defaults={'name': name, 'description': f'GlobSuite OMS Role: {name}', 'is_system': True}
        )
    print(f"✓ Seeded {len(roles)} GlobSuite OMS roles.")


def seed_oms_operational_data():
    company = Company.objects.first()
    if not company:
        ct, _ = CompanyType.objects.get_or_create(code='end_customer', defaults={'name': 'End Customer'})
        company = Company.objects.create(
            name='GlobSuite Global Commerce Ltd', company_type=ct, registration_number='GS-OMS-001',
            business_email='oms@globsuite.example', phone_number='+4940123456', country='Germany', status='active'
        )

    le, _ = OmsLegalEntity.objects.get_or_create(
        company=company, code='LE-DE-GMBH',
        defaults={'name': 'GlobSuite Europe GmbH', 'country_iso': 'DE', 'default_currency': 'EUR'}
    )
    wh = WmsWarehouse.objects.filter(company=company).first()
    branch, _ = OmsBranch.objects.get_or_create(
        company=company, code='BR-OMS-FRA',
        defaults={'legal_entity': le, 'default_warehouse': wh, 'name': 'Frankfurt Order Desk', 'country_iso': 'DE'}
    )

    cust1, _ = OmsCustomer.objects.get_or_create(
        company=company, customer_code='CUST-BOSCH-OMS',
        defaults={'legal_entity': le, 'name': 'Bosch Aftermarket Europe', 'segment': 'B2B_WHOLESALE', 'credit_limit_usd': Decimal('500000.00'), 'portal_email': 'orders@bosch-demo.example'}
    )
    addr1, _ = OmsAddress.objects.get_or_create(
        customer=cust1, label='Stuttgart Distribution Center',
        defaults={'address_type': 'SHIP_TO', 'street': 'Robert-Bosch-Platz 1', 'city': 'Stuttgart', 'postal_code': '70839', 'country_iso': 'DE'}
    )
    cust2, _ = OmsCustomer.objects.get_or_create(
        company=company, customer_code='CUST-AERO-EXP',
        defaults={'legal_entity': le, 'name': 'Airbus Defense Spares', 'segment': 'PROJECT', 'credit_limit_usd': Decimal('50000.00'), 'portal_email': 'spares@aero-demo.example'}
    )

    sup, _ = OmsSupplier.objects.get_or_create(
        company=company, supplier_code='SUP-OMS-DROP',
        defaults={'name': 'Infineon Drop-Ship Hub', 'country_iso': 'SG', 'portal_email': 'dropship@vendor-demo.example'}
    )

    p1, _ = OmsProduct.objects.get_or_create(
        company=company, sku_code='IND-MTR-2026',
        defaults={'preferred_supplier': sup, 'name': 'Industrial Servo Motor 2kW', 'hs_code': '85015100', 'list_price': Decimal('420.00'), 'cost_floor': Decimal('300.00')}
    )
    p2, _ = OmsProduct.objects.get_or_create(
        company=company, sku_code='AVIONICS-SENS-9',
        defaults={'preferred_supplier': sup, 'name': 'Avionics Telemetry Unit', 'hs_code': '90142080', 'list_price': Decimal('1850.00'), 'cost_floor': Decimal('1400.00'), 'is_export_controlled': True}
    )

    OmsFxRate.objects.get_or_create(company=company, from_currency='EUR', to_currency='USD', defaults={'rate': Decimal('1.085000')})

    # Seed Accepted + Allocated Order
    if not OmsSalesOrder.objects.filter(company=company, order_number='OMS-2027-9001').exists():
        ord1, _ = OmsOrchestrationService.ingest_order_idempotent(company, le, cust1, None, {
            'order_number': 'OMS-2027-9001',
            'branch': branch,
            'ship_to_address': addr1,
            'idempotency_key': 'SEED-OMS-9001',
            'channel': 'EDI',
            'order_type': 'SALES',
            'customer_po_number': 'PO-BOSCH-7712',
            'lines': [{'product': p1, 'ordered_qty': 10, 'unit_price': Decimal('420.00')}],
        })
        OmsOrchestrationService.validate_and_submit_order(ord1, None)
        OmsTradeDocument.objects.create(company=company, order=ord1, document_number='DOC-OC-9001', document_type='ORDER_CONFIRMATION', shared_with_customer=True)
        OmsOrchestrationService.create_invoice_request_idempotent(ord1, 'SEED-INV-9001', None)

    # Seed Held Order (Export Control + Credit Exceeded)
    if not OmsSalesOrder.objects.filter(company=company, order_number='OMS-2027-9002').exists():
        ord2, _ = OmsOrchestrationService.ingest_order_idempotent(company, le, cust2, None, {
            'order_number': 'OMS-2027-9002',
            'branch': branch,
            'idempotency_key': 'SEED-OMS-9002',
            'channel': 'CUSTOMER_PORTAL',
            'order_type': 'DROP_SHIP',
            'customer_po_number': 'PO-AERO-991',
            'lines': [{'product': p2, 'ordered_qty': 40, 'unit_price': Decimal('1850.00')}],
        })
        OmsOrchestrationService.validate_and_submit_order(ord2, None)
        OmsReturnAuthorisation.objects.create(company=company, order=ord2, rma_number='RMA-OMS-101', returned_qty=2, reason_code='SPEC_MISMATCH', status='REQUESTED')
        OmsExceptionCase.objects.create(company=company, order=ord2, case_number='EXC-OMS-201', category='CUSTOMS_HOLD', severity='HIGH', description='Export control clearance pending trade compliance sign-off.')

    OmsIntegrationMessage.objects.get_or_create(
        company=company, message_id='MSG-OMS-DLQ-1',
        defaults={'target_system': 'ERP_FINANCE', 'event_type': 'AR_INVOICE_SYNC', 'correlation_id': 'CORR-OMS-SEED', 'idempotency_key': 'SEED-OMS-DLQ-1', 'payload': {'order': 'OMS-2027-9001'}, 'status': 'DEAD_LETTER', 'retry_count': 3, 'max_retries': 3, 'last_error': 'Simulated ERP webhook timeout', 'is_simulated': True}
    )
    print("✓ Seeded GlobSuite OMS demo legal entities, channels, orders, holds, RMAs & DLQ messages!")


if __name__ == '__main__':
    seed_oms_roles()
    seed_oms_operational_data()

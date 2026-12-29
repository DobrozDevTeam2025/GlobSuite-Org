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
from apps.scm.scm_models import (
    ScmBusinessUnit, ScmPlant, ScmSupplier, ScmSupplierSite, ScmCustomer,
    ScmProductSku, ScmSopCycle, ScmForecast, ScmScenario, ScmSupplyPlan, ScmRequisition,
    ScmRfq, ScmBid, ScmContract, ScmPurchaseOrder, ScmPoLine,
    ScmSupplierScorecard, ScmRiskAssessment, ScmInventoryPolicy,
    ScmProductionRef, ScmCustomerOrder, ScmQualityResult,
    ScmTradeComplianceRef, ScmEmissionsRecord, ScmIntegrationEvent,
)
from apps.scm.scm_services import ScmPlanningProcurementService


def seed_scm_roles():
    roles = [
        ('SCM_SUPER_ADMIN', 'Platform Super Admin'),
        ('SCM_COMPANY_ADMIN', 'Company Admin'),
        ('SCM_DIRECTOR', 'Global Supply Chain Director'),
        ('SCM_MANAGER', 'SCM Manager'),
        ('SCM_DEMAND_PLANNER', 'Demand Planner'),
        ('SCM_SUPPLY_PLANNER', 'Supply Planner'),
        ('SCM_SOP_MANAGER', 'S&OP/IBP Manager'),
        ('SCM_PROCUREMENT_DIRECTOR', 'Procurement Director'),
        ('SCM_BUYER', 'Buyer/Purchasing Officer'),
        ('SCM_SOURCING_MANAGER', 'Strategic Sourcing Manager'),
        ('SCM_SRM_MANAGER', 'Supplier Relationship Manager'),
        ('SCM_SUPPLIER', 'Supplier/Vendor User'),
        ('SCM_INVENTORY_MANAGER', 'Inventory Manager'),
        ('SCM_WAREHOUSE_MANAGER', 'Warehouse Manager'),
        ('SCM_LOGISTICS_MANAGER', 'Logistics/Transport Manager'),
        ('SCM_PRODUCTION_PLANNER', 'Production Planner'),
        ('SCM_QUALITY_MANAGER', 'Quality Manager'),
        ('SCM_ORDER_MANAGER', 'Order Management Manager'),
        ('SCM_CS_EXEC', 'Customer Service Executive'),
        ('SCM_TRADE_COMPLIANCE', 'Trade Compliance Officer'),
        ('SCM_FINANCE_MANAGER', 'Finance Manager'),
        ('SCM_COST_ACCOUNTANT', 'Cost Accountant/Analyst'),
        ('SCM_SUSTAINABILITY_MANAGER', 'Sustainability Manager'),
        ('SCM_AUDITOR', 'Auditor/Risk Officer'),
        ('SCM_CUSTOMER', 'Customer/Distributor'),
        ('SCM_INTEGRATION', 'Integration Service Account'),
    ]
    for code, name in roles:
        TenantRole.objects.get_or_create(
            code=code, company=None, defaults={'name': name, 'description': f'GlobSuite SCM Role: {name}', 'is_system': True}
        )
    print(f"✓ Seeded {len(roles)} GlobSuite SCM roles.")


def seed_scm_operational_data():
    company = Company.objects.first()
    if not company:
        ct, _ = CompanyType.objects.get_or_create(code='end_customer', defaults={'name': 'End Customer'})
        company = Company.objects.create(
            name='GlobSuite Prime Supply Ltd', company_type=ct, registration_number='GS-SCM-001',
            business_email='scm@globsuite.example', phone_number='+4940123456', country='Germany', status='active'
        )

    bu, _ = ScmBusinessUnit.objects.get_or_create(
        company=company, code='BU-EMEA-IND',
        defaults={'name': 'EMEA Industrial & Automation BU', 'country_iso': 'DE', 'default_currency': 'EUR'}
    )
    wms_wh = WmsWarehouse.objects.filter(company=company).first()
    plant_muc, _ = ScmPlant.objects.get_or_create(
        company=company, code='PLT-MUC-01',
        defaults={'business_unit': bu, 'linked_wms_warehouse': wms_wh, 'name': 'Munich Assembly & Fulfillment Plant', 'country_iso': 'DE', 'city': 'Munich'}
    )

    sup1, _ = ScmSupplier.objects.get_or_create(
        company=company, supplier_code='SUP-TSMC-TW',
        defaults={'name': 'Taiwan Precision Semiconductor Corp', 'category': 'Microcontrollers', 'country_iso': 'TW', 'status': 'APPROVED', 'portal_email': 'vendor@tsmc-demo.example', 'esg_score': Decimal('89.50'), 'risk_score': Decimal('28.00')}
    )
    ScmSupplierSite.objects.get_or_create(supplier=sup1, site_code='SITE-HSH-1', defaults={'city': 'Hsinchu', 'country_iso': 'TW', 'lead_time_days': 21, 'daily_capacity_units': 12000})
    sup2, _ = ScmSupplier.objects.get_or_create(
        company=company, supplier_code='SUP-SIEMENS-DE',
        defaults={'name': 'Siemens Drive Systems GmbH', 'category': 'Servos & Actuators', 'country_iso': 'DE', 'status': 'APPROVED', 'portal_email': 'supply@siemens-demo.example', 'esg_score': Decimal('92.00'), 'risk_score': Decimal('14.00')}
    )

    cust1, _ = ScmCustomer.objects.get_or_create(
        company=company, customer_code='CUST-BMW-DE',
        defaults={'name': 'BMW Dingolfing Tier-1 Assembly', 'country_iso': 'DE', 'portal_email': 'orders@bmw-demo.example'}
    )

    sku1, _ = ScmProductSku.objects.get_or_create(
        company=company, sku_code='IND-SERVO-500W',
        defaults={'preferred_supplier': sup2, 'name': '500W High-Torque Servo Actuator', 'category': 'Drives', 'bom_reference': 'BOM-MUC-V2', 'hs_code': '85015100', 'standard_cost_usd': Decimal('210.00'), 'moq': 100, 'pack_multiple': 20, 'lead_time_days': 14, 'safety_stock_qty': 120}
    )
    sku2, _ = ScmProductSku.objects.get_or_create(
        company=company, sku_code='CHIP-ARM-G4',
        defaults={'preferred_supplier': sup1, 'name': 'Automotive MCU ARM Cortex G4', 'category': 'Semiconductors', 'bom_reference': 'BOM-ECU-V4', 'hs_code': '85423190', 'standard_cost_usd': Decimal('34.00'), 'moq': 500, 'pack_multiple': 100, 'lead_time_days': 28, 'safety_stock_qty': 400}
    )

    sop, _ = ScmSopCycle.objects.get_or_create(
        company=company, cycle_code='SOP-2027-Q1',
        defaults={'planning_period': '2027-Q1', 'status': 'EXECUTIVE_CONSENSUS', 'consensus_revenue_usd': Decimal('1480000.00'), 'consensus_gap_pct': Decimal('-3.20'), 'notes': 'Semiconductor buffer increase evaluated for Q1'}
    )
    fc1, _ = ScmForecast.objects.get_or_create(
        company=company, forecast_code='FC-SERVO-2027-01',
        defaults={'business_unit': bu, 'plant': plant_muc, 'sku': sku1, 'sop_cycle': sop, 'historical_actual_qty': Decimal('600.00'), 'statistical_baseline_qty': Decimal('640.00'), 'promotion_uplift_qty': Decimal('60.00'), 'consensus_qty': Decimal('700.00'), 'mape_pct': Decimal('5.80'), 'bias_pct': Decimal('2.10')}
    )
    ScmScenario.objects.get_or_create(
        company=company, scenario_code='SCN-TYPHOON-TW',
        defaults={'sop_cycle': sop, 'name': 'Taiwan Strait Port Disruption +20% Safety Stock', 'demand_shock_pct': Decimal('10.00'), 'supplier_capacity_pct': Decimal('75.00'), 'projected_service_level_pct': Decimal('96.80'), 'projected_working_capital_usd': Decimal('420000.00'), 'is_selected': True}
    )
    ScmSupplyPlan.objects.filter(company=company).first() or ScmPlanningProcurementService.run_supply_netting(company, plant_muc, sku1, 700, forecast=fc1)

    req, _ = ScmRequisition.objects.get_or_create(
        company=company, req_number='REQ-2027-101',
        defaults={'plant': plant_muc, 'sku': sku1, 'cost_center': 'CC-MUC-ASSEMBLY', 'quantity': 500, 'estimated_total_usd': Decimal('105000.00'), 'status': 'APPROVED'}
    )
    rfq, _ = ScmRfq.objects.get_or_create(
        company=company, rfq_number='RFQ-2027-101',
        defaults={'requisition': req, 'sku': sku1, 'quantity': 500, 'target_price_usd': Decimal('205.00'), 'status': 'AWARDED'}
    )
    bid, _ = ScmBid.objects.get_or_create(rfq=rfq, supplier=sup2, defaults={'unit_price': Decimal('198.00'), 'currency': 'EUR', 'lead_time_days': 12, 'is_awarded': True})
    ScmContract.objects.get_or_create(
        company=company, contract_number='CTR-SIEMENS-2027',
        defaults={'supplier': sup2, 'category': 'Drives', 'annual_commitment_usd': Decimal('850000.00'), 'expires_on': timezone.now().date() + timedelta(days=300)}
    )

    po, created_po = ScmPurchaseOrder.objects.get_or_create(
        company=company, po_number='PO-2027-5001',
        defaults={'plant': plant_muc, 'supplier': sup2, 'requisition': req, 'currency': 'EUR', 'total_amount': Decimal('99000.00'), 'status': 'RELEASED'}
    )
    if created_po:
        ScmPoLine.objects.create(purchase_order=po, line_number=1, sku=sku1, quantity=500, unit_price=Decimal('198.00'))
        ScmPlanningProcurementService.post_landed_cost_and_erp_invoice(po, Decimal('99000.00'), Decimal('2400.00'), Decimal('1100.00'), Decimal('280.00'), 'EUR', Decimal('1.085000'))

    ScmSupplierScorecard.objects.get_or_create(company=company, supplier=sup2, period_label='2026-Q4', defaults={'otd_pct': Decimal('97.80'), 'quality_ppm': 120, 'overall_rating': Decimal('95.40')})
    ScmRiskAssessment.objects.get_or_create(
        company=company, risk_code='RSK-MCU-CONC',
        defaults={'supplier': sup1, 'risk_domain': 'SINGLE_SOURCE_CONCENTRATION', 'severity': 'HIGH', 'impact_summary': '72% MCU spend concentrated in Hsinchu fab corridor', 'mitigation_plan': 'Qualify alternate ASEAN packaging supplier & buffer 400 safety units'}
    )
    ScmInventoryPolicy.objects.get_or_create(company=company, plant=plant_muc, sku=sku1, defaults={'safety_stock_qty': 120, 'reorder_point_qty': 240, 'max_stock_qty': 1500})
    ScmProductionRef.objects.get_or_create(company=company, production_order_no='MES-MUC-9001', defaults={'plant': plant_muc, 'sku': sku1, 'planned_qty': 300, 'component_shortage': False, 'yield_pct': Decimal('99.10'), 'is_simulated_mes': True})
    co, _ = ScmCustomerOrder.objects.get_or_create(company=company, order_number='SO-BMW-7701', defaults={'customer': cust1, 'plant': plant_muc, 'sku': sku1, 'ordered_qty': 120, 'status': 'OPEN'})
    ScmQualityResult.objects.get_or_create(company=company, inspection_code='SQM-2027-01', defaults={'supplier': sup2, 'sku': sku1, 'lot_number': 'LOT-2027-S1', 'result': 'PASSED'})
    ScmTradeComplianceRef.objects.get_or_create(company=company, hs_code='85015100', purchase_order=po, defaults={'origin_country_iso': 'DE', 'destination_country_iso': 'DE', 'sanctions_screening': 'CLEARED', 'hold_active': False})
    ScmEmissionsRecord.objects.get_or_create(company=company, supplier=sup2, scope_category='SCOPE_3_UPSTREAM', defaults={'estimated_co2e_kg': Decimal('1420.500'), 'is_estimate': True})
    ScmIntegrationEvent.objects.get_or_create(
        company=company, idempotency_key='SCM-SEED-DLQ-1',
        defaults={'event_id': 'EVT-SCM-ERP-01', 'source_system': 'ERP_FINANCE', 'event_type': 'AP_THREE_WAY_MATCH', 'correlation_id': 'CORR-SCM-1', 'payload': {'po': 'PO-2027-5001'}, 'status': 'DEAD_LETTER', 'retry_count': 3, 'max_retries': 3, 'last_error': 'Simulated ERP timeout', 'is_simulated': True}
    )
    print("✓ Seeded GlobSuite SCM master, planning, procurement, inventory, risk & outbox dataset!")


if __name__ == '__main__':
    seed_scm_roles()
    seed_scm_operational_data()

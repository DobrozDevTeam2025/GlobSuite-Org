import os
import sys
from pathlib import Path

# Add backend directory to sys.path
BASE_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(BASE_DIR))

import django
from decimal import Decimal
from django.utils import timezone

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.companies.models import Company
from apps.roles.models import TenantRole
from apps.wms.wms_models import (
    WmsWarehouse, WmsZone, WmsBin, WmsItem, WmsLpn,
    WmsInventoryBalance, WmsInventoryLedger, WmsDock,
    WmsAsn, WmsAsnLine, WmsReceipt, WmsReceiptLine,
    WmsOrder, WmsOrderLine, WmsWave, WmsTask,
    WmsCountPlan, WmsCountLine, WmsInventoryHold,
    WmsRma, WmsGateVisit, WmsBillingActivity
)


def seed_wms_roles():
    print("--- Seeding 19 Enterprise WMS Personas & Roles ---")
    roles_spec = [
        ('SUPER_ADMIN', 'Platform Super Admin', 'Platform tenant administration and support.'),
        ('COMPANY_ADMIN', 'Company Admin', 'Company-wide operations, warehouses and config.'),
        ('WAREHOUSE_MANAGER', 'Warehouse Manager', 'Warehouse operations, capacity, approvals and KPIs.'),
        ('WAREHOUSE_SUPERVISOR', 'Warehouse Supervisor', 'Shifts, task queues, cycle counts and performance.'),
        ('INBOUND_MANAGER', 'Inbound Manager', 'Docks, ASNs, receiving and put-away planning.'),
        ('RECEIVING_CLERK', 'Receiving Clerk', 'Dock receipts, barcode scanning, damage and lot capture.'),
        ('INVENTORY_CONTROLLER', 'Inventory Controller', 'Stock adjustments, holds, transfers and reconciliation.'),
        ('PICKER', 'Picker', 'Wave, batch, zone and discrete picking tasks.'),
        ('PACKER', 'Packer', 'Packing verification, cartonisation, weighing and labelling.'),
        ('DISPATCH_COORDINATOR', 'Dispatch Coordinator', 'Staging, vehicle loading and dispatch confirmation.'),
        ('EQUIPMENT_OPERATOR', 'Forklift / Equipment Operator', 'Put-away, replenishment and heavy movements.'),
        ('QUALITY_INSPECTOR', 'Quality Inspector', 'Inspection plans, sampling, holds and disposition.'),
        ('RETURNS_OPERATOR', 'Returns Operator', 'RMA receipts, condition assessment and restock.'),
        ('CUSTOMER_USER', 'Customer / Client User', 'View own inventory, orders and receipts.'),
        ('SUPPLIER_VENDOR', 'Supplier / Vendor', 'Submit ASNs, packing lists and appointment slots.'),
        ('CARRIER_PARTNER', 'Carrier / Transport Partner', 'Assigned collections, dock appointments and proof of collection.'),
        ('FINANCE_BILLING', 'Finance / Billing User', 'Storage, handling, VAS and 3PL warehouse billing.'),
        ('AUDITOR_COMPLIANCE', 'Auditor / Compliance Officer', 'Read-only stock history, audit and compliance logs.'),
        ('INTEGRATION_SERVICE', 'Integration Service Account', 'Scoped API access for ERP, TMS and WMS scanners.')
    ]

    for code, name, desc in roles_spec:
        role, created = TenantRole.objects.get_or_create(
            code=code,
            company=None,
            defaults={'name': name, 'description': desc, 'is_system': True}
        )
        if not created and role.name != name:
            role.name = name
            role.description = desc
            role.save()
    print("✓ All 19 WMS roles registered in tenant_roles.")


def seed_wms_operational_data():
    print("--- Seeding Complete WMS Operational & Master Data ---")
    company = Company.objects.first()
    if not company:
        company = Company.objects.create(
            name="GlobSuite Prime Logistics Global Ltd",
            code="GS-GLOBAL-01",
            company_type="ENTERPRISE",
            is_active=True
        )

    # 1. Warehouses
    wh1, _ = WmsWarehouse.objects.get_or_create(
        company=company, code="WH-FRA-01",
        defaults={
            'name': 'Frankfurt Global Cargo Hub',
            'warehouse_type': '3PL_MULTI_TENANT',
            'address': 'Cargo City South, Gebaeude 550',
            'city': 'Frankfurt am Main',
            'country': 'Germany',
            'postal_code': '60549',
            'total_area_sqm': Decimal('28000.00'),
            'capacity_pallet_positions': 22000,
            'is_bonded': True,
            'is_temperature_controlled': True
        }
    )

    wh2, _ = WmsWarehouse.objects.get_or_create(
        company=company, code="WH-RTM-02",
        defaults={
            'name': 'Rotterdam Maasvlakte Gateway DC',
            'warehouse_type': 'DISTRIBUTION_CENTER',
            'address': 'Coloradoweg 12, Havennummer 9800',
            'city': 'Rotterdam',
            'country': 'Netherlands',
            'postal_code': '3199 LA',
            'total_area_sqm': Decimal('45000.00'),
            'capacity_pallet_positions': 38000,
            'is_bonded': True,
            'is_temperature_controlled': False
        }
    )

    # 2. Zones for WH-FRA-01
    z_rcv, _ = WmsZone.objects.get_or_create(
        warehouse=wh1, code="Z-RCV",
        defaults={'name': 'Inbound Receiving & Staging', 'zone_type': 'RECEIVING_STAGING', 'temperature_class': 'AMBIENT'}
    )
    z_rack, _ = WmsZone.objects.get_or_create(
        warehouse=wh1, code="Z-RACK-A",
        defaults={'name': 'High-Bay Pallet Rack Aisle A01-A08', 'zone_type': 'STORAGE_RACK', 'temperature_class': 'AMBIENT'}
    )
    z_cold, _ = WmsZone.objects.get_or_create(
        warehouse=wh1, code="Z-COLD-01",
        defaults={'name': 'Pharma Cold Room (+4°C)', 'zone_type': 'COLD_CHAIN', 'temperature_class': 'CHILLED'}
    )
    z_pck, _ = WmsZone.objects.get_or_create(
        warehouse=wh1, code="Z-PCK-FWD",
        defaults={'name': 'Forward Fast-Pick Gravity Flow', 'zone_type': 'PICKING_FORWARD', 'temperature_class': 'AMBIENT'}
    )
    z_dsp, _ = WmsZone.objects.get_or_create(
        warehouse=wh1, code="Z-DSP",
        defaults={'name': 'Outbound Staging & Dispatch', 'zone_type': 'DISPATCH_DOCK', 'temperature_class': 'AMBIENT'}
    )

    # 3. Docks
    dock1, _ = WmsDock.objects.get_or_create(
        warehouse=wh1, dock_number="DOCK-01",
        defaults={'dock_type': 'INBOUND_RECEIVING', 'status': 'OCCUPIED'}
    )
    dock2, _ = WmsDock.objects.get_or_create(
        warehouse=wh1, dock_number="DOCK-02",
        defaults={'dock_type': 'INBOUND_RECEIVING', 'status': 'AVAILABLE'}
    )
    dock3, _ = WmsDock.objects.get_or_create(
        warehouse=wh1, dock_number="DOCK-03",
        defaults={'dock_type': 'CROSS_DOCK_DUAL', 'status': 'AVAILABLE'}
    )
    dock4, _ = WmsDock.objects.get_or_create(
        warehouse=wh1, dock_number="DOCK-04",
        defaults={'dock_type': 'OUTBOUND_DISPATCH', 'status': 'OCCUPIED'}
    )

    # 4. Storage Bins
    bin_rcv, _ = WmsBin.objects.get_or_create(
        warehouse=wh1, bin_code="RCV-STAGE-01",
        defaults={'zone': z_rcv, 'aisle': 'RCV', 'rack': 'STG', 'shelf': '01', 'bin_tier': '01', 'is_occupied': True}
    )
    bin_rack1, _ = WmsBin.objects.get_or_create(
        warehouse=wh1, bin_code="A01-R02-S03-B01",
        defaults={'zone': z_rack, 'aisle': 'A01', 'rack': 'R02', 'shelf': 'S03', 'bin_tier': 'B01', 'is_occupied': True}
    )
    bin_rack2, _ = WmsBin.objects.get_or_create(
        warehouse=wh1, bin_code="A01-R02-S03-B02",
        defaults={'zone': z_rack, 'aisle': 'A01', 'rack': 'R02', 'shelf': 'S03', 'bin_tier': 'B02', 'is_occupied': False}
    )
    bin_cold, _ = WmsBin.objects.get_or_create(
        warehouse=wh1, bin_code="COLD-Z01-R01-B01",
        defaults={'zone': z_cold, 'aisle': 'C01', 'rack': 'R01', 'shelf': 'S01', 'bin_tier': 'B01', 'is_occupied': True}
    )
    bin_pck, _ = WmsBin.objects.get_or_create(
        warehouse=wh1, bin_code="PCK-A01-FLOW-01",
        defaults={'zone': z_pck, 'aisle': 'P01', 'rack': 'F01', 'shelf': 'S01', 'bin_tier': 'B01', 'is_occupied': True}
    )
    bin_dsp, _ = WmsBin.objects.get_or_create(
        warehouse=wh1, bin_code="DSP-STAGE-BAY-01",
        defaults={'zone': z_dsp, 'aisle': 'DSP', 'rack': 'STG', 'shelf': '01', 'bin_tier': '01', 'is_occupied': True}
    )

    # 5. Items (SKUs)
    item1, _ = WmsItem.objects.get_or_create(
        company=company, sku_code="SKU-ELEC-4401",
        defaults={
            'name': 'Industrial Servo Inverter Controller',
            'client_owner_name': 'Siemens Industrial Automation',
            'barcode_gtin': '4011200440182',
            'category': 'Electronics & Automation',
            'uom': 'EACH',
            'weight_kg': Decimal('4.80'),
            'volume_cbm': Decimal('0.0180'),
            'storage_class': 'STANDARD'
        }
    )

    item2, _ = WmsItem.objects.get_or_create(
        company=company, sku_code="SKU-MED-8812",
        defaults={
            'name': 'Sterile Bio-Pharma Vaccine Vials (100-pack)',
            'client_owner_name': 'Novartis Pharma AG',
            'barcode_gtin': '7611300881299',
            'category': 'Pharmaceuticals',
            'uom': 'CASE',
            'weight_kg': Decimal('2.20'),
            'volume_cbm': Decimal('0.0085'),
            'is_perishable': True,
            'shelf_life_days': 180,
            'storage_class': 'COLD_CHAIN'
        }
    )

    item3, _ = WmsItem.objects.get_or_create(
        company=company, sku_code="SKU-AUTO-1099",
        defaults={
            'name': 'Carbon-Ceramic Automotive Brake Disc Set',
            'client_owner_name': 'Porsche Motorsport Parts',
            'barcode_gtin': '4044100109920',
            'category': 'Automotive Heavy',
            'uom': 'CASE',
            'weight_kg': Decimal('16.50'),
            'volume_cbm': Decimal('0.0350'),
            'storage_class': 'STANDARD'
        }
    )

    # 6. LPN Handling Units
    lpn1, _ = WmsLpn.objects.get_or_create(
        warehouse=wh1, lpn_code="LPN-FRA-2026-9001",
        defaults={
            'lpn_type': 'EURO_PALLET',
            'current_bin': bin_rack1,
            'status': 'PUTAWAY',
            'total_weight_kg': Decimal('480.00')
        }
    )

    lpn2, _ = WmsLpn.objects.get_or_create(
        warehouse=wh1, lpn_code="LPN-FRA-2026-9002",
        defaults={
            'lpn_type': 'PLASTIC_TOTE',
            'current_bin': bin_cold,
            'status': 'PUTAWAY',
            'total_weight_kg': Decimal('110.00')
        }
    )

    # 7. Inventory Balances
    bal1, _ = WmsInventoryBalance.objects.get_or_create(
        warehouse=wh1, bin=bin_rack1, item=item1, lot_number="LOT-2026-Q1-A",
        defaults={
            'zone': z_rack,
            'lpn': lpn1,
            'client_owner_name': 'Siemens Industrial Automation',
            'quantity_on_hand': 100,
            'quantity_allocated': 20,
            'quantity_available': 80,
            'stock_status': 'AVAILABLE',
            'expiry_date': timezone.now().date() + timezone.timedelta(days=720)
        }
    )

    bal2, _ = WmsInventoryBalance.objects.get_or_create(
        warehouse=wh1, bin=bin_cold, item=item2, lot_number="LOT-BIO-4412",
        defaults={
            'zone': z_cold,
            'lpn': lpn2,
            'client_owner_name': 'Novartis Pharma AG',
            'quantity_on_hand': 50,
            'quantity_allocated': 0,
            'quantity_available': 50,
            'stock_status': 'AVAILABLE',
            'expiry_date': timezone.now().date() + timezone.timedelta(days=120)
        }
    )

    bal3, _ = WmsInventoryBalance.objects.get_or_create(
        warehouse=wh1, bin=bin_pck, item=item3, lot_number="LOT-BRK-990",
        defaults={
            'zone': z_pck,
            'client_owner_name': 'Porsche Motorsport Parts',
            'quantity_on_hand': 24,
            'quantity_allocated': 4,
            'quantity_available': 20,
            'stock_status': 'AVAILABLE'
        }
    )

    # 8. Immutable Inventory Ledger Initial Entries
    WmsInventoryLedger.objects.get_or_create(
        warehouse=wh1, item=item1, transaction_type='RECEIPT', quantity=100,
        defaults={
            'bin_destination': bin_rcv,
            'lpn': lpn1.lpn_code,
            'lot_number': 'LOT-2026-Q1-A',
            'reference_doc_type': 'ASN',
            'reference_doc_number': 'ASN-2026-001'
        }
    )
    WmsInventoryLedger.objects.get_or_create(
        warehouse=wh1, item=item1, transaction_type='PUTAWAY', quantity=100,
        defaults={
            'bin_source': bin_rcv,
            'bin_destination': bin_rack1,
            'lpn': lpn1.lpn_code,
            'lot_number': 'LOT-2026-Q1-A',
            'reference_doc_type': 'TASK',
            'reference_doc_number': 'TSK-PUT-001'
        }
    )

    # 9. Inbound ASN & Receipt
    asn1, _ = WmsAsn.objects.get_or_create(
        company=company, asn_number="ASN-FRA-2026-001",
        defaults={
            'warehouse': wh1,
            'po_number': 'PO-SIEMENS-99120',
            'client_owner_name': 'Siemens Industrial Automation',
            'supplier_name': 'Siemens Electronics Werk Amberg',
            'carrier_name': 'DB Schenker Logistics',
            'expected_delivery_date': timezone.now().date(),
            'actual_arrival_date': timezone.now().date(),
            'assigned_dock': dock1,
            'status': 'RECEIVING'
        }
    )
    WmsAsnLine.objects.get_or_create(
        asn=asn1, item=item1,
        defaults={'expected_quantity': 100, 'received_quantity': 100, 'lot_number': 'LOT-2026-Q1-A'}
    )

    rec1, _ = WmsReceipt.objects.get_or_create(
        company=company, receipt_number="REC-FRA-2026-001",
        defaults={
            'warehouse': wh1,
            'asn': asn1,
            'dock': dock1,
            'vehicle_plate': 'DE-GG-8812',
            'driver_name': 'Heinrich Vogel',
            'seal_number': 'SEAL-EUR-99214',
            'status': 'COMPLETED'
        }
    )

    # 10. Outbound Order
    ord1, _ = WmsOrder.objects.get_or_create(
        company=company, order_number="ORD-FRA-2026-001",
        defaults={
            'warehouse': wh1,
            'order_type': 'SALES_ORDER',
            'client_owner_name': 'Siemens Industrial Automation',
            'customer_name': 'BMW Group Assembly Plant Dingolfing',
            'ship_to_address': 'Mengkofer Str. 13, 84130 Dingolfing, Germany',
            'carrier_name': 'DHL Freight Express',
            'requested_ship_date': timezone.now().date() + timezone.timedelta(days=1),
            'priority': 'HIGH',
            'status': 'ALLOCATED',
            'total_lines': 2,
            'total_units': 24,
            'staging_dock': dock4
        }
    )
    WmsOrderLine.objects.get_or_create(
        order=ord1, line_number=1, item=item1,
        defaults={'ordered_quantity': 20, 'allocated_quantity': 20, 'picked_quantity': 0}
    )
    WmsOrderLine.objects.get_or_create(
        order=ord1, line_number=2, item=item3,
        defaults={'ordered_quantity': 4, 'allocated_quantity': 4, 'picked_quantity': 0}
    )

    # 11. Tasks (Pick & Putaway)
    WmsTask.objects.get_or_create(
        warehouse=wh1, task_number="TSK-PCK-2026-001",
        defaults={
            'task_type': 'PICK',
            'status': 'PENDING',
            'source_bin': bin_rack1,
            'dest_bin': bin_dsp,
            'item': item1,
            'lpn': lpn1,
            'lot_number': 'LOT-2026-Q1-A',
            'quantity_requested': 20,
            'order': ord1
        }
    )

    # 12. Quality Hold
    WmsInventoryHold.objects.get_or_create(
        warehouse=wh1, hold_number="HLD-2026-001",
        defaults={
            'item': item2,
            'bin': bin_cold,
            'lot_number': 'LOT-TEMP-EXCURSION',
            'hold_type': 'QUALITY_QUARANTINE',
            'reason': 'Logger recorded transient temperature of +9.2°C during tarmac transfer. Subject to lab stability testing.',
            'status': 'ACTIVE'
        }
    )

    # 13. Returns RMA
    WmsRma.objects.get_or_create(
        company=company, rma_number="RMA-FRA-2026-001",
        defaults={
            'warehouse': wh1,
            'original_order_ref': 'ORD-2026-PREV-88',
            'customer_name': 'Audi AG Ingolstadt',
            'carrier_name': 'DPD European Return',
            'disposition': 'RESTOCK_AVAILABLE',
            'status': 'INSPECTED',
            'received_date': timezone.now().date() - timezone.timedelta(days=1)
        }
    )

    # 14. 3PL Billing Activities
    WmsBillingActivity.objects.get_or_create(
        company=company, activity_number="ACT-2026-001",
        defaults={
            'warehouse': wh1,
            'client_name': 'Siemens Industrial Automation',
            'activity_type': 'PALLET_RECEIVING',
            'quantity': Decimal('12.00'),
            'unit_rate': Decimal('14.50'),
            'total_amount': Decimal('174.00'),
            'currency': 'EUR',
            'billing_status': 'ACCRUED'
        }
    )
    WmsBillingActivity.objects.get_or_create(
        company=company, activity_number="ACT-2026-002",
        defaults={
            'warehouse': wh1,
            'client_name': 'Siemens Industrial Automation',
            'activity_type': 'DAILY_STORAGE',
            'quantity': Decimal('48.00'),
            'unit_rate': Decimal('1.20'),
            'total_amount': Decimal('57.60'),
            'currency': 'EUR',
            'billing_status': 'ACCRUED'
        }
    )

    print("✓ Seeded WMS operational test data with full inventory, ASN, Order, Hold and Billing records!")


if __name__ == '__main__':
    seed_wms_roles()
    seed_wms_operational_data()


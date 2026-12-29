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
from apps.accounts.models import PlatformUser
from apps.roles.models import TenantRole, TenantPermission, TenantRolePermission, TenantUserRole
from apps.tms.tms_models import (
    TmsCustomer, TmsEnquiry, TmsQuotation, TmsQuotationItem, TmsBooking,
    TmsCarrier, TmsVehicle, TmsDriver, TmsShipment, TmsShipmentLeg,
    TmsTrip, TmsTrackingEvent, TmsStatusHistory, TmsCustomsDeclaration,
    TmsPodRecord, TmsCustomerInvoice, TmsVendorBill, TmsShipmentProfitability
)


def seed_tms_roles():
    print("--- Seeding 17 Enterprise Personas & Roles ---")
    roles_spec = [
        ('SUPER_ADMIN', 'Platform Super Admin', 'Platform tenant administration, subscriptions, platform settings and health.'),
        ('COMPANY_ADMIN', 'Company Admin', 'Company-wide operations, branches, users, configuration and financial summaries.'),
        ('BRANCH_MANAGER', 'Branch Manager', 'Assigned branch KPIs, branch shipments, staff, customers, fleet and branch reports.'),
        ('OPERATIONS_MANAGER', 'Operations Manager', 'Shipment pipeline, milestones, exceptions, delays and operational approvals.'),
        ('FREIGHT_MANAGER', 'Freight Manager', 'Freight jobs, consolidation, carrier bookings, origin/dest agents and forwarding profitability.'),
        ('SALES_MANAGER', 'Sales Manager', 'Team enquiries, quotations, pipeline value, conversion rate and follow-ups.'),
        ('SALES_EXECUTIVE', 'Sales Executive', 'Own/assigned customers, enquiries, quotations, follow-ups and bookings.'),
        ('TRANSPORT_PLANNER', 'Transport Planner', 'Unplanned jobs, route/load planning, driver and vehicle availability, trips and utilization.'),
        ('FLEET_MANAGER', 'Fleet Manager', 'Vehicles, drivers, maintenance, insurance, permits, fuel and fleet availability.'),
        ('DRIVER', 'Driver', 'Only assigned trips, pickup/delivery tasks, route details, milestone updates, photos, signatures and POD.'),
        ('WAREHOUSE_MANAGER', 'Warehouse Manager', 'Authorized warehouse receipts, dispatches, storage, cargo handling and inventory.'),
        ('CUSTOMS_EXECUTIVE', 'Customs Executive', 'Assigned import/export declarations, clearance tasks, documents, holds and customs milestones.'),
        ('FINANCE_MANAGER', 'Finance Manager', 'Authorized invoices, bills, receivables, payables, payments, reconciliation and profitability.'),
        ('ACCOUNTANT', 'Accountant', 'Permitted financial transactions and reports, subject to approval limits.'),
        ('CUSTOMER', 'Customer', 'Own organization enquiries, quotations, bookings, shipment tracking, documents and invoices.'),
        ('CARRIER_VENDOR', 'Carrier / Vendor', 'Only assigned jobs, tenders, trip details, milestone updates, POD and submitted bills.'),
        ('AUDITOR', 'Auditor', 'Read-only access to authorized records, audit trails and compliance reports.')
    ]

    for code, name, desc in roles_spec:
        role, created = TenantRole.objects.get_or_create(
            code=code,
            company=None,  # Standard global template
            defaults={'name': name, 'description': desc, 'is_system': True}
        )
        if not created and role.name != name:
            role.name = name
            role.description = desc
            role.save()
    print("✓ All 17 Enterprise roles registered in tenant_roles.")


def seed_tms_operational_data():
    print("--- Seeding Complete TMS Lifecycle Test Data ---")
    company = Company.objects.first()
    if not company:
        company = Company.objects.create(
            name="GlobSuite Prime Logistics Global Ltd",
            code="GS-GLOBAL-01",
            company_type="ENTERPRISE",
            is_active=True
        )

    # 1. Customers
    cust1, _ = TmsCustomer.objects.get_or_create(
        company=company, code="CUST-001",
        defaults={
            'name': 'Atlantic Global Trade Corp',
            'contact_person': 'Robert Chen',
            'email': 'chen@atlantic-trade.com',
            'phone': '+1-212-555-0199',
            'tax_id': 'US-EIN-9481921',
            'billing_address': '450 Lexington Ave, Suite 2200, New York, NY 10017',
            'credit_limit': Decimal('500000.00'),
            'currency': 'USD'
        }
    )

    cust2, _ = TmsCustomer.objects.get_or_create(
        company=company, code="CUST-002",
        defaults={
            'name': 'Nordic Manufacturing AB',
            'contact_person': 'Astrid Lindqvist',
            'email': 'astrid@nordicmfg.se',
            'phone': '+46-8-555-1234',
            'tax_id': 'SE-VAT-5561234567',
            'billing_address': 'Sveavägen 42, 111 34 Stockholm, Sweden',
            'credit_limit': Decimal('250000.00'),
            'currency': 'EUR'
        }
    )

    # 2. Carriers
    car_road, _ = TmsCarrier.objects.get_or_create(
        company=company, code="CAR-ROAD-01",
        defaults={
            'name': 'Continental European Express Haulage',
            'carrier_type': 'ROAD_HAULIER',
            'contact_name': 'Klaus Schneider',
            'phone': '+49-40-778899',
            'email': 'dispatch@cee-haulage.de',
            'rating': Decimal('4.8'),
            'contract_ref': 'AGR-2026-EUR-08'
        }
    )

    car_sea, _ = TmsCarrier.objects.get_or_create(
        company=company, code="CAR-SEA-01",
        defaults={
            'name': 'Blue Horizon Shipping Line',
            'carrier_type': 'SHIPPING_LINE',
            'contact_name': 'Captain John Hayes',
            'phone': '+31-10-445566',
            'email': 'bookings@bluehorizon-marine.com',
            'rating': Decimal('4.9'),
            'contract_ref': 'OCEAN-SL-2026-01'
        }
    )

    # 3. Vehicles
    veh1, _ = TmsVehicle.objects.get_or_create(
        company=company, plate_number="NL-88-ZFD",
        defaults={
            'carrier': car_road,
            'vehicle_type': '40FT_CONTAINER',
            'capacity_weight_kg': Decimal('26000.00'),
            'capacity_volume_cbm': Decimal('72.00'),
            'vin_number': 'WDB9634011L982144',
            'current_location': 'Rotterdam Gateway Terminal',
            'status': 'IN_TRANSIT'
        }
    )

    veh2, _ = TmsVehicle.objects.get_or_create(
        company=company, plate_number="DE-HH-9912",
        defaults={
            'carrier': car_road,
            'vehicle_type': 'REEFER_TRUCK',
            'capacity_weight_kg': Decimal('22000.00'),
            'capacity_volume_cbm': Decimal('60.00'),
            'vin_number': 'WMA06XZZ8KP002911',
            'current_location': 'Hamburg Logistics Park',
            'status': 'AVAILABLE'
        }
    )

    # 4. Drivers
    drv1, _ = TmsDriver.objects.get_or_create(
        company=company, driver_code="DRV-001",
        defaults={
            'carrier': car_road,
            'full_name': 'Jan Van Der Beek',
            'phone': '+31-6-12345678',
            'license_number': 'NL-CE-9921491',
            'license_expiry': timezone.now().date() + timezone.timedelta(days=700),
            'status': 'ON_TRIP'
        }
    )

    drv2, _ = TmsDriver.objects.get_or_create(
        company=company, driver_code="DRV-002",
        defaults={
            'carrier': car_road,
            'full_name': 'Stefan Mueller',
            'phone': '+49-170-9876543',
            'license_number': 'DE-CE-441029',
            'license_expiry': timezone.now().date() + timezone.timedelta(days=450),
            'status': 'AVAILABLE'
        }
    )

    # 5. Full Lifecycle Pipeline Shipment 1 (Concluded & Closed)
    enq1, _ = TmsEnquiry.objects.get_or_create(
        company=company, enquiry_number="ENQ-2026-001",
        defaults={
            'customer': cust1,
            'shipper_name': 'Siemens Industrial Automation AG',
            'consignee_name': 'General Motors Assembly Plant',
            'origin_city': 'Munich',
            'origin_country': 'Germany',
            'destination_city': 'Detroit',
            'destination_country': 'United States',
            'transport_mode': 'MULTIMODAL',
            'cargo_description': 'Precision Robotic Controllers & Servo Inverters',
            'package_count': 12,
            'package_type': 'Heavy Duty Crates',
            'gross_weight_kg': Decimal('14500.00'),
            'volume_cbm': Decimal('48.500'),
            'incoterm': 'DAP',
            'status': 'WON'
        }
    )

    qtn1, _ = TmsQuotation.objects.get_or_create(
        company=company, quotation_number="QTN-2026-001",
        defaults={
            'enquiry': enq1,
            'customer': cust1,
            'issue_date': timezone.now().date() - timezone.timedelta(days=10),
            'valid_until': timezone.now().date() + timezone.timedelta(days=20),
            'subtotal': Decimal('8400.00'),
            'tax_amount': Decimal('420.00'),
            'total_amount': Decimal('8820.00'),
            'estimated_transit_days': 12,
            'status': 'ACCEPTED'
        }
    )

    bkg1, _ = TmsBooking.objects.get_or_create(
        company=company, booking_number="BKG-2026-001",
        defaults={
            'quotation': qtn1,
            'customer': cust1,
            'cargo_readiness_date': timezone.now().date() - timezone.timedelta(days=8),
            'service_type': 'DOOR_TO_DOOR',
            'carrier_booking_ref': 'BH-EXP-9921',
            'status': 'SHIPMENT_CREATED'
        }
    )

    shp1, _ = TmsShipment.objects.get_or_create(
        company=company, shipment_number="GS-SHP-2026-001",
        defaults={
            'customer': cust1,
            'booking': bkg1,
            'enquiry': enq1,
            'waybill_number': 'BL-GLS-882194',
            'transport_mode': 'MULTIMODAL',
            'status': 'PROFITABILITY_CLOSED',
            'priority': 'STANDARD',
            'shipper_name': 'Siemens Industrial Automation AG',
            'shipper_address': 'Werner-von-Siemens-Strasse 1, 80333 Munich, Germany',
            'consignee_name': 'General Motors Assembly Plant',
            'consignee_address': '2500 E Grand Blvd, Detroit, MI 48211, USA',
            'origin_hub': 'Munich Logistics Terminal',
            'origin_country': 'Germany',
            'destination_hub': 'Detroit Freight Depot',
            'destination_country': 'United States',
            'package_count': 12,
            'package_type': 'Heavy Duty Crates',
            'gross_weight_kg': Decimal('14500.00'),
            'chargeable_weight_kg': Decimal('14500.00'),
            'volume_cbm': Decimal('48.500'),
            'declared_value': Decimal('320000.00'),
            'currency': 'USD',
            'incoterm': 'DAP',
            'etd': timezone.now() - timezone.timedelta(days=8),
            'eta': timezone.now() - timezone.timedelta(days=1),
            'actual_departure': timezone.now() - timezone.timedelta(days=8),
            'actual_delivery': timezone.now() - timezone.timedelta(days=1),
            'assigned_carrier': car_sea,
            'assigned_vehicle': veh1,
            'assigned_driver': drv1
        }
    )

    # Tracking Events for shp1
    TmsTrackingEvent.objects.get_or_create(
        shipment=shp1, milestone_code="CARGO_COLLECTED",
        defaults={
            'milestone_name': 'Cargo Collected from Munich Plant',
            'location': 'Munich Factory Gate 3',
            'event_time': timezone.now() - timezone.timedelta(days=8),
            'description': '12 crates verified and secured on chassis'
        }
    )
    TmsTrackingEvent.objects.get_or_create(
        shipment=shp1, milestone_code="PORT_DEPARTURE",
        defaults={
            'milestone_name': 'Vessel Departed Port of Rotterdam',
            'location': 'Rotterdam Maasvlakte II',
            'event_time': timezone.now() - timezone.timedelta(days=6),
            'description': 'Container loaded on ocean carrier Blue Horizon'
        }
    )
    TmsTrackingEvent.objects.get_or_create(
        shipment=shp1, milestone_code="CUSTOMS_CLEARED",
        defaults={
            'milestone_name': 'US Customs Border Protection Cleared',
            'location': 'Port of New York / Newark',
            'event_time': timezone.now() - timezone.timedelta(days=2),
            'description': 'CBP Form 7501 Entry Summary Approved'
        }
    )
    TmsTrackingEvent.objects.get_or_create(
        shipment=shp1, milestone_code="DELIVERED_POD",
        defaults={
            'milestone_name': 'Final Delivery & Signature Captured',
            'location': 'Detroit Assembly Receiving Dock 4',
            'event_time': timezone.now() - timezone.timedelta(days=1),
            'description': 'Accepted by Plant Receiving Manager John Miller'
        }
    )

    # Customs for shp1
    TmsCustomsDeclaration.objects.get_or_create(
        company=company, shipment=shp1, declaration_number="CUS-BOE-99214",
        defaults={
            'declaration_type': 'IMPORT_BOE',
            'customs_office': 'US Customs Port Newark',
            'bl_awb_number': 'BL-GLS-882194',
            'hs_code_summary': 'HS 8471.50 - Processing Units',
            'assessable_value': Decimal('320000.00'),
            'customs_duty_amount': Decimal('6400.00'),
            'vat_tax_amount': Decimal('0.00'),
            'status': 'CLEARED',
            'clearance_date': timezone.now().date() - timezone.timedelta(days=2),
            'cleared_by_officer': 'Officer Kowalski (US CBP)'
        }
    )

    # POD for shp1
    TmsPodRecord.objects.get_or_create(
        company=company, shipment=shp1,
        defaults={
            'pod_number': 'POD-2026-001',
            'delivered_to_name': 'John Miller (Dock Supervisor)',
            'cargo_condition': 'INTACT',
            'delivery_datetime': timezone.now() - timezone.timedelta(days=1),
            'verification_status': 'VERIFIED',
            'remarks': 'All 12 crates intact, seals verified unbroken.'
        }
    )

    # Invoice & Vendor Bill for shp1
    TmsCustomerInvoice.objects.get_or_create(
        company=company, customer=cust1, shipment=shp1, invoice_number="INV-2026-001",
        defaults={
            'issue_date': timezone.now().date() - timezone.timedelta(days=1),
            'due_date': timezone.now().date() + timezone.timedelta(days=29),
            'subtotal': Decimal('8400.00'),
            'tax_amount': Decimal('420.00'),
            'grand_total': Decimal('8820.00'),
            'paid_amount': Decimal('8820.00'),
            'payment_status': 'PAID',
            'currency': 'USD',
            'payment_reference': 'WIRE-CITI-992144'
        }
    )

    TmsVendorBill.objects.get_or_create(
        company=company, carrier=car_sea, shipment=shp1, bill_number="VBL-2026-001",
        defaults={
            'carrier_invoice_no': 'BH-INV-4412',
            'bill_date': timezone.now().date() - timezone.timedelta(days=1),
            'due_date': timezone.now().date() + timezone.timedelta(days=14),
            'freight_cost': Decimal('5200.00'),
            'detention_cost': Decimal('0.00'),
            'customs_disbursement': Decimal('450.00'),
            'total_bill_amount': Decimal('5650.00'),
            'payment_status': 'PAID',
            'currency': 'USD'
        }
    )

    # Profitability for shp1
    profit1, _ = TmsShipmentProfitability.objects.get_or_create(
        shipment=shp1,
        defaults={
            'total_revenue': Decimal('8820.00'),
            'carrier_direct_cost': Decimal('5200.00'),
            'customs_clearance_cost': Decimal('450.00'),
            'handling_terminal_cost': Decimal('280.00'),
            'other_expenses': Decimal('90.00'),
            'total_direct_costs': Decimal('6020.00'),
            'gross_profit': Decimal('2800.00'),
            'gross_margin_percentage': Decimal('31.75'),
            'net_profit': Decimal('2800.00'),
            'financial_status': 'AUDITED_LOCKED'
        }
    )

    # 6. Active In-Transit Shipment 2
    shp2, _ = TmsShipment.objects.get_or_create(
        company=company, shipment_number="GS-SHP-2026-002",
        defaults={
            'customer': cust2,
            'waybill_number': 'CMR-EUR-44102',
            'transport_mode': 'ROAD_FTL',
            'status': 'IN_TRANSIT',
            'priority': 'EXPEDITED',
            'shipper_name': 'Scania CV AB Parts Hub',
            'shipper_address': 'Vagnmakarvägen 1, 151 87 Södertälje, Sweden',
            'consignee_name': 'MAN Truck & Bus Distribution',
            'consignee_address': 'Dachauer Str. 667, 80995 Munich, Germany',
            'origin_hub': 'Stockholm Logistics Central',
            'origin_country': 'Sweden',
            'destination_hub': 'Munich Southern Terminal',
            'destination_country': 'Germany',
            'package_count': 24,
            'package_type': 'Standard Euro Pallets',
            'gross_weight_kg': Decimal('19200.00'),
            'chargeable_weight_kg': Decimal('19200.00'),
            'volume_cbm': Decimal('64.000'),
            'declared_value': Decimal('180000.00'),
            'currency': 'EUR',
            'incoterm': 'DAP',
            'etd': timezone.now() - timezone.timedelta(days=1),
            'eta': timezone.now() + timezone.timedelta(days=2),
            'actual_departure': timezone.now() - timezone.timedelta(days=1),
            'assigned_carrier': car_road,
            'assigned_vehicle': veh1,
            'assigned_driver': drv1,
            'current_location': 'Puttgarden Ferry Terminal, Germany'
        }
    )

    TmsTrackingEvent.objects.get_or_create(
        shipment=shp2, milestone_code="IN_TRANSIT",
        defaults={
            'milestone_name': 'Border Crossing Puttgarden Checkpoint',
            'location': 'Puttgarden Ferry Terminal',
            'latitude': Decimal('54.5000'),
            'longitude': Decimal('11.2200'),
            'event_time': timezone.now() - timezone.timedelta(hours=3),
            'description': 'Truck on Rødby-Puttgarden ferry crossing into Germany.'
        }
    )

    TmsShipmentProfitability.objects.get_or_create(
        shipment=shp2,
        defaults={
            'total_revenue': Decimal('4200.00'),
            'carrier_direct_cost': Decimal('2600.00'),
            'customs_clearance_cost': Decimal('0.00'),
            'handling_terminal_cost': Decimal('150.00'),
            'other_expenses': Decimal('50.00'),
            'total_direct_costs': Decimal('2800.00'),
            'gross_profit': Decimal('1400.00'),
            'gross_margin_percentage': Decimal('33.33'),
            'net_profit': Decimal('1400.00'),
            'financial_status': 'PROVISIONAL'
        }
    )

    # 7. Customs Inspection Shipment 3
    shp3, _ = TmsShipment.objects.get_or_create(
        company=company, shipment_number="GS-SHP-2026-003",
        defaults={
            'customer': cust1,
            'waybill_number': 'AWB-LHA-99381',
            'transport_mode': 'AIR_FREIGHT',
            'status': 'CUSTOMS_INSPECTION',
            'priority': 'CRITICAL_AOG',
            'shipper_name': 'Kyocera Microelectronics Corp',
            'shipper_address': '6 Takeda Tobadono-cho, Fushimi-ku, Kyoto, Japan',
            'consignee_name': 'Airbus Commercial Helicopters',
            'consignee_address': 'Aéroport International Marseille Provence, France',
            'origin_hub': 'Osaka Kansai Airport (KIX)',
            'origin_country': 'Japan',
            'destination_hub': 'Paris Charles de Gaulle (CDG)',
            'destination_country': 'France',
            'package_count': 6,
            'package_type': 'Temperature Sensitive Containers',
            'gross_weight_kg': Decimal('850.00'),
            'chargeable_weight_kg': Decimal('1200.00'),
            'volume_cbm': Decimal('7.200'),
            'declared_value': Decimal('450000.00'),
            'currency': 'USD',
            'incoterm': 'CPT',
            'is_temperature_controlled': True,
            'target_temp_celsius': Decimal('4.0'),
            'etd': timezone.now() - timezone.timedelta(days=2),
            'eta': timezone.now() + timezone.timedelta(hours=12),
            'current_location': 'CDG Airport Customs Bonded Warehouse'
        }
    )

    TmsCustomsDeclaration.objects.get_or_create(
        company=company, shipment=shp3, declaration_number="FR-DOUANE-2026-8812",
        defaults={
            'declaration_type': 'IMPORT_BOE',
            'customs_office': 'Bureau des Douanes de Roissy CDG',
            'bl_awb_number': 'AWB-LHA-99381',
            'hs_code_summary': 'HS 8803.30 - Aircraft Avionics Parts',
            'assessable_value': Decimal('450000.00'),
            'customs_duty_amount': Decimal('0.00'),  # Civil aircraft agreement
            'vat_tax_amount': Decimal('90000.00'),
            'status': 'EXAMINATION',
            'submission_date': timezone.now().date(),
            'customs_remarks': 'High value avionics subject to physical documentation audit.'
        }
    )

    # 8. Carrier Allocated & Planned Shipment 4
    shp4, _ = TmsShipment.objects.get_or_create(
        company=company, shipment_number="GS-SHP-2026-004",
        defaults={
            'customer': cust2,
            'waybill_number': 'CMR-BER-2026-11',
            'transport_mode': 'ROAD_FTL',
            'status': 'CARRIER_ALLOCATED',
            'priority': 'STANDARD',
            'shipper_name': 'BASF SE Ludwigshafen',
            'shipper_address': 'Carl-Bosch-Strasse 38, 67056 Ludwigshafen, Germany',
            'consignee_name': 'Michelin Pneumatiques SA',
            'consignee_address': 'Place des Carmes-Déchaux, 63040 Clermont-Ferrand, France',
            'origin_hub': 'Frankfurt Cargo City South',
            'origin_country': 'Germany',
            'destination_hub': 'Lyon Saint-Exupéry Logistics Hub',
            'destination_country': 'France',
            'package_count': 18,
            'package_type': 'Chemical IBC Containers',
            'gross_weight_kg': Decimal('16200.00'),
            'volume_cbm': Decimal('32.000'),
            'declared_value': Decimal('95000.00'),
            'currency': 'EUR',
            'incoterm': 'FCA',
            'etd': timezone.now() + timezone.timedelta(hours=6),
            'eta': timezone.now() + timezone.timedelta(days=2),
            'assigned_carrier': car_road,
            'assigned_vehicle': veh2,
            'assigned_driver': drv2
        }
    )

    print(f"✓ Seeded 4 complete shipments representing all major lifecycle stages!")


if __name__ == '__main__':
    seed_tms_roles()
    seed_tms_operational_data()

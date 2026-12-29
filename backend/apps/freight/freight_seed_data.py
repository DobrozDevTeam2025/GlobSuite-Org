import os
import sys
import django
from decimal import Decimal
from django.utils import timezone

# Setup Django environment
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.companies.models import Company
from apps.roles.models import TenantRole
from apps.freight.freight_models import (
    FreightPartner, FreightEnquiry, FreightQuotation, FreightQuotationLine,
    FreightRateCard, FreightTariffRate, FreightBooking, FreightMasterJob,
    FreightHouseShipment, FreightCargoLine, FreightContainer, FreightTransportLeg,
    FreightOceanShipment, FreightAirShipment, FreightRoadRailShipment,
    FreightCustomsDeclaration, FreightDocument, FreightMilestone,
    FreightException, FreightChargeCode, FreightJobCost, FreightInvoice, FreightClaim,
    FreightBranch, FreightBuyerPo, FreightUldPlan, FreightPcsGateToken,
    FreightRegulatoryManifest, FreightCbamEudrRecord, FreightOsraDispute,
    FreightDutyDrawback, FreightAtaCarnet, FreightDgDeclaration,
    FreightVgmSubmission, FreightLcAudit, FreightGeneralAverage,
    FreightCarbonLedger, FreightAgentSettlement, FreightFxContract,
    FreightCassReconciliation, FreightIntegrationEndpoint, FreightAuditLog
)


def seed_freight_data():
    print("Seeding Freight Management System (FMS) data...")

    company = Company.objects.first()

    # 1. Seed 26 Freight Enterprise Personas
    personas = [
        ("PLATFORM_SUPER_ADMIN", "Platform Super Administrator", "Global multi-tenant governance, SaaS billing, platform infrastructure."),
        ("COMPANY_ADMIN", "Company Administrator", "Company-wide freight operations, branches, user authorizations, policies."),
        ("BRANCH_MANAGER", "Branch Manager", "Local branch profit & loss, team management, operational escalation."),
        ("FREIGHT_DIRECTOR", "Freight Operations Director", "Global carrier procurement, multi-modal capacity, SLA governance."),
        ("FREIGHT_OPERATIONS_MANAGER", "Freight Operations Manager", "Daily linehaul execution, milestone tracking, customs release overwatch."),
        ("SALES_MANAGER", "Freight Sales Manager", "Commercial pipeline, quotation margin approvals, customer contracts."),
        ("SALES_EXECUTIVE", "Freight Sales Executive", "Customer lead qualification, enquiry intake, spot rate quoting."),
        ("PRICING_RATE_MANAGER", "Pricing & Rate Manager", "Tariff management, ocean carrier BAF/THC, air rate breaks, buy/sell rate cards."),
        ("CUSTOMER_SERVICE_EXECUTIVE", "Customer Service Executive", "Milestone updates, delay notifications, customer portal communications."),
        ("EXPORT_EXECUTIVE", "Export Operations Executive", "Export booking placement, origin CFS handling, AES export declarations."),
        ("IMPORT_EXECUTIVE", "Import Operations Executive", "Arrival notices, destination customs release, delivery order issuance."),
        ("AIR_FREIGHT_EXECUTIVE", "Air Freight Executive", "Airline booking, MAWB/HAWB execution, chargeable weight, ULD build-up."),
        ("OCEAN_FREIGHT_EXECUTIVE", "Ocean Freight Executive", "FCL/LCL allocation, shipping line booking, container tracking, VGM, BL draft review."),
        ("ROAD_RAIL_COORDINATOR", "Road & Rail Coordinator", "Pre/on-carriage road haulage, CMR consignment notes, rail terminal transfers."),
        ("CUSTOMS_BROKER", "Customs Broker / Compliance Specialist", "HS code classification, import/export declarations, sanctions screening, duties."),
        ("DOCUMENTATION_EXECUTIVE", "Documentation Executive", "Shipping instructions, draft BL/AWB, Certificate of Origin, legalization."),
        ("WAREHOUSE_CONSOLIDATION_OPERATOR", "CFS / Consolidation Operator", "Origin cargo tally, container stuffing reports, barcode labeling, ULD loading."),
        ("TRANSPORT_COORDINATOR", "Local Transport Coordinator", "Port drayage, container pickup/empty return, final delivery appointment."),
        ("FINANCE_MANAGER", "Freight Finance Manager", "Multi-currency job costing, gross profit audit, credit limits, ERP posting."),
        ("ACCOUNTS_RECEIVABLE", "Accounts Receivable Clerk", "Customer freight invoices, debit notes, payment collection ageing."),
        ("ACCOUNTS_PAYABLE", "Accounts Payable Clerk", "Shipping line bills, airline invoices, port THC verification, accruals matching."),
        ("OVERSEAS_AGENT", "Overseas Agent / Partner", "Destination handling, DDU/DDP duty collection, de-consolidation manifest."),
        ("CARRIER_VENDOR_USER", "Carrier / Vendor Representative", "Ocean/Air booking confirmations, schedule changes, container interchange."),
        ("CUSTOMER_SHIPPER_CONSIGNEE", "Customer / Shipper / Consignee", "Shipment tracking, online booking request, invoice and document downloads."),
        ("AUDITOR_COMPLIANCE_OFFICER", "Auditor & Trade Compliance Officer", "Read-only audit trails, dual-use export control logs, sanctions compliance."),
        ("INTEGRATION_SERVICE", "Automated API Principal", "Carrier EDI (INTTRA, CargoSmart), airline e-AWB, automated tracking webhooks."),
    ]

    for code, name, desc in personas:
        TenantRole.objects.get_or_create(
            name=f"FREIGHT_{code}",
            defaults={
                'description': f"Freight Management Persona: {name} - {desc}",
                'is_system': True,
                'company': None
            }
        )
    print(f"-> Seeded {len(personas)} Freight Personas.")

    # 2. Seed Master Charge Codes
    charge_codes = [
        ('OC-FRT', 'Ocean Base Freight (FCL/LCL)', 'OCEAN_FREIGHT', 'USD', False),
        ('BAF', 'Bunker Adjustment Factor', 'SURCHARGE', 'USD', False),
        ('THC-O', 'Origin Terminal Handling Charge', 'TERMINAL_THC', 'EUR', True),
        ('THC-D', 'Destination Terminal Handling Charge', 'TERMINAL_THC', 'USD', False),
        ('CUST-EXP', 'Export Customs Clearance Declaration', 'CUSTOMS', 'EUR', True),
        ('CUST-IMP', 'Import Customs Entry & Documentation', 'CUSTOMS', 'USD', False),
        ('HAUL-DRAY', 'Port Drayage / Container Haulage', 'HAULAGE', 'EUR', True),
        ('AIR-FRT', 'Air Freight Chargeable Weight', 'AIR_FREIGHT', 'USD', False),
        ('AIR-FSC', 'Airline Fuel Surcharge', 'SURCHARGE', 'USD', False),
        ('DOC-FEE', 'Bill of Lading / AWB Issuance Fee', 'DOCUMENTATION', 'USD', False),
    ]

    for c, n, cat, cur, tax in charge_codes:
        FreightChargeCode.objects.get_or_create(
            code=c,
            defaults={'name': n, 'category': cat, 'currency': cur, 'is_taxable': tax}
        )
    print("-> Seeded Freight Charge Codes.")

    # 3. Seed Partners
    shipper, _ = FreightPartner.objects.get_or_create(
        partner_code='PART-DE-001',
        defaults={
            'company': company,
            'company_name': 'Siemens AG Industrial Logistics',
            'partner_type': 'CUSTOMER',
            'contact_name': 'Hermann Becker',
            'email': 'h.becker@siemens.de',
            'phone': '+49 89 636 00',
            'country': 'Germany',
            'city': 'Munich',
            'address': 'Werner-von-Siemens-Strasse 1',
            'tax_vat_number': 'DE129274202',
            'credit_limit': Decimal('250000.00'),
            'payment_terms_days': 45
        }
    )

    consignee, _ = FreightPartner.objects.get_or_create(
        partner_code='PART-US-002',
        defaults={
            'company': company,
            'company_name': 'Boeing Aerospace Supply Chain',
            'partner_type': 'CUSTOMER',
            'contact_name': 'Sarah Jenkins',
            'email': 's.jenkins@boeing.com',
            'phone': '+1 312 544 2000',
            'country': 'United States',
            'city': 'Chicago',
            'address': '100 N Riverside Plaza',
            'tax_vat_number': 'US-91-0425694',
            'credit_limit': Decimal('500000.00'),
            'payment_terms_days': 30
        }
    )

    maersk, _ = FreightPartner.objects.get_or_create(
        partner_code='LINE-MAE-01',
        defaults={
            'company': company,
            'company_name': 'A.P. Moller - Maersk Line',
            'partner_type': 'SHIPPING_LINE',
            'contact_name': 'Copenhagen Freight Desk',
            'email': 'booking@maersk.com',
            'phone': '+45 33 63 33 63',
            'country': 'Denmark',
            'city': 'Copenhagen',
            'credit_limit': Decimal('1000000.00'),
            'payment_terms_days': 30
        }
    )

    lufthansa, _ = FreightPartner.objects.get_or_create(
        partner_code='AIR-LH-02',
        defaults={
            'company': company,
            'company_name': 'Lufthansa Cargo AG',
            'partner_type': 'AIRLINE',
            'contact_name': 'Frankfurt Cargo Desk',
            'email': 'frankfurt.cargo@lufthansa.de',
            'phone': '+49 69 696 0',
            'country': 'Germany',
            'city': 'Frankfurt am Main',
            'credit_limit': Decimal('750000.00'),
            'payment_terms_days': 30
        }
    )

    agent_ny, _ = FreightPartner.objects.get_or_create(
        partner_code='AGT-NY-03',
        defaults={
            'company': company,
            'company_name': 'Apex Global Logistics NY',
            'partner_type': 'OVERSEAS_AGENT',
            'contact_name': 'Michael Chang',
            'email': 'ops.ny@apexlogistics.com',
            'phone': '+1 718 553 9000',
            'country': 'United States',
            'city': 'New York',
            'credit_limit': Decimal('150000.00'),
            'payment_terms_days': 30
        }
    )

    broker_hh, _ = FreightPartner.objects.get_or_create(
        partner_code='BRK-HH-04',
        defaults={
            'company': company,
            'company_name': 'Hafen Customs Clearing GmbH',
            'partner_type': 'CUSTOMS_BROKER',
            'contact_name': 'Klaus Vogel',
            'email': 'customs@hafen-clearance.de',
            'phone': '+49 40 380 9100',
            'country': 'Germany',
            'city': 'Hamburg',
            'credit_limit': Decimal('50000.00'),
            'payment_terms_days': 15
        }
    )
    print("-> Seeded Freight Partners.")

    # 4. Seed Rate Cards
    rc, _ = FreightRateCard.objects.get_or_create(
        rate_card_code='RC-2026-MAE-DEHAM-USNYC',
        defaults={
            'company': company,
            'carrier': maersk,
            'mode': 'OCEAN',
            'origin_port': 'DEHAM (Hamburg)',
            'destination_port': 'USNYC (New York / New Jersey)',
            'effective_from': timezone.now().date(),
            'effective_to': timezone.now().date() + timezone.timedelta(days=90),
            'currency': 'USD',
            'transit_time_days': 16,
            'is_active': True
        }
    )

    FreightTariffRate.objects.get_or_create(
        rate_card=rc,
        equipment_or_weight_break='20GP',
        defaults={'buy_rate': Decimal('1850.00'), 'sell_rate': Decimal('2350.00'), 'unit': 'PER_CONTAINER'}
    )
    FreightTariffRate.objects.get_or_create(
        rate_card=rc,
        equipment_or_weight_break='40HC',
        defaults={'buy_rate': Decimal('2850.00'), 'sell_rate': Decimal('3650.00'), 'unit': 'PER_CONTAINER'}
    )

    # 5. Seed Commercial Enquiry & Quotation
    enquiry, _ = FreightEnquiry.objects.get_or_create(
        enquiry_number='ENQ-2026-EUUS-001',
        defaults={
            'company': company,
            'customer': shipper,
            'mode': 'OCEAN',
            'origin_country': 'Germany',
            'origin_port': 'DEHAM (Hamburg)',
            'destination_country': 'United States',
            'destination_port': 'USNYC (New York)',
            'cargo_ready_date': timezone.now().date() + timezone.timedelta(days=5),
            'incoterms': 'FOB',
            'commodity_description': 'Precision Industrial Turbines & Spares',
            'hs_code': '8411.82.00',
            'gross_weight_kg': Decimal('18450.00'),
            'chargeable_weight_kg': Decimal('18450.00'),
            'volume_cbm': Decimal('42.500'),
            'total_packages': 12,
            'status': 'QUOTED',
            'assigned_sales_rep': 'Lars Lindqvist'
        }
    )

    quote, _ = FreightQuotation.objects.get_or_create(
        quote_number='QT-2026-00912',
        defaults={
            'company': company,
            'enquiry': enquiry,
            'customer': shipper,
            'validity_start': timezone.now().date(),
            'validity_end': timezone.now().date() + timezone.timedelta(days=14),
            'currency': 'USD',
            'total_buy_amount': Decimal('2950.00'),
            'total_sell_amount': Decimal('3850.00'),
            'margin_amount': Decimal('900.00'),
            'margin_percent': Decimal('23.38'),
            'estimated_transit_days': 16,
            'status': 'ACCEPTED',
            'approved_by': 'Head of Pricing'
        }
    )

    FreightQuotationLine.objects.get_or_create(
        quotation=quote,
        charge_name='Ocean Base Freight (40HC)',
        defaults={
            'charge_category': 'BASE_FREIGHT',
            'unit_basis': 'PER_CONTAINER',
            'quantity': Decimal('1.00'),
            'buy_unit_price': Decimal('2400.00'),
            'sell_unit_price': Decimal('3100.00'),
            'total_buy': Decimal('2400.00'),
            'total_sell': Decimal('3100.00')
        }
    )
    FreightQuotationLine.objects.get_or_create(
        quotation=quote,
        charge_name='Bunker Adjustment Factor (BAF)',
        defaults={
            'charge_category': 'SURCHARGE',
            'unit_basis': 'PER_CONTAINER',
            'quantity': Decimal('1.00'),
            'buy_unit_price': Decimal('350.00'),
            'sell_unit_price': Decimal('480.00'),
            'total_buy': Decimal('350.00'),
            'total_sell': Decimal('480.00')
        }
    )
    FreightQuotationLine.objects.get_or_create(
        quotation=quote,
        charge_name='Origin Terminal Handling (THC)',
        defaults={
            'charge_category': 'ORIGIN_THC',
            'unit_basis': 'PER_CONTAINER',
            'quantity': Decimal('1.00'),
            'buy_unit_price': Decimal('200.00'),
            'sell_unit_price': Decimal('270.00'),
            'total_buy': Decimal('200.00'),
            'total_sell': Decimal('270.00')
        }
    )

    # 6. Seed Booking & Master Ocean Shipment
    booking, _ = FreightBooking.objects.get_or_create(
        booking_number='BK-2026-MAE-8821',
        defaults={
            'company': company,
            'enquiry': enquiry,
            'quotation': quote,
            'customer': shipper,
            'carrier': maersk,
            'carrier_booking_reference': 'MSK-HAM-NYC-77129',
            'mode': 'OCEAN',
            'vessel_or_flight': 'Maersk Mc-Kinney Moller',
            'voyage_or_flight_number': '2603W',
            'cargo_cut_off_date': timezone.now() + timezone.timedelta(days=4),
            'doc_si_cut_off_date': timezone.now() + timezone.timedelta(days=5),
            'vgm_cut_off_date': timezone.now() + timezone.timedelta(days=5),
            'equipment_quantity': 1,
            'status': 'CONFIRMED'
        }
    )

    dep_time = timezone.now() - timezone.timedelta(days=3)
    arr_time = dep_time + timezone.timedelta(days=16)

    master_ocean_job, _ = FreightMasterJob.objects.get_or_create(
        job_number='JOB-2026-OC-0101',
        defaults={
            'company': company,
            'booking': booking,
            'mode': 'OCEAN',
            'direction': 'EXPORT',
            'master_document_number': 'MBL-MSK98219401',
            'carrier': maersk,
            'origin_country': 'Germany',
            'origin_port': 'DEHAM (Hamburg)',
            'destination_country': 'United States',
            'destination_port': 'USNYC (New York)',
            'planned_departure': dep_time,
            'actual_departure': dep_time,
            'planned_arrival': arr_time,
            'total_teu': Decimal('2.00'),
            'total_gross_weight_kg': Decimal('18450.00'),
            'total_chargeable_weight_kg': Decimal('18450.00'),
            'total_volume_cbm': Decimal('42.500'),
            'total_packages_count': 12,
            'status': 'IN_TRANSIT',
            'financial_status': 'PARTIALLY_INVOICED',
            'currency': 'USD',
            'total_estimated_revenue': Decimal('3850.00'),
            'total_estimated_cost': Decimal('2950.00'),
            'total_actual_revenue': Decimal('3850.00'),
            'total_actual_cost': Decimal('2950.00'),
            'operational_notes': 'Linehaul vessel departed Hamburg Port. On-board tracking active.'
        }
    )

    FreightOceanShipment.objects.get_or_create(
        master_job=master_ocean_job,
        defaults={
            'vessel_name': 'Maersk Mc-Kinney Moller',
            'imo_number': '9619907',
            'voyage_number': '2603W',
            'shipping_line': maersk,
            'port_of_loading': 'DEHAM (Port of Hamburg)',
            'port_of_discharge': 'USNYC (Maersk APM Terminal Elizabeth)',
            'bl_release_type': 'SEAWAY_BILL',
            'demurrage_free_days': 14,
            'detention_free_days': 14,
            'is_fcl': True
        }
    )

    # 7. Seed Container
    FreightContainer.objects.get_or_create(
        master_job=master_ocean_job,
        container_number='MSKU8891240',
        defaults={
            'container_type': '40HC',
            'seal_number': 'ML-DE-99214',
            'tare_weight_kg': Decimal('3850.00'),
            'payload_capacity_kg': Decimal('28150.00'),
            'vgm_weight_kg': Decimal('22300.00'),
            'vgm_method': 'METHOD_1',
            'vgm_signatory': 'CTA Hamburg Automated Weighbridge',
            'gate_in_time': dep_time - timezone.timedelta(days=2),
            'loaded_on_board_time': dep_time - timezone.timedelta(hours=6),
            'status': 'ON_BOARD'
        }
    )

    # 8. Seed House Shipment under Master Job
    house_shipment, _ = FreightHouseShipment.objects.get_or_create(
        master_job=master_ocean_job,
        house_number='HBL-2026-0041',
        defaults={
            'company': company,
            'house_document_number': 'HBL-GS-HAM-NYC-0041',
            'shipper': shipper,
            'consignee': consignee,
            'notify_party': agent_ny,
            'commodity': 'Industrial Gas Turbine Assemblies',
            'hs_code': '8411.82.00',
            'packages_count': 12,
            'package_type': 'EURO_PALLETS',
            'gross_weight_kg': Decimal('18450.00'),
            'chargeable_weight_kg': Decimal('18450.00'),
            'volume_cbm': Decimal('42.500'),
            'declared_cargo_value': Decimal('480000.00'),
            'incoterm': 'FOB',
            'status': 'IN_TRANSIT'
        }
    )

    FreightCargoLine.objects.get_or_create(
        house_shipment=house_shipment,
        package_description='Crated Turbine Rotors & Casings',
        defaults={
            'pieces_count': 12,
            'length_cm': Decimal('120.00'),
            'width_cm': Decimal('80.00'),
            'height_cm': Decimal('170.00'),
            'gross_weight_kg': Decimal('18450.00'),
            'volume_cbm': Decimal('42.500'),
            'marks_and_numbers': 'SIEMENS / BOEING - JFK/EWR'
        }
    )

    # 9. Seed Milestones
    milestones = [
        ('BOOKING_CONFIRMED', 'Carrier Space Booking Confirmed', dep_time - timezone.timedelta(days=5), True),
        ('CARGO_RECEIVED', 'Cargo Received at CTA Terminal Hamburg', dep_time - timezone.timedelta(days=2), True),
        ('CUSTOMS_EXPORT', 'AES Export Declaration Cleared (DEHAM)', dep_time - timezone.timedelta(days=1), True),
        ('LOADED_ON_VESSEL', 'Container Loaded on Vessel', dep_time - timezone.timedelta(hours=8), True),
        ('DEPARTED', 'Vessel Departed Port of Hamburg', dep_time, True),
        ('IN_TRANSIT', 'Transatlantic Corridor In Transit', timezone.now(), True),
        ('ARRIVED', 'Vessel Arrival at Port of New York', arr_time, False),
        ('CUSTOMS_IMPORT', 'US Customs (CBP) Clearance Release', arr_time + timezone.timedelta(days=1), False),
        ('DELIVERED', 'Delivered to Boeing Chicago Facility', arr_time + timezone.timedelta(days=3), False),
    ]

    for code, name, dt, comp in milestones:
        FreightMilestone.objects.get_or_create(
            master_job=master_ocean_job,
            milestone_code=code,
            defaults={
                'milestone_name': name,
                'planned_at': dt,
                'actual_at': dt if comp else None,
                'location_name': 'Hamburg Port' if 'DE' in code or 'CARGO' in code or 'LOAD' in code else 'New York Port',
                'is_completed': comp,
                'updated_by': 'Maersk EDI Telemetry Feed'
            }
        )

    # 10. Seed Customs Declaration
    FreightCustomsDeclaration.objects.get_or_create(
        declaration_number='AES-DE-2026-HH-9921',
        defaults={
            'company': company,
            'master_job': master_ocean_job,
            'house_shipment': house_shipment,
            'broker': broker_hh,
            'declaration_type': 'EXPORT_DECLARATION',
            'customs_office': 'Hauptzollamt Hamburg - Waltershof',
            'hs_code': '8411.82.00',
            'duty_amount': Decimal('0.00'),
            'tax_vat_amount': Decimal('0.00'),
            'total_customs_payable': Decimal('0.00'),
            'currency': 'EUR',
            'sanctions_screening_passed': True,
            'status': 'CLEARED',
            'release_date': dep_time - timezone.timedelta(days=1)
        }
    )

    # 11. Seed Digital Documents
    FreightDocument.objects.get_or_create(
        document_code='DOC-HBL-2026-0041',
        defaults={
            'company': company,
            'master_job': master_ocean_job,
            'house_shipment': house_shipment,
            'document_type': 'HBL',
            'document_title': 'House Bill of Lading - HBL-GS-HAM-NYC-0041',
            'version': 1,
            'status': 'ISSUED',
            'is_e_signed': True
        }
    )
    FreightDocument.objects.get_or_create(
        document_code='DOC-COO-2026-8812',
        defaults={
            'company': company,
            'master_job': master_ocean_job,
            'house_shipment': house_shipment,
            'document_type': 'CERTIFICATE_OF_ORIGIN',
            'document_title': 'EU Certificate of Origin (Chamber of Commerce Hamburg)',
            'version': 1,
            'status': 'APPROVED',
            'is_e_signed': True
        }
    )

    # 12. Seed Customer Invoice
    FreightInvoice.objects.get_or_create(
        invoice_number='INV-2026-FRT-0012',
        defaults={
            'company': company,
            'master_job': master_ocean_job,
            'partner': shipper,
            'invoice_type': 'CUSTOMER_INVOICE',
            'invoice_date': dep_time.date(),
            'due_date': dep_time.date() + timezone.timedelta(days=30),
            'currency': 'USD',
            'subtotal': Decimal('3850.00'),
            'tax_amount': Decimal('0.00'),
            'total_amount': Decimal('3850.00'),
            'paid_amount': Decimal('0.00'),
            'status': 'ISSUED'
        }
    )

    # 13. Seed Air Freight Shipment (Frankfurt to Chicago)
    air_dep = timezone.now() + timezone.timedelta(days=2)
    air_arr = air_dep + timezone.timedelta(hours=9)
    air_job, _ = FreightMasterJob.objects.get_or_create(
        job_number='JOB-2026-AIR-0802',
        defaults={
            'company': company,
            'mode': 'AIR',
            'direction': 'EXPORT',
            'master_document_number': 'MAWB-020-88192019',
            'carrier': lufthansa,
            'origin_country': 'Germany',
            'origin_port': 'FRA (Frankfurt Airport)',
            'destination_country': 'United States',
            'destination_port': 'ORD (Chicago O Hare)',
            'planned_departure': air_dep,
            'planned_arrival': air_arr,
            'total_teu': Decimal('0.00'),
            'total_gross_weight_kg': Decimal('2400.00'),
            'total_chargeable_weight_kg': Decimal('3200.00'),
            'total_volume_cbm': Decimal('19.200'),
            'total_packages_count': 4,
            'status': 'OPEN',
            'financial_status': 'COSTING_PENDING',
            'currency': 'USD',
            'total_estimated_revenue': Decimal('9600.00'),
            'total_estimated_cost': Decimal('7400.00'),
            'total_actual_revenue': Decimal('9600.00'),
            'total_actual_cost': Decimal('7400.00'),
            'operational_notes': 'Express Aerospace AOG shipment. Direct freighter flight booked.'
        }
    )

    FreightAirShipment.objects.get_or_create(
        master_job=air_job,
        defaults={
            'airline': lufthansa,
            'flight_number': 'LH8220',
            'airport_of_departure': 'FRA',
            'airport_of_destination': 'ORD',
            'chargeable_divisor': 6000,
            'screening_status': 'SPX_PASSED',
            'uld_positions_count': 2,
            'is_consolidation': False
        }
    )

    print("-> Successfully seeded Freight Master Jobs, Ocean, Air, Customs, and Invoices!")


def seed_freight_enterprise_extras():
    from datetime import date, timedelta
    print("--- Seeding Freight Trade Compliance & Expansion Extras ---")
    company = Company.objects.first()
    job = FreightMasterJob.objects.filter(company=company).first() or FreightMasterJob.objects.first()
    container = FreightContainer.objects.first()
    partner = FreightPartner.objects.filter(company=company).first() or FreightPartner.objects.first()
    if not (company and job):
        print("Skipping Freight enterprise extras: base Company/MasterJob missing.")
        return

    FreightBranch.objects.get_or_create(
        branch_code='DEHAM-HQ',
        defaults={
            'company': company, 'name': 'Hamburg Maritime & Customs Gateway',
            'legal_entity_name': 'GlobSuite Forwarding GmbH', 'unlocode': 'DEHAM',
            'country': 'Germany', 'timezone': 'Europe/Berlin', 'is_active': True,
        }
    )
    FreightBranch.objects.get_or_create(
        branch_code='USNYC-BR',
        defaults={
            'company': company, 'name': 'New York / New Jersey Gateway',
            'legal_entity_name': 'GlobSuite USA Inc.', 'unlocode': 'USNYC',
            'country': 'United States', 'timezone': 'America/New_York', 'is_active': True,
        }
    )

    FreightBuyerPo.objects.get_or_create(
        po_number='PO-CONS-2026-441',
        defaults={
            'company': company, 'master_job': job, 'vendor_name': 'Shenzhen Precision Electronics Ltd',
            'sku_code': 'SKU-AUTO-902', 'ordered_qty': 500, 'received_cfs_qty': 500,
            'cfs_warehouse': 'Yantian CFS Gate 4', 'status': 'STUFFED_ON_CONTAINER',
        }
    )

    FreightUldPlan.objects.get_or_create(
        uld_number='PMC-LH-88401',
        defaults={
            'company': company, 'master_job': job, 'uld_type': 'PMC', 'contour_code': 'Q7',
            'pivot_weight_kg': Decimal('1650.00'), 'actual_loaded_kg': Decimal('1540.00'),
            'utilization_pct': Decimal('93.30'), 'status': 'BUILT_UP',
        }
    )

    FreightPcsGateToken.objects.get_or_create(
        pre_gate_token='PCS-DAKOSY-77190',
        defaults={
            'company': company, 'master_job': job, 'port_unlocode': 'DEHAM',
            'pcs_provider': 'DAKOSY / Portbase', 'terminal_name': 'HHLA Altenwerder (CTA)',
            'status': 'GREEN_GATE_RELEASED',
        }
    )

    FreightRegulatoryManifest.objects.get_or_create(
        filing_reference='ICS2-ENS-DE-88120',
        defaults={
            'company': company, 'master_job': job, 'filing_system': 'EU_ICS2_ENS',
            'scac_or_eori': 'DE881920441', 'status': 'ASSESSMENT_COMPLETE',
        }
    )

    FreightCbamEudrRecord.objects.get_or_create(
        reference_code='CBAM-EU-2026-901',
        defaults={
            'company': company, 'master_job': job, 'regulation_type': 'CBAM',
            'hs_commodity': '7208 Hot-Rolled Steel Coil',
            'embedded_emissions_tco2e': Decimal('12.450'), 'compliance_status': 'VERIFIED',
        }
    )
    FreightCbamEudrRecord.objects.get_or_create(
        reference_code='EUDR-DDS-2026-102',
        defaults={
            'company': company, 'master_job': job, 'regulation_type': 'EUDR',
            'hs_commodity': '0901 Green Arabica Coffee / Rubber',
            'farm_polygon_geojson': 'Polygon((-47.52 -2.31, -47.49 -2.31, -47.49 -2.28))',
            'compliance_status': 'ZERO_DEFORESTATION_OK',
        }
    )

    if not FreightOsraDispute.objects.filter(master_job=job, container_number='MSKU9012884').exists():
        FreightOsraDispute.objects.create(
            company=company, master_job=job, container_number='MSKU9012884',
            port_unlocode='USNYC', free_days_allowed=5, billable_dwell_days=3,
            billed_dd_usd=Decimal('720.00'), disputed_recovery_usd=Decimal('720.00'),
            osra_compliant_invoice=False, status='DISPUTE_FILED',
        )

    FreightDutyDrawback.objects.get_or_create(
        claim_number='DRAW-US-2026-019',
        defaults={
            'company': company, 'master_job': job, 'import_entry_number': 'CBP-7501-8812',
            'export_bill_number': 'AES-X2026-4410', 'duty_paid_usd': Decimal('18500.00'),
            'eligible_refund_usd': Decimal('18315.00'), 'status': 'APPROVED_FOR_REFUND',
        }
    )

    FreightAtaCarnet.objects.get_or_create(
        carnet_number='DE-CHAMBER-2026-771',
        defaults={
            'company': company, 'master_job': job, 'holder_name': 'Bosch Motorsport Testing',
            'vouchers_remaining': 4, 'reexport_deadline': date.today() + timedelta(days=120),
            'status': 'ACTIVE_TEMP_IMPORT',
        }
    )

    if not FreightDgDeclaration.objects.filter(master_job=job, un_number='UN3480').exists():
        FreightDgDeclaration.objects.create(
            company=company, master_job=job, un_number='UN3480',
            imdg_iata_class='Class 9', packing_group='II',
            proper_shipping_name='Lithium Ion Batteries', segregation_verified=True,
            mdgf_reference='MDGF-DEHAM-441',
        )

    if container:
        FreightVgmSubmission.objects.get_or_create(
            vermas_edi_ref='VERMAS-2026-8819',
            defaults={
                'company': company, 'container': container, 'weighing_method': 'METHOD_1_WEIGHBRIDGE',
                'verified_mass_kg': Decimal('21840.00'), 'authorized_signatory': 'Hamburg CFS Weighmaster',
            }
        )

    FreightLcAudit.objects.get_or_create(
        lc_number='LC-DB-UCP600-9910',
        defaults={
            'company': company, 'master_job': job, 'issuing_bank': 'Deutsche Bank Trade Finance',
            'latest_shipment_date': date.today() + timedelta(days=14),
            'discrepancy_count': 0, 'compliance_status': 'CLEAN_PRESENTATION',
        }
    )

    FreightGeneralAverage.objects.get_or_create(
        policy_or_bond_number='GA-ALLIANZ-2026-551',
        defaults={
            'company': company, 'master_job': job, 'underwriter_name': 'Allianz Global Corporate Marine',
            'insured_cargo_value_usd': Decimal('420000.00'), 'ga_contribution_pct': Decimal('8.50'),
            'status': 'GUARANTEE_ISSUED',
        }
    )

    if not FreightCarbonLedger.objects.filter(master_job=job).exists():
        FreightCarbonLedger.objects.create(
            company=company, master_job=job, mode='OCEAN',
            distance_km=Decimal('6850.00'), weight_tonnes=Decimal('18.500'),
            emission_factor_g_tkm=Decimal('10.20'), co2e_kg=Decimal('1292.595'),
        )

    if partner and not FreightAgentSettlement.objects.filter(master_job=job, overseas_agent=partner).exists():
        FreightAgentSettlement.objects.create(
            company=company, master_job=job, overseas_agent=partner,
            profit_share_pct=Decimal('50.00'), net_job_profit_usd=Decimal('1800.00'),
            agent_share_usd=Decimal('900.00'), reciprocal_offset_ref='SOA-DEHAM-USNYC-04',
            status='SETTLED',
        )

    FreightFxContract.objects.get_or_create(
        contract_number='FX-FWD-EURUSD-882',
        defaults={
            'company': company, 'master_job': job, 'currency_pair': 'EUR/USD',
            'locked_rate': Decimal('1.08650'), 'allocated_notional': Decimal('75000.00'),
            'unrealized_pnl_usd': Decimal('940.00'), 'maturity_date': date.today() + timedelta(days=45),
        }
    )

    if not FreightCassReconciliation.objects.filter(master_job=job).exists():
        FreightCassReconciliation.objects.create(
            company=company, master_job=job, mawb_number='020-88192019',
            billing_period='2026-12-P1', airline_billed_usd=Decimal('7620.00'),
            expected_usd=Decimal('7400.00'), dispute_status='SURCHARGE_DISPUTED',
        )

    FreightIntegrationEndpoint.objects.get_or_create(
        name='INTTRA / Maersk EDI 300-315 Hub',
        defaults={'company': company, 'protocol': 'EDI_315', 'endpoint_url': 'https://edi.dobroz.net/inttra/v2', 'is_active': True}
    )
    FreightIntegrationEndpoint.objects.get_or_create(
        name='DAKOSY / Portbase PCS API Gateway',
        defaults={'company': company, 'protocol': 'PCS_REST', 'endpoint_url': 'https://pcs.dobroz.net/dakosy/gate', 'is_active': True}
    )

    if not FreightAuditLog.objects.filter(entity_id=str(job.id), action='SEED_INIT').exists():
        FreightAuditLog.objects.create(
            company=company, action='SEED_INIT', entity_type='FreightMasterJob',
            entity_id=str(job.id), reason_for_edit='Enterprise Freight baseline seeded',
            after_json={'job_number': job.job_number, 'status': job.status},
        )
    print("✓ Seeded Freight Trade Compliance & Expansion Extras!")


if __name__ == '__main__':
    seed_freight_data()
    seed_freight_enterprise_extras()

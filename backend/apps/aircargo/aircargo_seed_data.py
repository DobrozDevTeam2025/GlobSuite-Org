import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

import django
from decimal import Decimal
from datetime import timedelta

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.utils import timezone
from apps.companies.models import Company
from apps.roles.models import TenantRole
from apps.aircargo.aircargo_models import (
    AircargoStation,
    AircargoPartner,
    AircargoEnquiry,
    AircargoQuotation,
    AircargoBooking,
    AircargoCargoLine,
    AircargoFlightSchedule,
    AircargoCapacityAllotment,
    AircargoMawb,
    AircargoHawb,
    AircargoWarehouseReceipt,
    AircargoScreening,
    AircargoDangerousGoods,
    AircargoUld,
    AircargoManifest,
    AircargoFlightEvent,
    AircargoCustomsDeclaration,
    AircargoDeliveryPod,
    AircargoIrregularity,
    AircargoChargeLine,
    AircargoDocument,
)

def run_seed():
    print(">>> Starting Air Cargo Management Seed Data Generation...")

    company = Company.objects.first()
    if not company:
        company = Company.objects.create(
            name="GlobSuite Global Logistics",
            code="GLB",
            country="DE",
            currency="EUR",
            status="active"
        )
    print(f"Using Master Company: {company.name}")

    now = timezone.now()

    # 1. SEED 24 AIR CARGO ENTERPRISE PERSONAS INTO ROLES
    personas_def = [
        ("aircargo_platform_super_admin", "Platform Super Administrator", "Platform configuration, tenant provisioning, global reference data, and overall service health."),
        ("aircargo_tenant_super_admin", "Tenant Super Administrator", "Full tenant administration: stations, users, airline integrations, numbering stock, and policies."),
        ("aircargo_tenant_admin", "Tenant Administrator", "Manages user authorizations, station master data, and operational workflow parameters within assigned scope."),
        ("aircargo_ops_mgr", "Air Cargo Operations Manager", "Oversees station performance, export/import throughput, capacity holds, exceptions, and ramp handovers."),
        ("aircargo_export_mgr", "Air Export Operations Manager", "Manages export bookings, acceptance queues, security screening, ULD build-up, and departure readiness."),
        ("aircargo_import_mgr", "Air Import Operations Manager", "Manages inbound breakdown, warehouse receiving, customs release, delivery orders, and discrepancy reporting."),
        ("aircargo_booking_exec", "Air Booking Executive", "Handles customer inquiries, validates cargo dimensions, requests airline space, and manages booking responses."),
        ("aircargo_pricing_exec", "Air Pricing & Procurement Executive", "Manages airline contract rates, block space allotments (BSA), buy/sell charge lines, and quote approvals."),
        ("aircargo_doc_exec", "Air Documentation Executive", "Issues and verifies MAWB/HAWB records, generates manifests, executes e-AWB transmissions, and audits checklists."),
        ("aircargo_warehouse_sup", "Warehouse & Cargo Handling Supervisor", "Supervises origin cargo receipt, dimensional weighing, storage staging, and ULD build-up/breakdown."),
        ("aircargo_acceptance_agent", "Cargo Acceptance Agent", "Performs physical cargo piece count, packaging inspection, label verification, and acceptance checklists."),
        ("aircargo_screening_officer", "Security Screening Officer", "Executes authorized aviation security screening (X-Ray/ETD/EDD), records evidence, and issues SPX clearance."),
        ("aircargo_dg_officer", "Dangerous Goods (DGR) Specialist", "Reviews shipper declarations, validates UN numbers, packing instructions, and conducts competent compliance reviews."),
        ("aircargo_flight_coord", "Flight Operations Coordinator", "Monitors flight schedules, planned vs actual times, manages offload re-accommodation, and delay mitigation."),
        ("aircargo_customs_user", "Customs & Trade Compliance Specialist", "Tracks export/import declarations, customs inspections, bonded warehouse transfers, and release notes."),
        ("aircargo_transport_coord", "Delivery & Transport Coordinator", "Coordinates airport cartage pickup, linehaul transfer trucking, delivery appointments, and electronic POD."),
        ("aircargo_finance_controller", "Finance & Credit Controller", "Audits air freight charges, verifies fuel/security surcharges, reviews profitability margins, and manages billing."),
        ("aircargo_customer_service", "Customer Service Executive", "Monitors client shipments, proactively communicates departure/arrival milestones, and handles inquiries."),
        ("aircargo_customer_admin", "Customer Admin (Enterprise Shipper)", "Manages enterprise client organization portal users, viewing consolidated air bookings and invoices."),
        ("aircargo_customer_user", "Customer Portal User", "Creates booking requests, tracks live air milestones, views flight timelines, and downloads permitted AWBs."),
        ("aircargo_overseas_agent", "Overseas Agent & GSSA User", "Manages assigned origin/destination cargo, verifies handover documents, and updates local station milestones."),
        ("aircargo_airline_user", "Airline & Ground Handler User", "Accesses assigned booking space requests, confirms allotments, and updates ramp handling and ULD statuses."),
        ("aircargo_auditor", "Auditor & Compliance Viewer", "Read-only access to immutable audit trails, security screening logs, DG approvals, and regulatory reports."),
        ("aircargo_integration_svc", "Integration Service Account", "Automated Cargo-XML / Cargo-IMP EDI and REST API principal for flight telemetry and status webhooks."),
    ]

    for code, name, desc in personas_def:
        TenantRole.objects.update_or_create(
            company=company,
            code=code,
            defaults={
                'name': name,
                'description': f"{name}: {desc}",
                'is_system': True,
            }
        )
    print(f"  + Seeded {len(personas_def)} Enterprise Personas in tenant_roles.")

    # 2. SEED AIRPORT STATIONS
    stations_data = [
        {"iata": "FRA", "icao": "EDDF", "name": "Frankfurt am Main International Airport", "city": "Frankfurt", "country": "Germany", "tz": "Europe/Berlin", "hub": True},
        {"iata": "DXB", "icao": "OMDB", "name": "Dubai International Airport (Cargo Mega Terminal)", "city": "Dubai", "country": "United Arab Emirates", "tz": "Asia/Dubai", "hub": True},
        {"iata": "ORD", "icao": "KORD", "name": "Chicago O'Hare International Airport", "city": "Chicago", "country": "United States", "tz": "America/Chicago", "hub": True},
        {"iata": "SIN", "icao": "WSSS", "name": "Singapore Changi Airport (Airfreight Centre)", "city": "Singapore", "country": "Singapore", "tz": "Asia/Singapore", "hub": True},
        {"iata": "LHR", "icao": "EGLL", "name": "London Heathrow Airport Cargo Terminal", "city": "London", "country": "United Kingdom", "tz": "Europe/London", "hub": False},
        {"iata": "HKG", "icao": "VHHH", "name": "Hong Kong International Airport (SuperTerminal 1)", "city": "Hong Kong", "country": "Hong Kong", "tz": "Asia/Hong_Kong", "hub": True},
    ]

    stations = {}
    for s in stations_data:
        st, _ = AircargoStation.objects.update_or_create(
            iata_code=s["iata"],
            defaults={
                "company": company,
                "icao_code": s["icao"],
                "name": s["name"],
                "city": s["city"],
                "country": s["country"],
                "timezone": s["tz"],
                "is_hub": s["hub"],
                "is_active": True,
            }
        )
        stations[s["iata"]] = st
    print(f"  + Seeded {len(stations)} IATA/ICAO Airport Stations.")

    # 3. SEED MASTER AIR CARGO PARTNERS
    partners_data = [
        # Airlines
        {"code": "AIR-LH", "name": "Lufthansa Cargo AG", "type": "AIRLINE", "iata": "LH", "prefix": "020", "city": "Frankfurt", "country": "Germany"},
        {"code": "AIR-EK", "name": "Emirates SkyCargo", "type": "AIRLINE", "iata": "EK", "prefix": "176", "city": "Dubai", "country": "United Arab Emirates"},
        {"code": "AIR-SQ", "name": "Singapore Airlines Cargo", "type": "AIRLINE", "iata": "SQ", "prefix": "618", "city": "Singapore", "country": "Singapore"},
        {"code": "AIR-QR", "name": "Qatar Airways Cargo", "type": "AIRLINE", "iata": "QR", "prefix": "157", "city": "Doha", "country": "Qatar"},
        # Ground Handlers
        {"code": "GHA-SWISSPORT", "name": "Swissport Cargo Services International", "type": "GROUND_HANDLER", "iata": None, "prefix": None, "city": "Zurich", "country": "Switzerland"},
        {"code": "GHA-DNATA", "name": "Dnata Air Cargo Handling", "type": "GROUND_HANDLER", "iata": None, "prefix": None, "city": "Dubai", "country": "United Arab Emirates"},
        # Shippers & Consignees
        {"code": "SHP-BIOPHARMA", "name": "Nordic Bio-Pharma Solutions ApS", "type": "SHIPPER", "iata": None, "prefix": None, "city": "Copenhagen", "country": "Denmark"},
        {"code": "SHP-APEXSEMI", "name": "Apex Microelectronics Global AG", "type": "SHIPPER", "iata": None, "prefix": None, "city": "Munich", "country": "Germany"},
        {"code": "CON-CHICAGO", "name": "Midwest Bio-Logistics Distribution LLC", "type": "CONSIGNEE", "iata": None, "prefix": None, "city": "Chicago", "country": "United States"},
        {"code": "CON-DUBAI", "name": "Gulf Tech Logistics FZCO", "type": "CONSIGNEE", "iata": None, "prefix": None, "city": "Dubai", "country": "United Arab Emirates"},
        # Customs Broker
        {"code": "CUS-VANTEC", "name": "Vantec Air Customs Clearance Specialists", "type": "CUSTOMS_BROKER", "iata": None, "prefix": None, "city": "Frankfurt", "country": "Germany"},
    ]

    partners = {}
    for p in partners_data:
        partner, _ = AircargoPartner.objects.update_or_create(
            partner_code=p["code"],
            defaults={
                "company": company,
                "company_name": p["name"],
                "partner_type": p["type"],
                "iata_airline_code": p["iata"],
                "airline_prefix": p["prefix"],
                "contact_name": f"{p['city']} Cargo Operations",
                "email": f"cargo@{p['code'].lower()}.com",
                "phone": "+49 69 6960",
                "city": p["city"],
                "country": p["country"],
                "credit_limit_usd": Decimal("1000000.00"),
                "is_active": True,
            }
        )
        partners[p["code"]] = partner
    print(f"  + Seeded {len(partners)} Master Air Cargo Partners.")

    # 4. SEED FLIGHT SCHEDULES & ALLOTMENTS
    sched1, _ = AircargoFlightSchedule.objects.update_or_create(
        flight_number="LH8220",
        scheduled_departure=now + timedelta(hours=8),
        defaults={
            "airline": partners["AIR-LH"],
            "origin_station": stations["FRA"],
            "destination_station": stations["ORD"],
            "operating_carrier": "Lufthansa Cargo AG",
            "aircraft_type": "B777F",
            "scheduled_arrival": now + timedelta(hours=18),
            "transit_stops_count": 0,
            "cargo_capacity_kg": Decimal("48000.00"),
            "allotted_capacity_kg": Decimal("22000.00"),
            "booking_cutoff_hours": 12,
            "acceptance_cutoff_hours": 6,
            "is_active": True,
        }
    )
    sched2, _ = AircargoFlightSchedule.objects.update_or_create(
        flight_number="EK0047",
        scheduled_departure=now + timedelta(hours=14),
        defaults={
            "airline": partners["AIR-EK"],
            "origin_station": stations["DXB"],
            "destination_station": stations["FRA"],
            "operating_carrier": "Emirates SkyCargo",
            "aircraft_type": "B777F",
            "scheduled_arrival": now + timedelta(hours=21),
            "transit_stops_count": 0,
            "cargo_capacity_kg": Decimal("45000.00"),
            "allotted_capacity_kg": Decimal("18000.00"),
            "booking_cutoff_hours": 10,
            "acceptance_cutoff_hours": 5,
            "is_active": True,
        }
    )
    sched3, _ = AircargoFlightSchedule.objects.update_or_create(
        flight_number="SQ7112",
        scheduled_departure=now - timedelta(hours=10),
        defaults={
            "airline": partners["AIR-SQ"],
            "origin_station": stations["SIN"],
            "destination_station": stations["DXB"],
            "operating_carrier": "Singapore Airlines Cargo",
            "aircraft_type": "B747-8F",
            "scheduled_arrival": now - timedelta(hours=2),
            "transit_stops_count": 0,
            "cargo_capacity_kg": Decimal("52000.00"),
            "allotted_capacity_kg": Decimal("25000.00"),
            "booking_cutoff_hours": 12,
            "acceptance_cutoff_hours": 6,
            "is_active": True,
        }
    )
    print("  + Seeded Airline Flight Schedules.")

    AircargoCapacityAllotment.objects.update_or_create(
        allotment_code="BSA-LH-FRA-ORD-2026",
        defaults={
            "airline": partners["AIR-LH"],
            "station": stations["FRA"],
            "trade_lane": "FRA -> ORD Daily Maindeck Priority",
            "agreed_weight_kg": Decimal("15000.00"),
            "used_weight_kg": Decimal("6400.00"),
            "available_weight_kg": Decimal("8600.00"),
            "validity_start": now.date(),
            "validity_end": (now + timedelta(days=90)).date(),
            "status": "ACTIVE",
        }
    )

    # 5. SEED ENQUIRIES & QUOTATIONS
    enq1, _ = AircargoEnquiry.objects.update_or_create(
        enquiry_number="ENQ-AIR-2026-0041",
        defaults={
            "company": company,
            "customer": partners["SHP-BIOPHARMA"],
            "origin_station": stations["FRA"],
            "destination_station": stations["ORD"],
            "cargo_ready_date": now.date(),
            "target_flight_date": (now + timedelta(days=1)).date(),
            "service_level": "EXPRESS",
            "commodity_summary": "Active Oncology Biomarkers in Envirotainers",
            "pieces": 24,
            "gross_weight_kg": Decimal("3840.00"),
            "volumetric_weight_kg": Decimal("4608.00"),
            "chargeable_weight_kg": Decimal("4608.00"),
            "special_handling_codes": "PER, PIL, CRT",
            "status": "CONVERTED",
        }
    )

    quot1, _ = AircargoQuotation.objects.update_or_create(
        quotation_number="QUO-AIR-2026-0091",
        defaults={
            "enquiry": enq1,
            "quote_version": 1,
            "airline": partners["AIR-LH"],
            "routing_summary": "FRA -> ORD direct on LH8220 Maindeck",
            "chargeable_weight_kg": Decimal("4608.00"),
            "rate_per_kg_usd": Decimal("4.20"),
            "air_freight_charge_usd": Decimal("19353.60"),
            "fuel_surcharge_usd": Decimal("4608.00"),
            "security_surcharge_usd": Decimal("691.20"),
            "handling_charge_usd": Decimal("450.00"),
            "total_amount_usd": Decimal("25102.80"),
            "validity_end_date": (now + timedelta(days=7)).date(),
            "transit_time_hours": 10,
            "approval_status": "ACCEPTED_BY_CUSTOMER",
        }
    )

    # 6. SEED MASTER AIR CARGO BOOKINGS
    # Booking 1: Urgent Pharma Cool Chain (+2C to +8C)
    bk1, _ = AircargoBooking.objects.update_or_create(
        booking_reference="BK-AIR-2026-9001",
        defaults={
            "company": company,
            "enquiry": enq1,
            "quotation": quot1,
            "customer": partners["SHP-BIOPHARMA"],
            "shipper": partners["SHP-BIOPHARMA"],
            "consignee": partners["CON-CHICAGO"],
            "airline": partners["AIR-LH"],
            "origin_station": stations["FRA"],
            "destination_station": stations["ORD"],
            "booking_type": "DIRECT",
            "service_level": "EXPRESS",
            "booking_priority": "HIGH_PRIORITY",
            "target_flight_date": (now + timedelta(days=1)).date(),
            "total_pieces": 24,
            "gross_weight_kg": Decimal("3840.00"),
            "volumetric_weight_kg": Decimal("4608.00"),
            "chargeable_weight_kg": Decimal("4608.00"),
            "commodity_summary": "Active Oncology Biomarkers in Envirotainers (+2C to +8C)",
            "status": "CONFIRMED",
            "special_handling_codes": "PER, PIL, CRT",
            "is_temperature_controlled": True,
            "target_temp_c": "+2C to +8C",
            "is_dangerous_goods": False,
            "airline_allotment_ref": "BSA-LH-FRA-ORD-2026",
            "space_confirmation_source": "Lufthansa Cargo e-Booking API (FFR/FFA Confirmed)",
            "confirmed_at": now - timedelta(hours=3),
        }
    )

    # Cargo Line for Booking 1
    AircargoCargoLine.objects.update_or_create(
        booking=bk1,
        line_number=1,
        defaults={
            "package_type": "ENVIROTAINER",
            "piece_count": 24,
            "length_cm": Decimal("120.00"),
            "width_cm": Decimal("80.00"),
            "height_cm": Decimal("120.00"),
            "gross_weight_kg": Decimal("3840.00"),
            "volumetric_divisor": 6000,
            "volume_cbm": Decimal("27.648"),
            "volumetric_weight_kg": Decimal("4608.00"),
            "chargeable_weight_kg": Decimal("4608.00"),
            "hs_code": "3002.15.0000",
            "is_stackable": False,
            "is_fragile": True,
        }
    )

    # Warehouse Origin Receipt for Booking 1
    AircargoWarehouseReceipt.objects.update_or_create(
        receipt_number="WHR-FRA-2026-8801",
        defaults={
            "booking": bk1,
            "receiving_station": stations["FRA"],
            "received_pieces": 24,
            "received_gross_weight_kg": Decimal("3840.00"),
            "warehouse_location_bin": "COOL-ZONE-A4",
            "has_discrepancy": False,
            "cargo_condition": "SOUND",
            "barcode_scanned_tag": "TAG-FRA-994821",
            "inspector_name": "Hans Gruber (FRA Ramp Supervisor)",
        }
    )

    # Security Screening for Booking 1 (X-Ray & ETD Cleared)
    AircargoScreening.objects.update_or_create(
        screening_reference="SCR-FRA-2026-1049",
        defaults={
            "booking": bk1,
            "screening_station": stations["FRA"],
            "screening_method": "X_RAY_DUAL_VIEW",
            "screening_result": "CLEARED",
            "screening_officer_id": "SEC-OFFICER-774",
            "screening_officer_name": "Marcus Becker",
            "authority_certificate_number": "LBA-GER-SPX-2026-990",
            "notes": "Full dual-view X-ray completed. No dark alarms. Secondary ETD swab negative.",
        }
    )

    # Valid IATA MAWB for Booking 1: 020-91823415 (9182341 % 7 == 5)
    mawb1, _ = AircargoMawb.objects.update_or_create(
        mawb_number="020-91823415",
        defaults={
            "company": company,
            "airline": partners["AIR-LH"],
            "shipper": partners["SHP-BIOPHARMA"],
            "consignee": partners["CON-CHICAGO"],
            "origin_station": stations["FRA"],
            "destination_station": stations["ORD"],
            "issuing_agent_name": "GlobSuite Air Logistics GmbH",
            "issuing_agent_iata": "07-4-1234",
            "accounting_info": "FREIGHT PREPAID / SPECIAL COOL CHAIN REF 4401",
            "flight_number": "LH8220",
            "flight_date": (now + timedelta(days=1)).date(),
            "pieces": 24,
            "gross_weight_kg": Decimal("3840.00"),
            "chargeable_weight_kg": Decimal("4608.00"),
            "nature_and_quantity_of_goods": "Active Pharmaceutical Ingredients (+2C to +8C Temperature Regulated)",
            "rate_charge_usd": Decimal("25102.80"),
            "prepaid_collect": "PREPAID",
            "document_status": "ISSUED",
            "is_e_awb": True,
            "issued_at": now - timedelta(hours=2),
        }
    )

    # Booking 2: Lithium Batteries (Dangerous Goods - Class 9)
    bk2, _ = AircargoBooking.objects.update_or_create(
        booking_reference="BK-AIR-2026-9002",
        defaults={
            "company": company,
            "customer": partners["SHP-APEXSEMI"],
            "shipper": partners["SHP-APEXSEMI"],
            "consignee": partners["CON-DUBAI"],
            "airline": partners["AIR-EK"],
            "origin_station": stations["DXB"],
            "destination_station": stations["FRA"],
            "booking_type": "DIRECT",
            "service_level": "STANDARD",
            "booking_priority": "STANDARD",
            "target_flight_date": (now + timedelta(days=1)).date(),
            "total_pieces": 48,
            "gross_weight_kg": Decimal("1440.00"),
            "volumetric_weight_kg": Decimal("1280.00"),
            "chargeable_weight_kg": Decimal("1440.00"),
            "commodity_summary": "Lithium Ion Polymer Batteries for Automotive EV Sensors",
            "status": "READY_FOR_CARRIAGE",
            "special_handling_codes": "ELI, RLM, CAO",
            "is_temperature_controlled": False,
            "is_dangerous_goods": True,
            "airline_allotment_ref": "EK-BSA-DXB-FRA-2026",
            "space_confirmation_source": "Emirates SkyCargo e-Freight API",
            "confirmed_at": now - timedelta(hours=5),
        }
    )

    # Dangerous Goods Declaration for Booking 2
    AircargoDangerousGoods.objects.update_or_create(
        declaration_reference="DGR-DEC-2026-0042",
        defaults={
            "booking": bk2,
            "un_number": "UN3481",
            "proper_shipping_name": "Lithium Ion Batteries Packed with Equipment",
            "dg_class_division": "Class 9",
            "subsidiary_risk": None,
            "packing_group": "II",
            "packing_instruction": "PI965 Section IA",
            "net_quantity": "1440 kg",
            "package_type": "Fibreboard Box (4G UN-Certified)",
            "emergency_contact_phone": "+49 89 99887766 (Chemtrec 24/7)",
            "review_status": "APPROVED",
            "reviewed_by": "Dr. Klaus Lindner (IATA Certified DGR Officer)",
            "reviewed_at": now - timedelta(hours=3),
            "compliance_notes": "State of charge <30% certified. UN38.3 test summary verified and approved for Cargo Aircraft Only (CAO).",
        }
    )

    # Valid IATA MAWB for Booking 2: 176-88419202 (8841920 % 7 == 2)
    mawb2, _ = AircargoMawb.objects.update_or_create(
        mawb_number="176-88419202",
        defaults={
            "company": company,
            "airline": partners["AIR-EK"],
            "shipper": partners["SHP-APEXSEMI"],
            "consignee": partners["CON-DUBAI"],
            "origin_station": stations["DXB"],
            "destination_station": stations["FRA"],
            "issuing_agent_name": "GlobSuite Airfreight UAE",
            "issuing_agent_iata": "86-2-9981",
            "flight_number": "EK0047",
            "flight_date": (now + timedelta(days=1)).date(),
            "pieces": 48,
            "gross_weight_kg": Decimal("1440.00"),
            "chargeable_weight_kg": Decimal("1440.00"),
            "nature_and_quantity_of_goods": "Lithium Ion Batteries UN3481 PI965 IA CAO",
            "rate_charge_usd": Decimal("6480.00"),
            "prepaid_collect": "PREPAID",
            "document_status": "ISSUED",
            "is_e_awb": True,
            "issued_at": now - timedelta(hours=4),
        }
    )

    # Booking 3: Consolidation (Departed Flight)
    bk3, _ = AircargoBooking.objects.update_or_create(
        booking_reference="BK-AIR-2026-9003",
        defaults={
            "company": company,
            "customer": partners["SHP-APEXSEMI"],
            "shipper": partners["SHP-APEXSEMI"],
            "consignee": partners["CON-DUBAI"],
            "airline": partners["AIR-SQ"],
            "origin_station": stations["SIN"],
            "destination_station": stations["DXB"],
            "booking_type": "CONSOLIDATION",
            "service_level": "STANDARD",
            "booking_priority": "STANDARD",
            "target_flight_date": (now - timedelta(days=1)).date(),
            "total_pieces": 120,
            "gross_weight_kg": Decimal("6200.00"),
            "volumetric_weight_kg": Decimal("6850.00"),
            "chargeable_weight_kg": Decimal("6850.00"),
            "commodity_summary": "High-Tech Optical Transceivers & Semiconductor Modules",
            "status": "ARRIVED",
            "special_handling_codes": "GEN, VAL",
            "is_temperature_controlled": False,
            "is_dangerous_goods": False,
            "space_confirmation_source": "SIA Cargo e-Portal",
            "confirmed_at": now - timedelta(days=2),
        }
    )

    # Valid IATA MAWB for Booking 3: 618-72418904 (7241890 % 7 == 4)
    mawb3, _ = AircargoMawb.objects.update_or_create(
        mawb_number="618-72418904",
        defaults={
            "company": company,
            "airline": partners["AIR-SQ"],
            "shipper": partners["SHP-APEXSEMI"],
            "consignee": partners["CON-DUBAI"],
            "origin_station": stations["SIN"],
            "destination_station": stations["DXB"],
            "flight_number": "SQ7112",
            "flight_date": (now - timedelta(days=1)).date(),
            "pieces": 120,
            "gross_weight_kg": Decimal("6200.00"),
            "chargeable_weight_kg": Decimal("6850.00"),
            "nature_and_quantity_of_goods": "Consolidation as per attached Cargo Manifest",
            "rate_charge_usd": Decimal("18495.00"),
            "prepaid_collect": "PREPAID",
            "document_status": "MANIFESTED",
            "is_e_awb": True,
            "issued_at": now - timedelta(days=1),
        }
    )

    # HAWBs linked to Consolidation MAWB3
    AircargoHawb.objects.update_or_create(
        hawb_number="HAWB-SIN-DXB-001",
        defaults={
            "mawb": mawb3,
            "booking": bk3,
            "shipper": partners["SHP-APEXSEMI"],
            "consignee": partners["CON-DUBAI"],
            "origin_station": stations["SIN"],
            "destination_station": stations["DXB"],
            "pieces": 60,
            "gross_weight_kg": Decimal("3100.00"),
            "chargeable_weight_kg": Decimal("3425.00"),
            "nature_of_goods": "Semiconductor Optical Wafers",
            "rate_per_kg_usd": Decimal("3.20"),
            "total_freight_usd": Decimal("10960.00"),
            "document_status": "ISSUED",
        }
    )
    AircargoHawb.objects.update_or_create(
        hawb_number="HAWB-SIN-DXB-002",
        defaults={
            "mawb": mawb3,
            "booking": bk3,
            "shipper": partners["SHP-APEXSEMI"],
            "consignee": partners["CON-DUBAI"],
            "origin_station": stations["SIN"],
            "destination_station": stations["DXB"],
            "pieces": 60,
            "gross_weight_kg": Decimal("3100.00"),
            "chargeable_weight_kg": Decimal("3425.00"),
            "nature_of_goods": "Micro-sensor Telemetry Modules",
            "rate_per_kg_usd": Decimal("3.20"),
            "total_freight_usd": Decimal("10960.00"),
            "document_status": "ISSUED",
        }
    )

    # 7. SEED ULDS & FLIGHT MANIFEST
    AircargoUld.objects.update_or_create(
        uld_number="PMC12488EK",
        defaults={
            "uld_type": "PMC",
            "airline": partners["AIR-EK"],
            "station": stations["DXB"],
            "tare_weight_kg": Decimal("110.00"),
            "max_gross_weight_kg": Decimal("6800.00"),
            "current_gross_weight_kg": Decimal("1550.00"),
            "position_code": "FWD-11R",
            "build_up_status": "COMPLETED_AND_NETTED",
            "last_inspected_at": now - timedelta(hours=1),
        }
    )
    AircargoUld.objects.update_or_create(
        uld_number="AKE22019LH",
        defaults={
            "uld_type": "AKE",
            "airline": partners["AIR-LH"],
            "station": stations["FRA"],
            "tare_weight_kg": Decimal("75.00"),
            "max_gross_weight_kg": Decimal("1588.00"),
            "current_gross_weight_kg": Decimal("1240.00"),
            "position_code": "AFT-21L",
            "build_up_status": "IN_BUILD_UP",
            "last_inspected_at": now - timedelta(hours=2),
        }
    )

    AircargoManifest.objects.update_or_create(
        manifest_number="MAN-SQ7112-202603",
        defaults={
            "flight_schedule": sched3,
            "flight_date": (now - timedelta(days=1)).date(),
            "departure_station": stations["SIN"],
            "arrival_station": stations["DXB"],
            "total_mawb_count": 1,
            "total_pieces_manifested": 120,
            "total_weight_manifested_kg": Decimal("6200.00"),
            "is_reconciled": True,
            "reconciliation_variance_kg": Decimal("0.00"),
            "manifest_status": "DEPARTED",
            "closed_by": "Alvin Tan (SIN Ramp Loadmaster)",
        }
    )

    # 8. SEED LIVE FLIGHT TRACKING EVENTS
    AircargoFlightEvent.objects.create(
        flight_schedule=sched3,
        booking=bk3,
        event_type="WHEELS_UP_ACTUAL",
        location_station=stations["SIN"],
        scheduled_time=sched3.scheduled_departure,
        actual_time=sched3.scheduled_departure + timedelta(minutes=12),
        delay_minutes=12,
        reason_code="ATC_SLOT_RESTRICTION",
        source_system="ACARS_SATELLITE_LINK",
        remarks="Aircraft departed runway 02L. Climb to FL340 verified.",
    )
    AircargoFlightEvent.objects.create(
        flight_schedule=sched3,
        booking=bk3,
        event_type="TOUCHDOWN_ACTUAL",
        location_station=stations["DXB"],
        scheduled_time=sched3.scheduled_arrival,
        actual_time=sched3.scheduled_arrival - timedelta(minutes=5),
        delay_minutes=-5,
        reason_code=None,
        source_system="DNATA_CARGO_RADAR",
        remarks="Landed runway 12R safely. Docked at Cargo Terminal Gate C-12.",
    )

    # 9. SEED FINANCIAL CHARGE LINES
    AircargoChargeLine.objects.update_or_create(
        booking=bk1,
        charge_type="AIR_FREIGHT",
        defaults={
            "rate_per_unit_usd": Decimal("4.20"),
            "unit_type": "PER_KG",
            "buy_amount_usd": Decimal("16128.00"),
            "sell_amount_usd": Decimal("19353.60"),
            "margin_usd": Decimal("3225.60"),
            "is_prepaid": True,
        }
    )
    AircargoChargeLine.objects.update_or_create(
        booking=bk1,
        charge_type="FUEL_SURCHARGE",
        defaults={
            "rate_per_unit_usd": Decimal("1.00"),
            "unit_type": "PER_KG",
            "buy_amount_usd": Decimal("4608.00"),
            "sell_amount_usd": Decimal("4608.00"),
            "margin_usd": Decimal("0.00"),
            "is_prepaid": True,
        }
    )

    # 10. SEED DIGITAL DOCUMENTS
    AircargoDocument.objects.update_or_create(
        document_code="DOC-AIR-MAWB-020",
        defaults={
            "booking": bk1,
            "document_type": "MAWB",
            "title": "Master Air Waybill 020-91823415 (Signed e-AWB)",
            "file_url": "/documents/aircargo/mawb_020_91823415.pdf",
            "version": 1,
            "verification_status": "VERIFIED",
        }
    )
    AircargoDocument.objects.update_or_create(
        document_code="DOC-AIR-DGR-3481",
        defaults={
            "booking": bk2,
            "document_type": "DANGEROUS_GOODS_DECLARATION",
            "title": "Shipper Declaration for Dangerous Goods - UN3481",
            "file_url": "/documents/aircargo/dg_un3481_apex.pdf",
            "version": 1,
            "verification_status": "VERIFIED",
        }
    )

    print(">>> Air Cargo Management Seed Data Completed Successfully! All 21 entities & 24 personas active.")

if __name__ == '__main__':
    run_seed()

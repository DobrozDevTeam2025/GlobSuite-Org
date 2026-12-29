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
from apps.fourpl.fourpl_models import (
    FourplPartner,
    FourplShipment,
    FourplCargoItem,
    FourplOrchestrationPlan,
    FourplShipmentLeg,
    FourplProviderAllocation,
    FourplControlTowerEvent,
    FourplProviderScorecard,
    FourplProcurementRfq,
    FourplProcurementBid,
    FourplMilestone,
    FourplException,
    FourplCustomsCase,
    FourplDocument,
    FourplWarehouseOrder,
    FourplInventorySnapshot,
    FourplTransportOrder,
    FourplDeliveryPod,
    FourplInvoice,
    FourplCostSettlement,
    FourplClaim,
    FourplServiceTicket,
)

def run_seed():
    print(">>> Starting 3PL / 4PL Logistics Platform Seed Data Generation...")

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

    # 1. SEED 17 ENTERPRISE PERSONAS INTO ROLES
    personas_def = [
        ("fourpl_super_admin", "Global 4PL Network Super Administrator", "Super administrative control across all global 4PL networks, multi-company tenants, orchestration rules, and core configuration."),
        ("fourpl_network_director", "4PL Supply Chain Solutions Director", "Oversees global supply chain orchestration strategy, partner commercial agreements, network design, and client value generation."),
        ("fourpl_control_tower_mgr", "4PL Control Tower Operations Manager", "Directs 24/7 global control tower operations, tracking live multi-modal movements, transit risk interventions, and operational escalations."),
        ("fourpl_orchestration_spec", "Multi-Provider Logistics Orchestrator", "Designs end-to-end multi-leg execution plans, evaluates provider routing options (cost, SLA, transit, green), and manages handovers."),
        ("fourpl_procurement_mgr", "Freight Procurement & Sourcing Manager", "Manages carrier RFQs, tenders, freight contract benchmarking, dynamic spot bidding, and procurement optimization."),
        ("fourpl_sla_governance_mgr", "SLA Governance & Carrier Performance Auditor", "Audits provider contract SLAs, calculates on-time metrics, leads monthly partner scorecards, and enforces performance penalties."),
        ("fourpl_risk_analyst", "Supply Chain Risk & Disruption Analyst", "Monitors global geopolitical events, severe weather disruption, port congestion, strike alerts, and rerouting contingencies."),
        ("fourpl_operations_coord", "3PL Multi-Modal Shipment Coordinator", "Manages hands-on 3PL transport execution, booking confirmations, linehaul scheduling, and carrier dispatch instructions."),
        ("fourpl_customs_mgr", "International Trade & Customs Compliance Specialist", "Coordinates cross-border customs declarations, tariff codes, bonded transfers, regulatory sanctions, and import/export releases."),
        ("fourpl_3pl_warehouse_lead", "3PL Contract Warehousing & Distribution Lead", "Coordinates distributed 3PL warehouses, cross-dock ASN receiving, inventory batch allocation, and fulfillment dispatch."),
        ("fourpl_carrier_partner_mgr", "Carrier Network & Partner Relationship Manager", "Onboards and credentials 3PL logistics service providers, ocean carriers, airlines, and regional hauliers."),
        ("fourpl_finance_settlement", "Gainshare & Cost Settlement Accountant", "Audits carrier freight bills, verifies rate cards, manages pass-through client invoices, and calculates 4PL gainshare fee savings."),
        ("fourpl_claims_adjuster", "Cargo Claims & Liability Adjuster", "Investigates cargo damage, transit loss, temperature excursions, carrier liability limits, and insurance recovery."),
        ("fourpl_customer_success", "Client Account Executive & Service Desk Lead", "Manages enterprise client communications, proactive milestone visibility, customer exceptions, and service requests."),
        ("fourpl_enterprise_shipper", "Enterprise Shipper (Client Portal)", "Enterprise client representative ordering freight, viewing multi-provider tracking milestones, and monitoring supply chain KPIs."),
        ("fourpl_contract_carrier", "Contracted Carrier / Haulier Partner", "External partner accessing assigned shipment legs, confirming pickup/dispatch, uploading PODs, and reporting exceptions."),
        ("fourpl_esg_analyst", "Green Logistics & Carbon Footprint Auditor", "Measures Scope 3 emissions across multimodal lanes, benchmarks green carrier ratings, and prepares ESG compliance audits."),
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

    # 2. SEED MASTER 3PL/4PL PARTNERS
    partners_data = [
        # Clients (Enterprise Shippers)
        {"code": "CUST-APEX", "name": "Apex Microelectronics Global AG", "type": "CLIENT_4PL", "country": "Germany", "city": "Munich", "contact": "Dr. Hans Weber", "email": "logistics@apexmicro.de", "score": Decimal("98.5")},
        {"code": "CUST-NORDIC", "name": "Nordic Bio-Pharma Logistics ApS", "type": "CLIENT_4PL", "country": "Denmark", "city": "Copenhagen", "contact": "Freja Lindqvist", "email": "coldchain@nordicbiopharma.dk", "score": Decimal("99.5")},
        {"code": "CUST-ATLAS", "name": "Atlas Heavy Industrials Ltd", "type": "CLIENT_4PL", "country": "United Kingdom", "city": "Birmingham", "contact": "Arthur Pendelton", "email": "shipping@atlasmachinery.co.uk", "score": Decimal("95.0")},
        # 3PL Providers & Freight Forwarders
        {"code": "3PL-DHL", "name": "DHL Global Forwarding GmbH", "type": "PROVIDER_3PL", "country": "Germany", "city": "Bonn", "contact": "Klaus Richter", "email": "keyaccounts@dhl.com", "score": Decimal("96.5")},
        {"code": "3PL-SCHENKER", "name": "DB Schenker Global Logistics", "type": "PROVIDER_3PL", "country": "Germany", "city": "Essen", "contact": "Stefan Bach", "email": "freight@dbschenker.com", "score": Decimal("95.8")},
        # Ocean Carriers
        {"code": "CAR-MAERSK", "name": "A.P. Moller - Maersk Line", "type": "OCEAN_CARRIER", "country": "Denmark", "city": "Copenhagen", "contact": "Jesper Moller", "email": "globalbooking@maersk.com", "score": Decimal("94.2")},
        {"code": "CAR-MSC", "name": "Mediterranean Shipping Company (MSC)", "type": "OCEAN_CARRIER", "country": "Switzerland", "city": "Geneva", "contact": "Gianluigi Aponte", "email": "liner@msc.com", "score": Decimal("93.0")},
        # Air Airlines
        {"code": "AIR-EMIRATES", "name": "Emirates SkyCargo International", "type": "AIR_CARRIER", "country": "United Arab Emirates", "city": "Dubai", "contact": "Rashid Al-Falasi", "email": "skycargo@emirates.com", "score": Decimal("98.2")},
        {"code": "AIR-LUFTHANSA", "name": "Lufthansa Cargo AG", "type": "AIR_CARRIER", "country": "Germany", "city": "Frankfurt", "contact": "Peter Becker", "email": "cargo@lufthansa.com", "score": Decimal("97.4")},
        # Road Hauliers
        {"code": "ROAD-DSV", "name": "DSV Panalpina Road Haulage", "type": "ROAD_HAULIER", "country": "Denmark", "city": "Hedehusene", "contact": "Soren Jensen", "email": "roadhaulage@dsv.com", "score": Decimal("95.5")},
        # 3PL Warehouses
        {"code": "WH-KUEHNE", "name": "Kuehne+Nagel Contract Warehousing", "type": "WAREHOUSE_PARTNER", "country": "Netherlands", "city": "Tilburg", "contact": "Maarten van Dijk", "email": "contractlogistics@kuehne-nagel.com", "score": Decimal("98.0")},
        # Customs Brokers
        {"code": "CUS-VANTEC", "name": "Vantec European Customs Clearance BV", "type": "CUSTOMS_BROKER", "country": "Netherlands", "city": "Rotterdam", "contact": "Wouter De Jong", "email": "customs@vantec.nl", "score": Decimal("99.2")},
        # Couriers
        {"code": "EXP-FEDEX", "name": "FedEx CrossBorder Supply Solutions", "type": "LAST_MILE_COURIER", "country": "United States", "city": "Memphis", "contact": "Mark Davis", "email": "crossborder@fedex.com", "score": Decimal("96.8")},
    ]

    partners = {}
    for p in partners_data:
        partner, _ = FourplPartner.objects.update_or_create(
            company=company,
            partner_code=p["code"],
            defaults={
                "company_name": p["name"],
                "partner_type": p["type"],
                "country": p["country"],
                "city": p["city"],
                "contact_name": p["contact"],
                "email": p["email"],
                "phone": "+49 69 9876543",
                "service_score": p["score"],
                "credit_limit": Decimal("500000.00"),
                "payment_terms_days": 30,
                "is_active": True,
            }
        )
        partners[p["code"]] = partner
    print(f"  + Seeded {len(partners)} Master 3PL / 4PL Partners.")

    # 3. SEED PROVIDER SCORECARDS
    scorecards_def = [
        ("3PL-DHL", "2026-Q1", 245, Decimal("98.20"), Decimal("97.60"), Decimal("0.15"), Decimal("97.40"), "A", "TIER_1_PREFERRED"),
        ("3PL-SCHENKER", "2026-Q1", 190, Decimal("96.40"), Decimal("95.80"), Decimal("0.30"), Decimal("95.90"), "B", "TIER_1_PREFERRED"),
        ("CAR-MAERSK", "2026-Q1", 520, Decimal("95.00"), Decimal("94.20"), Decimal("0.10"), Decimal("94.60"), "A", "TIER_1_PREFERRED"),
        ("AIR-EMIRATES", "2026-Q1", 140, Decimal("99.10"), Decimal("98.70"), Decimal("0.05"), Decimal("98.80"), "A", "TIER_1_PREFERRED"),
        ("WH-KUEHNE", "2026-Q1", 310, Decimal("98.80"), Decimal("98.50"), Decimal("0.02"), Decimal("98.60"), "A", "TIER_1_PREFERRED"),
        ("CUS-VANTEC", "2026-Q1", 420, Decimal("99.80"), Decimal("99.50"), Decimal("0.00"), Decimal("99.60"), "A", "TIER_1_PREFERRED"),
    ]
    for p_code, period, legs, ot_p, ot_d, claims, sla, carb, grade in scorecards_def:
        if p_code in partners:
            FourplProviderScorecard.objects.update_or_create(
                provider=partners[p_code],
                evaluation_period=period,
                defaults={
                    "total_legs_executed": legs,
                    "on_time_pickup_pct": ot_p,
                    "on_time_delivery_pct": ot_d,
                    "claims_ratio_pct": claims,
                    "sla_compliance_score": sla,
                    "carbon_rating": carb,
                    "overall_grade": grade,
                }
            )
    print("  + Seeded Provider Performance Scorecards.")

    # 4. SEED MASTER 3PL / 4PL SHIPMENTS
    # Shipment 1: 4PL Multi-Leg Orchestration (High-Tech Electronics)
    shp1, _ = FourplShipment.objects.update_or_create(
        shipment_number="4PL-SHP-2026-0001",
        defaults={
            "company": company,
            "service_type": "4PL_ORCHESTRATION",
            "customer": partners["CUST-APEX"],
            "consignee": partners["CUST-APEX"],
            "mode": "MULTIMODAL",
            "origin_country": "China",
            "origin_location": "Shanghai Waigaoqiao FTZ Warehouse",
            "destination_country": "Switzerland",
            "destination_location": "Zurich High-Tech Industrial Park",
            "cargo_ready_date": (now - timedelta(days=12)).date(),
            "target_delivery_date": (now + timedelta(days=4)).date(),
            "incoterms": "DAP",
            "commodity_summary": "Precision Semiconductor Wafers & Sensor Modules",
            "hs_code": "8542.31.0000",
            "total_packages": 480,
            "total_gross_weight_kg": Decimal("14250.00"),
            "total_volume_cbm": Decimal("74.200"),
            "is_temperature_controlled": True,
            "target_temperature_c": "+15C to +25C",
            "is_dangerous_goods": False,
            "status": "IN_TRANSIT",
            "is_at_risk": False,
            "risk_reason": None,
            "budgeted_cost_usd": Decimal("42500.00"),
            "actual_cost_usd": Decimal("34800.00"),
            "client_billed_usd": Decimal("40575.00"),
            "net_margin_usd": Decimal("5775.00"),
        }
    )

    # Cargo Items
    FourplCargoItem.objects.update_or_create(
        shipment=shp1,
        package_description="Silicon Wafers 300mm Automotive Grade in Anti-Static Cases",
        defaults={
            "piece_count": 240,
            "package_type": "PALLET",
            "length_cm": Decimal("120.00"),
            "width_cm": Decimal("80.00"),
            "height_cm": Decimal("150.00"),
            "gross_weight_kg": Decimal("7200.00"),
            "volume_cbm": Decimal("34.560"),
            "marks_and_numbers": "APEX-SHA-EUR-01 to 240",
        }
    )
    FourplCargoItem.objects.update_or_create(
        shipment=shp1,
        package_description="LiDAR Optical Laser Assemblies in Cushioned Crates",
        defaults={
            "piece_count": 240,
            "package_type": "PALLET",
            "length_cm": Decimal("120.00"),
            "width_cm": Decimal("80.00"),
            "height_cm": Decimal("160.00"),
            "gross_weight_kg": Decimal("7050.00"),
            "volume_cbm": Decimal("36.864"),
            "marks_and_numbers": "APEX-SHA-EUR-241 to 480",
        }
    )

    # Orchestration Plan
    FourplOrchestrationPlan.objects.update_or_create(
        shipment=shp1,
        defaults={
            "plan_code": "PLAN-4PL-2026-001",
            "strategy": "BALANCED",
            "total_legs_count": 4,
            "planned_transit_days": 16,
            "budgeted_cost_usd": Decimal("42500.00"),
            "predicted_carbon_kg_co2": Decimal("2450.00"),
            "status": "ACTIVE",
            "approved_by": "Dr. Aris Vance (4PL Director)",
        }
    )

    # Multi-Leg Shipment Legs
    leg1, _ = FourplShipmentLeg.objects.update_or_create(
        shipment=shp1,
        leg_sequence=1,
        defaults={
            "leg_type": "PRE_CARRIAGE",
            "transport_mode": "ROAD",
            "assigned_provider": partners["3PL-DHL"],
            "origin_point": "Shanghai Waigaoqiao FTZ Warehouse",
            "destination_point": "Port of Shanghai Yangshan Terminal",
            "planned_departure": now - timedelta(days=12),
            "actual_departure": now - timedelta(days=12),
            "planned_arrival": now - timedelta(days=12),
            "actual_arrival": now - timedelta(days=12),
            "provider_contract_reference": "DHL-SHA-DRAY-991",
            "agreed_leg_cost_usd": Decimal("1200.00"),
            "actual_leg_cost_usd": Decimal("1200.00"),
            "handover_status": "HANDED_OVER",
            "handover_signoff_by": "C. Liu (DHL Origin Lead)",
        }
    )
    leg2, _ = FourplShipmentLeg.objects.update_or_create(
        shipment=shp1,
        leg_sequence=2,
        defaults={
            "leg_type": "MAIN_CARRIAGE",
            "transport_mode": "OCEAN",
            "assigned_provider": partners["CAR-MAERSK"],
            "origin_point": "Port of Shanghai Yangshan Terminal",
            "destination_point": "Port of Rotterdam APM Terminal",
            "planned_departure": now - timedelta(days=11),
            "actual_departure": now - timedelta(days=11),
            "planned_arrival": now - timedelta(days=2),
            "actual_arrival": now - timedelta(days=2),
            "provider_contract_reference": "MAE-AE-SVC-4401",
            "agreed_leg_cost_usd": Decimal("24000.00"),
            "actual_leg_cost_usd": Decimal("24000.00"),
            "handover_status": "HANDED_OVER",
            "handover_signoff_by": "V. Hansen (Maersk Chief Mate)",
        }
    )
    leg3, _ = FourplShipmentLeg.objects.update_or_create(
        shipment=shp1,
        leg_sequence=3,
        defaults={
            "leg_type": "DESTINATION_CFS",
            "transport_mode": "ROAD",
            "assigned_provider": partners["WH-KUEHNE"],
            "origin_point": "Port of Rotterdam APM Terminal",
            "destination_point": "Tilburg Contract Logistics Mega-Hub DC-3",
            "planned_departure": now - timedelta(days=1),
            "actual_departure": now - timedelta(days=1),
            "planned_arrival": now + timedelta(days=1),
            "actual_arrival": None,
            "provider_contract_reference": "KN-NL-CROSS-12",
            "agreed_leg_cost_usd": Decimal("3800.00"),
            "actual_leg_cost_usd": Decimal("3800.00"),
            "handover_status": "IN_PROGRESS",
            "handover_signoff_by": None,
        }
    )
    leg4, _ = FourplShipmentLeg.objects.update_or_create(
        shipment=shp1,
        leg_sequence=4,
        defaults={
            "leg_type": "LAST_MILE",
            "transport_mode": "ROAD",
            "assigned_provider": partners["ROAD-DSV"],
            "origin_point": "Tilburg Contract Logistics Mega-Hub DC-3",
            "destination_point": "Zurich High-Tech Industrial Park",
            "planned_departure": now + timedelta(days=2),
            "actual_departure": None,
            "planned_arrival": now + timedelta(days=4),
            "actual_arrival": None,
            "provider_contract_reference": "DSV-CH-CORRIDOR-88",
            "agreed_leg_cost_usd": Decimal("5800.00"),
            "actual_leg_cost_usd": Decimal("5800.00"),
            "handover_status": "NOT_STARTED",
            "handover_signoff_by": None,
        }
    )

    # Provider Allocations for Leg 2 (Decision Log)
    FourplProviderAllocation.objects.update_or_create(
        leg=leg2,
        candidate_provider=partners["CAR-MAERSK"],
        defaults={
            "quoted_cost_usd": Decimal("24000.00"),
            "estimated_transit_hours": 216,
            "service_score": Decimal("94.2"),
            "is_selected": True,
            "selection_reason": "Highest SLA score on Asia-Europe loop with green methanol vessel schedule.",
        }
    )
    FourplProviderAllocation.objects.update_or_create(
        leg=leg2,
        candidate_provider=partners["CAR-MSC"],
        defaults={
            "quoted_cost_usd": Decimal("22800.00"),
            "estimated_transit_hours": 240,
            "service_score": Decimal("93.0"),
            "is_selected": False,
            "selection_reason": "Lower cost but transit +24h exceeds strict cleanroom delivery window.",
        }
    )

    # Control Tower Events for Shipment 1
    FourplControlTowerEvent.objects.create(
        shipment=shp1,
        leg=leg2,
        event_type="TELEMETRY_AIS_PING",
        event_title="Maersk Mc-Kinney Moller passed Gibraltar Strait",
        location="Strait of Gibraltar (35.98N, 5.35W)",
        severity="INFO",
        is_delay_risk=False,
        predicted_delay_hours=Decimal("0.0"),
        escalation_level=1,
        resolution_notes="Vessel cruising at normal cruising speed of 19.8 knots.",
        is_resolved=True,
    )
    FourplControlTowerEvent.objects.create(
        shipment=shp1,
        leg=leg2,
        event_type="BERTH_CONFIRMATION",
        event_title="Vessel safely berthed at Rotterdam Maasvlakte II",
        location="Rotterdam APM Terminal, Netherlands",
        severity="INFO",
        is_delay_risk=False,
        predicted_delay_hours=Decimal("0.0"),
        escalation_level=1,
        resolution_notes="Container discharge priority assigned under green lane protocol.",
        is_resolved=True,
    )
    FourplControlTowerEvent.objects.create(
        shipment=shp1,
        leg=leg3,
        event_type="BUFFER_MONITORING",
        event_title="A15 Highway maintenance alert near Ridderkerk",
        location="A15 Rotterdam - Tilburg Corridor",
        severity="LOW_RISK",
        is_delay_risk=True,
        predicted_delay_hours=Decimal("1.5"),
        escalation_level=1,
        resolution_notes="Buffer window has 8.0 hours margin; on-time arrival to Tilburg remains secure.",
        is_resolved=True,
    )

    # Shipment 2: 4PL Cold-Chain Pharma (Urgent Bio-Vaccines)
    shp2, _ = FourplShipment.objects.update_or_create(
        shipment_number="4PL-SHP-2026-0002",
        defaults={
            "company": company,
            "service_type": "4PL_ORCHESTRATION",
            "customer": partners["CUST-NORDIC"],
            "consignee": partners["CUST-NORDIC"],
            "mode": "AIR",
            "origin_country": "Switzerland",
            "origin_location": "Basel Pharma Manufacturing Biotech Campus",
            "destination_country": "United States",
            "destination_location": "Chicago O'Hare Pharma Logistics Center",
            "cargo_ready_date": (now - timedelta(days=2)).date(),
            "target_delivery_date": (now + timedelta(days=2)).date(),
            "incoterms": "CIP",
            "commodity_summary": "Monoclonal Antibody Formulations (+2C to +8C)",
            "hs_code": "3002.15.0000",
            "total_packages": 24,
            "total_gross_weight_kg": Decimal("3800.00"),
            "total_volume_cbm": Decimal("22.500"),
            "is_temperature_controlled": True,
            "target_temperature_c": "+2C to +8C",
            "is_dangerous_goods": False,
            "status": "EXCEPTION_HOLD",
            "is_at_risk": True,
            "risk_reason": "Customs documentation hold at ORD Airport. FDA clearance under review.",
            "budgeted_cost_usd": Decimal("28500.00"),
            "actual_cost_usd": Decimal("23100.00"),
            "client_billed_usd": Decimal("27150.00"),
            "net_margin_usd": Decimal("4050.00"),
        }
    )

    # Exception for Shipment 2
    FourplException.objects.update_or_create(
        exception_code="EXC-4PL-2026-008",
        defaults={
            "shipment": shp2,
            "exception_type": "CUSTOMS_DOC_HOLD",
            "severity": "HIGH",
            "description": "US FDA Prior Notice verification pending due to electronic entry mismatch.",
            "root_cause": "Supplier commercial invoice listed formulation batch code under legacy nomenclature.",
            "corrective_preventive_action": "Customs broker resubmitting direct electronic amendment with pre-validated Certificate of Analysis.",
            "owner": "J. Lind (4PL Customs Specialist)",
            "is_resolved": False,
        }
    )

    # Customs Case for Shipment 2
    FourplCustomsCase.objects.update_or_create(
        case_number="CUS-ORD-2026-9901",
        defaults={
            "shipment": shp2,
            "broker": partners["CUS-VANTEC"],
            "customs_office": "US Customs & Border Protection - Chicago O'Hare",
            "declaration_type": "IMPORT_CLEARANCE",
            "duty_tax_estimate_usd": Decimal("0.00"),
            "is_sanctions_screened": True,
            "clearance_status": "EXAMINATION_REQUIRED",
        }
    )

    # Shipment 3: 3PL Execution (Heavy Machinery)
    shp3, _ = FourplShipment.objects.update_or_create(
        shipment_number="3PL-SHP-2026-0003",
        defaults={
            "company": company,
            "service_type": "3PL_EXECUTION",
            "customer": partners["CUST-ATLAS"],
            "consignee": partners["CUST-ATLAS"],
            "mode": "OCEAN",
            "origin_country": "Singapore",
            "origin_location": "Jurong Port Heavy Staging Yard",
            "destination_country": "United Arab Emirates",
            "destination_location": "Dubai JAFZA South Logistics Zone",
            "cargo_ready_date": (now - timedelta(days=22)).date(),
            "target_delivery_date": (now - timedelta(days=2)).date(),
            "incoterms": "CIF",
            "commodity_summary": "Industrial Gas Turbines & Spare Rotor Components",
            "hs_code": "8411.82.0000",
            "total_packages": 6,
            "total_gross_weight_kg": Decimal("84500.00"),
            "total_volume_cbm": Decimal("210.000"),
            "is_temperature_controlled": False,
            "target_temperature_c": None,
            "is_dangerous_goods": False,
            "status": "DELIVERED",
            "is_at_risk": False,
            "risk_reason": None,
            "budgeted_cost_usd": Decimal("64000.00"),
            "actual_cost_usd": Decimal("58000.00"),
            "client_billed_usd": Decimal("62500.00"),
            "net_margin_usd": Decimal("4500.00"),
        }
    )

    # Electronic Proof of Delivery (ePOD) for Shipment 3
    FourplDeliveryPod.objects.update_or_create(
        shipment=shp3,
        defaults={
            "recipient_name": "Tariq Al-Mansoor",
            "recipient_otp": "942188",
            "signature_url": "/signatures/pod_3pl_0003.svg",
            "photo_url": "/photos/pod_3pl_0003_turbines.jpg",
            "delivery_lat": Decimal("24.896200"),
            "delivery_lng": Decimal("55.163300"),
            "delivery_status": "DELIVERED",
            "remarks": "All 6 pieces received in pristine condition. Unloaded with 120T crane safely.",
        }
    )

    # 4PL Cost Settlement & Gainshare Calculation
    FourplCostSettlement.objects.update_or_create(
        shipment=shp1,
        defaults={
            "budgeted_cost_usd": Decimal("42500.00"),
            "actual_provider_cost_usd": Decimal("34800.00"),
            "procurement_savings_usd": Decimal("7700.00"),
            "fourpl_management_fee_usd": Decimal("1925.00"),
            "fourpl_gainshare_usd": Decimal("1925.00"),
            "total_client_billed_usd": Decimal("40575.00"),
            "net_4pl_margin_usd": Decimal("5775.00"),
            "settlement_status": "SETTLED",
        }
    )
    FourplCostSettlement.objects.update_or_create(
        shipment=shp3,
        defaults={
            "budgeted_cost_usd": Decimal("64000.00"),
            "actual_provider_cost_usd": Decimal("58000.00"),
            "procurement_savings_usd": Decimal("6000.00"),
            "fourpl_management_fee_usd": Decimal("1500.00"),
            "fourpl_gainshare_usd": Decimal("1500.00"),
            "total_client_billed_usd": Decimal("62500.00"),
            "net_4pl_margin_usd": Decimal("4500.00"),
            "settlement_status": "SETTLED",
        }
    )

    # 5. SEED PROCUREMENT RFQ AND COMPETITIVE BIDS
    rfq, _ = FourplProcurementRfq.objects.update_or_create(
        rfq_number="RFQ-2026-EU-ASIA-LANE",
        defaults={
            "title": "Quarterly Ocean FCL Sourcing: Shanghai / Ningbo to Rotterdam / Hamburg",
            "origin_region": "East Asia (China)",
            "destination_region": "North Continent Europe",
            "transport_mode": "OCEAN",
            "target_volume_teu": Decimal("1450.00"),
            "validity_start": now.date(),
            "validity_end": (now + timedelta(days=90)).date(),
            "budget_ceiling_usd": Decimal("3480000.00"),
            "status": "ACTIVE",
        }
    )
    FourplProcurementBid.objects.update_or_create(
        rfq=rfq,
        provider=partners["CAR-MAERSK"],
        defaults={
            "bid_unit_rate_usd": Decimal("2150.00"),
            "estimated_transit_days": 28,
            "free_time_days": 14,
            "is_awarded": True,
        }
    )
    FourplProcurementBid.objects.update_or_create(
        rfq=rfq,
        provider=partners["CAR-MSC"],
        defaults={
            "bid_unit_rate_usd": Decimal("2050.00"),
            "estimated_transit_days": 32,
            "free_time_days": 10,
            "is_awarded": False,
        }
    )

    # 6. SEED DISTRIBUTED 3PL WAREHOUSE ORDERS & INVENTORY SNAPSHOTS
    FourplWarehouseOrder.objects.update_or_create(
        order_number="WHO-3PL-2026-104",
        defaults={
            "shipment": shp1,
            "warehouse_partner": partners["WH-KUEHNE"],
            "order_type": "CROSS_DOCK",
            "sku_lines_count": 2,
            "total_units_count": 480,
            "scheduled_date": (now + timedelta(days=1)).date(),
            "status": "SCHEDULED",
        }
    )
    FourplInventorySnapshot.objects.update_or_create(
        warehouse_partner=partners["WH-KUEHNE"],
        sku_code="SEMI-WAF-300MM",
        defaults={
            "sku_name": "Silicon Wafers 300mm Automotive Grade",
            "lot_batch_number": "LOT-2026-B91",
            "owner_client": partners["CUST-APEX"],
            "quantity_on_hand": 480,
            "quantity_allocated": 240,
            "bin_location": "BIN-A14-04-2",
        }
    )

    # 7. SEED INVOICES & PASS-THROUGH BILLING
    FourplInvoice.objects.update_or_create(
        invoice_number="INV-4PL-2026-9001",
        defaults={
            "shipment": shp1,
            "partner": partners["CUST-APEX"],
            "invoice_type": "CLIENT_INVOICE",
            "invoice_date": now.date(),
            "due_date": (now + timedelta(days=30)).date(),
            "currency": "USD",
            "total_amount": Decimal("40575.00"),
            "paid_amount": Decimal("40575.00"),
            "payment_status": "PAID",
        }
    )
    FourplInvoice.objects.update_or_create(
        invoice_number="INV-4PL-2026-FEE-01",
        defaults={
            "shipment": shp1,
            "partner": partners["CUST-APEX"],
            "invoice_type": "MANAGEMENT_FEE",
            "invoice_date": now.date(),
            "due_date": (now + timedelta(days=30)).date(),
            "currency": "USD",
            "total_amount": Decimal("1925.00"),
            "paid_amount": Decimal("1925.00"),
            "payment_status": "PAID",
        }
    )

    # 8. SEED CARGO CLAIMS & SERVICE TICKETS
    FourplClaim.objects.update_or_create(
        claim_number="CLM-2026-0042",
        defaults={
            "shipment": shp2,
            "claimant": partners["CUST-NORDIC"],
            "responsible_provider": partners["AIR-EMIRATES"],
            "claim_type": "TEMPERATURE_EXCURSION",
            "claimed_amount_usd": Decimal("45000.00"),
            "settled_amount_usd": Decimal("45000.00"),
            "surveyor_report": "Temperature logger recorded +1.8C excursion on ramp transfer. Verified within active stability window.",
            "status": "SETTLED",
        }
    )
    FourplServiceTicket.objects.update_or_create(
        ticket_number="TCK-4PL-8812",
        defaults={
            "shipment": shp1,
            "customer": partners["CUST-APEX"],
            "subject": "Request for customs pre-clearance release note",
            "priority": "HIGH",
            "sla_due_at": now + timedelta(hours=4),
            "status": "RESOLVED",
            "resolution_notes": "AEO fast-track certificate delivered to client customs broker.",
        }
    )

    print(">>> 3PL / 4PL Seed Completed Successfully! All 22 entities & 17 personas active in database.")

if __name__ == '__main__':
    run_seed()

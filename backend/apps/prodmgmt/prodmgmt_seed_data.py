import os
import sys
from decimal import Decimal

backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.companies.models import Company
from apps.prodmgmt.prodmgmt_models import (
    ProdmgmtCategory,
    ProdmgmtLogicalGroup,
    ProdmgmtProduct,
    ProdmgmtModule,
    ProdmgmtAllocation,
)

def run_seed():
    print(">>> Starting International Standardized Product Management Seeding...")

    # 1. HIERARCHICAL INTERNATIONAL CATEGORIES
    categories_def = [
        # Parent 1: Transport & Physical Execution
        {
            "code": "CAT_TRANSPORT",
            "name": "Transport & Physical Execution",
            "unspsc": "78101800",
            "gs1": "10000214",
            "icon": "Truck",
            "description": "Road freight dispatch, multimodal transport, commercial fleet telematics, and last-mile urban logistics.",
            "sort": 10,
            "children": [
                {
                    "code": "SUB_TMS_MULTIMODAL",
                    "name": "Multi-Modal Transport & Cross-Border Dispatch",
                    "unspsc": "78101801",
                    "gs1": "10000215",
                    "icon": "Navigation",
                    "description": "Multi-stop route planning, multimodal consolidation, carrier dispatch, and cross-border transport.",
                    "sort": 11,
                },
                {
                    "code": "SUB_FMS_FLEET",
                    "name": "Commercial Fleet Management & Telematics",
                    "unspsc": "78101802",
                    "gs1": "10000216",
                    "icon": "Layers",
                    "description": "Asset lifecycle, driver workforce management, vehicle telematics, fuel management, and workshop maintenance.",
                    "sort": 12,
                },
                {
                    "code": "SUB_DMS_LASTMILE",
                    "name": "Last-Mile Delivery & Urban Logistics",
                    "unspsc": "78101803",
                    "gs1": "10000217",
                    "icon": "Send",
                    "description": "Dynamic route dispatch, driver mobile app, proof of delivery (ePOD), customer SMS alerts, and reverse returns.",
                    "sort": 13,
                },
            ]
        },
        # Parent 2: Global Freight, Air & Maritime
        {
            "code": "CAT_FREIGHT_GLOBAL",
            "name": "Global Freight, Air & Maritime",
            "unspsc": "78141500",
            "gs1": "10000220",
            "icon": "Plane",
            "description": "International air freight, ocean forwarding FCL/LCL, and marine port terminal operating infrastructure.",
            "sort": 20,
            "children": [
                {
                    "code": "SUB_FREIGHT_FWD",
                    "name": "International Freight Forwarding & Consolidation",
                    "unspsc": "78141501",
                    "gs1": "10000221",
                    "icon": "Ship",
                    "description": "End-to-end freight lifecycle from quotation through booking, ocean bills of lading, and margin control.",
                    "sort": 21,
                },
                {
                    "code": "SUB_AIR_CARGO",
                    "name": "Air Cargo Operations & Airline Capacity",
                    "unspsc": "78141502",
                    "gs1": "10000222",
                    "icon": "Plane",
                    "description": "IATA Modulo-7 MAWB issuance, Block Space Agreements (BSA), aviation security SPX/SCO screening, and ULD build-up.",
                    "sort": 22,
                },
                {
                    "code": "SUB_TOS_MARITIME",
                    "name": "Maritime, Port & Terminal Operating Systems",
                    "unspsc": "78141503",
                    "gs1": "10000223",
                    "icon": "Anchor",
                    "description": "Container yard management, quay crane dispatch, vessel stowage planning, and port gate automation.",
                    "sort": 23,
                },
            ]
        },
        # Parent 3: Warehousing, Distribution & Inventory
        {
            "code": "CAT_WAREHOUSING",
            "name": "Warehousing, Distribution & Inventory",
            "unspsc": "78131800",
            "gs1": "10000230",
            "icon": "Warehouse",
            "description": "Warehouse management, inventory accuracy, bonded storage, temperature monitoring, and high-velocity fulfillment.",
            "sort": 30,
            "children": [
                {
                    "code": "SUB_WMS_OPERATIONS",
                    "name": "Warehouse Management & RF Picking",
                    "unspsc": "78131801",
                    "gs1": "10000231",
                    "icon": "Boxes",
                    "description": "ASN inbound receiving, directed putaway, FIFO/FEFO matrix, mobile RF barcode scanning, and dock management.",
                    "sort": 31,
                },
                {
                    "code": "SUB_COLD_BONDED",
                    "name": "Cold Chain & Bonded Temperature Staging",
                    "unspsc": "78131802",
                    "gs1": "10000232",
                    "icon": "ShieldCheck",
                    "description": "Temperature-controlled zones, pharmaceutical cold chain, bonded customs storage, and quarantine staging.",
                    "sort": 32,
                },
            ]
        },
        # Parent 4: Supply Chain Orchestration & 3PL/4PL
        {
            "code": "CAT_SUPPLY_CHAIN",
            "name": "Supply Chain Orchestration & Ecosystem",
            "unspsc": "43232800",
            "gs1": "10000240",
            "icon": "GitFork",
            "description": "Multi-provider orchestration, 4PL control tower visibility, freight procurement RFQs, and purchase order tracking.",
            "sort": 40,
            "children": [
                {
                    "code": "SUB_FOURPL_ORCHESTRATION",
                    "name": "3PL & 4PL Logistics Orchestration",
                    "unspsc": "43232801",
                    "gs1": "10000241",
                    "icon": "Compass",
                    "description": "End-to-end supply chain control tower, multi-carrier governance, SLA scorecards, and procurement bidding.",
                    "sort": 41,
                },
                {
                    "code": "SUB_OMS_ORDERS",
                    "name": "Order Management & Vendor Fulfilment",
                    "unspsc": "43232802",
                    "gs1": "10000242",
                    "icon": "Package",
                    "description": "Omnichannel purchase orders, vendor allocation, inventory allocation rules, and fulfilment tracking.",
                    "sort": 42,
                },
            ]
        },
        # Parent 5: Trade Compliance, Customs & Financial Settlement
        {
            "code": "CAT_COMPLIANCE_FINANCE",
            "name": "Trade Compliance, Customs & Financial Settlement",
            "unspsc": "84111500",
            "gs1": "10000250",
            "icon": "Receipt",
            "description": "Automated customs clearance, Bill of Entry (BOE) filing, freight billing, multi-currency accounting, and margins.",
            "sort": 50,
            "children": [
                {
                    "code": "SUB_CUSTOMS_CLEARANCE",
                    "name": "Customs Clearance & Cross-Border Compliance",
                    "unspsc": "84111501",
                    "gs1": "10000251",
                    "icon": "FileCheck2",
                    "description": "Electronic BOE submission, HS code classification, automated duty & tax calculation, and trade certificates.",
                    "sort": 51,
                },
                {
                    "code": "SUB_BILLING_FINANCE",
                    "name": "Logistics Freight Billing, Rating & Settlement",
                    "unspsc": "84111502",
                    "gs1": "10000252",
                    "icon": "DollarSign",
                    "description": "Multi-currency invoice generation, automated rating engine, surcharge audits, and carrier freight audit & pay.",
                    "sort": 52,
                },
            ]
        },
        # Parent 6: Digital Ecosystem, Portals & AI Intelligence
        {
            "code": "CAT_TECH_PORTALS",
            "name": "Digital Ecosystem, Portals & AI Intelligence",
            "unspsc": "43232600",
            "gs1": "10000260",
            "icon": "Cpu",
            "description": "Customer self-service portals, supplier tracking network, AI logistics copilot, and IoT sensor telemetry.",
            "sort": 60,
            "children": [
                {
                    "code": "SUB_PORTALS_COLLAB",
                    "name": "Shipper, Carrier & Customer Collaboration Portals",
                    "unspsc": "43232601",
                    "gs1": "10000261",
                    "icon": "Globe",
                    "description": "Branded customer tracking portal, carrier dispatch portal, and automated booking submission.",
                    "sort": 61,
                },
                {
                    "code": "SUB_AI_IOT_ANALYTICS",
                    "name": "AI Optimization, Predictive Analytics & IoT",
                    "unspsc": "43232602",
                    "gs1": "10000262",
                    "icon": "Cpu",
                    "description": "Machine learning ETA prediction, route optimization, automated anomaly detection, and sensor telematics.",
                    "sort": 62,
                },
            ]
        },
    ]

    category_map = {}

    for pdef in categories_def:
        parent_cat, _ = ProdmgmtCategory.objects.update_or_create(
            code=pdef["code"],
            defaults={
                "name": pdef["name"],
                "unspsc_code": pdef["unspsc"],
                "gs1_gpc_brick": pdef["gs1"],
                "icon_name": pdef["icon"],
                "description": pdef["description"],
                "sort_order": pdef["sort"],
                "parent": None,
                "is_active": True,
            }
        )
        category_map[pdef["code"]] = parent_cat

        for cdef in pdef.get("children", []):
            child_cat, _ = ProdmgmtCategory.objects.update_or_create(
                code=cdef["code"],
                defaults={
                    "name": cdef["name"],
                    "unspsc_code": cdef["unspsc"],
                    "gs1_gpc_brick": cdef["gs1"],
                    "icon_name": cdef["icon"],
                    "description": cdef["description"],
                    "sort_order": cdef["sort"],
                    "parent": parent_cat,
                    "is_active": True,
                }
            )
            category_map[cdef["code"]] = child_cat

    print(f"  + Seeded {len(category_map)} Hierarchical Categories (Parent & Subcategories).")

    # 2. LOGICAL PRODUCT GROUPS
    groups_def = [
        {
            "code": "CORE_EXECUTION",
            "name": "Physical Execution & Delivery Network",
            "tagline": "Real-time dispatch, fleet telematics and proof of delivery",
            "color": "#167D9A",
            "badge": "Operational Core",
            "icon": "Truck",
            "sort": 10,
        },
        {
            "code": "GLOBAL_MULTIMODAL",
            "name": "Global Multimodal Freight & Air",
            "tagline": "Air freight, ocean forwarding and maritime port terminals",
            "color": "#12304A",
            "badge": "Cross-Border",
            "icon": "Plane",
            "sort": 20,
        },
        {
            "code": "FACILITY_STORAGE",
            "name": "Facility, Yard & Inventory Matrix",
            "tagline": "High-velocity warehousing, cold chain and inventory control",
            "color": "#8E44AD",
            "badge": "Warehouse",
            "icon": "Warehouse",
            "sort": 30,
        },
        {
            "code": "COMPLIANCE_FINANCE",
            "name": "Trade Compliance & Financial Settlement",
            "tagline": "Customs release, rating engine and automated freight billing",
            "color": "#27AE60",
            "badge": "Compliance",
            "icon": "Receipt",
            "sort": 40,
        },
        {
            "code": "ORCHESTRATION_4PL",
            "name": "Enterprise Supply Chain Orchestration",
            "tagline": "Multi-provider 4PL control tower, procurement and order fulfillment",
            "color": "#E67E22",
            "badge": "Orchestration",
            "icon": "Compass",
            "sort": 50,
        },
        {
            "code": "DIGITAL_INNOVATION",
            "name": "Digital Intelligence, IoT & Portals",
            "tagline": "Collaboration portals, AI logistics assistant and sensor telemetry",
            "color": "#2980B9",
            "badge": "Innovation",
            "icon": "Cpu",
            "sort": 60,
        },
    ]

    group_map = {}
    for gdef in groups_def:
        grp, _ = ProdmgmtLogicalGroup.objects.update_or_create(
            code=gdef["code"],
            defaults={
                "name": gdef["name"],
                "tagline": gdef["tagline"],
                "color_hex": gdef["color"],
                "badge_text": gdef["badge"],
                "icon_name": gdef["icon"],
                "sort_order": gdef["sort"],
                "is_active": True,
            }
        )
        group_map[gdef["code"]] = grp

    print(f"  + Seeded {len(group_map)} Logical Product Groups.")

    # 3. STANDARDIZED PRODUCT SUITES & CLEAN MODULES (NO '(MOD-xx)')
    products_def = [
        # 1. TMS
        {
            "code": "TMS",
            "name": "Transport Management System",
            "tagline": "Enterprise Multimodal Dispatch, Fleet Route Optimization & Tracking",
            "cat_code": "SUB_TMS_MULTIMODAL",
            "group_code": "CORE_EXECUTION",
            "version": "2.4.0",
            "tier": "ENTERPRISE",
            "deployment": "MULTI_TENANT_CLOUD",
            "price": Decimal("1850.00"),
            "sla": Decimal("99.98"),
            "icon": "Truck",
            "certifications": ["ISO 27001", "SOC 2 Type II", "GDPR Compliant", "FMCSA Registered"],
            "regions": ["Global", "North America", "EMEA", "APAC", "LATAM"],
            "currencies": ["USD", "EUR", "GBP", "AED", "SGD"],
            "description": "Comprehensive transport execution platform managing multimodal shipments, automated carrier selection, linehaul dispatch, GPS tracking, and delivery milestones.",
            "specs": {
                "Architecture": "Cloud-Native Event-Driven Microservices",
                "Routing Engine": "OpenStreetMap & HERE Logistics Graph",
                "Protocols": "REST APIs, GraphQL, Webhooks, EDI 204/214/210",
                "Throughput": "Up to 50,000 active trip dispatches per hour"
            },
            "modules": [
                ("MULTIMODAL_PLANNING", "Multimodal Route Planning & Optimization", "Automated multi-stop consolidation across road, rail and feeder transport.", True),
                ("CARRIER_DISPATCH", "Carrier Dispatch & Tender Management", "Automated broadcast and waterfall tendering with contract rate benchmarking.", True),
                ("LIVE_GPS_TRACKING", "Live Telematics & Geofence Milestones", "Continuous GPS sensor updates, dwell time tracking, and automated ETA recalculation.", True),
                ("ELECTRONIC_POD", "Electronic Proof of Delivery (ePOD)", "Driver signature capture, barcode parcel scans, and photo exception documentation.", True),
                ("TRANSPORT_FINANCE", "Freight Audit & Rating Settlement", "Automated freight audit, demurrage calculation, and carrier invoicing matching.", False),
            ]
        },
        # 2. FMS
        {
            "code": "FMS",
            "name": "Commercial Fleet Management System",
            "tagline": "Commercial Vehicle Registry, Driver Workforce & Telematics",
            "cat_code": "SUB_FMS_FLEET",
            "group_code": "CORE_EXECUTION",
            "version": "2.3.0",
            "tier": "ENTERPRISE",
            "deployment": "MULTI_TENANT_CLOUD",
            "price": Decimal("1450.00"),
            "sla": Decimal("99.95"),
            "icon": "Layers",
            "certifications": ["ISO 27001", "DOT Compliance", "ELD Mandate Certified", "EU Tachograph Compliant"],
            "regions": ["Global", "North America", "EMEA", "APAC"],
            "currencies": ["USD", "EUR", "GBP", "AED"],
            "description": "International fleet management system covering vehicle assets, driver roster licensing, preventive workshop maintenance, fuel cards, and ELD safety telematics.",
            "specs": {
                "CAN-Bus Integration": "J1939 / OBD-II Telematics Protocol",
                "Tracking Frequency": "10-second high-resolution GPS ping",
                "Maintenance Engine": "Predictive component failure algorithms",
                "Fleet Capacity": "Unrestricted vehicle & trailer asset scaling"
            },
            "modules": [
                ("FLEET_REGISTRY", "Vehicle Asset Registry & Specifications", "Comprehensive vehicle, tractor, trailer, and refrigerated chassis master records.", True),
                ("DRIVER_ROSTER", "Driver Workforce & Licensing Governance", "Driver qualifications, commercial licenses, medical renewals, and duty rosters.", True),
                ("WORKSHOP_MAINTENANCE", "Preventive Maintenance & Workshop Orders", "Scheduled service intervals, breakdown work orders, and spare parts inventory.", True),
                ("FUEL_EV_ENERGY", "Fuel Card & EV Energy Telemetry", "Fuel transaction reconciliation, mileage efficiency, and electric battery telematics.", False),
                ("SAFETY_COMPLIANCE", "Telematics Safety Scoring & ELD Logs", "Harsh braking detection, hours of service (HOS) logs, and driver scorecard audits.", False),
            ]
        },
        # 3. DMS
        {
            "code": "DMS",
            "name": "Delivery Management System",
            "tagline": "Last-Mile Delivery Dispatch, Driver App & Recipient Proof of Delivery",
            "cat_code": "SUB_DMS_LASTMILE",
            "group_code": "CORE_EXECUTION",
            "version": "2.1.0",
            "tier": "PROFESSIONAL",
            "deployment": "MULTI_TENANT_CLOUD",
            "price": Decimal("1100.00"),
            "sla": Decimal("99.95"),
            "icon": "Send",
            "certifications": ["ISO 27001", "SOC 2 Type II", "GDPR Compliant"],
            "regions": ["Global", "North America", "EMEA", "APAC", "LATAM"],
            "currencies": ["USD", "EUR", "GBP", "AED", "INR"],
            "description": "Last-mile delivery execution platform with real-time dynamic route optimization, native driver mobile app, customer SMS tracking links, and cash-on-delivery reconciliation.",
            "specs": {
                "Mobile Support": "React Native iOS & Android with offline sync",
                "Geocoding": "High-precision address geocoding and reverse geocoding",
                "Notification SLA": "Sub-second delivery milestone webhooks"
            },
            "modules": [
                ("DYNAMIC_DISPATCH", "Dynamic Dispatch & Route Sequencing", "Automated AI delivery sequencing considering vehicle capacity and time windows.", True),
                ("DRIVER_MOBILE", "Driver Mobile Execution App", "Turn-by-turn navigation, barcode scanning, recipient calling, and offline mode.", True),
                ("EPOD_SIGNATURE", "Proof of Delivery (ePOD) & Signature Capture", "Customer digital signature, GPS timestamp verification, and parcel photo capture.", True),
                ("COD_RECONCILIATION", "Cash on Delivery (COD) Financial Settlement", "Driver cash collection reconciliation, bank deposit audits, and driver settlement.", False),
                ("REVERSE_LOGISTICS", "Returns & Reverse Logistics Management", "Return parcel authorization, driver pickup verification, and warehouse restaging.", False),
            ]
        },
        # 4. AIR_CARGO
        {
            "code": "AIR_CARGO",
            "name": "Air Cargo Management System",
            "tagline": "IATA Modulo-7 MAWB/HAWB, Allotments, Security Screening & ULD",
            "cat_code": "SUB_AIR_CARGO",
            "group_code": "GLOBAL_MULTIMODAL",
            "version": "2.5.0",
            "tier": "ENTERPRISE",
            "deployment": "MULTI_TENANT_CLOUD",
            "price": Decimal("2400.00"),
            "sla": Decimal("99.99"),
            "icon": "Plane",
            "certifications": ["IATA e-Freight Compliant", "ICAO Annex 17 Security", "ISO 27001", "TSA Approved Screener Protocol"],
            "regions": ["Global", "North America", "EMEA", "APAC", "LATAM"],
            "currencies": ["USD", "EUR", "GBP", "AED", "SGD", "JPY"],
            "description": "End-to-end airfreight operations platform with IATA Modulo-7 check digit validator, Block Space Agreements, aviation security dual-view screening, and ULD aircraft deck load balance.",
            "specs": {
                "Standards": "IATA Cargo-XML, Cargo-IMP (FWB, FHL, FFM, FSA)",
                "Weight Divisor": "Standard IATA 6,000 cm³/kg ratio calculation",
                "Validation Algorithm": "IATA Modulo-7 check digit mathematical enforcement",
                "Messaging": "Direct SITA, ARINC, and Cargo Community System hooks"
            },
            "modules": [
                ("IATA_MAWB_VALIDATOR", "IATA Modulo-7 MAWB & HAWB Engine", "11-digit airwaybill issuance with strict Modulo-7 check digit validator and e-AWB generation.", True),
                ("CAPACITY_BSA", "Airline Flight Schedules & Allotment BSA", "Flight timetables, Block Space Agreements, and cargo acceptance cut-off countdowns.", True),
                ("SECURITY_SCREENING", "Aviation Security Screening Console", "Dual-view X-Ray, ETD swabs, and SPX/SCO security clearance certificates.", True),
                ("DGR_COMPLIANCE", "Dangerous Goods (DGR) Hazmat Review", "UN hazmat database, Packing Group validation, and IATA DGR inspection checklists.", True),
                ("ULD_BUILDUP", "Unit Load Device (ULD) & Deck Load Balancing", "PMC, AKE pallet build-up, lower/main deck position allocation, and deadload manifests.", True),
                ("ACARS_FLIGHT_RADAR", "ACARS Flight Telemetry & Radar Tracker", "Real-time departure (DEP), arrival (ARR), and ATC slot delay telemetry tracking.", False),
            ]
        },
        # 5. FREIGHT
        {
            "code": "FREIGHT",
            "name": "Freight Forwarding & Cargo Management",
            "tagline": "End-to-End International Freight Forwarding, Consolidation & NVOCC",
            "cat_code": "SUB_FREIGHT_FWD",
            "group_code": "GLOBAL_MULTIMODAL",
            "version": "2.3.0",
            "tier": "ENTERPRISE",
            "deployment": "MULTI_TENANT_CLOUD",
            "price": Decimal("1950.00"),
            "sla": Decimal("99.95"),
            "icon": "Ship",
            "certifications": ["FIATA Aligned", "FMC Licensed NVOCC", "ISO 27001", "AEO Compliant"],
            "regions": ["Global", "North America", "EMEA", "APAC"],
            "currencies": ["USD", "EUR", "GBP", "AED", "SGD", "CNY"],
            "description": "Multi-tenant freight forwarding system for international forwarders, NVOCCs, and freight brokers covering RFQs, ocean bill of lading issuance, consolidation, and job profitability.",
            "specs": {
                "Ocean Lines": "Direct EDI integration with major shipping line alliances",
                "Consolidation": "LCL to FCL container stuffing and co-loading engine",
                "Financial Ledger": "Multi-currency job profitability and WIP accruals"
            },
            "modules": [
                ("ENQUIRY_QUOTATION", "Commercial Freight Quotations & RFQs", "Multi-modal tariff pricing with automated FSC, BAF, and origin/destination surcharges.", True),
                ("OCEAN_FORWARDING", "Ocean Freight Operations (FCL & LCL)", "Master & House Bill of Lading, container vessel bookings, and shipping line EDI.", True),
                ("CARGO_CONSOLIDATION", "Container Stuffing & Consolidation", "Cargo dimension stuffing calculations, container load sheets, and co-loader manifests.", True),
                ("JOB_PROFITABILITY", "Job Costing & Profitability Audit", "Real-time buy vs sell freight margin tracking, accruals, and invoice settlement.", False),
            ]
        },
        # 6. WMS
        {
            "code": "WMS",
            "name": "Warehouse Management System",
            "tagline": "Enterprise Multi-Facility Warehouse, FEFO Inventory & Mobile RF",
            "cat_code": "SUB_WMS_OPERATIONS",
            "group_code": "FACILITY_STORAGE",
            "version": "2.4.0",
            "tier": "ENTERPRISE",
            "deployment": "MULTI_TENANT_CLOUD",
            "price": Decimal("1750.00"),
            "sla": Decimal("99.98"),
            "icon": "Warehouse",
            "certifications": ["ISO 9001", "ISO 27001", "GS1 Barcode Standard", "FDA 21 CFR Part 11 Compliant"],
            "regions": ["Global", "North America", "EMEA", "APAC", "LATAM"],
            "currencies": ["USD", "EUR", "GBP", "AED", "SGD"],
            "description": "Comprehensive warehouse management system with Advance Shipment Notice (ASN) receiving, directed putaway, FIFO/FEFO matrix, wave picking, and multi-client 3PL billing.",
            "specs": {
                "Scanner Support": "Zebra, Honeywell, Datalogic Android Barcode Terminals",
                "Inventory Matrix": "Bin-level real-time inventory with lot/serial isolation",
                "Throughput": "100,000 barcode scan transactions per day per facility"
            },
            "modules": [
                ("INBOUND_ASN", "Inbound ASN Receiving & Cross-Docking", "Pre-advise verification, barcode scanning, quarantine staging, and cross-docking.", True),
                ("DIRECTED_PUTAWAY", "Directed Putaway & FEFO Slotting", "Rule-based putaway to optimal bin locations considering item velocity and expiry.", True),
                ("INVENTORY_MATRIX", "Stock Control & Lot/Serial Tracking", "Real-time visibility by warehouse, zone, aisle, rack, shelf, bin, lot, and expiry.", True),
                ("WAVE_PICKING", "Wave Picking, Packing & Dispatch", "Batch picking, cluster picking, packing verification, and shipping label generation.", True),
                ("YARD_DOCK", "Dock Scheduling & Yard Management", "Dock door appointments, trailer staging, yard shuttles, and turn-around tracking.", False),
                ("LOGISTICS_3PL_BILLING", "Multi-Client 3PL Storage Billing", "Automated billing for pallet storage days, inbound handling, and value-added services.", False),
            ]
        },
        # 7. FOURPL
        {
            "code": "FOURPL",
            "name": "3PL / 4PL Logistics Orchestration Platform",
            "tagline": "End-to-End Supply Chain Control Tower, Procurement & Governance",
            "cat_code": "SUB_FOURPL_ORCHESTRATION",
            "group_code": "ORCHESTRATION_4PL",
            "version": "2.2.0",
            "tier": "ENTERPRISE",
            "deployment": "MULTI_TENANT_CLOUD",
            "price": Decimal("2800.00"),
            "sla": Decimal("99.99"),
            "icon": "Compass",
            "certifications": ["ISO 27001", "SOC 2 Type II", "SCOR Framework Compliant"],
            "regions": ["Global", "North America", "EMEA", "APAC"],
            "currencies": ["USD", "EUR", "GBP", "AED", "SGD"],
            "description": "Orchestrates multi-provider international supply chains with unified control tower visibility, provider SLA scorecards, freight procurement, and gainshare analytics.",
            "specs": {
                "Architecture": "Canonical Data Model supporting multi-LSP ingestion",
                "Analytics Engine": "Real-time SLA milestone tracking and predictive risk scoring",
                "Integration": "Universal API connector to 300+ carrier and warehouse systems"
            },
            "modules": [
                ("CONTROL_TOWER", "Supply Chain Control Tower", "Multi-tier end-to-end visibility across ocean, air, road, rail, and warehouse nodes.", True),
                ("PROVIDER_ORCHESTRATION", "Logistics Service Provider (LSP) Orchestration", "Automated order allocation across multi-carrier networks based on cost and SLA.", True),
                ("SCORECARD_GOVERNANCE", "Provider Performance & SLA Scorecards", "On-time delivery tracking, exception benchmarks, and vendor rating governance.", True),
                ("FREIGHT_PROCUREMENT", "Freight Procurement & Spot Bidding", "Automated RFQ tenders, lane auctioning, contract rate benchmarking, and awards.", False),
                ("GAINSHARE_FINANCE", "Pass-Through Billing & Gainshare Auditing", "Target cost variance calculation, customer pass-through billing, and shared savings.", False),
            ]
        },
        # 8. CUSTOMS_TRADE
        {
            "code": "CUSTOMS_TRADE",
            "name": "Customs & Cross-Border Trade Compliance",
            "tagline": "Automated Bill of Entry (BOE), HS Code Tariff & Clearance",
            "cat_code": "SUB_CUSTOMS_CLEARANCE",
            "group_code": "COMPLIANCE_FINANCE",
            "version": "2.2.0",
            "tier": "ENTERPRISE",
            "deployment": "MULTI_TENANT_CLOUD",
            "price": Decimal("1600.00"),
            "sla": Decimal("99.95"),
            "icon": "FileCheck2",
            "certifications": ["WCO SAFE Framework", "AEO Compliant", "Single Window Certified"],
            "regions": ["Global", "North America", "EMEA", "APAC", "GCC"],
            "currencies": ["USD", "EUR", "GBP", "AED", "SAR", "INR"],
            "description": "Cross-border trade compliance system automating customs declaration filing, HS code tariff lookup, duty and tax calculation, and customs milestone release tracking.",
            "specs": {
                "HS Database": "WCO Harmonized System 6-digit & national 8-10 digit tariff codes",
                "Customs Interfaces": "Direct single-window customs gateway messaging",
                "Compliance Checks": "Automated sanctions and denied party screening"
            },
            "modules": [
                ("DECLARATION_FILING", "Bill of Entry (BOE) & Declaration Filing", "Automated import and export customs declarations with document validation.", True),
                ("TARIFF_DUTY_CALC", "HS Code Classification & Duty Calculation", "Automated duty, excise tax, VAT, and preferential trade agreement calculations.", True),
                ("TRADE_DOCUMENTATION", "Digital Trade Documentation Repository", "Certificate of Origin, commercial invoice, packing list, and customs release archiving.", True),
                ("AUDIT_COMPLIANCE", "Trade Regulatory Audit & Inspection Logs", "Customs officer inspection hold tracking, valuation audits, and penalty prevention.", False),
            ]
        },
        # 9. MARITIME_TOS
        {
            "code": "MARITIME_TOS",
            "name": "Terminal Operating System (TOS)",
            "tagline": "Marine Port Terminal, Container Yard & Quay Crane Operations",
            "cat_code": "SUB_TOS_MARITIME",
            "group_code": "GLOBAL_MULTIMODAL",
            "version": "2.1.0",
            "tier": "ENTERPRISE",
            "deployment": "HYBRID_DEDICATED",
            "price": Decimal("3200.00"),
            "sla": Decimal("99.99"),
            "icon": "Anchor",
            "certifications": ["ISPS Code Certified", "ISO 27001", "BAPLIE Stowage Compliant"],
            "regions": ["Global", "Major Deepwater Ports"],
            "currencies": ["USD", "EUR", "AED", "SGD"],
            "description": "Marine container terminal operating system managing quay crane allocation, vessel stowage, yard block stacking, gate appointments, and container tracking.",
            "specs": {
                "Stowage Protocol": "EDIFACT BAPLIE, MOVINS, COPRAR vessel message handling",
                "Yard Optimization": "Dynamic 3D container stacking and rehandle minimizer",
                "Gate Automation": "OCR optical container number reading and weighbridge integration"
            },
            "modules": [
                ("VESSEL_STOWAGE", "Vessel Planning & Quay Crane Allocation", "Vessel bay plan stowage, crane work sequence, and crane productivity tracking.", True),
                ("YARD_STACKING", "Container Yard Block Stacking & Moves", "Optimal container placement, rehandle reduction, and reach stacker dispatch.", True),
                ("GATE_APPOINTMENT", "Terminal Gate Automation & Truck Appointments", "Truck appointment system, OCR container recognition, and weighbridge checks.", True),
                ("EMPTY_CONTAINER", "Empty Container Depot & M&R Staging", "Empty container depot inventory, survey inspections, and maintenance repairs.", False),
            ]
        },
        # 10. BILLING_FINANCE
        {
            "code": "BILLING_FINANCE",
            "name": "Logistics Billing & Financial Settlement",
            "tagline": "Automated Rating Engine, Freight Invoicing & Multi-Currency Ledger",
            "cat_code": "SUB_BILLING_FINANCE",
            "group_code": "COMPLIANCE_FINANCE",
            "version": "2.0.0",
            "tier": "ENTERPRISE",
            "deployment": "MULTI_TENANT_CLOUD",
            "price": Decimal("1350.00"),
            "sla": Decimal("99.95"),
            "icon": "DollarSign",
            "certifications": ["ISO 27001", "SOC 1 / SOC 2", "GAAP / IFRS Aligned"],
            "regions": ["Global", "North America", "EMEA", "APAC"],
            "currencies": ["USD", "EUR", "GBP", "AED", "SGD", "CAD"],
            "description": "International logistics financial management engine providing dynamic customer tariff rating, carrier freight bill auditing, multi-currency invoicing, and commission settlement.",
            "specs": {
                "Rating Engine": "Complex multi-variable tariffs (weight breaks, volumetric, zones)",
                "Currency Conversion": "Real-time European Central Bank (ECB) exchange rates",
                "Accounting ERP": "Bi-directional sync with SAP, Oracle NetSuite, and QuickBooks"
            },
            "modules": [
                ("TARIFF_RATING", "Automated Tariff Rating & Surcharges", "Dynamic rating calculation for base freight, FSC, security, and accessorial fees.", True),
                ("INVOICE_GENERATION", "Multi-Currency Customer Invoicing", "Automated invoice generation, tax breakdown, and electronic delivery (PDF/XML).", True),
                ("CARRIER_FREIGHT_AUDIT", "Carrier Freight Bill Audit & Pay", "Automated 3-way matching between quote, bill of lading, and carrier invoice.", True),
                ("FINANCIAL_ANALYTICS", "Gross Margin & Profitability Yield", "Customer, lane, and commodity profitability reporting and margin trends.", False),
            ]
        },
        # 11. PORTALS_AI
        {
            "code": "PORTALS_AI",
            "name": "Collaboration Portals & AI Intelligence",
            "tagline": "Customer Self-Service, AI Logistics Copilot & Sensor Telematics",
            "cat_code": "SUB_PORTALS_COLLAB",
            "group_code": "DIGITAL_INNOVATION",
            "version": "2.5.0",
            "tier": "ENTERPRISE",
            "deployment": "MULTI_TENANT_CLOUD",
            "price": Decimal("1500.00"),
            "sla": Decimal("99.95"),
            "icon": "Cpu",
            "certifications": ["ISO 27001", "SOC 2 Type II", "Responsible AI Governance"],
            "regions": ["Global", "North America", "EMEA", "APAC"],
            "currencies": ["USD", "EUR", "GBP", "AED"],
            "description": "Digital customer self-service portal, supplier tracking ecosystem, AI-powered predictive ETA forecasting, and IoT sensor telemetry monitoring.",
            "specs": {
                "AI Models": "Predictive ETA and anomaly detection machine learning pipelines",
                "IoT Ingestion": "MQTT / HTTP sensor stream ingestion for temperature and shock",
                "White-labeling": "Custom domain, company logos, and themed brand portals"
            },
            "modules": [
                ("CUSTOMER_PORTAL", "Customer Self-Service Tracking Portal", "White-label shipment tracking, document downloads, and instant quote requests.", True),
                ("SUPPLIER_PORTAL", "Supplier & Vendor Collaboration Portal", "Supplier order confirmation, ready-to-ship notice, and ASN submission.", True),
                ("AI_LOGISTICS_COPILOT", "AI Logistics Assistant & Smart Copilot", "Natural language query interface, anomaly alerts, and routing suggestions.", False),
                ("IOT_TELEMETRY", "IoT Sensor Stream Telematics", "Continuous container temperature, humidity, shock, and tilt sensor monitoring.", False),
            ]
        },
    ]

    total_modules_seeded = 0
    for pdata in products_def:
        cat = category_map.get(pdata["cat_code"])
        grp = group_map.get(pdata["group_code"])

        prod, _ = ProdmgmtProduct.objects.update_or_create(
            code=pdata["code"],
            defaults={
                "name": pdata["name"],
                "tagline": pdata["tagline"],
                "category": cat,
                "logical_group": grp,
                "version": pdata["version"],
                "standard_tier": pdata["tier"],
                "deployment_model": pdata["deployment"],
                "status": "ACTIVE",
                "base_price_monthly_usd": pdata["price"],
                "sla_uptime_pct": pdata["sla"],
                "icon_name": pdata["icon"],
                "compliance_certifications": pdata["certifications"],
                "supported_regions": pdata["regions"],
                "supported_currencies": pdata["currencies"],
                "overview_description": pdata["description"],
                "technical_specifications": pdata["specs"],
                "sort_order": 10,
            }
        )

        # Seed modules
        for idx, (mcode, mname, mdesc, is_core) in enumerate(pdata["modules"]):
            ProdmgmtModule.objects.update_or_create(
                product=prod,
                code=mcode,
                defaults={
                    "name": mname,
                    "description": mdesc,
                    "is_core": is_core,
                    "is_license_entitled": True,
                    "entitlement_unit": "USER_SEAT",
                    "sort_order": (idx + 1) * 10,
                    "is_active": True,
                }
            )
            total_modules_seeded += 1

    print(f"  + Seeded {len(products_def)} Standardized Products.")
    print(f"  + Seeded {total_modules_seeded} Clean Modules (strictly without '(MOD-xx)').")

    # 4. SEED SAMPLE ENTERPRISE LICENSE ALLOCATIONS
    companies = list(Company.objects.filter(is_deleted=False)[:2])
    if companies:
        hq_company = companies[0]
        dist_company = companies[1] if len(companies) > 1 else companies[0]

        for pcode in ["TMS", "WMS", "AIR_CARGO", "FREIGHT"]:
            p = ProdmgmtProduct.objects.filter(code=pcode).first()
            if p:
                mod_codes = list(p.modules.filter(is_core=True).values_list('code', flat=True))
                ProdmgmtAllocation.objects.update_or_create(
                    allocator_company=hq_company,
                    recipient_company=dist_company,
                    product=p,
                    defaults={
                        "allocated_license_quota": 50,
                        "used_license_quota": 14,
                        "authorized_modules": mod_codes,
                        "can_redistribute": True,
                        "custom_wholesale_price_monthly": p.base_price_monthly_usd * Decimal("0.85"),
                        "status": "ACTIVE",
                    }
                )
        print("  + Seeded Sample Enterprise Product Allocations.")

    print(">>> International Standardized Product Management Seeding COMPLETED SUCCESSFULLY!")

if __name__ == '__main__':
    run_seed()

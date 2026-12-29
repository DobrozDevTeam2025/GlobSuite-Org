"""
Comprehensive Seeder for:
1. All 70 Logistics Modules grouped under 10 Enterprise Product Suites.
2. Complete Granular RBAC Permissions (70 Modules x View & Manage + Platform Operations).
3. 12 Pre-configured Enterprise Roles with Full Permission Mapping.
4. User-Level Module Assignments for all 20 accounts.
"""

import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.db import transaction
from apps.products.models import Product, ProductModule, ProductAllocation
from apps.roles.models import TenantPermission, TenantRole, TenantRolePermission, TenantUserRole
from apps.accounts.models import PlatformUser
from apps.companies.models import Company

# 70 Logistics Modules Catalog
MODULES_70 = [
    # 1. Transport & Fleet Systems (TMS Suite)
    {"id": 1, "suite": "TMS", "code": "TMS_CORE", "name": "Transport Management System (TMS)", "category": "Transport & Fleet", "is_core": True, "description": "End-to-end transport lifecycle management, route optimization, trip scheduling, and vehicle assignment."},
    {"id": 7, "suite": "TMS", "code": "FLEET_MGMT", "name": "Fleet Management System", "category": "Transport & Fleet", "is_core": False, "description": "Vehicle asset telemetry, fuel tracking, maintenance intervals, tyre lifecycle, and compliance logs."},
    {"id": 8, "suite": "TMS", "code": "DELIVERY_MGMT", "name": "Delivery Management System", "category": "Transport & Fleet", "is_core": False, "description": "Consignment scheduling, delivery window slots, linehaul dispatching, and dynamic rerouting."},
    {"id": 9, "suite": "TMS", "code": "LAST_MILE_APP", "name": "Last-Mile Delivery Application", "category": "Transport & Fleet", "is_core": False, "description": "High-density doorstep delivery orchestration, doorstep time-slot booking, and delivery SLA enforcement."},
    {"id": 19, "suite": "TMS", "code": "ROAD_FREIGHT", "name": "Road Freight Management", "category": "Transport & Fleet", "is_core": False, "description": "Full Truckload (FTL) and Less than Truckload (LTL) linehaul planning, broker rate bidding, and waybill printing."},
    {"id": 20, "suite": "TMS", "code": "MULTIMODAL_TRANSPORT", "name": "Multimodal Transport Management", "category": "Transport & Fleet", "is_core": False, "description": "Integrated Rail-Road-Sea intermodal transport chains, transshipment hubs, and multimodal bills of lading."},
    {"id": 61, "suite": "TMS", "code": "DRIVER_MOBILE_APP", "name": "Driver Mobile Application", "category": "Transport & Fleet", "is_core": False, "description": "Turn-by-turn truck navigation, digital trip sheets, duty logging, and contactless delivery workflows."},
    {"id": 65, "suite": "TMS", "code": "ELECTRONIC_POD", "name": "Electronic Proof of Delivery (ePOD)", "category": "Transport & Fleet", "is_core": False, "description": "Digital recipient signature capture, tamper-proof geo-tagged photos, barcode scanning on delivery."},
    {"id": 70, "suite": "TMS", "code": "IOT_GPS_TRACKING", "name": "IoT & GPS Tracking", "category": "Transport & Fleet", "is_core": False, "description": "Real-time OBD-II telematics, live CAN-bus diagnostics, temperature sensors, and geofence alerts."},

    # 2. Warehouse & Inventory Systems (WMS Suite)
    {"id": 2, "suite": "WMS", "code": "WMS_CORE", "name": "Warehouse Management System (WMS)", "category": "Warehouse & Inventory", "is_core": True, "description": "Multi-zone warehouse topology, bin/aisle slotting, advanced replenishment, and putaway logic."},
    {"id": 37, "suite": "WMS", "code": "INVENTORY_MGMT", "name": "Inventory Management", "category": "Warehouse & Inventory", "is_core": True, "description": "Real-time multi-location SKU stock visibility, reorder thresholds, safety stock, and inventory valuations."},
    {"id": 38, "suite": "WMS", "code": "BATCH_SERIAL_TRACKING", "name": "Batch & Serial Number Tracking", "category": "Warehouse & Inventory", "is_core": False, "description": "Traceability from factory to consumer, lot genealogies, serial quarantine, and recall management."},
    {"id": 39, "suite": "WMS", "code": "FIFO_FEFO_MGMT", "name": "FIFO / FEFO Management", "category": "Warehouse & Inventory", "is_core": False, "description": "Strict First-In-First-Out and First-Expired-First-Out automated picking policies for perishable & pharma goods."},
    {"id": 40, "suite": "WMS", "code": "MULTI_WAREHOUSE_MGMT", "name": "Multi-Warehouse Management", "category": "Warehouse & Inventory", "is_core": False, "description": "Centralized oversight across regional fulfillment hubs, central DC, transit hubs, and mother hubs."},
    {"id": 41, "suite": "WMS", "code": "CROSS_DOCKING", "name": "Cross-Docking Management", "category": "Warehouse & Inventory", "is_core": False, "description": "Zero-storage direct transfer from inbound unloading dock doors directly to outbound delivery trailers."},
    {"id": 42, "suite": "WMS", "code": "PICK_PACK_MGMT", "name": "Pick & Pack Management", "category": "Warehouse & Inventory", "is_core": False, "description": "Zone picking, batch picking, wave generation, cartonization algorithms, and shipping label printing."},
    {"id": 43, "suite": "WMS", "code": "BARCODE_QR_CODE", "name": "Barcode & QR Code Management", "category": "Warehouse & Inventory", "is_core": False, "description": "1D/2D GS1-128 barcode generation, mobile scanning workflows, QR-based pallet identification."},
    {"id": 44, "suite": "WMS", "code": "RFID_TRACKING", "name": "RFID Tracking", "category": "Warehouse & Inventory", "is_core": False, "description": "Ultra-High Frequency (UHF) RFID portal antenna reading, bulk pallet scanning, and asset positioning."},
    {"id": 45, "suite": "WMS", "code": "STOCK_TRANSFER", "name": "Stock Transfer Management", "category": "Warehouse & Inventory", "is_core": False, "description": "Inter-warehouse stock transfer orders (STO), in-transit loss tracking, and destination reconciliation."},
    {"id": 46, "suite": "WMS", "code": "RETURNS_MGMT", "name": "Returns Management", "category": "Warehouse & Inventory", "is_core": False, "description": "Reverse logistics RMA processing, return inspection grading, restock putaway, and vendor return to vendor."},
    {"id": 47, "suite": "WMS", "code": "COLD_CHAIN_MGMT", "name": "Cold Chain Management", "category": "Warehouse & Inventory", "is_core": False, "description": "Continuous cold storage temperature logging (-80C to +25C), excursion alarms, and HACCP compliance."},
    {"id": 62, "suite": "WMS", "code": "WAREHOUSE_MOBILE_APP", "name": "Warehouse Mobile Application", "category": "Warehouse & Inventory", "is_core": False, "description": "Ruggedized Android handheld RF terminal app for receiving, picking, counting, and bin movements."},

    # 3. Freight & Cargo Forwarding (FMS Suite)
    {"id": 3, "suite": "FMS", "code": "FMS_CORE", "name": "Freight Management System (FMS)", "category": "Freight & Maritime", "is_core": True, "description": "Global freight forwarding engine covering carrier contracts, consolidations, master bookings, and billing."},
    {"id": 11, "suite": "FMS", "code": "SHIPPING_LINE_MGMT", "name": "Shipping Line Management", "category": "Freight & Maritime", "is_core": False, "description": "Direct EDI carrier integrations with Maersk, MSC, CMA CGM, slot booking, and demurrage schedules."},
    {"id": 12, "suite": "FMS", "code": "FREIGHT_FORWARDING_MGMT", "name": "Freight Forwarding Management", "category": "Freight & Maritime", "is_core": False, "description": "NVOCC House B/L and Air Waybill generation, co-loading manifests, and agent-to-agent profit splits."},
    {"id": 16, "suite": "FMS", "code": "CARGO_BOOKING", "name": "Cargo Booking Management", "category": "Freight & Maritime", "is_core": False, "description": "Customer online booking intake, capacity allocation checks, space release, and booking confirmations."},
    {"id": 17, "suite": "FMS", "code": "AIR_CARGO", "name": "Air Cargo Management", "category": "Freight & Maritime", "is_core": False, "description": "IATA e-freight, Air Waybill (e-AWB) printing, ULD pallet balancing, and airline status messaging."},
    {"id": 18, "suite": "FMS", "code": "SEA_FREIGHT", "name": "Sea Freight Management", "category": "Freight & Maritime", "is_core": False, "description": "Full Container Load (FCL) and Less Container Load (LCL) buyer's consolidation and vessel scheduling."},
    {"id": 52, "suite": "FMS", "code": "FREIGHT_RATE_MGMT", "name": "Freight Rate Management", "category": "Freight & Maritime", "is_core": False, "description": "Dynamic spot rate tariffs, contract index rates, bunker adjustment factor (BAF), and currency surcharges."},
    {"id": 53, "suite": "FMS", "code": "QUOTATION_MGMT", "name": "Quotation Management", "category": "Freight & Maritime", "is_core": False, "description": "Multi-modal quote builder, instant freight cost estimation, PDF quote export, and customer acceptances."},
    {"id": 63, "suite": "FMS", "code": "LOGISTICS_BOOKING_APP", "name": "Logistics Booking Application", "category": "Freight & Maritime", "is_core": False, "description": "Customer self-service portal to book instant freight shipments, choose transit times, and pay online."},

    # 4. Port, Terminal & Maritime Operations (TOS Suite)
    {"id": 13, "suite": "MARITIME_TOS", "code": "CONTAINER_MGMT", "name": "Container Management System", "category": "Port & Maritime", "is_core": True, "description": "ISO container inventory tracking (20ft, 40ft, High Cube, Reefer), detention & demurrage calculations."},
    {"id": 14, "suite": "MARITIME_TOS", "code": "VESSEL_TRACKING", "name": "Vessel Tracking System", "category": "Port & Maritime", "is_core": False, "description": "AIS satellite & terrestrial vessel live tracking, Estimated Time of Arrival (ETA) calculation, and berth planning."},
    {"id": 21, "suite": "MARITIME_TOS", "code": "PORT_MGMT", "name": "Port Management System", "category": "Port & Maritime", "is_core": False, "description": "Port authority vessel clearance, pilotage, tugboat scheduling, quay allocation, and harbor dues."},
    {"id": 22, "suite": "MARITIME_TOS", "code": "TOS_TERMINAL_OPS", "name": "Terminal Operating System (TOS)", "category": "Port & Maritime", "is_core": True, "description": "Quayside ship-to-shore crane operations, container stowage planning, and automated gate processing."},
    {"id": 23, "suite": "MARITIME_TOS", "code": "CONTAINER_YARD_MGMT", "name": "Container Yard Management", "category": "Port & Maritime", "is_core": False, "description": "Stack optimization, rubber-tyred gantry (RTG) crane movement dispatch, and yard block allocation."},
    {"id": 24, "suite": "MARITIME_TOS", "code": "EMPTY_CONTAINER_MGMT", "name": "Empty Container Management", "category": "Port & Maritime", "is_core": False, "description": "Empty container depot storage, maintenance and repair (M&R) estimates, surveyor grading, and repositioning."},

    # 5. Customs, Cross-Border & Trade Compliance (Customs Suite)
    {"id": 25, "suite": "CUSTOMS_TRADE", "code": "IMPORT_MGMT", "name": "Import Management System", "category": "Customs & Trade", "is_core": True, "description": "Overseas procurement tracking, ocean container deconsolidation, bond filings, and customs clearance."},
    {"id": 26, "suite": "CUSTOMS_TRADE", "code": "EXPORT_MGMT", "name": "Export Management System", "category": "Customs & Trade", "is_core": True, "description": "Outbound export licensing, AES Direct ITN filings, shipper's letter of instruction (SLI), and export manifest."},
    {"id": 27, "suite": "CUSTOMS_TRADE", "code": "CUSTOMS_CLEARANCE", "name": "Customs Clearance Management", "category": "Customs & Trade", "is_core": True, "description": "Direct customs portal integration (Single Window, ICEGATE, CBP ACE), duty assessment, and release orders."},
    {"id": 28, "suite": "CUSTOMS_TRADE", "code": "IMPORT_EXPORT_DOCS", "name": "Import-Export Documentation", "category": "Customs & Trade", "is_core": False, "description": "Automated generation and repository for statutory international trade declarations and compliance dossiers."},
    {"id": 29, "suite": "CUSTOMS_TRADE", "code": "BILL_OF_LADING", "name": "Bill of Lading (BL) Management", "category": "Customs & Trade", "is_core": False, "description": "Master and House Ocean Bill of Lading, Sea Waybill issuance, surrender stamping, and electronic B/L release."},
    {"id": 30, "suite": "CUSTOMS_TRADE", "code": "BILL_OF_ENTRY", "name": "Bill of Entry (BOE) Management", "category": "Customs & Trade", "is_core": False, "description": "Filing of home consumption and warehouse Bill of Entry, EDI assessment verification, and out of charge (OOC)."},
    {"id": 31, "suite": "CUSTOMS_TRADE", "code": "COMMERCIAL_INVOICE", "name": "Commercial Invoice Management", "category": "Customs & Trade", "is_core": False, "description": "Customs-compliant international commercial invoicing with Incoterms 2020 (FOB, CIF, DDP) and currency conversions."},
    {"id": 32, "suite": "CUSTOMS_TRADE", "code": "PACKING_LIST", "name": "Packing List Management", "category": "Customs & Trade", "is_core": False, "description": "Automated gross, net, tare weight aggregation, package dimension tallying, and container stuffing sheets."},
    {"id": 33, "suite": "CUSTOMS_TRADE", "code": "CERTIFICATE_OF_ORIGIN", "name": "Certificate of Origin Management", "category": "Customs & Trade", "is_core": False, "description": "Chamber of Commerce origin certifications, preferential duty trade agreement compliance (FTA, ASEAN, USMCA)."},
    {"id": 34, "suite": "CUSTOMS_TRADE", "code": "HS_CODE_CLASSIFICATION", "name": "HS Code Classification", "category": "Customs & Trade", "is_core": False, "description": "Harmonized System 6-digit to 10-digit tariff code search engine, AI-assisted classification, and ruling database."},
    {"id": 35, "suite": "CUSTOMS_TRADE", "code": "DUTY_TAX_CALCULATION", "name": "Duty & Tax Calculation", "category": "Customs & Trade", "is_core": False, "description": "Real-time calculation of Basic Customs Duty (BCD), IGST/VAT, Anti-Dumping Duty, and Social Welfare Surcharges."},
    {"id": 36, "suite": "CUSTOMS_TRADE", "code": "TRADE_COMPLIANCE", "name": "Trade Compliance Management", "category": "Customs & Trade", "is_core": False, "description": "Denied party screening (OFAC, BIS, UN sanction lists), export control classification (ECCN), and audit trails."},

    # 6. Supply Chain & Order Management (SCM & OMS Suite)
    {"id": 4, "suite": "SCM_OMS", "code": "LMS_CORE", "name": "Logistics Management System (LMS)", "category": "Supply Chain & Orders", "is_core": True, "description": "Comprehensive enterprise logistics orchestration combining warehouse, transport, and distribution networks."},
    {"id": 5, "suite": "SCM_OMS", "code": "SCM_CORE", "name": "Supply Chain Management (SCM)", "category": "Supply Chain & Orders", "is_core": True, "description": "Integrated supply chain planning, procurement forecasting, supplier lead times, and bullwhip dampening."},
    {"id": 6, "suite": "SCM_OMS", "code": "OMS_CORE", "name": "Order Management System (OMS)", "category": "Supply Chain & Orders", "is_core": True, "description": "Omnichannel sales order capture, inventory reservation, order splitting, fulfillment routing, and tracking."},
    {"id": 10, "suite": "SCM_OMS", "code": "3PL_4PL_MGMT", "name": "3PL / 4PL Management System", "category": "Supply Chain & Orders", "is_core": False, "description": "Multi-client 3PL billing, customer tenant separation, contract SLA tracking, and 4PL lead logistics management."},
    {"id": 54, "suite": "SCM_OMS", "code": "PURCHASE_ORDER_MGMT", "name": "Purchase Order Management", "category": "Supply Chain & Orders", "is_core": False, "description": "Purchase requisitions, supplier PO acknowledgments, advance shipping notices (ASN), and 3-way matching."},

    # 7. Logistics Billing & Financial Management (Billing Suite)
    {"id": 48, "suite": "BILLING_FINANCE", "code": "LOGISTICS_BILLING", "name": "Logistics Billing Management", "category": "Billing & Finance", "is_core": True, "description": "Automated freight invoicing, demurrage charges, detention billing, fuel surcharges, and tax line items."},
    {"id": 49, "suite": "BILLING_FINANCE", "code": "FREIGHT_COST_CALC", "name": "Freight Cost Calculation", "category": "Billing & Finance", "is_core": False, "description": "Volumetric weight vs dead weight chargeable calculations, zone matrices, and toll charge pass-throughs."},
    {"id": 50, "suite": "BILLING_FINANCE", "code": "VENDOR_PAYMENT", "name": "Vendor Payment Management", "category": "Billing & Finance", "is_core": False, "description": "Transporter and shipping line freight bill auditing, fuel credit adjustments, and accounts payable approvals."},
    {"id": 51, "suite": "BILLING_FINANCE", "code": "CUSTOMER_PAYMENT", "name": "Customer Payment Management", "category": "Billing & Finance", "is_core": False, "description": "Customer payment gateways (Stripe, Razorpay), credit terms tracking, overdue aging, and automated dunning."},
    {"id": 55, "suite": "BILLING_FINANCE", "code": "ACCOUNTS_FINANCIAL_MGMT", "name": "Accounts & Financial Management", "category": "Billing & Finance", "is_core": False, "description": "Double-entry logistics ledger, chart of accounts, cost center accounting, and bank reconciliations."},
    {"id": 56, "suite": "BILLING_FINANCE", "code": "PROFIT_LOSS_ANALYSIS", "name": "Profit & Loss Analysis", "category": "Billing & Finance", "is_core": False, "description": "Job-level, route-level, customer-level, and branch-level gross margin and EBITDA profitability analysis."},
    {"id": 57, "suite": "BILLING_FINANCE", "code": "MULTI_CURRENCY", "name": "Multi-Currency Management", "category": "Billing & Finance", "is_core": False, "description": "Daily central bank FX rate feeds, multi-currency invoicing, realized/unrealized FX gain-loss calculations."},

    # 8. Collaboration Portals & Tracking (Portals Suite)
    {"id": 15, "suite": "PORTALS_NETWORK", "code": "SHIPMENT_TRACKING_PORTAL", "name": "Shipment Tracking Portal", "category": "Portals & Tracking", "is_core": True, "description": "Public and secure container & consignment tracking with milestone timeline, GPS map, and ETA prediction."},
    {"id": 58, "suite": "PORTALS_NETWORK", "code": "CUSTOMER_SELF_SERVICE_PORTAL", "name": "Customer Self-Service Portal", "category": "Portals & Tracking", "is_core": False, "description": "Shipper self-service order booking, proof of delivery downloads, invoice statements, and dispute raising."},
    {"id": 59, "suite": "PORTALS_NETWORK", "code": "SUPPLIER_PORTAL", "name": "Supplier Portal", "category": "Portals & Tracking", "is_core": False, "description": "Supplier PO confirmation, packing slip generation, dispatch scheduling, and barcoded pallet labeling."},
    {"id": 60, "suite": "PORTALS_NETWORK", "code": "TRANSPORTER_PORTAL", "name": "Transporter Portal", "category": "Portals & Tracking", "is_core": False, "description": "Third-party trucker spot auction bidding, vehicle & driver document upload, and settlement tracking."},
    {"id": 64, "suite": "PORTALS_NETWORK", "code": "REALTIME_SHIPMENT_TRACKING", "name": "Real-Time Shipment Tracking", "category": "Portals & Tracking", "is_core": False, "description": "Live GPS telemetry pings, route deviation detection, temperature threshold breach alerts, and webhooks."},

    # 9. AI, Analytics & Digital Integrations (AI & Integration Suite)
    {"id": 66, "suite": "AI_IOT_INTEGRATION", "code": "AI_LOGISTICS_ASSISTANT", "name": "AI Logistics Assistant", "category": "AI, IoT & Tech", "is_core": False, "description": "Generative AI natural language logistics bot for query resolution, document parsing, and route suggestions."},
    {"id": 67, "suite": "AI_IOT_INTEGRATION", "code": "LOGISTICS_ANALYTICS_BI", "name": "Logistics Analytics & BI Dashboard", "category": "AI, IoT & Tech", "is_core": True, "description": "Executive KPI dashboards, on-time in-full (OTIF) fulfillment rates, carrier performance, and carbon metrics."},
    {"id": 68, "suite": "AI_IOT_INTEGRATION", "code": "API_INTEGRATION_PLATFORM", "name": "API Integration Platform", "category": "AI, IoT & Tech", "is_core": False, "description": "RESTful & GraphQL API gateway, OAuth2 scopes, webhooks, rate limits, and ERP connectors (SAP, NetSuite)."},
    {"id": 69, "suite": "AI_IOT_INTEGRATION", "code": "EDI_INTEGRATION", "name": "EDI Integration", "category": "AI, IoT & Tech", "is_core": False, "description": "ANSI X12 & EDIFACT standard messaging: EDI 204 (Tender), 214 (Status), 210 (Freight Invoice), 304 (B/L)."}
]

# 10 Product Suites
PRODUCT_SUITES = [
    {
        "code": "TMS",
        "name": "Transport & Fleet Management Suite (TMS)",
        "category": "Transport & Fleet",
        "description": "Comprehensive transport logistics, fleet telemetry, route optimization, driver dispatch, and last-mile ePOD delivery.",
        "icon_name": "Truck",
        "version": "2.4.0"
    },
    {
        "code": "WMS",
        "name": "Warehouse & Inventory Management Suite (WMS)",
        "category": "Warehouse & Inventory",
        "description": "Enterprise multi-warehouse automation, batch/serial tracking, FIFO/FEFO picking, RFID, barcode scanning, and cold chain.",
        "icon_name": "Warehouse",
        "version": "2.4.0"
    },
    {
        "code": "FMS",
        "name": "Freight Forwarding & Cargo Suite (FMS)",
        "category": "Freight & Maritime",
        "description": "International multi-modal freight forwarding, air & sea booking, dynamic rate management, and carrier EDI.",
        "icon_name": "Ship",
        "version": "2.3.0"
    },
    {
        "code": "MARITIME_TOS",
        "name": "Maritime, Port & Terminal Operating Suite (TOS)",
        "category": "Port & Maritime",
        "description": "Quayside terminal operating system, vessel tracking, container yard automation, and ISO empty depot management.",
        "icon_name": "Anchor",
        "version": "2.1.0"
    },
    {
        "code": "CUSTOMS_TRADE",
        "name": "Customs, Cross-Border & Trade Compliance Suite",
        "category": "Customs & Trade",
        "description": "Global customs declaration engine, Bill of Entry, Bill of Lading, HS code lookup, duty calculation, and sanctions screening.",
        "icon_name": "FileCheck2",
        "version": "2.2.0"
    },
    {
        "code": "SCM_OMS",
        "name": "Supply Chain, Order & 3PL/4PL Suite (SCM/OMS)",
        "category": "Supply Chain & Orders",
        "description": "End-to-end supply chain planning, omnichannel order orchestration, purchase orders, and 3PL/4PL multi-client logistics.",
        "icon_name": "Network",
        "version": "2.3.0"
    },
    {
        "code": "BILLING_FINANCE",
        "name": "Logistics Billing, Accounts & Financial Suite",
        "category": "Billing & Finance",
        "description": "Automated freight billing, carrier cost auditing, customer receivables, multi-currency accounting, and job-level P&L.",
        "icon_name": "Receipt",
        "version": "2.0.0"
    },
    {
        "code": "PORTALS_NETWORK",
        "name": "Collaboration Portals & Tracking Network",
        "category": "Portals & Tracking",
        "description": "Dedicated customer self-service, supplier ASN scheduling, transporter spot bidding, and live shipment tracking portals.",
        "icon_name": "Globe",
        "version": "2.1.0"
    },
    {
        "code": "AI_IOT_INTEGRATION",
        "name": "AI Assistant, Analytics & Integration Platform",
        "category": "AI, IoT & Tech",
        "description": "Generative AI logistics assistant, executive BI analytics, IoT sensor telematics, enterprise REST API, and EDI gateway.",
        "icon_name": "Cpu",
        "version": "2.5.0"
    }
]

# Standard Enterprise Roles
ENTERPRISE_ROLES = [
    {
        "code": "SUPER_ADMIN",
        "name": "GlobSuite Master Sovereign Admin",
        "description": "Supreme platform authority with unrestricted access to all 70 modules, tenant allocations, and cryptographic licensing.",
        "is_system": True,
        "module_prefixes": ["*"]
    },
    {
        "code": "DISTRIBUTOR_ADMIN",
        "name": "Distributor Network Administrator",
        "description": "Authorized to manage downline distributor branches, quota allocations, customer onboarding, and reseller commissions.",
        "is_system": True,
        "module_prefixes": ["TMS", "WMS", "FMS", "LOGISTICS_BILLING", "REALTIME_SHIPMENT_TRACKING", "QUOTATION_MGMT", "LOGISTICS_ANALYTICS_BI"]
    },
    {
        "code": "TENANT_ADMIN",
        "name": "Enterprise Tenant Root Admin",
        "description": "Full administrative authority over company tenant modules, internal user RBAC roles, and operational configurations.",
        "is_system": True,
        "module_prefixes": ["*"]
    },
    {
        "code": "BRANCH_MANAGER",
        "name": "Regional Branch Operations Manager",
        "description": "Oversees regional depot operations, dispatch schedules, warehouse capacity, branch invoicing, and local driver staff.",
        "is_system": False,
        "module_prefixes": ["TMS_CORE", "WMS_CORE", "INVENTORY_MGMT", "DELIVERY_MGMT", "FLEET_MGMT", "ROAD_FREIGHT", "DRIVER_MOBILE_APP", "ELECTRONIC_POD", "LOGISTICS_BILLING"]
    },
    {
        "code": "FLEET_DISPATCHER",
        "name": "Transport & Fleet Dispatch Specialist",
        "description": "Specialized role for truck route planning, live vehicle GPS tracking, delivery dispatching, and driver communication.",
        "is_system": False,
        "module_prefixes": ["TMS_CORE", "FLEET_MGMT", "DELIVERY_MGMT", "LAST_MILE_APP", "ROAD_FREIGHT", "DRIVER_MOBILE_APP", "ELECTRONIC_POD", "IOT_GPS_TRACKING", "REALTIME_SHIPMENT_TRACKING"]
    },
    {
        "code": "WAREHOUSE_SUPERVISOR",
        "name": "Warehouse & Inventory Head",
        "description": "Manages stock receiving, putaway, wave picking, cycle counting, FIFO/FEFO policies, barcoding, and RF terminals.",
        "is_system": False,
        "module_prefixes": ["WMS_CORE", "INVENTORY_MGMT", "BATCH_SERIAL_TRACKING", "FIFO_FEFO_MGMT", "MULTI_WAREHOUSE_MGMT", "CROSS_DOCKING", "PICK_PACK_MGMT", "BARCODE_QR_CODE", "RFID_TRACKING", "STOCK_TRANSFER", "RETURNS_MGMT", "COLD_CHAIN_MGMT", "WAREHOUSE_MOBILE_APP"]
    },
    {
        "code": "FREIGHT_FORWARDER",
        "name": "International Freight & Cargo Coordinator",
        "description": "Coordinates ocean and air freight bookings, carrier contracts, shipping line schedules, House Bills of Lading, and quotes.",
        "is_system": False,
        "module_prefixes": ["FMS_CORE", "SHIPPING_LINE_MGMT", "FREIGHT_FORWARDING_MGMT", "CARGO_BOOKING", "AIR_CARGO", "SEA_FREIGHT", "FREIGHT_RATE_MGMT", "QUOTATION_MGMT", "LOGISTICS_BOOKING_APP", "BILL_OF_LADING"]
    },
    {
        "code": "CUSTOMS_BROKER",
        "name": "Customs Clearance & Trade Specialist",
        "description": "Handles international customs declarations, Bill of Entry filings, HS code tariff lookup, duty assessment, and trade sanctions.",
        "is_system": False,
        "module_prefixes": ["IMPORT_MGMT", "EXPORT_MGMT", "CUSTOMS_CLEARANCE", "IMPORT_EXPORT_DOCS", "BILL_OF_ENTRY", "COMMERCIAL_INVOICE", "PACKING_LIST", "CERTIFICATE_OF_ORIGIN", "HS_CODE_CLASSIFICATION", "DUTY_TAX_CALCULATION", "TRADE_COMPLIANCE"]
    },
    {
        "code": "FINANCE_CONTROLLER",
        "name": "Logistics Billing & Finance Controller",
        "description": "Audits freight invoices, issues customer bills, manages vendor payouts, analyzes route profitability, and handles multi-currency.",
        "is_system": False,
        "module_prefixes": ["LOGISTICS_BILLING", "FREIGHT_COST_CALC", "VENDOR_PAYMENT", "CUSTOMER_PAYMENT", "FREIGHT_RATE_MGMT", "ACCOUNTS_FINANCIAL_MGMT", "PROFIT_LOSS_ANALYSIS", "MULTI_CURRENCY"]
    },
    {
        "code": "FLEET_DRIVER",
        "name": "Commercial Vehicle Driver",
        "description": "Access limited to Driver Mobile App, assigned delivery tasks, turn-by-turn navigation, and electronic proof of delivery capture.",
        "is_system": False,
        "module_prefixes": ["DRIVER_MOBILE_APP", "ELECTRONIC_POD", "DELIVERY_MGMT", "LAST_MILE_APP", "IOT_GPS_TRACKING"]
    },
    {
        "code": "CUSTOMER_SERVICE",
        "name": "Customer Support & Consignment Specialist",
        "description": "Assists customer shippers with tracking inquiries, booking intake, order modifications, and AI logistics support.",
        "is_system": False,
        "module_prefixes": ["SHIPMENT_TRACKING_PORTAL", "REALTIME_SHIPMENT_TRACKING", "CUSTOMER_SELF_SERVICE_PORTAL", "LOGISTICS_BOOKING_APP", "AI_LOGISTICS_ASSISTANT", "TMS_CORE"]
    },
    {
        "code": "AUDIT_COMPLIANCE",
        "name": "Trade & Security Compliance Auditor",
        "description": "Read-only and audit review authority over security logs, trade compliance dossiers, tamper logs, and analytics.",
        "is_system": False,
        "module_prefixes": ["TRADE_COMPLIANCE", "LOGISTICS_ANALYTICS_BI", "IMPORT_EXPORT_DOCS"]
    }
]


@transaction.atomic
def seed_all():
    print("=" * 80)
    print("SEEDING ALL 70 ENTERPRISE LOGISTICS MODULES & COMPLETE RBAC SYSTEM")
    print("=" * 80)

    # 1. Create Product Suites
    suites_map = {}
    for s_data in PRODUCT_SUITES:
        prod, _ = Product.objects.update_or_create(
            code=s_data["code"],
            defaults={
                "name": s_data["name"],
                "category": s_data["category"],
                "description": s_data["description"],
                "icon_name": s_data["icon_name"],
                "version": s_data["version"],
                "status": "active"
            }
        )
        suites_map[s_data["code"]] = prod
    print(f"✓ Created / Verified {len(suites_map)} Enterprise Product Suites.")

    # 2. Create All 70 Modules
    all_module_codes = []
    created_modules = 0
    for m in MODULES_70:
        suite_prod = suites_map.get(m["suite"])
        if not suite_prod:
            # Fallback to TMS
            suite_prod = suites_map["TMS"]
        
        pm, _ = ProductModule.objects.update_or_create(
            code=m["code"],
            defaults={
                "product": suite_prod,
                "name": m["name"],
                "description": f"[{m['category']}] {m['description']}",
                "is_core": m["is_core"],
                "is_active": True
            }
        )
        all_module_codes.append(m["code"])
        created_modules += 1

    print(f"✓ Created / Verified all {created_modules} Logistics Modules in database.")

    # 3. Create RBAC Permissions for all 70 modules + Platform Ops
    perm_count = 0
    perms_map = {}

    # Platform administrative permissions
    platform_perms = [
        ("platform:super_admin", "Global Super Admin Access", "Platform Operations", "Full sovereign platform administration"),
        ("platform:view_companies", "View Company Registry", "Platform Operations", "View companies across all distribution tiers"),
        ("platform:manage_companies", "Manage Company Registry", "Platform Operations", "Create, edit, suspend or approve companies"),
        ("platform:manage_licenses", "Manage Cryptographic Licenses", "License Authority", "Generate, sign, and revoke Ed25519 licenses"),
        ("platform:manage_subscriptions", "Manage Subscriptions", "Billing & Subscriptions", "Create and modify company subscription tiers"),
        ("platform:view_audit_logs", "View Audit Trails", "Security & Audit", "Inspect immutable compliance audit logs"),
        ("rbac:manage_roles", "Manage RBAC Roles", "Access Control", "Create, edit and delete tenant roles"),
        ("rbac:assign_permissions", "Assign Permissions to Roles", "Access Control", "Attach and detach permissions to roles"),
        ("rbac:manage_child_modules", "Manage Child User Modules", "Access Control", "Super Admin direct module allocation for child users"),
        ("rbac:assign_user_roles", "Assign Roles to Users", "Access Control", "Assign and unassign roles for platform users"),
    ]

    for p_code, p_name, p_cat, p_desc in platform_perms:
        tp, _ = TenantPermission.objects.update_or_create(
            code=p_code,
            defaults={"name": p_name, "category": p_cat, "description": p_desc}
        )
        perms_map[p_code] = tp
        perm_count += 1

    # For each of the 70 modules, create :view and :manage permissions
    for m in MODULES_70:
        base_code = m["code"].lower()
        view_code = f"{base_code}:view"
        manage_code = f"{base_code}:manage"

        tp_view, _ = TenantPermission.objects.update_or_create(
            code=view_code,
            defaults={
                "name": f"View {m['name']}",
                "category": m["category"],
                "description": f"Read and inspect access for {m['name']}."
            }
        )
        perms_map[view_code] = tp_view
        perm_count += 1

        tp_manage, _ = TenantPermission.objects.update_or_create(
            code=manage_code,
            defaults={
                "name": f"Manage {m['name']}",
                "category": m["category"],
                "description": f"Full administrative, creation, update and execution access for {m['name']}."
            }
        )
        perms_map[manage_code] = tp_manage
        perm_count += 1

    print(f"✓ Created / Verified {perm_count} Granular RBAC Permissions.")

    # 4. Create and Map Enterprise Roles
    role_count = 0
    roles_map = {}
    for r_data in ENTERPRISE_ROLES:
        role, _ = TenantRole.objects.update_or_create(
            code=r_data["code"],
            company=None,  # Global standard role template
            defaults={
                "name": r_data["name"],
                "description": r_data["description"],
                "is_system": r_data["is_system"]
            }
        )
        roles_map[r_data["code"]] = role
        role_count += 1

        # Clear existing role-permission bindings to rebuild cleanly
        TenantRolePermission.objects.filter(role=role).delete()

        # Map permissions
        assigned_perms = []
        if "*" in r_data["module_prefixes"]:
            # All permissions
            assigned_perms = list(perms_map.values())
        else:
            for p_code, p_obj in perms_map.items():
                # Check if p_code matches any prefix
                for pref in r_data["module_prefixes"]:
                    pref_clean = pref.lower()
                    if p_code.startswith(pref_clean) or pref_clean in p_code:
                        assigned_perms.append(p_obj)
                        break

        # Bulk create role permissions
        TenantRolePermission.objects.bulk_create([
            TenantRolePermission(role=role, permission=p) for p in set(assigned_perms)
        ])

    print(f"✓ Created / Verified {role_count} Enterprise Roles with RBAC Permission mappings.")

    # 5. Assign Roles & Allowed Modules to All Platform Users
    print("\nAssigning Roles and User-Level Module Access to Users:")
    users = PlatformUser.objects.all()

    # Pre-calculate role bundles
    driver_modules = [m["code"] for m in MODULES_70 if m["category"] in ["Transport & Fleet"] and m["code"] in [
        "DRIVER_MOBILE_APP", "ELECTRONIC_POD", "DELIVERY_MGMT", "LAST_MILE_APP", "IOT_GPS_TRACKING"
    ]]
    dispatcher_modules = [m["code"] for m in MODULES_70 if m["category"] in ["Transport & Fleet", "Portals & Tracking"]]
    warehouse_modules = [m["code"] for m in MODULES_70 if m["category"] in ["Warehouse & Inventory"]]
    customs_modules = [m["code"] for m in MODULES_70 if m["category"] in ["Customs & Trade"]]
    finance_modules = [m["code"] for m in MODULES_70 if m["category"] in ["Billing & Finance"]]
    forwarder_modules = [m["code"] for m in MODULES_70 if m["category"] in ["Freight & Maritime", "Port & Maritime"]]

    for u in users:
        TenantUserRole.objects.filter(user=u).delete()

        if u.is_platform_admin:
            # Super Admin gets all 70 modules explicitly + SUPER_ADMIN role
            u.allowed_modules = all_module_codes
            u.save(update_fields=['allowed_modules'])
            TenantUserRole.objects.create(user=u, role=roles_map["SUPER_ADMIN"])
            print(f"  -> {u.username:<20} [Super Admin] : ALL {len(all_module_codes)} modules enabled.")

        elif "transasia" in u.username:
            # Master Distributor: 45 core distribution & tracking modules
            modules = [m["code"] for m in MODULES_70 if m["category"] in [
                "Transport & Fleet", "Warehouse & Inventory", "Freight & Maritime", "Billing & Finance", "Portals & Tracking", "AI, IoT & Tech"
            ]]
            u.allowed_modules = modules
            u.save(update_fields=['allowed_modules'])
            TenantUserRole.objects.create(user=u, role=roles_map["DISTRIBUTOR_ADMIN"])
            print(f"  -> {u.username:<20} [Distributor] : {len(modules)} modules enabled.")

        elif "bharat" in u.username:
            # Regional Distributor: 35 transport, freight, billing modules
            modules = [m["code"] for m in MODULES_70 if m["category"] in [
                "Transport & Fleet", "Freight & Maritime", "Billing & Finance", "Portals & Tracking"
            ]]
            u.allowed_modules = modules
            u.save(update_fields=['allowed_modules'])
            TenantUserRole.objects.create(user=u, role=roles_map["DISTRIBUTOR_ADMIN"])
            print(f"  -> {u.username:<20} [Distributor] : {len(modules)} modules enabled.")

        elif "apex_admin" in u.username or "nordic_admin" in u.username:
            # Tenant Admins: All 70 enterprise customer modules
            u.allowed_modules = all_module_codes
            u.save(update_fields=['allowed_modules'])
            TenantUserRole.objects.create(user=u, role=roles_map["TENANT_ADMIN"])
            print(f"  -> {u.username:<20} [Tenant Admin] : ALL {len(all_module_codes)} modules enabled.")

        elif "apex_branch_pune" in u.username:
            # Branch manager: TMS, WMS, Delivery, Driver, Invoicing
            modules = list(set(dispatcher_modules + warehouse_modules + finance_modules[:3]))
            u.allowed_modules = modules
            u.save(update_fields=['allowed_modules'])
            TenantUserRole.objects.create(user=u, role=roles_map["BRANCH_MANAGER"])
            print(f"  -> {u.username:<20} [Branch Mgr]   : {len(modules)} modules enabled.")

        elif "apex_fleet_admin" in u.username or "apex_ops_mgr" in u.username:
            # Fleet Ops
            modules = dispatcher_modules
            u.allowed_modules = modules
            u.save(update_fields=['allowed_modules'])
            TenantUserRole.objects.create(user=u, role=roles_map["FLEET_DISPATCHER"])
            print(f"  -> {u.username:<20} [Fleet Ops]    : {len(modules)} modules enabled.")

        elif "apex_dispatcher" in u.username:
            # Dispatcher
            modules = dispatcher_modules
            u.allowed_modules = modules
            u.save(update_fields=['allowed_modules'])
            TenantUserRole.objects.create(user=u, role=roles_map["FLEET_DISPATCHER"])
            print(f"  -> {u.username:<20} [Dispatcher]   : {len(modules)} modules enabled.")

        elif "driver" in u.username:
            # Fleet Driver (Mobile)
            modules = driver_modules
            u.allowed_modules = modules
            u.save(update_fields=['allowed_modules'])
            TenantUserRole.objects.create(user=u, role=roles_map["FLEET_DRIVER"])
            print(f"  -> {u.username:<20} [Driver]       : {len(modules)} modules enabled.")

        elif "nordic_logistics" in u.username:
            # Supply chain, customs, forwarding
            modules = list(set(customs_modules + forwarder_modules))
            u.allowed_modules = modules
            u.save(update_fields=['allowed_modules'])
            TenantUserRole.objects.create(user=u, role=roles_map["FREIGHT_FORWARDER"])
            print(f"  -> {u.username:<20} [SCM/Logistics] : {len(modules)} modules enabled.")

        else:
            # Default child user: core 15 modules
            modules = [m["code"] for m in MODULES_70 if m.get("is_core")]
            u.allowed_modules = modules
            u.save(update_fields=['allowed_modules'])
            TenantUserRole.objects.create(user=u, role=roles_map["CUSTOMER_SERVICE"])
            print(f"  -> {u.username:<20} [Customer Svc] : {len(modules)} modules enabled.")

    print("\n" + "=" * 80)
    print("🎉 ALL 70 MODULES & ENTERPRISE RBAC SYSTEM SEEDED SUCCESSFULLY!")
    print("=" * 80)


if __name__ == "__main__":
    seed_all()


# GlobSuite Enterprise - Logistics Modules & Full RBAC System

## 1. Overview
GlobSuite provides a complete **Enterprise Logistics Ecosystem** alongside a **Full Role-Based Access Control (RBAC) & Child User Module Management Engine**.

Super Admins have sovereign control to configure, enable, or disable any subset of modules for child users, child distributor networks, and customer enterprise tenants.

---

## 2. Complete Logistics Modules Catalog

| Module Code | Module Name | Category | Product Suite | Core / Add-on | Description |
|---|---|---|---|---|---|
| `TMS_CORE` | **Transport Management System (TMS)** | Transport & Fleet | TMS Suite | Core | End-to-end transport lifecycle, route optimization, vehicle assignment |
| `WMS_CORE` | **Warehouse Management System (WMS)** | Warehouse & Inventory | WMS Suite | Core | Multi-zone warehouse topology, bin/aisle slotting, replenishment |
| `FMS_CORE` | **Freight Management System (FMS)** | Freight & Maritime | FMS Suite | Core | Global freight forwarding engine, carrier contracts, master bookings |
| `LMS_CORE` | **Logistics Management System (LMS)** | Supply Chain & Orders | SCM/OMS Suite | Core | Enterprise logistics orchestration combining warehouse, transport, and hubs |
| `SCM_CORE` | **Supply Chain Management (SCM)** | Supply Chain & Orders | SCM/OMS Suite | Core | Integrated supply chain planning, procurement forecasting, supplier lead times |
| `OMS_CORE` | **Order Management System (OMS)** | Supply Chain & Orders | SCM/OMS Suite | Core | Omnichannel sales order capture, inventory reservation, fulfillment routing |
| `FLEET_MGMT` | **Fleet Management System** | Transport & Fleet | TMS Suite | Add-on | Vehicle asset telemetry, fuel tracking, maintenance intervals, tyre lifecycle |
| `DELIVERY_MGMT` | **Delivery Management System** | Transport & Fleet | TMS Suite | Add-on | Consignment scheduling, delivery window slots, linehaul dispatching |
| `LAST_MILE_APP` | **Last-Mile Delivery Application** | Transport & Fleet | TMS Suite | Add-on | High-density doorstep delivery orchestration and SLA enforcement |
| `3PL_4PL_MGMT` | **3PL / 4PL Management System** | Supply Chain & Orders | SCM/OMS Suite | Add-on | Multi-client 3PL billing, customer tenant separation, contract SLAs |
| `SHIPPING_LINE_MGMT` | **Shipping Line Management** | Freight & Maritime | FMS Suite | Add-on | Direct EDI carrier integrations (Maersk, MSC), slot bookings, demurrage |
| `FREIGHT_FORWARDING_MGMT` | **Freight Forwarding Management** | Freight & Maritime | FMS Suite | Add-on | NVOCC House B/L and Air Waybill generation, co-loading manifests |
| `CONTAINER_MGMT` | **Container Management System** | Port & Maritime | Maritime & TOS Suite | Core | ISO container inventory tracking (20ft, 40ft, HC, Reefer), detention |
| `VESSEL_TRACKING` | **Vessel Tracking System** | Port & Maritime | Maritime & TOS Suite | Add-on | AIS satellite & terrestrial vessel live tracking, ETA calculation, berth planning |
| `SHIPMENT_TRACKING_PORTAL` | **Shipment Tracking Portal** | Portals & Tracking | Portals Network | Core | Container & consignment tracking with milestone timeline, GPS map, and ETA |
| `CARGO_BOOKING` | **Cargo Booking Management** | Freight & Maritime | FMS Suite | Add-on | Customer online booking intake, capacity allocation, space release |
| `AIR_CARGO` | **Air Cargo Management** | Freight & Maritime | FMS Suite | Add-on | IATA e-freight, Air Waybill (e-AWB) printing, ULD pallet balancing |
| `SEA_FREIGHT` | **Sea Freight Management** | Freight & Maritime | FMS Suite | Add-on | Full Container Load (FCL) and Less Container Load (LCL) consolidation |
| `ROAD_FREIGHT` | **Road Freight Management** | Transport & Fleet | TMS Suite | Add-on | FTL & LTL linehaul planning, broker rate bidding, waybill printing |
| `MULTIMODAL_TRANSPORT` | **Multimodal Transport Management** | Transport & Fleet | TMS Suite | Add-on | Integrated Rail-Road-Sea intermodal transport chains and multimodal B/L |
| `PORT_MGMT` | **Port Management System** | Port & Maritime | Maritime & TOS Suite | Add-on | Port authority vessel clearance, pilotage, tugboat scheduling, quay allocation |
| `TOS_TERMINAL_OPS` | **Terminal Operating System (TOS)** | Port & Maritime | Maritime & TOS Suite | Core | Quayside ship-to-shore crane operations, container stowage, gate processing |
| `CONTAINER_YARD_MGMT` | **Container Yard Management** | Port & Maritime | Maritime & TOS Suite | Add-on | Stack optimization, RTG crane movement dispatch, yard block allocation |
| `EMPTY_CONTAINER_MGMT` | **Empty Container Management** | Port & Maritime | Maritime & TOS Suite | Add-on | Empty depot storage, maintenance and repair (M&R) estimates, repositioning |
| `IMPORT_MGMT` | **Import Management System** | Customs & Trade | Customs Suite | Core | Overseas procurement tracking, container deconsolidation, bond filings |
| `EXPORT_MGMT` | **Export Management System** | Customs & Trade | Customs Suite | Core | Outbound export licensing, AES Direct ITN filings, shipper's letter (SLI) |
| `CUSTOMS_CLEARANCE` | **Customs Clearance Management** | Customs & Trade | Customs Suite | Core | Customs portal integration (ICEGATE, CBP ACE), duty assessment, release orders |
| `IMPORT_EXPORT_DOCS` | **Import-Export Documentation** | Customs & Trade | Customs Suite | Add-on | Automated generation of statutory trade declarations and compliance dossiers |
| `BILL_OF_LADING` | **Bill of Lading (BL) Management** | Customs & Trade | Customs Suite | Add-on | Master and House Ocean Bill of Lading, Sea Waybill issuance, electronic release |
| `BILL_OF_ENTRY` | **Bill of Entry (BOE) Management** | Customs & Trade | Customs Suite | Add-on | Filing of home consumption and warehouse BOE, EDI assessment verification |
| `COMMERCIAL_INVOICE` | **Commercial Invoice Management** | Customs & Trade | Customs Suite | Add-on | Customs-compliant commercial invoicing with Incoterms 2020 (FOB, CIF, DDP) |
| `PACKING_LIST` | **Packing List Management** | Customs & Trade | Customs Suite | Add-on | Automated gross/net weight tallying, package dimensions, container stuffing |
| `CERTIFICATE_OF_ORIGIN` | **Certificate of Origin Management** | Customs & Trade | Customs Suite | Add-on | Chamber of Commerce origin certifications, preferential duty FTA compliance |
| `HS_CODE_CLASSIFICATION` | **HS Code Classification** | Customs & Trade | Customs Suite | Add-on | 6 to 10-digit tariff code search engine, AI-assisted classification |
| `DUTY_TAX_CALCULATION` | **Duty & Tax Calculation** | Customs & Trade | Customs Suite | Add-on | Real-time calculation of Basic Customs Duty (BCD), IGST/VAT, Anti-Dumping |
| `TRADE_COMPLIANCE` | **Trade Compliance Management** | Customs & Trade | Customs Suite | Add-on | Denied party screening (OFAC, BIS, UN sanction lists), ECCN classification |
| `INVENTORY_MGMT` | **Inventory Management** | Warehouse & Inventory | WMS Suite | Core | Multi-location SKU stock visibility, reorder thresholds, safety stock |
| `BATCH_SERIAL_TRACKING` | **Batch & Serial Number Tracking** | Warehouse & Inventory | WMS Suite | Add-on | Traceability from factory to consumer, lot genealogies, serial quarantine |
| `FIFO_FEFO_MGMT` | **FIFO / FEFO Management** | Warehouse & Inventory | WMS Suite | Add-on | Automated First-In-First-Out & First-Expired-First-Out picking policies |
| `MULTI_WAREHOUSE_MGMT` | **Multi-Warehouse Management** | Warehouse & Inventory | WMS Suite | Add-on | Centralized oversight across regional fulfillment hubs, central DC, and hubs |
| `CROSS_DOCKING` | **Cross-Docking Management** | Warehouse & Inventory | WMS Suite | Add-on | Zero-storage direct transfer from inbound unloading doors to outbound trailers |
| `PICK_PACK_MGMT` | **Pick & Pack Management** | Warehouse & Inventory | WMS Suite | Add-on | Zone picking, batch picking, wave generation, cartonization, shipping labels |
| `BARCODE_QR_CODE` | **Barcode & QR Code Management** | Warehouse & Inventory | WMS Suite | Add-on | GS1-128 barcode generation, mobile scanning workflows, QR pallet labels |
| `RFID_TRACKING` | **RFID Tracking** | Warehouse & Inventory | WMS Suite | Add-on | UHF RFID portal antenna reading, bulk pallet scanning, asset positioning |
| `STOCK_TRANSFER` | **Stock Transfer Management** | Warehouse & Inventory | WMS Suite | Add-on | Inter-warehouse stock transfer orders (STO), in-transit loss tracking |
| `RETURNS_MGMT` | **Returns Management** | Warehouse & Inventory | WMS Suite | Add-on | Reverse logistics RMA processing, return inspection grading, restock putaway |
| `COLD_CHAIN_MGMT` | **Cold Chain Management** | Warehouse & Inventory | WMS Suite | Add-on | Cold storage temperature logging (-80C to +25C), excursion alarms, HACCP |
| `LOGISTICS_BILLING` | **Logistics Billing Management** | Billing & Finance | Billing Suite | Core | Automated freight invoicing, demurrage charges, detention billing, fuel surcharge |
| `FREIGHT_COST_CALC` | **Freight Cost Calculation** | Billing & Finance | Billing Suite | Add-on | Volumetric vs dead weight calculations, zone matrices, toll pass-throughs |
| `VENDOR_PAYMENT` | **Vendor Payment Management** | Billing & Finance | Billing Suite | Add-on | Transporter & shipping line freight bill auditing, AP settlement approvals |
| `CUSTOMER_PAYMENT` | **Customer Payment Management** | Billing & Finance | Billing Suite | Add-on | Customer payment gateways, credit terms tracking, overdue aging, dunning |
| `FREIGHT_RATE_MGMT` | **Freight Rate Management** | Freight & Maritime | FMS Suite | Add-on | Dynamic spot rate tariffs, contract index rates, bunker adjustment factor (BAF) |
| `QUOTATION_MGMT` | **Quotation Management** | Freight & Maritime | FMS Suite | Add-on | Multi-modal quote builder, instant freight cost estimation, PDF quote export |
| `PURCHASE_ORDER_MGMT` | **Purchase Order Management** | Supply Chain & Orders | SCM/OMS Suite | Add-on | Purchase requisitions, supplier PO acknowledgments, ASN, 3-way matching |
| `ACCOUNTS_FINANCIAL_MGMT` | **Accounts & Financial Management** | Billing & Finance | Billing Suite | Add-on | Double-entry logistics ledger, chart of accounts, cost center accounting |
| `PROFIT_LOSS_ANALYSIS` | **Profit & Loss Analysis** | Billing & Finance | Billing Suite | Add-on | Job-level, route-level, customer-level gross margin and EBITDA analysis |
| `MULTI_CURRENCY` | **Multi-Currency Management** | Billing & Finance | Billing Suite | Add-on | Daily FX feeds, multi-currency invoicing, realized/unrealized FX gain/loss |
| `CUSTOMER_SELF_SERVICE_PORTAL` | **Customer Self-Service Portal** | Portals & Tracking | Portals Network | Add-on | Shipper self-service order booking, ePOD downloads, statements, disputes |
| `SUPPLIER_PORTAL` | **Supplier Portal** | Portals & Tracking | Portals Network | Add-on | Supplier PO confirmation, packing slip generation, dispatch scheduling |
| `TRANSPORTER_PORTAL` | **Transporter Portal** | Portals & Tracking | Portals Network | Add-on | Third-party trucker spot auction bidding, vehicle & driver compliance upload |
| `DRIVER_MOBILE_APP` | **Driver Mobile Application** | Transport & Fleet | TMS Suite | Add-on | Turn-by-turn truck navigation, digital trip sheets, duty logging |
| `WAREHOUSE_MOBILE_APP` | **Warehouse Mobile Application** | Warehouse & Inventory | WMS Suite | Add-on | Ruggedized Android handheld RF terminal app for receiving, picking, counting |
| `LOGISTICS_BOOKING_APP` | **Logistics Booking Application** | Freight & Maritime | FMS Suite | Add-on | Customer self-service portal to book instant freight shipments and pay online |
| `REALTIME_SHIPMENT_TRACKING` | **Real-Time Shipment Tracking** | Portals & Tracking | Portals Network | Add-on | Live GPS telemetry pings, route deviation detection, temperature breach alerts |
| `ELECTRONIC_POD` | **Electronic Proof of Delivery (ePOD)** | Transport & Fleet | TMS Suite | Add-on | Digital recipient signature capture, geo-tagged photos, barcode verification |
| `AI_LOGISTICS_ASSISTANT` | **AI Logistics Assistant** | AI, IoT & Tech | AI & Tech Suite | Add-on | Generative AI logistics bot for query resolution, document parsing, routing |
| `LOGISTICS_ANALYTICS_BI` | **Logistics Analytics & BI Dashboard** | AI, IoT & Tech | AI & Tech Suite | Core | Executive KPI dashboards, OTIF fulfillment rates, carrier performance, carbon |
| `API_INTEGRATION_PLATFORM` | **API Integration Platform** | AI, IoT & Tech | AI & Tech Suite | Add-on | RESTful & GraphQL API gateway, OAuth2 scopes, webhooks, ERP connectors |
| `EDI_INTEGRATION` | **EDI Integration** | AI, IoT & Tech | AI & Tech Suite | Add-on | ANSI X12 & EDIFACT messaging (EDI 204, 214, 210, 304) |
| `IOT_GPS_TRACKING` | **IoT & GPS Tracking** | Transport & Fleet | TMS Suite | Add-on | Real-time OBD-II telematics, live CAN-bus diagnostics, temperature sensors |

---

## 3. Full RBAC (Role-Based Access Control) Architecture

The platform implements a multi-layer RBAC architecture:
1. **Granular Permissions (`tenant_permissions`)**: 150 permissions covering platform operations (`platform:*`, `rbac:*`) and each logistics module (`{module_code}:view`, `{module_code}:manage`).
2. **Enterprise Role Templates (`tenant_roles`)**:
   - `SUPER_ADMIN`: Master sovereign root with wildcard (`*`) access to all modules and platform authority.
   - `DISTRIBUTOR_ADMIN`: Distributor branch operations, quota allocation, customer onboarding, commissions.
   - `TENANT_ADMIN`: Customer company root administrator.
   - `BRANCH_MANAGER`: Local depot management, dispatch, inventory, branch billing.
   - `FLEET_DISPATCHER`: Transport route optimization, fleet tracking, driver dispatch.
   - `WAREHOUSE_SUPERVISOR`: Inbound receiving, wave picking, stock counting, cold chain.
   - `FREIGHT_FORWARDER`: Ocean/air freight bookings, carrier contracts, Bill of Lading, quotes.
   - `CUSTOMS_BROKER`: Customs declarations, Bill of Entry, HS code lookup, duty calculation, trade sanctions.
   - `FINANCE_CONTROLLER`: Logistics billing, freight cost calculation, payouts, P&L.
   - `FLEET_DRIVER`: Driver mobile app, contactless ePOD signature capture, GPS telemetry.
   - `CUSTOMER_SERVICE`: Shipment tracking, booking intake, customer portal, AI assistant.
   - `AUDIT_COMPLIANCE`: Compliance audit logs, trade compliance dossiers, BI reports.
3. **Child User Module Entitlement Overrides (`platform_users.allowed_modules`)**:
   - Super Admins can customize module access directly per user with 1 click.
   - Preset buttons include: "All Modules", "TMS Specialist", "WMS Specialist", "Freight Forwarding", "Customs Broker", "Finance & Billing", "Driver Mobile", and "Clear All".

---

## 4. API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/products/all-modules/` | Retrieve all logistics modules with categories and suites |
| `GET` | `/api/v1/roles/child-users/` | List all child users with company, roles, and enabled modules |
| `POST` | `/api/v1/roles/child-users/{id}/modules/` | Super Admin update allowed modules for a child user |
| `POST` | `/api/v1/roles/child-users/{id}/roles/` | Assign/unassign RBAC roles for a user |
| `GET` | `/api/v1/roles/` | List all enterprise roles with permission counts |
| `POST` | `/api/v1/roles/` | Create a new custom enterprise role |
| `GET` | `/api/v1/roles/permissions/` | List all 150 granular permissions with category filters |

---

## 5. Web Portal Pages

1. **Products & Modules (`/products`)**:
   - Switch between **Enterprise Software Suites** and **All Modules Catalog**.
   - Filter by 10 category pills (`Transport & Fleet`, `Warehouse & Inventory`, `Freight & Maritime`, `Port & Maritime`, `Customs & Trade`, `Supply Chain & Orders`, `Billing & Finance`, `Portals & Tracking`, `AI & Tech`).
   - Deep link button: **Manage Child User Modules & RBAC**.

2. **RBAC & Access Control (`/rbac`)**:
   - **Child User Module Management Tab**: Search users, view active module counts (e.g. `14 Modules`), click **Configure Modules** to open the interactive module selector modal with presets and category filters.
   - **Enterprise Roles Matrix Tab**: View, edit permissions, and create custom roles.
   - **Granular Permissions Directory Tab**: Complete directory of all 150 permissions.

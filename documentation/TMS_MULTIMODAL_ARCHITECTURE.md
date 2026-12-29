# GlobSuite – International Multimodal Transport Management System (TMS)
## Architecture, ER Schema, Role-Permission Matrix, Navigation Map & API Plan

---

## 1. System Architecture Diagram

```mermaid
flowchart LR
    UI["React 18 + TypeScript Web Portal<br/>(#12304A Navy / #167D9A Teal)"] --> API["Django REST Framework API<br/>(/api/v1/tms/ • SimpleJWT + RBAC)"]
    API --> AUTH["Accounts, MFA & 23-Role RBAC<br/>(Tenant / Branch / Party Scopes)"]
    API --> ORCH["Multimodal Orchestration Engine<br/>(Shipment + Ordered Legs + Validator)"]
    API --> DOCS["Docs & Compliance Engine<br/>(Versioned Release + Holds)"]
    API --> FIN["Costing & Settlement Engine<br/>(Snapshots + Controlled Reversals)"]
    ORCH --> ADAPTERS["Provider-Neutral Adapters<br/>(Ocean / Air / Road / Rail / Barge / Courier)"]
    ORCH --> DB[("Relational DB<br/>(MySQL 8 / SQLite)")]
    DOCS --> DB
    FIN --> DB
    ADAPTERS --> OUTBOX["Integration Outbox & Retry Monitor<br/>(Live vs Simulated Clearly Flagged)"]
```

---

## 2. Core Entity-Relationship Diagram

```mermaid
erDiagram
    TmsCustomer ||--o{ TmsEnquiry : submits
    TmsEnquiry ||--o{ TmsQuotation : generates
    TmsQuotation ||--o{ TmsBooking : converts_to
    TmsBooking ||--o{ TmsShipment : instantiates
    TmsShipment ||--o{ TmsShipmentLeg : contains_ordered
    TmsShipment ||--o{ TmsCargoItem : carries
    TmsShipment ||--o{ TmsTransportDocument : issues
    TmsShipment ||--o{ TmsTrackingEvent : logs
    TmsShipment ||--o{ TmsHandoverEvent : transfers_custody
    TmsShipment ||--o{ TmsException : raises
    TmsShipment ||--o{ TmsLegCharge : accrues
    TmsShipment ||--o{ TmsClaim : files
    TmsShipment ||--o| TmsPodRecord : verifies
    TmsShipment ||--o| TmsShipmentProfitability : summarizes
    TmsLocation ||--o{ TmsShipmentLeg : origin_dest
    TmsCarrier ||--o{ TmsShipmentLeg : executes
    TmsRateAgreement ||--o{ TmsLegCharge : rates
```

---

## 3. 23-Role RBAC & Scope Matrix

| Role Code | Primary Scope | View | Create/Edit | Book/Assign/Dispatch | Release Docs/Customs | Approve/Finance | Administer |
|---|---|---|---|---|---|---|---|
| `PLATFORM_SUPER_ADMIN` | Global Platform | Yes | Yes | Yes | Yes | Yes | Yes |
| `TENANT_ADMIN` | Tenant Company | Yes | Yes | Yes | Yes | Yes | Yes |
| `MULTIMODAL_OPS_DIRECTOR` | Tenant / All Branches | Yes | Yes | Yes | Yes | Approve | No |
| `TRANSPORT_PLANNER` | Tenant / Branch | Yes | Yes | Assign/Plan | No | No | No |
| `SHIPMENT_COORDINATOR` | Tenant / Branch | Yes | Yes | Book/Assign | Submit | No | No |
| `OCEAN_OPERATOR` | Mode: Ocean Legs | Yes | Ocean Legs | Book/Dispatch | HBL/MBL Draft | No | No |
| `AIR_OPERATOR` | Mode: Air Legs | Yes | Air Legs | Book/Dispatch | HAWB/MAWB Draft | No | No |
| `ROAD_OPERATOR` | Mode: Road Legs | Yes | Road Legs | Book/Dispatch | CMR Draft | No | No |
| `RAIL_BARGE_OPERATOR` | Mode: Rail & Barge | Yes | Rail/Barge | Book/Dispatch | CIM/Barge Note | No | No |
| `PRICING_PROCUREMENT_MGR` | Rates & Contracts | Yes | Rates/Quotes | No | No | Approve Quotes | No |
| `BOOKING_EXECUTIVE` | Enquiries/Bookings | Yes | Yes | Book | No | No | No |
| `DOCUMENTATION_EXECUTIVE` | Transport Docs | Yes | Docs | No | Release (if no hold) | No | No |
| `CUSTOMS_COMPLIANCE_OFFICER` | Customs & DG | Yes | Declarations | No | Release/Hold | Approve Compliance | No |
| `WAREHOUSE_CFS_OPERATOR` | Handovers / CFS | Yes | Handovers/Tally | No | Confirm Custody | No | No |
| `CONTROL_TOWER_ANALYST` | Tracking & Exceptions | Yes | Exceptions | Escalate | No | Resolve SLA | No |
| `CUSTOMER_SERVICE` | Assigned Customers | Yes | Enquiries/Notes | No | No | No | No |
| `FINANCE_EXECUTIVE` | Charges & Invoices | Yes | Charges/Bills | No | No | Submit | No |
| `FINANCE_MANAGER` | Tenant Finance | Yes | Yes | No | Release Payment Hold | Approve/Reverse | No |
| `OVERSEAS_AGENT` | Agent-Scoped Jobs | Yes | Handover/Docs | Sub-leg | No | No | No |
| `CARRIER_PROVIDER_USER` | Carrier-Scoped Legs | Yes | Milestones/POD | Confirm Capacity | No | Submit Bill | No |
| `CUSTOMER_SHIPPER` | Customer-Scoped | Yes | Enquiries | No | No | Approve Quote | No |
| `CONSIGNEE` | Consignee-Scoped | Yes | Delivery Prefs | No | No | Confirm Receipt | No |
| `AUDITOR` | Read-Only Audit | Yes | No | No | No | Export/Audit Only | No |

---

## 4. Navigation Map (`/tms/*`)

- `/tms` — Multimodal Control Tower & Executive Dashboard
- `/tms/commercial` — Enquiries, Quotations & Quote Conversion
- `/tms/rates-masters` — Rate Agreements, Locations (Ports/Airports/Rail/Barge/Depots) & Partners
- `/tms/shipments` — Master Shipments List & Create Wizard
- `/tms/shipments/:id` — Master Shipment Detail (Summary, Cargo, Ordered Legs, Handovers, Docs, Charges, Events, Exceptions)
- `/tms/route-planner` — Multimodal Route Planner, Leg Builder & Mode Comparison
- `/tms/mode-operations` — Dedicated Ocean / Air / Road / Rail / Barge / Courier Bookings & Capacity
- `/tms/documents` — Transport Documents (HBL/MBL, MAWB/HAWB, CMR, CIM, MTD), Versioning & Holds
- `/tms/customs` — Customs Declarations, HS Codes, DG & Compliance Holds
- `/tms/handovers` — Warehouse / CFS / Terminal Handovers, Tally & Custody Chain
- `/tms/control-tower` — Exceptions, Workflow Rules, Integration Monitor & Audit Log
- `/tms/pod` — Final-Mile Delivery, ePOD & Cargo Claims
- `/tms/finance` — Leg/Shipment Costing, Invoices, Vendor Bills, Controlled Reversals & Profitability
- `/tms/portals` — Customer, Overseas Agent & Carrier Portals
- `/tms/personas` — 23-Role Dashboards & Permission Matrix

---

## 5. API Plan (`/api/v1/tms/`)

- Masters & Rates: `locations/`, `rate-agreements/`, `customers/`, `carriers/`, `vehicles/`, `drivers/`
- Commercial: `enquiries/`, `quotations/` (`approve`, `convert_to_booking`), `bookings/` (`convert_to_shipment`)
- Orchestration: `shipments/` (`allocate_transport`, `compare_modes`, `plan_multimodal_legs`, `post_milestone`, `verify_pod`, `generate_commercial_closure`, `executive_metrics`), `legs/` (`book_capacity`, `amend_booking`, `cancel_booking`), `cargo-items/`
- Docs & Compliance: `documents/` (`release`, `amend_version`, `apply_hold`, `release_hold`), `customs/` (`grant_customs_clearance`)
- Handovers, Tracking & Control Tower: `handovers/`, `exceptions/` (`escalate`, `resolve`), `claims/`, `integrations/` (`retry_event`)
- Finance: `leg-charges/` (`reverse`), `invoices/`, `vendor-bills/`, `profitability/`
- Portals & Persona Views: `portal-view/?portal=CUSTOMER|AGENT|CARRIER`, `persona-dashboard/?role=...`, `permissions-matrix/`

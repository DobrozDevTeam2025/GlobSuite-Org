# GlobSuite SCM — Enterprise Architecture, System Boundaries & Phased Plan
**Product:** GlobSuite Supply Chain Management System (SCM)  
**Tagline:** Simplifying Global Logistics • Powered by Dobroz  

---

## 1. Phase 0 — Repository Audit Summary
- **Backend Stack:** Django 4.2 + Django REST Framework + SimpleJWT + `drf-spectacular` (OpenAPI at `/api/docs/`). Preserves existing platform modules (`apps.accounts`, `apps.companies`, `apps.roles`, `apps.lms`, `apps.tms`, `apps.wms`, `apps.freight`, `apps.fms`, `apps.products`).
- **Frontend Stack:** React 18 + Vite 5 + TypeScript + Tailwind CSS + Axios (`/api/v1/`).
- **Convention:** Isolated product app folders (`backend/apps/scm/` with `scm_` file prefixes and `scm_*` tables; `frontend-web/src/pages/scm/` with `scm_` / `Scm` file prefixes).

## 2. System Boundaries & Source-of-Truth Ownership
GlobSuite SCM is the **planning, sourcing & supply-chain coordination layer** without duplicating execution ledgers:

| Entity / Process | Authoritative System of Record | SCM Adapter / Ownership |
|---|---|---|
| Demand Forecasts, S&OP/IBP Cycles, Supply Netting, MRP Recommendations, Requisitions, RFQs, Bids, Awards, Contracts, POs, Supplier Scorecards, Risk | **GlobSuite SCM** (`apps.scm`) | `scm_forecasts`, `scm_demand_plans`, `scm_sop_cycles`, `scm_supply_plans`, `scm_rfqs`, `scm_bids`, `scm_contracts`, `scm_purchase_orders`, `scm_supplier_scorecards`, `scm_risk_assessments` |
| Customer Orders Orchestration & Multimodal Shipping Execution | **GlobSuite LMS** (`apps.lms`) & **FMS** (`apps.freight`) | `scm_shipment_refs` (links `lms_order` + `FreightMasterJob`) |
| Fleet, Trips, Linehaul Routing & ePOD | **GlobSuite TMS** (`apps.tms`) | Linked via `TmsShipment` / LMS adapter |
| Warehouse Stock Balances, Bins, Receiving, Picks & Immutable Stock Ledger | **GlobSuite WMS** (`apps.wms`) | Live ATP/on-hand/hold inspection from `WmsInventoryBalance` & `WmsInventoryHold` via `scm_adapters.py` (`scm_atp_results`, `scm_replenishments`) |
| General Ledger, Cost Centers, Vendor Invoice Postings & FX Settlement | **External ERP / Finance** (`SAP / NetSuite`, simulated locally) | `scm_landed_costs`, `scm_invoice_references` + `scm_integration_events` (`is_simulated=True`) |
| BOM / Shop Floor Production Execution | **External PLM / MES** (simulated locally) | `scm_production_refs` |

## 3. RBAC Matrix (26 Roles × 17 Actions)
**Actions:** `View, Create, Edit, Submit, Assign, Approve, Reject, Release, Receive, Confirm, Allocate, Transfer, Adjust, Export, Print, Configure, Manage`.  
**Roles (26):** `Platform Super Admin`, `Company Admin`, `Global Supply Chain Director`, `SCM Manager`, `Demand Planner`, `Supply Planner`, `S&OP/IBP Manager`, `Procurement Director`, `Buyer/Purchasing Officer`, `Strategic Sourcing Manager`, `Supplier Relationship Manager`, `Supplier/Vendor User`, `Inventory Manager`, `Warehouse Manager`, `Logistics/Transport Manager`, `Production Planner`, `Quality Manager`, `Order Management Manager`, `Customer Service Executive`, `Trade Compliance Officer`, `Finance Manager`, `Cost Accountant/Analyst`, `Sustainability Manager`, `Auditor/Risk Officer`, `Customer/Distributor`, `Integration Service Account`.

## 4. Phased Delivery Plan
- **Phase 0:** Architecture, module boundaries, `scm_` folder & table blueprint (`documentation/SCM_ARCHITECTURE.md`).
- **Phase 1:** Tenant/BU/Plant/Supplier/SKU masters & 26-role RBAC (`scm_models.py`, `scm_permissions.py`).
- **Phase 2:** Demand forecasting (WAPE/MAPE/bias, versioning, overrides), S&OP/IBP cycles, Supply Planning (demand-supply netting, MOQ, lead-time, safety stock, replenishment).
- **Phase 3:** Requisitions (budget/spend threshold approval), RFQ -> Bids -> Award -> Contract -> PO release gate -> Supplier Portal acknowledgement/ASN.
- **Phase 4:** Inventory optimisation, ATP/CTP against live WMS balances (excluding held/expired stock), Manufacturing/MES production refs & Order-to-Delivery coordination.
- **Phase 5 & 6:** Multi-currency landed cost & ERP reconciliation, trade compliance holds, quality CAPA, risk/disruption recovery, modeled GLEC CO2e (`is_estimate=True`), outbox DLQ/replay, 11 role dashboards & automated tests (`scm_tests.py`).

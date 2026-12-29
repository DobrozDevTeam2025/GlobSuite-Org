# GlobSuite LMS — Enterprise Architecture, Source-of-Truth & Implementation Plan
**Product:** GlobSuite Logistics Management System (LMS)  
**Tagline:** Simplifying Global Logistics • Powered by Dobroz  

---

## 1. Phase 0 — Repository Audit Summary
- **Backend:** Python / Django 4.2 + Django REST Framework + SimpleJWT + `drf-spectacular` (OpenAPI at `/api/docs/`). Existing operational domain apps reside in isolated folders (`apps.fms`, `apps.freight`, `apps.tms`, `apps.wms`, `apps.dms`, `apps.boe`) prefixed per product.
- **Frontend:** React 18 + Vite 5 + TypeScript + Tailwind CSS + Axios (`frontend-web/src/api/client.ts` -> `/api/v1/`).
- **Database:** Configured via `DB_ENGINE` env (`sqlite` `local_dev.sqlite3` in active local dev, PostgreSQL/MySQL ready via `config/settings.py`).

## 2. Folder & Database Table Naming Convention
All LMS backend artifacts live under `backend/apps/lms/` with `lms_` filenames; all frontend artifacts live under `frontend-web/src/pages/lms/` with `lms_`/`Lms` filenames; all database tables strictly start with `lms_`.

## 3. System Boundaries & Source-of-Truth Ownership
GlobSuite LMS acts strictly as the **orchestration & control-tower layer** without duplicating competing inventory, freight tariff, or GL accounting ledgers:

| Domain Entity | Authoritative System of Record | LMS Integration Representation |
|---|---|---|
| Global Orders, Multimodal Plans, Route Legs, Milestones, Exceptions, Claims | **GlobSuite LMS** | `lms_orders`, `lms_plans`, `lms_transport_legs`, `lms_milestones`, `lms_exceptions`, `lms_claims` |
| Freight Enquiries, Quotations, Buy/Sell Rates, Bookings, HBL/MBL/AWB | **GlobSuite FMS / Freight** (`apps.freight`, `apps.fms`) | `lms_freight_job_refs` (links via FK/ref + live read/sync via `lms_adapters.py`) |
| Vehicles, Trips, Drivers, GPS, Pickups, Final Delivery, POD | **GlobSuite TMS** (`apps.tms`) | `lms_tms_trip_refs` (links to `TmsShipment` / `TmsTrip` / `TmsPodRecord`) |
| ASNs, Stock Balances, Bins, Picks, Packs, 3PL Storage Billing | **GlobSuite WMS** (`apps.wms`) | `lms_wms_activity_refs` (ATP visibility + ASN/Order orchestration) |
| General Ledger, AR/AP Journal Postings | **External ERP / Accounting** | `lms_cost_accruals`, `lms_invoice_references` + Outbox Events (`is_simulated=True` locally) |

## 4. Database Schema (`lms_*` Tables)
- **Organization & Masters:** `lms_branches`, `lms_locations`, `lms_services`, `lms_lanes`, `lms_customers`, `lms_partners`, `lms_fx_rates`
- **Orders & Multimodal Planning:** `lms_orders`, `lms_order_lines`, `lms_order_parties`, `lms_cargo_items`, `lms_plans`, `lms_route_options`, `lms_transport_legs`, `lms_capacity_requests`
- **Execution Adapters & Customs:** `lms_freight_job_refs`, `lms_tms_trip_refs`, `lms_wms_activity_refs`, `lms_customs_references`
- **Visibility, Exceptions & Documents:** `lms_milestones`, `lms_tracking_events`, `lms_status_history`, `lms_documents`, `lms_exceptions`, `lms_disruptions`, `lms_claims`
- **Finance, Carbon, Integrations & Audit:** `lms_cost_accruals`, `lms_invoice_references`, `lms_sustainability_records`, `lms_integration_events`, `lms_audit_logs`

## 5. RBAC Matrix (24 Roles × 17 Actions)
**Actions:** `View, Create, Edit, Assign, Approve, Reject, Cancel, Reopen, Execute, Release, Dispatch, Invoice, Pay, Export, Print, Configure, Manage`.  
**Roles:** `Platform Super Admin`, `Company Admin`, `Global Logistics Director`, `Branch Manager`, `Logistics Operations Manager`, `Control Tower Operator`, `Supply Chain Planner`, `Freight Manager`, `Transport Manager`, `Warehouse Manager`, `Customs & Compliance Manager`, `Sales Manager`, `Sales Executive`, `Customer Service Executive`, `Import/Export Coordinator`, `Documentation Executive`, `Pricing & Procurement Executive`, `Finance Manager`, `Accountant/Billing Executive`, `Customer/Shipper/Consignee`, `Supplier/Vendor`, `Carrier/Agent/Partner`, `Auditor/Compliance Officer`, `Integration Service Account`.

## 6. Phased Delivery Plan
- **Phase 0:** Repository audit & architecture blueprint (`documentation/LMS_ARCHITECTURE.md`).
- **Phase 1:** Tenant/branch security, 24-role RBAC, master tables, FX & international settings (`lms_models.py`, `lms_permissions.py`).
- **Phase 2:** CRM/customer onboarding (KYC & credit limit checks), Order lifecycle & cargo validation.
- **Phase 3:** Multimodal route planning & FMS/TMS/WMS source-of-truth adapters (`lms_adapters.py`).
- **Phase 4:** 15-stage end-to-end orchestration workflow, UTC/idempotent tracking ingestion, customs holds, POD gate override, exceptions & documents (`lms_services.py`).
- **Phase 5 & 6:** Multi-currency FX financial reconciliation, claims, IPCC/GLEC carbon estimates, outbox retry/DLQ/replay, 10 role dashboards, UI (`/lms/*`), automated tests (`lms_tests.py`), OpenAPI & Vite build verification.

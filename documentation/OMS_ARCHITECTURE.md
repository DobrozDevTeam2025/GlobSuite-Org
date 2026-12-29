# GlobSuite OMS — Repository Assessment, Architecture & Delivery Plan
**Product:** GlobSuite Order Management System (OMS)  
**Tagline:** Simplifying Global Logistics • Powered by Dobroz  

---

## 1. Repository Discovery & Preservation Assessment
- **Frontend:** `frontend-web` using **React `^18.3.1`**, **Vite `^5.2.11`**, **TypeScript `^5.4.5`**, **React Router DOM `^6.23.1`**, **Axios `^1.7.2`**, **Recharts `^2.12.7`**, **Lucide React `^0.395.0`**.
- **Backend:** `backend` using **Django 4.2 + DRF + SimpleJWT + drf-spectacular** (`/api/schema/`, `/api/docs/`), modular domain apps (`apps.accounts`, `apps.companies`, `apps.roles`, `apps.products`, `apps.lms`, `apps.scm`, `apps.tms`, `apps.wms`, `apps.freight`, `apps.fms`, `apps.dms`).
- **Database & Migrations:** Django ORM migrations, currently running on SQLite (`local_dev.sqlite3`) in local development with PostgreSQL & MySQL switches ready in `config/settings.py`. Zero destructive changes will touch existing apps or data.
- **Naming Convention:** Isolated backend folder `backend/apps/oms/` (`oms_` file prefixes, `oms_*` tables) and frontend folder `frontend-web/src/pages/oms/` (`oms_` / `Oms` file prefixes).

---

## 2. System Boundaries & Source-of-Truth Ownership
| Domain | Authoritative System | OMS Coordination & Tables |
|---|---|---|
| Order Header, Lines, Customer Commitments, Revisions, Allocations, Approvals, Exceptions, RMAs, Order History | **GlobSuite OMS** (`apps.oms`) | `oms_sales_orders`, `oms_sales_order_lines`, `oms_order_revisions`, `oms_order_approvals`, `oms_allocations`, `oms_backorders`, `oms_order_status_history` |
| Stock Balances, Picks, Packs, Receiving, Holds | **GlobSuite WMS** (`apps.wms`) | Live ATP/FEFO stock queries + `oms_fulfilment_requests` -> creates/links `WmsOrder` |
| Vehicles, Trips, Pickup/Delivery, ePOD | **GlobSuite TMS** (`apps.tms`) | `oms_transport_requests` -> links `TmsShipment` / `TmsPodRecord` |
| Freight Bookings, Ocean/Air/Multimodal Bills | **GlobSuite FMS / Freight** (`apps.freight`, `apps.lms`) | `oms_freight_requests` -> links `FreightBooking` / `LmsOrder` |
| GL Accounting, Tax, AR/AP Ledger | **External ERP** (Simulated outbox locally) | `oms_invoice_requests` + `oms_integration_messages` (`is_simulated=True`) |

---

## 3. Core Entities (`oms_*` Tables)
- **Masters & Org:** `oms_legal_entities`, `oms_branches`, `oms_customers`, `oms_customer_accounts`, `oms_addresses`, `oms_suppliers`, `oms_products`, `oms_fx_rates`
- **Orders & Intake:** `oms_sales_orders`, `oms_sales_order_lines`, `oms_order_revisions`, `oms_external_references`, `oms_order_status_history`, `oms_order_approvals`
- **ATP & Allocation:** `oms_atp_results`, `oms_allocations`, `oms_backorders`, `oms_sourcing_proposals`
- **Fulfilment & Transport:** `oms_fulfilment_requests`, `oms_pack_units`, `oms_dispatch_confirmations`, `oms_freight_requests`, `oms_transport_requests`, `oms_tracking_events`, `oms_pod_records`
- **Compliance, Docs, Returns, Finance & Governance:** `oms_compliance_checks`, `oms_compliance_holds`, `oms_trade_documents`, `oms_return_authorisations`, `oms_claims`, `oms_invoice_requests`, `oms_exception_cases`, `oms_notifications`, `oms_integration_messages`, `oms_audit_events`

---

## 4. RBAC Matrix (22 Roles)
1. Platform Super Admin | 2. Company Admin | 3. Global OMS Administrator | 4. Order Management Manager | 5. Order Entry Executive | 6. Sales / Account Manager | 7. Customer Service Executive | 8. Credit Controller | 9. Pricing / Commercial Manager | 10. Inventory Planner | 11. Warehouse Manager | 12. Warehouse Operator | 13. Procurement / Buyer | 14. Logistics Coordinator | 15. Freight Forwarder / Agent User | 16. Trade Compliance Officer | 17. Finance / Billing User | 18. Returns / Claims Officer | 19. Customer Portal User (Customer-isolated) | 20. Supplier Portal User (Supplier-isolated) | 21. Auditor / Read-only User | 22. Integration Service Account

---

## 5. Screen Map (`/oms/*` inside `OmsShellLayout`)
- `/oms`: Role-Specific Command Dashboards (11 perspectives + Backlog/OTIF/KPIs)
- `/oms/orders`: Multi-Channel Order Capture (Manual, CSV/JSON Import, Clone, Amendments, Idempotent Intake)
- `/oms/approvals`: Validation, Credit/Pricing Approvals & Holds Queue
- `/oms/allocation`: Live WMS ATP Check, FEFO Allocation, Partial Split & Backorders
- `/oms/fulfilment`: WMS Fulfilment & Pack/Dispatch + FMS/TMS Execution Handoff
- `/oms/compliance`: Trade Compliance Screening, Sanctions Holds & Trade Document Vault
- `/oms/returns`: Returns / RMA, Damage Claims & Exceptions Case Desk
- `/oms/finance`: Invoicing Requests, Multi-Currency FX Snapshots & ERP Reconciliation
- `/oms/admin`: 22-Role RBAC Matrix, Outbox/Webhook DLQ Replay (`SIMULATED`), & Immutable Audit Trail

---

## 6. Migration & Rollback Strategy
- Additive-only initial migration (`oms.0001_initial`) creates isolated `oms_*` tables without altering existing platform schemas.
- **Rollback Plan:** `python manage.py migrate oms zero`, remove `'apps.oms'` from `INSTALLED_APPS`, and revert router include in `config/urls.py` without touching LMS, SCM, TMS, or WMS data.

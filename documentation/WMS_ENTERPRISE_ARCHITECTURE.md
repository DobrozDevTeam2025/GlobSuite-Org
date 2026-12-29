# GlobSuite WMS – Enterprise Architecture, Domain Model, RBAC Matrix & Phased Plan

**Product:** GlobSuite WMS • *Simplifying Global Logistics* • *Powered by Dobroz*  
**Stack (Preserved):** React 18 + Vite + TypeScript (`frontend-web`), Django 4.2 + Django REST Framework + SimpleJWT (`backend/apps/wms`), Relational DB (MySQL 8 / SQLite for local dev).

---

## 1. Domain Model & Entity Map

- **Facility & Network Masters:** `WmsWarehouse`, `WmsZone`, `WmsBin`, `WmsDock`, `WmsClientPartner` (3PL Client / Supplier / Carrier + ISO country, timezone, currency, UOM), `WmsItem`, `WmsLpn`
- **Inbound & Slotting:** `WmsAsn`, `WmsAsnLine`, `WmsReceipt`, `WmsReceiptLine` (with `idempotency_key`, lot/serial/expiry, overage/shortage/damage, capacity & temp/hazard directed put-away)
- **Inventory & Governance:** `WmsInventoryBalance` (On-Hand, Allocated, Available, Quarantine/Damaged/Expired/Blocked), `WmsInventoryLedger` (immutable), `WmsInventoryHold`, `WmsTransferOrder`, `WmsCountPlan`, `WmsCountLine`, `WmsStockAdjustment`, `WmsAuditLog`
- **Tasks & Outbound:** `WmsWave`, `WmsOrder`, `WmsOrderLine`, `WmsTask` (Putaway, Pick, Pack, Replenish, Move, Count, Load), `WmsRma` (lot/serial-preserving disposition)
- **Yard, Labour, Equipment & Quality:** `WmsGateVisit`, `WmsEquipment`, `WmsLabourShift`, `WmsQualityInspection`
- **3PL Billing, Docs, Notifications & Integrations:** `WmsRateCard`, `WmsBillingActivity`, `WmsDocumentRecord`, `WmsNotification`, `WmsIntegrationEvent` (Outbox, Retry, Dead-Letter Queue, Replay)

---

## 2. 19-Role RBAC & Scope Matrix

| # | Role Code | View | Create/Edit | Execute (Scan/Pick/Putaway) | Adjust / Transfer / Release Hold | Approve / Manage / Configure |
|---|---|---|---|---|---|---|
| 1 | `PLATFORM_SUPER_ADMIN` | All | All | All | All | All |
| 2 | `COMPANY_ADMIN` | Tenant | Tenant | Tenant | Tenant | Tenant |
| 3 | `WAREHOUSE_MANAGER` | Warehouse | Warehouse | Warehouse | Yes | Approve / Configure |
| 4 | `WAREHOUSE_SUPERVISOR` | Warehouse | Tasks/Waves | Yes | Transfer | Approve Count |
| 5 | `INBOUND_MANAGER` | Inbound | ASNs/Receipts | Yes | Put-away | Approve Receipt |
| 6 | `RECEIVING_CLERK` | Inbound | Receipts | Receive/Scan | No | No |
| 7 | `INVENTORY_CONTROLLER` | Inventory | Counts/Holds | Yes | Adjust/Transfer/Release | Approve Adjustment |
| 8 | `PICKER` | Tasks | No | Pick Scan | No | No |
| 9 | `PACKER` | Outbound | Pack/Carton | Pack/Label | No | No |
| 10 | `DISPATCH_COORDINATOR` | Outbound | Loads/Manifest | Stage/Load/Dispatch | No | No |
| 11 | `EQUIPMENT_OPERATOR` | Tasks/Equip | Equip Check | Move/Putaway | Transfer | No |
| 12 | `QUALITY_INSPECTOR` | Quality/Inv | Inspections/Holds | Inspect | Release Hold | Approve QA |
| 13 | `RETURNS_OPERATOR` | Returns | RMAs | Return Scan | Restock/Quarantine | No |
| 14 | `CUSTOMER_CLIENT` | Client-Scoped | Orders/RMAs | No | No | Export |
| 15 | `SUPPLIER_VENDOR` | Supplier-Scoped | ASNs | No | No | Print |
| 16 | `CARRIER_PARTNER` | Carrier-Scoped | Gate/Appt | Handover | No | Print |
| 17 | `FINANCE_BILLING` | Billing | RateCards/Invoices | No | No | Approve Billing |
| 18 | `AUDITOR` | Read-Only | No | No | No | Export/Audit Only |
| 19 | `INTEGRATION_SERVICE` | Scoped API | Webhooks/Sync | Outbox Replay | No | No |

---

## 3. Route Map (`/wms/*`)

- `/wms` — Command Tower & 19-Role Dashboard Switcher
- `/wms/inbound` — ASNs, Dock Receipts & Directed Put-Away
- `/wms/inventory` — Real-Time Balances, Ledger, Transfers, Adjustments & Cycle Counts
- `/wms/tasks` — Mobile Scan-First Floor Task Execution
- `/wms/outbound` — Orders, FEFO Allocation, Waves, Packing & Dispatch
- `/wms/returns` — RMA Returns, Inspection & Lot-Preserving Disposition
- `/wms/yard-dock` — Gate Visits, Yard Status & Dock Appointments
- `/wms/labour-equipment` — Shifts, Labour Productivity & Equipment/Automation Registry
- `/wms/quality` — Holds, Sampling Inspections, Non-Conformance & Excursion Alerts
- `/wms/billing` — 3PL Rate Cards, Billable Activities & Invoice Batches
- `/wms/client-portal` — Strict Client-Segregated Stock, Orders & Ageing Portal
- `/wms/reports` — Reconciled Operational, Financial & Audit Reports + Exports
- `/wms/integrations` — TMS/ERP/OMS/IoT Outbox, Retry, Dead-Letter & Replay
- `/wms/admin` — Masters, International Settings, Documents, Notifications & 19-Role RBAC
- `/wms/personas` — 19-Role Operational Personas

---

## 4. Phased Implementation Backlog

- **Phase 0:** Audit existing 22 models, views, permissions, and frontend pages (completed).
- **Phase 1:** Harden tenant/client isolation, 19-role RBAC matrix, `WmsShellLayout` design system, master data (`WmsClientPartner`, international settings).
- **Phase 2:** Inbound & Inventory core (`idempotency_key`, bin capacity & temperature/hazard validation, `select_for_update` concurrency, transfers, stock adjustments with approval, immutable ledger).
- **Phase 3–4:** Outbound FEFO/FIFO & task execution, Returns RMA lot traceability, Quality inspections, Yard & Dock, Labour & Equipment.
- **Phase 5–6:** Client Portal, 3PL Rate Cards & Billing, Integrations outbox/DLQ/replay, Reconciled Reports, Admin/Docs/Notifications, and full automated test suite.

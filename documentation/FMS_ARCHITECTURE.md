# GlobSuite FMS — Repository Audit, Hardening Architecture & Delivery Plan
**Product:** GlobSuite Fleet Management System (FMS)  
**Tagline:** Simplifying Global Logistics • Powered by Dobroz  

---

## 1. Existing Repository Assessment (`apps.fms` & `pages/fms`)
- **Backend (`backend/apps/fms/`):** Already established in Django 4.2 + DRF with 35 models (`FmsDepot`, `FmsVehicle`, `FmsTrailer`, `FmsDriver`, `FmsDriverQualification`, `FmsVehicleAssignment`, `FmsTrip`, `FmsTelematicsDevice`, `FmsGpsPosition`, `FmsGeofence`, `FmsMaintenancePlan`, `FmsWorkOrder`, `FmsInspection`, `FmsDefect`, `FmsFuelTransaction`, `FmsChargingSession`, `FmsComplianceDoc`, `FmsIncident`, `FmsFleetCost`, `FmsEldLog`, `FmsTyreAsset`, `FmsTollCharge`, `FmsLeaseContract`, `FmsCarbonLedger`, `FmsYardMovement`, `FmsRoleScope`, `FmsIntegrationEndpoint`, `FmsAuditLog`, `FmsOfflineInspection`, `FmsFleetAlert`, `FmsRtiAsset`), 26 ViewSets (`fms_views.py`), `FmsRbacService` (`fms_permissions.py`), and seeded dev data (`3` Depots, `4` Vehicles, `3` Drivers, `1` Trip, `1` WorkOrder).
- **Frontend (`frontend-web/src/pages/fms/`):** 14 modules including `FmsShellLayout.tsx`, `FmsControlTowerPage.tsx`, `FmsVehiclesPage.tsx`, `FmsDriversPage.tsx`, `FmsLiveMapPage.tsx`, `FmsDispatchPage.tsx`, `FmsMaintenancePage.tsx`, `FmsInspectionsPage.tsx`, `FmsFuelEnergyPage.tsx`, `FmsComplianceSafetyPage.tsx`, `FmsReportsCenterPage.tsx`, `FmsPersonasPage.tsx`, `FmsEnterpriseHubPages.tsx`, and `fms_offline_sync.ts`.
- **Identified Gaps Targeted for Implementation & Hardening:**
  1. **Tests:** `backend/apps/fms/fms_tests.py` currently runs **0 tests**.
  2. **Overlap & Compliance Locks:** `assign_vehicle_and_driver` allows double-assigning already `ASSIGNED`/`ON_TRIP` vehicles or drivers and does not reject expired statutory `FmsComplianceDoc` records.
  3. **Maintenance & Safety Release:** Must verify grounded asset clearance and write immutable `FmsAuditLog` + outbox events (`VehicleGrounded`, `VehicleReleased`, `TripAssigned`, `DispatchReleased`, `WorkOrderCompleted`).
  4. **Missing Enterprise Entities (`fms_*` tables):** `FmsTripReference` (links FMS to `tms.TmsShipment` / `oms.OmsFreightRequest` without duplicating TMS), `FmsVendorContract`, `FmsInsuranceClaim`, `FmsExceptionCase`, `FmsGeofenceEvent`, and `FmsIntegrationMessage` (idempotent outbox + retry + `DEAD_LETTER` + replay + `is_simulated=True`).
  5. **UI Workspace:** Dedicated `FmsOperationsExtensionPage.tsx` (`/fms/tms-bridge`, `/fms/claims-vendors`, `/fms/outbox`) exposing TMS/OMS trip eligibility & assignment, insurance claims, vendor contracts, exceptions, and DLQ replay.

---

## 2. System Boundaries
| Domain | System of Record | Integration Mechanism |
|---|---|---|
| Vehicles, Trailers, Drivers, Qualifications, Depot Availability, Inspections, Maintenance, Fuel/EV, Tyres, Safety/Claims | **GlobSuite FMS** (`apps.fms`) | Native `fms_*` schema |
| Freight Route/Trip Planning & Customer Orders | **GlobSuite TMS / OMS / LMS** | `FmsTripReference` links `TmsShipment` & checks eligibility without duplicating routing engines |
| Yard Docks & Warehouse Loading | **GlobSuite WMS** | `FmsYardMovement` linked to `WmsWarehouse` / `WmsDock` |
| GL Accounting, Vendor AP & Telematics/Fuel Hardware Feeds | **External ERP / Providers** | `FmsIntegrationMessage` outbox (`is_simulated=True` locally) |

---

## 3. RBAC Matrix (24+ Roles × ABAC Scopes)
Enforced via `FmsRbacService` + `FmsRoleScope` (company, depot, driver bounds):
- `PLATFORM_SUPER_ADMIN`, `COMPANY_ADMIN`, `ENTERPRISE_FLEET_DIRECTOR`, `REGIONAL_FLEET_VP`, `FLEET_OPERATIONS_MANAGER`, `DEPOT_YARD_MANAGER`, `FLEET_DISPATCH_PLANNER`, `REALTIME_CONTROL_TOWER_OP`, `TELEMATICS_IOT_ADMIN`, `COMMERCIAL_DRIVER` (strictly own profile/assigned trips), `OWNER_OPERATOR_PARTNER`, `WORKSHOP_SERVICE_MANAGER`, `FLEET_TECHNICIAN_MECHANIC`, `TYRE_ASSET_SPECIALIST`, `SAFETY_COMPLIANCE_OFFICER`, `VIDEO_COACHING_SUPERVISOR`, `DANGEROUS_GOODS_ADR_OFFICER`, `COLD_CHAIN_QUALITY_OFFICER`, `FUEL_ENERGY_MANAGER`, `TOLL_PERMIT_COORDINATOR`, `FLEET_PROCUREMENT_MANAGER`, `FLEET_FINANCE_CONTROLLER`, `CLAIMS_INSURANCE_OFFICER`, `CUSTOMER_PARTNER_VIEWER`, `FMS_AUDITOR_READONLY`, `INTEGRATION_SERVICE_ACCOUNT`.

---

## 4. Phased Hardening Plan
- **Phase A (Models & RBAC):** Add `FmsTripReference`, `FmsVendorContract`, `FmsInsuranceClaim`, `FmsExceptionCase`, `FmsGeofenceEvent`, `FmsIntegrationMessage` to `fms_models.py` (`db_table = 'fms_...'`), expand `FmsRbacService` roles.
- **Phase B (Service Hardening & Adapters):** Upgrade `fms_hardening_services.py` (overlapping assignment check, compliance expiry guard, stale GPS detection, TMS trip eligibility & assignment, incident->claim escalation, maintenance safety release, outbox DLQ/replay).
- **Phase C (API, Migration & Seed):** Migrate `fms.0004_*`, seed new enterprise tables safely (`fms_enterprise_seed.py`), expose `/api/v1/fms/` endpoints.
- **Phase D (UI & Verification):** Add `FmsEnterpriseOpsPage.tsx` under `/fms/*` + update navigation launchers; write and pass comprehensive `fms_tests.py`; verify `tsc && vite build`.

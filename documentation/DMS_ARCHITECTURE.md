# GlobSuite Last-Mile Delivery Application (`apps.dms`) — Architecture & Phase Plan

- **Product:** GlobSuite Last-Mile Delivery Application (`GlobSuite DMS`)
- **Tagline:** Simplifying Global Logistics • Powered by Dobroz
- **Preserved Stack:** Django + DRF + SimpleJWT + `drf_spectacular` (Backend `/api/v1/dms/*`), React 18 + TypeScript + Vite 5 (Frontend `/dms/*`, `/track/:token`).
- **Naming Convention:** Dedicated `backend/apps/dms/` (`dms_*`) and `frontend-web/src/pages/dms/` (`Dms*` / `dms_*`), all DB tables prefixed with `dms_`.

## System-of-Record Boundaries
| Module | Authoritative Domain | Integration Pattern |
|---|---|---|
| `apps.oms` | Commercial customer order & order commitments | Idempotent intake -> `dms_intake_items` + `dms_integration_messages` |
| `apps.wms` | Warehouse stock, pick/pack & parcel release | Handoff manifest -> `dms_delivery_jobs` / `dms_hub_scan_events` |
| `apps.tms` | Linehaul trips & route optimization proposals | Referenced via `DmsRoutePlanRef` (`dms_route_plan_refs`) |
| `apps.fms` | Vehicle master, inspections, grounding & telematics | Referenced via `DmsRoutePlanRef` + compliance readiness check |
| `apps.dms` | Hubs, zones, slots, capacity calendars, last-mile jobs, stops/packages, sortation, driver mobile execution, ePOD/OTP, failed attempts, COD, payouts, settlements, SLA clocks & exceptions | Core Last-Mile System of Record |
| `apps.billing` | Financial GL, invoices & payments | Triggered via `dms_integration_messages` outbox |

## Phase Roadmap
1. Phase 1: Repository Assessment & Architecture *(Complete)*
2. Phase 2: RBAC/ABAC (`zone` & `legal_entity_name` isolation), Capacity/OTP/SLA/Payout/Settlement/Outbox models (`0004_*`), APIs & Driver Mobile + Enterprise Ops UI *(Active)*
3. Phases 3–9: Automated address/serviceability pipelines, live telemetry hardware integrations (when external keys are configured), ERP invoice posting reconciliation, and extended regression coverage.

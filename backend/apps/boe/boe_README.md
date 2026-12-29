# GlobSuite Bill of Entry (BOE) Management System (`boe`)

## 1. Module & Naming Conventions
- **Backend App**: `backend/apps/boe/` (all module files prefixed with `boe_`)
- **Frontend App**: `frontend-web/src/pages/boe/` (all module files prefixed with `boe_` or `Boe`)
- **Database Tables**: Every relational table created by this product uses the `boe_` prefix (`boe_jurisdictions`, `boe_parties`, `boe_tariff_references`, `boe_exchange_rates`, `boe_checklist_templates`, `boe_workflow_definitions`, `boe_role_scopes`, `boe_support_elevations`, `boe_import_files`, `boe_shipments`, `boe_containers`, `boe_declarations`, `boe_declaration_shipments`, `boe_declaration_versions`, `boe_item_lines`, `boe_documents`, `boe_document_versions`, `boe_checklist_items`, `boe_broker_assignments`, `boe_filing_events`, `boe_customs_queries`, `boe_examinations`, `boe_assessments`, `boe_duty_components`, `boe_payments`, `boe_release_events`, `boe_deliveries`, `boe_amendments`, `boe_refund_claims`, `boe_audit_cases`, `boe_approvals`, `boe_tasks`, `boe_comments`, `boe_integration_configs`, `boe_integration_events`, `boe_report_jobs`, `boe_audit_logs`).

## 2. Database Migrations & Backup / Rollback Guidance
- Additive migrations live in `backend/apps/boe/migrations/`.
- Before running migrations on production MySQL 8.x:
  1. Take a consistent backup: `mysqldump --single-transaction --routines --triggers -u root -p globsuite > globsuite_pre_boe_backup.sql`
  2. Apply only BOE migrations: `python manage.py migrate boe`
  3. To roll back cleanly without touching other GlobSuite tables: `python manage.py migrate boe zero` (or restore from backup).
- **Never** truncate, drop, or reset an existing database.

## 3. Seed Synthetic Demo Data
```bash
cd backend
python manage.py boe_seed_demo
```

## 4. API Namespace & OpenAPI Docs
- REST API v1: `/api/v1/boe/`
- OpenAPI / Swagger UI: `/api/docs/`
- ReDoc: `/api/redoc/`

## 5. Jurisdictional & Legal Safeguards
- Duty rates, exchange rates, procedures, and declaration forms are stored as effective-dated, source-attributed jurisdiction data (`boe_jurisdictions`, `boe_tariff_references`, `boe_exchange_rates`) and are never hard-coded globally.
- Internal duty estimates (`is_official=False`) are strictly separated from official customs assessments (`is_official=True`).
- Internal workflow status (`internal_status`) is stored separately from official authority status (`official_customs_status`).
- AI HS suggestions and OCR extractions are non-binding aids stored separately from immutable source files and require qualified human confirmation.
- Gateway integrations ship with sandbox/mock adapters (`MOCK_SINGLE_WINDOW`, `MOCK_OCR_ENGINE`); live government/EDI channels require accredited credentials and end-to-end sandbox validation before go-live.

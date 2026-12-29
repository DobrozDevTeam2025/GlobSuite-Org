# GlobSuite Enterprise Security Assessment & Remediation Plan

## 1. Existing Repository Architecture & Stack
- **Backend:** Django + DRF + SimpleJWT + `drf_spectacular` (`backend/`), SQLite local dev (`local_dev.sqlite3`) and PostgreSQL/MySQL adapters (`config/settings.py`), 27 modular apps (`accounts`, `companies`, `products`, `licenses`, `subscriptions`, `billing`, `organization`, `roles`, `notifications`, `audit_logs`, `reports`, `tms`, `wms`, `dms`, `fms`, `freight`, `fourpl`, `aircargo`, `prodmgmt`, `cbm`, `barqr`, `bsnt`, `boe`, `lms`, `scm`, `oms`).
- **Frontend:** React 18.3 + TypeScript 5.4 + Vite 5.2 (`frontend-web/`), Axios client with JWT bearer header and refresh retry.

## 2. Existing Vulnerability Inventory (Observed Pre-Hardening)
| ID | Severity | Location | Vulnerability Description | Remediation Phase |
|---|---|---|---|---|
| **CRIT-01** | Critical | `apps/accounts/views.py` (`MFAVerifyView`, `LoginView`) | Hardcoded MFA backdoor (`if code == '123456'`), predictable unsigned `mfa_token`, user enumeration (`User not found` vs `Invalid password`), missing failed-login audit logs, no password reset API | Phase 1 (Auth & MFA) |
| **CRIT-02** | Critical | `apps/accounts/serializers.py` & `views.py` (`UserListCreateView`, `UserDetailView`) | Any authenticated employee could `POST`/`PATCH` users with `is_platform_admin=true`, `is_company_admin=true`, `company_role`, or `allowed_modules` (Privilege Escalation) | Phase 2 (RBAC & PrivEsc) |
| **CRIT-03** | Critical | `apps/barqr/barqr_views.py`, `apps/bsnt/bsnt_views.py`, `apps/cbm/cbm_views.py` | Internal ViewSets used `permission_classes = [AllowAny]` exposing reads & mutations without JWT auth | Phase 2 (API Auth) |
| **CRIT-04** | Critical | `apps/fourpl/fourpl_permissions.py`, `fourpl_views.py` | `ScopedFourplPermission.has_permission` always returned `True`; ViewSets & metrics lacked `company` queryset filtering (cross-tenant IDOR) | Phase 2 (Tenant Isolation) |
| **HIGH-01** | High | `config/settings.py` | `CORS_ALLOW_ALL_ORIGINS = True`, fallback insecure `SECRET_KEY`, missing DRF throttling (`AnonRateThrottle`/`UserRateThrottle`/`auth` burst limits), missing CSP/HSTS/X-Frame-Options/Referrer headers | Phase 1 (Core Hardening) |
| **HIGH-02** | High | `apps/roles/views.py`, `apps/companies/views.py` | Unchecked role creation (`RoleListCreateView`) and cross-tenant role assignment (`ManageUserRolesView`); non-admin company mutation via `CompanyDetailView` | Phase 2 (RBAC) |
| **HIGH-03** | High | `common/pagination.py` | `custom_exception_handler` returned raw `str(exc)` on 500 errors (information disclosure) | Phase 1 (Error Hygiene) |
| **HIGH-04** | High | `frontend-web/src/pages/auth/ForgotPasswordPage.tsx`, `MfaChallengePage.tsx` | Mocked UI forms without backend verification/reset requests; missing idle timeout auto-logout and AdminRoute guards | Phase 3 (Frontend Security) |
| **MED-01** | Medium | `apps/audit_logs/models.py` | `AuditLog` lacked ORM-level immutability guards against delete/update tampering | Phase 2 (Audit Integrity) |
| **MED-02** | Medium | File Upload / Download & Security Console | Missing centralized private document vault with magic-byte MIME validation, signed URL download tokens, branch/warehouse/department scopes, and 15-section Security Administration UI | Phase 3 (Security Admin & Vault) |

## 3. Incremental Remediation & Verification Plan
1. **Phase 1 — Core Hardening & Auth:** Complexity password validator + Argon2, RFC 6238 TOTP & server-verified OTP challenges (removing `'123456'` backdoor), unified generic login errors, failed-login audit logs, signed single-use password reset, logout + revoke-all-devices (`OutstandingToken` blacklist), DRF throttling, safe CORS/headers middleware, and safe 500 error masking.
2. **Phase 2 — RBAC, Privilege Escalation & IDOR Fixes:** Protect admin fields on `PlatformUserSerializer`, lock `UserListCreateView`/`RoleListCreateView`/`RoleDetailView`/`ManageUserRolesView`/`CompanyDetailView`, remove internal `AllowAny` across `barqr`/`bsnt`/`cbm`, isolate `fourpl` querysets by `company`, and enforce `AuditLog` immutability.
3. **Phase 3 — File Vault, 15-Section Security Administration Module & Frontend Guards:** Deploy `apps.security` (`sec_*` tables, `/api/v1/security/*`) + `SecurityAdminPage.tsx` (`/security-admin`), wire real `ForgotPasswordPage` / `MfaChallengePage` / idle timeout / `AdminRoute`, and add automated security tests (`apps.security.sec_tests`).

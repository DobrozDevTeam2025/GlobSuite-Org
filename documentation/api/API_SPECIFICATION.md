# GlobSuite - OpenAPI / REST API Specification (`/api/v1/`)

## 1. Authentication & Security Endpoints (`/api/v1/auth/`)
- `POST /api/v1/auth/login/`: Authenticate user, verify credentials, return JWT access + refresh tokens.
- `POST /api/v1/auth/token/refresh/`: Rotate refresh token and issue fresh access token.
- `POST /api/v1/auth/mfa/verify/`: Validate TOTP/SMS token when MFA is required.
- `POST /api/v1/auth/register-company/`: Public company signup endpoint with approval workflow triggering.
- `POST /api/v1/auth/forgot-password/`: Issue password reset verification link/code.
- `POST /api/v1/auth/reset-password/`: Apply new password using reset token.
- `GET  /api/v1/auth/me/`: Retrieve current authenticated profile, role, company, permitted modules, and portal redirect.

## 2. Company & Distribution Management (`/api/v1/companies/`, `/api/v1/distribution/`)
- `GET    /api/v1/companies/`: List companies (Platform Admin views all; Distributors view downstream sub-tree).
- `POST   /api/v1/companies/`: Create new company tenant.
- `GET    /api/v1/companies/{id}/`: Retrieve detailed company profile.
- `PUT    /api/v1/companies/{id}/`: Update company details, limits, contact info.
- `POST   /api/v1/companies/{id}/approve/`: Approve pending registration.
- `POST   /api/v1/companies/{id}/reject/`: Reject pending registration.
- `POST   /api/v1/companies/{id}/suspend/`: Suspend company and all sub-branches.
- `POST   /api/v1/companies/{id}/activate/`: Reactivate company.
- `GET    /api/v1/distribution/tree/`: Interactive distribution tree hierarchy (with expand, collapse, and product statistics).
- `POST   /api/v1/distribution/assign-parent/`: Reassign distribution parent with anti-circular validation.

## 3. Product & Module Management (`/api/v1/products/`, `/api/v1/product-modules/`)
- `GET    /api/v1/products/`: List all products (Platform Admin views catalog; Tenants view authorized products).
- `POST   /api/v1/products/`: Create new product definition.
- `GET    /api/v1/products/{id}/`: Retrieve product specifications and module breakdown.
- `PUT    /api/v1/products/{id}/`: Update product details.
- `GET    /api/v1/products/{id}/modules/`: List modules for a given product.
- `POST   /api/v1/products/{id}/modules/`: Define new module (e.g. Shipment, Fleet, Tracking).
- `POST   /api/v1/products/allocate/`: Allocate product quota and permitted modules to a downstream company.
- `GET    /api/v1/products/my-allocations/`: List allocations available to current distributor.

## 4. Online & Offline License Management (`/api/v1/licenses/`, `/api/v1/license-validation/`)
- `GET    /api/v1/licenses/`: List licenses (filtered by tenant / downstream scope).
- `POST   /api/v1/licenses/generate/`: Generate new license key for a customer within allocated quota.
- `GET    /api/v1/licenses/{id}/`: Retrieve license detail and activation status.
- `POST   /api/v1/licenses/{id}/renew/`: Renew license term.
- `POST   /api/v1/licenses/{id}/revoke/`: Revoke license immediately.
- `POST   /api/v1/license-validation/activate/`: Online product activation (installation binding + machine fingerprint).
- `POST   /api/v1/license-validation/validate/`: Validate online license key and module entitlement.
- `POST   /api/v1/license-validation/heartbeat/`: Periodic health ping reporting device/user utilization.
- `POST   /api/v1/licenses/offline/generate-request/`: Client generates offline activation request file (`.gsreq`).
- `POST   /api/v1/licenses/offline/sign-request/`: Portal admin/license server signs `.gsreq` and generates signed `.lic` file.
- `POST   /api/v1/license-validation/offline-verify/`: Local / verification test endpoint verifying Ed25519 digital signature.

## 5. Subscription & Billing (`/api/v1/subscriptions/`, `/api/v1/billing/`, `/api/v1/pricing/`, `/api/v1/commissions/`)
- `GET    /api/v1/subscriptions/plans/`: List subscription plans.
- `POST   /api/v1/subscriptions/plans/`: Create new subscription plan.
- `GET    /api/v1/subscriptions/`: List active company subscriptions.
- `POST   /api/v1/subscriptions/subscribe/`: Create/upgrade subscription.
- `GET    /api/v1/pricing/rules/`: List hierarchical pricing rules.
- `POST   /api/v1/pricing/rules/`: Configure wholesale, distributor, reseller prices and discounts.
- `GET    /api/v1/commissions/statements/`: Commission statements and revenue sharing calculations.
- `GET    /api/v1/billing/invoices/`: List invoices.
- `POST   /api/v1/billing/invoices/`: Generate customer/distributor invoice.
- `POST   /api/v1/payments/process/`: Record and confirm verified payment transactions.

## 6. Organization Hierarchy & Tenant Users (`/api/v1/organization/`, `/api/v1/users/`, `/api/v1/roles/`)
- `GET    /api/v1/organization/hierarchy/`: Fetch company organization tree (Region -> Branch -> Unit -> Team).
- `POST   /api/v1/organization/levels/`: Define customized organization tier order.
- `POST   /api/v1/organization/units/`: Create organization node.
- `GET    /api/v1/organization/employees/`: List employees and unit assignments.
- `POST   /api/v1/organization/employees/`: Onboard employee.
- `GET    /api/v1/users/`: List tenant users.
- `POST   /api/v1/users/`: Invite / create user.
- `GET    /api/v1/roles/`: List custom roles and assigned permissions.
- `POST   /api/v1/roles/`: Create role with permission bindings.

## 7. Dashboards & Reports (`/api/v1/reports/dashboard/`)
- `GET    /api/v1/reports/dashboard/super-admin/`: Central platform KPIs, revenue, license counts, company growth.
- `GET    /api/v1/reports/dashboard/distributor/`: Distributor-specific KPIs (allocations, sub-distributors, commissions).
- `GET    /api/v1/reports/dashboard/customer/`: Customer-specific KPIs (active products, user seats, expiry timers).
- `GET    /api/v1/reports/audit-logs/`: Global and tenant-specific audit log trail.


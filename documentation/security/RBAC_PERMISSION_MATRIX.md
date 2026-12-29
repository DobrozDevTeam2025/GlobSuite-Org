# GlobSuite - Role-Based Access Control (RBAC) & Permission Matrix

## 1. Role Taxonomy

### 1.1 Platform-Level Roles (GlobSuite Master Team)
1. **GlobSuite Super Admin (`SUPER_ADMIN`)**: Complete platform sovereignty. All products, companies, global settings, key pairs, and financial rules.
2. **Platform Administrator (`PLATFORM_ADMIN`)**: Company onboarding, compliance approvals, system health, and audit inspection.
3. **Product Administrator (`PRODUCT_ADMIN`)**: Catalog definitions, module specifications, feature flag configurations.
4. **License Administrator (`LICENSE_ADMIN`)**: License key generation, offline request approval, key revocation, and quota adjustments.
5. **Finance Administrator (`FINANCE_ADMIN`)**: Global pricing policies, wholesale rate cards, commission settlements, and invoice processing.
6. **Support Administrator (`SUPPORT_ADMIN`)**: Read-only diagnostic access, system logs, and customer support impersonation (audited).

### 1.2 Company & Distributor Roles (Tenant-Level)
1. **Company Owner / Super Admin (`COMPANY_OWNER`)**: Master authority over the individual company tenant.
2. **Master Distributor Admin (`MASTER_DIST_ADMIN`)**: Manages Tier-1 distribution network, downstream sub-distributors, and wholesale product allocations.
3. **Distributor Admin (`DIST_ADMIN`)**: Manages sub-distributors and end-customer accounts within authorized territory.
4. **Reseller Admin (`RESELLER_ADMIN`)**: End-customer license provisioning and billing management within assigned quota.
5. **Department Admin (`DEPT_ADMIN`)**: Scoped administrative rights over a specific organizational department.
6. **Branch Admin (`BRANCH_ADMIN`)**: Scoped administrative rights over physical branch locations.
7. **Manager (`MANAGER`)**: Approvals for employee requests, departmental reporting, and task assignments.
8. **Employee (`EMPLOYEE`)**: Standard operational user accessing licensed product modules.

---

## 2. Granular Permission Matrix

| Capability / Resource | Super Admin | Platform Admin | License Admin | Master Dist | Dist Admin | Reseller | Company Admin | Dept Admin | Employee |
|---|---|---|---|---|---|---|---|---|---|
| **Global System Settings** | :white_check_mark: | :x: | :x: | :x: | :x: | :x: | :x: | :x: | :x: |
| **Manage Product Catalog** | :white_check_mark: | :white_check_mark: | :x: | :x: | :x: | :x: | :x: | :x: | :x: |
| **Approve Company Signups** | :white_check_mark: | :white_check_mark: | :x: | :white_check_mark: (Downstream) | :white_check_mark: (Downstream) | :x: | :x: | :x: | :x: |
| **Allocate Products to Downstream** | :white_check_mark: | :white_check_mark: | :white_check_mark: | :white_check_mark: | :white_check_mark: | :x: | :x: | :x: | :x: |
| **Generate Online Licenses** | :white_check_mark: | :white_check_mark: | :white_check_mark: | :white_check_mark: (Within Quota) | :white_check_mark: (Within Quota) | :white_check_mark: (Within Quota) | :x: | :x: | :x: |
| **Sign Offline License Files** | :white_check_mark: | :x: | :white_check_mark: | :x: | :x: | :x: | :x: | :x: | :x: |
| **Revoke Any License** | :white_check_mark: | :white_check_mark: | :white_check_mark: | :x: | :x: | :x: | :x: | :x: | :x: |
| **Set Wholesale Rate Cards** | :white_check_mark: | :white_check_mark: | :x: | :x: | :x: | :x: | :x: | :x: | :x: |
| **Set Resale Prices (Within Margin)**| :white_check_mark: | :x: | :x: | :white_check_mark: | :white_check_mark: | :white_check_mark: | :x: | :x: | :x: |
| **Manage Tenant Org Hierarchy** | :white_check_mark: | :x: | :x: | :white_check_mark: (Own) | :white_check_mark: (Own) | :white_check_mark: (Own) | :white_check_mark: | :x: | :x: |
| **Manage Tenant Users & Roles** | :white_check_mark: | :x: | :x: | :white_check_mark: (Own) | :white_check_mark: (Own) | :white_check_mark: (Own) | :white_check_mark: | :white_check_mark: (Dept) | :x: |
| **View Financial / Commission Reports**| :white_check_mark: | :white_check_mark: | :x: | :white_check_mark: (Own) | :white_check_mark: (Own) | :white_check_mark: (Own) | :white_check_mark: (Own) | :x: | :x: |
| **Access Licensed Product Modules** | :white_check_mark: | :x: | :x: | :white_check_mark: | :white_check_mark: | :white_check_mark: | :white_check_mark: | :white_check_mark: | :white_check_mark: |

---

## 3. Backend Authorization Enforcement

All permissions are strictly enforced on every Django REST API view and model method using custom DRF permission classes:
1. `IsPlatformSuperAdmin`: Verifies `request.user.is_platform_admin and role == 'SUPER_ADMIN'`.
2. `HasModuleAccess(module_code)`: Inspects active license for tenant and asserts `module_code in license.allowed_modules`.
3. `IsDownstreamAuthorized(company_id)`: Traverses the distribution tree to verify target company is within `request.user.company.downstream_ids`.
4. `WithinLicenseQuota(product_id)`: Checks remaining allocated licenses before granting issuance.


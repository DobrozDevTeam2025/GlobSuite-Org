# GlobSuite - Database Architecture & ER Diagram

## 1. Relational Entity Relationship Diagram

```mermaid
erDiagram
    COMPANIES ||--o{ COMPANY_REGISTRATIONS : "has"
    COMPANIES ||--o{ DISTRIBUTION_RELATIONSHIPS : "parent_of"
    COMPANIES ||--o{ DISTRIBUTION_RELATIONSHIPS : "child_of"
    COMPANIES ||--o{ PLATFORM_USERS : "employs"
    COMPANIES ||--o{ PRODUCT_ALLOCATIONS : "receives"
    COMPANIES ||--o{ LICENSES : "owns"
    COMPANIES ||--o{ SUBSCRIPTIONS : "subscribes_to"
    COMPANIES ||--o{ INVOICES : "billed_to"
    COMPANIES ||--o{ COMMISSION_TRANSACTIONS : "earns"
    COMPANIES ||--o{ ORGANIZATION_UNITS : "structures"

    COMPANY_TYPES ||--o{ COMPANIES : "categorizes"

    PRODUCTS ||--o{ PRODUCT_MODULES : "contains"
    PRODUCTS ||--o{ PRODUCT_ALLOCATIONS : "allocated_via"
    PRODUCTS ||--o{ LICENSES : "licensed_for"
    PRODUCTS ||--o{ SUBSCRIPTION_PLANS : "offered_in"

    SUBSCRIPTION_PLANS ||--o{ SUBSCRIPTIONS : "governs"
    SUBSCRIPTIONS ||--o{ LICENSES : "activates"

    LICENSES ||--o{ LICENSE_ACTIVATIONS : "binds_to"
    LICENSES ||--o{ LICENSE_VALIDATION_LOGS : "logs"
    LICENSES ||--o{ LICENSE_TRANSACTIONS : "tracks"

    PLATFORM_USERS ||--o{ TENANT_USER_ROLES : "assigned"
    TENANT_ROLES ||--o{ TENANT_USER_ROLES : "links_to"
    TENANT_ROLES ||--o{ TENANT_ROLE_PERMISSIONS : "grants"
    TENANT_PERMISSIONS ||--o{ TENANT_ROLE_PERMISSIONS : "defines"

    ORGANIZATION_LEVELS ||--o{ ORGANIZATION_UNITS : "defines_tier"
    ORGANIZATION_UNITS ||--o{ ORGANIZATION_UNITS : "parent_child"
    ORGANIZATION_UNITS ||--o{ EMPLOYEES : "houses"
    PLATFORM_USERS ||--o| EMPLOYEES : "linked_employee"

    INVOICES ||--o{ PAYMENTS : "paid_by"
    PRICING_RULES ||--o{ PRODUCT_ALLOCATIONS : "prices"
    COMMISSION_RULES ||--o{ COMMISSION_TRANSACTIONS : "governs"
```

---

## 2. Platform Database Tables (Global & Multi-Tenant Registry)

### 2.1 `company_types`
- `id` (INT, PK, Auto-Increment)
- `code` (VARCHAR(50), Unique) - `product_owner`, `master_distributor`, `distributor`, `sub_distributor`, `reseller`, `end_customer`
- `name` (VARCHAR(100))
- `can_distribute` (BOOLEAN) - Default false for end customers
- `max_downstream_depth` (INT) - Nullable for unlimited
- `created_at` (DATETIME)

### 2.2 `companies`
- `id` (BIGINT, PK, Auto-Increment)
- `uuid` (CHAR(36), Unique, Indexed)
- `company_type_id` (INT, FK -> `company_types.id`)
- `parent_company_id` (BIGINT, FK -> `companies.id`, Nullable, Indexed)
- `name` (VARCHAR(255), Indexed)
- `registration_number` (VARCHAR(100), Unique)
- `tax_id` (VARCHAR(100), Nullable)
- `website` (VARCHAR(255), Nullable)
- `business_email` (VARCHAR(255), Indexed)
- `phone_number` (VARCHAR(50))
- `country` (VARCHAR(100), Indexed)
- `state` (VARCHAR(100))
- `city` (VARCHAR(100))
- `address` (TEXT)
- `postal_code` (VARCHAR(20))
- `industry` (VARCHAR(100))
- `status` (ENUM('pending', 'active', 'suspended', 'rejected', 'terminated'), Default 'pending')
- `distribution_level` (INT, Default 0) - 0 = GlobSuite, 1 = Master, etc.
- `max_sub_distributor_limit` (INT, Default 10)
- `max_customer_limit` (INT, Default 50)
- `discount_limit_percentage` (DECIMAL(5,2), Default 0.00)
- `created_at` (DATETIME)
- `updated_at` (DATETIME)

### 2.3 `distribution_relationships`
- `id` (BIGINT, PK, Auto-Increment)
- `parent_id` (BIGINT, FK -> `companies.id`, Indexed)
- `child_id` (BIGINT, FK -> `companies.id`, Indexed)
- `relationship_type` (ENUM('master_distributor', 'distributor', 'reseller', 'customer'))
- `level_depth` (INT) - Relative depth from parent
- `path` (VARCHAR(1000), Indexed) - Materialized path: `/1/2/5/`
- `status` (ENUM('active', 'suspended', 'terminated'), Default 'active')
- `created_at` (DATETIME)

### 2.4 `platform_users`
- `id` (BIGINT, PK, Auto-Increment)
- `uuid` (CHAR(36), Unique, Indexed)
- `company_id` (BIGINT, FK -> `companies.id`, Nullable for GlobSuite SuperAdmin, Indexed)
- `email` (VARCHAR(255), Unique, Indexed)
- `username` (VARCHAR(150), Unique, Indexed)
- `password_hash` (VARCHAR(255))
- `first_name` (VARCHAR(150))
- `last_name` (VARCHAR(150))
- `phone_number` (VARCHAR(50), Nullable)
- `is_platform_admin` (BOOLEAN, Default False)
- `is_company_admin` (BOOLEAN, Default False)
- `is_active` (BOOLEAN, Default True)
- `is_verified` (BOOLEAN, Default False)
- `mfa_enabled` (BOOLEAN, Default False)
- `mfa_secret` (VARCHAR(255), Nullable)
- `failed_login_attempts` (INT, Default 0)
- `lockout_until` (DATETIME, Nullable)
- `last_login_at` (DATETIME, Nullable)
- `created_at` (DATETIME)
- `updated_at` (DATETIME)

### 2.5 `products`
- `id` (BIGINT, PK, Auto-Increment)
- `uuid` (CHAR(36), Unique, Indexed)
- `code` (VARCHAR(50), Unique, Indexed) - e.g., `GLOBSUITE_TMS`
- `name` (VARCHAR(255))
- `category` (VARCHAR(100), Indexed)
- `description` (TEXT)
- `version` (VARCHAR(50))
- `icon_url` (VARCHAR(500), Nullable)
- `status` (ENUM('active', 'inactive', 'deprecated'), Default 'active')
- `created_at` (DATETIME)
- `updated_at` (DATETIME)

### 2.6 `product_modules`
- `id` (BIGINT, PK, Auto-Increment)
- `product_id` (BIGINT, FK -> `products.id`, Indexed)
- `code` (VARCHAR(50), Indexed) - e.g., `SHIPMENT_MANAGEMENT`
- `name` (VARCHAR(255))
- `description` (TEXT)
- `is_core` (BOOLEAN, Default False)
- `is_active` (BOOLEAN, Default True)
- `created_at` (DATETIME)
- UNIQUE CONSTRAINT (`product_id`, `code`)

### 2.7 `product_allocations`
- `id` (BIGINT, PK, Auto-Increment)
- `allocator_company_id` (BIGINT, FK -> `companies.id`, Indexed)
- `recipient_company_id` (BIGINT, FK -> `companies.id`, Indexed)
- `product_id` (BIGINT, FK -> `products.id`, Indexed)
- `allocated_licenses_quota` (INT, Default 0)
- `used_licenses_count` (INT, Default 0)
- `allowed_modules` (JSON) - List of authorized module codes
- `can_redistribute` (BOOLEAN, Default False)
- `custom_wholesale_price` (DECIMAL(12,2), Nullable)
- `status` (ENUM('active', 'suspended', 'revoked'), Default 'active')
- `created_at` (DATETIME)
- `updated_at` (DATETIME)

### 2.8 `subscription_plans`
- `id` (BIGINT, PK, Auto-Increment)
- `product_id` (BIGINT, FK -> `products.id`, Indexed)
- `name` (VARCHAR(100)) - `Starter`, `Professional`, `Business`, `Enterprise`, `Custom`
- `billing_cycle` (ENUM('monthly', 'quarterly', 'annual', 'perpetual'))
- `base_price` (DECIMAL(12,2))
- `currency` (CHAR(3), Default 'USD')
- `user_limit` (INT, Default 5)
- `device_limit` (INT, Default 10)
- `storage_limit_gb` (INT, Default 10)
- `grace_period_days` (INT, Default 7)
- `features` (JSON)
- `is_active` (BOOLEAN, Default True)
- `created_at` (DATETIME)

### 2.9 `subscriptions`
- `id` (BIGINT, PK, Auto-Increment)
- `uuid` (CHAR(36), Unique, Indexed)
- `company_id` (BIGINT, FK -> `companies.id`, Indexed)
- `plan_id` (BIGINT, FK -> `subscription_plans.id`, Indexed)
- `start_date` (DATETIME)
- `end_date` (DATETIME, Nullable for perpetual)
- `status` (ENUM('trial', 'active', 'grace_period', 'expired', 'suspended', 'cancelled'), Default 'active')
- `auto_renew` (BOOLEAN, Default True)
- `created_at` (DATETIME)
- `updated_at` (DATETIME)

### 2.10 `licenses`
- `id` (BIGINT, PK, Auto-Increment)
- `license_key` (VARCHAR(100), Unique, Indexed)
- `license_type` (ENUM('online', 'offline'), Default 'online')
- `company_id` (BIGINT, FK -> `companies.id`, Indexed)
- `product_id` (BIGINT, FK -> `products.id`, Indexed)
- `subscription_id` (BIGINT, FK -> `subscriptions.id`, Nullable, Indexed)
- `parent_distributor_id` (BIGINT, FK -> `companies.id`, Nullable, Indexed)
- `direct_distributor_id` (BIGINT, FK -> `companies.id`, Nullable, Indexed)
- `max_users` (INT, Default 10)
- `max_devices` (INT, Default 20)
- `allowed_modules` (JSON) - Allowed module codes
- `installation_id` (VARCHAR(255), Nullable, Indexed)
- `machine_fingerprint_hash` (VARCHAR(255), Nullable)
- `signature_algorithm` (VARCHAR(50), Default 'Ed25519')
- `digital_signature` (TEXT, Nullable)
- `issued_at` (DATETIME)
- `expires_at` (DATETIME, Nullable)
- `grace_period_days` (INT, Default 7)
- `status` (ENUM('draft', 'allocated', 'active', 'expired', 'suspended', 'revoked'), Default 'draft')
- `created_at` (DATETIME)
- `updated_at` (DATETIME)

### 2.11 `license_activations`
- `id` (BIGINT, PK, Auto-Increment)
- `license_id` (BIGINT, FK -> `licenses.id`, Indexed)
- `installation_id` (VARCHAR(255), Indexed)
- `machine_fingerprint` (TEXT)
- `hardware_specs` (JSON) - CPU ID, Motherboard UUID, MAC addresses
- `os_info` (VARCHAR(255))
- `activated_ip` (VARCHAR(45))
- `activated_at` (DATETIME)
- `last_heartbeat_at` (DATETIME)
- `status` (ENUM('active', 'deactivated', 'revoked'), Default 'active')

### 2.12 `license_validation_logs`
- `id` (BIGINT, PK, Auto-Increment)
- `license_id` (BIGINT, FK -> `licenses.id`, Indexed)
- `validation_type` (ENUM('online_api', 'offline_file_import', 'heartbeat'))
- `request_ip` (VARCHAR(45))
- `machine_fingerprint` (VARCHAR(255), Nullable)
- `is_valid` (BOOLEAN)
- `reason` (VARCHAR(255), Nullable)
- `timestamp` (DATETIME, Indexed)

### 2.13 `pricing_rules` & `commission_rules`
- Multi-tier wholesale, distributor, reseller, and end-customer pricing schedules.
- Margin controls: Min selling price, maximum allowable discount, percentage/fixed commission rates.
- `commission_transactions`: Distributor commission accruals, payout references, invoice linkage.

### 2.14 `invoices` & `payments`
- Multi-currency invoices with line items, tax percentage, gross/net amounts, distributor revenue share breakdown, payment gateway transaction IDs, and receipt documents.

---

## 3. Tenant Organizational Database Tables

### 3.1 `organization_levels`
- `id` (BIGINT, PK, Auto-Increment)
- `company_id` (BIGINT, FK -> `companies.id`, Indexed)
- `level_order` (INT) - e.g., 1=Region, 2=Zone, 3=Division, 4=Department, 5=Branch, 6=Unit, 7=Team
- `name` (VARCHAR(100))
- `description` (TEXT, Nullable)

### 3.2 `organization_units`
- `id` (BIGINT, PK, Auto-Increment)
- `company_id` (BIGINT, FK -> `companies.id`, Indexed)
- `level_id` (BIGINT, FK -> `organization_levels.id`, Indexed)
- `parent_unit_id` (BIGINT, FK -> `organization_units.id`, Nullable, Indexed)
- `name` (VARCHAR(255), Indexed)
- `code` (VARCHAR(50), Indexed)
- `manager_user_id` (BIGINT, FK -> `platform_users.id`, Nullable)
- `created_at` (DATETIME)

### 3.3 `employees`
- `id` (BIGINT, PK, Auto-Increment)
- `company_id` (BIGINT, FK -> `companies.id`, Indexed)
- `user_id` (BIGINT, FK -> `platform_users.id`, Nullable, Unique, Indexed)
- `unit_id` (BIGINT, FK -> `organization_units.id`, Indexed)
- `employee_code` (VARCHAR(50), Indexed)
- `job_title` (VARCHAR(100))
- `department` (VARCHAR(100))
- `date_of_joining` (DATE)
- `status` (ENUM('active', 'on_leave', 'terminated'), Default 'active')


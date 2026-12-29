# GlobSuite Enterprise - Complete Credentials, Roles & Login Directory

Every account in this document has been created and verified in the **MySQL** `globsuite` database.
You can log in using either the **Email Address** OR the **Username**.

---

## 1. GlobSuite Sovereign / Platform Authority (GlobSuite HQ)
> **Access Level**: Platform Administration  
> **Dashboard Redirect**: `/admin/dashboard`

| # | Role & Responsibilities | Email | Username | Password | Scope & Entitlements |
|---|---|---|---|---|---|
| 1 | **Master Super Admin** | `admin@globsuite.io` | `globsuite_admin` | `Admin@123456` | Master Sovereign Root; full control over all companies, products, licenses, and global settings |
| 2 | **Platform Operations Admin** | `ops@globsuite.io` | `globsuite_ops` | `Admin@123456` | System health, background workers (Celery/Redis), server infrastructure |
| 3 | **Product Catalog Admin** | `products@globsuite.io` | `globsuite_products` | `Admin@123456` | Manages TMS, WMS, FMS, LMS, SCM suites, core vs add-on module catalog, and version releases |
| 4 | **Licensing Authority Admin** | `licenses@globsuite.io` | `globsuite_license` | `Admin@123456` | Cryptographic engine authority; signs tamper-proof Ed25519 offline licenses, validates hardware bindings |
| 5 | **Finance & Settlement Admin** | `finance@globsuite.io` | `globsuite_finance` | `Admin@123456` | Wholesale & tier pricing rules, automatic 15% distributor commission settlements, billing ledgers |
| 6 | **Customer Support Admin** | `support@globsuite.io` | `globsuite_support` | `Admin@123456` | Cross-tenant support tickets, account unlocks, security compliance audit log review |

---

## 2. Multi-Level Distribution Network
> **Access Level**: Distributor Portal  
> **Dashboard Redirect**: `/distributor/dashboard`

| # | Tier & Role | Company & Location | Email | Username | Password | Distribution Capabilities |
|---|---|---|---|---|---|---|
| 7 | **Tier 1: Master Distributor Admin** | TransAsia Logistics Group (Singapore) | `admin@transasia-logistics.com` | `transasia_admin` | `Distributor@123` | Master distributor for APAC region; allocated 150 TMS licenses, can sub-allocate to Tier 2 |
| 8 | **Tier 1: Master Dist Operations Mgr** | TransAsia Logistics Group (Singapore) | `manager@transasia-logistics.com` | `transasia_mgr` | `Distributor@123` | Quota monitoring and regional allocation approvals |
| 9 | **Tier 2: Regional Distributor Admin** | Bharat Freight Network (Mumbai, India) | `admin@bharatfreight.in` | `bharat_admin` | `Distributor@123` | Regional distributor for India; allocated 50 TMS licenses from TransAsia |
| 10 | **Tier 2: Regional Dist Sales Lead** | Bharat Freight Network (Mumbai, India) | `sales@bharatfreight.in` | `bharat_sales` | `Distributor@123` | Regional sales, retail quote generation, customer license activations |
| 11 | **Tier 3: Sub-Distributor Admin** | Apollo Logistics Distribution (Malaysia) | `admin@apollodist.my` | `apollo_admin` | `Distributor@123` | Tier 3 sub-distributor covering Southeast Asia retail delivery clients |
| 12 | **Tier 4: Value-Added Reseller (VAR)** | NorthStar Cargo Systems (Delhi, India) | `partner@northstarcargo.com` | `northstar_partner` | `Reseller@123` | Direct retail vendor selling single and multi-seat customer packages |

---

## 3. End Customer Tenant (Apex Express Logistics)
> **Access Level**: Customer Tenant Portal  
> **Dashboard Redirect**: `/tenant/dashboard`

| # | Persona & Role | Email | Username | Password | Organization Level & Unit |
|---|---|---|---|---|---|
| 13 | **Customer Executive / MD** | `admin@apexexpress.in` | `apex_admin` | `Customer@123` | Executive HQ (Tenant Root Admin) |
| 14 | **Branch Manager (Pune Branch)** | `branch.pune@apexexpress.in` | `apex_branch_pune` | `Customer@123` | Pune Central Branch (`BR-PUNE-01`) |
| 15 | **Fleet Operations Head** | `dept.fleet@apexexpress.in` | `apex_fleet_admin` | `Customer@123` | Fleet Operations & Dispatch Dept (`DEPT-FLEET-OPS`) |
| 16 | **Western Zone Operations Manager** | `manager.ops@apexexpress.in` | `apex_ops_mgr` | `Customer@123` | Western Zone HQ (`ZONE-WEST`) |
| 17 | **Central Dispatcher / Staff** | `dispatcher@apexexpress.in` | `apex_dispatcher` | `Customer@123` | Waybill generation, consignment tracking, manifests |
| 18 | **Fleet Driver (Mobile App User)** | `driver.john@apexexpress.in` | `apex_driver01` | `Customer@123` | Mobile delivery driver; route navigation, contactless ePOD |

---

## 4. Direct Enterprise Client (No Distributor Middleman)
> **Access Level**: Customer Tenant Portal  
> **Dashboard Redirect**: `/tenant/dashboard`

| # | Role & Responsibilities | Company | Email | Username | Password |
|---|---|---|---|---|---|
| 19 | **Direct Customer IT Admin** | Nordic Supply Line AB (Stockholm, Sweden) | `admin@nordicsupply.se` | `nordic_admin` | `Customer@123` |
| 20 | **Supply Chain & Logistics Mgr** | Nordic Supply Line AB (Stockholm, Sweden) | `logistics@nordicsupply.se` | `nordic_logistics` | `Customer@123` |

---

## 5. API Login Endpoint

- **Endpoint**: `POST /api/v1/auth/login/`
- **Request Body**:
  ```json
  {
    "username_or_email": "admin@globsuite.io",
    "password": "Admin@123456",
    "remember_me": true
  }
  ```
- **Response**: Returns JWT `access` token (60 min), `refresh` token (7 days), `portal_type`, and target `dashboard_url`.


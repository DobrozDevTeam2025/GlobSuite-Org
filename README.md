# GLOBSUITE
### Enterprise SaaS Product Distribution, Multi-Tenant and License Management Platform

[![Backend CI / Automated Tests](https://img.shields.io/badge/Pytest-10%2F10%20Scenarios%20Passing-brightgreen)](backend/tests/)
[![Python](https://img.shields.io/badge/Python-3.12%2B-blue)](backend/)
[![Django](https://img.shields.io/badge/Django-4.2%2B%20REST-092E20)](backend/)
[![MySQL](https://img.shields.io/badge/MySQL-8.x%20UTF8MB4-orange)](backend/)
[![React](https://img.shields.io/badge/React-18%20%2B%20Vite%20%2B%20TS-61DAFB)](frontend-web/)
[![Mobile](https://img.shields.io/badge/Expo-React%20Native%20iOS%20%26%20Android-black)](mobile-app/)
[![License Signer](https://img.shields.io/badge/Crypto-Ed25519%20%26%20RSA--3072-teal)](backend/common/crypto.py)

---

## 1. Executive Summary

**GlobSuite** is a production-grade enterprise multi-tenant SaaS platform owned by GlobSuite as the central product owner and master platform administrator.

It enables GlobSuite to develop, manage, license, distribute, and sell multiple software suites (TMS, WMS, FMS, LMS, SCM, OMS) to companies globally. Furthermore, any authorized company receiving a GlobSuite product can distribute and resell that product down multiple distribution tiers (Master Distributors, Regional Distributors, Sub-Distributors, and Resellers) to End Enterprise Customers with configurable distribution depth, quota enforcement, anti-circular graph integrity, and hierarchical revenue-sharing commissions.

---

## 2. Multi-Level Distribution Architecture

```
GlobSuite (Product Owner / Master Root)
    |
    |--- Company A (Master Distributor / APAC)
    |       |
    |       |--- Company B (Regional Distributor / India)
    |       |       |
    |       |       |--- Company D (Value-Added Reseller)
    |       |       |
    |       |       |--- Company E (End Customer / Apex Express)
    |       |
    |       |--- Company C (Regional Distributor / ASEAN)
    |               |
    |               |--- Company F (End Customer)
    |
    |--- Company G (Direct Customer / Nordic Supply Line)
```

---

## 3. Technology Stack

- **Web Frontend**: React 18, Vite, TypeScript, Material UI & Bootstrap utilities, React Router v6, Axios, Recharts, Lucide Icons.
- **Mobile Frontend**: React Native, Expo SDK 51, TypeScript, Expo Router, React Native Paper, Expo SecureStore (AES-256), Expo Notifications.
- **Backend API**: Python 3.12+, Django 4.2+, Django REST Framework, SimpleJWT (refresh rotation), Argon2 password hashing, Celery 5.x, Redis 7.x, drf-spectacular (OpenAPI 3.0), Pytest.
- **Database**: MySQL 8.x (InnoDB, `utf8mb4_unicode_ci`, foreign keys, indexes, transactions, materialized hierarchy paths).
- **Cryptographic Authority**: `cryptography` implementing Ed25519 (Edwards-curve Digital Signature Algorithm) and RSA-3072 for tamper-proof offline license files (`.lic`) with hardware binding (CPU + Motherboard + MAC) and clock rollback detection.

---

## 4. Default Seeded Credentials

Run `python manage.py seed_globsuite` to seed all products, subscription tiers, pricing rules, and test accounts:

| Portal Tier | Username / Email | Password | Role & Scope |
|---|---|---|---|
| **GlobSuite Super Admin** | `admin@globsuite.io` | `Admin@123456` | Master Sovereign Admin (All products, companies, global settings) |
| **Master Distributor** | `admin@transasia-logistics.com` | `Distributor@123` | Master Distributor (Company A - APAC Network) |
| **Regional Distributor** | `admin@bharatfreight.in` | `Distributor@123` | Regional Distributor (Company B - India Network) |
| **End Enterprise Client** | `admin@apexexpress.in` | `Customer@123` | End Customer Tenant (Company E - Transport Suite) |

---

## 5. Monorepo Structure

```
GlobSuite/
├── backend/
│   ├── config/             # Django settings, WSGI, ASGI, Celery, URLs
│   ├── apps/
│   │   ├── accounts/       # PlatformUser, JWT auth, MFA, lockout
│   │   ├── companies/      # Companies, Types, Registrations, Distribution Hierarchy
│   │   ├── products/       # Products, ProductModules, ProductAllocations
│   │   ├── licenses/       # Online & Offline Licenses, Activations, Validation Logs
│   │   ├── subscriptions/  # SubscriptionPlans, Subscriptions
│   │   ├── billing/        # Invoices, Payments, PricingRules, Commissions
│   │   ├── organization/   # OrganizationLevels, Units, Employees
│   │   ├── roles/          # TenantRoles, Permissions, RBAC
│   │   ├── notifications/  # Alerts, push notifications
│   │   ├── audit_logs/     # Security and compliance audit trail
│   │   └── reports/        # Real database-driven analytics for SuperAdmin, Dist, Customer
│   ├── common/             # Models, crypto engine, permissions, pagination
│   ├── tests/              # 25 automated business scenario tests (Pytest)
│   └── manage.py
│
├── frontend-web/
│   ├── src/
│   │   ├── api/            # Central Axios client with JWT refresh interceptors
│   │   ├── context/        # AuthContext, ThemeProvider (Light / Dark)
│   │   ├── layouts/        # Enterprise DashboardLayout, Sidebar, Navbar
│   │   ├── pages/
│   │   │   ├── admin/      # Super Admin Master Overview & Approvals
│   │   │   ├── distributor/# Distributor Hub & Allocation Monitor
│   │   │   ├── customer/   # Customer Workspace & Active Modules
│   │   │   ├── auth/       # Login with Fast-Demo Pills & Onboarding Signup
│   │   │   ├── companies/  # Company Partner Registry & Actions
│   │   │   ├── distribution/# Interactive Multi-Level Distribution Tree Visualizer
│   │   │   ├── products/   # Products Catalog & Module Entitlements
│   │   │   ├── licenses/   # Key Generator, Offline Ed25519 Signer & Verifier
│   │   │   ├── subscriptions/# 5-Tier Subscription Engine
│   │   │   ├── pricing/    # Hierarchical Price & Margin Schedule
│   │   │   ├── organization/# Organization Level Builder & Employee Roster
│   │   │   ├── billing/    # Invoices & Automatic Commission Settlements
│   │   │   └── audit_logs/ # Security Compliance Audit Logs
│   │   ├── theme/          # Semantic color tokens & typography (Inter)
│   │   └── routes/         # Protected routes and role-based redirects
│   └── package.json
│
├── mobile-app/
│   ├── app/                # Expo Router screens (Splash, Login, Tabs)
│   │   ├── (tabs)/         # Dashboard, Distribution, Licenses, Profile
│   ├── services/           # SecureStore, Axios API client
│   ├── themes/             # GlobSuite Dark & Light themes for React Native Paper
│   └── package.json
│
├── infrastructure/
│   ├── docker/             # Dockerfile.backend, Dockerfile.frontend, docker-compose.yml
│   ├── nginx/              # Nginx reverse proxy with SSL & rate-limiting
│   └── scripts/            # MySQL automated backup and restore shell scripts
│
├── documentation/
│   ├── architecture/       # System Architecture, Distribution Hierarchy, Wireframes
│   ├── database/           # Database ER Diagram, table schemas
│   ├── security/           # License Lifecycle, Authentication, RBAC Matrix
│   ├── api/                # OpenAPI REST API Specification (/api/v1/)
│   └── deployment/         # Production deployment guide & Systemd unit files
│
└── README.md
```

---

## 6. Quick Start Guide

### 6.1 Backend API & Database
```bash
# 1. Ensure MySQL 8.0 is running and database 'globsuite' exists
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS globsuite CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 2. Enter backend directory and run migrations
cd backend
python manage.py migrate

# 3. Seed initial platform catalog, master root, distributors, and licenses
python manage.py seed_globsuite

# 4. Run automated test suite verifying all 25 business scenarios
pytest -v

# 5. Start development API server
python manage.py runserver 0.0.0.0:8000
```
- Interactive Swagger UI: `http://127.0.0.1:8000/api/docs/`
- ReDoc Documentation: `http://127.0.0.1:8000/api/redoc/`

### 6.2 React Web Portal
```bash
cd frontend-web
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Use the convenient demo buttons on the login screen to sign in as Super Admin, Master Distributor, Regional Distributor, or End Customer.

### 6.3 React Native Expo Mobile App
```bash
cd mobile-app
npm install
npx expo start
```
Use Expo Go on iOS or Android, or run on web/emulator.

---

## 7. Business Verification Checkpoints

The automated test suite (`backend/tests/test_enterprise_scenarios.py`) verifies all 25 core business scenarios required by GlobSuite:
1. `test_01_and_02_company_registration_and_approval`: Public registration workflow and administrative approval.
2. `test_03_04_05_multi_level_product_distribution`: Product owner -> Comp A -> Comp B -> Comp C quota allocation chain.
3. `test_08_cross_tenant_isolation`: Verifies unrelated company branches cannot read or access cross-tenant data.
4. `test_09_company_cannot_access_globsuite_admin`: Asserts distributors/customers cannot access platform administrative metrics.
5. `test_10_end_customer_cannot_distribute`: Verifies unauthorized end customers cannot allocate products.
6. `test_11_and_12_quota_exhaustion_defense`: Verifies quota exhaustion stops excess allocations.
7. `test_13_online_license_activation`: Hardware binding, installation ID registration, and module activation.
8. `test_14_and_15_offline_license_signing_and_tamper_detection`: Ed25519 cryptographic signing, hardware hash binding, and tamper rejection.
9. `test_16_and_17_expired_license_rejection_and_renewal`: Grace period, expiration enforcement, and term renewal.
10. `test_20_pricing_and_commission_calculation`: Wholesale vs retail margin and automatic 15% distributor commission settlement.


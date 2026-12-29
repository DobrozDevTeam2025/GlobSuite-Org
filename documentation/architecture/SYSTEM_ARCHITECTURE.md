# GlobSuite - System Architecture Specification

## 1. Executive Summary & High-Level Architecture

GlobSuite is an enterprise-grade multi-tenant SaaS product distribution, licensing, and organization management platform. The platform is architected with a single unified business logic layer (Django 4.2+ / Python 3.12+) serving both the React Web Portal and the React Native Expo Mobile Application via versioned REST APIs (`/api/v1/`).

```mermaid
flowchart TB
    subgraph Clients["Client Layer (Cross-Platform)"]
        WebAdmin["React 18 + Vite Web App\n(GlobSuite Master Central Portal)"]
        WebTenant["React 18 + Vite Web App\n(Company Enterprise Tenant Portal)"]
        MobileApp["React Native Expo App (iOS & Android)\n(Unified Role-Based Mobile Portal)"]
    end

    subgraph Gateway["Edge & Gateway Layer"]
        NginxLB["Nginx Reverse Proxy & SSL Termination\n(Rate Limiting, CORS, Security Headers)"]
    end

    subgraph BackendCluster["Application Layer (Django 4.2+ REST Framework)"]
        API["Django Core REST API Engine\n(SimpleJWT, drf-spectacular, Argon2)"]
        TenantGuard["Tenant & Distribution Authorization Guard\n(Strict ID isolation, Hierarchy Traversal)"]
        CryptoEngine["Cryptographic Licensing Engine\n(Ed25519 & RSA-3072 Signature Authority)"]
        BillingEngine["Hierarchical Pricing & Commission Engine\n(Multi-tier Margin & Invoice Calculator)"]
    end

    subgraph AsyncCluster["Asynchronous Background Layer"]
        CeleryWorker["Celery 5.x Workers\n(License Expiry, Renewal Reminders, Invoices)"]
        CeleryBeat["Celery Beat Scheduler\n(Periodic Health & Commission Audits)"]
        RedisBroker["Redis 7.x In-Memory Store\n(Celery Broker, Cache & Session Rate Limits)"]
    end

    subgraph PersistenceCluster["Storage Layer"]
        MySQL["MySQL 8.x Database (InnoDB, UTF8MB4)\n(Platform & Tenant Schema, Multi-Tenant Isolation)"]
        Storage["S3-Compatible Object Storage\n(Digitally Signed License Files, Invoices, Company Assets)"]
    end

    subgraph EdgeClients["Edge Installations (On-Premises / Air-Gapped)"]
        AirGapClient["Customer Air-Gapped Enterprise System\n(Local Machine Fingerprint & Ed25519 Public Key Verifier)"]
    end

    WebAdmin -->|HTTPS / JSON REST| NginxLB
    WebTenant -->|HTTPS / JSON REST| NginxLB
    MobileApp -->|HTTPS / JSON REST| NginxLB
    NginxLB --> API
    API --> TenantGuard
    TenantGuard --> CryptoEngine
    TenantGuard --> BillingEngine
    API --> MySQL
    API --> RedisBroker
    CeleryWorker --> RedisBroker
    CeleryBeat --> RedisBroker
    CeleryWorker --> MySQL
    API --> Storage
    CryptoEngine -.->|Export Signed .lic File| AirGapClient
```

---

## 2. Component Breakdown

### 2.1 Web Frontend (React 18, Vite, TypeScript)
- **Framework**: React 18, Vite, TypeScript.
- **UI Frameworks**: Material UI (MUI v5) and Bootstrap 5 utilities, styled with GlobSuite semantic design tokens.
- **State Management**: Redux Toolkit / Zustand with typed slices.
- **Routing**: React Router v6 with declarative Protected Routes and Role-Based Guards.
- **Data Fetching**: Axios client with interceptors for JWT access/refresh token rotation and global error handling.
- **Charts & Data**: Recharts and interactive Lucide icon set.
- **Forms & Validation**: React Hook Form with Zod schemas.

### 2.2 Mobile Frontend (React Native, Expo, TypeScript)
- **Framework**: React Native 0.74+, Expo SDK 51+, TypeScript.
- **UI & Components**: React Native Paper with GlobSuite brand styling.
- **Navigation**: Expo Router (file-based routing with tab and stack layouts).
- **Security**: Expo SecureStore for encrypted token storage (AES-256).
- **Push Notifications**: Expo Notifications with Firebase Cloud Messaging (FCM) integration.
- **Caching**: Local offline storage with license status safeguards.

### 2.3 Backend Engine (Python 3.12+, Django, Django REST Framework)
- **API Framework**: Django REST Framework (DRF) 3.15+.
- **Authentication**: `djangorestframework-simplejwt` with refresh token rotation and blacklist.
- **Documentation**: OpenAPI 3.0 / Swagger generated via `drf-spectacular`.
- **Password Security**: Argon2 / PBKDF2 with salt.
- **Cryptographic Authority**: `cryptography` library implementing Ed25519 (Edwards-curve Digital Signature Algorithm) and RSA-3072 for tamper-proof digital license files.

### 2.4 Database & Persistence (MySQL 8.x)
- **Engine**: MySQL 8.x InnoDB, UTF8MB4 character set with `utf8mb4_unicode_ci`.
- **Multi-Tenancy Strategy**: Shared database architecture with strict tenant isolation enforced at the ORM Manager/QuerySet level and cross-checked by service-layer policies.
- **Transactional Integrity**: ACID transactions for license allocation, wallet/commission deduction, and company hierarchy mutations.

---

## 3. Multi-Tenant Isolation Strategy

1. **Logical Isolation**:
   - Every tenant table contains a non-nullable `tenant_id` (foreign key to `companies`).
   - Custom Django ORM `TenantManager` and `TenantQuerySet` automatically filter queries by `request.user.company_id`.
   - Super Admin bypass is strictly isolated to the platform management namespace.

2. **Hierarchical Traversal Protection**:
   - A distributor can only query companies within its downstream subtree (determined by recursive CTE or transitive closure table).
   - Cross-branch queries are blocked at the database and serializer layers with `403 Forbidden`.

3. **Future Extensibility**:
   - Schema-per-tenant or database-per-tenant routing hooks are integrated into Django's database router architecture for dedicated enterprise tier customers.


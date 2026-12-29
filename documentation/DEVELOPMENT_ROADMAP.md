# GlobSuite - Comprehensive Development Roadmap

## Phase Execution Overview

```mermaid
flowchart LR
    P1["Phase 1: Architecture, Setup, DB & Auth"] --> P2["Phase 2: Multi-Level Distribution & Products"]
    P2 --> P3["Phase 3: Online & Offline Cryptographic Licensing"]
    P3 --> P4["Phase 4: Subscriptions, Pricing & Multi-Tier Commissions"]
    P4 --> P5["Phase 5: Dynamic Org Hierarchy & RBAC"]
    P5 --> P6["Phase 6: React Web & React Native Expo Mobile"]
    P6 --> P7["Phase 7: Security Audit, Test Scenarios & Production Config"]
```

---

## Detailed Phase Breakdown

### Phase 1: Foundation, MySQL Database, and Master Auth
- Django 4.2+ core project configuration with MySQL 8.x (InnoDB, UTF8MB4).
- Custom `User` model, `CompanyType`, and `Company` models.
- JWT Authentication with `SimpleJWT`, password hashing with Argon2/PBKDF2.
- Brute-force protection, account lockout, and MFA/TOTP flow.
- Company registration endpoint with approval workflow hooks.
- Seed platform roles, superadmin user, and default company types.

### Phase 2: Multi-Level Distribution & Product Management
- Multi-tier company tree: Product Owner -> Master Distributor -> Distributor -> Reseller -> End Customer.
- Distribution relationships, materialized paths, depth limits, cycle detection.
- Product catalog management (TMS, WMS, FMS, LMS, SCM, etc.) and granular product modules.
- Product allocation engine: Allocator -> Recipient with quota enforcement and module subsets.
- Distributor downstream viewing and management (isolation safeguards).

### Phase 3: Cryptographic Online & Offline Licensing
- Online licensing: Key generation, activation, installation binding, heartbeat, revocation.
- Offline licensing: Machine fingerprinting (CPU/Motherboard/MAC), `.gsreq` request files.
- Cryptographic authority: Ed25519 digital signature signing and local verification engine.
- Anti-tamper controls: Clock rollback protection, hardware mutation detection, expiry limits.
- License transaction logs and validation audit trail.

### Phase 4: Subscriptions, Hierarchical Pricing & Commissions
- Subscription plans (Starter, Professional, Business, Enterprise, Custom).
- Multi-tier pricing rules: Wholesale, Distributor, Reseller, Customer price schedules.
- Margin controls: Min selling price, max discount percentage.
- Automatic commission calculations, revenue sharing, and distributor invoice statements.
- Payment recording and receipt verification.

### Phase 5: Dynamic Tenant Organization Hierarchy & RBAC
- Separate tenant org structure: Region -> Zone -> Division -> Department -> Branch -> Unit -> Team.
- Organization levels builder, units, and employee onboarding.
- Granular RBAC permissions: View, Create, Edit, Delete, Approve, Reject, Export, License Allocation.
- Backend DRF permission classes enforcing tenant isolation and module access.

### Phase 6: Web Portal (React/Vite/TS) & Mobile App (React Native Expo)
- React 18 Web Portal with Vite, TypeScript, MUI, Bootstrap, Lucide icons, Recharts.
- Light and Dark mode switching using semantic CSS variables and tokens.
- Interactive distribution tree visualizer with search, filter, expand/collapse.
- React Native Expo application with Expo Router, React Native Paper, SecureStore.
- Role-based mobile dashboards and push notification support.

### Phase 7: Verification, Automated Testing & Deployment Configuration
- 25 automated business scenario tests (Pytest/Django test runner).
- Nginx configuration with SSL, rate limiting, and reverse proxying.
- Celery worker and Celery Beat schedule for license expiry and billing audits.
- Docker compose orchestration and production backup scripts.
- Final user documentation and delivery verification.


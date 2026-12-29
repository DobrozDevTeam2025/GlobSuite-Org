# GlobSuite - UI/UX Design System & Layout Wireframes

## 1. Design System & Semantic Color Tokens

### 1.1 Palette Specifications
```css
:root {
  /* Primary Brand Navy & Blue */
  --gs-primary-navy: #142B4A;
  --gs-secondary-navy: #1E3A5F;
  --gs-primary-blue: #2563EB;
  --gs-secondary-blue: #3B82F6;
  --gs-teal-accent: #0D9488;

  /* Status Colors */
  --gs-success-green: #16A34A;
  --gs-warning-amber: #D97706;
  --gs-error-red: #DC2626;
  --gs-info-blue: #0284C7;

  /* Light Theme Tokens */
  --gs-bg-light: #F8FAFC;
  --gs-card-light: #FFFFFF;
  --gs-text-primary-light: #0F172A;
  --gs-text-secondary-light: #64748B;
  --gs-border-light: #E2E8F0;

  /* Dark Theme Tokens */
  --gs-bg-dark: #0B1220;
  --gs-sidebar-dark: #111C2E;
  --gs-card-dark: #162235;
  --gs-text-primary-dark: #F1F5F9;
  --gs-text-secondary-dark: #94A3B8;
  --gs-border-dark: #29384D;
}
```

### 1.2 Typography Hierarchy (Inter Font)
- **Page Titles**: 26px / 32px Line Height, Semi-Bold (600)
- **Section Titles**: 20px / 28px Line Height, Medium (500)
- **Card Titles & Subheaders**: 16px / 24px Line Height, Medium (500)
- **Body Text**: 14px / 20px Line Height, Regular (400)
- **Table Data & Small Text**: 13px / 18px Line Height, Regular (400)
- **Captions & Metadata Badges**: 12px / 16px Line Height, Medium (500)

---

## 2. Web Layout Wireframes

### 2.1 GlobSuite Central Management Portal
```
+----------------------------------------------------------------------------------------------------+
|  [GS GLOBSUITE]  Search products, companies...      [🔔 3] [☀️/🌙] [Admin Profile ▾]               |
+-------------------+--------------------------------------------------------------------------------+
|  📊 Dashboard     |  Super Admin Overview                                                          |
|  🏢 Companies     |  +--------------------+ +--------------------+ +--------------------+          |
|  🌳 Distribution  |  | Total Companies: 42| | Active Licenses:184| | Monthly Rev: $84.5k|          |
|  📦 Products      |  +--------------------+ +--------------------+ +--------------------+          |
|  🔑 Licenses      |                                                                                |
|  💳 Subscriptions |  Distribution Growth Chart [Recharts Area] | Pending Approvals (3)             |
|  💰 Pricing & Comm|  +-----------------------------------------+ +-------------------------------+  |
|  🛡️ RBAC & Roles  |  |                                         | | TechCorp Ltd (Distributor) [✓]|  |
|  📝 Audit Logs    |  |     _/\_/\_                             | | SwiftLogistics (Customer)  [✓]|  |
|  ⚙️ Settings      |  +-----------------------------------------+ +-------------------------------+  |
+-------------------+--------------------------------------------------------------------------------+
```

### 2.2 Company Enterprise Tenant Portal
```
+----------------------------------------------------------------------------------------------------+
|  [🏢 Company Logo] TransGlobal Express     Licensed: TMS, WMS   [🔔] [☀️/🌙] [Company Admin ▾]     |
+-------------------+--------------------------------------------------------------------------------+
|  📊 Overview      |  Company Control Panel                                                         |
|  👥 Organization  |  +--------------------+ +--------------------+ +--------------------+          |
|  🌿 Department/Br |  | Active Staff: 142  | | TMS Modules: 5/5   | | License Expiry: 312d|         |
|  📦 Licensed Apps |  +--------------------+ +--------------------+ +--------------------+          |
|  🔑 License Key   |                                                                                |
|  📑 Billing       |  Organization Tree:                                                            |
|  📈 Reports       |  HQ (North America)                                                            |
|  🔒 Users & Roles |    ├── Operations Division                                                     |
|                   |    │     ├── Dispatch Unit (18 members)                                        |
|                   |    │     └── Fleet Safety Team (6 members)                                     |
|                   |    └── Freight Division                                                        |
+-------------------+--------------------------------------------------------------------------------+
```

### 2.3 Mobile App Wireframes (React Native Expo)
```
+-----------------------+     +-----------------------+     +-----------------------+
|  GlobSuite Mobile     |     |  Distribution Tree    |     |  License & Products   |
|  Good morning, Vivek  |     |  < Back               |     |  < Back               |
+-----------------------+     +-----------------------+     +-----------------------+
| [Active Products: 3]  |     | 🏢 TransGlobal Corp   |     | GlobSuite TMS v4.2    |
| [Staff Members: 84]   |     |   ├── 🏬 Apex Freight |     | Key: LIC-2026-TMS-88  |
| [License: Active ✓]   |     |   └── 🏬 Blue Ocean   |     | Status: Active ✓      |
+-----------------------+     |                       |     +-----------------------+
| Quick Actions:        |     | [Filter by Region]    |     | Permitted Modules:    |
| [👥 Add User]         |     |                       |     | • Shipment Mgmt ✓     |
| [🔑 View License]     |     |                       |     | • Freight Mgmt ✓      |
| [📊 Run Report]       |     |                       |     | • Fleet Tracking ✓    |
+-----------------------+     +-----------------------+     +-----------------------+
| [Home] [Tree] [More]  |     | [Home] [Tree] [More]  |     | [Home] [Tree] [More]  |
+-----------------------+     +-----------------------+     +-----------------------+
```


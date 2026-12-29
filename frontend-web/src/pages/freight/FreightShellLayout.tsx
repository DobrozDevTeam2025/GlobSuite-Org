import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  DollarSign,
  FileCheck,
  FileText,
  FolderGit2,
  Globe,
  Layers,
  LayoutDashboard,
  MapPin,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  Tag,
  Users,
} from 'lucide-react';
import { freightApi } from './freight_api';
import './freight_theme.css';

const FREIGHT_PRODUCTS_ITEMS = [
  { label: 'Ocean Freight Forwarding (FCL/LCL)', path: '/freight/ocean' },
  { label: 'Air Freight Forwarding (MAWB/CASS)', path: '/freight/air' },
  { label: 'Road, Rail & Intermodal Drayage', path: '/freight/solutions/road-rail' },
  { label: "Buyer's Consolidation & CFS PO Mgmt", path: '/freight/solutions/buyer-consol' },
  { label: 'Airfreight ULD Load Planning & Contour', path: '/freight/solutions/uld-planning' },
  { label: 'IATA CASS Airline Billing Reconciliation', path: '/freight/solutions/cass-reconciliation' },
  { label: 'Port Community Systems (PCS) & Gate', path: '/freight/solutions/pcs-gate' },
  { label: 'Regulatory Manifests (AMS/ICS2/AFR)', path: '/freight/solutions/regulatory-manifests' },
  { label: 'EU CBAM & EUDR Deforestation Engine', path: '/freight/solutions/cbam-eudr' },
  { label: 'FMC OSRA 2022 D&D Dispute Portal', path: '/freight/solutions/osra-disputes' },
  { label: 'Duty Drawback & Customs Refunds', path: '/freight/solutions/duty-drawback' },
  { label: 'ATA Carnet & Temporary Import Tracking', path: '/freight/solutions/ata-carnet' },
  { label: 'Dangerous Goods (DG / HAZMAT / MDGF)', path: '/freight/solutions/dangerous-goods' },
  { label: 'SOLAS VGM Compliance (EDI VERMAS)', path: '/freight/solutions/solas-vgm' },
  { label: 'Customs Brokerage & Bonded Transit', path: '/freight/customs' },
  { label: 'Letter of Credit (L/C UCP 600) Checker', path: '/freight/solutions/lc-compliance' },
  { label: 'Marine Insurance & General Average', path: '/freight/solutions/general-average' },
  { label: 'Multimodal Green Carbon Ledger (GLEC)', path: '/freight/solutions/carbon-esg' },
  { label: 'Overseas Agent 50/50 Profit-Share', path: '/freight/solutions/agent-accounting' },
  { label: 'FX Hedging & Forward Contracts', path: '/freight/solutions/fx-hedging' },
];

export const FreightShellLayout: React.FC = () => {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState('ALL');
  const [branches, setBranches] = useState<any[]>([]);
  const [excCount, setExcCount] = useState(0);
  const [globalSearch, setGlobalSearch] = useState('');

  const isProductActive = FREIGHT_PRODUCTS_ITEMS.some(
    (item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
  );

  useEffect(() => {
    if (isProductActive) setProductsOpen(true);
  }, [isProductActive]);

  useEffect(() => {
    Promise.all([freightApi.getBranches(), freightApi.getExceptions()])
      .then(([b, e]) => {
        setBranches(Array.isArray(b) ? b : []);
        const unresolved = (Array.isArray(e) ? e : []).filter((x: any) => !x.is_resolved).length;
        setExcCount(unresolved);
      })
      .catch(() => {});
  }, []);

  const opsLinks = [
    { label: 'CRM, Leads & Partner Onboarding', path: '/freight/ops/crm', icon: Users },
    { label: 'Enquiries & RFQ Tender Center', path: '/freight/enquiries-quotes', icon: FileText },
    { label: 'Tariff & Rate Management', path: '/freight/ops/tariffs', icon: Tag },
    { label: 'Quotation Engine & Margin Approvals', path: '/freight/ops/quotations', icon: FileCheck },
    { label: 'Bookings & Master Job Management', path: '/freight/shipments', icon: Boxes },
    { label: 'Central Document Vault (e-Sign)', path: '/freight/ops/documents', icon: FolderGit2 },
    { label: 'Milestone & Exception Workbench', path: '/freight/ops/exceptions', icon: AlertTriangle },
  ];

  const adminLinks = [
    { label: 'Network Hierarchy (Branches & LOCODE)', path: '/freight/admin/network', icon: Network },
    { label: 'Users, Roles (26) & ABAC Scopes', path: '/freight/personas', icon: Users },
    { label: 'Integration Gateway (EDI/XML/PCS)', path: '/freight/admin/integrations', icon: Globe },
    { label: 'Audit Logs & Security Trails', path: '/freight/admin/audit-logs', icon: Shield },
  ];

  return (
    <div className="frt-shell">
      <aside className={`frt-sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="Freight Navigation Drawer">
        <div className="frt-sidebar-head">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <div className="frt-head-text">
              <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#FFFFFF' }}>GlobSuite Freight</div>
            </div>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="frt-nav-link"
              style={{ width: '32px', justifyContent: 'center', padding: '6px', background: 'rgba(255,255,255,0.08)' }}
              aria-label={collapsed ? 'Expand Freight sidebar' : 'Collapse Freight sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            </button>
          </div>
        </div>

        <nav className="frt-sidebar-nav">
          {/* A. Direct Top Items */}
          <NavLink to="/freight" end className={({ isActive }) => `frt-nav-link ${isActive ? 'active' : ''}`} title="Global Freight Control Tower">
            <LayoutDashboard size={16} />
            <span className="frt-link-label">Global Freight Control Tower</span>
          </NavLink>
          <NavLink to="/freight/live-map" className={({ isActive }) => `frt-nav-link ${isActive ? 'active' : ''}`} title="Live Multimodal Tracking Map">
            <MapPin size={16} />
            <span className="frt-link-label">Live Multimodal Tracking Map</span>
          </NavLink>

          {/* B. Products & Solutions (Collapsible Accordion Only) */}
          <button
            type="button"
            onClick={() => (collapsed ? (setCollapsed(false), setProductsOpen(true)) : setProductsOpen((o) => !o))}
            aria-expanded={productsOpen}
            className={`frt-nav-link ${isProductActive && !productsOpen ? 'active' : ''}`}
            title="Products & Solutions"
          >
            <Layers size={16} />
            <span className="frt-link-label" style={{ flex: 1 }}>Products &amp; Solutions</span>
            <ChevronDown
              size={14}
              className="frt-link-label"
              style={{ transform: productsOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}
            />
          </button>
          <div className={`frt-acc-body ${productsOpen ? 'open' : ''}`}>
            <div className="frt-acc-inner">
              {FREIGHT_PRODUCTS_ITEMS.map((item) => (
                <NavLink key={item.path} to={item.path} className={({ isActive }) => `frt-nav-link ${isActive ? 'active' : ''}`} style={{ fontSize: '12px', padding: '6px 9px' }}>
                  <span className="frt-link-label">{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>

          {/* C. Operations & Commercial */}
          <div className="frt-group-title">Operations &amp; Commercial</div>
          {opsLinks.map((lnk) => {
            const Icon = lnk.icon;
            return (
              <NavLink key={lnk.path} to={lnk.path} className={({ isActive }) => `frt-nav-link ${isActive ? 'active' : ''}`} title={lnk.label}>
                <Icon size={15} />
                <span className="frt-link-label">{lnk.label}</span>
              </NavLink>
            );
          })}

          {/* D. Billing & Finance Hub */}
          <div className="frt-group-title">Billing &amp; Finance Hub</div>
          <NavLink to="/freight/billing" className={({ isActive }) => `frt-nav-link ${isActive ? 'active' : ''}`} title="Job Costing & Invoicing Center">
            <DollarSign size={15} />
            <span className="frt-link-label">Job Costing &amp; Invoicing</span>
          </NavLink>

          {/* E. Analytics & Reporting Hub */}
          <div className="frt-group-title">Analytics &amp; Reporting</div>
          <NavLink to="/freight/reports" className={({ isActive }) => `frt-nav-link ${isActive ? 'active' : ''}`} title="Executive & Compliance Reports Center">
            <BarChart3 size={15} />
            <span className="frt-link-label">Reports Center (15 Suites)</span>
          </NavLink>

          {/* F. Administration & Configuration */}
          <div className="frt-group-title">Administration &amp; Config</div>
          {adminLinks.map((lnk) => {
            const Icon = lnk.icon;
            return (
              <NavLink key={lnk.path} to={lnk.path} className={({ isActive }) => `frt-nav-link ${isActive ? 'active' : ''}`} title={lnk.label}>
                <Icon size={15} />
                <span className="frt-link-label">{lnk.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="frt-main">
        <header className="frt-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#5B6B7A' }} />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search Job #, MBL/HBL, MAWB, UN-LOCODE..."
                style={{ padding: '6px 10px 6px 30px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12.5px', width: '260px' }}
              />
            </div>

            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              aria-label="Active Branch Scope"
              style={{ padding: '6px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12.5px', background: '#FFFFFF' }}
            >
              <option value="ALL">All Global Branches (Tenant Scope)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.branch_code}>
                  {b.branch_code} — {b.unlocode} ({b.timezone})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <NavLink to="/freight/ops/exceptions" className="frt-badge frt-badge-info" style={{ textDecoration: 'none' }}>
              <Bell size={12} /> {excCount} Open Exceptions
            </NavLink>
            <span className="frt-badge frt-badge-success">
              <Activity size={12} /> EDI 315 / PCS Live
            </span>
          </div>
        </header>

        <main className="frt-content">
          <Outlet context={{ selectedBranch, globalSearch }} />
        </main>
      </div>
    </div>
  );
};

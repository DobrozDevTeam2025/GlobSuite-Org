import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  ClipboardCheck,
  DollarSign,
  FileCheck,
  FileWarning,
  Globe,
  Inbox,
  Layers,
  LayoutDashboard,
  MapPin,
  Network,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Shield,
  Sliders,
  Truck,
  Users,
} from 'lucide-react';
import './dms_theme.css';

const SOLUTIONS_ITEMS = [
  { label: 'Multi-Modal Freight & Port Drayage Hand-off', path: '/dms/solutions/drayage' },
  { label: 'Cross-Border Clearance & Doorstep DDP/DDU', path: '/dms/solutions/cross-border' },
  { label: 'Parcel & Package Delivery Management', path: '/dms/jobs' },
  { label: 'Heavy, Bulky & White-Glove Logistics', path: '/dms/solutions/white-glove' },
  { label: 'Cold Chain & Temperature-Monitored (IoT)', path: '/dms/solutions/cold-chain' },
  { label: 'HAZMAT & Dangerous Goods Handling', path: '/dms/solutions/hazmat' },
  { label: 'PUDO, Retail Hubs & Smart Locker Network', path: '/dms/solutions/pudo-lockers' },
  { label: 'Returnable Transport Items & RTI Tracking', path: '/dms/solutions/rti-assets' },
  { label: 'Reverse Logistics & Returns (RMA)', path: '/dms/returns' },
  { label: 'Fleet Working Hours, Tachograph & ELD', path: '/dms/solutions/eld-compliance' },
  { label: 'Green Logistics & Carbon Engine (GLEC / ISO 14083)', path: '/dms/solutions/carbon-esg' },
  { label: 'Carrier & 3PL Marketplace Procurement', path: '/dms/carrier-network' },
];

export const DmsShellLayout: React.FC = () => {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [solutionsOpen, setSolutionsOpen] = useState(false);
  const [selectedHub, setSelectedHub] = useState('ALL');
  const [globalSearch, setGlobalSearch] = useState('');

  const isSolutionActive = SOLUTIONS_ITEMS.some(
    (s) => location.pathname === s.path || location.pathname.startsWith(`${s.path}/`)
  );

  useEffect(() => {
    if (isSolutionActive) {
      setSolutionsOpen(true);
    }
  }, [isSolutionActive]);

  const opsLinks = [
    { label: 'Driver Mobile Execution App', path: '/dms/driver-mobile', icon: Activity },
    { label: 'Capacity, Payouts & Outbox Ops', path: '/dms/enterprise-ops', icon: Sliders },
    { label: 'Intake & Ingestion Queue', path: '/dms/intake', icon: Inbox },
    { label: 'Planning, Route Waves & Sequencing', path: '/dms/dispatch', icon: Truck },
    { label: 'Hub Inbound, Sortation & Cross-Dock', path: '/dms/hub-sortation', icon: Boxes },
    { label: 'Loading Verification & Gate-Out', path: '/dms/loading-manifests', icon: PackageCheck },
    { label: 'Exceptions Workbench & Reschedule', path: '/dms/exceptions', icon: AlertTriangle },
    { label: 'Proof of Delivery (POD) Audit', path: '/dms/pod-viewer', icon: FileCheck },
    { label: 'COD Float & Financial Reconciliation', path: '/dms/cod-finance', icon: DollarSign },
    { label: 'Claims, Incidents & Investigations', path: '/dms/claims', icon: FileWarning },
  ];

  const adminLinks = [
    { label: 'Automation & Workflow Modes', path: '/dms/admin/automation', icon: Sliders },
    { label: 'Network Hierarchy (Hubs, Zones, Lockers)', path: '/dms/admin/network', icon: Network },
    { label: 'Service Catalogue & SLA Rules', path: '/dms/admin/services', icon: Settings },
    { label: 'Users, Roles (22) & ABAC Scopes', path: '/dms/personas', icon: Users },
    { label: 'Integration Gateway (Webhooks & EDI)', path: '/dms/admin/integrations', icon: Globe },
    { label: 'Audit Logs & Security Trails', path: '/dms/admin/audit-logs', icon: Shield },
  ];

  return (
    <div className="dms-shell">
      {/* 2-Tier DMS Navigation Drawer */}
      <aside className={`dms-sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="DMS Navigation Drawer">
        <div className="dms-sidebar-head">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <div className="dms-head-text">
              <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#FFFFFF' }}>GlobSuite DMS</div>
            </div>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="dms-nav-link"
              style={{ width: '32px', justifyContent: 'center', padding: '6px', background: 'rgba(255,255,255,0.08)' }}
              aria-label={collapsed ? 'Expand DMS sidebar' : 'Collapse DMS sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            </button>
          </div>
        </div>

        <nav className="dms-sidebar-nav">
          {/* A. Direct Top Items */}
          <NavLink to="/dms" end className={({ isActive }) => `dms-nav-link ${isActive ? 'active' : ''}`} title="Control Tower Dashboard">
            <LayoutDashboard size={16} />
            <span className="dms-link-label">Control Tower Dashboard</span>
          </NavLink>
          <NavLink to="/dms/live-map" className={({ isActive }) => `dms-nav-link ${isActive ? 'active' : ''}`} title="Live Fleet & Stop Execution Map">
            <MapPin size={16} />
            <span className="dms-link-label">Live Fleet &amp; Stop Map</span>
          </NavLink>

          {/* B. Products & Solutions (Collapsible Submenu Accordion Only) */}
          <button
            type="button"
            onClick={() => (collapsed ? (setCollapsed(false), setSolutionsOpen(true)) : setSolutionsOpen((o) => !o))}
            aria-expanded={solutionsOpen}
            className={`dms-nav-link ${isSolutionActive && !solutionsOpen ? 'active' : ''}`}
            title="Products & Solutions"
          >
            <Layers size={16} />
            <span className="dms-link-label" style={{ flex: 1 }}>Products &amp; Solutions</span>
            <ChevronDown
              size={14}
              className="dms-link-label"
              style={{ transform: solutionsOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}
            />
          </button>

          <div className={`dms-acc-body ${solutionsOpen ? 'open' : ''}`}>
            <div className="dms-acc-inner">
              {SOLUTIONS_ITEMS.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `dms-nav-link ${isActive ? 'active' : ''}`}
                  style={{ fontSize: '11.5px', padding: '6px 8px' }}
                >
                  <span className="dms-link-label">{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>

          {/* C. Operations & Planning */}
          <div className="dms-group-title">Operations &amp; Planning</div>
          {opsLinks.map((lnk) => {
            const Icon = lnk.icon;
            return (
              <NavLink key={lnk.path} to={lnk.path} className={({ isActive }) => `dms-nav-link ${isActive ? 'active' : ''}`} title={lnk.label}>
                <Icon size={15} />
                <span className="dms-link-label">{lnk.label}</span>
              </NavLink>
            );
          })}

          {/* D. Analytics & Reporting Hub */}
          <div className="dms-group-title">Analytics &amp; Reporting</div>
          <NavLink to="/dms/reports" className={({ isActive }) => `dms-nav-link ${isActive ? 'active' : ''}`} title="Executive & Compliance Reports Center">
            <BarChart3 size={15} />
            <span className="dms-link-label">Reports Center (9 Suites)</span>
          </NavLink>

          {/* E. Administration & Configuration */}
          <div className="dms-group-title">Administration &amp; Config</div>
          {adminLinks.map((lnk) => {
            const Icon = lnk.icon;
            return (
              <NavLink key={lnk.path} to={lnk.path} className={({ isActive }) => `dms-nav-link ${isActive ? 'active' : ''}`} title={lnk.label}>
                <Icon size={15} />
                <span className="dms-link-label">{lnk.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Main DMS Execution Viewport */}
      <div className="dms-main">
        <div className="dms-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <select
              aria-label="Active Hub Switcher"
              value={selectedHub}
              onChange={(e) => setSelectedHub(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12.5px', fontWeight: 600 }}
            >
              <option value="ALL">All Hubs &amp; Depots (Tenant Scope)</option>
              <option value="HUB-FRA-01">HUB-FRA-01 (Frankfurt Gateway)</option>
              <option value="HUB-RTM-02">HUB-RTM-02 (Rotterdam Cross-Dock)</option>
            </select>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '9px', color: '#5B6B7A' }} />
              <input
                aria-label="Global DMS Search"
                placeholder="Search DMS job #, order, barcode..."
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                style={{ padding: '6px 10px 6px 30px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12.5px', width: '240px' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="dms-badge dms-badge-info">
              <Activity size={12} /> UTC Synced
            </span>
            <span className="dms-badge dms-badge-success">
              <ClipboardCheck size={12} /> 22-Role ABAC Active
            </span>
            <Bell size={16} color="#5B6B7A" aria-label="DMS Alerts" />
          </div>
        </div>

        <div className="dms-content">
          <Outlet context={{ selectedHub, globalSearch }} />
        </div>
      </div>
    </div>
  );
};

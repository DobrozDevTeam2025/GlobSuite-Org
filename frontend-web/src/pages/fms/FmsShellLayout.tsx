import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  ChevronDown,
  ClipboardCheck,
  Cpu,
  Globe,
  Layers,
  LayoutDashboard,
  MapPin,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react';
import { fmsApi } from './fms_api';
import './fms_theme.css';

const FMS_PRODUCTS_ITEMS = [
  { label: 'Commercial Vehicle & Asset Registry', path: '/fms/vehicles' },
  { label: 'Trailer Tracking & Smart Cargo Sensing', path: '/fms/solutions/cargo-sensing' },
  { label: 'Driver Management & Qualifications', path: '/fms/drivers' },
  { label: 'AI Video Safety & Driver Coaching', path: '/fms/solutions/video-safety' },
  { label: 'Cross-Border Transit, Cabotage & e-Seals', path: '/fms/solutions/cabotage-eseals' },
  { label: 'Tachograph & ELD Compliance (HOS)', path: '/fms/solutions/eld-tachograph' },
  { label: 'Preventive Maintenance & Workshop', path: '/fms/maintenance' },
  { label: 'Vehicle Inspection & Defect Workflow', path: '/fms/inspections' },
  { label: 'Fuel, Charging & Energy Management', path: '/fms/fuel-energy' },
  { label: 'Tyre Lifecycle & TPMS Monitoring', path: '/fms/solutions/tyres-tpms' },
  { label: 'Returnable Transport Items (RTI & Pallets)', path: '/fms/solutions/rti-assets' },
  { label: 'Toll, Road Charges & PrePass (EETS)', path: '/fms/solutions/tolls-prepass' },
  { label: 'Incidents, Safety & Insurance Claims', path: '/fms/compliance-safety' },
  { label: 'Asset Procurement, Leasing & Depreciation', path: '/fms/solutions/leasing-procurement' },
  { label: 'Green Fleet & Carbon Engine (GLEC)', path: '/fms/solutions/carbon-esg' },
];

export const FmsShellLayout: React.FC = () => {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [selectedDepot, setSelectedDepot] = useState('ALL');
  const [depots, setDepots] = useState<any[]>([]);
  const [alertCount, setAlertCount] = useState(0);
  const [globalSearch, setGlobalSearch] = useState('');

  const isProductActive = FMS_PRODUCTS_ITEMS.some(
    (item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
  );

  useEffect(() => {
    if (isProductActive) setProductsOpen(true);
  }, [isProductActive]);

  useEffect(() => {
    Promise.all([fmsApi.getDepots(), fmsApi.getAlerts()])
      .then(([d, a]) => {
        setDepots(Array.isArray(d) ? d : []);
        const unack = (Array.isArray(a) ? a : []).filter((x: any) => !x.is_acknowledged).length;
        setAlertCount(unack);
      })
      .catch(() => {});
  }, []);

  const opsLinks = [
    { label: 'Vehicle & Driver Availability Board', path: '/fms/operations/availability', icon: ClipboardCheck },
    { label: 'TMS Trip Coordination & Dispatch', path: '/fms/dispatch', icon: Truck },
    { label: 'TMS Bridge & Readiness Gate', path: '/fms/operations/tms-bridge', icon: Truck },
    { label: 'Insurance Claims & Vendor SLAs', path: '/fms/operations/claims-vendors', icon: Shield },
    { label: 'Yard & Depot Management', path: '/fms/operations/yard', icon: Warehouse },
    { label: 'Exception & Alerts Workbench', path: '/fms/operations/alerts', icon: AlertTriangle },
  ];

  const adminLinks = [
    { label: 'Organisation & Depot Hierarchy', path: '/fms/admin/organisation', icon: Network },
    { label: 'Telematics & IoT Gateway', path: '/fms/admin/telematics', icon: Cpu },
    { label: 'Users, Roles (24) & ABAC Scopes', path: '/fms/personas', icon: Users },
    { label: 'Integration Gateway (TMS/EETS/Fuel)', path: '/fms/admin/integrations', icon: Globe },
    { label: 'Audit Logs & Security Trails', path: '/fms/admin/audit-logs', icon: Shield },
  ];

  return (
    <div className="fms-shell">
      <aside className={`fms-sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="FMS Navigation Drawer">
        <div className="fms-sidebar-head">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <div className="fms-head-text">
              <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#FFFFFF' }}>GlobSuite FMS</div>
            </div>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="fms-nav-link"
              style={{ width: '32px', justifyContent: 'center', padding: '6px', background: 'rgba(255,255,255,0.08)' }}
              aria-label={collapsed ? 'Expand FMS sidebar' : 'Collapse FMS sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            </button>
          </div>
        </div>

        <nav className="fms-sidebar-nav">
          {/* A. Direct Top Items */}
          <NavLink to="/fms" end className={({ isActive }) => `fms-nav-link ${isActive ? 'active' : ''}`} title="Fleet Control Tower Dashboard">
            <LayoutDashboard size={16} />
            <span className="fms-link-label">Fleet Control Tower</span>
          </NavLink>
          <NavLink to="/fms/live-map" className={({ isActive }) => `fms-nav-link ${isActive ? 'active' : ''}`} title="Live Telematics & Fleet Map">
            <MapPin size={16} />
            <span className="fms-link-label">Live Telematics &amp; Fleet Map</span>
          </NavLink>

          {/* B. Products & Solutions (Collapsible Accordion Only) */}
          <button
            type="button"
            onClick={() => (collapsed ? (setCollapsed(false), setProductsOpen(true)) : setProductsOpen((o) => !o))}
            aria-expanded={productsOpen}
            className={`fms-nav-link ${isProductActive && !productsOpen ? 'active' : ''}`}
            title="Products & Solutions"
          >
            <Layers size={16} />
            <span className="fms-link-label" style={{ flex: 1 }}>Products &amp; Solutions</span>
            <ChevronDown
              size={14}
              className="fms-link-label"
              style={{ transform: productsOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}
            />
          </button>
          <div className={`fms-acc-body ${productsOpen ? 'open' : ''}`}>
            <div className="fms-acc-inner">
              {FMS_PRODUCTS_ITEMS.map((item) => (
                <NavLink key={item.path} to={item.path} className={({ isActive }) => `fms-nav-link ${isActive ? 'active' : ''}`} style={{ fontSize: '12px', padding: '6px 9px' }}>
                  <span className="fms-link-label">{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>

          {/* C. Operations & Dispatch */}
          <div className="fms-group-title">Operations &amp; Dispatch</div>
          {opsLinks.map((lnk) => {
            const Icon = lnk.icon;
            return (
              <NavLink key={lnk.path} to={lnk.path} className={({ isActive }) => `fms-nav-link ${isActive ? 'active' : ''}`} title={lnk.label}>
                <Icon size={15} />
                <span className="fms-link-label">{lnk.label}</span>
              </NavLink>
            );
          })}

          {/* D. Analytics & Reporting Hub */}
          <div className="fms-group-title">Analytics &amp; Reporting Hub</div>
          <NavLink to="/fms/reports" className={({ isActive }) => `fms-nav-link ${isActive ? 'active' : ''}`} title="Fleet Reports Center">
            <BarChart3 size={15} />
            <span className="fms-link-label">Fleet Reports Center (11 Suites)</span>
          </NavLink>

          {/* E. Administration & Configuration */}
          <div className="fms-group-title">Administration &amp; Config</div>
          {adminLinks.map((lnk) => {
            const Icon = lnk.icon;
            return (
              <NavLink key={lnk.path} to={lnk.path} className={({ isActive }) => `fms-nav-link ${isActive ? 'active' : ''}`} title={lnk.label}>
                <Icon size={15} />
                <span className="fms-link-label">{lnk.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="fms-main">
        <header className="fms-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#5B6B7A' }} />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search fleet #, plate, VIN, driver..."
                style={{ padding: '6px 10px 6px 30px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12.5px', width: '240px' }}
              />
            </div>

            <select
              value={selectedDepot}
              onChange={(e) => setSelectedDepot(e.target.value)}
              aria-label="Active FMS Depot Scope"
              style={{ padding: '6px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12.5px', background: '#FFFFFF' }}
            >
              <option value="ALL">All Tenant Depots / Workshops</option>
              {depots.map((d) => (
                <option key={d.id} value={String(d.id)}>
                  {d.code} — {d.city} ({d.timezone || 'UTC'})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <NavLink to="/fms/operations/alerts" className="fms-badge fms-badge-info" style={{ textDecoration: 'none' }}>
              <Bell size={12} /> {alertCount} Active Alerts
            </NavLink>
            <span className="fms-badge fms-badge-success">
              <Activity size={12} /> Tenant Scoped • UTC
            </span>
          </div>
        </header>

        <main className="fms-content">
          <Outlet context={{ selectedDepot, globalSearch }} />
        </main>
      </div>
    </div>
  );
};

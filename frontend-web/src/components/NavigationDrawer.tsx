import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  ChevronDown,
  Headphones,
  Layers,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './NavigationDrawer.css';

interface ProductSubItem {
  label: string;
  path: string;
  matchPrefixes: string[];
  badge?: { text: string; tone: 'live' | 'ai' | 'boe' | 'iot' };
}

interface NavigationDrawerProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const PRODUCT_SUBMENU_ITEMS: ProductSubItem[] = [
  {
    label: 'Delivery Management System (DMS)',
    path: '/dms',
    matchPrefixes: ['/dms'],
    badge: { text: 'DMS', tone: 'live' },
  },
  {
    label: 'Fleet Management System (FMS)',
    path: '/fms',
    matchPrefixes: ['/fms'],
    badge: { text: 'FMS', tone: 'live' },
  },
  {
    label: 'Order Management System (OMS)',
    path: '/oms',
    matchPrefixes: ['/oms'],
    badge: { text: 'OMS', tone: 'live' },
  },
  {
    label: 'Supply Chain Management System (SCM)',
    path: '/scm',
    matchPrefixes: ['/scm'],
    badge: { text: 'SCM', tone: 'live' },
  },
  {
    label: 'Logistics Management System (LMS)',
    path: '/lms',
    matchPrefixes: ['/lms'],
    badge: { text: 'LMS', tone: 'live' },
  },
  {
    label: 'Transport Management System (TMS)',
    path: '/tms',
    matchPrefixes: ['/tms'],
    badge: { text: 'TMS', tone: 'live' },
  },
  {
    label: 'Warehouse Management System (WMS)',
    path: '/wms',
    matchPrefixes: ['/wms'],
    badge: { text: 'WMS', tone: 'live' },
  },
];

// Direct flat common & operational menu URLs (excluded from product auto-match)
const COMMON_ROUTE_PREFIXES = [
  '/tms/shipments',
  '/billing',
  '/boe/documents',
  '/companies',
  '/rbac',
  '/organization',
  '/support',
];

const isProductPathMatch = (pathname: string, item: ProductSubItem): boolean => {
  if (COMMON_ROUTE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return false;
  }
  return item.matchPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
};

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  mobileOpen,
  onCloseMobile,
}) => {
  const { user, portalType, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [productsOpen, setProductsOpen] = useState(true);

  const dashboardPath =
    portalType === 'super_admin'
      ? '/admin/dashboard'
      : portalType === 'distributor'
      ? '/distributor/dashboard'
      : '/portal/dashboard';

  const isAnyProductActive = PRODUCT_SUBMENU_ITEMS.some((item) =>
    isProductPathMatch(location.pathname, item)
  );

  // Auto-expand Products & Solutions when current URL matches any nested product route
  useEffect(() => {
    if (isAnyProductActive) {
      setProductsOpen(true);
    }
  }, [isAnyProductActive]);

  // Close mobile drawer after route change
  useEffect(() => {
    onCloseMobile();
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleProductsTrigger = () => {
    if (collapsed) {
      setCollapsed(false);
      setProductsOpen(true);
    } else {
      setProductsOpen((prev) => !prev);
    }
  };

  const isAdminUser = Boolean(user?.is_platform_admin || user?.is_company_admin);
  const commonMenus = [
    { label: 'Partner & Carrier Directory', path: '/companies', icon: Building2 },
    ...(isAdminUser
      ? [
          { label: 'Security Administration', path: '/security-admin', icon: ShieldCheck },
          { label: 'RBAC & Access Control', path: '/rbac', icon: ShieldCheck },
        ]
      : []),
    { label: 'Settings & Integrations', path: '/organization', icon: Settings },
  ];

  return (
    <>
      {mobileOpen && (
        <div
          className="gs-drawer-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`gs-drawer ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-mobile-open' : ''}`}
        aria-label="GlobSuite Navigation Drawer"
      >
        {/* Brand Header */}
        <div className="gs-drawer-header">
          <div className="gs-drawer-brand-row">
            <NavLink to={dashboardPath} className="gs-drawer-brand">
              <div className="gs-drawer-logo">
                <img src="/logo-square.jpg" alt="GlobSuite Logo" />
              </div>
              <div className="gs-drawer-brand-text">
                <div className="gs-drawer-brand-name">GlobSuite</div>
              </div>
            </NavLink>

            <button
              type="button"
              className="gs-drawer-collapse-btn"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand navigation drawer' : 'Collapse navigation drawer'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            </button>
          </div>
        </div>

        {/* Navigation Body */}
        <nav className="gs-drawer-nav">
          {/* 1. Direct Top Nav */}
          <NavLink
            to={dashboardPath}
            data-tooltip="Dashboard (Control Tower)"
            className={({ isActive }) => `gs-nav-item ${isActive ? 'active' : ''}`}
          >
            <LayoutDashboard size={17} className="gs-nav-icon" aria-hidden="true" />
            <span className="gs-nav-label">Dashboard</span>
          </NavLink>

          {/* 2. Products & Solutions (Collapsible Accordion Only — Never Navigates Directly) */}
          <button
            type="button"
            onClick={handleProductsTrigger}
            aria-expanded={productsOpen}
            aria-controls="gs-products-submenu"
            data-tooltip="Products & Solutions"
            className={`gs-nav-item ${isAnyProductActive && !productsOpen ? 'active' : ''}`}
          >
            <Layers size={17} className="gs-nav-icon" aria-hidden="true" />
            <span className="gs-nav-label">Products &amp; Solutions</span>
            <ChevronDown
              size={15}
              className={`gs-nav-chevron ${productsOpen ? 'is-open' : ''}`}
              aria-hidden="true"
            />
          </button>

          <div
            id="gs-products-submenu"
            className={`gs-submenu-collapse ${productsOpen ? 'is-open' : ''}`}
          >
            <div className="gs-submenu-inner">
              {PRODUCT_SUBMENU_ITEMS.map((item) => {
                const active = isProductPathMatch(location.pathname, item);
                return (
                  <NavLink
                    key={item.label}
                    to={item.path}
                    title={item.label}
                    className={`gs-submenu-link ${active ? 'active' : ''}`}
                  >
                    <span className="gs-submenu-link-text">{item.label}</span>
                    {item.badge && (
                      <span className={`gs-status-pill ${item.badge.tone}`}>{item.badge.text}</span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>

          <div className="gs-drawer-divider" />
          <div className="gs-drawer-section-label">Common &amp; Operational</div>

          {/* 3. Common & Operational Menus (Strictly Direct Flat Links Only) */}
          {commonMenus.map((menu) => {
            const Icon = menu.icon;
            return (
              <NavLink
                key={menu.path}
                to={menu.path}
                data-tooltip={menu.label}
                title={menu.label}
                className={({ isActive }) => `gs-nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} className="gs-nav-icon" aria-hidden="true" />
                <span className="gs-nav-label">{menu.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* 4. Sidebar Footer */}
        <div className="gs-drawer-footer">
          <NavLink
            to="/support"
            data-tooltip="Help Desk & 24/7 Ops Support"
            className={({ isActive }) => `gs-nav-item ${isActive ? 'active' : ''}`}
          >
            <Headphones size={17} className="gs-nav-icon" aria-hidden="true" />
            <span className="gs-nav-label">Help Desk &amp; 24/7 Ops Support</span>
          </NavLink>

          <div className="gs-user-pill">
            <div className="gs-user-info">
              <div className="gs-user-avatar" title={user?.email || user?.username}>
                {user?.username?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="gs-user-text">
                <div className="gs-user-name">{user?.username || 'Operator'}</div>
                <div className="gs-user-role">
                  {user?.platform_role || user?.company_role || 'Enterprise User'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="gs-logout-btn"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

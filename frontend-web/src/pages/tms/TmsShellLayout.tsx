import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Anchor,
  Building2,
  ClipboardCheck,
  Compass,
  DollarSign,
  FileCheck2,
  FileText,
  Globe,
  Layers,
  LayoutDashboard,
  MapPin,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  Truck,
  Users,
} from 'lucide-react';

const NAV_GROUPS = [
  {
    title: 'Orchestration',
    items: [
      { label: 'Control Tower & KPIs', path: '/tms', icon: LayoutDashboard, end: true },
      { label: 'Master Shipments', path: '/tms/shipments', icon: Package },
      { label: 'Route Planner & Mode Compare', path: '/tms/route-planner', icon: Compass },
      { label: 'Mode Operations & Capacity', path: '/tms/mode-operations', icon: Anchor },
      { label: 'Dispatch & Planning Board', path: '/tms/planning', icon: Truck },
    ],
  },
  {
    title: 'Commercial & Masters',
    items: [
      { label: 'Enquiries & Quotations', path: '/tms/commercial', icon: ClipboardCheck },
      { label: 'Rates, Locations & Partners', path: '/tms/rates-masters', icon: MapPin },
    ],
  },
  {
    title: 'Docs, Compliance & Custody',
    items: [
      { label: 'Transport Documents & Holds', path: '/tms/documents', icon: FileText },
      { label: 'Customs & Compliance', path: '/tms/customs', icon: Shield },
      { label: 'Handover & Custody (CFS)', path: '/tms/handovers', icon: Layers },
      { label: 'Delivery, POD & Claims', path: '/tms/pod', icon: FileCheck2 },
    ],
  },
  {
    title: 'Finance, Portals & Ops',
    items: [
      { label: 'Costing & Profitability', path: '/tms/finance', icon: DollarSign },
      { label: 'Exceptions & Integrations', path: '/tms/control-tower', icon: AlertTriangle },
      { label: 'Customer / Agent / Carrier Portals', path: '/tms/portals', icon: Globe },
      { label: '23-Role RBAC & Personas', path: '/tms/personas', icon: Users },
    ],
  },
];

export const TmsShellLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      style={{
        display: 'flex',
        minHeight: 'calc(100vh - 64px)',
        background: '#F5F7FA',
        fontFamily: 'Arial, Inter, system-ui, sans-serif',
        color: '#263746',
      }}
    >
      <aside
        style={{
          width: collapsed ? '64px' : '255px',
          flexShrink: 0,
          background: '#12304A',
          color: '#FFFFFF',
          borderRight: '1px solid #DCE3EA',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.2s ease',
        }}
      >
        <div
          style={{
            padding: '14px 12px',
            borderBottom: '1px solid rgba(255,255,255,0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          {!collapsed && (
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF' }}>GlobSuite TMS</div>
              <div style={{ fontSize: '10.5px', color: '#7DD3FC', fontWeight: 600 }}>Multimodal Orchestration</div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand TMS menu' : 'Collapse TMS menu'}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              color: '#FFFFFF',
              borderRadius: '6px',
              padding: '6px',
              cursor: 'pointer',
            }}
          >
            {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
        </div>

        <nav style={{ padding: '10px 8px', overflowY: 'auto', flex: 1 }}>
          {NAV_GROUPS.map((grp) => (
            <div key={grp.title} style={{ marginBottom: '12px' }}>
              {!collapsed && (
                <div
                  style={{
                    fontSize: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#94A3B8',
                    padding: '4px 8px',
                    fontWeight: 700,
                  }}
                >
                  {grp.title}
                </div>
              )}
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end}
                    title={item.label}
                    style={({ isActive }) => ({
                      display: 'flex',
                      alignItems: 'center',
                      gap: '9px',
                      padding: '8px 10px',
                      borderRadius: '7px',
                      textDecoration: 'none',
                      fontSize: '12.5px',
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? '#FFFFFF' : '#CBD5E1',
                      background: isActive ? '#167D9A' : 'transparent',
                      marginBottom: '2px',
                    })}
                  >
                    <Icon size={15} />
                    {!collapsed && <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            background: '#FFFFFF',
            borderBottom: '1px solid #DCE3EA',
            padding: '10px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 700, color: '#12304A' }}>
            <Building2 size={15} color="#167D9A" />
            <span>Ocean • Air • Road • Rail • Barge • Courier</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '11.5px' }}>
            <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#E6F4F8', color: '#167D9A', fontWeight: 700 }}>
              <Activity size={11} style={{ display: 'inline', marginRight: '4px' }} />
              UTC Synced • Multi-Tenant Isolated
            </span>
          </div>
        </div>
        <div style={{ padding: '20px', flex: 1 }}>
          <Outlet />
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, TrendingUp, CalendarRange, Boxes, ShoppingCart, Handshake,
  FileSpreadsheet, ClipboardList, Warehouse, Factory, Truck, ShieldCheck,
  ShieldAlert, RotateCcw, DollarSign, Leaf, BarChart3, PlugZap,
  Moon, Sun, Search, Globe, ChevronRight, ArrowLeft,
} from 'lucide-react';
import { scmApi } from './scm_api';
import { ScmPlant } from './scm_types';

interface NavEntry {
  label: string;
  to: string;
  end?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

const SCM_NAV_ITEMS: NavEntry[] = [
  { label: 'Dashboard', to: '/scm', end: true, icon: LayoutDashboard },
  { label: 'Demand Planning', to: '/scm/demand', icon: TrendingUp },
  { label: 'S&OP / IBP', to: '/scm/sop', icon: CalendarRange },
  { label: 'Supply Planning', to: '/scm/supply', icon: Boxes },
  { label: 'Procurement & POs', to: '/scm/procurement', icon: ShoppingCart },
  { label: 'Suppliers & Risk', to: '/scm/suppliers', icon: Handshake },
  { label: 'Sourcing & Contracts', to: '/scm/contracts', icon: FileSpreadsheet },
  { label: 'Customer Orders & ATP', to: '/scm/orders', icon: ClipboardList },
  { label: 'Inventory & Policies', to: '/scm/inventory', icon: Warehouse },
  { label: 'Manufacturing (MES)', to: '/scm/manufacturing', icon: Factory },
  { label: 'Logistics (LMS/TMS)', to: '/scm/logistics', icon: Truck },
  { label: 'Trade Compliance', to: '/scm/compliance', icon: ShieldAlert },
  { label: 'Quality & CAPA', to: '/scm/quality', icon: ShieldCheck },
  { label: 'Returns', to: '/scm/returns', icon: RotateCcw },
  { label: 'Finance & Landed Cost', to: '/scm/finance', icon: DollarSign },
  { label: 'Sustainability (ESG)', to: '/scm/sustainability', icon: Leaf },
  { label: 'Reports & Analytics', to: '/scm/reports', icon: BarChart3 },
  { label: 'Integrations & DLQ', to: '/scm/integrations', icon: PlugZap },
];

export const ScmShellLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [darkTheme, setDarkTheme] = useState(false);
  const [plants, setPlants] = useState<ScmPlant[]>([]);
  const [plantId, setPlantId] = useState('');
  const [tz, setTz] = useState('Europe/Berlin');
  const [currency, setCurrency] = useState('USD');
  const [roleName, setRoleName] = useState('Supply Chain Director');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    Promise.all([scmApi.getPlants().catch(() => []), scmApi.getRbacMatrix().catch(() => null)])
      .then(([plts, rbac]) => {
        setPlants(plts);
        if (rbac?.resolved_role) setRoleName(rbac.resolved_role);
      });
  }, []);

  const activeNav = SCM_NAV_ITEMS.find((i) => (i.end ? location.pathname === i.to : location.pathname.startsWith(i.to)));

  return (
    <div
      className={`min-h-screen flex ${darkTheme ? 'bg-[#0B1F33] text-slate-100' : 'bg-[#F4F6F8] text-[#172B4D]'}`}
      style={{ fontFamily: 'Inter, Aptos, Arial, sans-serif' }}
    >
      <aside className="w-64 shrink-0 bg-[#0B1F33] text-white flex flex-col border-r border-[#123456]">
        <div className="p-4 border-b border-[#123456]">
          <div className="text-lg font-bold tracking-tight flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0F9D8A]" />
            GlobSuite SCM
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-3 w-full flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-[#123456] px-2.5 py-1.5 rounded-md transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> GlobSuite Main Hub
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5" aria-label="SCM Module Navigation">
          {SCM_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    isActive ? 'bg-[#2563EB] text-white' : 'text-slate-200 hover:bg-[#123456] hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#123456] text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">SCM Role</span>
            <span className="px-2 py-0.5 rounded bg-[#0F9D8A]/20 text-[#0F9D8A] font-semibold truncate max-w-[145px]">
              {roleName}
            </span>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header
          className={`h-16 px-5 border-b flex items-center justify-between gap-4 sticky top-0 z-20 ${
            darkTheme ? 'bg-[#123456] border-slate-700 text-white' : 'bg-white border-[#D9E1E8] text-[#172B4D]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden md:flex items-center text-xs text-[#5B6B7A] gap-1.5">
              <span>SCM</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className={`font-semibold ${darkTheme ? 'text-white' : 'text-[#123456]'}`}>{activeNav?.label || 'Command Tower'}</span>
            </div>
            <div className="relative hidden sm:block">
              <Search className="w-4 h-4 text-[#5B6B7A] absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && searchTerm.trim()) navigate('/scm/procurement'); }}
                placeholder="Search SKU, PO, RFQ, Supplier..."
                aria-label="Global SCM Search"
                className={`pl-8 pr-3 py-1.5 text-sm rounded-lg border w-56 focus:outline-none focus:border-[#2563EB] ${
                  darkTheme ? 'bg-[#0B1F33] border-slate-600 text-white' : 'bg-[#F4F6F8] border-[#D9E1E8]'
                }`}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={plantId}
              onChange={(e) => {
                setPlantId(e.target.value);
                window.dispatchEvent(new CustomEvent('scm-plant-changed', { detail: { plantId: e.target.value ? Number(e.target.value) : null } }));
              }}
              aria-label="Plant and Warehouse Selector"
              className={`px-2.5 py-1.5 text-xs rounded-lg border ${
                darkTheme ? 'bg-[#0B1F33] border-slate-600 text-white' : 'bg-[#F4F6F8] border-[#D9E1E8]'
              }`}
            >
              <option value="">All Plants &amp; Warehouses</option>
              {plants.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.city}</option>)}
            </select>

            <div className="hidden lg:flex items-center gap-1.5 text-xs">
              <Globe className="w-3.5 h-3.5 text-[#5B6B7A]" />
              <select value={tz} onChange={(e) => setTz(e.target.value)} className={`px-2 py-1 rounded border ${darkTheme ? 'bg-[#0B1F33] border-slate-600' : 'bg-[#F4F6F8] border-[#D9E1E8]'}`}>
                <option value="Europe/Berlin">UTC+1 Berlin</option>
                <option value="UTC">UTC</option>
                <option value="Asia/Taipei">CST Taipei</option>
              </select>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={`px-2 py-1 rounded border ${darkTheme ? 'bg-[#0B1F33] border-slate-600' : 'bg-[#F4F6F8] border-[#D9E1E8]'}`}>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>

            <button onClick={() => setDarkTheme(!darkTheme)} aria-label="Toggle Dark Theme" className="p-2 rounded-lg border border-[#D9E1E8]">
              {darkTheme ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#5B6B7A]" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

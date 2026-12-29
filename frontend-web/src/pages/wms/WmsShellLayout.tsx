import React, { useEffect, useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ArrowDownToLine, Boxes, ClipboardCheck, ArrowUpFromLine,
  RotateCcw, Truck, Users, ShieldCheck, Receipt, Building2, BarChart3,
  PlugZap, Bell, Moon, Sun, Search, Globe, ChevronRight, ArrowLeft,
} from 'lucide-react';
import { wmsApi } from './wms_api';
import { wmsEnterpriseApi, WmsNotificationRecord } from './wms_enterprise_api';
import { WmsWarehouse } from './wms_types';

interface NavModule {
  label: string;
  to: string;
  end?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

const SIDEBAR_MODULES: NavModule[] = [
  { label: 'Dashboard', to: '/wms', end: true, icon: LayoutDashboard },
  { label: 'Inbound', to: '/wms/inbound', icon: ArrowDownToLine },
  { label: 'Inventory', to: '/wms/inventory', icon: Boxes },
  { label: 'Warehouse Tasks', to: '/wms/tasks', icon: ClipboardCheck },
  { label: 'Outbound', to: '/wms/outbound', icon: ArrowUpFromLine },
  { label: 'Returns (RMA)', to: '/wms/returns', icon: RotateCcw },
  { label: 'Yard & Dock', to: '/wms/yard-dock', icon: Truck },
  { label: 'Labour & Equipment', to: '/wms/labour-equipment', icon: Users },
  { label: 'Quality', to: '/wms/quality', icon: ShieldCheck },
  { label: 'Billing (3PL)', to: '/wms/billing', icon: Receipt },
  { label: 'Client Portal', to: '/wms/client-portal', icon: Building2 },
  { label: 'Reports', to: '/wms/reports', icon: BarChart3 },
  { label: 'Integrations', to: '/wms/integrations', icon: PlugZap },
];

export const WmsShellLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [darkTheme, setDarkTheme] = useState(false);
  const [warehouses, setWarehouses] = useState<WmsWarehouse[]>([]);
  const [selectedWhId, setSelectedWhId] = useState<string>(() => localStorage.getItem('wms_wh_id') || '');
  const [currency, setCurrency] = useState<string>(() => localStorage.getItem('wms_currency') || 'EUR');
  const [timezoneName, setTimezoneName] = useState<string>(() => localStorage.getItem('wms_tz') || 'Europe/Berlin');
  const [resolvedRole, setResolvedRole] = useState<string>('Warehouse Manager');
  const [notifications, setNotifications] = useState<WmsNotificationRecord[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const loadShellMeta = async () => {
      try {
        const [whs, rbac, notifs] = await Promise.all([
          wmsApi.getWarehouses().catch(() => []),
          wmsEnterpriseApi.getRbacMatrix().catch(() => null),
          wmsEnterpriseApi.getNotifications().catch(() => []),
        ]);
        setWarehouses(whs);
        if (rbac?.resolved_role) setResolvedRole(rbac.resolved_role);
        setNotifications(notifs);
      } catch {
        // Resilient shell load
      }
    };
    loadShellMeta();
  }, []);

  const handleWarehouseChange = (val: string) => {
    setSelectedWhId(val);
    if (val) localStorage.setItem('wms_wh_id', val);
    else localStorage.removeItem('wms_wh_id');
    window.dispatchEvent(new CustomEvent('wms-context-changed', { detail: { warehouseId: val ? Number(val) : null } }));
  };

  const handleCurrencyChange = (val: string) => {
    setCurrency(val);
    localStorage.setItem('wms_currency', val);
  };

  const handleTzChange = (val: string) => {
    setTimezoneName(val);
    localStorage.setItem('wms_tz', val);
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const activeModule = SIDEBAR_MODULES.find((m) =>
    m.end ? location.pathname === m.to : location.pathname.startsWith(m.to)
  );

  return (
    <div
      className={`min-h-screen flex ${darkTheme ? 'bg-[#0B1F33] text-slate-100' : 'bg-[#F4F6F8] text-[#172B4D]'}`}
      style={{ fontFamily: 'Inter, Aptos, Arial, sans-serif' }}
    >
      {/* Persistent Left Module Sidebar (#0B1F33 / #123456) */}
      <aside className="w-64 shrink-0 bg-[#0B1F33] text-white flex flex-col border-r border-[#123456]">
        <div className="p-4 border-b border-[#123456]">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold tracking-tight flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0F9D8A]" />
                GlobSuite WMS
              </div>
            </div>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-3 w-full flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-[#123456] px-2.5 py-1.5 rounded-md transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            GlobSuite Main Hub
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5" aria-label="WMS Module Navigation">
          {SIDEBAR_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <NavLink
                key={mod.to}
                to={mod.to}
                end={mod.end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-slate-200 hover:bg-[#123456] hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{mod.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#123456] bg-[#0B1F33] text-xs text-slate-300 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Active Role</span>
            <span className="px-2 py-0.5 rounded bg-[#0F9D8A]/20 text-[#0F9D8A] font-semibold truncate max-w-[140px]">
              {resolvedRole}
            </span>
          </div>
          <NavLink
            to="/wms/personas"
            className="block text-center mt-1.5 py-1.5 rounded bg-[#123456] hover:bg-[#2563EB] text-white font-medium transition"
          >
            Role Personas Directory
          </NavLink>
        </div>
      </aside>

      {/* Main Shell Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Global Enterprise Header Bar */}
        <header
          className={`h-16 px-5 border-b flex items-center justify-between gap-4 sticky top-0 z-20 ${
            darkTheme ? 'bg-[#123456] border-slate-700 text-white' : 'bg-white border-[#D9E1E8] text-[#172B4D]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden md:flex items-center text-xs text-[#5B6B7A] gap-1.5">
              <span className={darkTheme ? 'text-slate-300' : 'text-[#5B6B7A]'}>WMS</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className={`font-semibold ${darkTheme ? 'text-white' : 'text-[#123456]'}`}>
                {activeModule?.label || 'Operations'}
              </span>
            </div>

            <div className="relative hidden sm:block">
              <Search className="w-4 h-4 text-[#5B6B7A] absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    navigate(`/wms/inventory?q=${encodeURIComponent(searchQuery.trim())}`);
                  }
                }}
                placeholder="Search SKU, LPN, ASN, Order..."
                aria-label="Global WMS Search"
                className={`pl-8 pr-3 py-1.5 text-sm rounded-lg border w-56 lg:w-64 focus:outline-none focus:border-[#2563EB] ${
                  darkTheme ? 'bg-[#0B1F33] border-slate-600 text-white' : 'bg-[#F4F6F8] border-[#D9E1E8] text-[#172B4D]'
                }`}
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Warehouse Selector */}
            <select
              value={selectedWhId}
              onChange={(e) => handleWarehouseChange(e.target.value)}
              aria-label="Warehouse Selector"
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border focus:outline-none focus:border-[#2563EB] ${
                darkTheme ? 'bg-[#0B1F33] border-slate-600 text-white' : 'bg-[#F4F6F8] border-[#D9E1E8] text-[#172B4D]'
              }`}
            >
              <option value="">All Facilities</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} — {w.city}
                </option>
              ))}
            </select>

            {/* Timezone & Currency Selectors */}
            <div className="hidden lg:flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#5B6B7A]" />
              <select
                value={timezoneName}
                onChange={(e) => handleTzChange(e.target.value)}
                aria-label="Time Zone"
                className={`px-2 py-1 text-xs rounded border ${
                  darkTheme ? 'bg-[#0B1F33] border-slate-600 text-white' : 'bg-[#F4F6F8] border-[#D9E1E8]'
                }`}
              >
                <option value="Europe/Berlin">UTC+1 Berlin</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">EST New York</option>
                <option value="Asia/Singapore">SGT Singapore</option>
              </select>
              <select
                value={currency}
                onChange={(e) => handleCurrencyChange(e.target.value)}
                aria-label="Currency"
                className={`px-2 py-1 text-xs rounded border ${
                  darkTheme ? 'bg-[#0B1F33] border-slate-600 text-white' : 'bg-[#F4F6F8] border-[#D9E1E8]'
                }`}
              >
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
                <option value="SGD">SGD</option>
              </select>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                aria-label="Notifications"
                className={`p-2 rounded-lg border relative ${
                  darkTheme ? 'border-slate-600 hover:bg-[#0B1F33]' : 'border-[#D9E1E8] hover:bg-[#F4F6F8]'
                }`}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#C0392B] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white text-[#172B4D] rounded-xl border border-[#D9E1E8] shadow-lg z-30 p-3 space-y-2">
                  <div className="text-xs font-bold text-[#123456] uppercase tracking-wide border-b border-[#D9E1E8] pb-1.5">
                    Operational Alerts ({unreadCount} unread)
                  </div>
                  {notifications.length === 0 ? (
                    <div className="text-xs text-[#5B6B7A] py-2">No active alerts.</div>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <div key={n.id} className="p-2 rounded-lg bg-[#F4F6F8] text-xs space-y-1">
                        <div className="font-semibold flex items-center justify-between">
                          <span>{n.title}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-[#1D70B8]">
                            {n.severity}
                          </span>
                        </div>
                        <p className="text-[#5B6B7A]">{n.message}</p>
                        {!n.is_read && (
                          <button
                            onClick={async () => {
                              await wmsEnterpriseApi.markNotificationRead(n.id);
                              setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
                            }}
                            className="text-[11px] font-medium text-[#2563EB] hover:underline"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Dark Theme Toggle */}
            <button
              onClick={() => setDarkTheme(!darkTheme)}
              aria-label="Toggle Dark Theme"
              className={`p-2 rounded-lg border ${
                darkTheme ? 'border-slate-600 hover:bg-[#0B1F33]' : 'border-[#D9E1E8] hover:bg-[#F4F6F8]'
              }`}
            >
              {darkTheme ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#5B6B7A]" />}
            </button>
          </div>
        </header>

        {/* Active Page Outlet */}
        <main className="flex-1 p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Globe2, RefreshCw, CheckCircle2, AlertTriangle, DollarSign, Leaf,
  Ship, Truck, Warehouse, ArrowRight,
} from 'lucide-react';
import { lmsApi } from './lms_api';

const DASHBOARD_ROLES = [
  { key: 'executive', label: 'Executive Control Tower' },
  { key: 'operations', label: 'Global Operations Manager' },
  { key: 'freight', label: 'Freight Orchestration (FMS)' },
  { key: 'transport', label: 'Transport & ePOD (TMS)' },
  { key: 'warehouse', label: 'Warehouse & ATP (WMS)' },
  { key: 'customs', label: 'Customs & Trade Compliance' },
  { key: 'finance', label: 'Finance & ERP Reconciliation' },
  { key: 'sustainability', label: 'ESG & Carbon Reporting' },
];

export const LmsDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [roleView, setRoleView] = useState('executive');
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await lmsApi.getDashboardSummary(roleView);
      setSummary(data);
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Failed to load LMS Command Center telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [roleView]);

  const k = summary?.kpis || {};
  const recentOrders: any[] = summary?.recent_orders || [];
  const openExceptions: any[] = summary?.open_exceptions_list || [];

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-[#D9E1E8] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#123456] text-white"><Globe2 className="w-6 h-6" /></div>
          <div>
            <h1 className="text-2xl font-bold text-[#172B4D]">GlobSuite LMS Command Center</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={roleView}
            onChange={(e) => setRoleView(e.target.value)}
            aria-label="LMS Role Dashboard View"
            className="px-3 py-2 bg-[#F4F6F8] border border-[#D9E1E8] rounded-lg text-sm font-medium"
          >
            {DASHBOARD_ROLES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </select>
          <button onClick={load} className="px-3 py-2 bg-[#123456] text-white rounded-lg text-sm font-medium flex items-center gap-1.5">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-[#C0392B]">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <button onClick={() => navigate('/lms/orders')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>Global Orders / OTD</span><CheckCircle2 className="w-4 h-4 text-[#16803C]" /></div>
          <div className="text-2xl font-bold text-[#123456] mt-1">{k.total_orders ?? 0} orders</div>
          <div className="text-xs text-[#5B6B7A] mt-1">{k.in_transit_orders ?? 0} Active Transit • OTD {k.on_time_delivery_pct ?? 100}%</div>
        </button>

        <button onClick={() => navigate('/lms/exceptions')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>Exceptions &amp; Customs</span><AlertTriangle className="w-4 h-4 text-[#C0392B]" /></div>
          <div className="text-2xl font-bold text-[#C0392B] mt-1">{k.open_exceptions ?? 0} open</div>
          <div className="text-xs text-[#5B6B7A] mt-1">{k.customs_holds ?? 0} Customs Compliance Holds</div>
        </button>

        <button onClick={() => navigate('/lms/finance')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>Gross Profit (USD)</span><DollarSign className="w-4 h-4 text-[#16803C]" /></div>
          <div className="text-2xl font-bold text-[#16803C] mt-1">${Number(k.gross_profit_usd ?? 0).toFixed(0)}</div>
          <div className="text-xs text-[#5B6B7A] mt-1">Rev ${Number(k.total_revenue_usd ?? 0).toFixed(0)} / Cost ${Number(k.total_cost_usd ?? 0).toFixed(0)}</div>
        </button>

        <button onClick={() => navigate('/lms/sustainability')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>Estimated CO2e</span><Leaf className="w-4 h-4 text-[#0F9D8A]" /></div>
          <div className="text-2xl font-bold text-[#0F9D8A] mt-1">{Number(k.total_estimated_co2e_kg ?? 0).toFixed(1)} kg</div>
          <div className="text-xs text-[#5B6B7A] mt-1">Explicit Modeled Estimate</div>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button onClick={() => navigate('/lms/freight')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-50 text-[#1D70B8]"><Ship className="w-5 h-5" /></div>
            <div>
              <div className="text-sm font-bold text-[#123456]">FMS Freight Jobs ({k.fms_linked_jobs ?? 0})</div>
              <div className="text-xs text-[#5B6B7A]">Authoritative Rates &amp; Bookings</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#5B6B7A]" />
        </button>

        <button onClick={() => navigate('/lms/transport')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-teal-50 text-[#0F9D8A]"><Truck className="w-5 h-5" /></div>
            <div>
              <div className="text-sm font-bold text-[#123456]">TMS Trips ({k.tms_linked_trips ?? 0})</div>
              <div className="text-xs text-[#5B6B7A]">Authoritative Trips &amp; ePOD</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#5B6B7A]" />
        </button>

        <button onClick={() => navigate('/lms/warehouse')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-50 text-[#16803C]"><Warehouse className="w-5 h-5" /></div>
            <div>
              <div className="text-sm font-bold text-[#123456]">WMS Operations ({k.wms_linked_ops ?? 0})</div>
              <div className="text-xs text-[#5B6B7A]">Authoritative ATP &amp; Dispatch</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#5B6B7A]" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#172B4D]">Recent Global Orders</h2>
            <button onClick={() => navigate('/lms/orders')} className="text-xs font-semibold text-[#2563EB] hover:underline">View All</button>
          </div>
          <div className="divide-y divide-[#D9E1E8]">
            {recentOrders.map((o) => (
              <div key={o.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#123456]">{o.order_number}</div>
                  <div className="text-xs text-[#5B6B7A]">{o.customer_name} • {o.mode_mix} • {o.incoterm}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-[#1D70B8] border border-blue-200">{o.status}</span>
              </div>
            ))}
            {recentOrders.length === 0 && (
              <div className="text-xs text-[#5B6B7A] py-4">No orders available for this scope.</div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#D9E1E8] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#172B4D]">Active Disruptions &amp; Exceptions</h2>
            <button onClick={() => navigate('/lms/exceptions')} className="text-xs font-semibold text-[#2563EB] hover:underline">Manage</button>
          </div>
          <div className="divide-y divide-[#D9E1E8]">
            {openExceptions.map((ex) => (
              <div key={ex.id} className="py-2.5 flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#C0392B]">{ex.exception_type || ex.code}</div>
                  <p className="text-xs text-[#5B6B7A] mt-0.5">{ex.description}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-[#C0392B] border border-red-200">{ex.severity || ex.status}</span>
              </div>
            ))}
            {openExceptions.length === 0 && (
              <div className="text-xs text-[#5B6B7A] py-4">No active disruptions reported.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

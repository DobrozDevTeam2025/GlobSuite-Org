import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, DollarSign, AlertTriangle, ShieldAlert, RefreshCw, CheckCircle2 } from 'lucide-react';
import { omsApi } from './oms_api';

const OMS_ROLE_VIEWS = [
  { key: 'executive', label: 'Executive / Control Tower' },
  { key: 'order_manager', label: 'Order Management Manager' },
  { key: 'order_entry', label: 'Order Entry Executive' },
  { key: 'sales', label: 'Sales / Account Manager' },
  { key: 'inventory_planner', label: 'Inventory Planner (ATP & Backorders)' },
  { key: 'warehouse', label: 'Warehouse Manager' },
  { key: 'logistics', label: 'Logistics Coordinator (FMS/TMS)' },
  { key: 'compliance', label: 'Trade Compliance Officer' },
  { key: 'finance_credit', label: 'Finance & Credit Controller' },
  { key: 'customer_portal', label: 'Customer Self-Service Portal' },
  { key: 'supplier_portal', label: 'Supplier Collaboration Portal' },
];

export const OmsDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [roleView, setRoleView] = useState('executive');
  const [branchId, setBranchId] = useState<number | undefined>(undefined);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setSummary(await omsApi.getDashboardSummary(roleView, branchId));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const h = (e: any) => setBranchId(e?.detail?.branchId || undefined);
    window.addEventListener('oms-branch-changed', h);
    return () => window.removeEventListener('oms-branch-changed', h);
  }, [roleView, branchId]);

  const k = summary?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-[#D9E1E8] flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#123456] text-white"><ClipboardList className="w-6 h-6" /></div>
          <div>
            <h1 className="text-2xl font-bold text-[#172B4D]">GlobSuite OMS Control Tower</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select value={roleView} onChange={(e) => setRoleView(e.target.value)} aria-label="OMS Role View" className="px-3 py-2 bg-[#F4F6F8] border border-[#D9E1E8] rounded-lg text-sm font-medium">
            {OMS_ROLE_VIEWS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </select>
          <button onClick={load} className="px-3 py-2 bg-[#123456] text-white rounded-lg text-sm font-medium flex items-center gap-1.5">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <button onClick={() => navigate('/oms/orders')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>Order Intake Value</span><DollarSign className="w-4 h-4 text-[#2563EB]" /></div>
          <div className="text-2xl font-bold text-[#123456] mt-1">${Number(k.order_intake_value_usd ?? 0).toFixed(0)}</div>
          <div className="text-xs text-[#5B6B7A] mt-1">{k.total_orders ?? 0} Orders • OTIF {k.otif_pct ?? 100}%</div>
        </button>

        <button onClick={() => navigate('/oms/approvals')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>Holds &amp; Approvals</span><ShieldAlert className="w-4 h-4 text-[#C0392B]" /></div>
          <div className="text-2xl font-bold text-[#C0392B] mt-1">{k.on_hold_orders ?? 0} held</div>
          <div className="text-xs text-[#5B6B7A] mt-1">{k.pending_approvals ?? 0} Pending Approvals</div>
        </button>

        <button onClick={() => navigate('/oms/allocation')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>Backorder Lines</span><AlertTriangle className="w-4 h-4 text-[#B7791F]" /></div>
          <div className="text-2xl font-bold text-[#B7791F] mt-1">{k.backorder_lines ?? 0} lines</div>
          <div className="text-xs text-[#5B6B7A] mt-1">{k.open_exceptions ?? 0} Exception Cases Open</div>
        </button>

        <button onClick={() => navigate('/oms/finance')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>ERP Invoiced (USD)</span><CheckCircle2 className="w-4 h-4 text-[#16803C]" /></div>
          <div className="text-2xl font-bold text-[#16803C] mt-1">${Number(k.invoiced_usd ?? 0).toFixed(2)}</div>
          <div className="text-xs text-[#5B6B7A] mt-1">{k.open_rmas ?? 0} Active RMAs</div>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-[#D9E1E8] p-5 space-y-3">
        <div className="font-bold text-[#123456]">Recent Sales &amp; Channel Orders</div>
        <div className="divide-y divide-[#D9E1E8] text-sm">
          {(summary?.recent_orders || []).map((o: any) => (
            <div key={o.id} className="py-2.5 flex justify-between items-center">
              <div>
                <div className="font-bold text-[#123456]">{o.order_number} • {o.customer_name}</div>
                <div className="text-xs text-[#5B6B7A]">Channel: {o.channel} • Type: {o.order_type} • ${o.total_amount_usd} USD (Rev {o.revision_number})</div>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${o.header_status === 'ON_HOLD' ? 'bg-red-50 text-[#C0392B]' : 'bg-blue-50 text-[#1D70B8]'}`}>
                {o.header_status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

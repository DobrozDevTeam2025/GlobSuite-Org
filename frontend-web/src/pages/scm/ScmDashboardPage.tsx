import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Boxes, TrendingUp, ShoppingCart, AlertTriangle, DollarSign, Leaf, RefreshCw, ShieldCheck } from 'lucide-react';
import { scmApi } from './scm_api';

const SCM_ROLE_VIEWS = [
  { key: 'executive', label: 'Executive Supply Chain Tower' },
  { key: 'demand_planner', label: 'Demand Planner (MAPE / Bias / Overrides)' },
  { key: 'supply_planner', label: 'Supply Planner (MRP / Netting / Shortages)' },
  { key: 'sop_ibp', label: 'S&OP / IBP Manager' },
  { key: 'procurement', label: 'Procurement & Sourcing' },
  { key: 'supplier_manager', label: 'Supplier Relationship & Risk' },
  { key: 'inventory', label: 'Inventory Optimisation' },
  { key: 'warehouse_logistics', label: 'Warehouse & Logistics Execution' },
  { key: 'production_quality', label: 'Manufacturing & Supplier Quality' },
  { key: 'finance', label: 'Finance, PPV & Landed Cost' },
  { key: 'portal', label: 'Supplier / Customer Collaboration Portal' },
];

export const ScmDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [roleView, setRoleView] = useState('executive');
  const [plantId, setPlantId] = useState<number | undefined>(undefined);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setSummary(await scmApi.getDashboardSummary(roleView, plantId));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const h = (e: any) => setPlantId(e?.detail?.plantId || undefined);
    window.addEventListener('scm-plant-changed', h);
    return () => window.removeEventListener('scm-plant-changed', h);
  }, [roleView, plantId]);

  const k = summary?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-[#D9E1E8] flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#123456] text-white"><Boxes className="w-6 h-6" /></div>
          <div>
            <h1 className="text-2xl font-bold text-[#172B4D]">GlobSuite SCM Command Tower</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select value={roleView} onChange={(e) => setRoleView(e.target.value)} aria-label="SCM Role Dashboard View" className="px-3 py-2 bg-[#F4F6F8] border border-[#D9E1E8] rounded-lg text-sm font-medium">
            {SCM_ROLE_VIEWS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </select>
          <button onClick={load} className="px-3 py-2 bg-[#123456] text-white rounded-lg text-sm font-medium flex items-center gap-1.5">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <button onClick={() => navigate('/scm/demand')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>Consensus Demand</span><TrendingUp className="w-4 h-4 text-[#2563EB]" /></div>
          <div className="text-2xl font-bold text-[#123456] mt-1">{k.consensus_demand_units ?? 0} units</div>
          <div className="text-xs text-[#5B6B7A] mt-1">{k.total_skus ?? 0} Planned SKUs</div>
        </button>

        <button onClick={() => navigate('/scm/supply')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>WMS Usable + Supply</span><ShieldCheck className="w-4 h-4 text-[#0F9D8A]" /></div>
          <div className="text-2xl font-bold text-[#0F9D8A] mt-1">{k.planned_supply_units ?? 0} units</div>
          <div className="text-xs text-[#5B6B7A] mt-1">Live WMS Usable: {k.usable_wms_stock_units ?? 0}</div>
        </button>

        <button onClick={() => navigate('/scm/procurement')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>POs &amp; Landed Spend</span><DollarSign className="w-4 h-4 text-[#16803C]" /></div>
          <div className="text-2xl font-bold text-[#16803C] mt-1">${Number(k.total_landed_spend_usd ?? 0).toFixed(0)}</div>
          <div className="text-xs text-[#5B6B7A] mt-1">{k.open_purchase_orders ?? 0} Open Purchase Orders</div>
        </button>

        <button onClick={() => navigate('/scm/suppliers')} className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] hover:border-[#2563EB]">
          <div className="flex justify-between text-xs font-semibold text-[#5B6B7A] uppercase"><span>Shortages &amp; Risks</span><AlertTriangle className="w-4 h-4 text-[#C0392B]" /></div>
          <div className="text-2xl font-bold text-[#C0392B] mt-1">{(k.shortage_alerts ?? 0) + (k.active_risks ?? 0)} alerts</div>
          <div className="text-xs text-[#5B6B7A] mt-1">Scope 3 Est: {Number(k.estimated_scope3_co2e_kg ?? 0).toFixed(1)} kg CO2e</div>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-5 space-y-3">
          <div className="font-bold text-[#123456] flex items-center gap-2"><ShoppingCart className="w-4 h-4" /> Active Purchase Orders &amp; Supplier ASNs</div>
          <div className="divide-y divide-[#D9E1E8] text-sm">
            {(summary?.recent_pos || []).map((po: any) => (
              <div key={po.id} className="py-2 flex justify-between items-center">
                <div>
                  <div className="font-bold text-[#123456]">{po.po_number} • {po.supplier_name}</div>
                  <div className="text-xs text-[#5B6B7A]">{po.total_amount} {po.currency} {po.asn_reference ? `• ASN ${po.asn_reference}` : ''}</div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#1D70B8]">{po.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#D9E1E8] p-5 space-y-3">
          <div className="font-bold text-[#123456] flex items-center gap-2"><Leaf className="w-4 h-4 text-[#0F9D8A]" /> Customer Orders &amp; ATP Confirmation</div>
          <div className="divide-y divide-[#D9E1E8] text-sm">
            {(summary?.recent_customer_orders || []).map((co: any) => (
              <div key={co.id} className="py-2 flex justify-between items-center">
                <div>
                  <div className="font-bold text-[#123456]">{co.order_number} ({co.sku_code})</div>
                  <div className="text-xs text-[#5B6B7A]">{co.customer_name} • Ordered {co.ordered_qty} / Allocated {co.allocated_qty}</div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-[#16803C]">{co.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

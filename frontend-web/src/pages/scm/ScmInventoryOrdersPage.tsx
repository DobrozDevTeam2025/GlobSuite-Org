import React, { useEffect, useState } from 'react';
import { ClipboardList, Warehouse, RotateCcw, CheckCircle2 } from 'lucide-react';
import { scmApi } from './scm_api';

export const ScmCustomerOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const load = () => scmApi.getCustomerOrders().then(setOrders);
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#2563EB] text-white"><ClipboardList className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Customer Orders &amp; Live WMS ATP/CTP Promise Engine</h1>
        </div>
      </div>
      {msg && <div className="p-3 rounded-lg bg-emerald-50 text-sm text-[#16803C]">{msg}</div>}
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Order #</th><th className="p-3">Customer / SKU</th><th className="p-3">Ordered / Allocated</th><th className="p-3">Status</th><th className="p-3">Action</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="p-3 font-bold text-[#123456]">{o.order_number}</td>
                <td className="p-3 text-xs">{o.customer_name} • {o.sku_code} ({o.plant_code})</td>
                <td className="p-3 font-medium">{o.ordered_qty} ord / {o.allocated_qty} alloc</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-[#1D70B8] text-xs font-semibold">{o.status}</span></td>
                <td className="p-3">
                  <button
                    onClick={async () => {
                      const res = await scmApi.checkAtp(o.id);
                      setMsg(`ATP Verified: WMS Avail ${res.atp.wms_available_qty}, Promised ${res.atp.promised_qty}, Shortfall ${res.atp.shortfall_qty}`);
                      load();
                    }}
                    className="px-2.5 py-1 text-xs bg-[#123456] text-white rounded flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Run Live WMS ATP
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ScmInventoryPage: React.FC = () => {
  const [policies, setPolicies] = useState<any[]>([]);
  const [replenishments, setReplenishments] = useState<any[]>([]);
  useEffect(() => {
    Promise.all([scmApi.getInventoryPolicies(), scmApi.getReplenishments()]).then(([p, r]) => {
      setPolicies(p); setReplenishments(r);
    });
  }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#0F9D8A] text-white"><Warehouse className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Multi-Echelon Inventory Policies &amp; Replenishment</h1>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">Safety Stock &amp; Reorder Policies</div>
          {policies.map((p) => (
            <div key={p.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{p.sku_code}</strong> @ {p.plant_code}</div>
              <span>Safety {p.safety_stock_qty} • ROP {p.reorder_point_qty} • Max {p.max_stock_qty}</span>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">Replenishment Recommendations</div>
          {replenishments.map((r) => (
            <div key={r.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{r.replenishment_number}</strong> • {r.sku_code} ({r.quantity} u)</div>
              <span className="font-semibold text-[#2563EB]">{r.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ScmReturnsPage: React.FC = () => (
  <div className="bg-white p-6 rounded-xl border border-[#D9E1E8] space-y-3">
    <div className="flex items-center gap-3">
      <div className="p-2.5 rounded-lg bg-[#123456] text-white"><RotateCcw className="w-5 h-5" /></div>
      <div>
        <h1 className="text-xl font-bold text-[#172B4D]">Returns &amp; Circular Reverse Flows</h1>
      </div>
    </div>
    <a href="/wms/returns" className="inline-block px-4 py-2 bg-[#2563EB] text-white rounded-lg text-xs font-semibold">Open WMS Returns Execution Workspace</a>
  </div>
);

import React, { useEffect, useState } from 'react';
import { DollarSign, FileText, Leaf } from 'lucide-react';
import { lmsApi } from './lms_api';

export const LmsFinancePage: React.FC = () => {
  const [accruals, setAccruals] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [a, inv, o] = await Promise.all([lmsApi.getCostAccruals(), lmsApi.getInvoiceRefs(), lmsApi.getOrders()]);
    setAccruals(a); setInvoices(inv); setOrders(o);
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#16803C] text-white"><DollarSign className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">Multi-Currency Finance Visibility & ERP Reconciliation</h1>
          </div>
        </div>
        {orders[0] && (
          <button
            onClick={async () => {
              const r = await lmsApi.reconcileFinance(orders[0].id);
              setMsg(`Reconciled ${r.order_number}: Rev $${r.revenue_usd}, Cost $${r.actual_cost_usd || r.estimated_cost_usd}, Margin ${r.margin_pct}%`);
              load();
            }}
            className="px-3 py-2 bg-[#16803C] text-white rounded-lg text-xs font-semibold"
          >
            Reconcile & Sync ERP AR Pointer
          </button>
        )}
      </div>
      {msg && <div className="p-3 rounded-lg bg-emerald-50 text-sm text-[#16803C]">{msg}</div>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">Cost / Revenue Accruals & FX Snapshots</div>
          {accruals.map((a) => (
            <div key={a.id} className="p-2.5 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{a.order_number}</strong> • {a.entry_type} ({a.charge_code})</div>
              <div className="text-right"><strong>{a.amount} {a.currency}</strong> → ${a.usd_equivalent} USD (@{a.fx_rate_snapshot})</div>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">ERP Invoice Pointers (AR/AP)</div>
          {invoices.map((inv) => (
            <div key={inv.id} className="p-2.5 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{inv.invoice_number}</strong> ({inv.erp_system})</div>
              <div className="font-bold text-[#16803C]">${inv.total_usd} USD • {inv.erp_sync_status}</div>
            </div>
          ))}
          {invoices.length === 0 && <div className="text-xs text-[#5B6B7A] py-4">Click Reconcile to post ERP AR reference.</div>}
        </div>
      </div>
    </div>
  );
};

export const LmsClaimsPage: React.FC = () => {
  const [claims, setClaims] = useState<any[]>([]);
  useEffect(() => { lmsApi.getClaims().then(setClaims); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#B7791F] text-white"><FileText className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Claims, Insurance Reserves & Customer Service</h1>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Claim #</th><th className="p-3">Order</th><th className="p-3">Type</th><th className="p-3">Claimed / Reserve</th><th className="p-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {claims.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-bold text-[#123456]">{c.claim_number}</td>
                <td className="p-3">{c.order_number}</td>
                <td className="p-3 text-xs">{c.claim_type}</td>
                <td className="p-3 text-xs">${c.claimed_amount_usd} / Res ${c.reserve_amount_usd}</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded bg-amber-50 text-[#B7791F] text-xs font-semibold">{c.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const LmsSustainabilityPage: React.FC = () => {
  const [records, setRecords] = useState<any[]>([]);
  useEffect(() => { lmsApi.getSustainability().then(setRecords); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#0F9D8A] text-white"><Leaf className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">Shipment Emissions Estimates & Sustainability Reporting</h1>
          </div>
        </div>
        <span className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-50 text-[#B7791F] border border-amber-200">
          MODELED ESTIMATE (GLEC v3.0)
        </span>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Order</th><th className="p-3">Estimated CO2e</th><th className="p-3">Source & Version</th><th className="p-3">Methodology & Assumptions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {records.map((s) => (
              <tr key={s.id}>
                <td className="p-3 font-bold text-[#123456]">{s.order_number}</td>
                <td className="p-3 font-bold text-[#0F9D8A]">{s.total_co2e_kg} kg CO2e ({s.is_estimate ? 'Estimate' : 'Verified'})</td>
                <td className="p-3 text-xs">{s.factor_source} ({s.factor_version})</td>
                <td className="p-3 text-xs text-[#5B6B7A]"><strong>{s.methodology}</strong>: {s.assumptions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

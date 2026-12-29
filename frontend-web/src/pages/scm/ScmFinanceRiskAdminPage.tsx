import React, { useEffect, useState } from 'react';
import { DollarSign, Leaf, BarChart3, PlugZap } from 'lucide-react';
import { scmApi } from './scm_api';

export const ScmFinancePage: React.FC = () => {
  const [costs, setCosts] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  useEffect(() => {
    Promise.all([scmApi.getLandedCosts(), scmApi.getInvoiceRefs()]).then(([c, i]) => { setCosts(c); setInvoices(i); });
  }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#16803C] text-white"><DollarSign className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Multi-Currency Landed Cost, PPV &amp; ERP 3-Way Match</h1>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">Landed Cost Breakdown</div>
          {costs.map((c) => (
            <div key={c.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{c.po_number}</strong> • Mat {c.material_cost} + Frt {c.freight_cost} + Duty {c.customs_duty_cost} ({c.currency})</div>
              <strong className="text-[#16803C]">${c.total_landed_usd} USD (@{c.fx_rate_to_usd})</strong>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">ERP Invoice Match Pointers</div>
          {invoices.map((i) => (
            <div key={i.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{i.invoice_number}</strong> ({i.po_number})</div>
              <span className="font-semibold text-[#1D70B8]">${i.amount_usd} • {i.match_status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ScmSustainabilityPage: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => { scmApi.getEmissions().then(setRows); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#0F9D8A] text-white"><Leaf className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">Scope 3 Upstream &amp; Logistics Sustainability Estimates</h1>
          </div>
        </div>
        <span className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-50 text-[#B7791F] border border-amber-200">SECONDARY ESTIMATE ONLY</span>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Supplier / Scope</th><th className="p-3">Estimated CO2e</th><th className="p-3">Factor Source</th><th className="p-3">Data Quality</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="p-3 text-xs"><strong>{r.supplier_name || 'Network'}</strong> ({r.scope_category})</td>
                <td className="p-3 font-bold text-[#0F9D8A]">{r.estimated_co2e_kg} kg ({r.is_estimate ? 'Estimate' : 'Metered'})</td>
                <td className="p-3 text-xs">{r.factor_source} ({r.factor_version})</td>
                <td className="p-3 text-xs">{r.data_quality_label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ScmReportsPage: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  useEffect(() => { scmApi.getDashboardSummary('executive').then(setSummary); }, []);
  const k = summary?.kpis || {};
  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#123456] text-white"><BarChart3 className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Executive Supply Chain Analytics &amp; Reconciled KPIs</h1>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8]"><div className="text-xs text-[#5B6B7A] uppercase">Planned Supply Units</div><div className="text-2xl font-bold text-[#123456] mt-1">{k.planned_supply_units ?? 0}</div></div>
        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8]"><div className="text-xs text-[#5B6B7A] uppercase">Total Landed Spend (USD)</div><div className="text-2xl font-bold text-[#16803C] mt-1">${Number(k.total_landed_spend_usd ?? 0).toFixed(2)}</div></div>
        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8]"><div className="text-xs text-[#5B6B7A] uppercase">Modeled CO2e Estimate</div><div className="text-2xl font-bold text-[#0F9D8A] mt-1">{Number(k.estimated_scope3_co2e_kg ?? 0).toFixed(2)} kg</div></div>
      </div>
    </div>
  );
};

export const ScmIntegrationsPage: React.FC = () => {
  const [events, setEvents] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const load = () => scmApi.getIntegrationEvents().then(setEvents);
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#1D70B8] text-white"><PlugZap className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">SCM Integration Outbox, Retry &amp; Dead-Letter Queue</h1>
          </div>
        </div>
        <span className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-50 text-[#B7791F] border border-amber-200">SIMULATED OUTBOX MODE</span>
      </div>
      {msg && <div className="p-3 rounded-lg bg-blue-50 text-sm text-[#1D70B8]">{msg}</div>}
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Event ID</th><th className="p-3">Source / Type</th><th className="p-3">Retries</th><th className="p-3">Status</th><th className="p-3">Controls</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {events.map((ev) => (
              <tr key={ev.id}>
                <td className="p-3 font-bold text-[#123456]">{ev.event_id} {ev.is_simulated && <span className="text-[10px] text-[#B7791F]">(SIMULATED)</span>}</td>
                <td className="p-3 text-xs">{ev.source_system} • {ev.event_type}</td>
                <td className="p-3">{ev.retry_count} / {ev.max_retries}</td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs font-semibold ${ev.status === 'DELIVERED' ? 'bg-emerald-50 text-[#16803C]' : 'bg-red-50 text-[#C0392B]'}`}>{ev.status}</span></td>
                <td className="p-3 flex gap-2">
                  <button onClick={async () => { const r = await scmApi.replayIntegrationEvent(ev.id); setMsg(r.status); load(); }} className="px-2.5 py-1 text-xs bg-[#2563EB] text-white rounded">Replay Now</button>
                  <button onClick={async () => { const r = await scmApi.simulateIntegrationFailure(ev.id); setMsg(r.status); load(); }} className="px-2.5 py-1 text-xs border border-[#D9E1E8] rounded">Simulate Timeout</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

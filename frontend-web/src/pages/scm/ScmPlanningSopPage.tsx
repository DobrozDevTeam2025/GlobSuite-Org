import React, { useEffect, useState } from 'react';
import { TrendingUp, CalendarRange, Boxes, CheckCircle2 } from 'lucide-react';
import { scmApi } from './scm_api';

export const ScmDemandPage: React.FC = () => {
  const [forecasts, setForecasts] = useState<any[]>([]);
  const [overrideVal, setOverrideVal] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState('');

  const load = () => scmApi.getForecasts().then(setForecasts);
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#2563EB] text-white"><TrendingUp className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Demand Planning, Statistical Baseline &amp; Forecast Versioning</h1>
        </div>
      </div>
      {msg && <div className="p-3 rounded-lg bg-blue-50 text-sm text-[#1D70B8]">{msg}</div>}
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Forecast</th><th className="p-3">SKU</th><th className="p-3">Baseline / Consensus</th><th className="p-3">MAPE / Bias</th><th className="p-3">Override (Versioned)</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {forecasts.map((f) => (
              <tr key={f.id}>
                <td className="p-3 font-bold text-[#123456]">{f.forecast_code} (v{f.current_version})</td>
                <td className="p-3 text-xs">{f.sku_code} — {f.sku_name}</td>
                <td className="p-3 text-xs">Base {f.statistical_baseline_qty} → <strong>Consensus {f.consensus_qty}</strong></td>
                <td className="p-3 text-xs">MAPE {f.mape_pct}% • Bias {f.bias_pct}%</td>
                <td className="p-3 flex gap-2">
                  <input
                    type="number"
                    placeholder={f.consensus_qty}
                    value={overrideVal[f.id] || ''}
                    onChange={(e) => setOverrideVal({ ...overrideVal, [f.id]: e.target.value })}
                    className="w-24 px-2 py-1 border border-[#D9E1E8] rounded text-xs"
                  />
                  <button
                    disabled={f.is_locked}
                    onClick={async () => {
                      const val = Number(overrideVal[f.id] || f.consensus_qty);
                      const res = await scmApi.overrideForecast(f.id, val, 'Planner consensus adjustment');
                      setMsg(res.status); load();
                    }}
                    className="px-2.5 py-1 text-xs bg-[#123456] text-white rounded disabled:opacity-50"
                  >
                    {f.is_locked ? 'Locked' : 'Save Override'}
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

export const ScmSopPage: React.FC = () => {
  const [cycles, setCycles] = useState<any[]>([]);
  const [scenarios, setScenarios] = useState<any[]>([]);
  const load = () => Promise.all([scmApi.getSopCycles(), scmApi.getScenarios()]).then(([c, s]) => { setCycles(c); setScenarios(s); });
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#123456] text-white"><CalendarRange className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Sales &amp; Operations Planning (S&amp;OP / IBP)</h1>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-3">
          <div className="font-bold text-[#123456]">Planning Cycles</div>
          {cycles.map((c) => (
            <div key={c.id} className="p-3 rounded bg-[#F4F6F8] flex justify-between items-center text-xs">
              <div>
                <strong>{c.cycle_code}</strong> ({c.planning_period}) • Rev ${c.consensus_revenue_usd}
                <div className="text-[#5B6B7A]">{c.notes}</div>
              </div>
              {c.status !== 'PUBLISHED' ? (
                <button onClick={async () => { await scmApi.publishSopCycle(c.id); load(); }} className="px-2.5 py-1 bg-[#16803C] text-white rounded flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Publish Cycle
                </button>
              ) : (
                <span className="px-2 py-0.5 bg-emerald-50 text-[#16803C] font-semibold rounded">PUBLISHED</span>
              )}
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-3">
          <div className="font-bold text-[#123456]">What-If Disruption Scenarios</div>
          {scenarios.map((s) => (
            <div key={s.id} className="p-3 rounded bg-[#F4F6F8] text-xs space-y-1">
              <div className="flex justify-between font-bold"><span>{s.name}</span><span>Service {s.projected_service_level_pct}%</span></div>
              <div className="text-[#5B6B7A]">Demand Shock {s.demand_shock_pct}% • Supplier Cap {s.supplier_capacity_pct}% • Working Cap ${s.projected_working_capital_usd}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ScmSupplyPage: React.FC = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [plants, setPlants] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [grossDemand, setGrossDemand] = useState('450');

  const load = () => Promise.all([scmApi.getSupplyPlans(), scmApi.getPlants(), scmApi.getProducts()]).then(([p, pl, pr]) => {
    setPlans(p); setPlants(pl); setProducts(pr);
  });
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#0F9D8A] text-white"><Boxes className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">Multi-Echelon Supply Netting (MRP, MOQ &amp; Safety Stock)</h1>
          </div>
        </div>
        {plants[0] && products[0] && (
          <div className="flex gap-2">
            <input type="number" value={grossDemand} onChange={(e) => setGrossDemand(e.target.value)} className="w-24 px-2.5 py-1.5 text-xs border border-[#D9E1E8] rounded" />
            <button onClick={async () => { await scmApi.runSupplyNetting(plants[0].id, products[0].id, Number(grossDemand)); load(); }} className="px-3 py-1.5 text-xs bg-[#2563EB] text-white rounded font-semibold">
              Run Netting Calculation
            </button>
          </div>
        )}
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Plan #</th><th className="p-3">SKU / Plant</th><th className="p-3">Demand / Safety</th><th className="p-3">WMS Usable</th><th className="p-3">Recommended Order</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {plans.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-bold text-[#123456]">{p.plan_number}</td>
                <td className="p-3 text-xs">{p.sku_code} @ {p.plant_code}</td>
                <td className="p-3 text-xs">Gross {p.gross_demand_qty} + SS {p.safety_stock_qty}</td>
                <td className="p-3 font-medium">{p.on_hand_usable_qty} usable</td>
                <td className="p-3 font-bold text-[#2563EB]">{p.recommended_order_qty} units {p.is_shortage_flagged ? '⚠️ SHORTAGE' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

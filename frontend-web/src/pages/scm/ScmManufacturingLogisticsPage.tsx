import React, { useEffect, useState } from 'react';
import { Factory, Truck, ShieldAlert, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { scmApi } from './scm_api';

export const ScmManufacturingPage: React.FC = () => {
  const [runs, setRuns] = useState<any[]>([]);
  useEffect(() => { scmApi.getProductionRefs().then(setRuns); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#123456] text-white"><Factory className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">Manufacturing &amp; MES Production Coordination</h1>
          </div>
        </div>
        <span className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-50 text-[#B7791F] border border-amber-200">SIMULATED MES ADAPTER</span>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Production Order</th><th className="p-3">Plant / SKU</th><th className="p-3">BOM / Qty</th><th className="p-3">Yield</th><th className="p-3">MES Status</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {runs.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-bold text-[#123456]">{r.production_order_no}</td>
                <td className="p-3 text-xs">{r.plant_code} • {r.sku_code}</td>
                <td className="p-3 text-xs">{r.bom_version} ({r.planned_qty} units)</td>
                <td className="p-3 font-semibold text-[#16803C]">{r.yield_pct}%</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-[#1D70B8] text-xs font-semibold">{r.mes_status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ScmLogisticsPage: React.FC = () => {
  const [refs, setRefs] = useState<any[]>([]);
  useEffect(() => { scmApi.getShipmentRefs().then(setRefs); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#0F9D8A] text-white"><Truck className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Logistics &amp; Transport Execution (GlobSuite LMS / TMS Bridge)</h1>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">External Ref</th><th className="p-3">Mode</th><th className="p-3">Execution Status</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {refs.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-bold text-[#123456]">{r.external_shipment_ref}</td>
                <td className="p-3 text-xs">{r.mode}</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded bg-emerald-50 text-[#16803C] text-xs font-semibold">{r.current_status}</span></td>
              </tr>
            ))}
            {refs.length === 0 && <tr><td colSpan={3} className="p-6 text-center text-xs text-[#5B6B7A]">Run ATP confirmation on an order to link LMS/TMS shipments.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ScmCompliancePage: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  const load = () => scmApi.getTradeCompliance().then(setRows);
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#C0392B] text-white"><ShieldAlert className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Global Trade Compliance, HS References &amp; Sanctions Screening</h1>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">HS Code</th><th className="p-3">Corridor</th><th className="p-3">Sanctions</th><th className="p-3">Hold Status</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-bold text-[#123456]">{r.hs_code}</td>
                <td className="p-3 text-xs">{r.origin_country_iso} → {r.destination_country_iso}</td>
                <td className="p-3 text-xs">{r.sanctions_screening}</td>
                <td className="p-3">
                  {r.hold_active ? (
                    <button onClick={async () => { await scmApi.releaseTradeHold(r.id); load(); }} className="px-2.5 py-1 text-xs bg-[#16803C] text-white rounded flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Release Hold
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#16803C]">CLEARED</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ScmQualityPage: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => { scmApi.getQualityResults().then(setRows); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#16803C] text-white"><ShieldCheck className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Supplier Quality Management &amp; CAPA</h1>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Inspection</th><th className="p-3">Supplier / SKU</th><th className="p-3">Lot #</th><th className="p-3">Result</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-bold text-[#123456]">{r.inspection_code}</td>
                <td className="p-3 text-xs">{r.supplier_name} • {r.sku_code}</td>
                <td className="p-3 text-xs">{r.lot_number || 'N/A'}</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded bg-emerald-50 text-[#16803C] text-xs font-semibold">{r.result}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

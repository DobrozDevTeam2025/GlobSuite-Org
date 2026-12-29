import React, { useEffect, useState } from 'react';
import { ShoppingCart, Handshake, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { scmApi } from './scm_api';

export const ScmProcurementPage: React.FC = () => {
  const [reqs, setReqs] = useState<any[]>([]);
  const [pos, setPos] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const load = () => Promise.all([scmApi.getRequisitions(), scmApi.getPurchaseOrders()]).then(([r, p]) => { setReqs(r); setPos(p); });
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#123456] text-white"><ShoppingCart className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Procurement, Requisitions &amp; PO Governance</h1>
        </div>
      </div>
      {msg && <div className="p-3 rounded-lg bg-blue-50 text-sm text-[#1D70B8]">{msg}</div>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">Purchase Requisitions</div>
          {reqs.map((r) => (
            <div key={r.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between items-center">
              <div><strong>{r.req_number}</strong> • {r.sku_code} × {r.quantity} (${r.estimated_total_usd})</div>
              {r.status !== 'APPROVED' ? (
                <button onClick={async () => { await scmApi.approveRequisition(r.id); load(); }} className="px-2 py-1 bg-[#16803C] text-white rounded">Approve Budget</button>
              ) : (
                <span className="font-semibold text-[#16803C]">APPROVED</span>
              )}
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">Purchase Orders &amp; Supplier ASN</div>
          {pos.map((po) => (
            <div key={po.id} className="p-3 rounded bg-[#F4F6F8] text-xs space-y-1.5">
              <div className="flex justify-between font-bold"><span>{po.po_number} • {po.supplier_name}</span><span>{po.status}</span></div>
              <div className="flex gap-2">
                {(po.status === 'DRAFT' || po.status === 'APPROVED') && (
                  <button
                    onClick={async () => {
                      try { const res = await scmApi.releasePo(po.id); setMsg(res.status); load(); }
                      catch (e: any) { setMsg(e?.response?.data?.error || 'Release blocked.'); }
                    }}
                    className="px-2 py-1 bg-[#2563EB] text-white rounded"
                  >Release PO</button>
                )}
                {(po.status === 'RELEASED' || po.status === 'ACKNOWLEDGED') && (
                  <button
                    onClick={async () => {
                      const res = await scmApi.submitSupplierAsn(po.id, `ASN-${po.po_number}`);
                      setMsg(`Supplier ASN sent -> WMS ASN: ${res.wms_asn_number || 'OK'}`); load();
                    }}
                    className="px-2 py-1 bg-[#0F9D8A] text-white rounded"
                  >Submit Supplier ASN</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ScmSuppliersRiskPage: React.FC = () => {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [scorecards, setScorecards] = useState<any[]>([]);
  const [risks, setRisks] = useState<any[]>([]);
  useEffect(() => {
    Promise.all([scmApi.getSuppliers(), scmApi.getScorecards(), scmApi.getRisks()]).then(([s, sc, r]) => {
      setSuppliers(s); setScorecards(sc); setRisks(r);
    });
  }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#0F9D8A] text-white"><Handshake className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Supplier Relationship Management, Scorecards &amp; Risk Resilience</h1>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">Approved Vendor Master &amp; Scorecards</div>
          {suppliers.map((s) => (
            <div key={s.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{s.supplier_code}</strong> — {s.name} ({s.country_iso})</div>
              <span>ESG {s.esg_score} • Risk {s.risk_score}</span>
            </div>
          ))}
          {scorecards.map((sc) => (
            <div key={sc.id} className="p-2.5 rounded border border-[#D9E1E8] text-xs flex justify-between">
              <span>{sc.supplier_name} ({sc.period_label})</span>
              <span className="font-bold text-[#16803C]">OTD {sc.otd_pct}% • {sc.quality_ppm} PPM</span>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#C0392B]">Supply Network Risk Assessments</div>
          {risks.map((r) => (
            <div key={r.id} className="p-3 rounded bg-red-50/60 border border-red-200 text-xs space-y-1">
              <div className="font-bold text-[#C0392B]">{r.risk_code} ({r.severity}) — {r.supplier_name}</div>
              <div>{r.impact_summary}</div>
              <div className="text-[#123456]"><strong>Mitigation:</strong> {r.mitigation_plan}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ScmContractsPage: React.FC = () => {
  const [rfqs, setRfqs] = useState<any[]>([]);
  const [contracts, setContracts] = useState<any[]>([]);
  const load = () => Promise.all([scmApi.getRfqs(), scmApi.getContracts()]).then(([r, c]) => { setRfqs(r); setContracts(c); });
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#2563EB] text-white"><FileSpreadsheet className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Strategic Sourcing, RFQs, Bids &amp; Contracts</h1>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-3">
          <div className="font-bold text-[#123456]">Active Sourcing RFQs &amp; Supplier Bids</div>
          {rfqs.map((r) => (
            <div key={r.id} className="p-3 rounded bg-[#F4F6F8] text-xs space-y-2">
              <div className="flex justify-between font-bold"><span>{r.rfq_number} ({r.sku_code})</span><span>{r.status}</span></div>
              {(r.bids || []).map((b: any) => (
                <div key={b.id} className="flex justify-between items-center bg-white p-2 rounded border border-[#D9E1E8]">
                  <span>{b.supplier_name}: {b.unit_price} {b.currency} ({b.lead_time_days}d)</span>
                  {b.is_awarded ? (
                    <span className="text-[#16803C] font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> AWARDED</span>
                  ) : (
                    <button onClick={async () => { await scmApi.awardRfq(r.id, b.id); load(); }} className="px-2 py-0.5 bg-[#123456] text-white rounded">Award</button>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">Master Supply Contracts</div>
          {contracts.map((c) => (
            <div key={c.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{c.contract_number}</strong> • {c.supplier_name}<div>Commitment: ${c.annual_commitment_usd}</div></div>
              <span className="font-semibold text-[#16803C]">{c.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

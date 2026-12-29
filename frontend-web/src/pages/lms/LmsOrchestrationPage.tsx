import React, { useEffect, useState } from 'react';
import { Ship, Truck, Warehouse, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { lmsApi } from './lms_api';

export const LmsFreightAdapterPage: React.FC = () => {
  const [refs, setRefs] = useState<any[]>([]);
  useEffect(() => { lmsApi.getFreightRefs().then(setRefs); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#2563EB] text-white"><Ship className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">GlobSuite FMS Freight Orchestration Adapter</h1>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">LMS Order</th><th className="p-3">FMS Job Ref</th><th className="p-3">MBL / HBL</th><th className="p-3">Authoritative Source</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {refs.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-bold text-[#123456]">{r.order_number}</td>
                <td className="p-3 font-medium">{r.external_job_number}</td>
                <td className="p-3 text-xs">{r.master_bill_no || r.house_bill_no || 'Pending MBL'}</td>
                <td className="p-3 text-xs font-semibold text-[#0F9D8A]">{r.source_system} ({r.sync_status})</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const LmsTransportAdapterPage: React.FC = () => {
  const [refs, setRefs] = useState<any[]>([]);
  const load = () => lmsApi.getTmsRefs().then(setRefs);
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#0F9D8A] text-white"><Truck className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">GlobSuite TMS Transport & ePOD Adapter</h1>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">LMS Order</th><th className="p-3">TMS Trip Ref</th><th className="p-3">POD Status</th><th className="p-3">Override Action</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {refs.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-bold text-[#123456]">{r.order_number}</td>
                <td className="p-3">{r.external_trip_ref}</td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${r.pod_verified ? 'bg-emerald-50 text-[#16803C]' : 'bg-amber-50 text-[#B7791F]'}`}>
                    {r.pod_verified ? 'POD VERIFIED' : r.pod_override_reason ? 'OVERRIDE RECORDED' : 'AWAITING POD'}
                  </span>
                </td>
                <td className="p-3">
                  {!r.pod_verified && !r.pod_override_reason && (
                    <button
                      onClick={async () => { await lmsApi.recordPodOverride(r.order, 'Supervisor verified paper POD copy'); load(); }}
                      className="px-2.5 py-1 text-xs bg-[#123456] text-white rounded"
                    >
                      Record Authorized POD Override
                    </button>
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

export const LmsWarehouseAdapterPage: React.FC = () => {
  const [refs, setRefs] = useState<any[]>([]);
  useEffect(() => { lmsApi.getWmsRefs().then(setRefs); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#123456] text-white"><Warehouse className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">GlobSuite WMS Fulfillment & ATP Adapter</h1>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">LMS Order</th><th className="p-3">WMS Ref</th><th className="p-3">Stage</th><th className="p-3">Source System</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {refs.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-bold text-[#123456]">{r.order_number}</td>
                <td className="p-3">{r.activity_ref}</td>
                <td className="p-3 font-medium">{r.wms_stage}</td>
                <td className="p-3 text-xs text-[#0F9D8A] font-semibold">{r.source_system}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const LmsCustomsPage: React.FC = () => {
  const [customs, setCustoms] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const load = () => lmsApi.getCustomsRefs().then(setCustoms);
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#C0392B] text-white"><ShieldAlert className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Customs Declarations, Holds & Compliance Release</h1>
        </div>
      </div>
      {msg && <div className="p-3 rounded-lg bg-emerald-50 text-sm text-[#16803C]">{msg}</div>}
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Declaration #</th><th className="p-3">Order</th><th className="p-3">Jurisdiction / HS</th><th className="p-3">Status</th><th className="p-3">Action</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {customs.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-bold text-[#123456]">{c.declaration_number}</td>
                <td className="p-3">{c.order_number}</td>
                <td className="p-3 text-xs">{c.jurisdiction_country_iso} • HS {c.hs_codes_summary || 'N/A'}</td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${c.status === 'HOLD' ? 'bg-red-50 text-[#C0392B]' : 'bg-emerald-50 text-[#16803C]'}`}>
                    {c.status}
                  </span>
                </td>
                <td className="p-3">
                  {c.status !== 'CLEARED' && (
                    <button
                      onClick={async () => { const r = await lmsApi.releaseCustomsHold(c.id); setMsg(r.status); load(); }}
                      className="px-2.5 py-1 text-xs bg-[#16803C] text-white rounded flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Release Customs Hold
                    </button>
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

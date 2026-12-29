import React, { useEffect, useState } from 'react';
import { Radio, AlertTriangle, FileText } from 'lucide-react';
import { lmsApi } from './lms_api';

export const LmsTrackingPage: React.FC = () => {
  const [events, setEvents] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [code, setCode] = useState('PORT_DISCHARGE');
  const [loc, setLoc] = useState('Hamburg Eurogate');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [e, o] = await Promise.all([lmsApi.getTrackingEvents(), lmsApi.getOrders()]);
    setEvents(e); setOrders(o);
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#2563EB] text-white"><Radio className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">Unified Multimodal Tracking & Idempotent Events</h1>
          </div>
        </div>
        {orders[0] && (
          <div className="flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D9E1E8] rounded" />
            <input value={loc} onChange={(e) => setLoc(e.target.value)} className="px-2.5 py-1.5 text-xs border border-[#D9E1E8] rounded" />
            <button
              onClick={async () => {
                const res = await lmsApi.ingestTrackingEvent({
                  order: orders[0].id,
                  event_code: code,
                  location_name: loc,
                  event_sequence: events.length + 2,
                  source_system: 'LMS_CONTROL_TOWER',
                  is_simulated: true,
                });
                setMsg(res.deduplicated ? 'Deduplicated existing event' : 'Ingested new UTC milestone event');
                load();
              }}
              className="px-3 py-1.5 text-xs bg-[#123456] text-white rounded font-semibold"
            >
              Ingest Simulated Event
            </button>
          </div>
        )}
      </div>
      {msg && <div className="p-3 rounded-lg bg-blue-50 text-sm text-[#1D70B8]">{msg}</div>}
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Order</th><th className="p-3">Event Code</th><th className="p-3">Location</th><th className="p-3">UTC Timestamp</th><th className="p-3">Flags</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {events.map((ev) => (
              <tr key={ev.id}>
                <td className="p-3 font-bold text-[#123456]">{ev.order_number}</td>
                <td className="p-3 font-medium">{ev.event_code} (Seq #{ev.event_sequence})</td>
                <td className="p-3">{ev.location_name}</td>
                <td className="p-3 text-xs">{new Date(ev.occurred_at_utc).toISOString()}</td>
                <td className="p-3 text-xs flex gap-1">
                  {ev.is_simulated && <span className="px-2 py-0.5 rounded bg-amber-50 text-[#B7791F] font-semibold">SIMULATED</span>}
                  {ev.is_out_of_order && <span className="px-2 py-0.5 rounded bg-red-50 text-[#C0392B] font-semibold">OUT-OF-ORDER</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const LmsExceptionsPage: React.FC = () => {
  const [exceptions, setExceptions] = useState<any[]>([]);
  useEffect(() => { lmsApi.getExceptions().then(setExceptions); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#C0392B] text-white"><AlertTriangle className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Control Tower Exceptions & Disruption Management</h1>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Code</th><th className="p-3">Order</th><th className="p-3">Category & Severity</th><th className="p-3">Description</th><th className="p-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {exceptions.map((ex) => (
              <tr key={ex.id}>
                <td className="p-3 font-bold text-[#123456]">{ex.exception_code}</td>
                <td className="p-3">{ex.order_number}</td>
                <td className="p-3 text-xs">{ex.category} • <strong>{ex.severity}</strong></td>
                <td className="p-3 text-xs text-[#5B6B7A]">{ex.description}</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded bg-red-50 text-[#C0392B] text-xs font-semibold">{ex.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const LmsDocumentsPage: React.FC = () => {
  const [docs, setDocs] = useState<any[]>([]);
  useEffect(() => { lmsApi.getDocuments().then(setDocs); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#123456] text-white"><FileText className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Global Transport & Trade Document Vault</h1>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Document #</th><th className="p-3">Order</th><th className="p-3">Type / Version</th><th className="p-3">Sharing Scope</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {docs.map((d) => (
              <tr key={d.id}>
                <td className="p-3 font-bold text-[#123456]">{d.document_number}</td>
                <td className="p-3">{d.order_number}</td>
                <td className="p-3 text-xs">{d.document_type} (v{d.version})</td>
                <td className="p-3 text-xs">
                  Customer: <strong>{d.shared_with_customer ? 'Visible' : 'Restricted'}</strong> • Partner: <strong>{d.shared_with_partner ? 'Visible' : 'Restricted'}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

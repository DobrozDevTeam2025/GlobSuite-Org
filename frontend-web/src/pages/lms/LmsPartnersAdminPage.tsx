import React, { useEffect, useState } from 'react';
import { Handshake, PlugZap } from 'lucide-react';
import { lmsApi } from './lms_api';
import { LmsPartner } from './lms_types';

export const LmsPartnersPage: React.FC = () => {
  const [partners, setPartners] = useState<LmsPartner[]>([]);
  useEffect(() => { lmsApi.getPartners().then(setPartners); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#123456] text-white"><Handshake className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Global Carriers, Overseas Agents & Customs Brokers</h1>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Partner Code</th><th className="p-3">Name</th><th className="p-3">Role / Country</th><th className="p-3">On-Time SLA</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {partners.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-bold text-[#123456]">{p.partner_code}</td>
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3 text-xs">{p.partner_role} • {p.country_iso}</td>
                <td className="p-3 font-bold text-[#16803C]">{p.on_time_score_pct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const LmsIntegrationsPage: React.FC = () => {
  const [events, setEvents] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const load = () => lmsApi.getIntegrationEvents().then(setEvents);
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#1D70B8] text-white"><PlugZap className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">LMS Integration Outbox, Retry & Dead-Letter Queue</h1>
          </div>
        </div>
        <span className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-50 text-[#B7791F] border border-amber-200">SIMULATED OUTBOX MODE</span>
      </div>
      {msg && <div className="p-3 rounded-lg bg-blue-50 text-sm text-[#1D70B8]">{msg}</div>}
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Event ID</th><th className="p-3">Target</th><th className="p-3">Retries</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {events.map((ev) => (
              <tr key={ev.id}>
                <td className="p-3 font-bold text-[#123456]">
                  {ev.event_id}
                  {ev.is_simulated && <div className="text-[10px] text-[#B7791F] font-bold">SIMULATED</div>}
                </td>
                <td className="p-3 text-xs">{ev.target_system} • {ev.event_type}</td>
                <td className="p-3">{ev.retry_count} / {ev.max_retries}</td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs font-semibold ${ev.status === 'DELIVERED' ? 'bg-emerald-50 text-[#16803C]' : 'bg-red-50 text-[#C0392B]'}`}>{ev.status}</span></td>
                <td className="p-3 flex gap-2">
                  <button onClick={async () => { const r = await lmsApi.replayIntegrationEvent(ev.id); setMsg(r.status); load(); }} className="px-2.5 py-1 text-xs bg-[#2563EB] text-white rounded">Replay Now</button>
                  <button onClick={async () => { const r = await lmsApi.simulateIntegrationFailure(ev.id); setMsg(r.status); load(); }} className="px-2.5 py-1 text-xs border border-[#D9E1E8] rounded">Simulate Timeout</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Users, ClipboardList, Route as RouteIcon, CheckCircle2, RefreshCw } from 'lucide-react';
import { lmsApi } from './lms_api';
import { LmsCustomer, LmsLocation, LmsOrder } from './lms_types';

export const LmsCrmPage: React.FC = () => {
  const [customers, setCustomers] = useState<LmsCustomer[]>([]);
  const [name, setName] = useState('');
  const [country, setCountry] = useState('DE');
  const [credit, setCredit] = useState('250000');
  const [msg, setMsg] = useState('');

  const load = async () => setCustomers(await lmsApi.getCustomers());
  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await lmsApi.createCustomer({
        customer_code: `CUST-${Date.now().toString().slice(-5)}`,
        name,
        country_iso: country,
        credit_limit_usd: credit,
        kyc_status: 'VERIFIED',
      });
      setName('');
      setMsg('Customer onboarded & KYC verified.');
      load();
    } catch (err: any) {
      setMsg(err?.response?.data?.error || 'Failed to onboard customer.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#123456] text-white"><Users className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">CRM, Customer Onboarding & Credit Limits</h1>
        </div>
      </div>
      {msg && <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-[#1D70B8]">{msg}</div>}
      <form onSubmit={handleCreate} className="bg-white p-4 rounded-xl border border-[#D9E1E8] grid grid-cols-1 md:grid-cols-4 gap-3">
        <input required placeholder="Customer Name" value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm" />
        <input placeholder="ISO Country (DE)" value={country} onChange={(e) => setCountry(e.target.value)} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm" />
        <input type="number" placeholder="Credit Limit USD" value={credit} onChange={(e) => setCredit(e.target.value)} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm" />
        <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white rounded-lg text-sm font-semibold">Onboard Customer</button>
      </form>
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Code & Name</th><th className="p-3">KYC Status</th><th className="p-3">Credit Limit</th><th className="p-3">Override</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-3"><strong>{c.customer_code}</strong> — {c.name} ({c.country_iso})</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded bg-emerald-50 text-[#16803C] text-xs font-semibold border border-emerald-200">{c.kyc_status}</span></td>
                <td className="p-3">${c.credit_limit_usd}</td>
                <td className="p-3">
                  {c.credit_override_approved ? (
                    <span className="text-xs font-semibold text-[#16803C]">Override Approved</span>
                  ) : (
                    <button onClick={async () => { await lmsApi.approveCreditOverride(c.id); load(); }} className="px-2.5 py-1 text-xs bg-[#123456] text-white rounded">Approve Credit Override</button>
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

export const LmsOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<LmsOrder[]>([]);
  const [customers, setCustomers] = useState<LmsCustomer[]>([]);
  const [locations, setLocations] = useState<LmsLocation[]>([]);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({ customer: '', origin_location: '', destination_location: '', incoterm: 'CIF', declared_value_usd: '75000', is_high_value: false });

  const load = async () => {
    const [o, c, l] = await Promise.all([lmsApi.getOrders(), lmsApi.getCustomers(), lmsApi.getLocations()]);
    setOrders(o); setCustomers(c); setLocations(l);
    if (c.length > 0 && !form.customer) setForm((f) => ({ ...f, customer: String(c[0].id) }));
    if (l.length > 1 && !form.origin_location) setForm((f) => ({ ...f, origin_location: String(l[0].id), destination_location: String(l[1].id) }));
  };
  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await lmsApi.createOrder({
        customer: Number(form.customer),
        origin_location: Number(form.origin_location),
        destination_location: Number(form.destination_location),
        incoterm: form.incoterm,
        declared_value_usd: form.declared_value_usd,
        is_high_value: form.is_high_value,
      });
      setMsg('Order created in DRAFT state.');
      load();
    } catch (err: any) {
      setMsg(err?.response?.data?.error || 'Order creation failed.');
    }
  };

  const nextActionMap: Record<string, string> = {
    DRAFT: 'VALIDATED',
    VALIDATED: 'PLANNED',
    PLANNED: 'FREIGHT_BOOKED',
    FREIGHT_BOOKED: 'IN_TRANSIT',
    IN_TRANSIT: 'ARRIVED',
    ARRIVED: 'OUT_FOR_DELIVERY',
    OUT_FOR_DELIVERY: 'DELIVERED',
    DELIVERED: 'FINANCE_RECONCILED',
  };

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#2563EB] text-white"><ClipboardList className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">Global Order Orchestration Lifecycle</h1>
          </div>
        </div>
        <button onClick={load} className="px-3 py-1.5 border border-[#D9E1E8] rounded-lg text-sm flex items-center gap-1.5"><RefreshCw className="w-4 h-4" /> Refresh</button>
      </div>

      {msg && <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-[#1D70B8]">{msg}</div>}

      <form onSubmit={handleCreate} className="bg-white p-4 rounded-xl border border-[#D9E1E8] grid grid-cols-1 md:grid-cols-6 gap-3">
        <select value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} className="px-2.5 py-2 border border-[#D9E1E8] rounded-lg text-sm">
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={form.origin_location} onChange={(e) => setForm({ ...form, origin_location: e.target.value })} className="px-2.5 py-2 border border-[#D9E1E8] rounded-lg text-sm">
          {locations.map((l) => <option key={l.id} value={l.id}>Origin: {l.unlocode}</option>)}
        </select>
        <select value={form.destination_location} onChange={(e) => setForm({ ...form, destination_location: e.target.value })} className="px-2.5 py-2 border border-[#D9E1E8] rounded-lg text-sm">
          {locations.map((l) => <option key={l.id} value={l.id}>Dest: {l.unlocode}</option>)}
        </select>
        <input value={form.incoterm} onChange={(e) => setForm({ ...form, incoterm: e.target.value })} className="px-2.5 py-2 border border-[#D9E1E8] rounded-lg text-sm" placeholder="Incoterm" />
        <input type="number" value={form.declared_value_usd} onChange={(e) => setForm({ ...form, declared_value_usd: e.target.value })} className="px-2.5 py-2 border border-[#D9E1E8] rounded-lg text-sm" placeholder="USD Value" />
        <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white rounded-lg text-sm font-semibold">Create Order</button>
      </form>

      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Order #</th><th className="p-3">Customer / Lane</th><th className="p-3">Mode / Value</th><th className="p-3">Status</th><th className="p-3">Orchestrate</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="p-3 font-bold text-[#123456]">{o.order_number}</td>
                <td className="p-3 text-xs"><strong>{o.customer_name}</strong><div>{o.origin_code} → {o.destination_code} ({o.incoterm})</div></td>
                <td className="p-3 text-xs">{o.mode_mix} • ${o.declared_value_usd}</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#1D70B8] border border-blue-200">{o.status}</span></td>
                <td className="p-3 flex flex-wrap gap-1.5">
                  {nextActionMap[o.status] && (
                    <button
                      onClick={async () => {
                        try {
                          const r = await lmsApi.transitionOrder(o.id, nextActionMap[o.status]);
                          setMsg(r.status); load();
                        } catch (err: any) { setMsg(err?.response?.data?.error || 'Transition blocked by business rule.'); }
                      }}
                      className="px-2.5 py-1 text-xs bg-[#123456] text-white rounded hover:bg-[#2563EB]"
                    >
                      Advance → {nextActionMap[o.status]}
                    </button>
                  )}
                  <button
                    onClick={async () => {
                      const r = await lmsApi.linkAdapters(o.id);
                      setMsg(`Linked FMS:${r.fms.external_job_number}, TMS:${r.tms.external_trip_ref}, WMS ATP:${r.wms.atp_available_units}`);
                    }}
                    className="px-2.5 py-1 text-xs border border-[#D9E1E8] rounded hover:bg-[#F4F6F8]"
                  >
                    Sync FMS/TMS/WMS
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

export const LmsPlanningPage: React.FC = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [orders, setOrders] = useState<LmsOrder[]>([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [p, o] = await Promise.all([lmsApi.getPlans(), lmsApi.getOrders()]);
    setPlans(p); setOrders(o);
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#0F9D8A] text-white"><RouteIcon className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">Multimodal Route Planning & Leg Matrix</h1>
          </div>
        </div>
        {orders[0] && (
          <button
            onClick={async () => {
              await lmsApi.createPlan(orders[0].id, [
                { mode: 'ROAD', origin_location_id: orders[0].origin_location, destination_location_id: orders[0].origin_location, distance_km: 80 },
                { mode: 'OCEAN', origin_location_id: orders[0].origin_location, destination_location_id: orders[0].destination_location, distance_km: 12000 },
              ], false);
              setMsg(`Generated new multimodal plan for ${orders[0].order_number}`);
              load();
            }}
            className="px-3 py-2 bg-[#2563EB] text-white rounded-lg text-xs font-semibold"
          >
            Generate Multimodal Plan
          </button>
        )}
      </div>
      {msg && <div className="p-3 rounded-lg bg-blue-50 text-sm text-[#1D70B8]">{msg}</div>}
      <div className="space-y-4">
        {plans.map((p) => (
          <div key={p.id} className="bg-white p-5 rounded-xl border border-[#D9E1E8] space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-[#123456]">{p.plan_number} (v{p.version})</div>
              <div className="flex items-center gap-2">
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 font-semibold">{p.status}</span>
                {p.status === 'PENDING_CHANGE_APPROVAL' && (
                  <button onClick={async () => { await lmsApi.approvePlan(p.id); load(); }} className="px-2.5 py-1 text-xs bg-[#16803C] text-white rounded flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve Route
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {(p.legs || []).map((leg: any) => (
                <div key={leg.id} className="p-3 rounded-lg bg-[#F4F6F8] border border-[#D9E1E8] text-xs">
                  <div className="font-bold text-[#123456]">Leg #{leg.sequence_number}: {leg.mode}</div>
                  <div className="text-[#5B6B7A] mt-0.5">{leg.origin_code} → {leg.destination_code} ({leg.distance_km} km)</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

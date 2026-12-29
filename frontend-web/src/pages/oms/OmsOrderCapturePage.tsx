import React, { useEffect, useState } from 'react';
import { ClipboardList, CheckSquare, CheckCircle2 } from 'lucide-react';
import { omsApi } from './oms_api';
import { OmsCustomer, OmsProduct, OmsSalesOrder } from './oms_types';

export const OmsOrderCapturePage: React.FC = () => {
  const [orders, setOrders] = useState<OmsSalesOrder[]>([]);
  const [customers, setCustomers] = useState<OmsCustomer[]>([]);
  const [products, setProducts] = useState<OmsProduct[]>([]);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({ customer: '', product: '', qty: '5', channel: 'MANUAL_UI', order_type: 'SALES' });

  const load = async () => {
    const [o, c, p] = await Promise.all([omsApi.getOrders(), omsApi.getCustomers(), omsApi.getProducts()]);
    setOrders(o); setCustomers(c); setProducts(p);
    if (c.length > 0 && !form.customer) setForm((f) => ({ ...f, customer: String(c[0].id) }));
    if (p.length > 0 && !form.product) setForm((f) => ({ ...f, product: String(p[0].id) }));
  };
  useEffect(() => { load(); }, []);

  const handleIntake = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await omsApi.intakeOrder({
        customer: Number(form.customer),
        channel: form.channel,
        order_type: form.order_type,
        idempotency_key: `UI-${Date.now()}`,
        lines: [{ product: Number(form.product), ordered_qty: Number(form.qty) }],
      });
      setMsg(`Order ${res.order.order_number} captured (${res.order.header_status})`);
      load();
    } catch (err: any) {
      setMsg(err?.response?.data?.error || 'Intake failed.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#2563EB] text-white"><ClipboardList className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Multi-Channel Order Capture, Amendments &amp; Cancellation Guards</h1>
        </div>
      </div>
      {msg && <div className="p-3 rounded-lg bg-blue-50 text-sm text-[#1D70B8]">{msg}</div>}

      <form onSubmit={handleIntake} className="bg-white p-4 rounded-xl border border-[#D9E1E8] grid grid-cols-1 md:grid-cols-6 gap-3">
        <select value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} className="px-2.5 py-2 border border-[#D9E1E8] rounded-lg text-sm">
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} className="px-2.5 py-2 border border-[#D9E1E8] rounded-lg text-sm">
          {products.map((p) => <option key={p.id} value={p.id}>{p.sku_code} (${p.list_price})</option>)}
        </select>
        <input type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} className="px-2.5 py-2 border border-[#D9E1E8] rounded-lg text-sm" />
        <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} className="px-2.5 py-2 border border-[#D9E1E8] rounded-lg text-sm">
          <option value="MANUAL_UI">Manual UI</option>
          <option value="CUSTOMER_PORTAL">Customer Portal</option>
          <option value="EDI">EDI 850</option>
          <option value="MARKETPLACE">Marketplace</option>
        </select>
        <select value={form.order_type} onChange={(e) => setForm({ ...form, order_type: e.target.value })} className="px-2.5 py-2 border border-[#D9E1E8] rounded-lg text-sm">
          <option value="SALES">Commercial Sales</option>
          <option value="DROP_SHIP">Drop-Ship</option>
          <option value="CROSS_DOCK">Cross-Dock</option>
          <option value="INTERCOMPANY">Intercompany</option>
        </select>
        <button type="submit" className="px-4 py-2 bg-[#2563EB] text-white rounded-lg text-sm font-semibold">Capture Order</button>
      </form>

      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Order #</th><th className="p-3">Customer / Channel</th><th className="p-3">Value</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="p-3 font-bold text-[#123456]">{o.order_number} (rev {o.revision_number})</td>
                <td className="p-3 text-xs">{o.customer_name} • {o.channel} ({o.order_type})</td>
                <td className="p-3">${o.total_amount_usd} USD</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-[#1D70B8] text-xs font-semibold">{o.header_status}</span></td>
                <td className="p-3 flex flex-wrap gap-1.5">
                  {o.header_status === 'DRAFT' || o.header_status === 'VALIDATION_PENDING' ? (
                    <button onClick={async () => { const r = await omsApi.validateAndSubmit(o.id); setMsg(r.status); load(); }} className="px-2.5 py-1 text-xs bg-[#123456] text-white rounded">
                      Validate &amp; Submit
                    </button>
                  ) : null}
                  {o.header_status === 'ACCEPTED' || o.header_status === 'PARTIALLY_ALLOCATED' ? (
                    <button onClick={async () => { const r = await omsApi.allocateOrder(o.id); setMsg(r.status); load(); }} className="px-2.5 py-1 text-xs bg-[#0F9D8A] text-white rounded">
                      Allocate (WMS ATP)
                    </button>
                  ) : null}
                  {o.header_status === 'ALLOCATED' || o.header_status === 'PARTIALLY_ALLOCATED' ? (
                    <button onClick={async () => { const r = await omsApi.requestFulfilment(o.id); setMsg(`WMS: ${r.fulfilment_request} | TMS/FMS: ${r.freight_request}`); load(); }} className="px-2.5 py-1 text-xs bg-[#2563EB] text-white rounded">
                      Hand off WMS/TMS
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const OmsApprovalsPage: React.FC = () => {
  const [orders, setOrders] = useState<OmsSalesOrder[]>([]);
  const [msg, setMsg] = useState('');
  const load = () => omsApi.getOrders().then(setOrders);
  useEffect(() => { load(); }, []);

  const heldOrders = orders.filter((o) => o.credit_hold || o.pricing_hold || o.compliance_hold || o.header_status === 'ON_HOLD');

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#C0392B] text-white"><CheckSquare className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Credit, Margin Pricing &amp; Compliance Holds Queue</h1>
        </div>
      </div>
      {msg && <div className="p-3 rounded-lg bg-emerald-50 text-sm text-[#16803C]">{msg}</div>}
      <div className="bg-white rounded-xl border border-[#D9E1E8] divide-y divide-[#D9E1E8]">
        {heldOrders.map((o) => (
          <div key={o.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <div className="font-bold text-[#123456]">{o.order_number} — {o.customer_name} (${o.total_amount_usd})</div>
              <div className="text-xs text-[#C0392B]">
                Holds: {o.credit_hold ? 'CREDIT ' : ''}{o.pricing_hold ? 'PRICING ' : ''}{o.compliance_hold ? 'COMPLIANCE ' : ''}
              </div>
            </div>
            <div className="flex gap-2">
              {o.credit_hold && (
                <button onClick={async () => { const r = await omsApi.releaseHold(o.id, 'CREDIT'); setMsg(r.status); load(); }} className="px-2.5 py-1 text-xs bg-[#16803C] text-white rounded flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Release Credit
                </button>
              )}
              {o.pricing_hold && (
                <button onClick={async () => { const r = await omsApi.releaseHold(o.id, 'PRICING'); setMsg(r.status); load(); }} className="px-2.5 py-1 text-xs bg-[#2563EB] text-white rounded">
                  Approve Pricing
                </button>
              )}
              {o.compliance_hold && (
                <button onClick={async () => { const r = await omsApi.releaseHold(o.id, 'COMPLIANCE'); setMsg(r.status); load(); }} className="px-2.5 py-1 text-xs bg-[#123456] text-white rounded">
                  Clear Compliance
                </button>
              )}
            </div>
          </div>
        ))}
        {heldOrders.length === 0 && <div className="p-6 text-center text-xs text-[#5B6B7A]">Zero orders currently blocked on holds.</div>}
      </div>
    </div>
  );
};

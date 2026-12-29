import React, { useEffect, useState } from 'react';
import { RotateCcw, DollarSign } from 'lucide-react';
import { omsApi } from './oms_api';

export const OmsReturnsExceptionsPage: React.FC = () => {
  const [rmas, setRmas] = useState<any[]>([]);
  const [exceptions, setExceptions] = useState<any[]>([]);
  useEffect(() => {
    Promise.all([omsApi.getRmas(), omsApi.getExceptions()]).then(([r, e]) => { setRmas(r); setExceptions(e); });
  }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#B7791F] text-white"><RotateCcw className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Returns (RMA) &amp; Order Exception Cases</h1>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">Return Authorisations (RMA)</div>
          {rmas.map((r) => (
            <div key={r.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{r.rma_number}</strong> ({r.order_number}) • {r.returned_qty} units</div>
              <span className="font-semibold text-[#B7791F]">{r.disposition} • {r.status}</span>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#C0392B]">Order Exception Cases</div>
          {exceptions.map((ex) => (
            <div key={ex.id} className="p-3 rounded bg-red-50 text-xs flex justify-between">
              <div><strong>{ex.case_number}</strong> ({ex.order_number})<div>{ex.description}</div></div>
              <span className="font-bold text-[#C0392B]">{ex.severity}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const OmsFinancePage: React.FC = () => {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const load = () => Promise.all([omsApi.getInvoiceRequests(), omsApi.getOrders()]).then(([i, o]) => { setInvoices(i); setOrders(o); });
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#16803C] text-white"><DollarSign className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">OMS Invoice Requests &amp; ERP Reconciliation</h1>
          </div>
        </div>
        {orders[0] && (
          <button
            onClick={async () => {
              const r = await omsApi.requestInvoice(orders[0].id);
              setMsg(r.deduplicated ? `Already posted: ${r.invoice.invoice_request_no}` : `Posted ${r.invoice.invoice_request_no}`);
              load();
            }}
            className="px-3 py-2 bg-[#16803C] text-white rounded-lg text-xs font-semibold"
          >
            Trigger ERP Invoice Request
          </button>
        )}
      </div>
      {msg && <div className="p-3 rounded-lg bg-emerald-50 text-sm text-[#16803C]">{msg}</div>}
      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr><th className="p-3">Invoice Req #</th><th className="p-3">Order #</th><th className="p-3">USD Amount (FX)</th><th className="p-3">ERP Status</th></tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {invoices.map((inv) => (
              <tr key={inv.id}>
                <td className="p-3 font-bold text-[#123456]">{inv.invoice_request_no}</td>
                <td className="p-3">{inv.order_number}</td>
                <td className="p-3">${inv.amount_usd} USD ({inv.currency} @ {inv.fx_rate_snapshot})</td>
                <td className="p-3 font-semibold text-[#16803C]">{inv.erp_sync_status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

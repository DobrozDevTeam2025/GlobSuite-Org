import React, { useEffect, useState } from 'react';
import {
  RotateCcw, Users, Building2, BarChart3, PlugZap,
  RefreshCw, ShieldAlert, CheckCircle2, FileText, ArrowRightLeft,
} from 'lucide-react';
import { wmsApi } from './wms_api';
import {
  wmsEnterpriseApi,
  WmsRmaRecord, WmsEquipmentRecord, WmsLabourShiftRecord,
  WmsIntegrationEventRecord,
} from './wms_enterprise_api';
import { WmsWarehouse, WmsItem } from './wms_types';

const StatusPill: React.FC<{ label: string; tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }> = ({
  label, tone = 'neutral',
}) => {
  const styles: Record<string, string> = {
    success: 'bg-emerald-50 text-[#16803C] border-emerald-200',
    warning: 'bg-amber-50 text-[#B7791F] border-amber-200',
    danger: 'bg-red-50 text-[#C0392B] border-red-200',
    info: 'bg-blue-50 text-[#1D70B8] border-blue-200',
    neutral: 'bg-slate-100 text-[#172B4D] border-[#D9E1E8]',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[tone]}`}>
      {label}
    </span>
  );
};

// ==========================================
// 1. RETURNS (RMA) MANAGEMENT PAGE
// ==========================================
export const WmsReturnsPage: React.FC = () => {
  const [rmas, setRmas] = useState<WmsRmaRecord[]>([]);
  const [warehouses, setWarehouses] = useState<WmsWarehouse[]>([]);
  const [items, setItems] = useState<WmsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    warehouse: '', item: '', customer_name: '', original_order_ref: '',
    quantity: '1', lot_number: '', serial_number: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [r, w, it] = await Promise.all([
        wmsEnterpriseApi.getRmas(),
        wmsApi.getWarehouses(),
        wmsApi.getItems(),
      ]);
      setRmas(r);
      setWarehouses(w);
      setItems(it);
      if (w.length > 0 && !form.warehouse) setForm((f) => ({ ...f, warehouse: String(w[0].id) }));
      if (it.length > 0 && !form.item) setForm((f) => ({ ...f, item: String(it[0].id) }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreateRma = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await wmsEnterpriseApi.createRma({
        rma_number: `RMA-${Date.now().toString().slice(-6)}`,
        warehouse: Number(form.warehouse),
        item: form.item ? Number(form.item) : null,
        customer_name: form.customer_name,
        original_order_ref: form.original_order_ref,
        quantity: form.quantity,
        lot_number: form.lot_number,
        serial_number: form.serial_number,
        status: 'ARRIVED',
      });
      setMsg('RMA return receipt registered.');
      setForm((f) => ({ ...f, customer_name: '', original_order_ref: '', lot_number: '', serial_number: '' }));
      load();
    } catch (err: any) {
      setMsg(err?.response?.data?.error || 'Failed to create RMA.');
    }
  };

  const handleDispose = async (id: number, disposition: string) => {
    try {
      const res = await wmsEnterpriseApi.disposeRma(id, disposition, `Disposition ${disposition} verified`);
      setMsg(res.status);
      load();
    } catch (err: any) {
      setMsg(err?.response?.data?.error || 'Permission or validation error.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#123456] text-white"><RotateCcw className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">Returns & Reverse Logistics (RMA)</h1>
          </div>
        </div>
        <button onClick={load} className="px-3 py-1.5 text-sm font-medium border border-[#D9E1E8] rounded-lg hover:bg-[#F4F6F8] flex items-center gap-1.5">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-[#1D70B8] flex items-center justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="text-xs underline">Dismiss</button>
        </div>
      )}

      <form onSubmit={handleCreateRma} className="bg-white p-5 rounded-xl border border-[#D9E1E8] grid grid-cols-1 md:grid-cols-4 gap-3">
        <select value={form.warehouse} onChange={(e) => setForm({ ...form, warehouse: e.target.value })} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm">
          {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
        </select>
        <select value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm">
          {items.map((it) => <option key={it.id} value={it.id}>{it.sku_code} — {it.name}</option>)}
        </select>
        <input required placeholder="Customer Name" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm" />
        <input placeholder="Original Order Ref" value={form.original_order_ref} onChange={(e) => setForm({ ...form, original_order_ref: e.target.value })} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm" />
        <input type="number" min="1" placeholder="Qty" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm" />
        <input placeholder="Lot Number" value={form.lot_number} onChange={(e) => setForm({ ...form, lot_number: e.target.value })} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm" />
        <input placeholder="Serial Number" value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm" />
        <button type="submit" className="px-4 py-2 bg-[#2563EB] hover:bg-[#123456] text-white rounded-lg text-sm font-semibold">
          Log Return Receipt
        </button>
      </form>

      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#5B6B7A]">Loading RMA queue...</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F4F6F8] text-[#5B6B7A] text-xs uppercase border-b border-[#D9E1E8]">
              <tr>
                <th className="p-3">RMA #</th>
                <th className="p-3">Customer / Order</th>
                <th className="p-3">SKU / Lot / Serial</th>
                <th className="p-3">Qty</th>
                <th className="p-3">Disposition</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1E8]">
              {rmas.map((r) => (
                <tr key={r.id} className="hover:bg-[#F4F6F8]/60">
                  <td className="p-3 font-semibold text-[#123456]">{r.rma_number}</td>
                  <td className="p-3">
                    <div className="font-medium">{r.customer_name}</div>
                    <div className="text-xs text-[#5B6B7A]">{r.original_order_ref || 'No order ref'}</div>
                  </td>
                  <td className="p-3 text-xs">
                    <div className="font-semibold">{r.sku_code || 'Multi-SKU'}</div>
                    <div className="text-[#5B6B7A]">Lot: {r.lot_number || 'N/A'} • SN: {r.serial_number || 'N/A'}</div>
                  </td>
                  <td className="p-3 font-medium">{r.quantity}</td>
                  <td className="p-3"><StatusPill label={r.disposition} tone={r.disposition === 'RESTOCK_AVAILABLE' ? 'success' : 'warning'} /></td>
                  <td className="p-3"><StatusPill label={r.status} tone={r.status === 'CLOSED' ? 'success' : 'info'} /></td>
                  <td className="p-3">
                    {r.status !== 'CLOSED' ? (
                      <div className="flex flex-wrap gap-1.5">
                        <button onClick={() => handleDispose(r.id, 'RESTOCK_AVAILABLE')} className="px-2 py-1 text-xs bg-[#16803C] text-white rounded hover:opacity-90">
                          Restock Available
                        </button>
                        <button onClick={() => handleDispose(r.id, 'QUARANTINE_REWORK')} className="px-2 py-1 text-xs bg-[#B7791F] text-white rounded hover:opacity-90">
                          Quarantine
                        </button>
                        <button onClick={() => handleDispose(r.id, 'SCRAP_RECYCLE')} className="px-2 py-1 text-xs bg-[#C0392B] text-white rounded hover:opacity-90">
                          Scrap
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-[#5B6B7A]">Disposed & Posted</span>
                    )}
                  </td>
                </tr>
              ))}
              {rmas.length === 0 && (
                <tr><td colSpan={7} className="p-6 text-center text-[#5B6B7A]">No RMA return authorizations recorded.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

// ==========================================
// 2. LABOUR & EQUIPMENT PAGE
// ==========================================
export const WmsLabourEquipmentPage: React.FC = () => {
  const [equipment, setEquipment] = useState<WmsEquipmentRecord[]>([]);
  const [shifts, setShifts] = useState<WmsLabourShiftRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([wmsEnterpriseApi.getEquipment(), wmsEnterpriseApi.getLabourShifts()])
      .then(([eq, sh]) => {
        setEquipment(eq);
        setShifts(sh);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#0F9D8A] text-white"><Users className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Labour Shifts & Material Handling Equipment</h1>
        </div>
      </div>

      {loading ? (
        <div className="p-8 bg-white rounded-xl border border-[#D9E1E8] text-center text-sm text-[#5B6B7A]">Loading workforce & fleet assets...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-hidden">
            <div className="p-4 border-b border-[#D9E1E8] font-bold text-[#123456]">Active Warehouse Labour Shifts</div>
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A]">
                <tr>
                  <th className="p-3">Operator</th>
                  <th className="p-3">Shift & Skills</th>
                  <th className="p-3">Tasks</th>
                  <th className="p-3">Utilization</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9E1E8]">
                {shifts.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3">
                      <div className="font-semibold text-[#172B4D]">{s.worker_name}</div>
                      <div className="text-xs text-[#5B6B7A]">{s.role_title}</div>
                    </td>
                    <td className="p-3 text-xs">
                      <div className="font-medium">{s.shift_code}</div>
                      <div className="text-[#5B6B7A]">{s.skills || 'Standard Floor'}</div>
                    </td>
                    <td className="p-3 font-medium">{s.tasks_completed} ({s.units_handled} u)</td>
                    <td className="p-3"><StatusPill label={`${s.utilization_pct}% • ${s.status}`} tone="success" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-hidden">
            <div className="p-4 border-b border-[#D9E1E8] font-bold text-[#123456]">Material Handling Equipment & Automation</div>
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A]">
                <tr>
                  <th className="p-3">Asset</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Health</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9E1E8]">
                {equipment.map((eq) => (
                  <tr key={eq.id}>
                    <td className="p-3">
                      <div className="font-semibold text-[#123456]">{eq.asset_code}</div>
                      <div className="text-xs text-[#5B6B7A]">{eq.name}</div>
                    </td>
                    <td className="p-3 text-xs font-medium">{eq.equipment_type}</td>
                    <td className="p-3 font-semibold">{eq.battery_or_health_pct}%</td>
                    <td className="p-3">
                      <StatusPill
                        label={eq.status}
                        tone={eq.status === 'AVAILABLE' ? 'success' : eq.status === 'IN_USE' ? 'info' : 'danger'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 3. 3PL CLIENT PORTAL PAGE
// ==========================================
export const WmsClientPortalPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [selectedClient, setSelectedClient] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const loadPortal = async (clientName?: string) => {
    setLoading(true);
    try {
      const res = await wmsEnterpriseApi.getClientPortalOverview(clientName);
      setData(res);
      if (res?.selected_client) setSelectedClient(res.selected_client);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadPortal(); }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#2563EB] text-white"><Building2 className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">3PL Client Inventory & SLA Portal</h1>
          </div>
        </div>
        {data?.clients && (
          <select
            value={selectedClient}
            onChange={(e) => loadPortal(e.target.value)}
            className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm font-medium bg-[#F4F6F8]"
          >
            {data.clients.map((c: any) => (
              <option key={c.id} value={c.name}>{c.name} ({c.country_iso} • {c.currency})</option>
            ))}
          </select>
        )}
      </div>

      {loading || !data ? (
        <div className="p-8 bg-white rounded-xl border border-[#D9E1E8] text-center text-sm text-[#5B6B7A]">Loading client-isolated workspace...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-[#D9E1E8]">
              <div className="text-xs font-semibold text-[#5B6B7A] uppercase">Client Stock On Hand</div>
              <div className="text-2xl font-bold text-[#123456] mt-1">{data.stock_summary?.on_hand || 0} units</div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-[#D9E1E8]">
              <div className="text-xs font-semibold text-[#5B6B7A] uppercase">Available to Promise (ATP)</div>
              <div className="text-2xl font-bold text-[#16803C] mt-1">{data.stock_summary?.available || 0} units</div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-[#D9E1E8]">
              <div className="text-xs font-semibold text-[#5B6B7A] uppercase">Allocated for Dispatch</div>
              <div className="text-2xl font-bold text-[#2563EB] mt-1">{data.stock_summary?.allocated || 0} units</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-3">
              <div className="font-bold text-[#123456]">Client Owned Inventory</div>
              <div className="divide-y divide-[#D9E1E8] text-sm">
                {(data.inventory_rows || []).map((b: any) => (
                  <div key={b.id} className="py-2 flex items-center justify-between">
                    <div>
                      <div className="font-semibold">{b.sku_code} — {b.item_name}</div>
                      <div className="text-xs text-[#5B6B7A]">Bin {b.bin_code} • Lot {b.lot_number || 'N/A'}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">{b.quantity_available} avail</div>
                      <StatusPill label={b.stock_status} tone={b.stock_status === 'AVAILABLE' ? 'success' : 'warning'} />
                    </div>
                  </div>
                ))}
                {(data.inventory_rows || []).length === 0 && <div className="text-xs text-[#5B6B7A] py-4">No client balances for selection.</div>}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-3">
              <div className="font-bold text-[#123456]">3PL Billing & Documents</div>
              <div className="divide-y divide-[#D9E1E8] text-sm">
                {(data.billing_lines || []).map((bil: any) => (
                  <div key={bil.id} className="py-2 flex items-center justify-between">
                    <div>
                      <div className="font-semibold">{bil.activity_number} ({bil.activity_type})</div>
                      <div className="text-xs text-[#5B6B7A]">Qty: {bil.quantity} × {bil.unit_rate} {bil.currency}</div>
                    </div>
                    <div className="font-bold text-[#123456]">{bil.total_amount} {bil.currency}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// ==========================================
// 4. RECONCILED REPORTS & ANALYTICS PAGE
// ==========================================
export const WmsReportsPage: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    wmsEnterpriseApi.getReportsSummary().then(setSummary).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 bg-white rounded-xl border border-[#D9E1E8] text-center text-sm text-[#5B6B7A]">Reconciling ledger & billing transactions...</div>;
  }

  const inv = summary?.inventory_reconciliation || {};
  const bil = summary?.billing_reconciliation || {};
  const qc = summary?.quality_metrics || {};
  const ful = summary?.fulfilment_metrics || {};

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#123456] text-white"><BarChart3 className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">WMS Governance & Transaction-Reconciled Reports</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8]">
          <div className="text-xs font-semibold text-[#5B6B7A] uppercase">Balance On-Hand Total</div>
          <div className="text-2xl font-bold text-[#123456] mt-1">{inv.balance_on_hand || 0}</div>
          <div className="text-xs text-[#5B6B7A] mt-1">Across {inv.sku_count || 0} active SKUs</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8]">
          <div className="text-xs font-semibold text-[#5B6B7A] uppercase">Ledger Reconciliation Delta</div>
          <div className="text-2xl font-bold text-[#0F9D8A] mt-1">{inv.ledger_net_delta || 0}</div>
          <div className="text-xs mt-1">
            Variance: <span className="font-bold">{inv.variance ?? 0} units</span>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8]">
          <div className="text-xs font-semibold text-[#5B6B7A] uppercase">3PL Accrued + Billed</div>
          <div className="text-2xl font-bold text-[#2563EB] mt-1">${Number(bil.total_3pl_charges || 0).toFixed(2)}</div>
          <div className="text-xs text-[#5B6B7A] mt-1">Accrued: ${Number(bil.unbilled_amount || 0).toFixed(2)}</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8]">
          <div className="text-xs font-semibold text-[#5B6B7A] uppercase">QC & Dispatch Rate</div>
          <div className="text-2xl font-bold text-[#16803C] mt-1">{ful.dispatched_orders || 0} / {ful.total_orders || 0}</div>
          <div className="text-xs text-[#5B6B7A] mt-1">QC Passed: {qc.passed_count || 0} • Quarantined: {qc.quarantined_count || 0}</div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 5. INTEGRATIONS & OUTBOX DLQ MONITOR
// ==========================================
export const WmsIntegrationsPage: React.FC = () => {
  const [events, setEvents] = useState<WmsIntegrationEventRecord[]>([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setEvents(await wmsEnterpriseApi.getIntegrationEvents());
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-[#1D70B8] text-white"><PlugZap className="w-5 h-5" /></div>
          <div>
            <h1 className="text-xl font-bold text-[#172B4D]">WMS Integration Outbox, Retry & Dead-Letter Queue</h1>
          </div>
        </div>
        <StatusPill label="SIMULATED CONNECTOR MODE" tone="warning" />
      </div>

      {msg && <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-[#1D70B8]">{msg}</div>}

      <div className="bg-white rounded-xl border border-[#D9E1E8] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F4F6F8] text-xs uppercase text-[#5B6B7A] border-b border-[#D9E1E8]">
            <tr>
              <th className="p-3">Event ID</th>
              <th className="p-3">Target System</th>
              <th className="p-3">Event Type & Correlation</th>
              <th className="p-3">Retries</th>
              <th className="p-3">Status</th>
              <th className="p-3">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D9E1E8]">
            {events.map((ev) => (
              <tr key={ev.id}>
                <td className="p-3 font-semibold text-[#123456]">
                  {ev.event_id}
                  {ev.is_simulated && <div className="text-[10px] font-bold text-[#B7791F]">SIMULATED</div>}
                </td>
                <td className="p-3 font-medium">{ev.target_system}</td>
                <td className="p-3 text-xs">
                  <div className="font-semibold">{ev.event_type}</div>
                  <div className="text-[#5B6B7A]">{ev.correlation_id}</div>
                  {ev.last_error && <div className="text-[#C0392B] mt-0.5">{ev.last_error}</div>}
                </td>
                <td className="p-3">{ev.retry_count} / {ev.max_retries}</td>
                <td className="p-3">
                  <StatusPill
                    label={ev.status}
                    tone={ev.status === 'DELIVERED' ? 'success' : ev.status === 'DEAD_LETTER' ? 'danger' : 'warning'}
                  />
                </td>
                <td className="p-3 flex gap-2">
                  <button
                    onClick={async () => {
                      const res = await wmsEnterpriseApi.replayIntegrationEvent(ev.id);
                      setMsg(res.status);
                      load();
                    }}
                    className="px-2.5 py-1 text-xs font-semibold bg-[#2563EB] text-white rounded hover:bg-[#123456]"
                  >
                    Replay Now
                  </button>
                  <button
                    onClick={async () => {
                      const res = await wmsEnterpriseApi.simulateIntegrationFailure(ev.id);
                      setMsg(res.status);
                      load();
                    }}
                    className="px-2.5 py-1 text-xs font-semibold border border-[#D9E1E8] rounded hover:bg-[#F4F6F8]"
                  >
                    Simulate Timeout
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

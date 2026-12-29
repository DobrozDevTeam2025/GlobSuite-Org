import React, { useState, useEffect } from 'react';
import {
  Boxes,
  Search,
  Plus,
  GitBranch,
  Scissors,
  Play,
  RefreshCw,
  X,
  ArrowRight,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { BsntBatch, BsntGenealogyTrace, BsntReservationAllocation } from './bsnt_types';
import { bsntApi } from './bsnt_api';

export const BsntBatchRegistryPage: React.FC = () => {
  const [batches, setBatches] = useState<BsntBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Genealogy Drawer/Modal
  const [traceData, setTraceData] = useState<BsntGenealogyTrace | null>(null);

  // Split Modal
  const [splitTarget, setSplitTarget] = useState<BsntBatch | null>(null);
  const [splitQty, setSplitQty] = useState(10);
  const [splitReason, setSplitReason] = useState('Customer export sub-lot allocation');
  const [splitLoc, setSplitLoc] = useState('EXPORT-BAY-02');
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // New Batch Modal
  const [registerOpen, setRegisterOpen] = useState(false);
  const [newSku, setNewSku] = useState('SKU-VAC-900');
  const [newProd, setNewProd] = useState('Biologics Cold-Chain Vaccine Vial (10-Dose)');
  const [newMfgCode, setNewMfgCode] = useState('');
  const [newMfgName, setNewMfgName] = useState('BioNordic Synthesis GmbH');
  const [newQty, setNewQty] = useState(250);
  const [newExp, setNewExp] = useState('2027-08-15');

  // FEFO/FIFO Simulator Modal
  const [allocOpen, setAllocOpen] = useState(false);
  const [allocSku, setAllocSku] = useState('SKU-VAC-900');
  const [allocQty, setAllocQty] = useState(50);
  const [allocOrder, setAllocOrder] = useState('ORD-2026-8812');
  const [allocCustomer, setAllocCustomer] = useState('Zurich University Hospital');
  const [allocStrategy, setAllocStrategy] = useState('FEFO');
  const [allocResults, setAllocResults] = useState<BsntReservationAllocation[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      setBatches(await bsntApi.getBatches({ search: search || undefined, status: statusFilter }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleOpenTrace = async (batchId: number) => {
    const res = await bsntApi.getBatchGenealogy(batchId);
    setTraceData(res);
  };

  const handleSplitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!splitTarget) return;
    setActionMsg(null);
    try {
      const child = await bsntApi.splitBatch(splitTarget.id, splitQty, splitReason, splitLoc);
      setActionMsg({ type: 'ok', text: `Batch split succeeded! Created child batch ${child.internal_batch_id}.` });
      setSplitTarget(null);
      loadData();
    } catch (err: any) {
      setActionMsg({ type: 'err', text: err.message || 'Batch split blocked.' });
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMsg(null);
    try {
      const created = await bsntApi.registerBatch({
        sku_code: newSku,
        product_name: newProd,
        manufacturer_batch_code: newMfgCode,
        manufacturer_name: newMfgName,
        initial_quantity: newQty,
        expiry_date: newExp,
        batch_status: 'released',
        quality_status: 'released',
      });
      setActionMsg({ type: 'ok', text: `Registered batch ${created.internal_batch_id}.` });
      setRegisterOpen(false);
      setNewMfgCode('');
      loadData();
    } catch (err: any) {
      setActionMsg({ type: 'err', text: err.message || 'Registration failed.' });
    }
  };

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMsg(null);
    try {
      const res = await bsntApi.allocateOrder({
        sku_code: allocSku,
        quantity: allocQty,
        order_number: allocOrder,
        customer_name: allocCustomer,
        strategy: allocStrategy,
      });
      setAllocResults(res);
      loadData();
    } catch (err: any) {
      setActionMsg({ type: 'err', text: err.message || 'Allocation blocked.' });
    }
  };

  return (
    <div className="space-y-6 text-[#263746]">
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#167D9A] uppercase tracking-wider mb-1">
            <Boxes className="w-4 h-4" />
            <span>Lot Balances, Genealogy & FIFO/FEFO Engine</span>
          </div>
          <h1 className="text-xl font-bold text-[#12304A]">Batch / Lot Registry & Genealogy</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => { setAllocResults([]); setAllocOpen(true); }}
            className="px-3.5 py-2 bg-[#167D9A] hover:bg-[#126881] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Play className="w-3.5 h-3.5" />
            FIFO / FEFO Allocation
          </button>
          <button
            onClick={() => setRegisterOpen(true)}
            className="px-4 py-2 bg-[#12304A] hover:bg-[#1d4568] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            Register Batch
          </button>
        </div>
      </div>

      {actionMsg && (
        <div className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
          actionMsg.type === 'ok' ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-red-50 border-red-300 text-red-900'
        }`}>
          <span className="flex items-center gap-2">
            {actionMsg.type === 'ok' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-red-600" />}
            {actionMsg.text}
          </span>
          <button onClick={() => setActionMsg(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadData()}
            placeholder="Search internal batch ID, manufacturer lot, or SKU..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-medium"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold"
        >
          <option value="all">All Statuses</option>
          <option value="released">Released</option>
          <option value="restricted">Restricted</option>
          <option value="quarantined">Quarantined</option>
          <option value="recalled">Recalled</option>
          <option value="exhausted">Exhausted</option>
        </select>
        <button onClick={loadData} className="px-4 py-2 bg-[#12304A] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Filter
        </button>
      </div>

      {/* Batch Table */}
      <div className="bg-white border border-[#DCE3EA] rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#DCE3EA] text-xs">
            <thead className="bg-[#F5F7FA]">
              <tr>
                <th className="px-4 py-3 text-left font-bold text-[#12304A] uppercase">Batch & Mfg Lot</th>
                <th className="px-4 py-3 text-left font-bold text-[#12304A] uppercase">Product & Origin</th>
                <th className="px-4 py-3 text-left font-bold text-[#12304A] uppercase">Mfg / Expiry Dates</th>
                <th className="px-4 py-3 text-left font-bold text-[#12304A] uppercase">Balances (Avail / On-Hand)</th>
                <th className="px-4 py-3 text-left font-bold text-[#12304A] uppercase">Dimensions (Batch / QA / Customs)</th>
                <th className="px-4 py-3 text-right font-bold text-[#12304A] uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3EA] bg-white">
              {batches.map((b) => (
                <tr key={b.id} className="hover:bg-[#F5F7FA] transition">
                  <td className="px-4 py-3">
                    <div className="font-mono font-bold text-[#12304A]">{b.internal_batch_id}</div>
                    <div className="text-[11px] text-gray-600 font-mono">MFG: {b.manufacturer_batch_code}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#263746]">{b.sku_code}</div>
                    <div className="text-[11px] text-gray-600">{b.manufacturer_name} ({b.country_of_origin})</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px]">
                    <div>Mfg: {b.manufacture_date || 'N/A'}</div>
                    <div className="font-bold text-[#12304A]">Exp: {b.expiry_date || 'N/A'}</div>
                  </td>
                  <td className="px-4 py-3 font-mono">
                    <div className="font-bold text-[#2E8B57]">{b.available_quantity} avail</div>
                    <div className="text-[11px] text-gray-600">{b.on_hand_quantity} total ({b.allocated_quantity} alloc) {b.uom}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        b.batch_status === 'released' ? 'bg-emerald-100 text-emerald-800' :
                        b.batch_status === 'recalled' || b.batch_status === 'quarantined' ? 'bg-red-100 text-red-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>{b.batch_status}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-800">QA: {b.quality_status}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-800">{b.customs_status}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => handleOpenTrace(b.id)}
                      className="px-2.5 py-1 rounded border border-[#DCE3EA] text-[#12304A] hover:bg-blue-50 font-semibold inline-flex items-center gap-1"
                    >
                      <GitBranch className="w-3.5 h-3.5 text-[#167D9A]" />
                      Genealogy
                    </button>
                    {b.available_quantity > 0 && b.batch_status === 'released' && (
                      <button
                        onClick={() => { setSplitTarget(b); setSplitQty(Math.min(10, b.available_quantity)); }}
                        className="px-2.5 py-1 rounded border border-[#DCE3EA] text-[#12304A] hover:bg-amber-50 font-semibold inline-flex items-center gap-1"
                      >
                        <Scissors className="w-3.5 h-3.5 text-[#E6A23C]" />
                        Split
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Genealogy Modal */}
      {traceData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-6 border border-[#DCE3EA] space-y-4 text-xs max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EA]">
              <h3 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-[#167D9A]" />
                Forward & Backward Genealogy: {traceData.batch.internal_batch_id}
              </h3>
              <button onClick={() => setTraceData(null)} className="text-gray-400 hover:text-gray-700"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-lg bg-[#F5F7FA] border border-[#DCE3EA] space-y-2">
                <h4 className="font-bold text-[#12304A] uppercase text-[11px]">Backward Lineage (Parents / Raw Inputs)</h4>
                {traceData.backward_lineage.length === 0 ? (
                  <p className="text-gray-500">Origin lot — no upstream parent splits/merges recorded.</p>
                ) : (
                  traceData.backward_lineage.map((l, idx) => (
                    <div key={idx} className="p-2 bg-white rounded border border-[#DCE3EA] font-mono">
                      <div className="font-bold text-[#167D9A]">{l.parent_internal_id} &rarr; {l.child_internal_id}</div>
                      <div className="text-[11px] text-gray-600">{l.relation} &bull; Qty: {l.quantity} &bull; {l.origin}</div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-3.5 rounded-lg bg-[#F5F7FA] border border-[#DCE3EA] space-y-2">
                <h4 className="font-bold text-[#12304A] uppercase text-[11px]">Forward Lineage (Child Lots / Downstream)</h4>
                {traceData.forward_lineage.length === 0 ? (
                  <p className="text-gray-500">No downstream split/merge child batches.</p>
                ) : (
                  traceData.forward_lineage.map((l, idx) => (
                    <div key={idx} className="p-2 bg-white rounded border border-[#DCE3EA] font-mono">
                      <div className="font-bold text-[#12304A]">{l.parent_internal_id} &rarr; {l.child_internal_id}</div>
                      <div className="text-[11px] text-gray-600">{l.relation} &bull; Status: {l.status} &bull; Qty: {l.quantity}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h4 className="font-bold text-[#12304A] uppercase text-[11px] mb-2">Downstream Serials ({traceData.downstream_serials.length})</h4>
              <div className="flex flex-wrap gap-2">
                {traceData.downstream_serials.map((s: any, idx: number) => (
                  <span key={idx} className="px-2.5 py-1 bg-[#F5F7FA] border border-[#DCE3EA] rounded font-mono font-semibold text-[#12304A]">
                    {s.serial_number} ({s.lifecycle_status})
                  </span>
                ))}
                {traceData.downstream_serials.length === 0 && <span className="text-gray-500">Batch-only tracking (no unit serials attached).</span>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Split Modal */}
      {splitTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-[#DCE3EA] space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EA]">
              <h3 className="text-base font-bold text-[#12304A]">Split Batch: {splitTarget.internal_batch_id}</h3>
              <button onClick={() => setSplitTarget(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSplitSubmit} className="space-y-3">
              <div className="p-2.5 bg-[#F5F7FA] rounded border border-[#DCE3EA]">
                Available Unallocated Balance: <strong className="text-[#12304A] font-mono">{splitTarget.available_quantity} {splitTarget.uom}</strong>
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Split Quantity *</label>
                <input type="number" min="1" max={splitTarget.available_quantity} value={splitQty} onChange={(e) => setSplitQty(Number(e.target.value))} required className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-bold" />
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Destination Bin</label>
                <input value={splitLoc} onChange={(e) => setSplitLoc(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Audit Reason *</label>
                <input required value={splitReason} onChange={(e) => setSplitReason(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE3EA]">
                <button type="button" onClick={() => setSplitTarget(null)} className="px-4 py-2 border border-[#DCE3EA] rounded-lg font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold hover:bg-[#167D9A]">Execute Atomic Split</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Register Batch Modal */}
      {registerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-[#DCE3EA] space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EA]">
              <h3 className="text-base font-bold text-[#12304A]">Register New Batch / Lot</h3>
              <button onClick={() => setRegisterOpen(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">SKU *</label>
                  <input required value={newSku} onChange={(e) => setNewSku(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold" />
                </div>
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Mfg Batch Code *</label>
                  <input required value={newMfgCode} onChange={(e) => setNewMfgCode(e.target.value)} placeholder="MFG-2026-99A" className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-mono" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Product Name *</label>
                <input required value={newProd} onChange={(e) => setNewProd(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Manufacturer *</label>
                <input required value={newMfgName} onChange={(e) => setNewMfgName(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Initial Quantity *</label>
                  <input type="number" min="1" required value={newQty} onChange={(e) => setNewQty(Number(e.target.value))} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Expiry Date</label>
                  <input type="date" value={newExp} onChange={(e) => setNewExp(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE3EA]">
                <button type="button" onClick={() => setRegisterOpen(false)} className="px-4 py-2 border border-[#DCE3EA] rounded-lg font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold hover:bg-[#167D9A]">Register Batch</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FIFO / FEFO Allocation Modal */}
      {allocOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-[#DCE3EA] space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EA]">
              <h3 className="text-base font-bold text-[#12304A]">FIFO / FEFO Stock Allocation</h3>
              <button onClick={() => setAllocOpen(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleAllocateSubmit} className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">SKU</label>
                  <input value={allocSku} onChange={(e) => setAllocSku(e.target.value)} className="w-full px-2.5 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold" />
                </div>
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Quantity</label>
                  <input type="number" min="1" value={allocQty} onChange={(e) => setAllocQty(Number(e.target.value))} className="w-full px-2.5 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Strategy</label>
                  <select value={allocStrategy} onChange={(e) => setAllocStrategy(e.target.value)} className="w-full px-2.5 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold">
                    <option value="FEFO">FEFO</option>
                    <option value="FIFO">FIFO</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Order Reference</label>
                  <input value={allocOrder} onChange={(e) => setAllocOrder(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
                </div>
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Customer</label>
                  <input value={allocCustomer} onChange={(e) => setAllocCustomer(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
                </div>
              </div>
              <button type="submit" className="w-full py-2.5 bg-[#167D9A] hover:bg-[#126881] text-white rounded-lg font-bold">
                Run Eligible Batch Allocation (Excludes Expired/Recalled/Quarantined)
              </button>
            </form>

            {allocResults.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#DCE3EA]">
                <h4 className="font-bold text-[#2E8B57]">Allocation Confirmed:</h4>
                {allocResults.map((a) => (
                  <div key={a.id} className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <div className="font-mono font-bold text-[#12304A]">
                      {a.batch_internal_id} &bull; Qty: {a.allocated_quantity}
                    </div>
                    <div className="text-[11px] text-emerald-900">{a.selection_reason}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BsntBatchRegistryPage;

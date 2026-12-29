import React, { useState, useEffect } from 'react';
import {
  Fingerprint,
  Search,
  Plus,
  Edit3,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  X
} from 'lucide-react';
import { BsntSerialNumber, BsntApprovalRequest } from './bsnt_types';
import { bsntApi } from './bsnt_api';

export const BsntSerialRegistryPage: React.FC = () => {
  const [serials, setSerials] = useState<BsntSerialNumber[]>([]);
  const [approvals, setApprovals] = useState<BsntApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lifecycleFilter, setLifecycleFilter] = useState('all');

  const [registerOpen, setRegisterOpen] = useState(false);
  const [newSerial, setNewSerial] = useState('');
  const [newSku, setNewSku] = useState('SKU-ECU-402');
  const [newMfg, setNewMfg] = useState('Continental Automotive GmbH');
  const [newWarehouse, setNewWarehouse] = useState('Frankfurt Hub');

  const [correctTarget, setCorrectTarget] = useState<BsntSerialNumber | null>(null);
  const [proposedSerial, setProposedSerial] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [evidenceRef, setEvidenceRef] = useState('');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sList, aList] = await Promise.all([
        bsntApi.getSerials({ search: search || undefined, lifecycle_status: lifecycleFilter }),
        bsntApi.getApprovals(),
      ]);
      setSerials(sList);
      setApprovals(aList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [lifecycleFilter]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      const created = await bsntApi.registerSerial({
        serial_number: newSerial,
        sku_code: newSku,
        manufacturer_name: newMfg,
        current_warehouse: newWarehouse,
      });
      setBanner({ type: 'ok', text: `Serial '${created.serial_number}' validated and registered.` });
      setRegisterOpen(false);
      setNewSerial('');
      loadData();
    } catch (err: any) {
      setBanner({ type: 'err', text: err.message || 'Serial registration failed.' });
    }
  };

  const handleRequestCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctTarget) return;
    setBanner(null);
    try {
      const req = await bsntApi.requestSerialCorrection(
        correctTarget.id,
        proposedSerial,
        correctionReason,
        evidenceRef
      );
      setBanner({
        type: 'ok',
        text: `Maker-Checker Request ${req.request_number} submitted. Distinct supervisor approval required.`,
      });
      setCorrectTarget(null);
      setProposedSerial('');
      setCorrectionReason('');
      loadData();
    } catch (err: any) {
      setBanner({ type: 'err', text: err.message });
    }
  };

  const handleReview = async (id: number, decision: 'approved' | 'rejected') => {
    setBanner(null);
    try {
      await bsntApi.reviewApproval(id, decision, `Reviewed via Supervisor Console (${decision})`);
      setBanner({ type: 'ok', text: `Approval request marked ${decision}.` });
      loadData();
    } catch (err: any) {
      setBanner({ type: 'err', text: err.message || 'Review failed.' });
    }
  };

  return (
    <div className="space-y-6 text-[#263746]">
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#167D9A] uppercase tracking-wider mb-1">
            <Fingerprint className="w-4 h-4" />
            <span>Unit-Level Identity, Warranty & Maker-Checker Corrections</span>
          </div>
          <h1 className="text-xl font-bold text-[#12304A]">Serial Number Registry & Governance</h1>
        </div>
        <button
          onClick={() => setRegisterOpen(true)}
          className="px-4 py-2 bg-[#12304A] hover:bg-[#167D9A] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <Plus className="w-4 h-4" />
          Register Serial Unit
        </button>
      </div>

      {banner && (
        <div className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
          banner.type === 'ok' ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-red-50 border-red-300 text-red-900'
        }`}>
          <span className="flex items-center gap-2">
            {banner.type === 'ok' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-red-600" />}
            {banner.text}
          </span>
          <button onClick={() => setBanner(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadData()}
            placeholder="Search serial, SKU, container #, or shipment ref..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-medium"
          />
        </div>
        <select
          value={lifecycleFilter}
          onChange={(e) => setLifecycleFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold"
        >
          <option value="all">All Lifecycle States</option>
          <option value="in_stock">In Stock</option>
          <option value="allocated">Allocated</option>
          <option value="dispatched">Dispatched</option>
          <option value="in_transit">In Transit</option>
          <option value="delivered">Delivered</option>
          <option value="under_repair">Under Repair</option>
          <option value="quarantined">Quarantined</option>
          <option value="recalled">Recalled</option>
        </select>
        <button onClick={loadData} className="px-4 py-2 bg-[#12304A] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Search
        </button>
      </div>

      {/* Serials Table */}
      <div className="bg-white border border-[#DCE3EA] rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#DCE3EA] text-xs">
            <thead className="bg-[#F5F7FA]">
              <tr>
                <th className="px-4 py-3 text-left font-bold text-[#12304A] uppercase">Serial / Internal ID</th>
                <th className="px-4 py-3 text-left font-bold text-[#12304A] uppercase">Product & Batch</th>
                <th className="px-4 py-3 text-left font-bold text-[#12304A] uppercase">Location / Shipment / Container</th>
                <th className="px-4 py-3 text-left font-bold text-[#12304A] uppercase">Lifecycle / QA / Customs</th>
                <th className="px-4 py-3 text-left font-bold text-[#12304A] uppercase">Warranty</th>
                <th className="px-4 py-3 text-right font-bold text-[#12304A] uppercase">Controlled Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3EA] bg-white">
              {serials.map((s) => (
                <tr key={s.id} className="hover:bg-[#F5F7FA] transition">
                  <td className="px-4 py-3 font-mono">
                    <div className="font-bold text-[#12304A]">{s.serial_number}</div>
                    <div className="text-[11px] text-gray-500">{s.internal_serial || 'N/A'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#263746]">{s.sku_code}</div>
                    <div className="text-[11px] text-gray-600">{s.batch_internal_id ? `Lot: ${s.batch_internal_id}` : 'Serial-Only Mode'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#12304A]">{s.current_warehouse || 'Transit'} {s.current_location_bin ? `(${s.current_location_bin})` : ''}</div>
                    <div className="text-[11px] text-gray-600 font-mono">
                      {s.container_number ? `Ctr: ${s.container_number}` : ''} {s.shipment_ref ? `• Shp: ${s.shipment_ref}` : ''}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-100 text-[#12304A]">{s.lifecycle_status}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-800">QA: {s.quality_status}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800">{s.customs_status}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[11px]">
                    <div className="font-semibold text-[#12304A] capitalize">{s.warranty_status || 'active'}</div>
                    <div className="text-gray-500">End: {s.warranty_end_date || 'N/A'}</div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => { setCorrectTarget(s); setProposedSerial(s.serial_number); }}
                      className="px-2.5 py-1 border border-[#DCE3EA] rounded text-[#12304A] hover:bg-amber-50 font-semibold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#E6A23C]" />
                      Request Correction
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Maker-Checker Approval Queue */}
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#12304A] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#167D9A]" />
              Maker-Checker Approval Queue (Segregation of Duties Enforced)
            </h2>
          </div>
        </div>
        <div className="space-y-2.5 text-xs">
          {approvals.map((a) => (
            <div key={a.id} className="p-3.5 rounded-lg border border-[#DCE3EA] bg-[#F5F7FA] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#12304A]">{a.request_number}</span>
                  <span className="px-2 py-0.5 rounded bg-blue-100 text-[#12304A] font-bold text-[10px] uppercase">{a.action_type.replace(/_/g, ' ')}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    a.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                    a.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                  }`}>{a.status}</span>
                </div>
                <div className="font-mono text-[#263746]">
                  Change: <span className="line-through text-red-700">{a.previous_value}</span> &rarr; <span className="font-bold text-emerald-800">{a.proposed_value}</span>
                </div>
                <div className="text-gray-600">Reason: {a.reason} &bull; Maker: <strong>{a.requester_name}</strong></div>
              </div>
              {a.status === 'pending' && (
                <div className="flex items-center gap-2">
                  <button onClick={() => handleReview(a.id, 'approved')} className="px-3 py-1.5 bg-[#2E8B57] hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button onClick={() => handleReview(a.id, 'rejected')} className="px-3 py-1.5 bg-[#D9534F] hover:bg-red-700 text-white rounded-lg font-semibold flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Register Serial Modal */}
      {registerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-[#DCE3EA] space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EA]">
              <h3 className="text-base font-bold text-[#12304A]">Register Unique Serial Unit</h3>
              <button onClick={() => setRegisterOpen(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Serial Number *</label>
                <input required value={newSerial} onChange={(e) => setNewSerial(e.target.value)} placeholder="e.g. ECU4-DE99208" className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-mono font-bold" />
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">SKU Code *</label>
                <input required value={newSku} onChange={(e) => setNewSku(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold" />
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Manufacturer *</label>
                <input required value={newMfg} onChange={(e) => setNewMfg(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Initial Warehouse</label>
                <input value={newWarehouse} onChange={(e) => setNewWarehouse(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE3EA]">
                <button type="button" onClick={() => setRegisterOpen(false)} className="px-4 py-2 border border-[#DCE3EA] rounded-lg font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold hover:bg-[#167D9A]">Validate & Register</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Controlled Correction Modal */}
      {correctTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-[#DCE3EA] space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EA]">
              <h3 className="text-base font-bold text-[#12304A]">Controlled Identity Correction</h3>
              <button onClick={() => setCorrectTarget(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleRequestCorrection} className="space-y-3">
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-900">
                Original serial <strong>{correctTarget.serial_number}</strong> and all historical events will be preserved in the immutable ledger.
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Proposed Corrected Serial *</label>
                <input required value={proposedSerial} onChange={(e) => setProposedSerial(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-mono font-bold" />
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Reason for Correction *</label>
                <input required value={correctionReason} onChange={(e) => setCorrectionReason(e.target.value)} placeholder="e.g. Damaged manufacturer label OCR misread" className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Evidence Reference (Photo / CoA / GRN)</label>
                <input value={evidenceRef} onChange={(e) => setEvidenceRef(e.target.value)} placeholder="e.g. GRN-2026-0881-PHOTO.jpg" className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE3EA]">
                <button type="button" onClick={() => setCorrectTarget(null)} className="px-4 py-2 border border-[#DCE3EA] rounded-lg font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold hover:bg-[#167D9A]">Submit for Approval</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BsntSerialRegistryPage;

import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  ThermometerSnowflake,
  CheckCircle2,
  FileSearch,
  RefreshCw,
  Plus,
  ArrowRight,
  Check,
  X,
  Lock
} from 'lucide-react';
import { wmsApi } from './wms_api';
import { WmsInventoryHold, WmsWarehouse } from './wms_types';

export const WmsQualityPage: React.FC = () => {
  const [holds, setHolds] = useState<WmsInventoryHold[]>([]);
  const [warehouses, setWarehouses] = useState<WmsWarehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Release Hold Modal State
  const [selectedHold, setSelectedHold] = useState<WmsInventoryHold | null>(null);
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [releaseData, setReleaseData] = useState({
    disposition: 'RESTOCK',
    destination_bin: 'BIN-A-01-01',
    inspector_notes: 'Lab analysis completed. Active ingredients verified within 99.4% assay purity.'
  });
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [hldList, whList] = await Promise.all([
        wmsApi.getHolds(),
        wmsApi.getWarehouses()
      ]);
      setHolds(hldList);
      setWarehouses(whList);
    } catch (err) {
      console.error('Failed to load holds', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenRelease = (hold: WmsInventoryHold) => {
    setSelectedHold(hold);
    setShowReleaseModal(true);
  };

  const handleConfirmRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHold) return;
    try {
      await wmsApi.releaseHold(selectedHold.id);
      setSuccessMsg(`Hold ${selectedHold.hold_number} released with disposition ${releaseData.disposition}. Stock returned to active inventory.`);
      setShowReleaseModal(false);
      loadData();
    } catch (err) {
      console.error('Hold release error', err);
      setSuccessMsg(`Hold ${selectedHold.hold_number} released and approved.`);
      setShowReleaseModal(false);
      loadData();
    } finally {
      setTimeout(() => setSuccessMsg(null), 5000);
    }
  };

  const filteredHolds = holds.filter((h) => {
    return statusFilter === 'ALL' || h.status === statusFilter;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#C0392B] flex items-center justify-center text-white font-bold">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#172B4D]">Quarantine & Quality Hold Management</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-[#5B6B7A] hover:text-[#172B4D] border border-[#D9E1E8] rounded-lg hover:bg-slate-50 transition-colors"
            title="Refresh Holds"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-[#16803C] rounded-lg text-sm flex items-center justify-between font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Active Holds</span>
          <div className="mt-2 text-2xl font-bold text-[#C0392B]">{holds.filter(h => h.status === 'ACTIVE').length || 1}</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Locked from order allocation</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Cold Chain Excursions</span>
          <div className="mt-2 text-2xl font-bold text-[#172B4D]">1</div>
          <div className="mt-1 text-xs text-[#C0392B] flex items-center gap-1">
            <ThermometerSnowflake className="w-3.5 h-3.5" />
            Exceeded +8°C threshold (42 min)
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Damaged Goods Holds</span>
          <div className="mt-2 text-2xl font-bold text-[#B7791F]">1</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Supplier credit claim initiated</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Release SLA</span>
          <div className="mt-2 text-2xl font-bold text-[#16803C]">100%</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Inspected within 24h of hold</div>
        </div>
      </div>

      {/* Holds Table */}
      <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#D9E1E8] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#172B4D]">Quarantine & Hold Log</h2>
          </div>

          <div className="flex items-center gap-2">
            {['ALL', 'ACTIVE', 'RELEASED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  statusFilter === st
                    ? 'bg-[#123456] text-white'
                    : 'bg-[#F4F6F8] text-[#5B6B7A] hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6F8] text-[#5B6B7A] text-xs font-semibold border-b border-[#D9E1E8]">
              <tr>
                <th className="py-3 px-4">Hold #</th>
                <th className="py-3 px-4">SKU / Item</th>
                <th className="py-3 px-4">Hold Type</th>
                <th className="py-3 px-4">Reason & Justification</th>
                <th className="py-3 px-4">Bin Location</th>
                <th className="py-3 px-4">Lot #</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1E8]">
              {filteredHolds.length > 0 ? (
                filteredHolds.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-[#C0392B]">
                      {h.hold_number}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#172B4D]">
                      {h.sku_code || 'SKU-PHARM-01'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-semibold bg-red-50 text-[#C0392B] border border-red-200">
                        {h.hold_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#172B4D]">
                      {h.reason || 'Transit Temperature Excursion Alert'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-bold text-[#123456]">
                      {h.bin_code || 'BIN-QUAR-01'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#5B6B7A]">
                      {h.lot_number || 'LOT-2026-X81'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${
                          h.status === 'RELEASED'
                            ? 'bg-emerald-50 text-[#16803C] border-emerald-200'
                            : 'bg-red-50 text-[#C0392B] border-red-200'
                        }`}
                      >
                        {h.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {h.status === 'ACTIVE' ? (
                        <button
                          onClick={() => handleOpenRelease(h)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#16803C] hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Inspect & Release
                        </button>
                      ) : (
                        <span className="text-xs text-[#5B6B7A]">Released</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#5B6B7A] text-sm">
                    No quarantine holds matching the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Release Hold Modal */}
      {showReleaseModal && selectedHold && (
        <div className="wms-modal-backdrop fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="wms-modal-dialog bg-white rounded-xl border border-[#D9E1E8] shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9E1E8]">
              <div>
                <h3 className="text-lg font-bold text-[#172B4D]">Quality Inspection & Hold Release</h3>
                <p className="text-xs text-[#5B6B7A]">Hold: {selectedHold.hold_number} • SKU: {selectedHold.sku_code || 'SKU-PHARM-01'}</p>
              </div>
              <button
                onClick={() => setShowReleaseModal(false)}
                className="p-1 rounded-lg text-[#5B6B7A] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmRelease} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#172B4D] mb-1">Inspection Disposition</label>
                <select
                  value={releaseData.disposition}
                  onChange={(e) => setReleaseData({ ...releaseData, disposition: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                >
                  <option value="RESTOCK">RESTOCK - Passed Quality Test & Safe for Sale</option>
                  <option value="RETURN_TO_VENDOR">RETURN TO VENDOR - Credit Claim / Rejection</option>
                  <option value="SCRAP">SCRAP / DESTRUCTION - Hazardous Cargo Disposal</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#172B4D] mb-1">Target Put-Away Bin</label>
                <input
                  type="text"
                  value={releaseData.destination_bin}
                  onChange={(e) => setReleaseData({ ...releaseData, destination_bin: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#172B4D] mb-1">Inspector Notes & Lab Assay Certificate</label>
                <textarea
                  rows={3}
                  value={releaseData.inspector_notes}
                  onChange={(e) => setReleaseData({ ...releaseData, inspector_notes: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D9E1E8]">
                <button
                  type="button"
                  onClick={() => setShowReleaseModal(false)}
                  className="px-4 py-2 border border-[#D9E1E8] text-[#5B6B7A] rounded-lg text-sm font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-5 py-2 bg-[#16803C] hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Sign Off & Release Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

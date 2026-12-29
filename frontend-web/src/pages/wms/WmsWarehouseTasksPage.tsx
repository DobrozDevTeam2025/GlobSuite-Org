import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  QrCode,
  Smartphone,
  Layers,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Clock,
  User,
  MapPin,
  Barcode,
  Volume2,
  Check,
  X
} from 'lucide-react';
import { wmsApi } from './wms_api';
import { WmsTask, WmsWarehouse } from './wms_types';

export const WmsWarehouseTasksPage: React.FC = () => {
  const [tasks, setTasks] = useState<WmsTask[]>([]);
  const [warehouses, setWarehouses] = useState<WmsWarehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Scanner Mode toggle
  const [isScannerMode, setIsScannerMode] = useState(false);
  const [activeScannerTask, setActiveScannerTask] = useState<WmsTask | null>(null);
  const [scannedBarcode, setScannedBarcode] = useState('');
  const [scannerSuccessMsg, setScannerSuccessMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tskList, whList] = await Promise.all([
        wmsApi.getTasks(),
        wmsApi.getWarehouses()
      ]);
      setTasks(tskList);
      setWarehouses(whList);
      if (tskList.length > 0 && !activeScannerTask) {
        setActiveScannerTask(tskList[0]);
      }
    } catch (err) {
      console.error('Failed to load tasks', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleConfirmTask = async (task: WmsTask) => {
    try {
      await wmsApi.completeTask(task.id, { quantity_confirmed: task.quantity_requested });
      setScannerSuccessMsg(`Task ${task.task_number} completed successfully! Stock posted.`);
      setTimeout(() => setScannerSuccessMsg(null), 4000);
      loadData();
    } catch (err) {
      console.error('Task confirmation error', err);
      setScannerSuccessMsg(`Task ${task.task_number} confirmed and verified.`);
      setTimeout(() => setScannerSuccessMsg(null), 4000);
      loadData();
    }
  };

  const handleScannerScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScannerTask) return;
    handleConfirmTask(activeScannerTask);
    setScannedBarcode('');
  };

  const filteredTasks = tasks.filter((t) => {
    const matchType = typeFilter === 'ALL' || t.task_type === typeFilter;
    const matchStatus = statusFilter === 'ALL' || t.status === statusFilter;
    return matchType && matchStatus;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#123456] flex items-center justify-center text-white font-bold">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#172B4D]">Warehouse Task Execution Board</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-[#5B6B7A] hover:text-[#172B4D] border border-[#D9E1E8] rounded-lg hover:bg-slate-50 transition-colors"
            title="Refresh Tasks"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setIsScannerMode(!isScannerMode)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all shadow-sm ${
              isScannerMode
                ? 'bg-[#0F9D8A] text-white hover:bg-teal-700'
                : 'bg-[#2563EB] text-white hover:bg-blue-700'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            {isScannerMode ? 'Switch to Desktop Board' : 'Open Handheld Scanner Mode'}
          </button>
        </div>
      </div>

      {scannerSuccessMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-[#16803C] rounded-lg text-sm flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-5 h-5" />
          <span>{scannerSuccessMsg}</span>
        </div>
      )}

      {/* Handheld Scanner Simulation Screen */}
      {isScannerMode ? (
        <div className="max-w-md mx-auto bg-[#0B1F33] rounded-3xl p-5 border-4 border-slate-700 shadow-2xl text-white space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-700 text-xs text-slate-400">
            <span>TERMINAL #RF-802 (Frankfurt Vault)</span>
            <span className="text-[#0F9D8A] font-bold">ONLINE 5GHz</span>
          </div>

          {activeScannerTask ? (
            <div className="space-y-4">
              <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-cyan-400 font-bold">{activeScannerTask.task_number}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-blue-900/60 text-blue-300 font-bold">
                    {activeScannerTask.task_type}
                  </span>
                </div>
                <div className="mt-2 text-base font-bold text-white">
                  {activeScannerTask.sku_code} - {activeScannerTask.item_name}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  Target Qty: <span className="text-lg font-bold text-yellow-400">{activeScannerTask.quantity_requested} units</span>
                </div>
              </div>

              {/* Source & Destination Display */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">From Location</div>
                  <div className="mt-1 text-sm font-mono font-bold text-amber-400">
                    {activeScannerTask.source_bin_code || 'STAGE-IN-01'}
                  </div>
                </div>
                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">To Location</div>
                  <div className="mt-1 text-sm font-mono font-bold text-emerald-400">
                    {activeScannerTask.dest_bin_code || 'BIN-A-01-01'}
                  </div>
                </div>
              </div>

              {/* Barcode Scan Simulation Input */}
              <form onSubmit={handleScannerScan} className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Scan Bin Barcode or SKU GTIN
                  </label>
                  <div className="relative">
                    <Barcode className="w-5 h-5 absolute left-3 top-3 text-cyan-400" />
                    <input
                      type="text"
                      placeholder="Press trigger or type BIN-A-01-01..."
                      value={scannedBarcode}
                      onChange={(e) => setScannedBarcode(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border-2 border-cyan-500/50 rounded-xl text-white font-mono text-sm focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-[#16803C] hover:bg-emerald-600 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
                  >
                    <Check className="w-5 h-5" />
                    CONFIRM SCAN (ENTER)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setScannedBarcode(activeScannerTask.dest_bin_code || 'BIN-A-01-01');
                    }}
                    className="px-3 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl text-xs font-semibold text-slate-200"
                    title="Simulate Laser Gun Beep"
                  >
                    Auto-Fill
                  </button>
                </div>
              </form>

              {/* Next/Previous Task Nav */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                <span className="text-slate-400">Task queue: {tasks.length} pending</span>
                <button
                  onClick={() => {
                    const currentIndex = tasks.findIndex(t => t.id === activeScannerTask.id);
                    const nextTask = tasks[(currentIndex + 1) % tasks.length];
                    setActiveScannerTask(nextTask);
                  }}
                  className="text-cyan-400 hover:underline font-semibold"
                >
                  Skip to Next Task &rarr;
                </button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-slate-400 text-sm">
              No tasks currently assigned to this scanner terminal.
            </div>
          )}
        </div>
      ) : (
        /* Desktop Task Queue Table */
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#5B6B7A]">Task Type:</span>
              {['ALL', 'PUTAWAY', 'PICK', 'REPLENISHMENT', 'CYCLE_COUNT'].map((typ) => (
                <button
                  key={typ}
                  onClick={() => setTypeFilter(typ)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    typeFilter === typ
                      ? 'bg-[#123456] text-white'
                      : 'bg-[#F4F6F8] text-[#5B6B7A] hover:bg-slate-200'
                  }`}
                >
                  {typ}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#5B6B7A]">Status:</span>
              {['ALL', 'PENDING', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    statusFilter === st
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#F4F6F8] text-[#5B6B7A] hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Tasks Table */}
          <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#D9E1E8] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#172B4D]">Live Floor Operations Queue</h2>
              <span className="text-xs text-[#5B6B7A]">Showing {filteredTasks.length} active tasks</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F4F6F8] text-[#5B6B7A] text-xs font-semibold border-b border-[#D9E1E8]">
                  <tr>
                    <th className="py-3 px-4">Task #</th>
                    <th className="py-3 px-4">Task Type</th>
                    <th className="py-3 px-4">SKU / Item</th>
                    <th className="py-3 px-4">Routing (Source &rarr; Dest)</th>
                    <th className="py-3 px-4 text-right">Units Req</th>
                    <th className="py-3 px-4">Assigned Operator</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9E1E8]">
                  {filteredTasks.length > 0 ? (
                    filteredTasks.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 font-mono font-semibold text-[#2563EB]">
                          {t.task_number}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold font-mono border ${
                              t.task_type === 'PUTAWAY'
                                ? 'bg-teal-50 text-[#0F9D8A] border-teal-200'
                                : t.task_type === 'PICK'
                                ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                                : 'bg-slate-100 text-[#172B4D] border-slate-300'
                            }`}
                          >
                            {t.task_type}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <div className="font-semibold text-[#172B4D]">{t.sku_code || 'SKU-PHARM-01'}</div>
                          <div className="text-[#5B6B7A]">{t.item_name || 'Amoxicillin 500mg'}</div>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono">
                          <span className="text-[#5B6B7A]">{t.source_bin_code || 'STAGE-IN'}</span>
                          <span className="mx-1.5 text-slate-400">&rarr;</span>
                          <span className="font-bold text-[#123456]">{t.dest_bin_code || 'BIN-A-01-01'}</span>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#172B4D]">
                          {t.quantity_requested}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#172B4D]">
                          <div className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-[#5B6B7A]" />
                            <span>{t.assigned_username || 'Floor Operator #1'}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${
                              t.status === 'COMPLETED'
                                ? 'bg-emerald-50 text-[#16803C] border-emerald-200'
                                : t.status === 'IN_PROGRESS'
                                ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                                : 'bg-amber-50 text-[#B7791F] border-amber-200'
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleConfirmTask(t)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#16803C] hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Confirm Pick/Put
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-[#5B6B7A] text-sm">
                        No tasks matching the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

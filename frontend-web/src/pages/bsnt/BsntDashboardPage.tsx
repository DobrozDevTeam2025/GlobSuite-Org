import React, { useState, useEffect } from 'react';
import {
  Boxes,
  Fingerprint,
  Clock,
  ShieldAlert,
  AlertTriangle,
  Activity,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  ThermometerSnowflake,
  FileCheck2,
  Layers,
  ScanLine,
  ShieldCheck
} from 'lucide-react';
import { BsntDashboardStats, BsntTraceabilityEvent, BsntBatch } from './bsnt_types';
import { bsntApi } from './bsnt_api';

interface Props {
  onNavigate?: (tab: string) => void;
}

export const BsntDashboardPage: React.FC<Props> = ({ onNavigate }) => {
  const [stats, setStats] = useState<BsntDashboardStats | null>(null);
  const [events, setEvents] = useState<BsntTraceabilityEvent[]>([]);
  const [batches, setBatches] = useState<BsntBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [offlineDemo, setOfflineDemo] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [s, evs, bList] = await Promise.all([
        bsntApi.getDashboardStats(),
        bsntApi.getEvents(),
        bsntApi.getBatches(),
      ]);
      setStats(s);
      setOfflineDemo(bsntApi.isOfflineDemoMode);
      setEvents(evs.slice(0, 6));
      setBatches(bList.slice(0, 5));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6 text-[#263746]">
      {offlineDemo && (
        <div className="bg-amber-50 border border-[#E6A23C] rounded-xl p-3.5 flex items-center justify-between text-xs text-amber-950">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 text-[#E6A23C]" />
            <span>Non-Production Demo Mode Active: Displaying labelled sample traceability records while database service is offline.</span>
          </div>
          <span className="px-2 py-0.5 bg-amber-200 text-amber-900 rounded font-bold uppercase text-[10px]">DEMO DATA</span>
        </div>
      )}

      {/* Hero Header matching GlobSuite #12304A Theme */}
      <div className="bg-[#12304A] p-6 rounded-2xl text-white shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#167D9A] bg-white/10 w-fit px-2.5 py-1 rounded-full text-xs font-semibold mb-2 text-cyan-200">
            <Fingerprint className="w-3.5 h-3.5" />
            <span>End-to-End Lot, Serial & Cold-Chain Custody</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Batch & Serial Number Tracking Control Tower
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={loadData}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => onNavigate?.('operations')}
            className="px-4 py-2 bg-[#167D9A] hover:bg-[#126881] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            <ScanLine className="w-4 h-4" />
            Receiving & Dispatch Scan
          </button>
          <button
            onClick={() => onNavigate?.('quality-recall')}
            className="px-4 py-2 bg-[#D9534F] hover:bg-red-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            <ShieldAlert className="w-4 h-4" />
            Recall & Quality Desk
          </button>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center justify-between text-[#263746] mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider">Active Batches</span>
            <Boxes className="w-4 h-4 text-[#12304A]" />
          </div>
          <div className="text-2xl font-extrabold text-[#12304A] font-mono">{stats?.total_batches ?? 0}</div>
          <div className="text-[11px] text-[#2E8B57] font-semibold mt-0.5">{stats?.released_batches ?? 0} released</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center justify-between text-[#263746] mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider">Serial Units</span>
            <Fingerprint className="w-4 h-4 text-[#167D9A]" />
          </div>
          <div className="text-2xl font-extrabold text-[#12304A] font-mono">{stats?.total_serials ?? 0}</div>
          <div className="text-[11px] text-[#3B82B8] font-semibold mt-0.5">{stats?.in_transit_serials ?? 0} in transit</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center justify-between text-[#263746] mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider">Expiring (&le;30d)</span>
            <Clock className="w-4 h-4 text-[#E6A23C]" />
          </div>
          <div className="text-2xl font-extrabold text-[#12304A] font-mono">{stats?.expiring_within_30d ?? 0}</div>
          <div className="text-[11px] text-amber-700 font-semibold mt-0.5">{stats?.expired_batches ?? 0} expired</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center justify-between text-[#263746] mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider">Quarantined</span>
            <AlertTriangle className="w-4 h-4 text-[#D9534F]" />
          </div>
          <div className="text-2xl font-extrabold text-[#D9534F] font-mono">{stats?.quarantined_batches ?? 0}</div>
          <div className="text-[11px] text-gray-600 mt-0.5">Allocation blocked</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center justify-between text-[#263746] mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider">Open Recalls</span>
            <ShieldAlert className="w-4 h-4 text-[#D9534F]" />
          </div>
          <div className="text-2xl font-extrabold text-[#D9534F] font-mono">{stats?.open_recalls ?? 0}</div>
          <div className="text-[11px] text-gray-600 mt-0.5">{stats?.iot_excursions ?? 0} IoT excursions</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center justify-between text-[#263746] mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider">Pending Approvals</span>
            <ShieldCheck className="w-4 h-4 text-[#3B82B8]" />
          </div>
          <div className="text-2xl font-extrabold text-[#12304A] font-mono">{stats?.pending_approvals ?? 0}</div>
          <div className="text-[11px] text-gray-600 mt-0.5">{stats?.open_exceptions ?? 0} scan exceptions</div>
        </div>
      </div>

      {/* Multi-dimensional Traceability Summary & Event Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Batch Dimension Overview Table */}
        <div className="lg:col-span-7 bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#12304A]">Tracked Batch Inventory & Separate Dimensions</h2>
            </div>
            <button
              onClick={() => onNavigate?.('batches')}
              className="text-xs font-semibold text-[#167D9A] hover:underline flex items-center"
            >
              Batch Register <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#DCE3EA] text-xs">
              <thead className="bg-[#F5F7FA]">
                <tr>
                  <th className="px-3 py-2 text-left font-bold text-[#12304A]">Batch / Origin</th>
                  <th className="px-3 py-2 text-left font-bold text-[#12304A]">SKU & Expiry</th>
                  <th className="px-3 py-2 text-left font-bold text-[#12304A]">Balance</th>
                  <th className="px-3 py-2 text-left font-bold text-[#12304A]">Lifecycle / Quality / Customs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA] bg-white">
                {batches.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F5F7FA] transition">
                    <td className="px-3 py-2.5">
                      <div className="font-mono font-bold text-[#12304A] flex items-center gap-1.5">
                        {b.internal_batch_id}
                        {b.is_demo_data && <span className="text-[9px] px-1 bg-amber-100 text-amber-800 rounded font-bold">DEMO</span>}
                      </div>
                      <div className="text-[11px] text-gray-600">MFG: {b.manufacturer_batch_code} &bull; {b.country_of_origin}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[#263746]">{b.sku_code}</div>
                      <div className="text-[11px] text-gray-600">Exp: {b.expiry_date || 'N/A'}</div>
                    </td>
                    <td className="px-3 py-2.5 font-mono">
                      <div className="font-bold text-[#12304A]">{b.available_quantity} avail</div>
                      <div className="text-[11px] text-gray-600">{b.on_hand_quantity} on-hand {b.uom}</div>
                    </td>
                    <td className="px-3 py-2.5 space-y-1">
                      <div className="flex flex-wrap gap-1">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          b.batch_status === 'released' ? 'bg-emerald-100 text-emerald-800' :
                          b.batch_status === 'recalled' || b.batch_status === 'quarantined' ? 'bg-red-100 text-red-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {b.batch_status}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                          QA: {b.quality_status}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                          {b.customs_status.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Append-Only Immutable Event Timeline */}
        <div className="lg:col-span-5 bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#12304A]">Immutable Traceability Events</h2>
            </div>
            <button
              onClick={() => onNavigate?.('reports')}
              className="text-xs font-semibold text-[#167D9A] hover:underline flex items-center"
            >
              Audit Ledger <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>

          <div className="space-y-3">
            {events.map((ev) => (
              <div key={ev.id} className="p-3 rounded-lg border border-[#DCE3EA] bg-[#F5F7FA] text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#12304A]">{ev.event_id}</span>
                  <span className="px-2 py-0.5 rounded bg-blue-100 text-[#12304A] font-bold text-[10px] uppercase">
                    {ev.event_type.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="text-[#263746] font-semibold">
                  {ev.serial_number_str ? `Serial: ${ev.serial_number_str}` : ev.batch_internal_id ? `Batch: ${ev.batch_internal_id}` : 'Event'}
                  {ev.warehouse_name ? ` • ${ev.warehouse_name}` : ''}
                </div>
                <div className="text-[11px] text-gray-600">{ev.reason}</div>
                <div className="flex justify-between text-[10px] text-gray-500 pt-1">
                  <span>Actor: {ev.actor_name}</span>
                  <span>{new Date(ev.server_timestamp).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Module Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate?.('policies')}
          className="bg-white border border-[#DCE3EA] hover:border-[#167D9A] rounded-xl p-4 text-left transition shadow-sm group"
        >
          <div className="flex items-center justify-between mb-2">
            <FileCheck2 className="w-5 h-5 text-[#167D9A]" />
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#167D9A]" />
          </div>
          <div className="text-sm font-bold text-[#12304A]">Tracking Policies</div>
          <p className="text-xs text-gray-600 mt-0.5">Configure Batch, Serial, FEFO/FIFO & Check Digits</p>
        </button>

        <button
          onClick={() => onNavigate?.('serials')}
          className="bg-white border border-[#DCE3EA] hover:border-[#167D9A] rounded-xl p-4 text-left transition shadow-sm group"
        >
          <div className="flex items-center justify-between mb-2">
            <Fingerprint className="w-5 h-5 text-[#12304A]" />
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#12304A]" />
          </div>
          <div className="text-sm font-bold text-[#12304A]">Serial Registry & Maker-Checker</div>
          <p className="text-xs text-gray-600 mt-0.5">Lifecycle, warranty & dual-control corrections</p>
        </button>

        <button
          onClick={() => onNavigate?.('batches')}
          className="bg-white border border-[#DCE3EA] hover:border-[#167D9A] rounded-xl p-4 text-left transition shadow-sm group"
        >
          <div className="flex items-center justify-between mb-2">
            <Layers className="w-5 h-5 text-[#2E8B57]" />
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#2E8B57]" />
          </div>
          <div className="text-sm font-bold text-[#12304A]">Batch Genealogy & FEFO</div>
          <p className="text-xs text-gray-600 mt-0.5">Split/Merge lineage & forward/backward trace</p>
        </button>

        <button
          onClick={() => onNavigate?.('quality-recall')}
          className="bg-white border border-[#DCE3EA] hover:border-[#D9534F] rounded-xl p-4 text-left transition shadow-sm group"
        >
          <div className="flex items-center justify-between mb-2">
            <ThermometerSnowflake className="w-5 h-5 text-[#D9534F]" />
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#D9534F]" />
          </div>
          <div className="text-sm font-bold text-[#12304A]">Recall, QA, RMA & IoT</div>
          <p className="text-xs text-gray-600 mt-0.5">Recall containment, CoA/CoO, repairs & sensors</p>
        </button>
      </div>
    </div>
  );
};

export default BsntDashboardPage;

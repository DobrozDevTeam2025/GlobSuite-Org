import React, { useState, useEffect } from 'react';
import {
  QrCode,
  Barcode,
  Layers,
  Activity,
  Printer,
  Radio,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  RefreshCw,
  Box,
  Truck,
  ScanLine,
  Search,
  ExternalLink
} from 'lucide-react';
import { BarqrMetrics, BarqrScanEvent, BarqrIdentifier } from './barqr_types';
import { barqrApi } from './barqr_api';

interface BarqrDashboardProps {
  onNavigate?: (tab: string) => void;
}

export const BarqrDashboardPage: React.FC<BarqrDashboardProps> = ({ onNavigate }) => {
  const [metrics, setMetrics] = useState<BarqrMetrics | null>(null);
  const [recentScans, setRecentScans] = useState<BarqrScanEvent[]>([]);
  const [recentIdentifiers, setRecentIdentifiers] = useState<BarqrIdentifier[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [m, scans, ids] = await Promise.all([
        barqrApi.getMetrics(),
        barqrApi.getScanEvents(),
        barqrApi.getIdentifiers(),
      ]);
      setMetrics(m);
      setRecentScans(scans.slice(0, 6));
      setRecentIdentifiers(ids.slice(0, 5));
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'valid':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200"><CheckCircle2 className="w-3 h-3 mr-1" /> Valid</span>;
      case 'warning_duplicate':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200"><Clock className="w-3 h-3 mr-1" /> Duplicate</span>;
      case 'quarantined':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200"><AlertTriangle className="w-3 h-3 mr-1" /> Quarantined</span>;
      case 'error_invalid':
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-100 text-red-800 border border-red-200"><AlertTriangle className="w-3 h-3 mr-1" /> Invalid</span>;
    }
  };

  return (
    <div className="space-y-6 text-gray-900">
      {/* Top Header */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <ScanLine className="w-4 h-4 text-blue-600" />
            <span>Traceability & Identification Platform</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Barcode & QR Code Management</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center px-3.5 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 mr-2 text-gray-600 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => onNavigate && onNavigate('scanner')}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition shadow-sm"
          >
            <ScanLine className="w-4 h-4 mr-2" />
            Launch Scanner Station
          </button>
          <button
            onClick={() => onNavigate && onNavigate('identifiers')}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition shadow-sm"
          >
            <QrCode className="w-4 h-4 mr-2" />
            Generate Identifier
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:border-blue-400 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Active Identifiers</span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <Barcode className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline">
            <span className="text-2xl font-extrabold text-gray-900">{metrics?.active_identifiers.toLocaleString() || '12,450'}</span>
            <span className="ml-2 text-xs font-semibold text-emerald-700 flex items-center">
              <TrendingUp className="w-3 h-3 mr-0.5" /> +8.4%
            </span>
          </div>
          <p className="text-xs text-gray-600 mt-1">Total indexed: {metrics?.total_identifiers.toLocaleString() || '14,820'}</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:border-emerald-400 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Today's Scans</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline">
            <span className="text-2xl font-extrabold text-gray-900">{metrics?.today_scans.toLocaleString() || '3,840'}</span>
            <span className="ml-2 text-xs font-semibold text-emerald-700 flex items-center">
              <CheckCircle2 className="w-3 h-3 mr-0.5" /> {metrics?.valid_scan_rate || 99.4}% valid
            </span>
          </div>
          <p className="text-xs text-gray-600 mt-1">Cross-dock & warehouse checkpoints</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:border-amber-400 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Print Spool Queue</span>
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <Printer className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline">
            <span className="text-2xl font-extrabold text-gray-900">{metrics?.active_print_jobs || 2} Jobs</span>
            <span className="ml-2 text-xs font-semibold text-blue-700">Online Spooler</span>
          </div>
          <p className="text-xs text-gray-600 mt-1">ZPL / EPL thermal streaming active</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:border-rose-400 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Active Exceptions</span>
            <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline">
            <span className="text-2xl font-extrabold text-gray-900">{metrics?.open_exceptions || 3} Cases</span>
            <span className="ml-2 text-xs font-semibold text-rose-700">Action Required</span>
          </div>
          <p className="text-xs text-gray-600 mt-1">Quarantine holds & format mismatches</p>
        </div>
      </div>

      {/* Symbology Distribution & Hardware Fleet */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Symbology Standards */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900">Supported Symbologies & Distribution</h2>
            </div>
            <button
              onClick={() => onNavigate && onNavigate('identifiers')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center"
            >
              Registry View <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
          <div className="space-y-3">
            {metrics?.symbology_breakdown.map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-gray-900">
                  <span className="flex items-center">
                    {item.symbology.includes('QR') ? (
                      <QrCode className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
                    ) : (
                      <Barcode className="w-3.5 h-3.5 mr-1.5 text-slate-700" />
                    )}
                    {item.symbology}
                  </span>
                  <span className="text-gray-800 font-bold">{item.count.toLocaleString()} ({item.percentage}%)</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-3 gap-3 text-center">
            <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-200">
              <span className="block text-xs font-medium text-gray-600">GS1 SSCC Mod-10</span>
              <span className="text-sm font-bold text-gray-900">100% Validated</span>
            </div>
            <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-200">
              <span className="block text-xs font-medium text-gray-600">Offline Scan Queue</span>
              <span className="text-sm font-bold text-emerald-700">0 Pending Sync</span>
            </div>
            <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-200">
              <span className="block text-xs font-medium text-gray-600">Public QR Verification</span>
              <span className="text-sm font-bold text-blue-700">SHA-256 Protected</span>
            </div>
          </div>
        </div>

        {/* Hardware & Scanner Fleet Status */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900">Mobile Scanner Fleet</h2>
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">
              <Radio className="w-3 h-3 mr-1 animate-pulse" /> 14 Online
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-gray-50">
              <div className="flex items-center space-x-3">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <div>
                  <p className="text-xs font-bold text-gray-900">Zebra TC57x Touch</p>
                  <p className="text-[11px] text-gray-600">Rotterdam Hub &bull; Forklift #14</p>
                </div>
              </div>
              <span className="text-xs font-bold text-gray-800">94% Batt</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-gray-50">
              <div className="flex items-center space-x-3">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <div>
                  <p className="text-xs font-bold text-gray-900">Honeywell Dolphin CT60</p>
                  <p className="text-[11px] text-gray-600">Frankfurt Hub &bull; Intake Bay</p>
                </div>
              </div>
              <span className="text-xs font-bold text-gray-800">78% Batt</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-gray-50">
              <div className="flex items-center space-x-3">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <div>
                  <p className="text-xs font-bold text-gray-900">ProGlove LEO Wearable</p>
                  <p className="text-[11px] text-gray-600">Dubai Station &bull; Line 1</p>
                </div>
              </div>
              <span className="text-xs font-bold text-gray-800">62% Batt</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-gray-50">
              <div className="flex items-center space-x-3">
                <div className="w-2.5 h-2.5 rounded-full bg-gray-400" />
                <div>
                  <p className="text-xs font-bold text-gray-900">Datalogic Memor 20</p>
                  <p className="text-[11px] text-gray-600">Changi Airport &bull; Mobile Cart</p>
                </div>
              </div>
              <span className="text-xs font-bold text-rose-700">Offline</span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-xs text-gray-600">Fleet Health Index: 98.2%</span>
            <button
              onClick={() => onNavigate && onNavigate('scanner')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              Scanner Station &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Two Column Section: Recent Scans Audit Trail & Quick Launch Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Scan Audit Trail */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900">Real-Time Scan Event Stream</h2>
            </div>
            <button
              onClick={() => onNavigate && onNavigate('scanner')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center"
            >
              Live Scanner <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">Event #</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">Scanned Value</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">Operation</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">Facility / Bin</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">Result</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 text-xs">
                {recentScans.map((scan) => (
                  <tr key={scan.id} className="hover:bg-gray-50 transition">
                    <td className="px-3 py-2.5 font-semibold text-blue-600 whitespace-nowrap">
                      {scan.event_number}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-gray-900 whitespace-nowrap max-w-xs truncate" title={scan.scanned_raw_value}>
                      {scan.scanned_raw_value}
                    </td>
                    <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap capitalize">
                      {scan.event_type.replace(/_/g, ' ')}
                    </td>
                    <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">
                      <div>{scan.facility_name}</div>
                      <span className="text-[11px] text-gray-500">{scan.location_bin || 'Station Dock'}</span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {getStatusBadge(scan.scan_result)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Operations Launchpad */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-bold text-gray-900">Module Quick Actions</h2>
          </div>

          <div className="space-y-2.5">
            <button
              onClick={() => onNavigate && onNavigate('identifiers')}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-blue-500 hover:bg-blue-50/50 transition group text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-md bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white transition">
                  <Barcode className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Identifier Registry</p>
                  <p className="text-[11px] text-gray-600">Search and generate SSCC & GS1 codes</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 transition" />
            </button>

            <button
              onClick={() => onNavigate && onNavigate('scanner')}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/50 transition group text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-md bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition">
                  <ScanLine className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Mobile & Web Scanner</p>
                  <p className="text-[11px] text-gray-600">Camera, laser wedge, and offline sync</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-emerald-600 transition" />
            </button>

            <button
              onClick={() => onNavigate && onNavigate('traceability')}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-indigo-500 hover:bg-indigo-50/50 transition group text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-md bg-indigo-100 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white transition">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Handling Unit Tree</p>
                  <p className="text-[11px] text-gray-600">Container &rarr; Pallet &rarr; Carton genealogy</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 transition" />
            </button>

            <button
              onClick={() => onNavigate && onNavigate('print-centre')}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-amber-500 hover:bg-amber-50/50 transition group text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-md bg-amber-100 text-amber-700 group-hover:bg-amber-600 group-hover:text-white transition">
                  <Printer className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Print Spooler Centre</p>
                  <p className="text-[11px] text-gray-600">ZPL templates, printers, and reprint log</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-amber-600 transition" />
            </button>

            <button
              onClick={() => onNavigate && onNavigate('exceptions')}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-rose-500 hover:bg-rose-50/50 transition group text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-md bg-rose-100 text-rose-700 group-hover:bg-rose-600 group-hover:text-white transition">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Exception Quarantine Desk</p>
                  <p className="text-[11px] text-gray-600">Resolve unrecognized scans & holds</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-rose-600 transition" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BarqrDashboardPage;

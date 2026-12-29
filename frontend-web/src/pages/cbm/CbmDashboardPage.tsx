import React, { useState, useEffect } from 'react';
import {
  Boxes,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  Ship,
  Plane,
  Truck,
  Train,
  Plus,
  ArrowRight,
  TrendingUp,
  FileCheck2,
  ShieldCheck,
  Send,
  RefreshCw
} from 'lucide-react';
import { CbmStatistics, CbmBooking } from './cbm_types';
import { cbmApi } from './cbm_api';
import CbmBookingWizardModal from './CbmBookingWizardModal';
import CbmBookingDetailPage from './CbmBookingDetailPage';

export const CbmDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<CbmStatistics | null>(null);
  const [recentBookings, setRecentBookings] = useState<CbmBooking[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);

  const loadData = () => {
    setLoading(true);
    Promise.all([cbmApi.getStatistics(), cbmApi.getBookings()]).then(([s, b]) => {
      setStats(s);
      setRecentBookings(b.slice(0, 5));
      setLoading(false);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const getModeIcon = (mode: string) => {
    switch (mode) {
      case 'ocean_fcl':
      case 'ocean_lcl':
        return <Ship className="w-5 h-5 text-cyan-600" />;
      case 'air':
        return <Plane className="w-5 h-5 text-blue-600" />;
      case 'road':
        return <Truck className="w-5 h-5 text-amber-600" />;
      case 'rail':
        return <Train className="w-5 h-5 text-purple-600" />;
      default:
        return <Layers className="w-5 h-5 text-teal-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'submitted_to_carrier':
      case 'pending_carrier_response':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'provisionally_held':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'handed_over':
        return 'bg-teal-100 text-teal-800 border-teal-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#12304A] p-6 rounded-2xl text-white shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold mb-1">
            <Boxes className="w-4 h-4" />
            <span>Cargo Booking Desk & Allocation Engine</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Cargo Booking Management
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            title="Refresh Metrics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsWizardOpen(true)}
            className="px-5 py-2.5 bg-[#167D9A] hover:bg-[#136881] text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Create Cargo Booking
          </button>
        </div>
      </div>

      {/* Top 5 KPI Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-[10px] uppercase font-bold tracking-wider">Total Bookings</span>
            <Boxes className="w-4 h-4 text-[#12304A]" />
          </div>
          <div className="text-2xl font-extrabold text-[#12304A] font-mono">
            {stats?.total_bookings ?? 0}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">Multi-modal portfolios</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-[10px] uppercase font-bold tracking-wider">Confirmed Space</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-800 font-mono">
            {stats?.confirmed_bookings ?? 0}
          </div>
          <div className="text-[11px] text-emerald-700 mt-1 font-semibold">
            {stats?.confirmation_ratio_pct ?? 0}% conversion ratio
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-[10px] uppercase font-bold tracking-wider">Pending Carrier</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-blue-900 font-mono">
            {stats?.pending_carrier_response ?? 0}
          </div>
          <div className="text-[11px] text-blue-700 mt-1 font-semibold">Awaiting EDI allocation</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-[10px] uppercase font-bold tracking-wider">Cut-off at Risk</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-800 font-mono">
            {stats?.cutoff_risks_count ?? 0}
          </div>
          <div className="text-[11px] text-amber-700 mt-1 font-semibold">Imminent / warning cut-offs</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-[10px] uppercase font-bold tracking-wider">Active Holds</span>
            <ShieldCheck className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-extrabold text-purple-900 font-mono">
            {stats?.active_holds_count ?? 0}
          </div>
          <div className="text-[11px] text-purple-700 mt-1 font-semibold">Guaranteed concurrency</div>
        </div>
      </div>

      {/* Mode Distribution Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#12304A]">Volume by International Transport Mode</h2>
          <span className="text-xs text-gray-400">Cargo allocations across operating modes</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { mode: 'ocean_fcl', label: 'Ocean FCL', desc: 'Full Container Load' },
            { mode: 'ocean_lcl', label: 'Ocean LCL', desc: 'Less than Container' },
            { mode: 'air', label: 'Air Cargo', desc: 'IATA Master Flights' },
            { mode: 'road', label: 'Road Freight', desc: 'Cross-Border Feeder' },
            { mode: 'rail', label: 'Rail Intermodal', desc: 'Continental Corridors' },
            { mode: 'multimodal', label: 'Multimodal', desc: 'Combined Legs' }
          ].map((item) => {
            const count = stats?.mode_breakdown.find((m) => m.transport_mode === item.mode)?.count || 0;
            return (
              <div
                key={item.mode}
                className="bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm flex flex-col justify-between hover:border-[#167D9A] transition"
              >
                <div>
                  <div className="p-2 w-fit bg-gray-50 rounded-lg mb-2">
                    {getModeIcon(item.mode)}
                  </div>
                  <h3 className="font-bold text-xs text-[#12304A]">{item.label}</h3>
                  <p className="text-[10px] text-gray-400 leading-tight mt-0.5">{item.desc}</p>
                </div>
                <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-base font-extrabold font-mono text-[#12304A]">{count}</span>
                  <span className="text-[10px] text-gray-500 font-semibold">Active</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="bg-white rounded-2xl border border-[#DCE3EA] shadow-sm overflow-hidden">
        <div className="p-5 border-b border-[#DCE3EA] flex justify-between items-center">
          <div>
            <h2 className="text-sm font-bold text-[#12304A]">Recent Operational Bookings</h2>
          </div>
          <a
            href="/cbm/bookings"
            className="text-xs font-semibold text-[#167D9A] hover:underline flex items-center gap-1"
          >
            <span>View All Bookings</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-[#DCE3EA] text-gray-500 uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">Booking #</th>
                <th className="p-3.5">Carrier & Mode</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Corridor</th>
                <th className="p-3.5 text-right">Volume</th>
                <th className="p-3.5 text-right">Chargeable Wt</th>
                <th className="p-3.5">Lifecycle Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3EA]">
              {recentBookings.map((b) => (
                <tr
                  key={b.id}
                  onClick={() => setSelectedBookingId(b.id)}
                  className="hover:bg-blue-50/40 transition cursor-pointer"
                >
                  <td className="p-3.5 font-bold font-mono text-[#12304A]">
                    {b.booking_number}
                  </td>
                  <td className="p-3.5">
                    <div className="flex items-center gap-2">
                      {getModeIcon(b.transport_mode)}
                      <div>
                        <span className="font-semibold text-gray-800 block text-xs">{b.carrier_name}</span>
                        <span className="text-[10px] font-mono text-gray-400">
                          {b.carrier_booking_number || 'Space Pending'}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5 font-semibold text-gray-800">{b.customer_name}</td>
                  <td className="p-3.5">
                    <div className="flex items-center gap-1 font-semibold text-gray-700 text-xs">
                      <span>{b.origin_port_code || b.origin_location}</span>
                      <ArrowRight className="w-3 h-3 text-gray-400" />
                      <span>{b.destination_port_code || b.destination_location}</span>
                    </div>
                  </td>
                  <td className="p-3.5 text-right font-mono font-bold text-[#167D9A]">
                    {b.total_volume_cbm.toLocaleString()} CBM
                  </td>
                  <td className="p-3.5 text-right font-mono font-bold text-emerald-800">
                    {b.chargeable_weight_kg.toLocaleString()} kg
                  </td>
                  <td className="p-3.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getStatusBadge(b.lifecycle_status)}`}>
                      {b.lifecycle_status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedBookingId(b.id);
                      }}
                      className="text-xs font-semibold text-[#167D9A] hover:underline"
                    >
                      View Dossier
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Wizard Modal */}
      <CbmBookingWizardModal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onSuccess={() => {
          loadData();
        }}
      />

      {/* Booking Detail Modal */}
      <CbmBookingDetailPage
        bookingId={selectedBookingId}
        onClose={() => setSelectedBookingId(null)}
        onRefresh={loadData}
      />
    </div>
  );
};
export default CbmDashboardPage;

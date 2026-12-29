import React, { useState, useEffect } from 'react';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  Ship,
  Plane,
  Truck,
  Train,
  Send,
  Layers,
  ArrowRight,
  Eye,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { CbmBooking, CbmTransportMode } from './cbm_types';
import { cbmApi } from './cbm_api';
import CbmBookingWizardModal from './CbmBookingWizardModal';
import CbmBookingDetailPage from './CbmBookingDetailPage';

export const CbmBookingListPage: React.FC = () => {
  const [bookings, setBookings] = useState<CbmBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMode, setSelectedMode] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Modal controls
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);

  const fetchBookings = () => {
    setLoading(true);
    cbmApi
      .getBookings({
        search: searchQuery || undefined,
        mode: selectedMode !== 'all' ? selectedMode : undefined,
        status: selectedStatus !== 'all' ? selectedStatus : undefined
      })
      .then((res) => {
        setBookings(res);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchBookings();
  }, [selectedMode, selectedStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchBookings();
  };

  const getModeIcon = (mode: string) => {
    switch (mode) {
      case 'ocean_fcl':
      case 'ocean_lcl':
        return <Ship className="w-4 h-4 text-cyan-600" />;
      case 'air':
        return <Plane className="w-4 h-4 text-blue-600" />;
      case 'road':
        return <Truck className="w-4 h-4 text-amber-600" />;
      case 'rail':
        return <Train className="w-4 h-4 text-purple-600" />;
      default:
        return <Layers className="w-4 h-4 text-teal-600" />;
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
      case 'rejected':
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCutoffBadge = (risk: string) => {
    switch (risk) {
      case 'critical':
        return 'bg-red-100 text-red-800 font-bold';
      case 'warning':
        return 'bg-amber-100 text-amber-800';
      case 'breached':
        return 'bg-rose-200 text-rose-900 font-bold';
      default:
        return 'bg-emerald-100 text-emerald-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-[#DCE3EA] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#167D9A] mb-1">
            <Boxes className="w-4 h-4" />
            <span>Cargo Booking Management</span>
          </div>
          <h1 className="text-xl font-bold text-[#12304A]">
            International Cargo Bookings
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchBookings}
            className="p-2 border border-gray-300 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition"
            title="Refresh Bookings"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsWizardOpen(true)}
            className="px-4 py-2.5 bg-[#12304A] hover:bg-[#1b4366] text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New Cargo Booking
          </button>
        </div>
      </div>

      {/* Mode Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold">
        {[
          { id: 'all', label: 'All Corridors' },
          { id: 'ocean_fcl', label: 'Ocean FCL' },
          { id: 'ocean_lcl', label: 'Ocean LCL' },
          { id: 'air', label: 'Air Cargo' },
          { id: 'road', label: 'Road Trucking' },
          { id: 'rail', label: 'Rail Freight' },
          { id: 'multimodal', label: 'Multimodal' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedMode(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg whitespace-nowrap transition ${
              selectedMode === tab.id
                ? 'bg-[#12304A] text-white shadow-sm'
                : 'bg-white text-gray-600 border border-[#DCE3EA] hover:bg-gray-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm flex flex-col sm:flex-row gap-3 justify-between items-center text-xs">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search booking #, customer, PO, carrier, origin..."
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold text-[#12304A] focus:outline-none focus:ring-1 focus:ring-[#167D9A]"
          />
        </form>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="p-2 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold text-gray-700"
          >
            <option value="all">All Lifecycles</option>
            <option value="confirmed">Confirmed Only</option>
            <option value="submitted_to_carrier">Submitted to Carrier</option>
            <option value="provisionally_held">Provisionally Held</option>
            <option value="handed_over">Handed Over</option>
          </select>
          <span className="text-gray-400 text-xs">
            {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'} found
          </span>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-2xl border border-[#DCE3EA] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-[#DCE3EA] text-gray-500 uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">Booking Reference</th>
                <th className="p-3.5">Mode & Carrier</th>
                <th className="p-3.5">Customer & PO</th>
                <th className="p-3.5">Route Corridor</th>
                <th className="p-3.5 text-right">Volume (CBM)</th>
                <th className="p-3.5 text-right">Chargeable Wt</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Cut-off Risk</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3EA]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-gray-400 text-xs">
                    Loading cargo bookings...
                  </td>
                </tr>
              ) : bookings.length > 0 ? (
                bookings.map((b) => (
                  <tr
                    key={b.id}
                    className="hover:bg-blue-50/40 transition cursor-pointer"
                    onClick={() => setSelectedBookingId(b.id)}
                  >
                    <td className="p-3.5">
                      <div className="font-bold font-mono text-[#12304A] hover:text-[#167D9A] transition">
                        {b.booking_number}
                      </div>
                      <div className="text-[10px] text-gray-400 font-mono">
                        Departure: {b.confirmed_departure_date || b.requested_departure_date}
                      </div>
                    </td>

                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-gray-100 rounded-md">
                          {getModeIcon(b.transport_mode)}
                        </div>
                        <div>
                          <span className="font-semibold text-gray-800 block text-xs">{b.carrier_name}</span>
                          <span className="text-[10px] font-mono text-gray-400">
                            {b.carrier_booking_number || 'Space Pending'}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="p-3.5">
                      <span className="font-semibold text-gray-800 block">{b.customer_name}</span>
                      <span className="text-[10px] text-gray-500 font-mono">{b.customer_reference_po || '---'}</span>
                    </td>

                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-800">
                        <span>{b.origin_port_code || b.origin_location}</span>
                        <ArrowRight className="w-3 h-3 text-gray-400" />
                        <span>{b.destination_port_code || b.destination_location}</span>
                      </div>
                      <span className="text-[10px] text-gray-400 capitalize">{b.service_level} Service</span>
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

                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getCutoffBadge(b.cutoff_risk)}`}>
                        {b.cutoff_risk.toUpperCase()}
                      </span>
                    </td>

                    <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setSelectedBookingId(b.id)}
                        className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-600 hover:text-[#12304A] transition"
                        title="View Dossier"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-gray-400 text-xs">
                    No bookings found matching current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Wizard Modal */}
      <CbmBookingWizardModal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onSuccess={() => {
          fetchBookings();
        }}
      />

      {/* Booking Detail Modal Dossier */}
      <CbmBookingDetailPage
        bookingId={selectedBookingId}
        onClose={() => setSelectedBookingId(null)}
        onRefresh={fetchBookings}
      />
    </div>
  );
};
export default CbmBookingListPage;

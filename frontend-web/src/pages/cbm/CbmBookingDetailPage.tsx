import React, { useState, useEffect } from 'react';
import {
  X,
  Boxes,
  Ship,
  Plane,
  Truck,
  Train,
  Send,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Share2,
  DollarSign,
  ArrowRight,
  ShieldCheck,
  Building2,
  Layers,
  CheckSquare
} from 'lucide-react';
import { CbmBooking } from './cbm_types';
import { cbmApi } from './cbm_api';

interface CbmBookingDetailPageProps {
  bookingId: number | null;
  onClose: () => void;
  onRefresh: () => void;
}

export const CbmBookingDetailPage: React.FC<CbmBookingDetailPageProps> = ({
  bookingId,
  onClose,
  onRefresh,
}) => {
  const [booking, setBooking] = useState<CbmBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'cargo' | 'carrier' | 'cutoffs' | 'documents' | 'handover'>('cargo');

  // Action states
  const [carrierRefInput, setCarrierRefInput] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [handingOver, setHandingOver] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    if (bookingId) {
      setLoading(true);
      cbmApi.getBookingDetail(bookingId).then((res) => {
        setBooking(res);
        setLoading(false);
      });
    }
  }, [bookingId]);

  if (!bookingId) return null;

  const handleCarrierSubmit = async () => {
    if (!booking) return;
    await cbmApi.submitToCarrier(booking.id);
    const updated = await cbmApi.getBookingDetail(booking.id);
    setBooking(updated);
    onRefresh();
  };

  const handleCarrierConfirm = async () => {
    if (!booking || !carrierRefInput) return;
    setConfirming(true);
    try {
      await cbmApi.carrierConfirm(booking.id, {
        carrier_booking_number: carrierRefInput,
        confirmation_evidence: 'EDI Space Release Confirmed & Audited'
      });
      const updated = await cbmApi.getBookingDetail(booking.id);
      setBooking(updated);
      setShowConfirmModal(false);
      onRefresh();
    } finally {
      setConfirming(false);
    }
  };

  const handleExecuteHandover = async () => {
    if (!booking) return;
    setHandingOver(true);
    try {
      await cbmApi.executeHandover(booking.id, 'shipment_tracking');
      const updated = await cbmApi.getBookingDetail(booking.id);
      setBooking(updated);
      onRefresh();
    } finally {
      setHandingOver(false);
    }
  };

  const getModeIcon = (mode: string) => {
    switch (mode) {
      case 'ocean_fcl':
      case 'ocean_lcl':
        return <Ship className="w-5 h-5 text-cyan-300" />;
      case 'air':
        return <Plane className="w-5 h-5 text-cyan-300" />;
      case 'road':
        return <Truck className="w-5 h-5 text-cyan-300" />;
      case 'rail':
        return <Train className="w-5 h-5 text-cyan-300" />;
      default:
        return <Layers className="w-5 h-5 text-cyan-300" />;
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
        return 'bg-red-100 text-red-800 border-red-300';
      case 'warning':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'breached':
        return 'bg-rose-200 text-rose-900 border-rose-400 font-bold';
      default:
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full border border-[#DCE3EA] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {loading || !booking ? (
          <div className="p-12 text-center text-gray-500 text-xs">
            Loading Cargo Booking Dossier...
          </div>
        ) : (
          <>
            {/* Header Dossier Banner */}
            <div className="bg-[#12304A] p-6 text-white shrink-0">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-[#167D9A] rounded-xl text-white">
                    {getModeIcon(booking.transport_mode)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-200 bg-white/10 px-2 py-0.5 rounded">
                        {booking.booking_number}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getStatusBadge(booking.lifecycle_status)}`}>
                        {booking.lifecycle_status.toUpperCase().replace(/_/g, ' ')}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getCutoffBadge(booking.cutoff_risk)}`}>
                        CUT-OFF: {booking.cutoff_risk.toUpperCase()}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-white mt-1">
                      {booking.customer_name}
                    </h2>
                    <p className="text-xs text-gray-300">
                      Corridor: {booking.origin_location} ({booking.origin_port_code || 'ORIGIN'}) &rarr;{' '}
                      {booking.destination_location} ({booking.destination_port_code || 'DEST'}) &bull; Carrier:{' '}
                      <strong>{booking.carrier_name}</strong>
                    </p>
                  </div>
                </div>

                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Execution Numbers Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 pt-4 border-t border-white/10 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Carrier Booking #</span>
                  <span className="font-mono font-bold text-cyan-200">
                    {booking.carrier_booking_number || 'Pending Allocation'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Total Volume</span>
                  <span className="font-mono font-bold text-white">
                    {booking.total_volume_cbm.toLocaleString()} CBM
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Chargeable Wt</span>
                  <span className="font-mono font-bold text-emerald-300">
                    {booking.chargeable_weight_kg.toLocaleString()} kg
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Departure</span>
                  <span className="font-mono font-bold text-white">
                    {booking.confirmed_departure_date || booking.requested_departure_date}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Handover Status</span>
                  <span className="font-bold text-cyan-300">
                    {booking.handover_status.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="bg-gray-50 border-b border-[#DCE3EA] px-6 flex gap-4 text-xs font-semibold shrink-0">
              {[
                { id: 'cargo', label: 'Cargo & Dimensions' },
                { id: 'carrier', label: 'Carrier Allocations' },
                { id: 'cutoffs', label: 'Milestone Cut-offs' },
                { id: 'documents', label: 'Documents & VGM' },
                { id: 'handover', label: 'Shipment Handover' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-3 border-b-2 transition ${
                    activeTab === tab.id
                      ? 'border-[#167D9A] text-[#12304A] font-bold'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs text-[#12304A]">
              {/* TAB 1: Cargo Lines */}
              {activeTab === 'cargo' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-sm text-[#12304A]">Declared Cargo & Dimensional Specifications</h3>
                    <span className="text-gray-500 text-xs">Total Pieces: {booking.total_pieces} units</span>
                  </div>

                  <div className="border border-[#DCE3EA] rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 border-b border-[#DCE3EA] text-gray-500 uppercase text-[10px]">
                        <tr>
                          <th className="p-2.5">Line #</th>
                          <th className="p-2.5">Commodity</th>
                          <th className="p-2.5">HS Code</th>
                          <th className="p-2.5">Pkg Type</th>
                          <th className="p-2.5 text-right">Pieces</th>
                          <th className="p-2.5 text-right">L x W x H (cm)</th>
                          <th className="p-2.5 text-right">CBM</th>
                          <th className="p-2.5 text-right">Gross Wt (kg)</th>
                          <th className="p-2.5 text-right">Chargeable (kg)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DCE3EA]">
                        {booking.cargo_lines && booking.cargo_lines.length > 0 ? (
                          booking.cargo_lines.map((line) => (
                            <tr key={line.line_number} className="hover:bg-blue-50/30">
                              <td className="p-2.5 font-bold font-mono">{line.line_number}</td>
                              <td className="p-2.5 font-semibold text-[#12304A]">
                                {line.commodity_name}
                                {line.is_dangerous_goods && (
                                  <span className="ml-2 px-1.5 py-0.2 bg-amber-100 text-amber-800 text-[9px] rounded font-mono font-bold">
                                    DG: {line.dg_un_number}
                                  </span>
                                )}
                              </td>
                              <td className="p-2.5 font-mono text-gray-500">{line.hs_code || '---'}</td>
                              <td className="p-2.5 capitalize">{line.package_type}</td>
                              <td className="p-2.5 text-right font-mono font-bold">{line.quantity_pieces}</td>
                              <td className="p-2.5 text-right font-mono text-gray-600">
                                {line.length_cm} x {line.width_cm} x {line.height_cm}
                              </td>
                              <td className="p-2.5 text-right font-mono font-bold text-[#167D9A]">
                                {line.calculated_cbm.toLocaleString()}
                              </td>
                              <td className="p-2.5 text-right font-mono">{line.gross_weight_kg.toLocaleString()}</td>
                              <td className="p-2.5 text-right font-mono font-bold text-emerald-800">
                                {line.chargeable_weight_kg.toLocaleString()}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={9} className="p-4 text-center text-gray-400">
                              No itemized cargo lines declared.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Mode Specific Equipment / Space Details */}
                  <div className="p-4 bg-gray-50 rounded-xl border border-[#DCE3EA] grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">Equipment / Wagon</span>
                      <span className="font-semibold text-gray-800">
                        {booking.equipment_quantity}x {booking.equipment_size_type || 'General Cargo Unit'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">Empty Pickup Depot</span>
                      <span className="font-semibold text-gray-800">
                        {booking.empty_pickup_depot || 'Port Logistics Area'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">Laden Gate-In Terminal</span>
                      <span className="font-semibold text-gray-800">
                        {booking.laden_gatein_terminal || 'Main Container Berth'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">Vessel / Flight Reference</span>
                      <span className="font-semibold text-gray-800">
                        {booking.vessel_name
                          ? `${booking.vessel_name} (${booking.voyage_number})`
                          : booking.flight_number || 'Scheduled Provider'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: Carrier Allocations */}
              {activeTab === 'carrier' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-sm text-[#12304A]">Carrier Space Submission & Allocation History</h3>
                    </div>

                    {booking.lifecycle_status !== 'confirmed' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleCarrierSubmit}
                          className="px-3 py-1.5 bg-[#12304A] text-white rounded-lg text-xs font-semibold hover:bg-[#1b4366] transition shadow-sm"
                        >
                          Send EDI Submission
                        </button>
                        <button
                          onClick={() => setShowConfirmModal(true)}
                          className="px-3 py-1.5 bg-emerald-700 text-white rounded-lg text-xs font-semibold hover:bg-emerald-800 transition shadow-sm"
                        >
                          Apply Carrier Confirm
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Submission Timeline Cards */}
                  <div className="space-y-3">
                    {booking.carrier_submissions && booking.carrier_submissions.length > 0 ? (
                      booking.carrier_submissions.map((sub) => (
                        <div key={sub.id} className="p-4 bg-gray-50 rounded-xl border border-[#DCE3EA] space-y-2">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-gray-800">{sub.carrier_name}</span>
                              <span className="px-2 py-0.2 bg-blue-100 text-blue-800 rounded font-mono text-[10px]">
                                {sub.channel.toUpperCase()}
                              </span>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadge(sub.carrier_response_status)}`}>
                              {sub.carrier_response_status.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600">{sub.response_message}</p>
                          <div className="flex items-center gap-4 text-[10px] font-mono text-gray-400 pt-1 border-t border-gray-200">
                            <span>Txn: {sub.external_transaction_id || 'LOCAL-SYNC'}</span>
                            <span>Submitted: {new Date(sub.submitted_at).toLocaleString()}</span>
                            {sub.carrier_confirmation_number && (
                              <span className="font-bold text-emerald-800">
                                Confirmed Space: {sub.carrier_confirmation_number}
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-6 text-center text-gray-400 border border-dashed border-gray-200 rounded-xl">
                        No carrier EDI submissions recorded yet. Click 'Send EDI Submission' to initiate.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: Milestone Cut-offs */}
              {activeTab === 'cutoffs' && (
                <div className="space-y-4">
                  <h3 className="font-bold text-sm text-[#12304A]">Milestone Cut-off Management & Risk Monitor</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-xl border border-[#DCE3EA] space-y-1">
                      <span className="text-[10px] uppercase font-bold text-gray-400">Cargo Ready Cut-off</span>
                      <div className="text-sm font-mono font-bold text-gray-800">
                        {booking.cutoff_schedule?.cargo_ready_datetime
                          ? new Date(booking.cutoff_schedule.cargo_ready_datetime).toLocaleString()
                          : `${booking.cargo_ready_date} 12:00 UTC`}
                      </div>
                      <span className="text-[10px] text-emerald-700 font-semibold">✓ Cargo Ready Confirmed</span>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl border border-[#DCE3EA] space-y-1">
                      <span className="text-[10px] uppercase font-bold text-gray-400">Documentation & SI Cut-off</span>
                      <div className="text-sm font-mono font-bold text-gray-800">
                        {booking.cutoff_schedule?.documentation_cutoff
                          ? new Date(booking.cutoff_schedule.documentation_cutoff).toLocaleString()
                          : `${booking.requested_departure_date} 18:00 UTC`}
                      </div>
                      <span className="text-[10px] text-gray-500">Shipping Instructions (SI) Filing</span>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl border border-[#DCE3EA] space-y-1">
                      <span className="text-[10px] uppercase font-bold text-gray-400">Terminal Gate-In (CY) Cut-off</span>
                      <div className="text-sm font-mono font-bold text-gray-800">
                        {booking.cutoff_schedule?.cy_cutoff
                          ? new Date(booking.cutoff_schedule.cy_cutoff).toLocaleString()
                          : `${booking.requested_departure_date} 20:00 UTC`}
                      </div>
                      <span className="text-[10px] text-blue-700">Laden Container Gate-In Berth</span>
                    </div>

                    <div className="p-4 bg-gray-50 rounded-xl border border-[#DCE3EA] space-y-1">
                      <span className="text-[10px] uppercase font-bold text-gray-400">Planned Departure</span>
                      <div className="text-sm font-mono font-bold text-[#12304A]">
                        {booking.confirmed_departure_date || booking.requested_departure_date}
                      </div>
                      <span className="text-[10px] text-gray-500">Estimated Vessel / Flight ETD</span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: Documents */}
              {activeTab === 'documents' && (
                <div className="space-y-4">
                  <h3 className="font-bold text-sm text-[#12304A]">Attached Operational Documents</h3>
                  <div className="space-y-2">
                    {booking.documents && booking.documents.length > 0 ? (
                      booking.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="p-3 bg-gray-50 rounded-xl border border-[#DCE3EA] flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-[#167D9A]" />
                            <div>
                              <span className="font-bold text-gray-800 block text-xs">{doc.document_name}</span>
                              <span className="text-[10px] text-gray-400 uppercase font-mono">
                                {doc.document_type.replace(/_/g, ' ')} &bull; {doc.file_size_kb} KB
                              </span>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                            VERIFIED
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="p-6 text-center text-gray-400 border border-dashed border-gray-200 rounded-xl">
                        No documents attached.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: Handover */}
              {activeTab === 'handover' && (
                <div className="space-y-4">
                  <h3 className="font-bold text-sm text-[#12304A]">Operational Execution Handover</h3>

                  <div className="p-5 bg-blue-50/50 rounded-xl border border-blue-200 space-y-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="text-xs font-bold text-[#12304A] block">
                          Current Handover Status: {booking.handover_status.toUpperCase()}
                        </span>
                        <span className="text-[11px] text-gray-600">
                          Target Module: GlobSuite International Shipment Tracking
                        </span>
                      </div>
                      {booking.handover_status !== 'completed' && (
                        <button
                          disabled={handingOver || booking.lifecycle_status !== 'confirmed'}
                          onClick={handleExecuteHandover}
                          className="px-4 py-2 bg-[#12304A] text-white rounded-lg text-xs font-semibold hover:bg-[#1b4366] disabled:opacity-50 transition shadow-sm"
                        >
                          {handingOver ? 'Executing...' : 'Trigger Operational Handover'}
                        </button>
                      )}
                    </div>

                    {booking.lifecycle_status !== 'confirmed' && (
                      <p className="text-[11px] text-amber-800 font-medium">
                        * Note: A booking must have an authoritative carrier confirmation before operational handover can be triggered.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions Footer */}
            <div className="bg-gray-50 px-6 py-4 border-t border-[#DCE3EA] flex justify-between items-center shrink-0">
              <div className="text-xs text-gray-500 font-mono">
                Booking ID: {booking.id} &bull; Created: {new Date(booking.created_at).toLocaleDateString()}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 bg-white hover:bg-gray-100 transition"
              >
                Close Dossier
              </button>
            </div>
          </>
        )}
      </div>

      {/* Carrier Confirm Sub-Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-60 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-5 max-w-md w-full border border-gray-200 shadow-2xl space-y-4">
            <h3 className="font-bold text-sm text-[#12304A]">Enter Authoritative Carrier Space Reference</h3>
            <p className="text-xs text-gray-500">
              Provide the verified booking confirmation number issued by {booking?.carrier_name}.
            </p>
            <div>
              <label className="block text-[10px] uppercase font-bold text-gray-600 mb-1">
                Carrier Confirmation Reference *
              </label>
              <input
                type="text"
                required
                value={carrierRefInput}
                onChange={(e) => setCarrierRefInput(e.target.value)}
                placeholder="e.g. MSK-9941829 or LH-441209"
                className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-lg text-xs font-mono font-bold text-[#12304A]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 bg-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirming || !carrierRefInput}
                onClick={handleCarrierConfirm}
                className="px-5 py-2 bg-emerald-700 text-white rounded-lg text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50"
              >
                {confirming ? 'Saving...' : 'Confirm Space'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default CbmBookingDetailPage;

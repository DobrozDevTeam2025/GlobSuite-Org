import React, { useState, useEffect } from 'react';
import { aircargoApi } from './aircargo_api';
import {
  AircargoBooking,
  AircargoStation,
  AircargoPartner,
  WeightCalculationResult,
} from './aircargo_types';
import {
  Plane,
  Box,
  Plus,
  Search,
  Filter,
  Calculator,
  Scale,
  ShieldCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  FileCheck
} from 'lucide-react';

export const AircargoBookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<AircargoBooking[]>([]);
  const [stations, setStations] = useState<AircargoStation[]>([]);
  const [partners, setPartners] = useState<AircargoPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');

  // Interactive IATA Volumetric Weight Calculator State
  const [showCalcModal, setShowCalcModal] = useState(false);
  const [calcPieces, setCalcPieces] = useState(4);
  const [calcLength, setCalcLength] = useState(120);
  const [calcWidth, setCalcWidth] = useState(80);
  const [calcHeight, setCalcHeight] = useState(160);
  const [calcGrossWeight, setCalcGrossWeight] = useState(500);
  const [calcResult, setCalcResult] = useState<WeightCalculationResult | null>(null);
  const [calculating, setCalculating] = useState(false);

  // New Booking Modal State
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [newBooking, setNewBooking] = useState({
    booking_reference: `BK-AIR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    booking_type: 'DIRECT',
    service_level: 'STANDARD',
    booking_priority: 'NORMAL',
    target_flight_date: new Date().toISOString().split('T')[0],
    total_pieces: 10,
    gross_weight_kg: 450,
    volumetric_weight_kg: 520,
    chargeable_weight_kg: 520,
    commodity_summary: 'Precision Instruments & Electronics',
    is_temperature_controlled: false,
    is_dangerous_goods: false,
    origin_station: 1,
    destination_station: 2,
    customer: 1,
    airline: 2,
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [b, st, p] = await Promise.all([
        aircargoApi.getBookings(),
        aircargoApi.getStations(),
        aircargoApi.getPartners(),
      ]);
      setBookings(b);
      setStations(st);
      setPartners(p);
    } catch (err) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCalculateWeight = async () => {
    try {
      setCalculating(true);
      const res = await aircargoApi.calculateWeight({
        pieces: calcPieces,
        length_cm: calcLength,
        width_cm: calcWidth,
        height_cm: calcHeight,
        gross_weight_kg: calcGrossWeight,
      });
      setCalcResult(res);
    } catch (err) {
      console.error('Calculation error:', err);
    } finally {
      setCalculating(false);
    }
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await aircargoApi.createBooking(newBooking as any);
      setShowBookingModal(false);
      loadData();
    } catch (err) {
      console.error('Failed to create air cargo booking:', err);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const matchesSearch =
      b.booking_reference.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.commodity_summary?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.customer_name && b.customer_name.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesType = filterType === 'ALL' || b.booking_type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="p-6 bg-[#F5F7FA] min-h-screen text-[#263746]">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-[#DCE3EA] gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#12304A] text-white rounded-lg shadow-sm">
              <Plane className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#12304A]">Air Cargo Bookings & Rate Engine</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              handleCalculateWeight();
              setShowCalcModal(true);
            }}
            className="flex items-center gap-2 bg-white border border-[#167D9A] text-[#167D9A] hover:bg-cyan-50 px-4 py-2 rounded-lg text-sm font-semibold transition shadow-sm"
          >
            <Calculator className="w-4 h-4" />
            IATA Weight Calculator
          </button>
          <button
            onClick={() => setShowBookingModal(true)}
            className="flex items-center gap-2 bg-[#12304A] hover:bg-[#1b4366] text-white px-4 py-2 rounded-lg text-sm font-semibold transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New Air Booking
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-6 flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by reference, shipper, or commodity..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#167D9A]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <span className="text-xs text-gray-500 font-medium">Type:</span>
          {['ALL', 'DIRECT', 'CONSOLIDATION', 'BACK_TO_BACK'].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filterType === t
                  ? 'bg-[#12304A] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {t.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings Table */}
      <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
              <tr>
                <th className="py-3 px-4">Booking Ref</th>
                <th className="py-3 px-4">Booking Type</th>
                <th className="py-3 px-4">Customer / Consignee</th>
                <th className="py-3 px-4">Origin / Dest</th>
                <th className="py-3 px-4">Pcs / Gross / Chargeable</th>
                <th className="py-3 px-4">Priority / Service</th>
                <th className="py-3 px-4">Handling Codes</th>
                <th className="py-3 px-4">Flight Date</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3EA]">
              {filteredBookings.map((b) => (
                <tr key={b.id} className="hover:bg-blue-50/40 transition">
                  <td className="py-3.5 px-4 font-bold text-[#167D9A] font-mono">
                    {b.booking_reference}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-800">
                      {b.booking_type}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-xs text-[#12304A]">{b.customer_name || 'Shipper'}</div>
                    <div className="text-[11px] text-gray-400">Consignee: {b.consignee_name || 'To Order'}</div>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-xs text-gray-800">
                    <span className="px-1.5 py-0.5 bg-gray-100 rounded">{b.origin_station_code}</span>
                    <span className="mx-1 text-gray-400">→</span>
                    <span className="px-1.5 py-0.5 bg-gray-100 rounded">{b.destination_station_code}</span>
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <div className="font-semibold text-gray-800">{b.total_pieces} pcs</div>
                    <div className="text-gray-500 text-[11px]">
                      Gross: {Number(b.gross_weight_kg).toLocaleString()} kg | <span className="text-[#167D9A] font-bold">Chg: {Number(b.chargeable_weight_kg).toLocaleString()} kg</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      b.booking_priority === 'AOG' || b.booking_priority === 'LIFE_SAVING'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {b.booking_priority}
                    </span>
                    <div className="text-[11px] text-gray-400 mt-0.5">{b.service_level}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1">
                      {b.is_dangerous_goods && (
                        <span className="px-1.5 py-0.5 bg-red-100 text-red-800 rounded text-[10px] font-bold">
                          DGR
                        </span>
                      )}
                      {b.is_temperature_controlled && (
                        <span className="px-1.5 py-0.5 bg-cyan-100 text-cyan-800 rounded text-[10px] font-bold">
                          COLD ({b.target_temp_c ?? 4}°C)
                        </span>
                      )}
                      {!b.is_dangerous_goods && !b.is_temperature_controlled && (
                        <span className="px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded text-[10px] font-medium font-mono">
                          GEN
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-gray-600">
                    {b.target_flight_date}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* IATA Volumetric & Chargeable Weight Calculator Modal */}
      {showCalcModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-[#DCE3EA]">
            <div className="flex justify-between items-center pb-4 border-b border-[#DCE3EA]">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-cyan-50 text-[#167D9A] rounded-lg">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-[#12304A]">IATA Volumetric Weight Calculator</h3>
                </div>
              </div>
              <button
                onClick={() => setShowCalcModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-5">
              <div>
                <label className="text-xs font-semibold text-gray-600">Total Pieces</label>
                <input
                  type="number"
                  value={calcPieces}
                  onChange={(e) => setCalcPieces(Number(e.target.value))}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg text-sm bg-gray-50 font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600">Gross Weight (kg)</label>
                <input
                  type="number"
                  value={calcGrossWeight}
                  onChange={(e) => setCalcGrossWeight(Number(e.target.value))}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg text-sm bg-gray-50 font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600">Length (cm)</label>
                <input
                  type="number"
                  value={calcLength}
                  onChange={(e) => setCalcLength(Number(e.target.value))}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg text-sm bg-gray-50 font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600">Width (cm)</label>
                <input
                  type="number"
                  value={calcWidth}
                  onChange={(e) => setCalcWidth(Number(e.target.value))}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg text-sm bg-gray-50 font-mono"
                />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600">Height (cm)</label>
                <input
                  type="number"
                  value={calcHeight}
                  onChange={(e) => setCalcHeight(Number(e.target.value))}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg text-sm bg-gray-50 font-mono"
                />
              </div>
            </div>

            <button
              onClick={handleCalculateWeight}
              disabled={calculating}
              className="w-full mt-5 bg-[#167D9A] hover:bg-[#136880] text-white py-2.5 rounded-lg text-sm font-semibold transition"
            >
              {calculating ? 'Calculating...' : 'Recalculate Chargeable Weight'}
            </button>

            {calcResult && (
              <div className="mt-5 p-4 bg-blue-50/60 rounded-xl border border-blue-100">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-900 mb-2">
                  Calculation Results
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-gray-500">Total Volume:</span>
                    <p className="font-bold text-sm text-[#12304A] font-mono">{Number(calcResult.volume_cbm).toFixed(3)} m³</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Volumetric Weight:</span>
                    <p className="font-bold text-sm text-[#12304A] font-mono">{Number(calcResult.volumetric_weight_kg).toFixed(2)} kg</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Actual Gross Weight:</span>
                    <p className="font-bold text-sm text-gray-700 font-mono">{calcGrossWeight} kg</p>
                  </div>
                  <div>
                    <span className="text-gray-500">IATA Chargeable Weight:</span>
                    <p className="font-bold text-base text-emerald-700 font-mono">
                      {Number(calcResult.chargeable_weight_kg).toFixed(2)} kg
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* New Booking Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateBooking} className="bg-white rounded-xl max-w-2xl w-full p-6 shadow-2xl border border-[#DCE3EA] max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-[#DCE3EA]">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Create Air Cargo Booking</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBookingModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5 text-xs">
              <div>
                <label className="font-semibold text-gray-600">Booking Reference</label>
                <input
                  type="text"
                  value={newBooking.booking_reference}
                  onChange={(e) => setNewBooking({ ...newBooking, booking_reference: e.target.value })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50 font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-gray-600">Booking Type</label>
                <select
                  value={newBooking.booking_type}
                  onChange={(e) => setNewBooking({ ...newBooking, booking_type: e.target.value as any })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                >
                  <option value="DIRECT">DIRECT (Single MAWB)</option>
                  <option value="CONSOLIDATION">CONSOLIDATION (Master + Houses)</option>
                  <option value="BACK_TO_BACK">BACK_TO_BACK (1:1 MAWB & HAWB)</option>
                  <option value="CHARTER">CHARTER (Full Freighter)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-gray-600">Origin Station</label>
                <select
                  value={newBooking.origin_station}
                  onChange={(e) => setNewBooking({ ...newBooking, origin_station: Number(e.target.value) })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                >
                  {stations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.station_code} - {s.station_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-gray-600">Destination Station</label>
                <select
                  value={newBooking.destination_station}
                  onChange={(e) => setNewBooking({ ...newBooking, destination_station: Number(e.target.value) })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                >
                  {stations.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.station_code} - {s.station_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-gray-600">Total Pieces</label>
                <input
                  type="number"
                  value={newBooking.total_pieces}
                  onChange={(e) => setNewBooking({ ...newBooking, total_pieces: Number(e.target.value) })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50 font-mono"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-gray-600">Gross Weight (kg)</label>
                <input
                  type="number"
                  value={newBooking.gross_weight_kg}
                  onChange={(e) => setNewBooking({ ...newBooking, gross_weight_kg: Number(e.target.value), chargeable_weight_kg: Number(e.target.value) })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50 font-mono"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="font-semibold text-gray-600">Commodity Description</label>
                <input
                  type="text"
                  value={newBooking.commodity_summary}
                  onChange={(e) => setNewBooking({ ...newBooking, commodity_summary: e.target.value })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                  required
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="dg_check"
                  checked={newBooking.is_dangerous_goods}
                  onChange={(e) => setNewBooking({ ...newBooking, is_dangerous_goods: e.target.checked })}
                  className="rounded text-[#167D9A]"
                />
                <label htmlFor="dg_check" className="font-semibold text-gray-700">
                  Dangerous Goods (DGR / Hazmat)
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="temp_check"
                  checked={newBooking.is_temperature_controlled}
                  onChange={(e) => setNewBooking({ ...newBooking, is_temperature_controlled: e.target.checked })}
                  className="rounded text-[#167D9A]"
                />
                <label htmlFor="temp_check" className="font-semibold text-gray-700">
                  Temperature Controlled (Cold Chain)
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-[#DCE3EA]">
              <button
                type="button"
                onClick={() => setShowBookingModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#12304A] hover:bg-[#1b4366] text-white rounded-lg text-xs font-semibold transition"
              >
                Create Booking
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
export default AircargoBookingsPage;

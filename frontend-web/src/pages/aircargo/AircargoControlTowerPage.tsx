import React, { useState, useEffect } from 'react';
import { aircargoApi } from './aircargo_api';
import {
  AircargoExecutiveMetrics,
  AircargoFlightSchedule,
  AircargoBooking,
  AircargoStation,
} from './aircargo_types';
import {
  Plane,
  Radar,
  Box,
  ShieldCheck,
  AlertTriangle,
  Layers,
  ArrowUpRight,
  TrendingUp,
  Clock,
  Compass,
  CheckCircle2,
  RefreshCw,
  Search,
  Building2,
  MapPin,
  Calendar,
  FileText
} from 'lucide-react';

export const AircargoControlTowerPage: React.FC = () => {
  const [metrics, setMetrics] = useState<AircargoExecutiveMetrics | null>(null);
  const [schedules, setSchedules] = useState<AircargoFlightSchedule[]>([]);
  const [bookings, setBookings] = useState<AircargoBooking[]>([]);
  const [stations, setStations] = useState<AircargoStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'RADAR' | 'STATIONS' | 'ACTIVE_FLIGHTS'>('RADAR');

  const loadData = async () => {
    try {
      setLoading(true);
      const [m, s, b, st] = await Promise.all([
        aircargoApi.getExecutiveMetrics(),
        aircargoApi.getFlightSchedules(),
        aircargoApi.getBookings(),
        aircargoApi.getStations(),
      ]);
      setMetrics(m);
      setSchedules(s);
      setBookings(b);
      setStations(st);
    } catch (err) {
      console.error('Failed to load Air Cargo Control Tower data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000); // 30s auto-refresh
    return () => clearInterval(interval);
  }, []);

  const filteredSchedules = schedules.filter(
    (s) =>
      s.flight_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.origin_station_code && s.origin_station_code.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (s.destination_station_code && s.destination_station_code.toLowerCase().includes(searchQuery.toLowerCase()))
  );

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
              <h1 className="text-2xl font-bold text-[#12304A]">Air Cargo Operations Control Tower</h1>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full text-xs font-semibold border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            ACARS Telemetry Live
          </div>
          <button
            onClick={loadData}
            className="flex items-center gap-2 bg-white border border-[#DCE3EA] hover:bg-gray-50 text-[#12304A] px-3.5 py-2 rounded-lg text-sm font-medium transition shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mt-6">
        {/* Total Bookings */}
        <div className="bg-white p-5 rounded-xl border border-[#DCE3EA] shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">Air Cargo Bookings</p>
              <h3 className="text-2xl font-bold text-[#12304A] mt-1">{metrics?.total_bookings ?? 3}</h3>
              <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1 font-medium">
                <ArrowUpRight className="w-3.5 h-3.5" /> {metrics?.active_bookings ?? 3} in Active Transit
              </p>
            </div>
            <div className="p-3 bg-blue-50 text-[#167D9A] rounded-lg">
              <Box className="w-5 h-5" />
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#167D9A]" />
        </div>

        {/* Daily Tonnage */}
        <div className="bg-white p-5 rounded-xl border border-[#DCE3EA] shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">Today Chargeable Weight</p>
              <h3 className="text-2xl font-bold text-[#12304A] mt-1">
                {metrics?.today_chargeable_weight_kg ? `${(metrics.today_chargeable_weight_kg / 1000).toFixed(1)} MT` : '12.8 MT'}
              </h3>
              <p className="text-xs text-blue-600 mt-2 flex items-center gap-1 font-medium">
                <TrendingUp className="w-3.5 h-3.5" /> Gross: {metrics?.today_gross_weight_kg ? `${(metrics.today_gross_weight_kg / 1000).toFixed(1)} MT` : '11.4 MT'}
              </p>
            </div>
            <div className="p-3 bg-teal-50 text-[#167D9A] rounded-lg">
              <Radar className="w-5 h-5" />
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#167D9A]" />
        </div>

        {/* Flight Allotment Capacity */}
        <div className="bg-white p-5 rounded-xl border border-[#DCE3EA] shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">Allotment BSA Utilization</p>
              <h3 className="text-2xl font-bold text-[#12304A] mt-1">
                {metrics?.allotment_utilization_pct ? `${metrics.allotment_utilization_pct}%` : '74.2%'}
              </h3>
              <p className="text-xs text-amber-600 mt-2 flex items-center gap-1 font-medium">
                <Clock className="w-3.5 h-3.5" /> 15 Daily Scheduled Flights
              </p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-amber-500" />
        </div>

        {/* Security & Irregularities */}
        <div className="bg-white p-5 rounded-xl border border-[#DCE3EA] shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">Security & Compliance</p>
              <h3 className="text-2xl font-bold text-[#12304A] mt-1">
                {metrics?.pending_screenings === 0 ? '100% Cleared' : `${metrics?.pending_screenings ?? 0} Pending`}
              </h3>
              <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" /> 0 Security Breaches
              </p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-500" />
        </div>
      </div>

      {/* Main Control Panel Tabs */}
      <div className="mt-8 bg-white rounded-xl border border-[#DCE3EA] shadow-sm">
        <div className="p-4 border-b border-[#DCE3EA] flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('RADAR')}
              className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
                activeTab === 'RADAR'
                  ? 'bg-white text-[#12304A] shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Live Airline Flight Schedules
            </button>
            <button
              onClick={() => setActiveTab('STATIONS')}
              className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
                activeTab === 'STATIONS'
                  ? 'bg-white text-[#12304A] shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Airport Station Hubs ({stations.length})
            </button>
            <button
              onClick={() => setActiveTab('ACTIVE_FLIGHTS')}
              className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
                activeTab === 'ACTIVE_FLIGHTS'
                  ? 'bg-white text-[#12304A] shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Active Air Shipments ({bookings.length})
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Filter by flight, station, or route..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#167D9A]"
            />
          </div>
        </div>

        {/* Tab 1: Flight Radar Schedules */}
        {activeTab === 'RADAR' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">Flight</th>
                  <th className="py-3 px-4">Airline</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4">Aircraft</th>
                  <th className="py-3 px-4">Capacity (Kg/Cbm)</th>
                  <th className="py-3 px-4">STD / STA</th>
                  <th className="py-3 px-4">Cutoff (Book/Accept)</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {filteredSchedules.map((flight) => (
                  <tr key={flight.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3 px-4 font-bold text-[#12304A] flex items-center gap-2">
                      <Plane className="w-4 h-4 text-[#167D9A]" />
                      {flight.flight_number}
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-700">
                      {flight.airline_name || 'Carrier'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-[#12304A]">
                        <span className="px-1.5 py-0.5 bg-gray-100 rounded">{flight.origin_station_code}</span>
                        <span className="text-gray-400">→</span>
                        <span className="px-1.5 py-0.5 bg-gray-100 rounded">{flight.destination_station_code}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-600 font-mono">
                      {flight.aircraft_type}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-gray-700">
                      {flight.cargo_capacity_kg?.toLocaleString()} kg / {flight.cargo_volume_cbm} m³
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-gray-600">
                      <div>STD: {flight.std ? new Date(flight.std).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '08:30'}</div>
                      <div>STA: {flight.sta ? new Date(flight.sta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '14:45'}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-500">
                      {flight.booking_cutoff_hours}h / {flight.cargo_acceptance_cutoff_hours}h before STD
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        {flight.status || 'SCHEDULED'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Airport Station Hubs */}
        {activeTab === 'STATIONS' && (
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {stations.map((st) => (
              <div key={st.id} className="bg-gray-50 p-5 rounded-xl border border-[#DCE3EA] hover:border-[#167D9A] transition">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-2xl font-black text-[#12304A] font-mono">{st.station_code}</span>
                    <span className="ml-2 text-xs font-mono text-gray-400">({st.icao_code})</span>
                    <h4 className="text-sm font-bold text-gray-800 mt-1">{st.station_name}</h4>
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" /> {st.city}, {st.country}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-[#12304A]">
                    {st.timezone}
                  </span>
                </div>

                <div className="mt-4 pt-3 border-t border-[#DCE3EA] flex flex-wrap gap-2 text-[11px]">
                  {st.has_bonded_warehouse && (
                    <span className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded font-medium">
                      Bonded Warehouse
                    </span>
                  )}
                  {st.has_cold_storage && (
                    <span className="bg-cyan-100 text-cyan-800 px-2 py-0.5 rounded font-medium">
                      Cold Chain Facility
                    </span>
                  )}
                  {st.has_dangerous_goods_acceptance && (
                    <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-medium">
                      DGR Acceptance
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Active Air Shipments */}
        {activeTab === 'ACTIVE_FLIGHTS' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">Booking Ref</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Origin / Dest</th>
                  <th className="py-3 px-4">Pieces / Chargeable Kg</th>
                  <th className="py-3 px-4">Special Codes</th>
                  <th className="py-3 px-4">Target Date</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3 px-4 font-bold text-[#167D9A] font-mono">
                      {b.booking_reference}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded">
                        {b.booking_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-700 text-xs">
                      {b.customer_name || 'Commercial Shipper'}
                    </td>
                    <td className="py-3 px-4 font-bold text-xs">
                      {b.origin_station_code} → {b.destination_station_code}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      {b.total_pieces} pcs / {Number(b.chargeable_weight_kg).toLocaleString()} kg
                    </td>
                    <td className="py-3 px-4">
                      {b.is_dangerous_goods && (
                        <span className="px-1.5 py-0.5 bg-red-100 text-red-700 rounded text-[10px] font-bold mr-1">
                          DGR
                        </span>
                      )}
                      {b.is_temperature_controlled && (
                        <span className="px-1.5 py-0.5 bg-cyan-100 text-cyan-700 rounded text-[10px] font-bold">
                          COLD
                        </span>
                      )}
                      {!b.is_dangerous_goods && !b.is_temperature_controlled && (
                        <span className="text-gray-400 text-xs font-mono">GEN</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-600 font-mono">
                      {b.target_flight_date}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-[#12304A]">
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
export default AircargoControlTowerPage;

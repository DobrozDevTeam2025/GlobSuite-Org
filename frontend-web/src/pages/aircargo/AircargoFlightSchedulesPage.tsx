import React, { useState, useEffect } from 'react';
import { aircargoApi } from './aircargo_api';
import {
  AircargoFlightSchedule,
  AircargoCapacityAllotment,
  AircargoStation,
  AircargoPartner,
} from './aircargo_types';
import {
  Calendar,
  Clock,
  Plane,
  Layers,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Building2,
  ArrowRight,
  TrendingUp,
  BarChart2
} from 'lucide-react';

export const AircargoFlightSchedulesPage: React.FC = () => {
  const [schedules, setSchedules] = useState<AircargoFlightSchedule[]>([]);
  const [allotments, setAllotments] = useState<AircargoCapacityAllotment[]>([]);
  const [stations, setStations] = useState<AircargoStation[]>([]);
  const [partners, setPartners] = useState<AircargoPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'SCHEDULES' | 'ALLOTMENTS'>('SCHEDULES');

  const loadData = async () => {
    try {
      setLoading(true);
      const [s, a, st, p] = await Promise.all([
        aircargoApi.getFlightSchedules(),
        aircargoApi.getCapacityAllotments(),
        aircargoApi.getStations(),
        aircargoApi.getPartners(),
      ]);
      setSchedules(s);
      setAllotments(a);
      setStations(st);
      setPartners(p);
    } catch (err) {
      console.error('Failed to load flight schedules/allotments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredSchedules = schedules.filter(
    (s) =>
      s.flight_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.origin_station_code && s.origin_station_code.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (s.destination_station_code && s.destination_station_code.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredAllotments = allotments.filter(
    (a) =>
      a.allotment_reference.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (a.airline_name && a.airline_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="p-6 bg-[#F5F7FA] min-h-screen text-[#263746]">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-[#DCE3EA] gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#12304A] text-white rounded-lg shadow-sm">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#12304A]">Airline Flight Schedules & Capacity Allotments</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 bg-cyan-50 border border-cyan-200 text-[#167D9A] rounded-lg text-xs font-semibold">
            {schedules.length} Active Flights Scheduled
          </div>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="mt-6 flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
        <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('SCHEDULES')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'SCHEDULES'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Flight Schedules & Cutoffs ({schedules.length})
          </button>
          <button
            onClick={() => setActiveTab('ALLOTMENTS')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'ALLOTMENTS'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Capacity Allotments & BSA ({allotments.length})
          </button>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search flight number, airline, or station..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#167D9A]"
          />
        </div>
      </div>

      {/* Tab 1: Schedules Table */}
      {activeTab === 'SCHEDULES' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">Flight</th>
                  <th className="py-3 px-4">Operating Carrier</th>
                  <th className="py-3 px-4">Origin / Dest</th>
                  <th className="py-3 px-4">Aircraft</th>
                  <th className="py-3 px-4">Cargo Payload (Kg / Cbm)</th>
                  <th className="py-3 px-4">STD / STA Timetable</th>
                  <th className="py-3 px-4">Booking Cutoff</th>
                  <th className="py-3 px-4">Acceptance Cutoff</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {filteredSchedules.map((s) => (
                  <tr key={s.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3.5 px-4 font-bold text-[#12304A] font-mono flex items-center gap-2">
                      <Plane className="w-4 h-4 text-[#167D9A]" />
                      {s.flight_number}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-xs text-gray-700">
                      {s.airline_name || 'Partner Carrier'}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-xs">
                      <span className="px-1.5 py-0.5 bg-gray-100 rounded">{s.origin_station_code}</span>
                      <span className="mx-1 text-gray-400">→</span>
                      <span className="px-1.5 py-0.5 bg-gray-100 rounded">{s.destination_station_code}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-gray-600">
                      {s.aircraft_type}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-semibold text-gray-800">{s.cargo_capacity_kg?.toLocaleString()} kg</div>
                      <div className="text-[11px] text-gray-400">{s.cargo_volume_cbm} m³</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono">
                      <div>STD: {s.std ? new Date(s.std).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '08:30'}</div>
                      <div className="text-gray-400">STA: {s.sta ? new Date(s.sta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '14:45'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-amber-700 font-semibold">
                      {s.booking_cutoff_hours} hours prior
                    </td>
                    <td className="py-3.5 px-4 text-xs text-red-600 font-semibold">
                      {s.cargo_acceptance_cutoff_hours} hours prior
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Allotments Table */}
      {activeTab === 'ALLOTMENTS' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">Allotment Ref</th>
                  <th className="py-3 px-4">Airline</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4">Weight Allocated / Used</th>
                  <th className="py-3 px-4">Volume Allocated / Used</th>
                  <th className="py-3 px-4">Contract Rate</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {filteredAllotments.map((a) => {
                  const utilPct = a.allocated_weight_kg > 0 ? ((a.utilised_weight_kg / a.allocated_weight_kg) * 100).toFixed(1) : '0';
                  return (
                    <tr key={a.id} className="hover:bg-blue-50/40 transition">
                      <td className="py-3.5 px-4 font-bold text-[#167D9A] font-mono">
                        {a.allotment_reference}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-gray-700">
                        {a.airline_name || 'Allotment Partner'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-purple-100 text-purple-800">
                          {a.allotment_type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-xs">
                        {a.origin_station_code} → {a.destination_station_code}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <div className="font-semibold text-gray-800">
                          {a.utilised_weight_kg?.toLocaleString()} / {a.allocated_weight_kg?.toLocaleString()} kg ({utilPct}%)
                        </div>
                        <div className="w-28 bg-gray-200 rounded-full h-1.5 mt-1 overflow-hidden">
                          <div
                            className="bg-[#167D9A] h-1.5 rounded-full"
                            style={{ width: `${Math.min(Number(utilPct), 100)}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-600 font-mono">
                        {a.utilised_volume_cbm} / {a.allocated_volume_cbm} m³
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono font-bold text-emerald-700">
                        ${a.rate_per_kg} / kg {a.currency}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-500 font-mono">
                        {a.valid_from} to {a.valid_to}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          {a.is_active ? 'ACTIVE' : 'EXPIRED'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
export default AircargoFlightSchedulesPage;

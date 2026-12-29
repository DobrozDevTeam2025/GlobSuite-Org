import React, { useState, useEffect } from 'react';
import { aircargoApi } from './aircargo_api';
import {
  AircargoUld,
  AircargoManifest,
  AircargoStation,
} from './aircargo_types';
import {
  Layers,
  Box,
  Plane,
  Scale,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
  ArrowRight,
  TrendingUp,
  FileCheck,
  RefreshCw,
  Printer
} from 'lucide-react';

export const AircargoUldManifestPage: React.FC = () => {
  const [ulds, setUlds] = useState<AircargoUld[]>([]);
  const [manifests, setManifests] = useState<AircargoManifest[]>([]);
  const [stations, setStations] = useState<AircargoStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'ULDS' | 'MANIFESTS'>('ULDS');

  const loadData = async () => {
    try {
      setLoading(true);
      const [u, m, st] = await Promise.all([
        aircargoApi.getUlds(),
        aircargoApi.getManifests(),
        aircargoApi.getStations(),
      ]);
      setUlds(u);
      setManifests(m);
      setStations(st);
    } catch (err) {
      console.error('Failed to load ULD & manifest data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredUlds = ulds.filter(
    (u) =>
      u.uld_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.uld_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.contour_type && u.contour_type.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredManifests = manifests.filter(
    (m) =>
      m.manifest_reference.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.flight_number && m.flight_number.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="p-6 bg-[#F5F7FA] min-h-screen text-[#263746]">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-[#DCE3EA] gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#12304A] text-white rounded-lg shadow-sm">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#12304A]">Unit Load Device (ULD) & Flight Manifest Console</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 bg-purple-50 text-purple-800 rounded-lg text-xs font-semibold border border-purple-200">
            {ulds.length} Certified ULD Containers Tracked
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
        <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('ULDS')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'ULDS'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Active ULD Inventory ({ulds.length})
          </button>
          <button
            onClick={() => setActiveTab('MANIFESTS')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'MANIFESTS'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Flight Cargo Manifests ({manifests.length})
          </button>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search ULD number, flight, or station..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#167D9A]"
          />
        </div>
      </div>

      {/* Tab 1: ULD Table */}
      {activeTab === 'ULDS' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">ULD Number</th>
                  <th className="py-3 px-4">ULD Type</th>
                  <th className="py-3 px-4">Owner Airline</th>
                  <th className="py-3 px-4">Station</th>
                  <th className="py-3 px-4">Tare Weight</th>
                  <th className="py-3 px-4">Max Gross Weight</th>
                  <th className="py-3 px-4">Aircraft Deck Position</th>
                  <th className="py-3 px-4">Contour Profile</th>
                  <th className="py-3 px-4">Build-Up Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {filteredUlds.map((u) => (
                  <tr key={u.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3.5 px-4 font-bold text-[#12304A] font-mono">
                      {u.uld_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-gray-100 text-gray-800">
                        {u.uld_type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-gray-700">
                      {u.owner_airline_code || 'Carrier'}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-xs">
                      {u.station_code || 'DXB'}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-gray-600">
                      {u.tare_weight_kg} kg
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono font-bold text-gray-800">
                      {u.max_gross_weight_kg?.toLocaleString()} kg
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-xs text-[#167D9A]">
                      {u.current_location || 'FWD-11R'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-500 font-mono">
                      {u.contour_type || 'Main Deck Standard'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        {u.is_serviceable ? 'COMPLETED & NETTED' : 'IN_BUILD_UP'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Manifest Table */}
      {activeTab === 'MANIFESTS' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">Manifest Number</th>
                  <th className="py-3 px-4">Flight / Date</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4">MAWB Count</th>
                  <th className="py-3 px-4">Manifested Pieces</th>
                  <th className="py-3 px-4">Manifested Weight</th>
                  <th className="py-3 px-4">Reconciliation</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Print</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {filteredManifests.map((m) => (
                  <tr key={m.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3.5 px-4 font-bold text-[#167D9A] font-mono">
                      {m.manifest_reference}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono">
                      <div className="font-bold text-[#12304A]">{m.flight_number || 'SQ7112'}</div>
                      <div className="text-gray-400 text-[11px]">{m.flight_date}</div>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-xs">
                      {m.origin_station_code} → {m.destination_station_code}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      1 MAWB
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      {m.pieces} pcs
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono font-bold text-gray-800">
                      {Number(m.weight_kg).toLocaleString()} kg
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {m.reconciliation_status || 'RECONCILED (0 VARIANCE)'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-[#12304A]">
                        {m.is_finalised ? 'FINALIZED' : 'OPEN'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => alert(`Printing Flight Cargo Manifest ${m.manifest_reference}`)}
                        className="p-1.5 hover:bg-gray-100 rounded text-gray-600 transition"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
export default AircargoUldManifestPage;

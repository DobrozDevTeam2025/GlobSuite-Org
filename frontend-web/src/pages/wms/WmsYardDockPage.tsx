import React, { useEffect, useState } from 'react';
import {
  Truck,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Plus,
  ArrowRight,
  Layers,
  X,
  Check,
  Calendar
} from 'lucide-react';
import { wmsApi } from './wms_api';
import { WmsDock, WmsWarehouse } from './wms_types';

export const WmsYardDockPage: React.FC = () => {
  const [docks, setDocks] = useState<WmsDock[]>([]);
  const [warehouses, setWarehouses] = useState<WmsWarehouse[]>([]);
  const [loading, setLoading] = useState(true);

  // Simulated Yard Gate Visits for high-fidelity interactive experience
  const [gateVisits, setGateVisits] = useState([
    {
      id: 1,
      visit_number: 'GV-2026-0081',
      vehicle_plate: 'HH-LG-8891',
      driver_name: 'Klaus Weber',
      carrier: 'Hapag-Lloyd Logistics',
      container_number: 'HLXU-891029-4',
      visit_type: 'INBOUND_DELIVERY',
      dock_number: 'DOCK-01',
      status: 'AT_DOCK',
      check_in_time: '2026-11-25 08:30'
    },
    {
      id: 2,
      visit_number: 'GV-2026-0082',
      vehicle_plate: 'FR-TL-4019',
      driver_name: 'Jean Moreau',
      carrier: 'DHL Express Global',
      container_number: 'DHLU-440182-1',
      visit_type: 'OUTBOUND_COLLECTION',
      dock_number: 'DOCK-03',
      status: 'AT_GATE',
      check_in_time: '2026-11-25 09:15'
    },
    {
      id: 3,
      visit_number: 'GV-2026-0083',
      vehicle_plate: 'NL-DS-2091',
      driver_name: 'Wouter de Vries',
      carrier: 'DSV Road Transport',
      container_number: 'DSVU-192084-7',
      visit_type: 'TRAILER_STORAGE',
      dock_number: 'YARD-SLOT-04',
      status: 'IN_YARD',
      check_in_time: '2026-11-25 07:45'
    }
  ]);

  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [newVisitData, setNewVisitData] = useState({
    vehicle_plate: '',
    driver_name: '',
    carrier: '',
    container_number: '',
    visit_type: 'INBOUND_DELIVERY',
    dock_number: 'DOCK-02'
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [dckList, whList] = await Promise.all([
        wmsApi.getDocks(),
        wmsApi.getWarehouses()
      ]);
      setDocks(dckList);
      setWarehouses(whList);
    } catch (err) {
      console.error('Failed to load docks', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleDock = (dockId: number) => {
    setDocks(prev =>
      prev.map(d => {
        if (d.id === dockId) {
          const nextStatus = d.status === 'AVAILABLE' ? 'OCCUPIED' : 'AVAILABLE';
          return { ...d, status: nextStatus };
        }
        return d;
      })
    );
  };

  const handleCreateCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    const newEntry = {
      id: Date.now(),
      visit_number: `GV-2026-00${gateVisits.length + 84}`,
      vehicle_plate: newVisitData.vehicle_plate || 'DE-TR-9901',
      driver_name: newVisitData.driver_name || 'Hans Mueller',
      carrier: newVisitData.carrier || 'Kuehne+Nagel',
      container_number: newVisitData.container_number || 'KNU-109283-0',
      visit_type: newVisitData.visit_type,
      dock_number: newVisitData.dock_number,
      status: 'AT_GATE',
      check_in_time: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    setGateVisits([newEntry, ...gateVisits]);
    setShowCheckInModal(false);
    setNewVisitData({
      vehicle_plate: '',
      driver_name: '',
      carrier: '',
      container_number: '',
      visit_type: 'INBOUND_DELIVERY',
      dock_number: 'DOCK-02'
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0F9D8A] flex items-center justify-center text-white font-bold">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#172B4D]">Yard & Dock Door Management System</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-[#5B6B7A] hover:text-[#172B4D] border border-[#D9E1E8] rounded-lg hover:bg-slate-50 transition-colors"
            title="Refresh Docks"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setShowCheckInModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#2563EB] text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Gate Truck Check-In
          </button>
        </div>
      </div>

      {/* Dock Doors Visual Interactive Board */}
      <div className="bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#172B4D]">Facility Dock Doors Grid</h2>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#16803C]" /> Available</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" /> Occupied</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#B7791F]" /> Reserved</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#C0392B]" /> Maintenance</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {(docks.length > 0 ? docks : [
            { id: 1, dock_number: 'DOCK-01', dock_type: 'INBOUND', status: 'OCCUPIED' },
            { id: 2, dock_number: 'DOCK-02', dock_type: 'INBOUND_COLD', status: 'AVAILABLE' },
            { id: 3, dock_number: 'DOCK-03', dock_type: 'OUTBOUND', status: 'OCCUPIED' },
            { id: 4, dock_number: 'DOCK-04', dock_type: 'CROSS_DOCK', status: 'AVAILABLE' }
          ]).map((dock) => (
            <div
              key={dock.id}
              onClick={() => handleToggleDock(dock.id)}
              className={`p-4 rounded-xl border-2 transition-all cursor-pointer select-none ${
                dock.status === 'AVAILABLE'
                  ? 'border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50'
                  : dock.status === 'OCCUPIED'
                  ? 'border-blue-400 bg-blue-50/40 hover:bg-blue-50'
                  : 'border-amber-300 bg-amber-50/40 hover:bg-amber-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-base text-[#172B4D]">{dock.dock_number}</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    dock.status === 'AVAILABLE'
                      ? 'bg-emerald-100 text-[#16803C] border-emerald-300'
                      : 'bg-blue-100 text-[#2563EB] border-blue-300'
                  }`}
                >
                  {dock.status}
                </span>
              </div>
              <div className="mt-3 text-xs font-medium text-[#5B6B7A]">
                Type: <span className="text-[#172B4D] font-bold">{dock.dock_type}</span>
              </div>
              <div className="mt-2 text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-200">
                <span>{dock.status === 'OCCUPIED' ? 'Unloading Trailer' : 'Ready for Inbound'}</span>
                <span className="text-[10px] text-[#2563EB] font-bold">Toggle Status</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Yard Gate Visits Registry */}
      <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#D9E1E8] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#172B4D]">Live Yard Gate Visits & Turnaround</h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-[#2563EB] rounded-full border border-blue-200">
            {gateVisits.length} Vehicles On-Site
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6F8] text-[#5B6B7A] text-xs font-semibold border-b border-[#D9E1E8]">
              <tr>
                <th className="py-3 px-4">Visit #</th>
                <th className="py-3 px-4">Vehicle Plate & Trailer</th>
                <th className="py-3 px-4">Driver & Carrier</th>
                <th className="py-3 px-4">Visit Type</th>
                <th className="py-3 px-4">Assigned Location</th>
                <th className="py-3 px-4">Check-In Time</th>
                <th className="py-3 px-4">Gate Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1E8]">
              {gateVisits.map((visit) => (
                <tr key={visit.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 font-mono font-semibold text-[#2563EB]">
                    {visit.visit_number}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono">
                    <div className="font-bold text-[#172B4D]">{visit.vehicle_plate}</div>
                    <div className="text-[#5B6B7A]">{visit.container_number}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#172B4D]">
                    <div className="font-semibold">{visit.driver_name}</div>
                    <div className="text-[#5B6B7A]">{visit.carrier}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-[#172B4D] border border-slate-300">
                      {visit.visit_type}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs font-bold text-[#123456]">
                    {visit.dock_number}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#5B6B7A]">
                    {visit.check_in_time}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-medium border ${
                        visit.status === 'AT_DOCK'
                          ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                          : 'bg-amber-50 text-[#B7791F] border-amber-200'
                      }`}
                    >
                      {visit.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => {
                        setGateVisits(gateVisits.filter(v => v.id !== visit.id));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-[#172B4D] rounded-lg text-xs font-medium transition-colors"
                    >
                      Depart Gate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Gate Check-In Modal */}
      {showCheckInModal && (
        <div className="wms-modal-backdrop fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="wms-modal-dialog bg-white rounded-xl border border-[#D9E1E8] shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9E1E8]">
              <h3 className="text-lg font-bold text-[#172B4D]">Security Gate Truck Check-In</h3>
              <button
                onClick={() => setShowCheckInModal(false)}
                className="p-1 rounded-lg text-[#5B6B7A] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCheckIn} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Vehicle License Plate</label>
                  <input
                    type="text"
                    placeholder="e.g. DE-TR-9901"
                    value={newVisitData.vehicle_plate}
                    onChange={(e) => setNewVisitData({ ...newVisitData, vehicle_plate: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Driver Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Hans Mueller"
                    value={newVisitData.driver_name}
                    onChange={(e) => setNewVisitData({ ...newVisitData, driver_name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Carrier Company</label>
                  <input
                    type="text"
                    placeholder="e.g. Kuehne+Nagel"
                    value={newVisitData.carrier}
                    onChange={(e) => setNewVisitData({ ...newVisitData, carrier: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Container / Trailer #</label>
                  <input
                    type="text"
                    placeholder="e.g. KNU-109283-0"
                    value={newVisitData.container_number}
                    onChange={(e) => setNewVisitData({ ...newVisitData, container_number: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Visit Type</label>
                  <select
                    value={newVisitData.visit_type}
                    onChange={(e) => setNewVisitData({ ...newVisitData, visit_type: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                  >
                    <option value="INBOUND_DELIVERY">Inbound Delivery</option>
                    <option value="OUTBOUND_COLLECTION">Outbound Collection</option>
                    <option value="TRAILER_STORAGE">Trailer Drop & Storage</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Assigned Dock Door</label>
                  <select
                    value={newVisitData.dock_number}
                    onChange={(e) => setNewVisitData({ ...newVisitData, dock_number: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                  >
                    <option value="DOCK-01">DOCK-01 (Inbound)</option>
                    <option value="DOCK-02">DOCK-02 (Cold Inbound)</option>
                    <option value="DOCK-03">DOCK-03 (Outbound)</option>
                    <option value="DOCK-04">DOCK-04 (Cross-Dock)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D9E1E8]">
                <button
                  type="button"
                  onClick={() => setShowCheckInModal(false)}
                  className="px-4 py-2 border border-[#D9E1E8] text-[#5B6B7A] rounded-lg text-sm font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-5 py-2 bg-[#2563EB] hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  Grant Gate Entry Pass
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


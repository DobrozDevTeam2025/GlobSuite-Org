import React, { useState, useEffect } from 'react';
import { aircargoApi } from './aircargo_api';
import {
  AircargoCustomsDeclaration,
  AircargoDeliveryPod,
  AircargoStation,
} from './aircargo_types';
import {
  Warehouse,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Search,
  Filter,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Truck,
  Building2,
  Clock
} from 'lucide-react';

export const AircargoImportBreakdownPage: React.FC = () => {
  const [customs, setCustoms] = useState<AircargoCustomsDeclaration[]>([]);
  const [pods, setPods] = useState<AircargoDeliveryPod[]>([]);
  const [stations, setStations] = useState<AircargoStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'CUSTOMS' | 'DELIVERY_POD'>('CUSTOMS');

  // New Customs Declaration Modal State
  const [showCustomsModal, setShowCustomsModal] = useState(false);
  const [newCustoms, setNewCustoms] = useState({
    declaration_reference: `CUS-DEC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    direction: 'IMPORT',
    customs_regime: 'DUTY_PAID_HOME_USE',
    entry_number: `ENTRY-${Math.floor(100000 + Math.random() * 900000)}`,
    duty_amount: 1450.00,
    tax_amount: 725.00,
    currency: 'USD',
    clearance_status: 'RELEASED',
    customs_station: 1,
  });

  // New ePOD Modal State
  const [showPodModal, setShowPodModal] = useState(false);
  const [newPod, setNewPod] = useState({
    consignee_name: 'Apex Global Micro-Systems UAE LLC',
    delivered_pieces: 60,
    delivered_weight_kg: 3100,
    receiver_name: 'Tariq Al-Mansoor',
    receiver_id_type: 'EMIRATES_ID',
    receiver_id_number: '784-1985-1234567-1',
    signature_captured: true,
    has_exceptions: false,
    hawb: 1,
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [c, p, st] = await Promise.all([
        aircargoApi.getCustomsDeclarations(),
        aircargoApi.getDeliveryPods(),
        aircargoApi.getStations(),
      ]);
      setCustoms(c);
      setPods(p);
      setStations(st);
    } catch (err) {
      console.error('Failed to load import/customs/pod data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCustoms = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await aircargoApi.createCustomsDeclaration(newCustoms as any);
      setShowCustomsModal(false);
      loadData();
    } catch (err) {
      console.error('Failed to create customs entry:', err);
    }
  };

  const handleCreatePod = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await aircargoApi.createDeliveryPod(newPod as any);
      setShowPodModal(false);
      loadData();
    } catch (err) {
      console.error('Failed to create delivery POD:', err);
    }
  };

  return (
    <div className="p-6 bg-[#F5F7FA] min-h-screen text-[#263746]">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-[#DCE3EA] gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#12304A] text-white rounded-lg shadow-sm">
              <Warehouse className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#12304A]">Import Breakdown, Customs & ePOD Delivery</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCustomsModal(true)}
            className="flex items-center gap-2 bg-white border border-[#167D9A] text-[#167D9A] hover:bg-cyan-50 px-4 py-2 rounded-lg text-sm font-semibold transition shadow-sm"
          >
            <ShieldCheck className="w-4 h-4" />
            New Customs Entry
          </button>
          <button
            onClick={() => setShowPodModal(true)}
            className="flex items-center gap-2 bg-[#12304A] hover:bg-[#1b4366] text-white px-4 py-2 rounded-lg text-sm font-semibold transition shadow-sm"
          >
            <Truck className="w-4 h-4" />
            Record ePOD Delivery
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
        <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('CUSTOMS')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'CUSTOMS'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Customs Declarations & Clearance ({customs.length})
          </button>
          <button
            onClick={() => setActiveTab('DELIVERY_POD')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'DELIVERY_POD'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Airport-to-Door Delivery & ePOD ({pods.length})
          </button>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search entry number, declaration, or consignee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#167D9A]"
          />
        </div>
      </div>

      {/* Tab 1: Customs Declarations */}
      {activeTab === 'CUSTOMS' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          {customs.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <ShieldCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="font-semibold text-gray-700">No Customs Declarations logged yet.</p>
              <p className="text-xs text-gray-400 mt-1">Click "New Customs Entry" above to record a customs release milestone.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                  <tr>
                    <th className="py-3 px-4">Declaration Ref</th>
                    <th className="py-3 px-4">Direction / Regime</th>
                    <th className="py-3 px-4">Customs Station</th>
                    <th className="py-3 px-4">Entry Number</th>
                    <th className="py-3 px-4">Duty & Taxes</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3EA]">
                  {customs.map((c) => (
                    <tr key={c.id} className="hover:bg-blue-50/40 transition">
                      <td className="py-3.5 px-4 font-bold text-[#12304A] font-mono">
                        {c.declaration_reference}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <div className="font-semibold text-gray-800">{c.direction}</div>
                        <div className="text-[11px] text-gray-400">{c.customs_regime}</div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-xs">
                        {c.customs_station_code || 'DXB'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#167D9A]">
                        {c.entry_number}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono">
                        Duty: ${c.duty_amount} | Tax: ${c.tax_amount}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          {c.clearance_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Delivery & ePOD */}
      {activeTab === 'DELIVERY_POD' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          {pods.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <Truck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="font-semibold text-gray-700">No Delivery Receipts recorded yet.</p>
              <p className="text-xs text-gray-400 mt-1">Click "Record ePOD Delivery" to log electronic Proof of Delivery with signature.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                  <tr>
                    <th className="py-3 px-4">Consignee Name</th>
                    <th className="py-3 px-4">Delivered Pcs / Weight</th>
                    <th className="py-3 px-4">Receiver Name</th>
                    <th className="py-3 px-4">Receiver ID</th>
                    <th className="py-3 px-4">Delivery Time</th>
                    <th className="py-3 px-4">Signature Status</th>
                    <th className="py-3 px-4">Exceptions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3EA]">
                  {pods.map((p) => (
                    <tr key={p.id} className="hover:bg-blue-50/40 transition">
                      <td className="py-3.5 px-4 font-bold text-[#12304A]">
                        {p.consignee_name}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {p.delivered_pieces} pcs / {p.delivered_weight_kg} kg
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-gray-800">
                        {p.receiver_name}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-gray-600">
                        {p.receiver_id_type}: {p.receiver_id_number}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-gray-500">
                        {new Date(p.delivery_time).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1 w-max">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Digitally Signed
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {p.has_exceptions ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800">
                            Exception Logged
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-700">
                            Clean POD
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* New Customs Modal */}
      {showCustomsModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateCustoms} className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-[#DCE3EA]">
            <div className="flex justify-between items-center pb-4 border-b border-[#DCE3EA]">
              <h3 className="font-bold text-lg text-[#12304A]">Record Customs Entry</h3>
              <button
                type="button"
                onClick={() => setShowCustomsModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                &times;
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-5 text-xs">
              <div className="col-span-2">
                <label className="font-semibold text-gray-600">Declaration Reference</label>
                <input
                  type="text"
                  value={newCustoms.declaration_reference}
                  onChange={(e) => setNewCustoms({ ...newCustoms, declaration_reference: e.target.value })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50 font-mono font-bold"
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-gray-600">Direction</label>
                <select
                  value={newCustoms.direction}
                  onChange={(e) => setNewCustoms({ ...newCustoms, direction: e.target.value })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                >
                  <option value="IMPORT">IMPORT</option>
                  <option value="EXPORT">EXPORT</option>
                  <option value="TRANSIT">TRANSIT</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-gray-600">Customs Regime</label>
                <input
                  type="text"
                  value={newCustoms.customs_regime}
                  onChange={(e) => setNewCustoms({ ...newCustoms, customs_regime: e.target.value })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                />
              </div>
              <div>
                <label className="font-semibold text-gray-600">Entry Number</label>
                <input
                  type="text"
                  value={newCustoms.entry_number}
                  onChange={(e) => setNewCustoms({ ...newCustoms, entry_number: e.target.value })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50 font-mono"
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-gray-600">Clearance Status</label>
                <select
                  value={newCustoms.clearance_status}
                  onChange={(e) => setNewCustoms({ ...newCustoms, clearance_status: e.target.value })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                >
                  <option value="RELEASED">RELEASED (Clean Release)</option>
                  <option value="DOCUMENT_SUBMITTED">DOCUMENT_SUBMITTED</option>
                  <option value="QUERY_HOLD">QUERY_HOLD</option>
                  <option value="PHYSICAL_INSPECTION">PHYSICAL_INSPECTION</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-[#DCE3EA]">
              <button
                type="button"
                onClick={() => setShowCustomsModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#12304A] hover:bg-[#1b4366] text-white rounded-lg text-xs font-semibold transition"
              >
                Save Customs Entry
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New ePOD Modal */}
      {showPodModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreatePod} className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-[#DCE3EA]">
            <div className="flex justify-between items-center pb-4 border-b border-[#DCE3EA]">
              <h3 className="font-bold text-lg text-[#12304A]">Record Proof of Delivery (ePOD)</h3>
              <button
                type="button"
                onClick={() => setShowPodModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                &times;
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-5 text-xs">
              <div className="col-span-2">
                <label className="font-semibold text-gray-600">Consignee Name</label>
                <input
                  type="text"
                  value={newPod.consignee_name}
                  onChange={(e) => setNewPod({ ...newPod, consignee_name: e.target.value })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-gray-600">Receiver Name</label>
                <input
                  type="text"
                  value={newPod.receiver_name}
                  onChange={(e) => setNewPod({ ...newPod, receiver_name: e.target.value })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-gray-600">Receiver ID Number</label>
                <input
                  type="text"
                  value={newPod.receiver_id_number}
                  onChange={(e) => setNewPod({ ...newPod, receiver_id_number: e.target.value })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50 font-mono"
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-gray-600">Delivered Pieces</label>
                <input
                  type="number"
                  value={newPod.delivered_pieces}
                  onChange={(e) => setNewPod({ ...newPod, delivered_pieces: Number(e.target.value) })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50 font-mono"
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-gray-600">Delivered Weight (kg)</label>
                <input
                  type="number"
                  value={newPod.delivered_weight_kg}
                  onChange={(e) => setNewPod({ ...newPod, delivered_weight_kg: Number(e.target.value) })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50 font-mono"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-[#DCE3EA]">
              <button
                type="button"
                onClick={() => setShowPodModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#12304A] hover:bg-[#1b4366] text-white rounded-lg text-xs font-semibold transition"
              >
                Confirm ePOD
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
export default AircargoImportBreakdownPage;

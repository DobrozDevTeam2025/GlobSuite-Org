import React, { useState, useEffect } from 'react';
import {
  Package,
  Layers,
  Search,
  Filter,
  Plus,
  ArrowRight,
  MapPin,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Ship,
  Plane,
  Truck,
  Building2,
  DollarSign,
  FileText,
  Clock,
  X
} from 'lucide-react';
import { fourplApi } from './fourpl_api';
import {
  FourplShipment,
  FourplPartner,
} from './fourpl_types';

export const FourplShipmentsPage: React.FC = () => {
  const [shipments, setShipments] = useState<FourplShipment[]>([]);
  const [partners, setPartners] = useState<FourplPartner[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedMode, setSelectedMode] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedShipment, setSelectedShipment] = useState<FourplShipment | null>(null);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);

  // Form state
  const [formNumber, setFormNumber] = useState(`4PL-SHP-2026-000${Math.floor(Math.random() * 90 + 10)}`);
  const [formServiceType, setFormServiceType] = useState('4PL_ORCHESTRATION');
  const [formCustomer, setFormCustomer] = useState<number | ''>('');
  const [formMode, setFormMode] = useState('MULTIMODAL');
  const [formOrigin, setFormOrigin] = useState('Frankfurt Central Cargo City');
  const [formDestination, setFormDestination] = useState('Chicago O Hare Logistics Center');
  const [formCommodity, setFormCommodity] = useState('Precision Medical Equipment');
  const [formWeight, setFormWeight] = useState('4500.00');
  const [formBudgetCost, setFormBudgetCost] = useState('18500.00');

  const loadData = async () => {
    setLoading(true);
    try {
      const [shps, pts] = await Promise.all([
        fourplApi.getShipments(),
        fourplApi.getPartners(),
      ]);
      setShipments(shps);
      setPartners(pts);
      if (pts.length > 0 && formCustomer === '') {
        const client = pts.find(p => p.partner_type === 'CLIENT_4PL') || pts[0];
        setFormCustomer(client.id);
      }
    } catch (err) {
      console.error('Failed to load shipments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCustomer) return;
    try {
      const newShp = await fourplApi.createShipment({
        shipment_number: formNumber,
        service_type: formServiceType as any,
        customer: Number(formCustomer),
        mode: formMode as any,
        origin_country: 'Germany',
        origin_location: formOrigin,
        destination_country: 'United States',
        destination_location: formDestination,
        cargo_ready_date: new Date().toISOString().split('T')[0],
        target_delivery_date: new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
        incoterms: 'DAP',
        commodity_summary: formCommodity,
        total_packages: 12,
        total_gross_weight_kg: formWeight,
        total_volume_cbm: '14.500',
        status: 'PLANNED',
        budgeted_cost_usd: formBudgetCost,
        actual_cost_usd: formBudgetCost,
        client_billed_usd: (parseFloat(formBudgetCost) * 1.15).toFixed(2),
        net_margin_usd: (parseFloat(formBudgetCost) * 0.15).toFixed(2),
      });
      setShowCreateModal(false);
      loadData();
    } catch (err) {
      console.error('Failed to create shipment:', err);
    }
  };

  const filteredShipments = shipments.filter((shp) => {
    const matchesSearch =
      shp.shipment_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shp.commodity_summary.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (shp.customer_name && shp.customer_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      shp.origin_location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shp.destination_location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesMode = selectedMode === 'ALL' || shp.mode === selectedMode;
    const matchesStatus = selectedStatus === 'ALL' || shp.status === selectedStatus;
    return matchesSearch && matchesMode && matchesStatus;
  });

  return (
    <div className="p-6 bg-[#F4F6F8] min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-[#D9E1E8] mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-white bg-[#123456] rounded">
              3PL / 4PL Logistics Management Platform
            </span>
            <span className="text-xs text-gray-500 font-medium">Master Freight Execution Board</span>
          </div>
          <h1 className="text-2xl font-bold text-[#123456] mt-1.5 flex items-center gap-2">
            <Package className="w-7 h-7 text-[#2563EB]" />
            Shipment Execution & Orchestration Orders
          </h1>
        </div>
        <div className="flex items-center gap-3 mt-4 md:mt-0">
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded shadow-sm hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Logistics Order
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            placeholder="Search by shipment #, customer, route, or cargo description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-[#D9E1E8] rounded bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
            className="px-3 py-2 text-xs border border-[#D9E1E8] rounded bg-white text-gray-700 font-medium"
          >
            <option value="ALL">All Modes</option>
            <option value="MULTIMODAL">Multimodal</option>
            <option value="OCEAN">Ocean</option>
            <option value="AIR">Air</option>
            <option value="ROAD">Road</option>
          </select>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 text-xs border border-[#D9E1E8] rounded bg-white text-gray-700 font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="IN_TRANSIT">In Transit</option>
            <option value="DELIVERED">Delivered</option>
            <option value="EXCEPTION_HOLD">Exception Hold</option>
            <option value="PLANNED">Planned</option>
          </select>
        </div>
      </div>

      {/* Shipment Table */}
      <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F6F8] text-[#123456] uppercase font-semibold border-b border-[#D9E1E8]">
              <tr>
                <th className="p-3.5">Shipment #</th>
                <th className="p-3.5">Service Model</th>
                <th className="p-3.5">Customer / Shipper</th>
                <th className="p-3.5">Mode</th>
                <th className="p-3.5">Origin &bull; Destination</th>
                <th className="p-3.5">Commodity & Weight</th>
                <th className="p-3.5">Client Billed / Net Margin</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1E8]">
              {filteredShipments.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-gray-400">
                    No shipments match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredShipments.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="p-3.5 font-bold text-[#2563EB] flex items-center gap-2">
                      {s.shipment_number}
                      {s.is_at_risk && (
                        <span title="At-risk exception active" className="text-amber-500">
                          <AlertTriangle className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        s.service_type === '4PL_ORCHESTRATION'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-blue-100 text-[#123456]'
                      }`}>
                        {s.service_type === '4PL_ORCHESTRATION' ? '4PL Orchestration' : '3PL Direct'}
                      </span>
                    </td>
                    <td className="p-3.5 font-medium text-gray-900">{s.customer_name}</td>
                    <td className="p-3.5 font-semibold text-gray-700">{s.mode}</td>
                    <td className="p-3.5 max-w-[220px]">
                      <div className="truncate text-gray-900 font-medium">{s.origin_location}</div>
                      <div className="truncate text-gray-500 text-[11px]">&darr; {s.destination_location}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="truncate max-w-[180px] font-medium text-gray-800">{s.commodity_summary}</div>
                      <div className="text-gray-500 text-[11px]">{parseFloat(s.total_gross_weight_kg).toLocaleString()} kg</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-gray-900">${parseFloat(s.client_billed_usd).toLocaleString()}</div>
                      <div className="text-emerald-700 font-semibold text-[11px]">+${parseFloat(s.net_margin_usd).toLocaleString()} margin</div>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        s.status === 'DELIVERED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : s.status === 'IN_TRANSIT'
                          ? 'bg-blue-100 text-blue-800'
                          : s.status === 'EXCEPTION_HOLD'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {s.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => setSelectedShipment(s)}
                        className="px-2.5 py-1 text-xs font-semibold text-[#123456] bg-gray-100 rounded hover:bg-gray-200 transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Shipment Detail Modal */}
      {selectedShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl overflow-hidden border border-[#D9E1E8] animate-in fade-in">
            <div className="p-4 border-b border-[#D9E1E8] bg-[#123456] text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Package className="w-5 h-5 text-[#2563EB]" />
                  Shipment {selectedShipment.shipment_number}
                </h3>
                <p className="text-xs text-gray-300">
                  {selectedShipment.service_type.replace(/_/g, ' ')} &bull; Client: {selectedShipment.customer_name}
                </p>
              </div>
              <button
                onClick={() => setSelectedShipment(null)}
                className="text-gray-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              {/* Route Summary */}
              <div className="p-3.5 bg-gray-50 rounded border border-[#D9E1E8]">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                  Trade Corridor & Handover Points
                </span>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-gray-500 block text-[11px]">Origin Facility</span>
                    <span className="font-semibold text-[#123456]">{selectedShipment.origin_location} ({selectedShipment.origin_country})</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Destination Facility</span>
                    <span className="font-semibold text-[#123456]">{selectedShipment.destination_location} ({selectedShipment.destination_country})</span>
                  </div>
                </div>
              </div>

              {/* Financial & Margin Overview */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 bg-blue-50/50 rounded border border-blue-200">
                  <span className="text-[10px] text-gray-500 block">Benchmark Spend</span>
                  <span className="font-bold text-[#123456]">${parseFloat(selectedShipment.budgeted_cost_usd).toLocaleString()}</span>
                </div>
                <div className="p-3 bg-gray-50 rounded border border-gray-200">
                  <span className="text-[10px] text-gray-500 block">Actual 3PL Spend</span>
                  <span className="font-bold text-gray-800">${parseFloat(selectedShipment.actual_cost_usd).toLocaleString()}</span>
                </div>
                <div className="p-3 bg-emerald-50 rounded border border-emerald-200">
                  <span className="text-[10px] text-gray-500 block">Client Billed</span>
                  <span className="font-bold text-emerald-800">${parseFloat(selectedShipment.client_billed_usd).toLocaleString()}</span>
                </div>
                <div className="p-3 bg-teal-50 rounded border border-teal-200">
                  <span className="text-[10px] text-gray-500 block">4PL Net Margin</span>
                  <span className="font-bold text-[#0F9D8A]">+${parseFloat(selectedShipment.net_margin_usd).toLocaleString()}</span>
                </div>
              </div>

              {/* Cargo Specifications */}
              <div className="p-3.5 border border-[#D9E1E8] rounded">
                <h4 className="font-bold text-[#123456] mb-2">Cargo Specifications & Dangerous Goods Classification</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <span className="text-gray-500 block text-[11px]">Total Packages</span>
                    <span className="font-semibold text-gray-800">{selectedShipment.total_packages} units</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Gross Weight</span>
                    <span className="font-semibold text-gray-800">{parseFloat(selectedShipment.total_gross_weight_kg).toLocaleString()} kg</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[11px]">Temperature Controlled</span>
                    <span className="font-semibold text-gray-800">{selectedShipment.is_temperature_controlled ? selectedShipment.target_temperature_c : 'No (Ambient)'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#D9E1E8] bg-gray-50 flex justify-end">
              <button
                onClick={() => setSelectedShipment(null)}
                className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-[#D9E1E8] rounded hover:bg-gray-100"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Order Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-xl overflow-hidden border border-[#D9E1E8] animate-in fade-in">
            <div className="p-4 border-b border-[#D9E1E8] bg-[#123456] text-white flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#2563EB]" />
                Create Logistics Order
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="text-gray-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateShipment} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Shipment Reference</label>
                  <input
                    type="text"
                    value={formNumber}
                    onChange={(e) => setFormNumber(e.target.value)}
                    className="w-full p-2 border border-[#D9E1E8] rounded bg-gray-50/50"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Service Model</label>
                  <select
                    value={formServiceType}
                    onChange={(e) => setFormServiceType(e.target.value)}
                    className="w-full p-2 border border-[#D9E1E8] rounded bg-white"
                  >
                    <option value="4PL_ORCHESTRATION">4PL Orchestration</option>
                    <option value="3PL_EXECUTION">3PL Direct Execution</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Customer / Shipper</label>
                  <select
                    value={formCustomer}
                    onChange={(e) => setFormCustomer(Number(e.target.value))}
                    className="w-full p-2 border border-[#D9E1E8] rounded bg-white"
                    required
                  >
                    {partners.map(p => (
                      <option key={p.id} value={p.id}>{p.company_name} ({p.partner_type})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Transport Mode</label>
                  <select
                    value={formMode}
                    onChange={(e) => setFormMode(e.target.value)}
                    className="w-full p-2 border border-[#D9E1E8] rounded bg-white"
                  >
                    <option value="MULTIMODAL">Multimodal</option>
                    <option value="OCEAN">Ocean</option>
                    <option value="AIR">Air</option>
                    <option value="ROAD">Road</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Origin Location</label>
                  <input
                    type="text"
                    value={formOrigin}
                    onChange={(e) => setFormOrigin(e.target.value)}
                    className="w-full p-2 border border-[#D9E1E8] rounded"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Destination Location</label>
                  <input
                    type="text"
                    value={formDestination}
                    onChange={(e) => setFormDestination(e.target.value)}
                    className="w-full p-2 border border-[#D9E1E8] rounded"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Commodity Description</label>
                <input
                  type="text"
                  value={formCommodity}
                  onChange={(e) => setFormCommodity(e.target.value)}
                  className="w-full p-2 border border-[#D9E1E8] rounded"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Total Weight (kg)</label>
                  <input
                    type="number"
                    value={formWeight}
                    onChange={(e) => setFormWeight(e.target.value)}
                    className="w-full p-2 border border-[#D9E1E8] rounded"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-700 block mb-1">Target Budgeted Cost ($)</label>
                  <input
                    type="number"
                    value={formBudgetCost}
                    onChange={(e) => setFormBudgetCost(e.target.value)}
                    className="w-full p-2 border border-[#D9E1E8] rounded"
                    required
                  />
                </div>
              </div>

              <div className="p-4 border-t border-[#D9E1E8] bg-gray-50 flex justify-end gap-2 -mx-5 -mb-5 mt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-gray-600 bg-white border border-[#D9E1E8] rounded hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded hover:bg-blue-700"
                >
                  Confirm & Route Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FourplShipmentsPage;

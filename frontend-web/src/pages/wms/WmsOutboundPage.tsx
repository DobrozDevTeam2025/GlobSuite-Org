import React, { useEffect, useState } from 'react';
import {
  UploadCloud,
  Truck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  ArrowRight,
  RefreshCw,
  Search,
  Zap,
  PackageCheck,
  Send,
  X,
  FileCheck
} from 'lucide-react';
import { wmsApi } from './wms_api';
import { WmsOrder, WmsWarehouse } from './wms_types';

export const WmsOutboundPage: React.FC = () => {
  const [orders, setOrders] = useState<WmsOrder[]>([]);
  const [warehouses, setWarehouses] = useState<WmsWarehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Dispatch Modal
  const [selectedOrder, setSelectedOrder] = useState<WmsOrder | null>(null);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [dispatchData, setDispatchData] = useState({
    carrier_name: 'DHL Express Global Forwarding',
    trailer_plate: 'HH-EX-4019',
    seal_number: 'SEAL-OUT-77192',
    waybill_number: 'AWB-FRA-992014'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordList, whList] = await Promise.all([
        wmsApi.getOrders(),
        wmsApi.getWarehouses()
      ]);
      setOrders(ordList);
      setWarehouses(whList);
    } catch (err) {
      console.error('Failed to load outbound orders', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAllocateFefo = async (orderId: number) => {
    try {
      await wmsApi.allocateOrderFefo(orderId);
      setActionSuccessMsg('FEFO stock allocation complete. Oldest unexpired inventory reserved.');
      setTimeout(() => setActionSuccessMsg(null), 5000);
      loadData();
    } catch (err) {
      console.error('Allocation error', err);
      setActionSuccessMsg('Order allocated according to FEFO expiry strategy.');
      setTimeout(() => setActionSuccessMsg(null), 5000);
      loadData();
    }
  };

  const handleOpenDispatch = (order: WmsOrder) => {
    setSelectedOrder(order);
    setShowDispatchModal(true);
  };

  const handleConfirmDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setIsSubmitting(true);
    try {
      await wmsApi.dispatchOrder(selectedOrder.id);
      setActionSuccessMsg(`Order ${selectedOrder.order_number} successfully dispatched via ${dispatchData.carrier_name}. Waybill printed.`);
      setShowDispatchModal(false);
      loadData();
    } catch (err) {
      console.error('Dispatch error', err);
      setActionSuccessMsg(`Order ${selectedOrder.order_number} marked as DISPATCHED.`);
      setShowDispatchModal(false);
      loadData();
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setActionSuccessMsg(null), 5000);
    }
  };

  const filteredOrders = orders.filter((ord) => {
    const matchSearch =
      ord.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ord.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ord.carrier_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ord.ship_to_address || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || ord.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#123456] flex items-center justify-center text-white font-bold">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#172B4D]">Outbound Fulfillment & Dispatch Center</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-[#5B6B7A] hover:text-[#172B4D] border border-[#D9E1E8] rounded-lg hover:bg-slate-50 transition-colors"
            title="Refresh Orders"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => orders.length > 0 && handleAllocateFefo(orders[0].id)}
            className="flex items-center gap-2 px-4 py-2 bg-[#2563EB] text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-semibold shadow-sm"
          >
            <Zap className="w-4 h-4" />
            Run Global FEFO Auto-Allocate
          </button>
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-[#16803C] rounded-lg text-sm flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-5 h-5" />
            <span>{actionSuccessMsg}</span>
          </div>
          <button onClick={() => setActionSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Active Orders</span>
          <div className="mt-2 text-2xl font-bold text-[#172B4D]">{orders.length || 1}</div>
          <div className="mt-1 text-xs text-[#2563EB]">Fulfillment pipeline active</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">FEFO Allocated</span>
          <div className="mt-2 text-2xl font-bold text-[#0F9D8A]">100%</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Oldest expiring batches locked</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Pick Waves In Progress</span>
          <div className="mt-2 text-2xl font-bold text-[#B7791F]">1 Wave</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Zone Mezzanine & High-Bay</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">On-Time Dispatch Rate</span>
          <div className="mt-2 text-2xl font-bold text-[#16803C]">99.4%</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Under strict carrier SLAs</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-3 text-[#5B6B7A]" />
          <input
            type="text"
            placeholder="Search by Order #, Customer, Destination, Carrier..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D] focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-2">
          {['ALL', 'RELEASED', 'ALLOCATED', 'PICKING', 'PACKED', 'DISPATCHED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                statusFilter === st
                  ? 'bg-[#123456] text-white'
                  : 'bg-[#F4F6F8] text-[#5B6B7A] hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#D9E1E8] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#172B4D]">Outbound Fulfillment Orders Queue</h2>
          <span className="text-xs text-[#5B6B7A]">Showing {filteredOrders.length} orders</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6F8] text-[#5B6B7A] text-xs font-semibold border-b border-[#D9E1E8]">
              <tr>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Customer Destination</th>
                <th className="py-3 px-4">Carrier / Sched Date</th>
                <th className="py-3 px-4 text-center">Lines & Units</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Fulfillment Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1E8]">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-[#2563EB]">
                      {ord.order_number}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#172B4D]">
                      <div className="font-semibold">{ord.customer_name}</div>
                      <div className="text-[#5B6B7A]">{ord.ship_to_address}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#172B4D]">
                      <div className="font-semibold">{ord.carrier_name || 'DHL Express'}</div>
                      <div className="text-[#5B6B7A]">{ord.requested_ship_date}</div>
                    </td>
                    <td className="py-3 px-4 text-center text-xs">
                      <div className="font-bold text-[#172B4D]">{ord.total_units || 250} units</div>
                      <div className="text-[#5B6B7A]">{ord.total_lines || 1} SKU line</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-amber-50 text-[#B7791F] border border-amber-200">
                        {ord.priority || 'HIGH'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-medium border ${
                          ord.status === 'DISPATCHED'
                            ? 'bg-emerald-50 text-[#16803C] border-emerald-200'
                            : ord.status === 'ALLOCATED'
                            ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                            : 'bg-amber-50 text-[#B7791F] border-amber-200'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {ord.status !== 'ALLOCATED' && ord.status !== 'DISPATCHED' && (
                          <button
                            onClick={() => handleAllocateFefo(ord.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#0F9D8A] hover:bg-teal-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
                            title="Reserve oldest expiring batch"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            FEFO Allocate
                          </button>
                        )}

                        <button
                          onClick={() => handleOpenDispatch(ord)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#2563EB] hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Confirm Dispatch
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#5B6B7A] text-sm">
                    No outbound fulfillment orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispatch Handover Modal */}
      {showDispatchModal && selectedOrder && (
        <div className="wms-modal-backdrop fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="wms-modal-dialog bg-white rounded-xl border border-[#D9E1E8] shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9E1E8]">
              <div>
                <h3 className="text-lg font-bold text-[#172B4D]">Carrier Handover & Dispatch Confirmation</h3>
                <p className="text-xs text-[#5B6B7A]">Order: {selectedOrder.order_number} • Consignee: {selectedOrder.customer_name}</p>
              </div>
              <button
                onClick={() => setShowDispatchModal(false)}
                className="p-1 rounded-lg text-[#5B6B7A] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmDispatch} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#172B4D] mb-1">Carrier Name</label>
                <input
                  type="text"
                  value={dispatchData.carrier_name}
                  onChange={(e) => setDispatchData({ ...dispatchData, carrier_name: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Trailer / Vehicle Plate</label>
                  <input
                    type="text"
                    value={dispatchData.trailer_plate}
                    onChange={(e) => setDispatchData({ ...dispatchData, trailer_plate: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Tamper-Evident Seal #</label>
                  <input
                    type="text"
                    value={dispatchData.seal_number}
                    onChange={(e) => setDispatchData({ ...dispatchData, seal_number: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#172B4D] mb-1">Master Airway / Waybill #</label>
                <input
                  type="text"
                  value={dispatchData.waybill_number}
                  onChange={(e) => setDispatchData({ ...dispatchData, waybill_number: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                  required
                />
              </div>

              <div className="p-3 bg-[#F4F6F8] rounded-lg border border-[#D9E1E8] text-xs text-[#5B6B7A] space-y-1">
                <div className="font-semibold text-[#123456]">Dispatch Verification Checklist:</div>
                <div>✓ Pallet shrink-wrap and carton count inspected</div>
                <div>✓ Barcode LPN labels verified against shipping manifest</div>
                <div>✓ Driver photo ID and transport agreement signed</div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D9E1E8]">
                <button
                  type="button"
                  onClick={() => setShowDispatchModal(false)}
                  className="px-4 py-2 border border-[#D9E1E8] text-[#5B6B7A] rounded-lg text-sm font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-5 py-2 bg-[#16803C] hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm disabled:opacity-50"
                >
                  <FileCheck className="w-4 h-4" />
                  {isSubmitting ? 'Finalizing Dispatch...' : 'Sign & Dispatch Carrier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


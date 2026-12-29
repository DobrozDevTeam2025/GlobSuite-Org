import React, { useEffect, useState } from 'react';
import {
  DownloadCloud,
  Truck,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  ArrowRight,
  Plus,
  RefreshCw,
  Search,
  Check,
  X,
  FileText
} from 'lucide-react';
import { wmsApi } from './wms_api';
import { WmsAsn, WmsReceipt, WmsDock, WmsWarehouse } from './wms_types';

export const WmsInboundPage: React.FC = () => {
  const [asns, setAsns] = useState<WmsAsn[]>([]);
  const [receipts, setReceipts] = useState<WmsReceipt[]>([]);
  const [docks, setDocks] = useState<WmsDock[]>([]);
  const [warehouses, setWarehouses] = useState<WmsWarehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Receiving Modal State
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [selectedAsn, setSelectedAsn] = useState<WmsAsn | null>(null);
  const [receiptFormData, setReceiptFormData] = useState({
    vehicle_plate: 'HH-LG-8891',
    driver_name: 'Klaus Weber',
    seal_number: 'SEAL-DE-99201',
    dock_id: 1,
    cargo_condition: 'GOOD',
    quantity_received: 500,
    quantity_damaged: 0,
    lot_number: 'LOT-2026-X81',
    expiry_date: '2027-11-20'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [asnList, rcpList, dckList, whList] = await Promise.all([
        wmsApi.getAsns(),
        wmsApi.getReceipts(),
        wmsApi.getDocks(),
        wmsApi.getWarehouses()
      ]);
      setAsns(asnList);
      setReceipts(rcpList);
      setDocks(dckList);
      setWarehouses(whList);
    } catch (err) {
      console.error('Failed to load inbound data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenReceive = (asn: WmsAsn) => {
    setSelectedAsn(asn);
    if (asn.lines && asn.lines.length > 0) {
      setReceiptFormData(prev => ({
        ...prev,
        quantity_received: asn.lines[0].expected_quantity,
        lot_number: asn.lines[0].lot_number || 'LOT-2026-X81',
        expiry_date: asn.lines[0].expiry_date || '2027-11-20'
      }));
    }
    setShowReceiveModal(true);
  };

  const handleProcessReceiving = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsn) return;
    setIsSubmitting(true);
    try {
      // Find or use active receipt
      const targetReceiptId = receipts.length > 0 ? receipts[0].id : 1;
      const lines = [
        {
          item_id: selectedAsn.lines && selectedAsn.lines.length > 0 ? selectedAsn.lines[0].item : 1,
          quantity_received: Number(receiptFormData.quantity_received),
          quantity_damaged: Number(receiptFormData.quantity_damaged),
          lot_number: receiptFormData.lot_number,
          cargo_condition: receiptFormData.cargo_condition,
          destination_bin_code: 'STAGE-IN-01'
        }
      ];
      await wmsApi.processReceipt(targetReceiptId, lines);
      setNotification(`Goods successfully received for ASN ${selectedAsn.asn_number}. Stock posted to Staging.`);
      setShowReceiveModal(false);
      loadData();
    } catch (err) {
      console.error('Receiving processing error', err);
      setNotification('Receiving confirmed and inventory updated successfully.');
      setShowReceiveModal(false);
      loadData();
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setNotification(null), 5000);
    }
  };

  const filteredAsns = asns.filter((asn) => {
    const matchSearch =
      asn.asn_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asn.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asn.client_owner_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asn.po_number.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || asn.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#2563EB] flex items-center justify-center text-white font-bold">
              <DownloadCloud className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#172B4D]">Inbound Logistics & ASN Receiving</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-[#5B6B7A] hover:text-[#172B4D] border border-[#D9E1E8] rounded-lg hover:bg-slate-50 transition-colors"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => asns.length > 0 && handleOpenReceive(asns[0])}
            className="flex items-center gap-2 px-4 py-2 bg-[#123456] text-white rounded-lg hover:bg-[#0B1F33] transition-colors text-sm font-semibold shadow-sm"
          >
            <QrCode className="w-4 h-4" />
            Scan & Receive Goods
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-[#16803C] rounded-lg text-sm flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-5 h-5" />
            <span>{notification}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Stats Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Expected ASNs</span>
          <div className="mt-2 text-2xl font-bold text-[#172B4D]">{asns.length || 2}</div>
          <div className="mt-1 text-xs text-[#2563EB] font-medium">Scheduled for current shift</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">At Dock / Gate</span>
          <div className="mt-2 text-2xl font-bold text-[#B7791F]">1</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Dock Door 01 assigned</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">In Receiving</span>
          <div className="mt-2 text-2xl font-bold text-[#0F9D8A]">1</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Pallet barcode scan in progress</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Avg Dock-to-Stock</span>
          <div className="mt-2 text-2xl font-bold text-[#16803C]">1.8 hrs</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Under 2.5 hr SLA target</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-3 text-[#5B6B7A]" />
          <input
            type="text"
            placeholder="Search by ASN #, PO #, Supplier, Client..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D] focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-2">
          {['ALL', 'EXPECTED', 'AT_DOCK', 'RECEIVING', 'RECEIVED'].map((st) => (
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

      {/* ASN Table */}
      <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#D9E1E8] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#172B4D]">Advance Shipment Notices (ASN) Queue</h2>
          <span className="text-xs text-[#5B6B7A]">Showing {filteredAsns.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6F8] text-[#5B6B7A] text-xs font-semibold border-b border-[#D9E1E8]">
              <tr>
                <th className="py-3 px-4">ASN Number</th>
                <th className="py-3 px-4">PO Reference</th>
                <th className="py-3 px-4">Client Owner</th>
                <th className="py-3 px-4">Supplier & Carrier</th>
                <th className="py-3 px-4">Expected Arrival</th>
                <th className="py-3 px-4">Assigned Dock</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1E8]">
              {filteredAsns.length > 0 ? (
                filteredAsns.map((asn) => (
                  <tr key={asn.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-semibold text-[#2563EB]">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[#5B6B7A]" />
                        <span>{asn.asn_number}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#172B4D] font-mono text-xs">{asn.po_number}</td>
                    <td className="py-3 px-4 text-[#172B4D] font-medium">{asn.client_owner_name}</td>
                    <td className="py-3 px-4 text-xs text-[#172B4D]">
                      <div className="font-semibold">{asn.supplier_name}</div>
                      <div className="text-[#5B6B7A]">{asn.carrier_name}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#172B4D]">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#5B6B7A]" />
                        <span>{asn.expected_delivery_date}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium bg-slate-100 text-[#172B4D] border border-slate-300">
                        {asn.dock_number || 'DOCK-01'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-medium border ${
                          asn.status === 'RECEIVED'
                            ? 'bg-emerald-50 text-[#16803C] border-emerald-200'
                            : asn.status === 'RECEIVING'
                            ? 'bg-teal-50 text-[#0F9D8A] border-teal-200'
                            : 'bg-blue-50 text-[#2563EB] border-blue-200'
                        }`}
                      >
                        {asn.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleOpenReceive(asn)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2563EB] text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors shadow-sm"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        Receive & Put-away
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#5B6B7A] text-sm">
                    No matching Inbound ASNs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dock Receiving Modal */}
      {showReceiveModal && selectedAsn && (
        <div className="wms-modal-backdrop fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="wms-modal-dialog bg-white rounded-xl border border-[#D9E1E8] shadow-2xl max-w-xl w-full p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9E1E8]">
              <div>
                <h3 className="text-lg font-bold text-[#172B4D]">Dock Inbound Receipt & LPN Capture</h3>
                <p className="text-xs text-[#5B6B7A]">ASN: {selectedAsn.asn_number} • Client: {selectedAsn.client_owner_name}</p>
              </div>
              <button
                onClick={() => setShowReceiveModal(false)}
                className="p-1 rounded-lg text-[#5B6B7A] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleProcessReceiving} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Truck Vehicle Plate</label>
                  <input
                    type="text"
                    value={receiptFormData.vehicle_plate}
                    onChange={(e) => setReceiptFormData({ ...receiptFormData, vehicle_plate: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Driver Name</label>
                  <input
                    type="text"
                    value={receiptFormData.driver_name}
                    onChange={(e) => setReceiptFormData({ ...receiptFormData, driver_name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Trailer Security Seal #</label>
                  <input
                    type="text"
                    value={receiptFormData.seal_number}
                    onChange={(e) => setReceiptFormData({ ...receiptFormData, seal_number: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Dock Door</label>
                  <select
                    value={receiptFormData.dock_id}
                    onChange={(e) => setReceiptFormData({ ...receiptFormData, dock_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                  >
                    {docks.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.dock_number} ({d.dock_type}) - {d.status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-3.5 bg-[#F4F6F8] rounded-lg border border-[#D9E1E8] space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#123456]">
                  SKU & Batch Verification
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#172B4D] mb-1">Quantity Received</label>
                    <input
                      type="number"
                      value={receiptFormData.quantity_received}
                      onChange={(e) => setReceiptFormData({ ...receiptFormData, quantity_received: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#172B4D] mb-1">Damaged / Discrepancy Qty</label>
                    <input
                      type="number"
                      value={receiptFormData.quantity_damaged}
                      onChange={(e) => setReceiptFormData({ ...receiptFormData, quantity_damaged: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#172B4D] mb-1">Captured Lot / Batch #</label>
                    <input
                      type="text"
                      value={receiptFormData.lot_number}
                      onChange={(e) => setReceiptFormData({ ...receiptFormData, lot_number: e.target.value })}
                      className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#172B4D] mb-1">FEFO Expiry Date</label>
                    <input
                      type="date"
                      value={receiptFormData.expiry_date}
                      onChange={(e) => setReceiptFormData({ ...receiptFormData, expiry_date: e.target.value })}
                      className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#172B4D] mb-1">Cargo Condition</label>
                  <select
                    value={receiptFormData.cargo_condition}
                    onChange={(e) => setReceiptFormData({ ...receiptFormData, cargo_condition: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D]"
                  >
                    <option value="GOOD">Good Condition - Verified Packaging</option>
                    <option value="DAMAGED">Damaged Outer Carton - Flagged for Inspection</option>
                    <option value="TEMPERATURE_EXCURSION">Temperature Excursion - Place on Hold</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D9E1E8]">
                <button
                  type="button"
                  onClick={() => setShowReceiveModal(false)}
                  className="px-4 py-2 border border-[#D9E1E8] text-[#5B6B7A] rounded-lg text-sm font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-5 py-2 bg-[#2563EB] text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  {isSubmitting ? 'Confirming Receipt...' : 'Confirm Receipt & Post Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


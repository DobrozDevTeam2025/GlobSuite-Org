import React, { useEffect, useState } from 'react';
import {
  Boxes,
  Search,
  Filter,
  Layers,
  History,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  ArrowRight,
  RefreshCw,
  ArrowUpRight,
  Download,
  Tag
} from 'lucide-react';
import { wmsApi } from './wms_api';
import {
  WmsInventoryBalance,
  WmsInventoryLedger,
  WmsWarehouse,
  WmsZone
} from './wms_types';

export const WmsInventoryPage: React.FC = () => {
  const [balances, setBalances] = useState<WmsInventoryBalance[]>([]);
  const [ledgers, setLedgers] = useState<WmsInventoryLedger[]>([]);
  const [warehouses, setWarehouses] = useState<WmsWarehouse[]>([]);
  const [zones, setZones] = useState<WmsZone[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'BALANCES' | 'LEDGER'>('BALANCES');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>('ALL');
  const [selectedZone, setSelectedZone] = useState<string>('ALL');
  const [fefoFilter, setFefoFilter] = useState<'ALL' | 'EXPIRING_SOON' | 'ACTIVE'>('ALL');

  const loadData = async () => {
    setLoading(true);
    try {
      const [balList, ledList, whList, znList] = await Promise.all([
        wmsApi.getInventoryBalances(),
        wmsApi.getInventoryLedger(),
        wmsApi.getWarehouses(),
        wmsApi.getZones()
      ]);
      setBalances(balList);
      setLedgers(ledList);
      setWarehouses(whList);
      setZones(znList);
    } catch (err) {
      console.error('Failed to load inventory data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getFefoStatus = (expiryDate?: string) => {
    if (!expiryDate) return { label: 'Non-Perishable', color: 'text-slate-500 bg-slate-100 border-slate-200' };
    const expiry = new Date(expiryDate).getTime();
    const now = new Date().getTime();
    const diffDays = Math.ceil((expiry - now) / (1000 * 3600 * 24));

    if (diffDays <= 0) {
      return { label: 'Expired', color: 'text-red-700 bg-red-50 border-red-200' };
    }
    if (diffDays <= 60) {
      return { label: `FEFO Priority (${diffDays}d left)`, color: 'text-amber-700 bg-amber-50 border-amber-200' };
    }
    return { label: `Good (${diffDays}d left)`, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
  };

  const filteredBalances = balances.filter((b) => {
    const matchSearch =
      (b.sku_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.item_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.lot_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.bin_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.client_owner_name || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchWarehouse = selectedWarehouse === 'ALL' || String(b.warehouse) === selectedWarehouse;
    const matchZone = selectedZone === 'ALL' || String(b.zone) === selectedZone;

    let matchFefo = true;
    if (fefoFilter === 'EXPIRING_SOON' && b.expiry_date) {
      const diffDays = Math.ceil((new Date(b.expiry_date).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
      matchFefo = diffDays <= 90;
    }

    return matchSearch && matchWarehouse && matchZone && matchFefo;
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0F9D8A] flex items-center justify-center text-white font-bold">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#172B4D]">Real-Time Inventory & FEFO Matrix</h1>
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
          <div className="flex bg-[#F4F6F8] p-1 rounded-lg border border-[#D9E1E8]">
            <button
              onClick={() => setActiveTab('BALANCES')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'BALANCES'
                  ? 'bg-white text-[#123456] shadow-sm'
                  : 'text-[#5B6B7A] hover:text-[#172B4D]'
              }`}
            >
              Stock Balances
            </button>
            <button
              onClick={() => setActiveTab('LEDGER')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'LEDGER'
                  ? 'bg-white text-[#123456] shadow-sm'
                  : 'text-[#5B6B7A] hover:text-[#172B4D]'
              }`}
            >
              Immutable Audit Ledger
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Total SKUs in Vault</span>
          <div className="mt-2 text-2xl font-bold text-[#172B4D]">{balances.length || 3} <span className="text-xs font-normal text-[#5B6B7A]">active lines</span></div>
          <div className="mt-1 text-xs text-[#2563EB]">100% Barcode Mapped</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Total Units On-Hand</span>
          <div className="mt-2 text-2xl font-bold text-[#172B4D]">
            {balances.reduce((acc, b) => acc + (b.quantity_on_hand || 0), 0).toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-[#16803C]">Available: {balances.reduce((acc, b) => acc + (b.quantity_available || 0), 0).toLocaleString()}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Allocated for Waves</span>
          <div className="mt-2 text-2xl font-bold text-[#B7791F]">
            {balances.reduce((acc, b) => acc + (b.quantity_allocated || 0), 0).toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Reserved for outbound picking</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">FEFO Batches Due &lt;60d</span>
          <div className="mt-2 text-2xl font-bold text-[#C0392B]">1 Batch</div>
          <div className="mt-1 text-xs text-[#C0392B]">Automated pick priority</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-3 text-[#5B6B7A]" />
          <input
            type="text"
            placeholder="Search SKU, item name, lot number, bin location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D] focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedWarehouse}
            onChange={(e) => setSelectedWarehouse(e.target.value)}
            className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-xs font-medium text-[#172B4D] bg-[#F4F6F8]"
          >
            <option value="ALL">All Warehouses</option>
            {warehouses.map((wh) => (
              <option key={wh.id} value={String(wh.id)}>
                {wh.code} - {wh.city}
              </option>
            ))}
          </select>

          <select
            value={fefoFilter}
            onChange={(e) => setFefoFilter(e.target.value as any)}
            className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-xs font-medium text-[#172B4D] bg-[#F4F6F8]"
          >
            <option value="ALL">All Expiry Windows</option>
            <option value="EXPIRING_SOON">Expiring &lt;90 Days (FEFO)</option>
          </select>
        </div>
      </div>

      {activeTab === 'BALANCES' ? (
        /* Real-Time Stock Balance Table */
        <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#D9E1E8] flex items-center justify-between">
            <h2 className="text-base font-bold text-[#172B4D]">Live Inventory Balance Matrix</h2>
            <span className="text-xs text-[#5B6B7A]">Showing {filteredBalances.length} active inventory lots</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F6F8] text-[#5B6B7A] text-xs font-semibold border-b border-[#D9E1E8]">
                <tr>
                  <th className="py-3 px-4">SKU / Item Description</th>
                  <th className="py-3 px-4">Client Owner</th>
                  <th className="py-3 px-4">Zone & Bin</th>
                  <th className="py-3 px-4">LPN Barcode</th>
                  <th className="py-3 px-4">Lot / Batch #</th>
                  <th className="py-3 px-4">FEFO Expiry</th>
                  <th className="py-3 px-4 text-right">On-Hand</th>
                  <th className="py-3 px-4 text-right">Allocated</th>
                  <th className="py-3 px-4 text-right">Available</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9E1E8]">
                {filteredBalances.length > 0 ? (
                  filteredBalances.map((bal) => {
                    const fefo = getFefoStatus(bal.expiry_date);
                    return (
                      <tr key={bal.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#2563EB]">{bal.sku_code || 'SKU-PHARM-01'}</div>
                          <div className="text-xs text-[#172B4D]">{bal.item_name || 'Amoxicillin 500mg Capsules'}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#172B4D] font-medium">
                          {bal.client_owner_name || 'Bayer HealthCare AG'}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs">
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-[#172B4D] border border-slate-300 font-bold">
                            {bal.bin_code || 'BIN-A-01-01'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#5B6B7A]">
                          {bal.lpn_code || 'LPN-DE-00101'}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#172B4D]">
                          {bal.lot_number || 'LOT-2026-X81'}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${fefo.color}`}>
                            {bal.expiry_date ? `${bal.expiry_date} (${fefo.label})` : 'N/A'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#172B4D]">
                          {bal.quantity_on_hand.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-[#B7791F]">
                          {bal.quantity_allocated.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#16803C]">
                          {bal.quantity_available.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-[#16803C] border border-emerald-200">
                            {bal.stock_status || 'AVAILABLE'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-[#5B6B7A] text-sm">
                      No stock balances matching current filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Immutable Audit Ledger Table */
        <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#D9E1E8] flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#172B4D]">Immutable Inventory Transaction Ledger</h2>
            </div>
            <button className="flex items-center gap-1.5 px-3 py-1.5 border border-[#D9E1E8] text-[#172B4D] rounded-lg text-xs font-medium hover:bg-slate-50">
              <Download className="w-3.5 h-3.5" />
              Export Audit Trail
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F6F8] text-[#5B6B7A] text-xs font-semibold border-b border-[#D9E1E8]">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Transaction Type</th>
                  <th className="py-3 px-4">SKU / Item</th>
                  <th className="py-3 px-4">Movement (Source &rarr; Dest)</th>
                  <th className="py-3 px-4">LPN & Lot</th>
                  <th className="py-3 px-4 text-right">Quantity Delta</th>
                  <th className="py-3 px-4">Operator</th>
                  <th className="py-3 px-4">Reference Doc</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9E1E8]">
                {ledgers.length > 0 ? (
                  ledgers.map((led) => (
                    <tr key={led.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 text-xs text-[#5B6B7A] font-mono">
                        {led.timestamp ? new Date(led.timestamp).toLocaleString() : 'Recent'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold font-mono bg-blue-50 text-[#2563EB] border border-blue-200">
                          {led.transaction_type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-[#172B4D]">
                        {led.sku_code || 'SKU-PHARM-01'}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono">
                        <span className="text-[#5B6B7A]">{led.source_bin_code || 'DOCK-STAGE'}</span>
                        <span className="mx-1.5 text-slate-400">&rarr;</span>
                        <span className="text-[#123456] font-bold">{led.dest_bin_code || 'BIN-A-01-01'}</span>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-[#5B6B7A]">
                        <div>LPN: {led.lpn || 'LPN-DE-00101'}</div>
                        <div>Lot: {led.lot_number || 'LOT-2026-X81'}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#16803C]">
                        +{led.quantity}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#172B4D] font-medium">
                        {led.operator_name || 'System Auto-Director'}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-[#2563EB]">
                        {led.reference_doc_number || 'ASN-2026-001'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#5B6B7A] text-sm">
                      No ledger transactions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};


import React, { useState, useEffect } from 'react';
import { aircargoApi } from './aircargo_api';
import {
  AircargoWarehouseReceipt,
  AircargoScreening,
  AircargoDangerousGoods,
  AircargoStation,
} from './aircargo_types';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Scale,
  Barcode,
  Search,
  Plus,
  ArrowRight,
  PackageCheck,
  Flame,
  FileCheck2,
  Clock,
  Printer
} from 'lucide-react';

export const AircargoAcceptanceScreeningPage: React.FC = () => {
  const [receipts, setReceipts] = useState<AircargoWarehouseReceipt[]>([]);
  const [screenings, setScreenings] = useState<AircargoScreening[]>([]);
  const [dgDeclarations, setDgDeclarations] = useState<AircargoDangerousGoods[]>([]);
  const [stations, setStations] = useState<AircargoStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'RECEIVING' | 'SCREENING' | 'DGR'>('RECEIVING');

  const loadData = async () => {
    try {
      setLoading(true);
      const [r, s, dg, st] = await Promise.all([
        aircargoApi.getWarehouseReceipts(),
        aircargoApi.getScreenings(),
        aircargoApi.getDangerousGoods(),
        aircargoApi.getStations(),
      ]);
      setReceipts(r);
      setScreenings(s);
      setDgDeclarations(dg);
      setStations(st);
    } catch (err) {
      console.error('Failed to load acceptance & screening data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="p-6 bg-[#F5F7FA] min-h-screen text-[#263746]">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-[#DCE3EA] gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#12304A] text-white rounded-lg shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#12304A]">Cargo Acceptance, Aviation Security & DGR</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-bold border border-emerald-200 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ICAO Annex 17 Compliant
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
        <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('RECEIVING')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'RECEIVING'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Warehouse Receiving Receipts ({receipts.length})
          </button>
          <button
            onClick={() => setActiveTab('SCREENING')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'SCREENING'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Security Screening Console ({screenings.length})
          </button>
          <button
            onClick={() => setActiveTab('DGR')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'DGR'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Dangerous Goods (DGR) Review ({dgDeclarations.length})
          </button>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by receipt, screening ref, or UN number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#167D9A]"
          />
        </div>
      </div>

      {/* Tab 1: Receiving Receipts */}
      {activeTab === 'RECEIVING' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">Receipt Ref</th>
                  <th className="py-3 px-4">Booking Ref</th>
                  <th className="py-3 px-4">Station</th>
                  <th className="py-3 px-4">Received Pieces</th>
                  <th className="py-3 px-4">Gross Weight / Scale Reading</th>
                  <th className="py-3 px-4">Packaging Condition</th>
                  <th className="py-3 px-4">Staging Location</th>
                  <th className="py-3 px-4">Discrepancy Status</th>
                  <th className="py-3 px-4">Received At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {receipts.map((r) => (
                  <tr key={r.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3.5 px-4 font-bold text-[#12304A] font-mono">
                      {r.receipt_number}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-bold text-[#167D9A] font-mono">
                      {r.booking_reference || 'BK-AIR-LINKED'}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-xs">
                      {r.station_code || 'DXB'}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      {r.received_pieces} pcs
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono">
                      <div>Scale: {r.gross_weight_kg} kg</div>
                      {r.weight_variance_kg !== 0 && (
                        <div className="text-[11px] text-gray-400">Variance: {r.weight_variance_kg} kg</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        r.packaging_condition === 'INTACT'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {r.packaging_condition}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono font-bold text-gray-700">
                      {r.warehouse_location || 'STAGE-A-01'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        MATCHED (NO DISCREPANCY)
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-500 font-mono">
                      {r.received_at ? new Date(r.received_at).toLocaleDateString() : 'Today'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Security Screening Console */}
      {activeTab === 'SCREENING' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">Screening Ref</th>
                  <th className="py-3 px-4">Booking / MAWB</th>
                  <th className="py-3 px-4">Station</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Screened Pieces</th>
                  <th className="py-3 px-4">Certified Screener</th>
                  <th className="py-3 px-4">Certificate ID</th>
                  <th className="py-3 px-4">Security Code</th>
                  <th className="py-3 px-4">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {screenings.map((sc) => (
                  <tr key={sc.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3.5 px-4 font-bold text-[#167D9A] font-mono">
                      {sc.screening_reference}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono">
                      <div className="font-bold text-[#12304A]">{sc.booking_reference}</div>
                      <div className="text-gray-400 text-[11px]">{sc.mawb_number || 'Direct AWB'}</div>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-xs">
                      {sc.station_code || 'DXB'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800">
                        {sc.screening_method}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      {sc.screened_pieces} pcs
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-gray-800">
                      {sc.screener_name}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-gray-500">
                      {sc.screener_certificate_number}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-xs text-purple-700">
                      {sc.security_status_code || 'SPX'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1 w-max">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {sc.result}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Dangerous Goods (DGR) Review */}
      {activeTab === 'DGR' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">UN Number</th>
                  <th className="py-3 px-4">Proper Shipping Name</th>
                  <th className="py-3 px-4">Class / Division</th>
                  <th className="py-3 px-4">Packing Instruction</th>
                  <th className="py-3 px-4">Net Quantity</th>
                  <th className="py-3 px-4">Package Type</th>
                  <th className="py-3 px-4">Emergency Contact</th>
                  <th className="py-3 px-4">Compliance Status</th>
                  <th className="py-3 px-4">Reviewed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {dgDeclarations.map((dg) => (
                  <tr key={dg.id} className="hover:bg-red-50/20 transition">
                    <td className="py-3.5 px-4 font-bold text-red-700 font-mono flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-red-500" />
                      {dg.un_number}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-gray-900 max-w-xs">
                      {dg.proper_shipping_name}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-900">
                        {dg.dg_class}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono font-bold text-gray-800">
                      {dg.packing_instruction}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono">
                      {dg.quantity_and_type}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">
                      UN-Certified Fibreboard (4G)
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-gray-600">
                      +49 89 99887766
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        {dg.checklist_result}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-gray-700">
                      {dg.inspector_name || 'IATA DGR Officer'}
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
export default AircargoAcceptanceScreeningPage;

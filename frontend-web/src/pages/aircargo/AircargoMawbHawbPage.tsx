import React, { useState, useEffect } from 'react';
import { aircargoApi } from './aircargo_api';
import {
  AircargoMawb,
  AircargoHawb,
  AircargoStation,
  AircargoPartner,
  MawbValidationResult,
} from './aircargo_types';
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Search,
  Plus,
  ArrowRight,
  ShieldCheck,
  Send,
  Printer,
  FileCheck,
  QrCode,
  Download
} from 'lucide-react';

export const AircargoMawbHawbPage: React.FC = () => {
  const [mawbs, setMawbs] = useState<AircargoMawb[]>([]);
  const [hawbs, setHawbs] = useState<AircargoHawb[]>([]);
  const [stations, setStations] = useState<AircargoStation[]>([]);
  const [partners, setPartners] = useState<AircargoPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'MAWB' | 'HAWB' | 'VALIDATOR'>('MAWB');

  // IATA Modulo-7 Validator State
  const [testMawbNumber, setTestMawbNumber] = useState('020-91823415');
  const [validationResult, setValidationResult] = useState<MawbValidationResult | null>(null);
  const [validating, setValidating] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [m, h, st, p] = await Promise.all([
        aircargoApi.getMawbs(),
        aircargoApi.getHawbs(),
        aircargoApi.getStations(),
        aircargoApi.getPartners(),
      ]);
      setMawbs(m);
      setHawbs(h);
      setStations(st);
      setPartners(p);
    } catch (err) {
      console.error('Failed to load MAWB/HAWB data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleValidateMawb = async () => {
    try {
      setValidating(true);
      const res = await aircargoApi.validateMawb(testMawbNumber);
      setValidationResult(res);
    } catch (err) {
      console.error('Validation error:', err);
    } finally {
      setValidating(false);
    }
  };

  const filteredMawbs = mawbs.filter(
    (m) =>
      m.mawb_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.flight_number && m.flight_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (m.nature_of_goods && m.nature_of_goods.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredHawbs = hawbs.filter(
    (h) =>
      h.hawb_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (h.shipper_name && h.shipper_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (h.consignee_name && h.consignee_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="p-6 bg-[#F5F7FA] min-h-screen text-[#263746]">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-[#DCE3EA] gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#12304A] text-white rounded-lg shadow-sm">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#12304A]">Master & House Air Waybill Console</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setActiveTab('VALIDATOR');
              handleValidateMawb();
            }}
            className="flex items-center gap-2 bg-white border border-[#167D9A] text-[#167D9A] hover:bg-cyan-50 px-4 py-2 rounded-lg text-sm font-semibold transition shadow-sm"
          >
            <ShieldCheck className="w-4 h-4" />
            IATA Modulo-7 Validator
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
        <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('MAWB')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'MAWB'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Master Air Waybills ({mawbs.length})
          </button>
          <button
            onClick={() => setActiveTab('HAWB')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'HAWB'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            House Air Waybills ({hawbs.length})
          </button>
          <button
            onClick={() => setActiveTab('VALIDATOR')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'VALIDATOR'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            IATA Modulo-7 Check Digit Engine
          </button>
        </div>

        {activeTab !== 'VALIDATOR' && (
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search air waybill or commodity..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#167D9A]"
            />
          </div>
        )}
      </div>

      {/* Tab 1: MAWB List */}
      {activeTab === 'MAWB' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">MAWB Number</th>
                  <th className="py-3 px-4">Airline / Agent</th>
                  <th className="py-3 px-4">Origin / Dest</th>
                  <th className="py-3 px-4">Flight / Date</th>
                  <th className="py-3 px-4">Pieces / Chargeable</th>
                  <th className="py-3 px-4">Nature of Goods</th>
                  <th className="py-3 px-4">e-AWB</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {filteredMawbs.map((m) => (
                  <tr key={m.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3.5 px-4 font-bold text-[#12304A] font-mono">
                      {m.mawb_number}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-gray-700">
                      <div>{m.airline_name || 'Carrier'}</div>
                      <div className="text-[11px] text-gray-400">{m.issuing_carrier_name || 'GlobSuite Cargo'}</div>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-xs">
                      {m.origin_station_code} → {m.destination_station_code}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono">
                      <div className="font-bold text-[#167D9A]">{m.flight_number || 'TBD'}</div>
                      <div className="text-gray-400 text-[11px]">{m.flight_date || 'Pending'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-semibold">{m.pieces} pcs</div>
                      <div className="text-gray-500 text-[11px] font-mono">{Number(m.chargeable_weight_kg).toLocaleString()} kg</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-700 max-w-xs truncate">
                      {m.nature_of_goods}
                    </td>
                    <td className="py-3.5 px-4">
                      {m.is_eawb ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          e-AWB (FWB)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-600">
                          Paper Neutral
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-[#12304A]">
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => alert(`Issuing IATA e-AWB manifest for MAWB ${m.mawb_number}`)}
                        className="p-1.5 hover:bg-gray-100 rounded text-gray-600 transition"
                        title="Print / View e-AWB"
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

      {/* Tab 2: HAWB List */}
      {activeTab === 'HAWB' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">HAWB Number</th>
                  <th className="py-3 px-4">Parent MAWB</th>
                  <th className="py-3 px-4">Shipper / Consignee</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4">Pieces / Chargeable</th>
                  <th className="py-3 px-4">Freight USD</th>
                  <th className="py-3 px-4">Nature of Goods</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {filteredHawbs.map((h) => (
                  <tr key={h.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3.5 px-4 font-bold text-[#167D9A] font-mono">
                      {h.hawb_number}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono font-bold text-gray-800">
                      {h.mawb_number || 'Direct Consol'}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-semibold text-gray-900">{h.shipper_name}</div>
                      <div className="text-[11px] text-gray-400">To: {h.consignee_name}</div>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-xs">
                      {h.origin_station_code} → {h.destination_station_code}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-semibold">{h.pieces} pcs</div>
                      <div className="text-gray-500 text-[11px] font-mono">{Number(h.chargeable_weight_kg).toLocaleString()} kg</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono font-bold text-emerald-700">
                      ${Number(h.total_charges).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600 max-w-xs truncate">
                      {h.nature_of_goods}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        {h.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: IATA Modulo-7 Validator */}
      {activeTab === 'VALIDATOR' && (
        <div className="mt-6 max-w-2xl mx-auto bg-white p-8 rounded-xl border border-[#DCE3EA] shadow-sm">
          <div className="flex items-center gap-3 pb-4 border-b border-[#DCE3EA]">
            <div className="p-3 bg-teal-50 text-[#167D9A] rounded-xl">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#12304A]">IATA Modulo-7 Check Digit Algorithm</h2>
            </div>
          </div>

          <div className="mt-6">
            <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">
              Enter 11-digit IATA MAWB Number
            </label>
            <div className="flex gap-3 mt-2">
              <input
                type="text"
                placeholder="e.g. 020-91823415 or 176-88419202"
                value={testMawbNumber}
                onChange={(e) => setTestMawbNumber(e.target.value)}
                className="flex-1 p-3 border border-[#DCE3EA] rounded-lg font-mono text-base font-bold bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#167D9A]"
              />
              <button
                onClick={handleValidateMawb}
                disabled={validating}
                className="px-6 py-3 bg-[#12304A] hover:bg-[#1b4366] text-white rounded-lg text-sm font-semibold transition"
              >
                {validating ? 'Verifying...' : 'Validate Digit'}
              </button>
            </div>

            {/* Predefined Test Samples */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-gray-400">Sample Air Waybills:</span>
              <button
                onClick={() => setTestMawbNumber('176-88419202')}
                className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded font-mono text-gray-700"
              >
                176-88419202 (Valid Emirates)
              </button>
              <button
                onClick={() => setTestMawbNumber('618-72418904')}
                className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded font-mono text-gray-700"
              >
                618-72418904 (Valid SIA Cargo)
              </button>
              <button
                onClick={() => setTestMawbNumber('020-91823415')}
                className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded font-mono"
              >
                020-91823415 (Invalid Check Digit)
              </button>
            </div>

            {validationResult && (
              <div
                className={`mt-6 p-5 rounded-xl border ${
                  validationResult.is_valid
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  {validationResult.is_valid ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  )}
                  {validationResult.is_valid ? 'Valid IATA Air Waybill' : 'Validation Failed'}
                </div>
                <p className="mt-2 text-xs leading-relaxed">{validationResult.message}</p>

                <div className="mt-4 grid grid-cols-3 gap-3 pt-4 border-t border-current/10 font-mono text-xs">
                  <div>
                    <span className="text-gray-500 block text-[10px]">Airline Prefix</span>
                    <span className="font-bold">{validationResult.prefix || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[10px]">Serial Number</span>
                    <span className="font-bold">{validationResult.serial || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-[10px]">Expected Check Digit</span>
                    <span className="font-bold text-base">{validationResult.expected_check_digit ?? 'N/A'}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
export default AircargoMawbHawbPage;

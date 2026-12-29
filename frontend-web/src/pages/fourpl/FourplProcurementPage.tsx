import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Search,
  Filter,
  DollarSign,
  TrendingDown,
  Calendar,
  CheckCircle2,
  Ship,
  Plane,
  Building2,
  RefreshCw,
  Award,
  Layers
} from 'lucide-react';
import { fourplApi } from './fourpl_api';
import {
  FourplProcurementRfq,
  FourplProcurementBid,
} from './fourpl_types';

export const FourplProcurementPage: React.FC = () => {
  const [rfqs, setRfqs] = useState<FourplProcurementRfq[]>([]);
  const [bids, setBids] = useState<FourplProcurementBid[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedRfq, setSelectedRfq] = useState<FourplProcurementRfq | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [r, b] = await Promise.all([
        fourplApi.getProcurementRfqs(),
        fourplApi.getProcurementBids(),
      ]);
      setRfqs(r);
      setBids(b);
      if (r.length > 0 && !selectedRfq) {
        setSelectedRfq(r[0]);
      }
    } catch (err) {
      console.error('Failed to load procurement data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const rfqBids = bids.filter((b) => selectedRfq && b.rfq === selectedRfq.id);

  return (
    <div className="p-6 bg-[#F4F6F8] min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-[#D9E1E8] mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-white bg-[#123456] rounded">
              3PL / 4PL Logistics Management Platform
            </span>
            <span className="text-xs text-gray-500 font-medium">Strategic Carrier Sourcing</span>
          </div>
          <h1 className="text-2xl font-bold text-[#123456] mt-1.5 flex items-center gap-2">
            <FileSpreadsheet className="w-7 h-7 text-[#2563EB]" />
            Multi-Provider Freight Procurement & RFQ Sourcing
          </h1>
        </div>
        <div className="flex items-center gap-3 mt-4 md:mt-0">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-gray-700 bg-white border border-[#D9E1E8] rounded shadow-sm hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Tenders
          </button>
        </div>
      </div>

      {/* Main Grid: RFQ Tender List & Live Bid Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Active Trade Lane RFQs */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#123456]">Active Trade Lane RFQs</h2>
            <span className="text-xs text-gray-500 font-medium">{rfqs.length} Active</span>
          </div>

          <div className="space-y-3">
            {rfqs.map((rfq) => {
              const isSelected = selectedRfq?.id === rfq.id;
              return (
                <div
                  key={rfq.id}
                  onClick={() => setSelectedRfq(rfq)}
                  className={`p-4 rounded-lg border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[#2563EB] bg-white ring-2 ring-blue-100 shadow-sm'
                      : 'border-[#D9E1E8] bg-white hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-xs text-[#2563EB]">{rfq.rfq_number}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-[#123456]">
                      {rfq.transport_mode}
                    </span>
                  </div>
                  <h3 className="font-bold text-xs text-[#123456] leading-snug">{rfq.title}</h3>
                  <div className="mt-2 text-[11px] text-gray-500 space-y-0.5">
                    <div>Origin: <span className="font-medium text-gray-700">{rfq.origin_region}</span></div>
                    <div>Destination: <span className="font-medium text-gray-700">{rfq.destination_region}</span></div>
                    <div className="pt-1.5 flex items-center justify-between text-gray-800 font-semibold border-t border-gray-100">
                      <span>Target: {parseFloat(rfq.target_volume_teu).toLocaleString()} TEU</span>
                      <span className="text-emerald-700">Ceiling: ${parseFloat(rfq.budget_ceiling_usd).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 2 Cols: Bid Evaluation & Benchmarking Matrix */}
        <div className="lg:col-span-2 space-y-6">
          {selectedRfq ? (
            <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm overflow-hidden">
              <div className="p-4 border-b border-[#D9E1E8] bg-gray-50 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Tender Comparison Matrix
                  </span>
                  <h3 className="text-sm font-bold text-[#123456]">
                    {selectedRfq.title} ({selectedRfq.rfq_number})
                  </h3>
                </div>
                <span className="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-100 text-emerald-800">
                  {selectedRfq.status} Sourcing
                </span>
              </div>

              <div className="p-4 border-b border-[#D9E1E8] bg-blue-50/40 grid grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-gray-500 block text-[11px]">Budget Ceiling</span>
                  <span className="font-bold text-[#123456]">${parseFloat(selectedRfq.budget_ceiling_usd).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[11px]">Target Projected Volume</span>
                  <span className="font-bold text-gray-800">{parseFloat(selectedRfq.target_volume_teu).toLocaleString()} TEU / Units</span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[11px]">Validity Window</span>
                  <span className="font-bold text-gray-800">{selectedRfq.validity_start} to {selectedRfq.validity_end}</span>
                </div>
              </div>

              {/* Bids Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F4F6F8] text-[#123456] uppercase font-semibold border-b border-[#D9E1E8]">
                    <tr>
                      <th className="p-3">Candidate Provider</th>
                      <th className="p-3">Rate / Unit</th>
                      <th className="p-3">Transit Time</th>
                      <th className="p-3">Free Time</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Award Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9E1E8]">
                    {rfqBids.map((bid) => (
                      <tr key={bid.id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="p-3 font-semibold text-[#123456]">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-gray-400" />
                            {bid.provider_name}
                          </div>
                        </td>
                        <td className="p-3 font-bold text-gray-900">
                          ${parseFloat(bid.bid_unit_rate_usd).toLocaleString()}
                        </td>
                        <td className="p-3 text-gray-700 font-medium">{bid.estimated_transit_days} days</td>
                        <td className="p-3 text-gray-600">{bid.free_time_days} days detention</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${bid.is_awarded ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'}`}>
                            {bid.is_awarded ? 'Awarded / Primary Contract' : 'Evaluated Bid'}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          {bid.is_awarded ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 text-xs">
                              <CheckCircle2 className="w-4 h-4" />
                              Allocated 70%
                            </span>
                          ) : (
                            <button className="px-2.5 py-1 text-xs font-semibold text-[#2563EB] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100">
                              Secondary Award
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-gray-400 bg-white rounded-lg border border-[#D9E1E8]">
              Select an active RFQ tender to inspect provider proposals.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FourplProcurementPage;

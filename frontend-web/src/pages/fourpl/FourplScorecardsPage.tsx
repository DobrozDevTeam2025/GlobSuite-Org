import React, { useState, useEffect } from 'react';
import {
  Award,
  TrendingUp,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Leaf,
  Building2,
  RefreshCw,
  Search,
  Filter,
  BarChart3,
  Percent
} from 'lucide-react';
import { fourplApi } from './fourpl_api';
import { FourplProviderScorecard } from './fourpl_types';

export const FourplScorecardsPage: React.FC = () => {
  const [scorecards, setScorecards] = useState<FourplProviderScorecard[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedTier, setSelectedTier] = useState<string>('ALL');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fourplApi.getScorecards();
      setScorecards(data);
    } catch (err) {
      console.error('Failed to load scorecards:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredScorecards = scorecards.filter((sc) => {
    const matchesSearch =
      (sc.provider_name && sc.provider_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      sc.evaluation_period.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTier = selectedTier === 'ALL' || sc.overall_grade === selectedTier;
    return matchesSearch && matchesTier;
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
            <span className="text-xs text-gray-500 font-medium">SLA Governance & Compliance</span>
          </div>
          <h1 className="text-2xl font-bold text-[#123456] mt-1.5 flex items-center gap-2">
            <Award className="w-7 h-7 text-[#0F9D8A]" />
            Provider Performance Scorecards & SLA Audits
          </h1>
        </div>
        <div className="flex items-center gap-3 mt-4 md:mt-0">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-gray-700 bg-white border border-[#D9E1E8] rounded shadow-sm hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Audits
          </button>
        </div>
      </div>

      {/* Network SLA Summary Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm">
          <div className="flex items-center justify-between text-xs text-gray-500 font-semibold uppercase">
            <span>Average On-Time Pickup</span>
            <Clock className="w-4 h-4 text-[#2563EB]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#123456]">97.8%</div>
          <div className="text-xs text-emerald-600 font-medium mt-1">Target: &ge;95.0%</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm">
          <div className="flex items-center justify-between text-xs text-gray-500 font-semibold uppercase">
            <span>On-Time Delivery Adherence</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700">97.2%</div>
          <div className="text-xs text-emerald-600 font-medium mt-1">Within contracted SLA tolerance</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm">
          <div className="flex items-center justify-between text-xs text-gray-500 font-semibold uppercase">
            <span>Average Claims Ratio</span>
            <Percent className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-800">0.13%</div>
          <div className="text-xs text-emerald-600 font-medium mt-1">Industry benchmark &le;0.50%</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm">
          <div className="flex items-center justify-between text-xs text-gray-500 font-semibold uppercase">
            <span>Tier 1 Preferred Partners</span>
            <Award className="w-4 h-4 text-[#0F9D8A]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0F9D8A]">100%</div>
          <div className="text-xs text-gray-500 mt-1">All active candidates qualified</div>
        </div>
      </div>

      {/* Filter and Scorecard Cards */}
      <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            placeholder="Search provider legal name or evaluation period..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-[#D9E1E8] rounded bg-gray-50/50 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value)}
            className="px-3 py-2 text-xs border border-[#D9E1E8] rounded bg-white text-gray-700 font-medium w-full sm:w-auto"
          >
            <option value="ALL">All Partner Tiers</option>
            <option value="TIER_1_PREFERRED">Tier 1 Preferred</option>
            <option value="TIER_2_APPROVED">Tier 2 Approved</option>
          </select>
        </div>
      </div>

      {/* Scorecards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredScorecards.map((sc) => (
          <div
            key={sc.id}
            className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm p-5 hover:border-[#2563EB] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded bg-blue-50 text-[#123456]">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-[#123456] leading-tight">
                      {sc.provider_name}
                    </h3>
                    <span className="text-[11px] text-gray-500">{sc.partner_type?.replace(/_/g, ' ')} &bull; {sc.evaluation_period}</span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  {sc.overall_grade.replace(/_/g, ' ')}
                </span>
              </div>

              {/* SLA Big Gauge */}
              <div className="my-4 p-3 bg-gray-50 rounded border border-gray-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider block">
                    Composite SLA Score
                  </span>
                  <span className="text-2xl font-black text-[#123456]">
                    {parseFloat(sc.sla_compliance_score).toFixed(1)}%
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider block">
                    Carbon Rating
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-bold bg-teal-100 text-[#0F9D8A]">
                    <Leaf className="w-3.5 h-3.5" />
                    Tier {sc.carbon_rating}
                  </span>
                </div>
              </div>

              {/* Granular KPIs */}
              <div className="grid grid-cols-3 gap-2 text-center pt-2">
                <div className="p-2 rounded bg-gray-50 border border-gray-100">
                  <span className="text-[10px] text-gray-500 block">On-Time Pick</span>
                  <span className="font-bold text-xs text-gray-800">{sc.on_time_pickup_pct}%</span>
                </div>
                <div className="p-2 rounded bg-gray-50 border border-gray-100">
                  <span className="text-[10px] text-gray-500 block">On-Time Del</span>
                  <span className="font-bold text-xs text-gray-800">{sc.on_time_delivery_pct}%</span>
                </div>
                <div className="p-2 rounded bg-gray-50 border border-gray-100">
                  <span className="text-[10px] text-gray-500 block">Claims Ratio</span>
                  <span className="font-bold text-xs text-emerald-700">{sc.claims_ratio_pct}%</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <span>{sc.total_legs_executed} legs audited</span>
              <span className="font-semibold text-[#2563EB] cursor-pointer hover:underline">
                Audit Report &rarr;
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FourplScorecardsPage;

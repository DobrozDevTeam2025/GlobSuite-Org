import React, { useState, useEffect } from 'react';
import {
  GitMerge,
  Cpu,
  Layers,
  CheckCircle2,
  Clock,
  DollarSign,
  Leaf,
  ShieldCheck,
  Zap,
  ArrowRight,
  TrendingDown,
  Building2,
  RefreshCw,
  Sliders,
  Filter
} from 'lucide-react';
import { fourplApi } from './fourpl_api';
import {
  FourplOrchestrationPlan,
  FourplShipmentLeg,
  FourplShipment,
  FourplProviderAllocation,
} from './fourpl_types';

export const FourplProviderOrchestrationPage: React.FC = () => {
  const [plans, setPlans] = useState<FourplOrchestrationPlan[]>([]);
  const [legs, setLegs] = useState<FourplShipmentLeg[]>([]);
  const [shipments, setShipments] = useState<FourplShipment[]>([]);
  const [allocations, setAllocations] = useState<FourplProviderAllocation[]>([]);
  const [selectedStrategy, setSelectedStrategy] = useState<string>('BALANCED');
  const [loading, setLoading] = useState<boolean>(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [p, l, s, a] = await Promise.all([
        fourplApi.getOrchestrationPlans(),
        fourplApi.getShipmentLegs(),
        fourplApi.getShipments(),
        fourplApi.getProviderAllocations(),
      ]);
      setPlans(p);
      setLegs(l);
      setShipments(s);
      setAllocations(a);
    } catch (err) {
      console.error('Failed to load orchestration data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="p-6 bg-[#F4F6F8] min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-[#D9E1E8] mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-white bg-[#123456] rounded">
              3PL / 4PL Logistics Management Platform
            </span>
            <span className="text-xs text-gray-500 font-medium">Network Optimization Engine</span>
          </div>
          <h1 className="text-2xl font-bold text-[#123456] mt-1.5 flex items-center gap-2">
            <GitMerge className="w-7 h-7 text-[#2563EB]" />
            Provider Allocation & Multi-Leg Orchestrator
          </h1>
        </div>
        <div className="flex items-center gap-3 mt-4 md:mt-0">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-gray-700 bg-white border border-[#D9E1E8] rounded shadow-sm hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Engine
          </button>
        </div>
      </div>

      {/* 5 Strategic Routing Models Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 mb-6">
        {[
          {
            id: 'BALANCED',
            label: 'Balanced Optimal',
            icon: Cpu,
            desc: 'Multi-objective Pareto optimization balancing cost, transit speed, and SLA reliability.',
            color: 'text-[#2563EB]',
            bg: 'bg-blue-50',
          },
          {
            id: 'LOWEST_COST',
            label: 'Lowest Landed Cost',
            icon: DollarSign,
            desc: 'Prioritizes maximum rate discount, volume consolidation, and contract tariff minimums.',
            color: 'text-emerald-600',
            bg: 'bg-emerald-50',
          },
          {
            id: 'FASTEST_TRANSIT',
            label: 'Fastest Speed / Air',
            icon: Zap,
            desc: 'Direct air express routing and priority dedicated linehaul for time-critical cargo.',
            color: 'text-amber-600',
            bg: 'bg-amber-50',
          },
          {
            id: 'HIGHEST_SLA',
            label: 'Highest SLA Quality',
            icon: ShieldCheck,
            desc: 'Filters exclusively for Tier 1 providers with >98% historical on-time compliance.',
            color: 'text-indigo-600',
            bg: 'bg-indigo-50',
          },
          {
            id: 'GREEN_LOGISTICS',
            label: 'Green Logistics (CO2)',
            icon: Leaf,
            desc: 'Minimizes Scope 3 carbon footprint utilizing rail shuttles and bio-methanol shipping.',
            color: 'text-teal-600',
            bg: 'bg-teal-50',
          },
        ].map((strat) => {
          const Icon = strat.icon;
          const isSelected = selectedStrategy === strat.id;
          return (
            <div
              key={strat.id}
              onClick={() => setSelectedStrategy(strat.id)}
              className={`p-4 rounded-lg border cursor-pointer transition-all ${
                isSelected
                  ? 'border-[#2563EB] bg-white ring-2 ring-blue-100 shadow-sm'
                  : 'border-[#D9E1E8] bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded ${strat.bg} ${strat.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                {isSelected && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-[#2563EB]">
                    Active
                  </span>
                )}
              </div>
              <h3 className="text-xs font-bold text-[#123456]">{strat.label}</h3>
              <p className="text-[11px] text-gray-500 mt-1 line-clamp-3">{strat.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Active Orchestration Strategies & Leg Handover Table */}
      <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm overflow-hidden mb-6">
        <div className="p-4 border-b border-[#D9E1E8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#123456] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#2563EB]" />
              Active Multi-Leg Handover Strategy & Provider Executions
            </h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded bg-gray-100 text-gray-700">
            {legs.length} Configured Leg Sequences
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F6F8] text-[#123456] uppercase font-semibold border-b border-[#D9E1E8]">
              <tr>
                <th className="p-3">Seq</th>
                <th className="p-3">Shipment Ref</th>
                <th className="p-3">Leg Type</th>
                <th className="p-3">Mode</th>
                <th className="p-3">Assigned Provider</th>
                <th className="p-3">Origin Handover</th>
                <th className="p-3">Destination</th>
                <th className="p-3">Leg Cost</th>
                <th className="p-3">Handover Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1E8]">
              {legs.map((leg) => (
                <tr key={leg.id} className="hover:bg-gray-50/70 transition-colors">
                  <td className="p-3 font-bold text-[#123456]">#{leg.leg_sequence}</td>
                  <td className="p-3 font-medium text-[#2563EB]">
                    4PL-SHP-2026-0001
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 font-medium rounded bg-gray-100 text-gray-800 text-[11px]">
                      {leg.leg_type.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="p-3 font-semibold text-gray-700">{leg.transport_mode}</td>
                  <td className="p-3 font-medium text-[#123456]">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-gray-400" />
                      {leg.provider_name ?? 'Designated Carrier'}
                    </div>
                  </td>
                  <td className="p-3 text-gray-600 max-w-[180px] truncate">{leg.origin_point}</td>
                  <td className="p-3 text-gray-600 max-w-[180px] truncate">{leg.destination_point}</td>
                  <td className="p-3 font-bold text-gray-900">${parseFloat(leg.agreed_leg_cost_usd).toLocaleString()}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        leg.handover_status === 'HANDED_OVER'
                          ? 'bg-emerald-100 text-emerald-800'
                          : leg.handover_status === 'IN_PROGRESS'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {leg.handover_status.replace(/_/g, ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Carrier Evaluation & Sourcing Decision Log */}
      <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm p-4">
        <h3 className="text-sm font-bold text-[#123456] flex items-center gap-2 mb-3">
          <ShieldCheck className="w-4 h-4 text-[#0F9D8A]" />
          Provider Selection Audit Trail & Allocation Ledger
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {allocations.map((a) => (
            <div
              key={a.id}
              className={`p-3.5 rounded border ${
                a.is_selected
                  ? 'border-emerald-300 bg-emerald-50/40'
                  : 'border-gray-200 bg-gray-50/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-[#123456]">
                  {a.candidate_provider_name}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    a.is_selected
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {a.is_selected ? 'Selected / Awarded' : 'Evaluated Alternative'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-2 text-xs">
                <div>
                  <span className="text-[10px] text-gray-500 block">Quoted Leg Cost</span>
                  <span className="font-bold text-gray-800">${parseFloat(a.quoted_cost_usd).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 block">Transit Time</span>
                  <span className="font-bold text-gray-800">{a.estimated_transit_hours} hours</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 block">SLA Score</span>
                  <span className="font-bold text-emerald-700">{a.service_score}%</span>
                </div>
              </div>
              <p className="text-[11px] text-gray-600 mt-2.5 pt-2 border-t border-gray-200/60">
                <span className="font-medium">Algorithm Rationale:</span> {a.selection_reason}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FourplProviderOrchestrationPage;

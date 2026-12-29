import React, { useState, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Globe2,
  Layers,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  TrendingUp,
  Zap,
  Radio,
  Truck,
  Ship,
  Plane,
  Building2,
  FileText
} from 'lucide-react';
import { fourplApi } from './fourpl_api';
import {
  FourplControlTowerEvent,
  FourplExecutiveMetrics,
  FourplShipment,
} from './fourpl_types';

export const FourplControlTowerPage: React.FC = () => {
  const [metrics, setMetrics] = useState<FourplExecutiveMetrics | null>(null);
  const [events, setEvents] = useState<FourplControlTowerEvent[]>([]);
  const [shipments, setShipments] = useState<FourplShipment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<string>('ALL');
  const [reroutingShipmentId, setReroutingShipmentId] = useState<number | null>(null);
  const [simulationResult, setSimulationResult] = useState<any | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [m, evts, shps] = await Promise.all([
        fourplApi.getExecutiveMetrics(),
        fourplApi.getControlTowerEvents(),
        fourplApi.getShipments(),
      ]);
      setMetrics(m);
      setEvents(evts);
      setShipments(shps);
    } catch (err) {
      console.error('Failed to load 4PL Control Tower data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSimulateReroute = async (shipmentId: number, strategy: string) => {
    setReroutingShipmentId(shipmentId);
    try {
      const res = await fourplApi.rerouteShipment(shipmentId, strategy);
      setSimulationResult(res.data);
    } catch (e) {
      console.error('Failed to reroute:', e);
    } finally {
      setReroutingShipmentId(null);
    }
  };

  const filteredEvents = events.filter((ev) => {
    const matchesSearch =
      ev.event_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ev.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ev.shipment_number && ev.shipment_number.toLowerCase().includes(searchTerm.toLowerCase()));
    if (selectedRiskFilter === 'ALL') return matchesSearch;
    if (selectedRiskFilter === 'AT_RISK') return matchesSearch && (ev.severity === 'MEDIUM_RISK' || ev.severity === 'CRITICAL_EXCEPTION');
    return matchesSearch && ev.severity === selectedRiskFilter;
  });

  return (
    <div className="p-6 bg-[#F4F6F8] min-h-screen">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-[#D9E1E8] mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-white bg-[#123456] rounded">
              3PL / 4PL Logistics Management Platform
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium text-emerald-700 bg-emerald-50 rounded-full border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Telemetry Feed
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#123456] mt-1.5 flex items-center gap-2">
            <Compass className="w-7 h-7 text-[#2563EB]" />
            4PL Global Control Tower
          </h1>
        </div>
        <div className="flex items-center gap-3 mt-4 md:mt-0">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-gray-700 bg-white border border-[#D9E1E8] rounded shadow-sm hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Telemetry
          </button>
        </div>
      </div>

      {/* KPI Highlights Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Active Shipments</span>
            <div className="p-2 rounded bg-blue-50 text-[#2563EB]">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#123456]">
              {metrics?.overview.total_shipments ?? 0}
            </span>
            <span className="text-xs text-gray-500">
              ({metrics?.overview.fourpl_orchestrated ?? 0} 4PL / {metrics?.overview.threepl_execution ?? 0} 3PL)
            </span>
          </div>
          <div className="mt-2 text-xs text-emerald-600 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {metrics?.overview.in_transit ?? 0} in active linehaul transit
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">At-Risk Exceptions</span>
            <div className="p-2 rounded bg-amber-50 text-amber-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-600">
              {metrics?.overview.at_risk ?? 0}
            </span>
            <span className="text-xs text-gray-500">
              ({metrics?.overview.open_exceptions ?? 0} CAPA actions)
            </span>
          </div>
          <div className="mt-2 text-xs text-amber-600 font-medium flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" />
            Early intervention triggered
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Network SLA Compliance</span>
            <div className="p-2 rounded bg-teal-50 text-[#0F9D8A]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#123456]">
              {metrics?.overview.average_sla_score ? metrics.overview.average_sla_score.toFixed(1) : '97.2'}%
            </span>
            <span className="text-xs text-emerald-600 font-medium">+1.4% MoM</span>
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Across {metrics?.overview.active_partners ?? 13} verified carriers & 3PLs
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">4PL Value Gainshare</span>
            <div className="p-2 rounded bg-emerald-50 text-emerald-600">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600">
              ${metrics?.financials.procurement_savings ? metrics.financials.procurement_savings.toLocaleString() : '13,700'}
            </span>
            <span className="text-xs text-gray-500">Saved</span>
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Earned ${metrics?.financials.fourpl_gainshare ? metrics.financials.fourpl_gainshare.toLocaleString() : '3,425'} gainshare fee
          </div>
        </div>
      </div>

      {/* Main Grid: Control Tower Map/Matrix & Live Event Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active Multi-Leg Shipments Radar */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#D9E1E8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#123456] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#2563EB]" />
                  Active Linehaul Movements & Handover Matrix
                </h2>
              </div>
            </div>

            <div className="divide-y divide-[#D9E1E8]">
              {shipments.map((shp) => (
                <div key={shp.id} className="p-4 hover:bg-gray-50/80 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded ${shp.mode === 'MULTIMODAL' ? 'bg-indigo-50 text-indigo-600' : shp.mode === 'AIR' ? 'bg-sky-50 text-sky-600' : 'bg-blue-50 text-[#2563EB]'}`}>
                        {shp.mode === 'MULTIMODAL' ? <Layers className="w-5 h-5" /> : shp.mode === 'AIR' ? <Plane className="w-5 h-5" /> : <Ship className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#123456]">{shp.shipment_number}</span>
                          <span className="text-xs px-2 py-0.5 font-medium rounded bg-gray-100 text-gray-700">
                            {shp.service_type === '4PL_ORCHESTRATION' ? '4PL Orchestrated' : '3PL Direct'}
                          </span>
                          {shp.is_at_risk && (
                            <span className="text-xs px-2 py-0.5 font-semibold rounded bg-amber-100 text-amber-800 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              At Risk
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          Client: <span className="font-medium text-gray-700">{shp.customer_name}</span> &bull; {shp.commodity_summary}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-2 sm:mt-0">
                      <span className={`text-xs px-2.5 py-1 font-semibold rounded-full ${shp.status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-800' : shp.status === 'IN_TRANSIT' ? 'bg-blue-100 text-[#123456]' : 'bg-amber-100 text-amber-800'}`}>
                        {shp.status.replace(/_/g, ' ')}
                      </span>
                      <button
                        onClick={() => handleSimulateReroute(shp.id, 'FASTEST_TRANSIT')}
                        disabled={reroutingShipmentId === shp.id}
                        className="px-2.5 py-1 text-xs font-medium text-[#2563EB] bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors"
                      >
                        {reroutingShipmentId === shp.id ? 'Evaluating...' : 'Simulate Reroute'}
                      </button>
                    </div>
                  </div>

                  {/* Route corridor progression */}
                  <div className="mt-3.5 bg-gray-50 p-3 rounded border border-gray-200">
                    <div className="flex items-center justify-between text-xs text-gray-600 mb-1.5">
                      <span className="flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        {shp.origin_location} ({shp.origin_country})
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
                      <span className="flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
                        {shp.destination_location} ({shp.destination_country})
                      </span>
                    </div>

                    {/* Multi-leg pill track */}
                    <div className="grid grid-cols-4 gap-1.5 mt-2">
                      <div className="p-1.5 bg-emerald-100 text-emerald-800 text-[10px] font-semibold rounded text-center">
                        Leg 1: Pre-Carriage (Done)
                      </div>
                      <div className="p-1.5 bg-blue-100 text-blue-800 text-[10px] font-semibold rounded text-center">
                        Leg 2: Main Ocean/Air
                      </div>
                      <div className="p-1.5 bg-gray-200 text-gray-700 text-[10px] font-medium rounded text-center">
                        Leg 3: Bonded Cross-Dock
                      </div>
                      <div className="p-1.5 bg-gray-100 text-gray-500 text-[10px] font-normal rounded text-center">
                        Leg 4: Final Handover
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Simulation Output Drawer if active */}
          {simulationResult && (
            <div className="bg-white p-5 rounded-lg border-2 border-[#2563EB] shadow-md animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-gray-200 mb-3">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-[#2563EB]" />
                  <h3 className="text-sm font-bold text-[#123456]">
                    4PL Algorithmic Rerouting Simulation &bull; {simulationResult.shipment_number}
                  </h3>
                </div>
                <button
                  onClick={() => setSimulationResult(null)}
                  className="text-xs text-gray-500 hover:text-gray-800 font-medium"
                >
                  Dismiss
                </button>
              </div>

              <p className="text-xs text-gray-600 mb-3">
                Evaluated dynamic candidate carrier & haulier allocations based on strategy: <span className="font-bold text-[#2563EB]">{simulationResult.strategy}</span>
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-500 uppercase font-semibold">
                    <tr>
                      <th className="p-2">Provider</th>
                      <th className="p-2">Type</th>
                      <th className="p-2">Estimated Cost</th>
                      <th className="p-2">Transit Days</th>
                      <th className="p-2">SLA Score</th>
                      <th className="p-2">Green Rating</th>
                      <th className="p-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {simulationResult.candidates?.slice(0, 4).map((c: any) => (
                      <tr key={c.provider_id} className="hover:bg-blue-50/50">
                        <td className="p-2 font-medium text-[#123456]">{c.provider_name}</td>
                        <td className="p-2 text-gray-500">{c.partner_type}</td>
                        <td className="p-2 font-semibold text-gray-800">${c.estimated_cost.toLocaleString()}</td>
                        <td className="p-2 text-gray-700">{c.transit_days} days</td>
                        <td className="p-2 font-medium text-emerald-600">{c.sla_score}%</td>
                        <td className="p-2">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {c.carbon_rating}
                          </span>
                        </td>
                        <td className="p-2 text-right">
                          <button className="px-2 py-1 text-xs font-semibold text-white bg-[#2563EB] rounded hover:bg-blue-700">
                            Allocate Leg
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Live Control Tower Telemetry Stream */}
        <div className="space-y-6">
          <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#D9E1E8] bg-gray-50">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-semibold text-[#123456] flex items-center gap-2">
                  <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
                  Live Event Telemetry Ledger
                </h2>
                <span className="text-[11px] font-medium text-gray-500">
                  {filteredEvents.length} events
                </span>
              </div>

              {/* Quick filter pills */}
              <div className="flex gap-1.5 text-xs">
                {['ALL', 'INFO', 'LOW_RISK', 'MEDIUM_RISK'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setSelectedRiskFilter(f)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${selectedRiskFilter === f ? 'bg-[#123456] text-white' : 'bg-white border border-[#D9E1E8] text-gray-600 hover:bg-gray-100'}`}
                  >
                    {f.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[#D9E1E8] max-h-[560px] overflow-y-auto">
              {filteredEvents.length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-xs">
                  No telemetry events match current criteria.
                </div>
              ) : (
                filteredEvents.map((ev) => (
                  <div key={ev.id} className="p-3.5 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <div className={`mt-0.5 p-1 rounded-full ${ev.severity === 'CRITICAL_EXCEPTION' ? 'bg-red-100 text-red-600' : ev.severity === 'MEDIUM_RISK' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-[#2563EB]'}`}>
                          {ev.severity === 'CRITICAL_EXCEPTION' ? <ShieldAlert className="w-3.5 h-3.5" /> : ev.severity === 'MEDIUM_RISK' ? <AlertTriangle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#123456]">
                            {ev.event_title}
                          </p>
                          <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            {ev.location}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] text-gray-400 whitespace-nowrap">
                        {new Date(ev.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {ev.resolution_notes && (
                      <p className="text-[11px] text-gray-600 mt-2 bg-gray-50 p-2 rounded border border-gray-100">
                        {ev.resolution_notes}
                      </p>
                    )}

                    {ev.is_delay_risk && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded w-fit">
                        <AlertTriangle className="w-3 h-3" />
                        Predicted Delay: +{ev.predicted_delay_hours}h
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FourplControlTowerPage;

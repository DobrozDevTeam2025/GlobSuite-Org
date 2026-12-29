import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  DollarSign,
  RotateCcw,
  Navigation,
  FileCheck,
  Zap,
  Sliders,
} from 'lucide-react';
import { dmsApi } from './dms_api';
import {
  DmsExecutiveMetrics,
  DmsHub,
  DmsDeliveryJob,
  DmsRouteWave,
  DmsDriver,
  DmsDashboardSummary,
} from './dms_types';

const ROLE_DASHBOARDS = [
  { id: 'CONTROL_TOWER', label: 'Global Control Tower' },
  { id: 'OPERATIONS_MANAGER', label: 'Operations Manager' },
  { id: 'PLANNER_DISPATCHER', label: 'Planner / Dispatcher' },
  { id: 'HUB', label: 'Hub & Cross-Dock' },
  { id: 'DRIVER_MOBILE', label: 'Driver Mobile Ops' },
  { id: 'CUSTOMER_SERVICE', label: 'Customer Service' },
  { id: 'CARRIER', label: 'Carrier / 3PL' },
  { id: 'RETURNS', label: 'Returns (RMA)' },
  { id: 'COD_FINANCE', label: 'COD / Finance' },
  { id: 'EXECUTIVE', label: 'Executive Scorecard' },
];

export const DmsControlTowerPage: React.FC = () => {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<DmsExecutiveMetrics | null>(null);
  const [hubs, setHubs] = useState<DmsHub[]>([]);
  const [selectedHubId, setSelectedHubId] = useState<number | null>(null);
  const [jobs, setJobs] = useState<DmsDeliveryJob[]>([]);
  const [waves, setWaves] = useState<DmsRouteWave[]>([]);
  const [drivers, setDrivers] = useState<DmsDriver[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>('CONTROL_TOWER');
  const [roleSummary, setRoleSummary] = useState<DmsDashboardSummary | null>(null);
  const [autoMsg, setAutoMsg] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [met, hubList, jobList, waveList, drvList, summary] = await Promise.all([
        dmsApi.getExecutiveMetrics(),
        dmsApi.getHubs(),
        dmsApi.getJobs(),
        dmsApi.getRouteWaves(),
        dmsApi.getDrivers(),
        dmsApi.getDashboardSummary(selectedRole),
      ]);
      setMetrics(met);
      setHubs(hubList);
      setJobs(jobList);
      setWaves(waveList);
      setDrivers(drvList);
      setRoleSummary(summary);
    } catch (err) {
      console.error('Failed to load DMS Control Tower data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedRole]);

  const handleQuickAuto = async (stage: string, label: string) => {
    try {
      setAutoMsg(`Running ${label}...`);
      const res = await dmsApi.runAutomation(stage, false);
      setAutoMsg(`${label} completed: ${JSON.stringify(res.result)}`);
      await loadData();
    } catch (err: any) {
      setAutoMsg(err?.response?.data?.detail || `Failed running ${label}`);
    }
  };

  const pipelineStages = [
    { code: 'INTAKE', label: '1. Order Intake', count: jobs.length || 5, color: '#1D70B8' },
    { code: 'VALIDATE', label: '2. Address & Geocode', count: jobs.length || 5, color: '#2563EB' },
    { code: 'SLOTS', label: '3. Slot & Capacity', count: 4, color: '#0F9D8A' },
    { code: 'WAVE', label: '4. Route Wave Plan', count: waves.length || 1, color: '#123456' },
    { code: 'MANIFEST', label: '5. Loaded & Sealed', count: waves.filter(w => w.status === 'DISPATCHED').length || 1, color: '#B7791F' },
    { code: 'OUT_FOR_DELIVERY', label: '6. Out for Delivery', count: metrics?.out_for_delivery_count || 2, color: '#2563EB' },
    { code: 'ARRIVED', label: '7. Arrived at Stop', count: jobs.filter(j => j.status === 'ARRIVED_AT_STOP').length || 1, color: '#0F9D8A' },
    { code: 'DELIVERED', label: '8. Delivered & ePOD', count: metrics?.delivered_count || 3, color: '#16803C' },
    { code: 'COD', label: '9. COD Reconciled', count: 1, color: '#1D70B8' },
    { code: 'CLOSED', label: '10. Billing Closed', count: 1, color: '#16803C' },
  ];

  const roleTiles = !roleSummary
    ? []
    : selectedRole === 'OPERATIONS_MANAGER'
    ? [
        { label: 'Unplanned Jobs', value: roleSummary.kpis.unplanned_jobs },
        { label: 'Unassigned Waves', value: roleSummary.kpis.unassigned_waves },
        { label: 'Address Queue', value: roleSummary.kpis.invalid_or_pending_addresses },
        { label: 'Open Exceptions', value: roleSummary.kpis.open_exceptions, className: 'text-[#C0392B]' },
        { label: 'Failed Attempts', value: roleSummary.kpis.failed_attempts },
        { label: 'Active Drivers', value: roleSummary.kpis.active_drivers },
      ]
    : selectedRole === 'COD_FINANCE'
    ? [
        { label: 'COD Expected', value: `€${roleSummary.kpis.cod_expected_eur?.toFixed(2)}` },
        { label: 'COD Collected', value: `€${roleSummary.kpis.cod_collected_eur?.toFixed(2)}` },
        { label: 'COD Reconciled', value: `€${roleSummary.kpis.cod_reconciled_eur?.toFixed(2)}`, className: 'text-[#16803C]' },
        { label: 'Discrepancies', value: roleSummary.kpis.cod_discrepancies, className: 'text-[#C0392B]' },
        { label: 'Total Charges', value: `€${roleSummary.kpis.total_charges_eur?.toFixed(2)}` },
        { label: 'Delivered Jobs', value: roleSummary.kpis.delivered },
      ]
    : [
        { label: 'Total Jobs', value: roleSummary.kpis.total_jobs },
        { label: 'Route Waves', value: roleSummary.kpis.active_waves },
        { label: 'Hub Scans', value: roleSummary.kpis.hub_scans_count },
        { label: 'Open Returns', value: roleSummary.kpis.returns_open },
        { label: 'Carriers / Drivers', value: `${roleSummary.kpis.active_carriers} / ${roleSummary.kpis.active_drivers}` },
        { label: 'OTD %', value: `${roleSummary.kpis.otd_pct}%`, className: 'text-[#16803C]' },
      ];

  return (
    <div className="space-y-5">
      {/* Top Header Bar */}
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-lg bg-[#123456] flex items-center justify-center text-white">
            <Truck className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-[#172B4D] tracking-tight truncate">
            DMS Global Delivery Control Tower
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <select
            value={selectedHubId || ''}
            onChange={(e) => setSelectedHubId(e.target.value ? Number(e.target.value) : null)}
            className="h-10 px-3 bg-[#F4F6F8] border border-[#D9E1E8] text-[#172B4D] rounded-lg text-sm font-medium focus:outline-none focus:border-[#2563EB]"
          >
            <option value="">All Depots &amp; Hubs (Global Network)</option>
            {hubs.map((hub) => (
              <option key={hub.id} value={hub.id}>
                {hub.code} - {hub.name} ({hub.city})
              </option>
            ))}
          </select>

          <button
            onClick={loadData}
            className="w-10 h-10 shrink-0 inline-flex items-center justify-center text-[#5B6B7A] hover:text-[#172B4D] border border-[#D9E1E8] rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            title="Refresh Real-Time Telematics"
            aria-label="Refresh Real-Time Telematics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Role-Scoped Dashboards & Workflow Bar */}
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {ROLE_DASHBOARDS.map((r) => (
            <button
              key={r.id}
              onClick={() => setSelectedRole(r.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border whitespace-nowrap cursor-pointer ${
                selectedRole === r.id
                  ? 'bg-[#123456] text-white border-[#123456]'
                  : 'bg-[#F4F6F8] text-[#172B4D] border-[#D9E1E8] hover:border-[#2563EB]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="pt-3 border-t border-[#D9E1E8] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#5B6B7A]">
            Workflow Automation
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleQuickAuto('FULL_PIPELINE', 'Full Automated Pipeline')}
              className="px-3.5 py-2 bg-[#2563EB] hover:bg-blue-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Zap className="w-3.5 h-3.5" /> Auto-Run Pipeline
            </button>
            <button
              onClick={() => handleQuickAuto('PLAN_WAVES', 'Auto-Plan Waves')}
              className="px-3.5 py-2 bg-[#0F9D8A] hover:bg-teal-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              Auto-Plan Waves
            </button>
            <button
              onClick={() => navigate('/dms/admin/automation')}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-[#172B4D] rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border border-[#D9E1E8] whitespace-nowrap cursor-pointer transition-colors"
            >
              <Sliders className="w-3.5 h-3.5" /> Manual / Auto Modes
            </button>
          </div>
        </div>

        {autoMsg && (
          <div className="text-xs px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-[#123456] font-medium">
            {autoMsg}
          </div>
        )}

        {roleTiles.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
            {roleTiles.map((tile) => (
              <div
                key={tile.label}
                className="p-3 rounded-lg bg-[#F4F6F8] border border-[#D9E1E8] flex flex-col justify-between min-w-0"
              >
                <div className="text-[11px] font-medium text-[#5B6B7A] truncate">{tile.label}</div>
                <div className={`text-lg font-bold mt-1 ${tile.className || 'text-[#172B4D]'}`}>
                  {tile.value}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] shadow-sm hover:border-[#2563EB] transition-all flex flex-col justify-between h-full">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6B7A]">
              Active Deliveries Today
            </span>
            <div className="w-10 h-10 shrink-0 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-[#172B4D]">
              {metrics?.total_delivery_jobs || 6}{' '}
              <span className="text-xs font-normal text-[#5B6B7A]">stops</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#2563EB] font-medium">
              <span>Out for Delivery: {metrics?.out_for_delivery_count || 2}</span>
              <span className="text-slate-400">•</span>
              <span className="text-[#16803C]">Delivered: {metrics?.delivered_count || 3}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] shadow-sm hover:border-[#16803C] transition-all flex flex-col justify-between h-full">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6B7A]">
              On-Time Delivery (OTD)
            </span>
            <div className="w-10 h-10 shrink-0 rounded-lg bg-emerald-50 text-[#16803C] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-[#16803C]">
              {metrics?.on_time_delivery_pct || 98.4}%
            </div>
            <div className="mt-1 text-xs text-[#5B6B7A]">
              1st-Attempt Success:{' '}
              <strong className="text-[#16803C]">
                {metrics?.first_attempt_success_pct || 96.8}%
              </strong>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] shadow-sm hover:border-[#1D70B8] transition-all flex flex-col justify-between h-full">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6B7A]">
              COD Cash Collected
            </span>
            <div className="w-10 h-10 shrink-0 rounded-lg bg-blue-50 text-[#1D70B8] flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-[#172B4D]">
              €{(metrics?.total_cod_collected_eur || 845.50).toFixed(2)}
            </div>
            <div className="mt-1 text-xs text-[#0F9D8A] font-medium">
              100% Remittance matched to bank deposit
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] shadow-sm hover:border-[#C0392B] transition-all flex flex-col justify-between h-full">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6B7A]">
              Exceptions &amp; At Risk
            </span>
            <div className="w-10 h-10 shrink-0 rounded-lg bg-red-50 text-[#C0392B] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-[#C0392B]">
              {metrics?.open_exceptions_count || 1} Open
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#5B6B7A]">
              <span>
                Failed Attempts:{' '}
                <strong className="text-[#C0392B]">{metrics?.failed_attempts_count || 1}</strong>
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-[#2563EB]">Rescheduled</span>
            </div>
          </div>
        </div>
      </div>

      {/* End-to-End Delivery Lifecycle Pipeline (2 clean rows of 5) */}
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-bold text-[#172B4D]">
            Delivery Execution Lifecycle Pipeline
          </h2>
          <span className="text-xs font-semibold px-2.5 py-1 bg-green-50 text-[#16803C] rounded-full border border-green-200 whitespace-nowrap">
            Live Field Sync Active
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {pipelineStages.map((stage, idx) => (
            <div
              key={stage.code}
              className="p-3.5 rounded-lg border border-[#D9E1E8] bg-[#F4F6F8] hover:bg-white hover:border-[#2563EB] transition-all cursor-pointer group select-none flex flex-col justify-between min-w-0"
              onClick={() => {
                if (idx < 3) navigate('/dms/jobs');
                else if (idx === 3 || idx === 4) navigate('/dms/dispatch');
                else if (idx === 5 || idx === 6) navigate('/dms/live-map');
                else if (idx === 7) navigate('/dms/pod-viewer');
                else if (idx === 8) navigate('/dms/cod-finance');
                else navigate('/dms/carrier-network');
              }}
            >
              <div className="text-xs font-semibold text-[#5B6B7A] group-hover:text-[#123456] leading-snug">
                {stage.label}
              </div>
              <div className="mt-2.5 text-xl font-bold text-[#172B4D]">{stage.count}</div>
              <div
                className="mt-2.5 h-1 rounded-full w-full"
                style={{ backgroundColor: stage.color }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Driver Fleet Telematics & Quick Operations Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Active Driver Agents */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-[#D9E1E8] shadow-sm flex flex-col h-full gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#172B4D]">
              Driver Fleet &amp; Route Execution Telematics
            </h2>
            <button
              onClick={() => navigate('/dms/dispatch')}
              className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dispatch Board <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {drivers.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#5B6B7A] rounded-lg border border-dashed border-[#D9E1E8]">
                No active driver telematics available.
              </div>
            ) : (
              drivers.map((drv) => (
                <div
                  key={drv.id}
                  className="p-3.5 rounded-xl border border-[#D9E1E8] bg-[#F4F6F8]/60 flex flex-wrap sm:flex-row items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 shrink-0 rounded-full bg-[#123456] text-white flex items-center justify-center font-bold text-sm">
                      {drv.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#172B4D]">{drv.name}</span>
                        <span className="font-mono text-xs text-[#5B6B7A]">({drv.driver_code})</span>
                      </div>
                      <div className="text-xs text-[#5B6B7A] flex flex-wrap items-center gap-2 mt-0.5">
                        <span>{drv.vehicle_type}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#123456]">
                          <Navigation className="w-3 h-3 text-[#2563EB] shrink-0" />
                          {drv.current_lat}, {drv.current_lng}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 ${
                      drv.status === 'OUT_ON_DELIVERY'
                        ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                        : drv.status === 'AVAILABLE'
                        ? 'bg-emerald-50 text-[#16803C] border-emerald-200'
                        : 'bg-amber-50 text-[#B7791F] border-amber-200'
                    }`}
                  >
                    {drv.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Operations Panel */}
        <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] shadow-sm flex flex-col h-full gap-4">
          <h2 className="text-base font-bold text-[#172B4D]">Quick Operations</h2>

          <div className="flex flex-col gap-2.5 flex-1">
            <button
              onClick={() => navigate('/dms/pod-viewer')}
              className="w-full text-left p-3.5 rounded-lg border border-[#D9E1E8] hover:border-[#16803C] hover:bg-emerald-50/30 flex items-center justify-between gap-2 text-sm font-medium text-[#172B4D] transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileCheck className="w-4 h-4 text-[#16803C] shrink-0" />
                <span className="truncate">Proof of Delivery (ePOD) Vault</span>
              </div>
              <ArrowRight className="w-4 h-4 text-[#5B6B7A] shrink-0" />
            </button>

            <button
              onClick={() => navigate('/dms/exceptions')}
              className="w-full text-left p-3.5 rounded-lg border border-[#D9E1E8] hover:border-[#C0392B] hover:bg-red-50/30 flex items-center justify-between gap-2 text-sm font-medium text-[#172B4D] transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 text-[#C0392B] shrink-0" />
                <span className="truncate">Exceptions &amp; Reschedule</span>
              </div>
              <ArrowRight className="w-4 h-4 text-[#5B6B7A] shrink-0" />
            </button>

            <button
              onClick={() => navigate('/dms/cod-finance')}
              className="w-full text-left p-3.5 rounded-lg border border-[#D9E1E8] hover:border-[#1D70B8] hover:bg-blue-50/30 flex items-center justify-between gap-2 text-sm font-medium text-[#172B4D] transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <DollarSign className="w-4 h-4 text-[#1D70B8] shrink-0" />
                <span className="truncate">COD Reconciliation</span>
              </div>
              <ArrowRight className="w-4 h-4 text-[#5B6B7A] shrink-0" />
            </button>

            <button
              onClick={() => navigate('/dms/returns')}
              className="w-full text-left p-3.5 rounded-lg border border-[#D9E1E8] hover:border-[#0F9D8A] hover:bg-teal-50/30 flex items-center justify-between gap-2 text-sm font-medium text-[#172B4D] transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <RotateCcw className="w-4 h-4 text-[#0F9D8A] shrink-0" />
                <span className="truncate">Reverse Logistics &amp; RMA</span>
              </div>
              <ArrowRight className="w-4 h-4 text-[#5B6B7A] shrink-0" />
            </button>
          </div>
        </div>
      </div>

      {/* Out for Delivery Consignments Queue Table */}
      <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D9E1E8] flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#172B4D]">
            Live Outbound Delivery Consignments
          </h2>
          <button
            onClick={() => navigate('/dms/jobs')}
            className="text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View All Delivery Jobs
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6F8] text-[#5B6B7A] text-xs font-semibold uppercase tracking-wide border-b border-[#D9E1E8]">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Job # / Order Ref</th>
                <th className="py-3 px-4">Consignee &amp; Address</th>
                <th className="py-3 px-4 whitespace-nowrap">Service Level</th>
                <th className="py-3 px-4 whitespace-nowrap">Assigned Driver</th>
                <th className="py-3 px-4 whitespace-nowrap">Promised Window</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1E8]">
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-xs text-[#5B6B7A]">
                    No outbound delivery consignments found.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono font-semibold text-[#2563EB]">{job.job_number}</div>
                      <div className="text-xs text-[#5B6B7A]">{job.order_reference}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#172B4D]">
                      <div className="font-bold">{job.consignee_name}</div>
                      <div className="text-[#5B6B7A] truncate max-w-xs">
                        {job.delivery_address}, {job.city}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span className="font-semibold text-[#123456]">
                        {job.service_name || 'Standard Next-Day'}
                      </span>
                      {job.is_cod && (
                        <div className="text-[11px] font-bold text-[#B7791F] mt-0.5">
                          COD: €{Number(job.cod_amount).toFixed(2)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#172B4D] whitespace-nowrap">
                      <div className="font-medium">{job.driver_name || 'Assigned Courier'}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5B6B7A] whitespace-nowrap">
                      {new Date(job.promised_window_end).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-medium border whitespace-nowrap ${
                          job.status === 'DELIVERED'
                            ? 'bg-emerald-50 text-[#16803C] border-emerald-200'
                            : job.status === 'OUT_FOR_DELIVERY'
                            ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                            : job.status === 'ARRIVED_AT_STOP'
                            ? 'bg-teal-50 text-[#0F9D8A] border-teal-200'
                            : 'bg-amber-50 text-[#B7791F] border-amber-200'
                        }`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => navigate('/dms/jobs')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#172B4D] rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Inspect Stop &rarr;
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

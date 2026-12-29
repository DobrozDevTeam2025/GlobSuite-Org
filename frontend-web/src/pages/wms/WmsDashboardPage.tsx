import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Warehouse, Boxes, ArrowDownToLine, ArrowUpFromLine, ShieldAlert,
  DollarSign, ClipboardCheck, RefreshCw, Activity,
} from 'lucide-react';
import { wmsApi } from './wms_api';
import { wmsEnterpriseApi } from './wms_enterprise_api';
import { WmsWarehouse, WmsZone, WmsExecutiveMetrics } from './wms_types';

const ROLE_VIEWS = [
  { key: 'warehouse_manager', label: 'Warehouse Manager' },
  { key: 'platform_super_admin', label: 'Platform Super Admin' },
  { key: 'company_admin', label: 'Company Admin' },
  { key: 'supervisor', label: 'Warehouse Supervisor' },
  { key: 'inbound_manager', label: 'Inbound Manager' },
  { key: 'receiving_clerk', label: 'Receiving Clerk' },
  { key: 'inventory_controller', label: 'Inventory Controller' },
  { key: 'picker', label: 'Picker' },
  { key: 'packer', label: 'Packer' },
  { key: 'forklift_operator', label: 'Forklift / Equipment Operator' },
  { key: 'quality_inspector', label: 'Quality Inspector' },
  { key: 'returns_operator', label: 'Returns Operator' },
  { key: 'finance_billing', label: 'Finance / Billing User' },
  { key: 'customer_client', label: 'Customer / Client User' },
  { key: 'auditor_compliance', label: 'Auditor / Compliance Officer' },
];

export const WmsDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [warehouses, setWarehouses] = useState<WmsWarehouse[]>([]);
  const [zones, setZones] = useState<WmsZone[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<number | null>(null);
  const [selectedPersona, setSelectedPersona] = useState<string>('warehouse_manager');
  const [personaData, setPersonaData] = useState<any>(null);
  const [metrics, setMetrics] = useState<WmsExecutiveMetrics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [whs, zns, met, pers] = await Promise.all([
        wmsApi.getWarehouses(),
        wmsApi.getZones(selectedWarehouseId || undefined),
        wmsEnterpriseApi.getScopedExecutiveMetrics(selectedWarehouseId || undefined),
        wmsEnterpriseApi.getPersonaWorkspace(selectedPersona, selectedWarehouseId || undefined),
      ]);
      setWarehouses(whs);
      setZones(zns);
      setMetrics(met);
      setPersonaData(pers);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to load WMS command center telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const handler = (e: any) => {
      setSelectedWarehouseId(e?.detail?.warehouseId ?? null);
    };
    window.addEventListener('wms-context-changed', handler);
    return () => window.removeEventListener('wms-context-changed', handler);
  }, [selectedWarehouseId, selectedPersona]);

  const metricCards = [
    {
      label: 'Total Inventory On Hand',
      value: metrics?.total_on_hand ?? 0,
      sub: `${metrics?.total_available ?? 0} ATP • ${metrics?.total_allocated ?? 0} Allocated`,
      icon: Boxes,
      tone: 'text-[#123456]',
      onClick: () => navigate('/wms/inventory'),
    },
    {
      label: 'Inbound ASNs Pending',
      value: metrics?.pending_asns ?? 0,
      sub: 'Scheduled / At Dock / Gate',
      icon: ArrowDownToLine,
      tone: 'text-[#0F9D8A]',
      onClick: () => navigate('/wms/inbound'),
    },
    {
      label: 'Active Outbound Orders',
      value: metrics?.active_orders ?? 0,
      sub: `${metrics?.dispatched_orders ?? 0} Dispatched`,
      icon: ArrowUpFromLine,
      tone: 'text-[#2563EB]',
      onClick: () => navigate('/wms/outbound'),
    },
    {
      label: 'Open Warehouse Tasks',
      value: metrics?.open_tasks ?? 0,
      sub: `${metrics?.completed_tasks ?? 0} Completed`,
      icon: ClipboardCheck,
      tone: 'text-[#1D70B8]',
      onClick: () => navigate('/wms/tasks'),
    },
    {
      label: 'Active Quarantine Holds',
      value: metrics?.active_holds ?? 0,
      sub: 'Allocation blocked by QC / Hold',
      icon: ShieldAlert,
      tone: 'text-[#C0392B]',
      onClick: () => navigate('/wms/quality'),
    },
    {
      label: '3PL Billing Accrued / Total',
      value: `$${Number(metrics?.total_3pl_revenue ?? 0).toFixed(2)}`,
      sub: `${metrics?.space_utilization_pct ?? 0}% Bin Utilization`,
      icon: DollarSign,
      tone: 'text-[#16803C]',
      onClick: () => navigate('/wms/billing'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#123456] flex items-center justify-center text-white font-bold">
            <Warehouse className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#172B4D]">WMS Executive Command Tower</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedPersona}
            onChange={(e) => setSelectedPersona(e.target.value)}
            aria-label="Role Dashboard Perspective"
            className="px-3 py-2 bg-[#F4F6F8] border border-[#D9E1E8] text-[#172B4D] rounded-lg text-sm font-medium focus:outline-none focus:border-[#2563EB]"
          >
            {ROLE_VIEWS.map((rv) => (
              <option key={rv.key} value={rv.key}>
                Role View: {rv.label}
              </option>
            ))}
          </select>

          <select
            value={selectedWarehouseId || ''}
            onChange={(e) => setSelectedWarehouseId(e.target.value ? Number(e.target.value) : null)}
            aria-label="Facility Filter"
            className="px-3 py-2 bg-[#F4F6F8] border border-[#D9E1E8] text-[#172B4D] rounded-lg text-sm font-medium focus:outline-none focus:border-[#2563EB]"
          >
            <option value="">All Facilities (Global Network)</option>
            {warehouses.map((wh) => (
              <option key={wh.id} value={wh.id}>
                {wh.code} — {wh.name} ({wh.city}, {wh.country})
              </option>
            ))}
          </select>

          <button
            onClick={loadData}
            className="px-3 py-2 bg-[#123456] hover:bg-[#0B1F33] text-white rounded-lg text-sm font-medium flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-[#C0392B]">
          {error}
        </div>
      )}

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              onClick={card.onClick}
              className="text-left bg-white p-5 rounded-xl border border-[#D9E1E8] shadow-sm hover:border-[#2563EB] transition group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#5B6B7A]">
                  {card.label}
                </span>
                <Icon className={`w-5 h-5 ${card.tone}`} />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#172B4D]">{card.value}</div>
              <div className="mt-1 text-xs text-[#5B6B7A]">{card.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Role-Based Operational Queue & Warehouse Zone Utilization */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#172B4D]">Warehouse Storage Zones & Cold Chain Topology</h2>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded bg-[#F4F6F8] border border-[#D9E1E8] text-[#123456]">
              {zones.length} Active Zones
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {zones.map((z) => (
              <div key={z.id} className="p-3.5 rounded-lg border border-[#D9E1E8] bg-[#F4F6F8]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-[#123456]">{z.code} — {z.name}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white border border-[#D9E1E8]">
                    {z.temperature_class}
                  </span>
                </div>
                <div className="mt-1 text-xs text-[#5B6B7A] flex items-center justify-between">
                  <span>{z.zone_type}</span>
                  <span className="text-[#16803C] font-semibold">{z.is_active ? 'Active' : 'Inactive'}</span>
                </div>
              </div>
            ))}
            {zones.length === 0 && !loading && (
              <div className="col-span-2 text-sm text-[#5B6B7A] py-4 text-center">No zones found for selected facility.</div>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#2563EB]" />
            <h2 className="text-base font-bold text-[#172B4D]">Role Queue Summary</h2>
          </div>
          {personaData && (
            <>
              <div className="text-xs text-[#5B6B7A]">
                Viewing queue for <strong className="text-[#123456]">{selectedPersona.replace(/_/g, ' ').toUpperCase()}</strong>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(personaData.metrics || {}).map(([k, v]) => (
                  <div key={k} className="p-2.5 rounded-lg bg-[#F4F6F8] border border-[#D9E1E8]">
                    <div className="text-[10px] uppercase text-[#5B6B7A] font-semibold">{k.replace(/_/g, ' ')}</div>
                    <div className="text-base font-bold text-[#123456]">{String(v)}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {(personaData.queues || []).map((q: any, idx: number) => (
                  <div key={idx} className="p-2 rounded bg-[#F4F6F8] text-xs flex justify-between items-center">
                    <span className="font-semibold text-[#172B4D]">
                      {q.order_number || q.asn_number || q.task_number || q.hold_number || q.rma_number || q.activity_number || q.entity_id}
                    </span>
                    <span className="text-[#5B6B7A]">{q.status || q.billing_status || q.new_state}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

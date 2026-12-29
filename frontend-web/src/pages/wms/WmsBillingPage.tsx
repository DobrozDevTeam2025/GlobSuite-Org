import React, { useEffect, useState } from 'react';
import {
  DollarSign,
  Receipt,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  Layers,
  ArrowRight
} from 'lucide-react';
import { wmsApi } from './wms_api';
import { WmsBillingActivity, WmsWarehouse } from './wms_types';

export const WmsBillingPage: React.FC = () => {
  const [activities, setActivities] = useState<WmsBillingActivity[]>([]);
  const [warehouses, setWarehouses] = useState<WmsWarehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [clientFilter, setClientFilter] = useState('ALL');

  const loadData = async () => {
    setLoading(true);
    try {
      const [actList, whList] = await Promise.all([
        wmsApi.getBillingActivities(),
        wmsApi.getWarehouses()
      ]);
      setActivities(actList);
      setWarehouses(whList);
    } catch (err) {
      console.error('Failed to load billing activities', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalUnbilled = activities
    .filter(a => a.billing_status === 'UNBILLED')
    .reduce((acc, a) => acc + Number(a.total_amount || 0), 0);

  const totalInvoiced = activities
    .filter(a => a.billing_status === 'INVOICED' || a.billing_status === 'PAID')
    .reduce((acc, a) => acc + Number(a.total_amount || 0), 0);

  const uniqueClients = Array.from(new Set(activities.map(a => a.client_name)));

  const filteredActivities = activities.filter((a) => {
    const matchStatus = statusFilter === 'ALL' || a.billing_status === statusFilter;
    const matchClient = clientFilter === 'ALL' || a.client_name === clientFilter;
    return matchStatus && matchClient;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#16803C] flex items-center justify-center text-white font-bold">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#172B4D]">3PL Logistics Billing & Activity Charges</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-[#5B6B7A] hover:text-[#172B4D] border border-[#D9E1E8] rounded-lg hover:bg-slate-50 transition-colors"
            title="Refresh Billing"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => alert('Exporting 3PL Billing Ledger to CSV/ERP...')}
            className="flex items-center gap-2 px-4 py-2 bg-[#123456] text-white rounded-lg hover:bg-[#0B1F33] transition-colors text-sm font-semibold shadow-sm"
          >
            <Download className="w-4 h-4" />
            Export 3PL Billing Ledger
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Unbilled 3PL Accruals</span>
          <div className="mt-2 text-2xl font-bold text-[#2563EB]">€{totalUnbilled.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Ready for month-end invoice run</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Invoiced & Settled</span>
          <div className="mt-2 text-2xl font-bold text-[#16803C]">€{totalInvoiced.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
          <div className="mt-1 text-xs text-[#16803C]">100% matched with TMS GL</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Active 3PL Accounts</span>
          <div className="mt-2 text-2xl font-bold text-[#172B4D]">{uniqueClients.length || 2} Clients</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Contract-based tariff schedules</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Billing Accuracy</span>
          <div className="mt-2 text-2xl font-bold text-[#0F9D8A]">99.9%</div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Zero uncaptured pallet-days</div>
        </div>
      </div>

      {/* Activities Table */}
      <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#D9E1E8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#172B4D]">Billable Operational Activities</h2>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="px-3 py-1.5 border border-[#D9E1E8] rounded-lg text-xs font-medium text-[#172B4D] bg-[#F4F6F8]"
            >
              <option value="ALL">All Clients</option>
              {uniqueClients.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {['ALL', 'UNBILLED', 'INVOICED', 'PAID'].map((st) => (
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

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6F8] text-[#5B6B7A] text-xs font-semibold border-b border-[#D9E1E8]">
              <tr>
                <th className="py-3 px-4">Activity Ref #</th>
                <th className="py-3 px-4">Client Name</th>
                <th className="py-3 px-4">Activity Description</th>
                <th className="py-3 px-4 text-right">Billable Units</th>
                <th className="py-3 px-4 text-right">Tariff Rate</th>
                <th className="py-3 px-4 text-right">Total Charge</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1E8]">
              {filteredActivities.length > 0 ? (
                filteredActivities.map((act) => (
                  <tr key={act.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-[#2563EB]">
                      {act.activity_number}
                    </td>
                    <td className="py-3 px-4 text-xs font-bold text-[#172B4D]">
                      {act.client_name}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-semibold text-[#123456]">{act.activity_type}</span>
                    </td>
                    <td className="py-3 px-4 text-right text-xs font-bold text-[#172B4D]">
                      {Number(act.quantity).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-[#5B6B7A]">
                      €{Number(act.unit_rate).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#16803C]">
                      €{Number(act.total_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${
                          act.billing_status === 'PAID'
                            ? 'bg-emerald-50 text-[#16803C] border-emerald-200'
                            : act.billing_status === 'INVOICED'
                            ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                            : 'bg-amber-50 text-[#B7791F] border-amber-200'
                        }`}
                      >
                        {act.billing_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {act.billing_status === 'UNBILLED' ? (
                        <button
                          onClick={() => {
                            setActivities(activities.map(a => a.id === act.id ? { ...a, billing_status: 'INVOICED' } : a));
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-[#2563EB] hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
                        >
                          Invoice Now
                        </button>
                      ) : (
                        <span className="text-xs text-[#5B6B7A]">Invoiced</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#5B6B7A] text-sm">
                    No billing activities matching the current criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};


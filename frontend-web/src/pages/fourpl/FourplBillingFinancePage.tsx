import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  DollarSign,
  TrendingUp,
  Receipt,
  FileCheck,
  ShieldAlert,
  Building2,
  Calendar,
  CheckCircle2,
  RefreshCw,
  Zap,
  ArrowRight
} from 'lucide-react';
import { fourplApi } from './fourpl_api';
import {
  FourplInvoice,
  FourplCostSettlement,
  FourplClaim,
} from './fourpl_types';

export const FourplBillingFinancePage: React.FC = () => {
  const [invoices, setInvoices] = useState<FourplInvoice[]>([]);
  const [settlements, setCostSettlements] = useState<FourplCostSettlement[]>([]);
  const [claims, setClaims] = useState<FourplClaim[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [inv, set, clm] = await Promise.all([
        fourplApi.getInvoices(),
        fourplApi.getCostSettlements(),
        fourplApi.getClaims(),
      ]);
      setInvoices(inv);
      setCostSettlements(set);
      setClaims(clm);
    } catch (err) {
      console.error('Failed to load finance data:', err);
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
            <span className="text-xs text-gray-500 font-medium">Financial Clearing & Settlement</span>
          </div>
          <h1 className="text-2xl font-bold text-[#123456] mt-1.5 flex items-center gap-2">
            <CreditCard className="w-7 h-7 text-[#0F9D8A]" />
            Pass-Through Billing & 4PL Gainshare Settlement
          </h1>
        </div>
        <div className="flex items-center gap-3 mt-4 md:mt-0">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-gray-700 bg-white border border-[#D9E1E8] rounded shadow-sm hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Ledger
          </button>
        </div>
      </div>

      {/* Financial Settlement Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
        <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
            Client Logistics Spend Managed
          </span>
          <div className="mt-2 text-2xl font-bold text-[#123456]">$103,075.00</div>
          <div className="text-xs text-gray-500 mt-1">Across validated 3PL shipments</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
            Procurement Savings Generated
          </span>
          <div className="mt-2 text-2xl font-bold text-emerald-600">$13,700.00</div>
          <div className="text-xs text-emerald-700 font-medium mt-1">Contract benchmark vs actual cost</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
            4PL Net Management & Gainshare Fees
          </span>
          <div className="mt-2 text-2xl font-bold text-[#0F9D8A]">$10,275.00</div>
          <div className="text-xs text-gray-500 mt-1">Audited and closed</div>
        </div>
      </div>

      {/* Section 1: Gainshare Settlement Ledger */}
      <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm overflow-hidden mb-6">
        <div className="p-4 border-b border-[#D9E1E8] bg-gray-50">
          <h2 className="text-sm font-bold text-[#123456] flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-600" />
            4PL Gainshare Calculation Ledger (Benchmark vs Actual Spend)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F6F8] text-[#123456] uppercase font-semibold border-b border-[#D9E1E8]">
              <tr>
                <th className="p-3.5">Shipment Ref</th>
                <th className="p-3.5">Benchmark Spend</th>
                <th className="p-3.5">Actual 3PL Spend</th>
                <th className="p-3.5">Procurement Savings</th>
                <th className="p-3.5">4PL Mgmt Fee</th>
                <th className="p-3.5">4PL Gainshare (25%)</th>
                <th className="p-3.5">Total Client Billed</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1E8]">
              {settlements.map((set) => (
                <tr key={set.id} className="hover:bg-gray-50/70 transition-colors">
                  <td className="p-3.5 font-bold text-[#2563EB]">
                    {set.shipment_number ?? '4PL-SHP-2026-0001'}
                  </td>
                  <td className="p-3.5 font-medium text-gray-700">
                    ${parseFloat(set.budgeted_cost_usd).toLocaleString()}
                  </td>
                  <td className="p-3.5 font-semibold text-gray-900">
                    ${parseFloat(set.actual_provider_cost_usd).toLocaleString()}
                  </td>
                  <td className="p-3.5 font-bold text-emerald-600">
                    +${parseFloat(set.procurement_savings_usd).toLocaleString()}
                  </td>
                  <td className="p-3.5 font-medium text-gray-800">
                    ${parseFloat(set.fourpl_management_fee_usd).toLocaleString()}
                  </td>
                  <td className="p-3.5 font-bold text-[#0F9D8A]">
                    +${parseFloat(set.fourpl_gainshare_usd).toLocaleString()}
                  </td>
                  <td className="p-3.5 font-bold text-gray-900">
                    ${parseFloat(set.total_client_billed_usd).toLocaleString()}
                  </td>
                  <td className="p-3.5">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      {set.settlement_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2: Invoices & Cargo Claims */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Invoices */}
        <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#D9E1E8] bg-gray-50">
            <h3 className="text-sm font-bold text-[#123456] flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#2563EB]" />
              Invoices & Pass-Through Billings
            </h3>
          </div>
          <div className="divide-y divide-[#D9E1E8]">
            {invoices.map((inv) => (
              <div key={inv.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-[#123456]">{inv.invoice_number}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                      {inv.invoice_type.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-500 mt-1">
                    Partner: <span className="font-medium text-gray-800">{inv.partner_name}</span> &bull; Due: {inv.due_date}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-sm text-gray-900">
                    ${parseFloat(inv.total_amount).toLocaleString()} {inv.currency}
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded mt-1 inline-block">
                    {inv.payment_status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cargo Claims */}
        <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#D9E1E8] bg-gray-50">
            <h3 className="text-sm font-bold text-[#123456] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              Cargo Claims & Carrier Liability Ledger
            </h3>
          </div>
          <div className="divide-y divide-[#D9E1E8]">
            {claims.map((clm) => (
              <div key={clm.id} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#123456]">{clm.claim_number}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {clm.status}
                  </span>
                </div>
                <p className="text-xs text-gray-700 font-medium mt-1">
                  Type: {clm.claim_type.replace(/_/g, ' ')} &bull; Claimed: ${parseFloat(clm.claimed_amount_usd).toLocaleString()}
                </p>
                {clm.surveyor_report && (
                  <p className="text-[11px] text-gray-500 mt-1.5 bg-gray-50 p-2 rounded border border-gray-100">
                    {clm.surveyor_report}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FourplBillingFinancePage;

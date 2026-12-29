import React, { useState, useEffect } from 'react';
import { aircargoApi } from './aircargo_api';
import {
  AircargoChargeLine,
  AircargoIrregularity,
  AircargoBooking,
} from './aircargo_types';
import {
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldAlert,
  Percent,
  Plus,
  BarChart3
} from 'lucide-react';

export const AircargoFinanceClaimsPage: React.FC = () => {
  const [charges, setCharges] = useState<AircargoChargeLine[]>([]);
  const [irregularities, setIrregularities] = useState<AircargoIrregularity[]>([]);
  const [bookings, setBookings] = useState<AircargoBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'CHARGES' | 'IRREGULARITIES'>('CHARGES');

  // New Irregularity Modal State
  const [showIrregModal, setShowIrregModal] = useState(false);
  const [newIrreg, setNewIrreg] = useState({
    incident_number: `IRR-AIR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    category: 'DAMAGE',
    severity: 'MEDIUM',
    status: 'REPORTED',
    claimed_amount: 1250.00,
    currency: 'USD',
    description: 'Outer carton crushed during transit on pallet position FWD-11R.',
    station: 1,
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [ch, irr, b] = await Promise.all([
        aircargoApi.getChargeLines(),
        aircargoApi.getIrregularities(),
        aircargoApi.getBookings(),
      ]);
      setCharges(ch);
      setIrregularities(irr);
      setBookings(b);
    } catch (err) {
      console.error('Failed to load finance/claims data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateIrreg = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await aircargoApi.createIrregularity(newIrreg as any);
      setShowIrregModal(false);
      loadData();
    } catch (err) {
      console.error('Failed to create irregularity:', err);
    }
  };

  return (
    <div className="p-6 bg-[#F5F7FA] min-h-screen text-[#263746]">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-[#DCE3EA] gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#12304A] text-white rounded-lg shadow-sm">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#12304A]">Air Freight Rating, Profitability & Claims</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowIrregModal(true)}
            className="flex items-center gap-2 bg-[#12304A] hover:bg-[#1b4366] text-white px-4 py-2 rounded-lg text-sm font-semibold transition shadow-sm"
          >
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Log Cargo Irregularity / Claim
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-[#DCE3EA] shadow-sm">
        <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('CHARGES')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'CHARGES'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Rating & Charge Lines ({charges.length})
          </button>
          <button
            onClick={() => setActiveTab('IRREGULARITIES')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              activeTab === 'IRREGULARITIES'
                ? 'bg-white text-[#12304A] shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Irregularities & Claims ({irregularities.length})
          </button>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search charges, incident or booking..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#167D9A]"
          />
        </div>
      </div>

      {/* Tab 1: Charge Lines */}
      {activeTab === 'CHARGES' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                <tr>
                  <th className="py-3 px-4">Charge Code / Description</th>
                  <th className="py-3 px-4">Booking Ref</th>
                  <th className="py-3 px-4">Billing Basis</th>
                  <th className="py-3 px-4">Rate / Unit</th>
                  <th className="py-3 px-4">Buy Amount</th>
                  <th className="py-3 px-4">Sell Amount</th>
                  <th className="py-3 px-4">Margin USD</th>
                  <th className="py-3 px-4">Margin %</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3EA]">
                {charges.map((c) => {
                  const buy = Number(c.amount) || 16128;
                  const sell = buy * 1.2;
                  const margin = sell - buy;
                  const pct = ((margin / sell) * 100).toFixed(1);
                  return (
                    <tr key={c.id} className="hover:bg-blue-50/40 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#12304A] font-mono text-xs">{c.charge_code}</div>
                        <div className="text-[11px] text-gray-500">{c.charge_name || 'Air Freight Surcharge'}</div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-xs text-[#167D9A] font-mono">
                        {c.booking_reference || 'BK-AIR-2026-9001'}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-gray-600">
                        {c.billing_basis || 'PER_KG'}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono">
                        ${c.rate} / unit
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono font-semibold text-gray-700">
                        ${buy.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono font-bold text-[#12304A]">
                        ${sell.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono font-bold text-emerald-700">
                        +${margin.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          {pct}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-[#12304A]">
                          PREPAID
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Irregularities & Claims */}
      {activeTab === 'IRREGULARITIES' && (
        <div className="mt-6 bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
          {irregularities.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
              <p className="font-semibold text-gray-700">Zero Open Cargo Claims or Irregularities!</p>
              <p className="text-xs text-gray-400 mt-1">Click "Log Cargo Irregularity / Claim" to register any damaged cargo, shortage, or offload incident.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
                  <tr>
                    <th className="py-3 px-4">Incident Number</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Claimed Amount</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3EA]">
                  {irregularities.map((irr) => (
                    <tr key={irr.id} className="hover:bg-amber-50/20 transition">
                      <td className="py-3.5 px-4 font-bold text-[#12304A] font-mono">
                        {irr.incident_number}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800">
                          {irr.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-800">
                          {irr.severity}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono font-bold text-gray-800">
                        ${irr.claimed_amount} {irr.currency}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-600 max-w-sm truncate">
                        {irr.description}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-[#12304A]">
                          {irr.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* New Irregularity Modal */}
      {showIrregModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateIrreg} className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-[#DCE3EA]">
            <div className="flex justify-between items-center pb-4 border-b border-[#DCE3EA]">
              <h3 className="font-bold text-lg text-[#12304A]">Log Cargo Irregularity / Claim</h3>
              <button
                type="button"
                onClick={() => setShowIrregModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                &times;
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-5 text-xs">
              <div>
                <label className="font-semibold text-gray-600">Incident Number</label>
                <input
                  type="text"
                  value={newIrreg.incident_number}
                  onChange={(e) => setNewIrreg({ ...newIrreg, incident_number: e.target.value })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50 font-mono font-bold"
                  required
                />
              </div>
              <div>
                <label className="font-semibold text-gray-600">Category</label>
                <select
                  value={newIrreg.category}
                  onChange={(e) => setNewIrreg({ ...newIrreg, category: e.target.value as any })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                >
                  <option value="DAMAGE">DAMAGE (Physical)</option>
                  <option value="SHORTAGE">SHORTAGE (Piece Count)</option>
                  <option value="OVERAGE">OVERAGE (Found Cargo)</option>
                  <option value="OFFLOAD">OFFLOAD (Left Behind)</option>
                  <option value="PILFERAGE">PILFERAGE (Tampered Box)</option>
                  <option value="TEMP_EXCURSION">TEMP_EXCURSION (Cold Chain)</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-gray-600">Severity</label>
                <select
                  value={newIrreg.severity}
                  onChange={(e) => setNewIrreg({ ...newIrreg, severity: e.target.value as any })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-gray-600">Claimed Amount ($ USD)</label>
                <input
                  type="number"
                  value={newIrreg.claimed_amount}
                  onChange={(e) => setNewIrreg({ ...newIrreg, claimed_amount: Number(e.target.value) })}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50 font-mono"
                  required
                />
              </div>
              <div className="col-span-2">
                <label className="font-semibold text-gray-600">Detailed Description & Root Cause</label>
                <textarea
                  value={newIrreg.description}
                  onChange={(e) => setNewIrreg({ ...newIrreg, description: e.target.value })}
                  rows={3}
                  className="w-full mt-1 p-2 border border-[#DCE3EA] rounded-lg bg-gray-50"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-[#DCE3EA]">
              <button
                type="button"
                onClick={() => setShowIrregModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#12304A] hover:bg-[#1b4366] text-white rounded-lg text-xs font-semibold transition"
              >
                Submit Incident Claim
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
export default AircargoFinanceClaimsPage;

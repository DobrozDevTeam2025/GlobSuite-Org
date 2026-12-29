import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  Plus,
  ShieldCheck,
  CheckCircle2,
  X,
  RefreshCw
} from 'lucide-react';
import { BsntProductTrackingPolicy, BsntTrackingMode, BsntAllocationStrategy, BsntUniquenessScope } from './bsnt_types';
import { bsntApi } from './bsnt_api';

export const BsntPoliciesPage: React.FC = () => {
  const [policies, setPolicies] = useState<BsntProductTrackingPolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [skuCode, setSkuCode] = useState('');
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Pharmaceuticals & Biologics');
  const [hsCode, setHsCode] = useState('3004.90.00');
  const [trackingMode, setTrackingMode] = useState<BsntTrackingMode>('batch_serial');
  const [uniquenessScope, setUniquenessScope] = useState<BsntUniquenessScope>('tenant_product');
  const [strategy, setStrategy] = useState<BsntAllocationStrategy>('FEFO');
  const [minShelfDays, setMinShelfDays] = useState(45);
  const [serialPrefix, setSerialPrefix] = useState('');
  const [allowSplit, setAllowSplit] = useState(true);
  const [allowMerge, setAllowMerge] = useState(false);
  const [requireCoa, setRequireCoa] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      setPolicies(await bsntApi.getPolicies());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await bsntApi.createPolicy({
      sku_code: skuCode,
      product_name: productName,
      product_category: category,
      hs_code: hsCode,
      tracking_mode: trackingMode,
      uniqueness_scope: uniquenessScope,
      allocation_strategy: strategy,
      min_remaining_shelf_life_days: minShelfDays,
      serial_prefix: serialPrefix,
      allow_batch_split: allowSplit,
      allow_batch_merge: allowMerge,
      require_coa_certificate: requireCoa,
      is_active: true,
    });
    setModalOpen(false);
    setSkuCode('');
    setProductName('');
    loadData();
  };

  return (
    <div className="space-y-6 text-[#263746]">
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#167D9A] uppercase tracking-wider mb-1">
            <FileCheck2 className="w-4 h-4" />
            <span>SKU Traceability & Identifier Policy Master</span>
          </div>
          <h1 className="text-xl font-bold text-[#12304A]">Product Tracking Policies & Format Rules</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={loadData}
            className="px-3.5 py-2 border border-[#DCE3EA] rounded-lg text-xs font-semibold text-[#12304A] bg-white hover:bg-[#F5F7FA] flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 bg-[#12304A] hover:bg-[#167D9A] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            New Tracking Policy
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {policies.map((p) => (
          <div key={p.id} className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm space-y-3 hover:border-[#167D9A] transition">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-xs font-bold text-[#167D9A]">{p.sku_code}</span>
                <h3 className="text-sm font-bold text-[#12304A] mt-0.5">{p.product_name}</h3>
                <span className="text-[11px] text-gray-500">{p.product_category} &bull; HS {p.hs_code || 'N/A'}</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-100 text-[#12304A]">
                {p.tracking_mode.replace('_', ' + ')}
              </span>
            </div>

            <div className="bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg p-3 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-600">Allocation Strategy:</span>
                <span className="font-bold text-[#12304A]">{p.allocation_strategy}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Uniqueness Scope:</span>
                <span className="font-semibold text-[#263746]">{p.uniqueness_scope}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Min Shelf-Life Gate:</span>
                <span className="font-semibold text-[#263746]">{p.min_remaining_shelf_life_days} days</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Serial Prefix / Rule:</span>
                <span className="font-mono font-semibold text-[#12304A]">{p.serial_prefix || 'Any'} ({p.check_digit_rule})</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
              <span className={`px-2 py-0.5 rounded ${p.allow_batch_split ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                Split: {p.allow_batch_split ? 'Allowed' : 'Blocked'}
              </span>
              <span className={`px-2 py-0.5 rounded ${p.allow_batch_merge ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                Merge: {p.allow_batch_merge ? 'Allowed' : 'Blocked'}
              </span>
              {p.require_coa_certificate && (
                <span className="px-2 py-0.5 rounded bg-blue-100 text-[#12304A] flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> CoA Mandatory
                </span>
              )}
              {p.require_cold_chain_iot && (
                <span className="px-2 py-0.5 rounded bg-cyan-100 text-cyan-900">IoT Cold Chain</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-[#DCE3EA] space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EA]">
              <h3 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#167D9A]" />
                Configure Product Tracking Policy
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">SKU Code *</label>
                  <input required value={skuCode} onChange={(e) => setSkuCode(e.target.value)} placeholder="e.g. SKU-MED-500" className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold" />
                </div>
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">HS Code</label>
                  <input value={hsCode} onChange={(e) => setHsCode(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Product Name *</label>
                <input required value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="Sterile Insulin Cartridge" className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Tracking Mode</label>
                  <select value={trackingMode} onChange={(e) => setTrackingMode(e.target.value as BsntTrackingMode)} className="w-full px-2.5 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold">
                    <option value="batch_serial">Batch + Serial</option>
                    <option value="batch">Batch Only</option>
                    <option value="serial">Serial Only</option>
                    <option value="expiry_controlled">Expiry Controlled</option>
                    <option value="none">Non-Tracked</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Allocation</label>
                  <select value={strategy} onChange={(e) => setStrategy(e.target.value as BsntAllocationStrategy)} className="w-full px-2.5 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold">
                    <option value="FEFO">FEFO</option>
                    <option value="FIFO">FIFO</option>
                    <option value="CUSTOMER_LOT">Customer Lot</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Min Shelf Days</label>
                  <input type="number" min="0" value={minShelfDays} onChange={(e) => setMinShelfDays(Number(e.target.value))} className="w-full px-2.5 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Uniqueness Scope</label>
                  <select value={uniquenessScope} onChange={(e) => setUniquenessScope(e.target.value as BsntUniquenessScope)} className="w-full px-2.5 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold">
                    <option value="tenant_product">Tenant + Product</option>
                    <option value="tenant_global">Tenant Global</option>
                    <option value="manufacturer_product">Manufacturer + Product</option>
                    <option value="global_gtin">Global GTIN</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Serial Prefix</label>
                  <input value={serialPrefix} onChange={(e) => setSerialPrefix(e.target.value)} placeholder="e.g. MED-" className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-mono" />
                </div>
              </div>
              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 font-semibold text-[#12304A]">
                  <input type="checkbox" checked={allowSplit} onChange={(e) => setAllowSplit(e.target.checked)} /> Allow Split
                </label>
                <label className="flex items-center gap-1.5 font-semibold text-[#12304A]">
                  <input type="checkbox" checked={allowMerge} onChange={(e) => setAllowMerge(e.target.checked)} /> Allow Merge
                </label>
                <label className="flex items-center gap-1.5 font-semibold text-[#12304A]">
                  <input type="checkbox" checked={requireCoa} onChange={(e) => setRequireCoa(e.target.checked)} /> Require CoA
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE3EA]">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[#DCE3EA] rounded-lg font-semibold text-gray-700">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold hover:bg-[#167D9A]">Save Policy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BsntPoliciesPage;

import React, { useState, useEffect } from 'react';
import { prodmgmtApi } from './prodmgmt_api';
import { ProdmgmtProduct } from './prodmgmt_types';
import {
  Share2,
  CheckCircle2,
  X,
  Building2,
  KeyRound,
  ShieldCheck,
  DollarSign
} from 'lucide-react';

interface ProdmgmtAllocationModalProps {
  product: ProdmgmtProduct | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const ProdmgmtAllocationModal: React.FC<ProdmgmtAllocationModalProps> = ({
  product,
  onClose,
  onSuccess,
}) => {
  const [companies, setCompanies] = useState<any[]>([]);
  const [recipientCompanyId, setRecipientCompanyId] = useState<string>('');
  const [licenseQuota, setLicenseQuota] = useState<number>(25);
  const [canRedistribute, setCanRedistribute] = useState<boolean>(false);
  const [wholesalePrice, setWholesalePrice] = useState<number>(
    product ? Number(product.base_price_monthly_usd) * 0.85 : 1000
  );
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    prodmgmtApi.getCompanies().then((res) => {
      setCompanies(res);
      if (res.length > 0) {
        setRecipientCompanyId(String(res[0].id));
      }
    });

    if (product) {
      setWholesalePrice(Number(product.base_price_monthly_usd) * 0.85);
      if (product.modules && product.modules.length > 0) {
        setSelectedModules(product.modules.map((m) => m.code));
      } else {
        // If modules not loaded, fetch detail
        prodmgmtApi.getProductDetail(product.id).then((det) => {
          if (det.modules) {
            setSelectedModules(det.modules.map((m) => m.code));
          }
        });
      }
    }
  }, [product]);

  if (!product) return null;

  const handleModuleToggle = (mcode: string) => {
    setSelectedModules((prev) =>
      prev.includes(mcode) ? prev.filter((c) => c !== mcode) : [...prev, mcode]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientCompanyId) {
      setErrorMsg('Please select a recipient company.');
      return;
    }
    try {
      setSubmitting(true);
      setErrorMsg(null);
      await prodmgmtApi.createAllocation({
        recipient_company: parseInt(recipientCompanyId),
        product: product.id,
        allocated_license_quota: licenseQuota,
        authorized_modules: selectedModules,
        can_redistribute: canRedistribute,
        custom_wholesale_price_monthly: wholesalePrice,
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Allocation error:', err);
      setErrorMsg(err.response?.data?.detail || 'Failed to allocate product licenses.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-[#DCE3EA] max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center pb-4 border-b border-[#DCE3EA]">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-[#12304A] text-white rounded-lg">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#12304A]">Allocate Product Licenses</h3>
              <p className="text-xs text-gray-500">
                Grant {product.name} ({product.code}) to a partner or client
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl font-bold"
          >
            &times;
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
            {errorMsg}
          </div>
        )}

        <div className="space-y-4 mt-5 text-xs">
          {/* Recipient Company */}
          <div>
            <label className="font-bold text-gray-700 uppercase tracking-wider block mb-1">
              Recipient Partner / Customer Company
            </label>
            <select
              value={recipientCompanyId}
              onChange={(e) => setRecipientCompanyId(e.target.value)}
              className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-sm text-[#12304A] font-semibold"
              required
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.company_type || 'Company'} - {c.country || 'Global'})
                </option>
              ))}
            </select>
          </div>

          {/* Quota & Pricing */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-gray-700 uppercase tracking-wider block mb-1">
                License User Seats Quota
              </label>
              <input
                type="number"
                min={1}
                value={licenseQuota}
                onChange={(e) => setLicenseQuota(Number(e.target.value))}
                className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-sm font-mono font-bold"
                required
              />
            </div>
            <div>
              <label className="font-bold text-gray-700 uppercase tracking-wider block mb-1">
                Wholesale Price ($/mo)
              </label>
              <input
                type="number"
                step="0.01"
                value={wholesalePrice}
                onChange={(e) => setWholesalePrice(Number(e.target.value))}
                className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-sm font-mono font-bold"
                required
              />
            </div>
          </div>

          {/* Redistribution Entitlement */}
          <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 flex items-center justify-between">
            <div>
              <span className="font-bold text-[#12304A] block">Sub-Distribution Rights</span>
              <span className="text-[11px] text-gray-500">Allow recipient company to re-allocate licenses to sub-clients</span>
            </div>
            <input
              type="checkbox"
              checked={canRedistribute}
              onChange={(e) => setCanRedistribute(e.target.checked)}
              className="w-4 h-4 text-[#167D9A] rounded"
            />
          </div>

          {/* Authorized Feature Modules */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="font-bold text-gray-700 uppercase tracking-wider">
                Authorized Feature Modules ({selectedModules.length} Enabled)
              </label>
            </div>
            <div className="max-h-48 overflow-y-auto border border-[#DCE3EA] rounded-xl p-2.5 space-y-1.5 bg-gray-50">
              {product.modules && product.modules.length > 0 ? (
                product.modules.map((m) => {
                  const checked = selectedModules.includes(m.code);
                  return (
                    <label
                      key={m.code}
                      className="flex items-center justify-between p-2 rounded-lg bg-white border border-gray-100 hover:border-gray-300 cursor-pointer text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleModuleToggle(m.code)}
                          className="rounded text-[#167D9A]"
                        />
                        <span className="font-semibold text-gray-800">{m.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-gray-400">
                        {m.is_core ? 'Core' : 'Add-on'}
                      </span>
                    </label>
                  );
                })
              ) : (
                <div className="p-3 text-center text-gray-400 text-xs">
                  All standard suite modules will be authorized.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-[#DCE3EA]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 bg-[#12304A] hover:bg-[#1b4366] text-white rounded-lg text-xs font-semibold transition shadow-sm"
          >
            {submitting ? 'Allocating...' : 'Confirm License Allocation'}
          </button>
        </div>
      </form>
    </div>
  );
};
export default ProdmgmtAllocationModal;

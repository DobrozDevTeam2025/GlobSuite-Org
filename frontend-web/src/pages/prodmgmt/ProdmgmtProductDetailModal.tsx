import React, { useState, useEffect } from 'react';
import { prodmgmtApi } from './prodmgmt_api';
import { ProdmgmtProduct } from './prodmgmt_types';
import {
  X,
  Layers,
  ShieldCheck,
  CheckCircle2,
  Globe,
  DollarSign,
  Cpu,
  Server,
  Cloud,
  FileText,
  Boxes,
  Lock,
  Tag
} from 'lucide-react';

interface ProdmgmtProductDetailModalProps {
  product: ProdmgmtProduct | null;
  onClose: () => void;
  onOpenAllocate: (product: ProdmgmtProduct) => void;
}

const getContrastTextColor = (bgColor?: string): string => {
  if (!bgColor) return '#FFFFFF';
  const c = bgColor.replace('#', '').trim().toLowerCase();
  if (c === 'fff' || c === 'ffffff' || c === 'white') return '#111827';
  if (c.length === 6) {
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;
    return yiq >= 180 ? '#111827' : '#FFFFFF';
  }
  return '#FFFFFF';
};

export const ProdmgmtProductDetailModal: React.FC<ProdmgmtProductDetailModalProps> = ({
  product,
  onClose,
  onOpenAllocate,
}) => {
  const [detail, setDetail] = useState<ProdmgmtProduct | null>(product);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'MODULES' | 'SPECS' | 'COMPLIANCE'>('MODULES');

  useEffect(() => {
    if (product?.id) {
      setLoading(true);
      prodmgmtApi
        .getProductDetail(product.id)
        .then((res) => setDetail(res))
        .catch((err) => console.error('Failed to load product detail:', err))
        .finally(() => setLoading(false));
    }
  }, [product?.id]);

  if (!product) return null;

  const current = detail || product;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-[#DCE3EA] max-h-[90vh] overflow-y-auto flex flex-col justify-between">
        {/* Modal Header */}
        <div>
          <div className="flex justify-between items-start pb-4 border-b border-[#DCE3EA]">
            <div className="flex items-center gap-3">
              <div
                className="p-3 rounded-xl font-bold"
                style={{
                  backgroundColor: current.logical_group_color || '#167D9A',
                  color: getContrastTextColor(current.logical_group_color || '#167D9A')
                }}
              >
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-[#12304A] text-white font-mono">
                    {current.code}
                  </span>
                  <span className="text-xs text-gray-500 font-mono">v{current.version}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    {current.status}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-[#12304A] mt-1">{current.name}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{current.tagline}</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl font-bold p-1 rounded-lg hover:bg-gray-100"
            >
              &times;
            </button>
          </div>

          {/* Classification & Metadata Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4 bg-gray-50 p-3.5 rounded-xl border border-[#DCE3EA] text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 block">Category</span>
              <span className="font-semibold text-gray-800">{current.category_name}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 block">UNSPSC Code</span>
              <span className="font-mono font-semibold text-[#167D9A]">{current.unspsc_code || '78101800'}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 block">Standard Tier</span>
              <span className="font-semibold text-[#12304A]">{current.standard_tier}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 block">Uptime SLA</span>
              <span className="font-mono font-bold text-emerald-700">{current.sla_uptime_pct}% SLA</span>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 border-b border-[#DCE3EA] mb-4">
            <button
              onClick={() => setActiveTab('MODULES')}
              className={`pb-2 px-3 text-xs font-bold transition border-b-2 ${
                activeTab === 'MODULES'
                  ? 'border-[#167D9A] text-[#167D9A]'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              Modules & Entitlements ({current.modules?.length ?? current.total_modules_count})
            </button>
            <button
              onClick={() => setActiveTab('SPECS')}
              className={`pb-2 px-3 text-xs font-bold transition border-b-2 ${
                activeTab === 'SPECS'
                  ? 'border-[#167D9A] text-[#167D9A]'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              Architecture & Specifications
            </button>
            <button
              onClick={() => setActiveTab('COMPLIANCE')}
              className={`pb-2 px-3 text-xs font-bold transition border-b-2 ${
                activeTab === 'COMPLIANCE'
                  ? 'border-[#167D9A] text-[#167D9A]'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              Certifications & Currencies
            </button>
          </div>

          {/* Tab 1: Modules List (STRICTLY NO '(MOD-xx)') */}
          {activeTab === 'MODULES' && (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {current.modules && current.modules.length > 0 ? (
                current.modules.map((m) => (
                  <div
                    key={m.code}
                    className="p-3 bg-white border border-[#DCE3EA] rounded-xl hover:border-gray-300 transition flex items-start justify-between gap-3 shadow-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-[#12304A]">{m.name}</span>
                        {m.is_core ? (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-[#12304A]">
                            Core Engine
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-600">
                            Optional Add-on
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">{m.description}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-mono text-gray-400 block uppercase">Entitlement</span>
                      <span className="text-[11px] font-mono font-semibold text-gray-700">
                        {m.entitlement_unit.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-gray-400 text-xs">
                  Loading modules...
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Technical Specifications */}
          {activeTab === 'SPECS' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Overview</h4>
                <p className="text-xs text-gray-600 leading-relaxed bg-gray-50 p-3 rounded-xl border border-gray-100">
                  {current.overview_description}
                </p>
              </div>

              {current.technical_specifications && (
                <div>
                  <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Technical Architecture</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {Object.entries(current.technical_specifications).map(([key, val]) => (
                      <div key={key} className="bg-gray-50 p-3 rounded-lg border border-[#DCE3EA]">
                        <span className="text-[10px] text-gray-400 font-bold uppercase block">{key}</span>
                        <span className="font-semibold text-[#12304A] mt-0.5 block">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Certifications & Regions */}
          {activeTab === 'COMPLIANCE' && (
            <div className="space-y-4 text-xs">
              <div>
                <h4 className="font-bold text-gray-700 uppercase tracking-wider mb-2">
                  Compliance & Industry Accreditations
                </h4>
                <div className="flex flex-wrap gap-2">
                  {current.compliance_certifications.map((c) => (
                    <span
                      key={c}
                      className="px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg font-bold flex items-center gap-1.5"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-gray-100">
                <div>
                  <h4 className="font-bold text-gray-700 uppercase tracking-wider mb-2">Supported Regions</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {current.supported_regions.map((r) => (
                      <span key={r} className="px-2 py-1 bg-gray-100 rounded text-gray-700 font-medium">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-gray-700 uppercase tracking-wider mb-2">Supported Currencies</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {current.supported_currencies.map((curr) => (
                      <span key={curr} className="px-2 py-1 bg-blue-50 text-[#12304A] font-mono font-bold rounded">
                        {curr}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex justify-between items-center gap-3 pt-4 border-t border-[#DCE3EA] mt-6">
          <div className="text-xs">
            <span className="text-gray-400 block text-[10px]">Monthly Subscription Rate</span>
            <span className="font-mono font-bold text-base text-emerald-700">
              ${Number(current.base_price_monthly_usd).toLocaleString()} USD / month
            </span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              Close
            </button>
            <button
              onClick={() => {
                onClose();
                onOpenAllocate(current);
              }}
              className="px-5 py-2 bg-[#12304A] hover:bg-[#1b4366] text-white rounded-lg text-xs font-semibold transition shadow-sm"
            >
              Allocate Licenses
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProdmgmtProductDetailModal;

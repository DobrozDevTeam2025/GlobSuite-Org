import React from 'react';
import { ProdmgmtProduct } from './prodmgmt_types';
import {
  Layers,
  Plane,
  Truck,
  Warehouse,
  Ship,
  Anchor,
  Send,
  Boxes,
  Compass,
  FileCheck2,
  DollarSign,
  Cpu,
  Globe,
  ShieldCheck,
  CheckCircle2,
  Share2,
  ArrowRight,
  Server,
  Cloud,
  ExternalLink,
  Info
} from 'lucide-react';

interface ProdmgmtProductGridProps {
  products: ProdmgmtProduct[];
  viewMode: 'grid' | 'table';
  onSelectProduct: (product: ProdmgmtProduct) => void;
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

const getProductIcon = (iconName: string) => {
  switch (iconName) {
    case 'Plane': return <Plane className="w-5 h-5" />;
    case 'Truck': return <Truck className="w-5 h-5" />;
    case 'Warehouse': return <Warehouse className="w-5 h-5" />;
    case 'Ship': return <Ship className="w-5 h-5" />;
    case 'Anchor': return <Anchor className="w-5 h-5" />;
    case 'Send': return <Send className="w-5 h-5" />;
    case 'Compass': return <Compass className="w-5 h-5" />;
    case 'FileCheck2': return <FileCheck2 className="w-5 h-5" />;
    case 'DollarSign': return <DollarSign className="w-5 h-5" />;
    case 'Cpu': return <Cpu className="w-5 h-5" />;
    default: return <Layers className="w-5 h-5" />;
  }
};

export const ProdmgmtProductGrid: React.FC<ProdmgmtProductGridProps> = ({
  products,
  viewMode,
  onSelectProduct,
  onOpenAllocate,
}) => {
  if (products.length === 0) {
    return (
      <div className="p-16 text-center bg-white rounded-xl border border-[#DCE3EA]">
        <Boxes className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <h3 className="text-base font-bold text-gray-700">No Standardized Products match current criteria</h3>
        <p className="text-xs text-gray-400 mt-1">Try resetting the tree selection or clearing search filters.</p>
      </div>
    );
  }

  // 1. GRID CARD VIEW
  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {products.map((p) => {
          const groupColor = p.logical_group_color || '#167D9A';
          return (
            <div
              key={p.code}
              className="bg-white rounded-xl border border-[#DCE3EA] shadow-sm hover:shadow-md hover:border-[#167D9A] transition flex flex-col justify-between overflow-hidden relative group"
            >
              {/* Card Top Banner with Accent Strip */}
              <div
                className="h-1.5 w-full"
                style={{ backgroundColor: groupColor }}
              />

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#12304A] text-white font-mono">
                        {p.code}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-600">
                        v{p.version}
                      </span>
                      {p.standard_tier === 'ENTERPRISE' && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Enterprise
                        </span>
                      )}
                    </div>

                    <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      {p.sla_uptime_pct}% SLA
                    </span>
                  </div>

                  {/* Header Title & Tagline (Clean, NO 'Globsuite' Repetition) */}
                  <div className="flex items-start gap-3">
                    <div
                      className="p-2.5 rounded-lg shrink-0 shadow-sm"
                      style={{
                        backgroundColor: groupColor,
                        color: getContrastTextColor(groupColor)
                      }}
                    >
                      {getProductIcon(p.icon_name)}
                    </div>
                    <div>
                      <h3
                        onClick={() => onSelectProduct(p)}
                        className="font-bold text-base text-[#12304A] hover:text-[#167D9A] cursor-pointer transition line-clamp-1"
                      >
                        {p.name}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2 leading-relaxed">
                        {p.tagline || p.overview_description}
                      </p>
                    </div>
                  </div>

                  {/* Category & Logical Group Pills */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-[#12304A] border border-blue-100">
                      {p.category_name}
                    </span>
                    {p.logical_group_name && (
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-semibold"
                        style={{
                          backgroundColor: groupColor,
                          color: getContrastTextColor(groupColor)
                        }}
                      >
                        {p.logical_group_name}
                      </span>
                    )}
                  </div>

                  {/* Compliance Badges (ISO, SOC 2, IATA, etc.) */}
                  {p.compliance_certifications && p.compliance_certifications.length > 0 && (
                    <div className="mt-3.5 pt-3 border-t border-gray-100 flex flex-wrap gap-1">
                      {p.compliance_certifications.slice(0, 3).map((cert) => (
                        <span
                          key={cert}
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-gray-50 text-gray-600 border border-gray-200"
                        >
                          {cert}
                        </span>
                      ))}
                      {p.compliance_certifications.length > 3 && (
                        <span className="text-[10px] font-mono text-gray-400 py-0.5">
                          +{p.compliance_certifications.length - 3} more
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Modules & Pricing Summary */}
                <div className="mt-4 pt-3 border-t border-[#DCE3EA] flex items-center justify-between text-xs">
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Modules</span>
                    <span className="font-bold text-[#12304A]">
                      {p.total_modules_count} Total ({p.core_modules_count} Core)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Standard Price</span>
                    <span className="font-mono font-bold text-emerald-700">
                      ${Number(p.base_price_monthly_usd).toLocaleString()}/mo
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-3 bg-gray-50/80 border-t border-[#DCE3EA] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectProduct(p)}
                  className="flex-1 py-1.5 px-3 bg-white hover:bg-gray-100 text-[#12304A] border border-[#DCE3EA] rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Info className="w-3.5 h-3.5 text-[#167D9A]" />
                  Modules & Specs
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAllocate(p)}
                  className="py-1.5 px-3 bg-[#12304A] hover:bg-[#1b4366] text-white rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
                  title="Allocate licenses to partner/customer companies"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Allocate
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 2. TABLE / LIST VIEW
  return (
    <div className="bg-white rounded-xl border border-[#DCE3EA] shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F7FA] text-gray-500 text-xs font-semibold border-b border-[#DCE3EA]">
            <tr>
              <th className="py-3 px-4">Code / Suite Name</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Logical Group</th>
              <th className="py-3 px-4">Version / Tier</th>
              <th className="py-3 px-4">Modules (Core/All)</th>
              <th className="py-3 px-4">SLA</th>
              <th className="py-3 px-4">Base Price</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE3EA]">
            {products.map((p) => (
              <tr key={p.code} className="hover:bg-blue-50/40 transition">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="p-2 rounded-lg"
                      style={{
                        backgroundColor: p.logical_group_color || '#167D9A',
                        color: getContrastTextColor(p.logical_group_color || '#167D9A')
                      }}
                    >
                      {getProductIcon(p.icon_name)}
                    </div>
                    <div>
                      <div
                        onClick={() => onSelectProduct(p)}
                        className="font-bold text-[#12304A] hover:text-[#167D9A] cursor-pointer text-xs"
                      >
                        {p.name}
                      </div>
                      <div className="font-mono text-[10px] text-gray-400 font-semibold">{p.code}</div>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-xs font-medium text-gray-700">
                  {p.category_name}
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className="px-2 py-0.5 rounded text-[10px] font-semibold"
                    style={{
                      backgroundColor: p.logical_group_color || '#167D9A',
                      color: getContrastTextColor(p.logical_group_color || '#167D9A')
                    }}
                  >
                    {p.logical_group_name || 'General'}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-xs">
                  <span className="font-semibold text-gray-800">v{p.version}</span>
                  <div className="text-[10px] text-gray-400">{p.standard_tier}</div>
                </td>
                <td className="py-3.5 px-4 text-xs font-semibold">
                  {p.total_modules_count} ({p.core_modules_count} Core)
                </td>
                <td className="py-3.5 px-4 text-xs font-mono font-semibold text-emerald-700">
                  {p.sla_uptime_pct}%
                </td>
                <td className="py-3.5 px-4 text-xs font-mono font-bold text-gray-800">
                  ${Number(p.base_price_monthly_usd).toLocaleString()}/mo
                </td>
                <td className="py-3.5 px-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => onSelectProduct(p)}
                      className="px-2.5 py-1 bg-white border border-[#DCE3EA] hover:bg-gray-100 rounded text-xs font-semibold text-[#12304A]"
                    >
                      Specs
                    </button>
                    <button
                      onClick={() => onOpenAllocate(p)}
                      className="px-2.5 py-1 bg-[#12304A] hover:bg-[#1b4366] text-white rounded text-xs font-semibold"
                    >
                      Allocate
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
export default ProdmgmtProductGrid;

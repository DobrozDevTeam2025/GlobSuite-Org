import React, { useState } from 'react';
import {
  ProdmgmtCategory,
  ProdmgmtLogicalGroup,
  ProdmgmtFilterState,
} from './prodmgmt_types';
import {
  Layers,
  ChevronRight,
  ChevronDown,
  Search,
  Truck,
  Plane,
  Warehouse,
  GitFork,
  Receipt,
  Cpu,
  Compass,
  Boxes,
  Send,
  Navigation,
  Anchor,
  Ship,
  FileCheck2,
  DollarSign,
  Globe,
  Tag,
  Folder,
  FolderOpen
} from 'lucide-react';

interface ProdmgmtTreeViewProps {
  categoryTree: ProdmgmtCategory[];
  logicalGroups: ProdmgmtLogicalGroup[];
  totalProductCount: number;
  filterState: ProdmgmtFilterState;
  onSelectAll: () => void;
  onSelectCategory: (category: ProdmgmtCategory) => void;
  onSelectGroup: (group: ProdmgmtLogicalGroup) => void;
}

// Icon helper
const getCategoryIcon = (iconName: string) => {
  switch (iconName) {
    case 'Truck': return <Truck className="w-4 h-4" />;
    case 'Navigation': return <Navigation className="w-4 h-4" />;
    case 'Plane': return <Plane className="w-4 h-4" />;
    case 'Ship': return <Ship className="w-4 h-4" />;
    case 'Anchor': return <Anchor className="w-4 h-4" />;
    case 'Warehouse': return <Warehouse className="w-4 h-4" />;
    case 'Boxes': return <Boxes className="w-4 h-4" />;
    case 'GitFork': return <GitFork className="w-4 h-4" />;
    case 'Compass': return <Compass className="w-4 h-4" />;
    case 'Receipt': return <Receipt className="w-4 h-4" />;
    case 'FileCheck2': return <FileCheck2 className="w-4 h-4" />;
    case 'DollarSign': return <DollarSign className="w-4 h-4" />;
    case 'Globe': return <Globe className="w-4 h-4" />;
    case 'Cpu': return <Cpu className="w-4 h-4" />;
    case 'Send': return <Send className="w-4 h-4" />;
    default: return <Layers className="w-4 h-4" />;
  }
};

export const ProdmgmtTreeView: React.FC<ProdmgmtTreeViewProps> = ({
  categoryTree,
  logicalGroups,
  totalProductCount,
  filterState,
  onSelectAll,
  onSelectCategory,
  onSelectGroup,
}) => {
  const [treeSearch, setTreeSearch] = useState('');
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    CAT_TRANSPORT: true,
    CAT_FREIGHT_GLOBAL: true,
    CAT_WAREHOUSING: true,
    CAT_SUPPLY_CHAIN: true,
    CAT_COMPLIANCE_FINANCE: true,
    CAT_TECH_PORTALS: true,
  });

  const toggleExpand = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedNodes((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const isAllSelected = !filterState.selectedCategoryCode && !filterState.selectedGroupCode;

  // Filter category tree based on tree search query
  const matchesSearch = (cat: ProdmgmtCategory): boolean => {
    if (!treeSearch) return true;
    const q = treeSearch.toLowerCase();
    if (cat.name.toLowerCase().includes(q) || cat.code.toLowerCase().includes(q) || (cat.unspsc_code && cat.unspsc_code.includes(q))) {
      return true;
    }
    if (cat.children && cat.children.some((c) => matchesSearch(c))) {
      return true;
    }
    return false;
  };

  return (
    <div className="w-full h-full flex flex-col bg-white border-r border-[#DCE3EA]">
      {/* Sidebar Header & Tree Search */}
      <div className="p-4 border-b border-[#DCE3EA]">
        <div className="flex items-center gap-2 text-[#12304A] font-bold text-sm mb-3">
          <Folder className="w-4 h-4 text-[#167D9A]" />
          <span>Product Classification Tree</span>
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            placeholder="Search categories or UNSPSC..."
            value={treeSearch}
            onChange={(e) => setTreeSearch(e.target.value)}
            className="w-full pl-8 pr-2.5 py-1.5 bg-gray-50 border border-[#DCE3EA] rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-[#167D9A]"
          />
        </div>
      </div>

      {/* Tree Content Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
        {/* Node 1: All Products Root */}
        <div>
          <button
            onClick={onSelectAll}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-semibold transition text-left ${
              isAllSelected
                ? 'bg-[#12304A] text-white shadow-sm'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Boxes className={`w-4 h-4 ${isAllSelected ? 'text-cyan-300' : 'text-[#167D9A]'}`} />
              <span>All Products Portfolio</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                isAllSelected ? 'bg-cyan-900/40 text-cyan-200' : 'bg-gray-100 text-gray-800'
              }`}
            >
              {totalProductCount}
            </span>
          </button>
        </div>

        {/* Section: Logical Architecture Groups */}
        <div>
          <div className="text-[10px] uppercase font-bold tracking-wider text-gray-400 px-3 mb-1.5 flex items-center justify-between">
            <span>Logical Groups</span>
            <Tag className="w-3 h-3 text-gray-400" />
          </div>
          <div className="space-y-1">
            {logicalGroups.map((grp) => {
              const isSelected = filterState.selectedGroupCode === grp.code;
              return (
                <button
                  key={grp.code}
                  onClick={() => onSelectGroup(grp)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md transition text-left ${
                    isSelected
                      ? 'bg-blue-50/80 text-[#12304A] font-bold border-l-4'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                  style={{ borderLeftColor: isSelected ? grp.color_hex : 'transparent' }}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: grp.color_hex }}
                    />
                    <span className="truncate text-xs">{grp.name}</span>
                  </div>
                  <span className="text-[10px] font-semibold text-gray-400 font-mono px-1.5">
                    {grp.product_count ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section: Hierarchical Categories (UNSPSC Aligned) */}
        <div>
          <div className="text-[10px] uppercase font-bold tracking-wider text-gray-400 px-3 mb-1.5 flex items-center justify-between">
            <span>Standard Categories</span>
            <span className="text-[9px] bg-gray-100 px-1 py-0.5 rounded text-gray-500 font-mono">UNSPSC</span>
          </div>

          <div className="space-y-1">
            {categoryTree.filter(matchesSearch).map((parent) => {
              const isExpanded = expandedNodes[parent.code] ?? false;
              const isParentSelected = filterState.selectedCategoryCode === parent.code;
              const hasChildren = parent.children && parent.children.length > 0;

              return (
                <div key={parent.code} className="space-y-0.5">
                  {/* Parent Node Row */}
                  <div
                    onClick={() => onSelectCategory(parent)}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-md cursor-pointer transition select-none ${
                      isParentSelected
                        ? 'bg-[#12304A] text-white font-bold'
                        : 'text-gray-800 hover:bg-gray-100 font-semibold'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {hasChildren ? (
                        <button
                          type="button"
                          onClick={(e) => toggleExpand(parent.code, e)}
                          className="p-0.5 hover:bg-black/10 rounded"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                        </button>
                      ) : (
                        <span className="w-3.5" />
                      )}
                      <span className={isParentSelected ? 'text-cyan-300' : 'text-[#167D9A]'}>
                        {getCategoryIcon(parent.icon_name)}
                      </span>
                      <span className="truncate">{parent.name}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                          isParentSelected ? 'bg-cyan-900/40 text-cyan-200' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {parent.total_aggregate_products ?? parent.product_count ?? 0}
                      </span>
                    </div>
                  </div>

                  {/* Child Subcategories (Indented) */}
                  {hasChildren && isExpanded && (
                    <div className="pl-6 pr-1 space-y-0.5 border-l-2 border-gray-100 ml-4 my-1">
                      {parent.children?.filter(matchesSearch).map((sub) => {
                        const isSubSelected = filterState.selectedCategoryCode === sub.code;

                        return (
                          <div
                            key={sub.code}
                            onClick={() => onSelectCategory(sub)}
                            className={`flex items-center justify-between px-2 py-1.5 rounded-md cursor-pointer transition select-none ${
                              isSubSelected
                                ? 'bg-[#167D9A] text-white font-bold shadow-sm'
                                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                            }`}
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span className={isSubSelected ? 'text-white' : 'text-gray-400'}>
                                {getCategoryIcon(sub.icon_name)}
                              </span>
                              <span className="truncate text-[11px]">{sub.name}</span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {sub.unspsc_code && (
                                <span
                                  className={`text-[9px] font-mono px-1 py-0.5 rounded ${
                                    isSubSelected
                                      ? 'bg-cyan-900/40 text-cyan-200'
                                      : 'bg-gray-100 text-gray-700'
                                  }`}
                                >
                                  {sub.unspsc_code.slice(-4)}
                                </span>
                              )}
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-bold ${
                                  isSubSelected
                                    ? 'bg-cyan-900/40 text-cyan-200'
                                    : 'text-gray-700'
                                }`}
                              >
                                {sub.product_count ?? 0}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sidebar Footer Metrics */}
      <div className="p-3 border-t border-[#DCE3EA] bg-gray-50/70 text-[11px] text-gray-500 flex justify-between items-center">
        <span>Standard: ISO / UNSPSC / GS1</span>
        <span className="font-semibold text-emerald-700 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Active
        </span>
      </div>
    </div>
  );
};
export default ProdmgmtTreeView;

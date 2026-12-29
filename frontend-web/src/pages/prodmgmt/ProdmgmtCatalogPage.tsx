import React, { useState, useEffect } from 'react';
import { prodmgmtApi } from './prodmgmt_api';
import {
  ProdmgmtCategory,
  ProdmgmtLogicalGroup,
  ProdmgmtProduct,
  ProdmgmtFilterState,
  ProdmgmtNavigationOverview,
} from './prodmgmt_types';
import { ProdmgmtTreeView } from './ProdmgmtTreeView';
import { ProdmgmtProductGrid } from './ProdmgmtProductGrid';
import { ProdmgmtProductDetailModal } from './ProdmgmtProductDetailModal';
import { ProdmgmtAllocationModal } from './ProdmgmtAllocationModal';
import {
  Boxes,
  Search,
  Filter,
  Grid,
  List,
  Layers,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  X,
  Plus
} from 'lucide-react';

export const ProdmgmtCatalogPage: React.FC = () => {
  const [overview, setOverview] = useState<ProdmgmtNavigationOverview | null>(null);
  const [products, setProducts] = useState<ProdmgmtProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Filter State
  const [filterState, setFilterState] = useState<ProdmgmtFilterState>({
    searchTerm: '',
    selectedCategoryCode: undefined,
    selectedCategoryName: undefined,
    selectedGroupCode: undefined,
    selectedGroupName: undefined,
    selectedTier: 'ALL',
    selectedDeployment: 'ALL',
    selectedStatus: 'ALL',
  });

  // Modal States
  const [selectedProductForDetail, setSelectedProductForDetail] = useState<ProdmgmtProduct | null>(null);
  const [selectedProductForAllocate, setSelectedProductForAllocate] = useState<ProdmgmtProduct | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadData = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);

      const nav = await prodmgmtApi.getNavigationOverview();
      setOverview(nav);

      // Load products based on filterState
      await fetchFilteredProducts(filterState);
    } catch (err) {
      console.error('Failed to load product management catalog:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchFilteredProducts = async (filters: ProdmgmtFilterState) => {
    const params: Record<string, any> = {};
    if (filters.selectedCategoryCode) {
      params.category_code = filters.selectedCategoryCode;
      params.include_subcategories = true;
    }
    if (filters.selectedGroupCode) {
      params.group_code = filters.selectedGroupCode;
    }
    if (filters.selectedTier !== 'ALL') {
      params.standard_tier = filters.selectedTier;
    }
    if (filters.selectedDeployment !== 'ALL') {
      params.deployment_model = filters.selectedDeployment;
    }
    if (filters.selectedStatus !== 'ALL') {
      params.status = filters.selectedStatus;
    }
    if (filters.searchTerm) {
      params.search = filters.searchTerm;
    }

    const prods = await prodmgmtApi.getProducts(params);
    setProducts(prods);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handlers for Tree Navigation
  const handleSelectAll = () => {
    const updated: ProdmgmtFilterState = {
      ...filterState,
      selectedCategoryCode: undefined,
      selectedCategoryName: undefined,
      selectedGroupCode: undefined,
      selectedGroupName: undefined,
    };
    setFilterState(updated);
    fetchFilteredProducts(updated);
  };

  const handleSelectCategory = (category: ProdmgmtCategory) => {
    const updated: ProdmgmtFilterState = {
      ...filterState,
      selectedCategoryCode: category.code,
      selectedCategoryName: category.name,
      selectedGroupCode: undefined,
      selectedGroupName: undefined,
    };
    setFilterState(updated);
    fetchFilteredProducts(updated);
  };

  const handleSelectGroup = (group: ProdmgmtLogicalGroup) => {
    const updated: ProdmgmtFilterState = {
      ...filterState,
      selectedGroupCode: group.code,
      selectedGroupName: group.name,
      selectedCategoryCode: undefined,
      selectedCategoryName: undefined,
    };
    setFilterState(updated);
    fetchFilteredProducts(updated);
  };

  const handleFilterChange = (key: keyof ProdmgmtFilterState, val: string) => {
    const updated = { ...filterState, [key]: val };
    setFilterState(updated);
    fetchFilteredProducts(updated);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="flex h-screen bg-[#F5F7FA] overflow-hidden text-[#263746]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#12304A] text-white px-4 py-3 rounded-xl shadow-lg border border-cyan-500/40 flex items-center gap-2 text-xs font-semibold animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* LEFT SIDEBAR: Hierarchical Classification Tree */}
      <aside className="w-80 shrink-0 h-full hidden lg:block">
        <ProdmgmtTreeView
          categoryTree={overview?.category_tree || []}
          logicalGroups={overview?.logical_groups || []}
          totalProductCount={overview?.metrics.total_products || 0}
          filterState={filterState}
          onSelectAll={handleSelectAll}
          onSelectCategory={handleSelectCategory}
          onSelectGroup={handleSelectGroup}
        />
      </aside>

      {/* MAIN VIEW AREA */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header & Breadcrumbs */}
        <header className="p-5 border-b border-[#DCE3EA] bg-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
          <div>
            {/* Breadcrumb Path */}
            <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium mb-1">
              <span
                onClick={handleSelectAll}
                className="hover:text-[#167D9A] cursor-pointer"
              >
                Products
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-gray-400" />

              {filterState.selectedCategoryName ? (
                <span className="font-bold text-[#12304A] bg-gray-100 px-2 py-0.5 rounded">
                  {filterState.selectedCategoryName}
                </span>
              ) : filterState.selectedGroupName ? (
                <span className="font-bold text-[#12304A] bg-blue-50 px-2 py-0.5 rounded">
                  Group: {filterState.selectedGroupName}
                </span>
              ) : (
                <span className="font-bold text-[#12304A]">All Suites ({products.length})</span>
              )}
            </div>

            <h1 className="text-xl font-bold text-[#12304A]">
              International Logistics Product Management
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => loadData(true)}
              className="flex items-center gap-1.5 bg-white border border-[#DCE3EA] hover:bg-gray-50 text-gray-700 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </header>

        {/* Filter Toolbar */}
        <div className="p-4 bg-white border-b border-[#DCE3EA] flex flex-col md:flex-row justify-between items-center gap-3 shrink-0">
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search products, keywords, HS/UNSPSC..."
              value={filterState.searchTerm}
              onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#167D9A]"
            />
            {filterState.searchTerm && (
              <button
                onClick={() => handleFilterChange('searchTerm', '')}
                className="absolute right-2.5 top-2.5 text-gray-400 hover:text-gray-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Faceted Filters & View Toggle */}
          <div className="flex items-center gap-2.5 w-full md:w-auto justify-end flex-wrap">
            {/* Tier Filter */}
            <select
              value={filterState.selectedTier}
              onChange={(e) => handleFilterChange('selectedTier', e.target.value)}
              className="py-1.5 px-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs text-gray-700 font-semibold focus:outline-none"
            >
              <option value="ALL">All Tiers</option>
              <option value="ENTERPRISE">Enterprise</option>
              <option value="PROFESSIONAL">Professional</option>
              <option value="STANDARD">Standard</option>
              <option value="STARTER">Starter</option>
            </select>

            {/* Deployment Filter */}
            <select
              value={filterState.selectedDeployment}
              onChange={(e) => handleFilterChange('selectedDeployment', e.target.value)}
              className="py-1.5 px-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs text-gray-700 font-semibold focus:outline-none"
            >
              <option value="ALL">All Deployments</option>
              <option value="MULTI_TENANT_CLOUD">Multi-Tenant Cloud</option>
              <option value="HYBRID_DEDICATED">Hybrid Dedicated</option>
              <option value="ON_PREMISES_AIRGAP">On-Premises Airgap</option>
            </select>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-gray-100 p-0.5 rounded-lg border border-gray-200">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition ${
                  viewMode === 'grid' ? 'bg-white shadow-xs text-[#12304A]' : 'text-gray-400 hover:text-gray-700'
                }`}
                title="Grid Card View"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md transition ${
                  viewMode === 'table' ? 'bg-white shadow-xs text-[#12304A]' : 'text-gray-400 hover:text-gray-700'
                }`}
                title="Table/List View"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Products Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <ProdmgmtProductGrid
            products={products}
            viewMode={viewMode}
            onSelectProduct={(p) => setSelectedProductForDetail(p)}
            onOpenAllocate={(p) => setSelectedProductForAllocate(p)}
          />
        </div>
      </main>

      {/* Product Detail Modal */}
      {selectedProductForDetail && (
        <ProdmgmtProductDetailModal
          product={selectedProductForDetail}
          onClose={() => setSelectedProductForDetail(null)}
          onOpenAllocate={(p) => setSelectedProductForAllocate(p)}
        />
      )}

      {/* License Allocation Modal */}
      {selectedProductForAllocate && (
        <ProdmgmtAllocationModal
          product={selectedProductForAllocate}
          onClose={() => setSelectedProductForAllocate(null)}
          onSuccess={() => showToast(`License quota allocated for ${selectedProductForAllocate.name} successfully!`)}
        />
      )}
    </div>
  );
};
export default ProdmgmtCatalogPage;

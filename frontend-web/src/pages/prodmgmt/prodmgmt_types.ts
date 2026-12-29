// International Standardized Product Management Types
// All entities follow 'prodmgmt_' naming conventions

export interface ProdmgmtCategory {
  id: number;
  code: string;
  name: string;
  unspsc_code?: string;
  gs1_gpc_brick?: string;
  icon_name: string;
  description?: string;
  sort_order: number;
  is_active: boolean;
  level?: number;
  product_count?: number;
  total_aggregate_products?: number;
  children?: ProdmgmtCategory[];
}

export interface ProdmgmtLogicalGroup {
  id: number;
  code: string;
  name: string;
  tagline?: string;
  color_hex: string;
  badge_text: string;
  description?: string;
  icon_name: string;
  sort_order: number;
  is_active: boolean;
  product_count?: number;
}

export interface ProdmgmtModule {
  id: number;
  code: string;
  name: string;
  description?: string;
  is_core: boolean;
  is_license_entitled: boolean;
  entitlement_unit: string;
  sort_order: number;
  is_active: boolean;
}

export interface ProdmgmtProduct {
  id: number;
  uuid: string;
  code: string;
  name: string;
  tagline?: string;
  category: number;
  category_name?: string;
  category_code?: string;
  parent_category_name?: string;
  unspsc_code?: string;
  logical_group?: number;
  logical_group_name?: string;
  logical_group_code?: string;
  logical_group_color?: string;
  version: string;
  standard_tier: 'ENTERPRISE' | 'PROFESSIONAL' | 'STANDARD' | 'STARTER';
  deployment_model: 'MULTI_TENANT_CLOUD' | 'HYBRID_DEDICATED' | 'ON_PREMISES_AIRGAP';
  status: 'ACTIVE' | 'BETA' | 'MAINTENANCE' | 'DEPRECATED';
  pricing_model: 'TIERED_SUBSCRIPTION' | 'TRANSACTION_VOLUME' | 'HYBRID_SEATS';
  base_price_monthly_usd: number;
  minimum_commitment_months?: number;
  sla_uptime_pct: number;
  icon_name: string;
  overview_description?: string;
  compliance_certifications: string[];
  supported_regions: string[];
  supported_currencies: string[];
  technical_specifications?: Record<string, string>;
  core_modules_count: number;
  total_modules_count: number;
  modules?: ProdmgmtModule[];
  sort_order: number;
}

export interface ProdmgmtAllocation {
  id: number;
  allocator_company: number;
  allocator_company_name?: string;
  recipient_company: number;
  recipient_company_name?: string;
  product: number;
  product_code?: string;
  product_name?: string;
  allocated_license_quota: number;
  used_license_quota: number;
  remaining_quota: number;
  authorized_modules: string[];
  can_redistribute: boolean;
  custom_wholesale_price_monthly?: number;
  status: 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'REVOKED';
  valid_until?: string;
}

export interface ProdmgmtNavigationOverview {
  status: string;
  metrics: {
    total_products: number;
    active_products: number;
    total_modules: number;
    total_categories: number;
  };
  category_tree: ProdmgmtCategory[];
  logical_groups: ProdmgmtLogicalGroup[];
  tier_breakdown: { standard_tier: string; count: number }[];
  deployment_breakdown: { deployment_model: string; count: number }[];
}

export interface ProdmgmtFilterState {
  searchTerm: string;
  selectedCategoryCode?: string;
  selectedCategoryName?: string;
  selectedGroupCode?: string;
  selectedGroupName?: string;
  selectedTier: string;
  selectedDeployment: string;
  selectedStatus: string;
}

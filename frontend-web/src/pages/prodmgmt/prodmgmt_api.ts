import { apiClient } from '../../api/client';
import {
  ProdmgmtCategory,
  ProdmgmtLogicalGroup,
  ProdmgmtProduct,
  ProdmgmtAllocation,
  ProdmgmtNavigationOverview,
} from './prodmgmt_types';

export const prodmgmtApi = {
  // Navigation Overview (Tree, Groups, Metrics in 1 Call)
  getNavigationOverview: async (): Promise<ProdmgmtNavigationOverview> => {
    const res = await apiClient.get('/prodmgmt/products/navigation-overview/');
    return res.data;
  },

  // Category Tree
  getCategoryTree: async (): Promise<ProdmgmtCategory[]> => {
    const res = await apiClient.get('/prodmgmt/categories/tree/');
    return res.data?.tree || [];
  },

  // Logical Product Groups
  getLogicalGroups: async (): Promise<ProdmgmtLogicalGroup[]> => {
    const res = await apiClient.get('/prodmgmt/groups/');
    return res.data?.results || res.data || [];
  },

  // Products with multifaceted filters
  getProducts: async (params?: Record<string, any>): Promise<ProdmgmtProduct[]> => {
    const res = await apiClient.get('/prodmgmt/products/', { params });
    return res.data?.results || res.data || [];
  },

  // Deep-dive product specification & modules
  getProductDetail: async (id: number | string): Promise<ProdmgmtProduct> => {
    const res = await apiClient.get(`/prodmgmt/products/${id}/`);
    return res.data;
  },

  // Allocations
  getAllocations: async (): Promise<ProdmgmtAllocation[]> => {
    const res = await apiClient.get('/prodmgmt/allocations/');
    return res.data?.results || res.data || [];
  },

  createAllocation: async (payload: {
    allocator_company?: number;
    recipient_company: number;
    product: number;
    allocated_license_quota: number;
    authorized_modules: string[];
    can_redistribute?: boolean;
    custom_wholesale_price_monthly?: number;
  }): Promise<ProdmgmtAllocation> => {
    const res = await apiClient.post('/prodmgmt/allocations/', payload);
    return res.data;
  },

  // Helper to load company partners for allocation
  getCompanies: async (): Promise<any[]> => {
    const res = await apiClient.get('/companies/');
    return res.data?.results || res.data || [];
  },
};

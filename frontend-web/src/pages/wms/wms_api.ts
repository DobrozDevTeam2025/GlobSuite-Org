import { apiClient as client } from '../../api/client';
import {
  WmsWarehouse,
  WmsZone,
  WmsBin,
  WmsItem,
  WmsLpn,
  WmsInventoryBalance,
  WmsInventoryLedger,
  WmsDock,
  WmsAsn,
  WmsReceipt,
  WmsOrder,
  WmsTask,
  WmsCountPlan,
  WmsInventoryHold,
  WmsBillingActivity,
  WmsExecutiveMetrics
} from './wms_types';

export const wmsApi = {
  // Warehouses & Infrastructure
  getWarehouses: async (): Promise<WmsWarehouse[]> => {
    const res = await client.get('/wms/warehouses/');
    return res.data.results ? res.data.results : res.data;
  },

  getZones: async (warehouseId?: number): Promise<WmsZone[]> => {
    const res = await client.get('/wms/zones/', { params: warehouseId ? { warehouse: warehouseId } : {} });
    return res.data.results ? res.data.results : res.data;
  },

  getBins: async (params?: Record<string, any>): Promise<WmsBin[]> => {
    const res = await client.get('/wms/bins/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getDocks: async (warehouseId?: number): Promise<WmsDock[]> => {
    const res = await client.get('/wms/docks/', { params: warehouseId ? { warehouse: warehouseId } : {} });
    return res.data.results ? res.data.results : res.data;
  },

  // SKU Master & LPNs
  getItems: async (params?: Record<string, any>): Promise<WmsItem[]> => {
    const res = await client.get('/wms/items/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getLpns: async (): Promise<WmsLpn[]> => {
    const res = await client.get('/wms/lpns/');
    return res.data.results ? res.data.results : res.data;
  },

  // Real-time Inventory & Ledger
  getInventoryBalances: async (params?: Record<string, any>): Promise<WmsInventoryBalance[]> => {
    const res = await client.get('/wms/inventory-balances/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getInventoryLedger: async (params?: Record<string, any>): Promise<WmsInventoryLedger[]> => {
    const res = await client.get('/wms/inventory-ledger/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  // Inbound & Receipts
  getAsns: async (): Promise<WmsAsn[]> => {
    const res = await client.get('/wms/asns/');
    return res.data.results ? res.data.results : res.data;
  },

  createAsn: async (data: any) => {
    const res = await client.post('/wms/asns/', data);
    return res.data;
  },

  getReceipts: async (): Promise<WmsReceipt[]> => {
    const res = await client.get('/wms/receipts/');
    return res.data.results ? res.data.results : res.data;
  },

  processReceipt: async (id: number, lines?: any[]) => {
    const res = await client.post(`/wms/receipts/${id}/process_receiving/`, { lines });
    return res.data;
  },

  // Outbound Orders & Waves
  getOrders: async (params?: Record<string, any>): Promise<WmsOrder[]> => {
    const res = await client.get('/wms/orders/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  allocateOrderFefo: async (id: number) => {
    const res = await client.post(`/wms/orders/${id}/allocate_fefo/`);
    return res.data;
  },

  dispatchOrder: async (id: number) => {
    const res = await client.post(`/wms/orders/${id}/dispatch/`);
    return res.data;
  },

  // Floor Tasks (Putaway, Pick, Replenish)
  getTasks: async (params?: Record<string, any>): Promise<WmsTask[]> => {
    const res = await client.get('/wms/tasks/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  completeTask: async (id: number, data?: { quantity_confirmed?: number }) => {
    const res = await client.post(`/wms/tasks/${id}/complete_task/`, data || {});
    return res.data;
  },

  // Cycle Counts & Holds
  getCountPlans: async (): Promise<WmsCountPlan[]> => {
    const res = await client.get('/wms/count-plans/');
    return res.data.results ? res.data.results : res.data;
  },

  approveCountPlan: async (id: number) => {
    const res = await client.post(`/wms/count-plans/${id}/approve_and_post/`);
    return res.data;
  },

  getHolds: async (): Promise<WmsInventoryHold[]> => {
    const res = await client.get('/wms/inventory-holds/');
    return res.data.results ? res.data.results : res.data;
  },

  releaseHold: async (id: number) => {
    const res = await client.post(`/wms/inventory-holds/${id}/release/`);
    return res.data;
  },

  // 3PL Billing
  getBillingActivities: async (): Promise<WmsBillingActivity[]> => {
    const res = await client.get('/wms/billing-activities/');
    return res.data.results ? res.data.results : res.data;
  },

  // Executive Metrics & Personas
  getExecutiveMetrics: async (): Promise<WmsExecutiveMetrics> => {
    const res = await client.get('/wms/executive-metrics/');
    return res.data;
  },

  getPersonaDashboard: async (role?: string) => {
    const res = await client.get('/wms/persona-dashboard/', { params: role ? { role } : {} });
    return res.data;
  }
};


import { apiClient as client } from '../../api/client';
import {
  FourplPartner,
  FourplShipment,
  FourplShipmentLeg,
  FourplOrchestrationPlan,
  FourplProviderAllocation,
  FourplControlTowerEvent,
  FourplProviderScorecard,
  FourplProcurementRfq,
  FourplProcurementBid,
  FourplMilestone,
  FourplException,
  FourplWarehouseOrder,
  FourplInventorySnapshot,
  FourplTransportOrder,
  FourplDeliveryPod,
  FourplInvoice,
  FourplCostSettlement,
  FourplClaim,
  FourplExecutiveMetrics,
} from './fourpl_types';

export const fourplApi = {
  // Executive Metrics
  getExecutiveMetrics: async (): Promise<FourplExecutiveMetrics> => {
    const res = await client.get('/fourpl/metrics/executive/');
    return res.data;
  },

  // Partners
  getPartners: async (params?: Record<string, any>): Promise<FourplPartner[]> => {
    const res = await client.get('/fourpl/partners/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createPartner: async (data: Partial<FourplPartner>): Promise<FourplPartner> => {
    const res = await client.post('/fourpl/partners/', data);
    return res.data;
  },

  // Shipments
  getShipments: async (params?: Record<string, any>): Promise<FourplShipment[]> => {
    const res = await client.get('/fourpl/shipments/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getShipmentDetail: async (id: number): Promise<FourplShipment> => {
    const res = await client.get(`/fourpl/shipments/${id}/`);
    return res.data;
  },

  createShipment: async (data: Partial<FourplShipment>): Promise<FourplShipment> => {
    const res = await client.post('/fourpl/shipments/', data);
    return res.data;
  },

  rerouteShipment: async (id: number, strategy: string): Promise<any> => {
    const res = await client.post(`/fourpl/shipments/${id}/reroute/`, { strategy });
    return res.data;
  },

  // Orchestration Plans & Legs
  getOrchestrationPlans: async (params?: Record<string, any>): Promise<FourplOrchestrationPlan[]> => {
    const res = await client.get('/fourpl/orchestration-plans/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getShipmentLegs: async (params?: Record<string, any>): Promise<FourplShipmentLeg[]> => {
    const res = await client.get('/fourpl/legs/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getProviderAllocations: async (params?: Record<string, any>): Promise<FourplProviderAllocation[]> => {
    const res = await client.get('/fourpl/allocations/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  // Control Tower Events & Exceptions
  getControlTowerEvents: async (params?: Record<string, any>): Promise<FourplControlTowerEvent[]> => {
    const res = await client.get('/fourpl/control-tower-events/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createControlTowerEvent: async (data: Partial<FourplControlTowerEvent>): Promise<FourplControlTowerEvent> => {
    const res = await client.post('/fourpl/control-tower-events/', data);
    return res.data;
  },

  getExceptions: async (params?: Record<string, any>): Promise<FourplException[]> => {
    const res = await client.get('/fourpl/exceptions/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  // Provider Scorecards
  getScorecards: async (params?: Record<string, any>): Promise<FourplProviderScorecard[]> => {
    const res = await client.get('/fourpl/scorecards/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  // Procurement RFQs & Bids
  getProcurementRfqs: async (params?: Record<string, any>): Promise<FourplProcurementRfq[]> => {
    const res = await client.get('/fourpl/procurement-rfqs/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getProcurementBids: async (params?: Record<string, any>): Promise<FourplProcurementBid[]> => {
    const res = await client.get('/fourpl/procurement-bids/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  // 3PL Warehouse & Inventory
  getWarehouseOrders: async (params?: Record<string, any>): Promise<FourplWarehouseOrder[]> => {
    const res = await client.get('/fourpl/warehouse-orders/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getInventorySnapshots: async (params?: Record<string, any>): Promise<FourplInventorySnapshot[]> => {
    const res = await client.get('/fourpl/inventory-snapshots/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  // Transport & Delivery PODs
  getTransportOrders: async (params?: Record<string, any>): Promise<FourplTransportOrder[]> => {
    const res = await client.get('/fourpl/transport-orders/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getDeliveryPods: async (params?: Record<string, any>): Promise<FourplDeliveryPod[]> => {
    const res = await client.get('/fourpl/delivery-pods/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  // Invoices, Cost Settlements, Claims
  getInvoices: async (params?: Record<string, any>): Promise<FourplInvoice[]> => {
    const res = await client.get('/fourpl/invoices/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getCostSettlements: async (params?: Record<string, any>): Promise<FourplCostSettlement[]> => {
    const res = await client.get('/fourpl/cost-settlements/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getClaims: async (params?: Record<string, any>): Promise<FourplClaim[]> => {
    const res = await client.get('/fourpl/claims/', { params });
    return res.data.results ? res.data.results : res.data;
  },
};

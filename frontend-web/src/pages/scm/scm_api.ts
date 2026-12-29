import { apiClient as client } from '../../api/client';
import { ScmPlant, ScmProductSku, ScmSupplier, ScmForecast, ScmPurchaseOrder } from './scm_types';

const unwrap = <T>(res: { data: any }): T => {
  if (res.data && Array.isArray(res.data.results)) {
    return res.data.results as T;
  }
  return res.data as T;
};

export const scmApi = {
  getBusinessUnits: async (): Promise<any[]> => unwrap(await client.get('/scm/business-units/')),
  getPlants: async (): Promise<ScmPlant[]> => unwrap(await client.get('/scm/plants/')),
  getSuppliers: async (): Promise<ScmSupplier[]> => unwrap(await client.get('/scm/suppliers/')),
  getCustomers: async (): Promise<any[]> => unwrap(await client.get('/scm/customers/')),
  getProducts: async (): Promise<ScmProductSku[]> => unwrap(await client.get('/scm/products/')),

  getSopCycles: async (): Promise<any[]> => unwrap(await client.get('/scm/sop-cycles/')),
  publishSopCycle: async (id: number) => (await client.post(`/scm/sop-cycles/${id}/publish/`, {})).data,
  getForecasts: async (): Promise<ScmForecast[]> => unwrap(await client.get('/scm/forecasts/')),
  overrideForecast: async (id: number, consensus_qty: number, reason: string) =>
    (await client.post(`/scm/forecasts/${id}/override/`, { consensus_qty, reason })).data,
  getScenarios: async (): Promise<any[]> => unwrap(await client.get('/scm/scenarios/')),
  getSupplyPlans: async (): Promise<any[]> => unwrap(await client.get('/scm/supply-plans/')),
  runSupplyNetting: async (plant: number, sku: number, gross_demand_qty: number) =>
    (await client.post('/scm/supply-plans/run-netting/', { plant, sku, gross_demand_qty })).data,

  getRequisitions: async (): Promise<any[]> => unwrap(await client.get('/scm/requisitions/')),
  approveRequisition: async (id: number) => (await client.post(`/scm/requisitions/${id}/approve/`, {})).data,
  getRfqs: async (): Promise<any[]> => unwrap(await client.get('/scm/rfqs/')),
  awardRfq: async (id: number, bid_id: number) => (await client.post(`/scm/rfqs/${id}/award/`, { bid_id })).data,
  getContracts: async (): Promise<any[]> => unwrap(await client.get('/scm/contracts/')),
  getPurchaseOrders: async (): Promise<ScmPurchaseOrder[]> => unwrap(await client.get('/scm/purchase-orders/')),
  releasePo: async (id: number) => (await client.post(`/scm/purchase-orders/${id}/release/`, {})).data,
  submitSupplierAsn: async (id: number, asn_reference: string) =>
    (await client.post(`/scm/purchase-orders/${id}/supplier-asn/`, { asn_reference })).data,
  postLandedCostErp: async (id: number) =>
    (await client.post(`/scm/purchase-orders/${id}/landed-cost-erp/`, {})).data,

  getScorecards: async (): Promise<any[]> => unwrap(await client.get('/scm/scorecards/')),
  getRisks: async (): Promise<any[]> => unwrap(await client.get('/scm/risks/')),
  getInventoryPolicies: async (): Promise<any[]> => unwrap(await client.get('/scm/inventory-policies/')),
  getReplenishments: async (): Promise<any[]> => unwrap(await client.get('/scm/replenishments/')),
  getProductionRefs: async (): Promise<any[]> => unwrap(await client.get('/scm/production-refs/')),
  getCustomerOrders: async (): Promise<any[]> => unwrap(await client.get('/scm/customer-orders/')),
  checkAtp: async (id: number) => (await client.post(`/scm/customer-orders/${id}/check-atp/`, {})).data,

  getShipmentRefs: async (): Promise<any[]> => unwrap(await client.get('/scm/shipment-refs/')),
  getQualityResults: async (): Promise<any[]> => unwrap(await client.get('/scm/quality-results/')),
  getTradeCompliance: async (): Promise<any[]> => unwrap(await client.get('/scm/trade-compliance/')),
  releaseTradeHold: async (id: number) => (await client.post(`/scm/trade-compliance/${id}/release/`, {})).data,

  getLandedCosts: async (): Promise<any[]> => unwrap(await client.get('/scm/landed-costs/')),
  getInvoiceRefs: async (): Promise<any[]> => unwrap(await client.get('/scm/invoice-refs/')),
  getEmissions: async (): Promise<any[]> => unwrap(await client.get('/scm/emissions/')),
  getIntegrationEvents: async (): Promise<any[]> => unwrap(await client.get('/scm/integration-events/')),
  replayIntegrationEvent: async (id: number) => (await client.post(`/scm/integration-events/${id}/replay/`, {})).data,
  simulateIntegrationFailure: async (id: number) => (await client.post(`/scm/integration-events/${id}/simulate-failure/`, {})).data,
  getAuditLogs: async (): Promise<any[]> => unwrap(await client.get('/scm/audit-logs/')),

  getDashboardSummary: async (roleView = 'executive', plantId?: number) =>
    (await client.get('/scm/dashboard-summary/', { params: { role_view: roleView, ...(plantId ? { plant: plantId } : {}) } })).data,
  getRbacMatrix: async () => (await client.get('/scm/rbac/matrix/')).data,
};

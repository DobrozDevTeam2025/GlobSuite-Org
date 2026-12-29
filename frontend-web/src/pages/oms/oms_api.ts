import { apiClient as client } from '../../api/client';
import { OmsLegalEntity, OmsBranch, OmsCustomer, OmsProduct, OmsSalesOrder } from './oms_types';

const unwrap = <T>(res: { data: any }): T => {
  if (res.data && Array.isArray(res.data.results)) {
    return res.data.results as T;
  }
  return res.data as T;
};

export const omsApi = {
  getLegalEntities: async (): Promise<OmsLegalEntity[]> => unwrap(await client.get('/oms/legal-entities/')),
  getBranches: async (): Promise<OmsBranch[]> => unwrap(await client.get('/oms/branches/')),
  getCustomers: async (): Promise<OmsCustomer[]> => unwrap(await client.get('/oms/customers/')),
  getSuppliers: async (): Promise<any[]> => unwrap(await client.get('/oms/suppliers/')),
  getProducts: async (): Promise<OmsProduct[]> => unwrap(await client.get('/oms/products/')),
  getFxRates: async (): Promise<any[]> => unwrap(await client.get('/oms/fx-rates/')),

  getOrders: async (branchId?: number): Promise<OmsSalesOrder[]> =>
    unwrap(await client.get('/oms/orders/', { params: branchId ? { branch: branchId } : {} })),
  intakeOrder: async (data: any) => (await client.post('/oms/orders/intake/', data)).data,
  validateAndSubmit: async (id: number) => (await client.post(`/oms/orders/${id}/validate-submit/`, {})).data,
  releaseHold: async (id: number, hold_type: string, reason = 'Approved') =>
    (await client.post(`/oms/orders/${id}/release-hold/`, { hold_type, reason })).data,
  allocateOrder: async (id: number) => (await client.post(`/oms/orders/${id}/allocate/`, {})).data,
  requestFulfilment: async (id: number) => (await client.post(`/oms/orders/${id}/request-fulfilment/`, {})).data,
  amendOrder: async (id: number, change_summary: string, line_quantities: Record<string, number>) =>
    (await client.post(`/oms/orders/${id}/amend/`, { change_summary, line_quantities })).data,
  cancelOrder: async (id: number, reason: string) =>
    (await client.post(`/oms/orders/${id}/cancel/`, { reason })).data,
  requestInvoice: async (id: number) => (await client.post(`/oms/orders/${id}/request-invoice/`, {})).data,

  getApprovals: async (): Promise<any[]> => unwrap(await client.get('/oms/approvals/')),
  getAtpResults: async (): Promise<any[]> => unwrap(await client.get('/oms/atp-results/')),
  getAllocations: async (): Promise<any[]> => unwrap(await client.get('/oms/allocations/')),
  getBackorders: async (): Promise<any[]> => unwrap(await client.get('/oms/backorders/')),
  getFulfilmentRequests: async (): Promise<any[]> => unwrap(await client.get('/oms/fulfilment-requests/')),
  getFreightRequests: async (): Promise<any[]> => unwrap(await client.get('/oms/freight-requests/')),
  getTrackingEvents: async (): Promise<any[]> => unwrap(await client.get('/oms/tracking-events/')),
  getComplianceHolds: async (): Promise<any[]> => unwrap(await client.get('/oms/compliance-holds/')),
  getDocuments: async (): Promise<any[]> => unwrap(await client.get('/oms/documents/')),
  getRmas: async (): Promise<any[]> => unwrap(await client.get('/oms/rmas/')),
  createRma: async (data: any) => (await client.post('/oms/rmas/', data)).data,
  getExceptions: async (): Promise<any[]> => unwrap(await client.get('/oms/exceptions/')),
  getInvoiceRequests: async (): Promise<any[]> => unwrap(await client.get('/oms/invoice-requests/')),
  getIntegrationMessages: async (): Promise<any[]> => unwrap(await client.get('/oms/integration-messages/')),
  replayMessage: async (id: number) => (await client.post(`/oms/integration-messages/${id}/replay/`, {})).data,
  simulateFailure: async (id: number) => (await client.post(`/oms/integration-messages/${id}/simulate-failure/`, {})).data,
  getAuditEvents: async (): Promise<any[]> => unwrap(await client.get('/oms/audit-events/')),

  getDashboardSummary: async (roleView = 'executive', branchId?: number) =>
    (await client.get('/oms/dashboard-summary/', { params: { role_view: roleView, ...(branchId ? { branch: branchId } : {}) } })).data,
  getRbacMatrix: async () => (await client.get('/oms/rbac/matrix/')).data,
};

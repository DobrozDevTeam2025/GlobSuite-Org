import { apiClient as client } from '../../api/client';
import { LmsBranch, LmsLocation, LmsCustomer, LmsPartner, LmsOrder } from './lms_types';

const unwrap = <T>(res: { data: any }): T => {
  if (res.data && Array.isArray(res.data.results)) {
    return res.data.results as T;
  }
  return res.data as T;
};

export const lmsApi = {
  getBranches: async (): Promise<LmsBranch[]> => unwrap(await client.get('/lms/branches/')),
  getLocations: async (): Promise<LmsLocation[]> => unwrap(await client.get('/lms/locations/')),
  getServices: async (): Promise<any[]> => unwrap(await client.get('/lms/services/')),
  getFxRates: async (): Promise<any[]> => unwrap(await client.get('/lms/fx-rates/')),
  getCustomers: async (): Promise<LmsCustomer[]> => unwrap(await client.get('/lms/customers/')),
  createCustomer: async (data: any) => (await client.post('/lms/customers/', data)).data,
  approveCreditOverride: async (id: number) => (await client.post(`/lms/customers/${id}/approve-credit-override/`, {})).data,

  getPartners: async (): Promise<LmsPartner[]> => unwrap(await client.get('/lms/partners/')),
  createPartner: async (data: any) => (await client.post('/lms/partners/', data)).data,

  getOrders: async (branchId?: number): Promise<LmsOrder[]> =>
    unwrap(await client.get('/lms/orders/', { params: branchId ? { branch: branchId } : {} })),
  createOrder: async (data: any) => (await client.post('/lms/orders/', data)).data,
  transitionOrder: async (id: number, target_status: string, reason?: string, evidence_ref?: string) =>
    (await client.post(`/lms/orders/${id}/transition/`, { target_status, reason, evidence_ref })).data,
  createPlan: async (orderId: number, legs: any[], requires_approval = false) =>
    (await client.post(`/lms/orders/${orderId}/create-plan/`, { legs, requires_approval })).data,
  linkAdapters: async (orderId: number, payload: any = {}) =>
    (await client.post(`/lms/orders/${orderId}/link-adapters/`, payload)).data,
  approveHighValue: async (orderId: number) =>
    (await client.post(`/lms/orders/${orderId}/approve-high-value/`, {})).data,
  recordPodOverride: async (orderId: number, reason: string) =>
    (await client.post(`/lms/orders/${orderId}/pod-override/`, { reason })).data,
  reconcileFinance: async (orderId: number) =>
    (await client.post(`/lms/orders/${orderId}/reconcile-finance/`, {})).data,

  getPlans: async (): Promise<any[]> => unwrap(await client.get('/lms/plans/')),
  approvePlan: async (id: number) => (await client.post(`/lms/plans/${id}/approve/`, {})).data,

  getFreightRefs: async (): Promise<any[]> => unwrap(await client.get('/lms/freight-refs/')),
  getTmsRefs: async (): Promise<any[]> => unwrap(await client.get('/lms/tms-refs/')),
  getWmsRefs: async (): Promise<any[]> => unwrap(await client.get('/lms/wms-refs/')),

  getCustomsRefs: async (): Promise<any[]> => unwrap(await client.get('/lms/customs-refs/')),
  releaseCustomsHold: async (id: number, reason?: string) =>
    (await client.post(`/lms/customs-refs/${id}/release/`, { reason })).data,

  getTrackingEvents: async (): Promise<any[]> => unwrap(await client.get('/lms/tracking-events/')),
  ingestTrackingEvent: async (payload: any) => (await client.post('/lms/tracking-events/ingest/', payload)).data,

  getDocuments: async (): Promise<any[]> => unwrap(await client.get('/lms/documents/')),
  getExceptions: async (): Promise<any[]> => unwrap(await client.get('/lms/exceptions/')),
  createException: async (data: any) => (await client.post('/lms/exceptions/', data)).data,

  getCostAccruals: async (): Promise<any[]> => unwrap(await client.get('/lms/cost-accruals/')),
  getInvoiceRefs: async (): Promise<any[]> => unwrap(await client.get('/lms/invoice-refs/')),
  getClaims: async (): Promise<any[]> => unwrap(await client.get('/lms/claims/')),
  getSustainability: async (): Promise<any[]> => unwrap(await client.get('/lms/sustainability/')),

  getIntegrationEvents: async (): Promise<any[]> => unwrap(await client.get('/lms/integration-events/')),
  replayIntegrationEvent: async (id: number) => (await client.post(`/lms/integration-events/${id}/replay/`, {})).data,
  simulateIntegrationFailure: async (id: number) => (await client.post(`/lms/integration-events/${id}/simulate-failure/`, {})).data,
  getAuditLogs: async (): Promise<any[]> => unwrap(await client.get('/lms/audit-logs/')),

  getDashboardSummary: async (roleView = 'executive', branchId?: number) =>
    (await client.get('/lms/dashboard-summary/', { params: { role_view: roleView, ...(branchId ? { branch: branchId } : {}) } })).data,
  getRbacMatrix: async () => (await client.get('/lms/rbac/matrix/')).data,
};

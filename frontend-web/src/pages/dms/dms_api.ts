import { apiClient as client } from '../../api/client';
import {
  DmsHub,
  DmsDeliveryZone,
  DmsServiceCatalogue,
  DmsDeliverySlot,
  DmsDriver,
  DmsCarrierPartner,
  DmsRouteWave,
  DmsDeliveryJob,
  DmsPodRecord,
  DmsExceptionCase,
  DmsReturn,
  DmsCodCollection,
  DmsCharge,
  DmsExecutiveMetrics,
  DmsAutomationPolicy,
  DmsAutomationRunLog,
  DmsNotificationEvent,
  DmsDashboardSummary
} from './dms_types';

export const dmsApi = {
  // Executive Metrics
  getExecutiveMetrics: async (): Promise<DmsExecutiveMetrics> => {
    const res = await client.get('/dms/executive-metrics/');
    return res.data;
  },

  // Hubs & Infrastructure
  getHubs: async (): Promise<DmsHub[]> => {
    const res = await client.get('/dms/hubs/');
    return res.data.results ? res.data.results : res.data;
  },

  getZones: async (hubId?: number): Promise<DmsDeliveryZone[]> => {
    const res = await client.get('/dms/zones/', { params: hubId ? { hub: hubId } : {} });
    return res.data.results ? res.data.results : res.data;
  },

  getServices: async (): Promise<DmsServiceCatalogue[]> => {
    const res = await client.get('/dms/services/');
    return res.data.results ? res.data.results : res.data;
  },

  getSlots: async (hubId?: number): Promise<DmsDeliverySlot[]> => {
    const res = await client.get('/dms/slots/', { params: hubId ? { hub: hubId } : {} });
    return res.data.results ? res.data.results : res.data;
  },

  // Drivers & Carrier Network
  getDrivers: async (params?: Record<string, any>): Promise<DmsDriver[]> => {
    const res = await client.get('/dms/drivers/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createDriver: async (data: Partial<DmsDriver>): Promise<DmsDriver> => {
    const res = await client.post('/dms/drivers/', data);
    return res.data;
  },

  getCarriers: async (): Promise<DmsCarrierPartner[]> => {
    const res = await client.get('/dms/carriers/');
    return res.data.results ? res.data.results : res.data;
  },

  createCarrier: async (data: Partial<DmsCarrierPartner>): Promise<DmsCarrierPartner> => {
    const res = await client.post('/dms/carriers/', data);
    return res.data;
  },

  // Route Waves & Dispatch
  getRouteWaves: async (): Promise<DmsRouteWave[]> => {
    const res = await client.get('/dms/route-waves/');
    return res.data.results ? res.data.results : res.data;
  },

  createRouteWave: async (data: Partial<DmsRouteWave>): Promise<DmsRouteWave> => {
    const res = await client.post('/dms/route-waves/', data);
    return res.data;
  },

  dispatchWave: async (id: number, data?: { driver_id?: number; vehicle_plate?: string; seal_number?: string }) => {
    const res = await client.post(`/dms/route-waves/${id}/dispatch_wave/`, data || {});
    return res.data;
  },

  // Delivery Jobs & Execution
  getJobs: async (params?: Record<string, any>): Promise<DmsDeliveryJob[]> => {
    const res = await client.get('/dms/jobs/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getJobDetail: async (id: number): Promise<DmsDeliveryJob> => {
    const res = await client.get(`/dms/jobs/${id}/`);
    return res.data;
  },

  createJob: async (data: Partial<DmsDeliveryJob>): Promise<DmsDeliveryJob> => {
    const res = await client.post('/dms/jobs/', data);
    return res.data;
  },

  updateJob: async (id: number, data: Partial<DmsDeliveryJob>): Promise<DmsDeliveryJob> => {
    const res = await client.patch(`/dms/jobs/${id}/`, data);
    return res.data;
  },

  recordArrival: async (id: number, data?: { latitude?: string; longitude?: string }) => {
    const res = await client.post(`/dms/jobs/${id}/record_arrival/`, data || {});
    return res.data;
  },

  capturePod: async (id: number, data: {
    recipient_name: string;
    relationship?: string;
    signature_svg_data?: string;
    photo_evidence_url?: string;
    otp_code_verified?: boolean;
    latitude?: string;
    longitude?: string;
  }) => {
    const res = await client.post(`/dms/jobs/${id}/capture_pod/`, data);
    return res.data;
  },

  recordFailedAttempt: async (id: number, data: {
    reason_code: string;
    attempt_notes: string;
    photo_proof_url?: string;
    next_action?: string;
  }) => {
    const res = await client.post(`/dms/jobs/${id}/record_failed_attempt/`, data);
    return res.data;
  },

  // ePOD Vault & Records
  getPodRecords: async (): Promise<DmsPodRecord[]> => {
    const res = await client.get('/dms/pod-records/');
    return res.data.results ? res.data.results : res.data;
  },

  // Exceptions Workbench
  getExceptions: async (): Promise<DmsExceptionCase[]> => {
    const res = await client.get('/dms/exceptions/');
    return res.data.results ? res.data.results : res.data;
  },

  resolveException: async (id: number, data: { status: string; resolution_notes?: string }): Promise<DmsExceptionCase> => {
    const res = await client.patch(`/dms/exceptions/${id}/`, data);
    return res.data;
  },

  createException: async (data: Partial<DmsExceptionCase>): Promise<DmsExceptionCase> => {
    const res = await client.post('/dms/exceptions/', data);
    return res.data;
  },

  // Reverse Returns
  getReturns: async (): Promise<DmsReturn[]> => {
    const res = await client.get('/dms/returns/');
    return res.data.results ? res.data.results : res.data;
  },

  createReturn: async (data: Partial<DmsReturn>): Promise<DmsReturn> => {
    const res = await client.post('/dms/returns/', data);
    return res.data;
  },

  updateReturn: async (id: number, data: Partial<DmsReturn>): Promise<DmsReturn> => {
    const res = await client.patch(`/dms/returns/${id}/`, data);
    return res.data;
  },

  // Cash on Delivery
  getCodCollections: async (): Promise<DmsCodCollection[]> => {
    const res = await client.get('/dms/cod-collections/');
    return res.data.results ? res.data.results : res.data;
  },

  reconcileCod: async (id: number, bankRef?: string) => {
    const res = await client.post(`/dms/cod-collections/${id}/reconcile/`, { bank_deposit_reference: bankRef });
    return res.data;
  },

  // Charges & Billing
  getCharges: async (): Promise<DmsCharge[]> => {
    const res = await client.get('/dms/charges/');
    return res.data.results ? res.data.results : res.data;
  },

  // Standardized Enterprise CRUD, Batch Ops, Bulk Import & Tracking Tokens
  getJobsPaginated: async (params?: Record<string, any>) => {
    const res = await client.get('/dms/jobs/', { params });
    return res.data;
  },
  updateJobWithReason: async (id: number, data: Record<string, any>) => {
    const res = await client.patch(`/dms/jobs/${id}/`, data);
    return res.data;
  },
  archiveJob: async (id: number, reason_code: string, reason_notes = '') => {
    const res = await client.post(`/dms/jobs/${id}/archive/`, { reason_code, reason_notes });
    return res.data;
  },
  bulkImportJobs: async (rows: any[], dry_run = true) => {
    const res = await client.post('/dms/jobs/bulk_import/', { rows, dry_run });
    return res.data;
  },
  batchUpdateStatus: async (job_ids: number[], status: string, reason_for_change: string) => {
    const res = await client.post('/dms/jobs/batch_status/', { job_ids, status, reason_for_change });
    return res.data;
  },
  batchAssignDriver: async (job_ids: number[], driver_id: number, reason_for_change: string) => {
    const res = await client.post('/dms/jobs/batch_assign_driver/', { job_ids, driver_id, reason_for_change });
    return res.data;
  },
  downloadBatchManifestPdf: async (job_ids: number[]) => {
    const res = await client.post('/dms/jobs/batch_manifest_pdf/', { job_ids }, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'dms_batch_manifest.pdf');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  issueTrackingToken: async (id: number) => {
    const res = await client.post(`/dms/jobs/${id}/issue_tracking_token/`, {});
    return res.data;
  },
  getPublicTracking: async (token: string) => {
    const res = await client.get(`/dms/public-track/${encodeURIComponent(token)}/`);
    return res.data;
  },
  submitPublicSelfService: async (token: string, payload: { special_instructions?: string; reschedule_auto?: boolean; slot_date?: string; preferred_channel?: string }) => {
    const res = await client.post(`/dms/public-track/${encodeURIComponent(token)}/`, payload);
    return res.data;
  },

  // Dual-Mode Manual & Automated Workflow Controls
  getAutomationPolicy: async (): Promise<DmsAutomationPolicy> => {
    const res = await client.get('/dms/automation-policy/');
    return res.data;
  },
  updateAutomationPolicy: async (data: Partial<DmsAutomationPolicy>): Promise<DmsAutomationPolicy> => {
    const res = await client.patch('/dms/automation-policy/', data);
    return res.data;
  },
  getAutomationRuns: async (): Promise<DmsAutomationRunLog[]> => {
    const res = await client.get('/dms/automation-runs/');
    return res.data?.results ?? res.data;
  },
  runAutomation: async (stage: string, dry_run = false) => {
    const res = await client.post('/dms/automation/run/', { stage, dry_run });
    return res.data;
  },
  getDashboardSummary: async (role: string): Promise<DmsDashboardSummary> => {
    const res = await client.get('/dms/dashboard-summary/', { params: { role } });
    return res.data;
  },
  validateJobAddress: async (id: number, payload: Record<string, any>) => {
    const res = await client.post(`/dms/jobs/${id}/validate_address/`, payload);
    return res.data;
  },
  checkJobServiceability: async (id: number, payload: Record<string, any>) => {
    const res = await client.post(`/dms/jobs/${id}/check_serviceability/`, payload);
    return res.data;
  },
  allocateJobSlot: async (id: number, payload: Record<string, any>) => {
    const res = await client.post(`/dms/jobs/${id}/allocate_slot/`, payload);
    return res.data;
  },
  calculateJobCharge: async (id: number, payload: Record<string, any>) => {
    const res = await client.post(`/dms/jobs/${id}/calculate_charge/`, payload);
    return res.data;
  },
  createIntakeItem: async (payload: Record<string, any>) => {
    const res = await client.post('/dms/intake-items/', payload);
    return res.data;
  },
  convertIntakeItem: async (id: number, mode: 'MANUAL' | 'AUTOMATED' = 'MANUAL') => {
    const res = await client.post(`/dms/intake-items/${id}/convert/`, { mode });
    return res.data;
  },
  autoIngestIntake: async (items: any[] | null = null, auto_convert = true) => {
    const res = await client.post('/dms/intake-items/auto_ingest/', { items, auto_convert });
    return res.data;
  },
  autoPlanWaves: async (hub_id?: number) => {
    const res = await client.post('/dms/route-waves/auto_plan/', hub_id ? { hub_id } : {});
    return res.data;
  },
  autoAssignWave: async (id: number) => {
    const res = await client.post(`/dms/route-waves/${id}/auto_assign/`, {});
    return res.data;
  },
  autoDispatchWaves: async () => {
    const res = await client.post('/dms/route-waves/auto_dispatch/', {});
    return res.data;
  },
  createHubScan: async (payload: Record<string, any>) => {
    const res = await client.post('/dms/hub-scans/', payload);
    return res.data;
  },
  autoAdvanceHubScans: async () => {
    const res = await client.post('/dms/hub-scans/auto_advance/', {});
    return res.data;
  },
  getPackages: async () => {
    const r = await client.get('/dms/packages/');
    return r.data?.results ?? r.data;
  },
  getNotifications: async (): Promise<DmsNotificationEvent[]> => {
    const r = await client.get('/dms/notifications/');
    return r.data?.results ?? r.data;
  },
  sendManualNotification: async (payload: Record<string, any>): Promise<DmsNotificationEvent> => {
    const r = await client.post('/dms/notifications/send_manual/', payload);
    return r.data;
  },
  retryNotification: async (id: number): Promise<DmsNotificationEvent> => {
    const r = await client.post(`/dms/notifications/${id}/retry/`, {});
    return r.data;
  },

  // Enterprise Solution Verticals & Admin
  getPudoLockers: async () => (await client.get('/dms/pudo-lockers/')).data?.results ?? (await client.get('/dms/pudo-lockers/')).data,
  getRtiAssets: async () => { const r = await client.get('/dms/rti-assets/'); return r.data?.results ?? r.data; },
  getIotTelemetry: async () => { const r = await client.get('/dms/iot-telemetry/'); return r.data?.results ?? r.data; },
  createIotReading: async (payload: any) => (await client.post('/dms/iot-telemetry/', payload)).data,
  getHazmatDeclarations: async () => { const r = await client.get('/dms/hazmat/'); return r.data?.results ?? r.data; },
  getEldLogs: async () => { const r = await client.get('/dms/eld-logs/'); return r.data?.results ?? r.data; },
  getCarbonLedger: async () => { const r = await client.get('/dms/carbon-ledger/'); return r.data?.results ?? r.data; },
  getIntakeItems: async () => { const r = await client.get('/dms/intake-items/'); return r.data?.results ?? r.data; },
  getHubScans: async () => { const r = await client.get('/dms/hub-scans/'); return r.data?.results ?? r.data; },
  getClaims: async () => { const r = await client.get('/dms/claims/'); return r.data?.results ?? r.data; },
  createClaim: async (payload: any) => (await client.post('/dms/claims/', payload)).data,
  getMarketplaceBids: async () => { const r = await client.get('/dms/marketplace-bids/'); return r.data?.results ?? r.data; },
  getRoleScopes: async () => { const r = await client.get('/dms/role-scopes/'); return r.data?.results ?? r.data; },
  getIntegrations: async () => { const r = await client.get('/dms/integrations/'); return r.data?.results ?? r.data; },
  getAuditLogs: async () => { const r = await client.get('/dms/audit-logs/'); return r.data?.results ?? r.data; },

  // Reports Center & CSV/PDF Exports
  getReport: async (report_type: string) => (await client.get('/dms/reports/', { params: { report_type } })).data,
  downloadReportExport: async (report_type: string, export_format: 'csv' | 'pdf') => {
    const res = await client.get('/dms/reports/', { params: { report_type, export_format }, responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `dms_${report_type.toLowerCase()}.${export_format}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }
};

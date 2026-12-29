import { apiClient as client } from '../../api/client';
import {
  FreightPartner,
  FreightEnquiry,
  FreightQuotation,
  FreightRateCard,
  FreightBooking,
  FreightMasterJob,
  FreightHouseShipment,
  FreightContainer,
  FreightCustomsDeclaration,
  FreightDocument,
  FreightMilestone,
  FreightException,
  FreightInvoice,
  FreightClaim,
  FreightExecutiveMetrics
} from './freight_types';

export const freightApi = {
  // Executive Metrics
  getExecutiveMetrics: async (): Promise<FreightExecutiveMetrics> => {
    const res = await client.get('/freight/executive-metrics/');
    return res.data;
  },

  // Partners
  getPartners: async (params?: Record<string, any>): Promise<FreightPartner[]> => {
    const res = await client.get('/freight/partners/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createPartner: async (data: Partial<FreightPartner>): Promise<FreightPartner> => {
    const res = await client.post('/freight/partners/', data);
    return res.data;
  },

  // Enquiries
  getEnquiries: async (params?: Record<string, any>): Promise<FreightEnquiry[]> => {
    const res = await client.get('/freight/enquiries/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createEnquiry: async (data: Partial<FreightEnquiry>): Promise<FreightEnquiry> => {
    const res = await client.post('/freight/enquiries/', data);
    return res.data;
  },

  generateQuotation: async (enquiryId: number, lines?: any[]): Promise<FreightQuotation> => {
    const res = await client.post(`/freight/enquiries/${enquiryId}/generate_quotation/`, { lines });
    return res.data;
  },

  // Quotations
  getQuotations: async (params?: Record<string, any>): Promise<FreightQuotation[]> => {
    const res = await client.get('/freight/quotations/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createQuotation: async (data: Partial<FreightQuotation>): Promise<FreightQuotation> => {
    const res = await client.post('/freight/quotations/', data);
    return res.data;
  },

  convertToBooking: async (quoteId: number, data?: { carrier_id?: number; vessel_or_flight?: string; voyage_or_flight_number?: string }): Promise<FreightBooking> => {
    const res = await client.post(`/freight/quotations/${quoteId}/convert_to_booking/`, data || {});
    return res.data;
  },

  // Rate Cards
  getRateCards: async (params?: Record<string, any>): Promise<FreightRateCard[]> => {
    const res = await client.get('/freight/rate-cards/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  // Bookings
  getBookings: async (params?: Record<string, any>): Promise<FreightBooking[]> => {
    const res = await client.get('/freight/bookings/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createBooking: async (data: Partial<FreightBooking>): Promise<FreightBooking> => {
    const res = await client.post('/freight/bookings/', data);
    return res.data;
  },

  createMasterJobFromBooking: async (bookingId: number, data?: { master_document_number?: string; direction?: string }): Promise<FreightMasterJob> => {
    const res = await client.post(`/freight/bookings/${bookingId}/create_master_job/`, data || {});
    return res.data;
  },

  // Master Jobs
  getMasterJobs: async (params?: Record<string, any>): Promise<FreightMasterJob[]> => {
    const res = await client.get('/freight/master-jobs/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getMasterJobDetail: async (id: number): Promise<FreightMasterJob> => {
    const res = await client.get(`/freight/master-jobs/${id}/`);
    return res.data;
  },

  createMasterJob: async (data: Partial<FreightMasterJob> | Record<string, any>): Promise<FreightMasterJob> => {
    const res = await client.post('/freight/master-jobs/', data);
    return res.data;
  },

  updateMasterJob: async (id: number, data: Partial<FreightMasterJob>): Promise<FreightMasterJob> => {
    const res = await client.patch(`/freight/master-jobs/${id}/`, data);
    return res.data;
  },

  // House Shipments
  getHouseShipments: async (params?: Record<string, any>): Promise<FreightHouseShipment[]> => {
    const res = await client.get('/freight/house-shipments/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createHouseShipment: async (data: Partial<FreightHouseShipment>): Promise<FreightHouseShipment> => {
    const res = await client.post('/freight/house-shipments/', data);
    return res.data;
  },

  // Containers
  getContainers: async (params?: Record<string, any>): Promise<FreightContainer[]> => {
    const res = await client.get('/freight/containers/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  // Customs Declarations
  getCustomsDeclarations: async (params?: Record<string, any>): Promise<FreightCustomsDeclaration[]> => {
    const res = await client.get('/freight/customs/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createCustomsDeclaration: async (data: Partial<FreightCustomsDeclaration>): Promise<FreightCustomsDeclaration> => {
    const res = await client.post('/freight/customs/', data);
    return res.data;
  },

  // Documents
  getDocuments: async (params?: Record<string, any>): Promise<FreightDocument[]> => {
    const res = await client.get('/freight/documents/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createDocument: async (data: Partial<FreightDocument>): Promise<FreightDocument> => {
    const res = await client.post('/freight/documents/', data);
    return res.data;
  },

  // Milestones
  getMilestones: async (params?: Record<string, any>): Promise<FreightMilestone[]> => {
    const res = await client.get('/freight/milestones/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  // Exceptions
  getExceptions: async (params?: Record<string, any>): Promise<FreightException[]> => {
    const res = await client.get('/freight/exceptions/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  // Invoices
  getInvoices: async (params?: Record<string, any>): Promise<FreightInvoice[]> => {
    const res = await client.get('/freight/invoices/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createInvoice: async (data: Partial<FreightInvoice>): Promise<FreightInvoice> => {
    const res = await client.post('/freight/invoices/', data);
    return res.data;
  },

  // Claims
  getClaims: async (params?: Record<string, any>): Promise<FreightClaim[]> => {
    const res = await client.get('/freight/claims/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createClaim: async (data: Partial<FreightClaim>): Promise<FreightClaim> => {
    const res = await client.post('/freight/claims/', data);
    return res.data;
  },

  // Standardized Enterprise CRUD, Batch Ops & EDI Events
  getMasterJobsPaginated: async (params?: Record<string, any>) => {
    const res = await client.get('/freight/master-jobs/', { params });
    return res.data;
  },
  updateMasterJobWithReason: async (id: number, data: Record<string, any>) => {
    const res = await client.patch(`/freight/master-jobs/${id}/`, data);
    return res.data;
  },
  archiveMasterJob: async (id: number, reason_code: string, reason_notes = '') => {
    const res = await client.post(`/freight/master-jobs/${id}/archive/`, { reason_code, reason_notes });
    return res.data;
  },
  bulkImportMasterJobs: async (rows: any[], dry_run = true) => {
    const res = await client.post('/freight/master-jobs/bulk_import/', { rows, dry_run });
    return res.data;
  },
  batchBookingRequest: async (job_ids: number[]) => (await client.post('/freight/master-jobs/batch_booking_request/', { job_ids })).data,
  batchManifestSubmit: async (job_ids: number[], filing_system = 'EU_ICS2_ENS') => (await client.post('/freight/master-jobs/batch_manifest_submit/', { job_ids, filing_system })).data,
  batchInvoiceGenerate: async (job_ids: number[]) => (await client.post('/freight/master-jobs/batch_invoice_generate/', { job_ids })).data,
  downloadBatchManifestPdf: async (job_ids: number[]) => {
    const res = await client.post('/freight/master-jobs/batch_manifest_pdf/', { job_ids }, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'freight_batch_manifest.pdf');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  signDocument: async (id: number, signed_by?: string) => (await client.post(`/freight/documents/${id}/sign_document/`, { signed_by })).data,

  // Enterprise Compliance Verticals & Admin Endpoints
  getBranches: async () => { const r = await client.get('/freight/branches/'); return r.data?.results ?? r.data; },
  getRoadRailShipments: async () => { const r = await client.get('/freight/road-rail-shipments/'); return r.data?.results ?? r.data; },
  getBuyerPos: async () => { const r = await client.get('/freight/buyer-pos/'); return r.data?.results ?? r.data; },
  getUldPlans: async () => { const r = await client.get('/freight/uld-plans/'); return r.data?.results ?? r.data; },
  getPcsTokens: async () => { const r = await client.get('/freight/pcs-tokens/'); return r.data?.results ?? r.data; },
  getRegulatoryManifests: async () => { const r = await client.get('/freight/regulatory-manifests/'); return r.data?.results ?? r.data; },
  getCbamEudr: async () => { const r = await client.get('/freight/cbam-eudr/'); return r.data?.results ?? r.data; },
  getOsraDisputes: async () => { const r = await client.get('/freight/osra-disputes/'); return r.data?.results ?? r.data; },
  getDutyDrawbacks: async () => { const r = await client.get('/freight/duty-drawbacks/'); return r.data?.results ?? r.data; },
  getAtaCarnets: async () => { const r = await client.get('/freight/ata-carnets/'); return r.data?.results ?? r.data; },
  getDgDeclarations: async () => { const r = await client.get('/freight/dg-declarations/'); return r.data?.results ?? r.data; },
  getVgmSubmissions: async () => { const r = await client.get('/freight/vgm-submissions/'); return r.data?.results ?? r.data; },
  getLcAudits: async () => { const r = await client.get('/freight/lc-audits/'); return r.data?.results ?? r.data; },
  getGeneralAverage: async () => { const r = await client.get('/freight/general-average/'); return r.data?.results ?? r.data; },
  getCarbonLedger: async () => { const r = await client.get('/freight/carbon-ledger/'); return r.data?.results ?? r.data; },
  getAgentSettlements: async () => { const r = await client.get('/freight/agent-settlements/'); return r.data?.results ?? r.data; },
  getFxContracts: async () => { const r = await client.get('/freight/fx-contracts/'); return r.data?.results ?? r.data; },
  getCassReconciliations: async () => { const r = await client.get('/freight/cass-reconciliations/'); return r.data?.results ?? r.data; },
  getIntegrations: async () => { const r = await client.get('/freight/integrations/'); return r.data?.results ?? r.data; },
  getAuditLogs: async (params?: Record<string, any>) => { const r = await client.get('/freight/audit-logs/', { params }); return r.data?.results ?? r.data; },
  getTelemetryInbox: async () => { const r = await client.get('/freight/telemetry-inbox/'); return r.data?.results ?? r.data; },

  // Reports Center (15 Suites + CSV/PDF)
  getReport: async (report_type: string) => (await client.get('/freight/reports/', { params: { report_type } })).data,
  downloadReportExport: async (report_type: string, export_format: 'csv' | 'pdf') => {
    const res = await client.get('/freight/reports/', { params: { report_type, export_format }, responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `freight_${report_type.toLowerCase()}.${export_format}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }
};

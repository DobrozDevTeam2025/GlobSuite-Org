import { apiClient } from '../../api/client';
import {
  BoeAmendment,
  BoeAssessment,
  BoeAuditCase,
  BoeCustomsQuery,
  BoeDashboardMetrics,
  BoeDeclaration,
  BoeDelivery,
  BoeDocument,
  BoeExamination,
  BoeExchangeRate,
  BoeFilingEvent,
  BoeImportFile,
  BoeItemLine,
  BoeJurisdiction,
  BoeParty,
  BoePayment,
  BoeRefundClaim,
  BoeReleaseEvent,
  BoeTariffReference,
} from './boe_types';

const unwrap = (res: any) => res.data?.results ?? res.data ?? [];

export const boeApi = {
  // Dashboard & Access
  getDashboardMetrics: async (): Promise<BoeDashboardMetrics> => {
    const res = await apiClient.get('/boe/declarations/dashboard_metrics/');
    return res.data;
  },
  getMyAccess: async (): Promise<{ roles: string[]; permissions: string[]; elevated: boolean }> => {
    const res = await apiClient.get('/boe/role-scopes/my_access/');
    return res.data;
  },
  getRbacCatalogue: async (): Promise<any> => {
    const res = await apiClient.get('/boe/role-scopes/catalogue/');
    return res.data;
  },
  getRoleScopes: async (): Promise<any[]> => unwrap(await apiClient.get('/boe/role-scopes/')),
  createRoleScope: async (payload: any) => (await apiClient.post('/boe/role-scopes/', payload)).data,

  // Master & Reference Data
  getJurisdictions: async (): Promise<BoeJurisdiction[]> => unwrap(await apiClient.get('/boe/jurisdictions/')),
  createJurisdiction: async (payload: Partial<BoeJurisdiction>) => (await apiClient.post('/boe/jurisdictions/', payload)).data,
  getParties: async (partyType?: string): Promise<BoeParty[]> =>
    unwrap(await apiClient.get('/boe/parties/', { params: partyType ? { party_type: partyType } : {} })),
  createParty: async (payload: Partial<BoeParty>) => (await apiClient.post('/boe/parties/', payload)).data,
  screenParty: async (id: number, screening_status: string) =>
    (await apiClient.post(`/boe/parties/${id}/screen/`, { screening_status })).data,
  getTariffs: async (search?: string, country_code?: string): Promise<BoeTariffReference[]> =>
    unwrap(await apiClient.get('/boe/tariffs/', { params: { search, country_code } })),
  suggestTariffs: async (description: string, country_code?: string) =>
    (await apiClient.get('/boe/tariffs/suggest/', { params: { description, country_code } })).data,
  createTariff: async (payload: Partial<BoeTariffReference>) => (await apiClient.post('/boe/tariffs/', payload)).data,
  approveTariff: async (id: number) => (await apiClient.post(`/boe/tariffs/${id}/approve/`, {})).data,
  getExchangeRates: async (): Promise<BoeExchangeRate[]> => unwrap(await apiClient.get('/boe/exchange-rates/')),

  // Import Files & Shipments
  getImportFiles: async (params?: Record<string, string>): Promise<BoeImportFile[]> =>
    unwrap(await apiClient.get('/boe/import-files/', { params })),
  createImportFile: async (payload: any): Promise<BoeImportFile> =>
    (await apiClient.post('/boe/import-files/', payload)).data,
  advanceImportFileStatus: async (id: number, workflow_status: string): Promise<BoeImportFile> =>
    (await apiClient.post(`/boe/import-files/${id}/advance_status/`, { workflow_status })).data,
  createShipment: async (payload: any) => (await apiClient.post('/boe/shipments/', payload)).data,

  // BOE Declarations & Item Lines
  getDeclarations: async (params?: Record<string, string>): Promise<BoeDeclaration[]> =>
    unwrap(await apiClient.get('/boe/declarations/', { params })),
  getDeclaration: async (id: number): Promise<BoeDeclaration> =>
    (await apiClient.get(`/boe/declarations/${id}/`)).data,
  createDeclaration: async (payload: any): Promise<BoeDeclaration> =>
    (await apiClient.post('/boe/declarations/', payload)).data,
  updateDeclaration: async (id: number, payload: any): Promise<BoeDeclaration> =>
    (await apiClient.patch(`/boe/declarations/${id}/`, payload)).data,
  createItemLine: async (payload: Partial<BoeItemLine>): Promise<BoeItemLine> =>
    (await apiClient.post('/boe/item-lines/', payload)).data,
  reviewLineClassification: async (lineId: number, status: string, rationale: string, hs_code?: string) =>
    (await apiClient.post(`/boe/item-lines/${lineId}/review_classification/`, { status, rationale, hs_code })).data,
  reviewLineValuation: async (lineId: number, status: string, declared_customs_value?: string) =>
    (await apiClient.post(`/boe/item-lines/${lineId}/review_valuation/`, { status, declared_customs_value })).data,
  syncChecklist: async (declId: number) =>
    (await apiClient.post(`/boe/declarations/${declId}/sync_checklist/`, {})).data,
  validateDeclaration: async (declId: number) =>
    (await apiClient.post(`/boe/declarations/${declId}/validate_boe/`, {})).data,
  submitForApproval: async (declId: number) =>
    (await apiClient.post(`/boe/declarations/${declId}/submit_approval/`, {})).data,
  decideApproval: async (declId: number, decision: 'APPROVED' | 'REJECTED', reason = '') =>
    (await apiClient.post(`/boe/declarations/${declId}/decide_approval/`, { decision, reason })).data,
  assignBroker: async (declId: number, broker_party_id: number, instructions = '') =>
    (await apiClient.post(`/boe/declarations/${declId}/assign_broker/`, { broker_party_id, instructions })).data,
  submitToGateway: async (declId: number, payload: { submission_channel: string; gateway_provider: string; idempotency_key: string }) =>
    (await apiClient.post(`/boe/declarations/${declId}/submit_gateway/`, payload)).data,
  getDeclarationVersions: async (declId: number) =>
    (await apiClient.get(`/boe/declarations/${declId}/versions/`)).data,
  calculateEstimate: async (declId: number) =>
    (await apiClient.post(`/boe/declarations/${declId}/calculate_estimate/`, {})).data,
  recordOfficialAssessment: async (declId: number, payload: any) =>
    (await apiClient.post(`/boe/declarations/${declId}/record_official_assessment/`, payload)).data,
  reconcilePayments: async (declId: number) =>
    (await apiClient.get(`/boe/declarations/${declId}/reconcile_payments/`)).data,
  recordRelease: async (declId: number, payload: any) =>
    (await apiClient.post(`/boe/declarations/${declId}/record_release/`, payload)).data,
  closeDeclaration: async (declId: number) =>
    (await apiClient.post(`/boe/declarations/${declId}/close_boe/`, {})).data,

  // Documents & OCR
  getDocuments: async (params?: Record<string, any>): Promise<BoeDocument[]> =>
    unwrap(await apiClient.get('/boe/documents/', { params })),
  createDocument: async (payload: any): Promise<BoeDocument> =>
    (await apiClient.post('/boe/documents/', payload)).data,
  uploadDocumentVersion: async (docId: number, payload: FormData | { filename: string; content_text: string; run_ocr: boolean }) => {
    if (payload instanceof FormData) {
      return (await apiClient.post(`/boe/documents/${docId}/upload_version/`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })).data;
    }
    return (await apiClient.post(`/boe/documents/${docId}/upload_version/`, payload)).data;
  },
  verifyOcr: async (docId: number, version_id: number) =>
    (await apiClient.post(`/boe/documents/${docId}/verify_ocr/`, { version_id })).data,
  getSignedDownload: async (docId: number) =>
    (await apiClient.get(`/boe/documents/${docId}/signed_download/`)).data,
  waiveChecklistItem: async (itemId: number, waiver_reason: string) =>
    (await apiClient.post(`/boe/checklist-items/${itemId}/waive/`, { waiver_reason })).data,

  // Filing Events, Queries & Examinations
  getFilingEvents: async (): Promise<BoeFilingEvent[]> => unwrap(await apiClient.get('/boe/filing-events/')),
  getQueries: async (): Promise<BoeCustomsQuery[]> => unwrap(await apiClient.get('/boe/queries/')),
  createQuery: async (payload: any) => (await apiClient.post('/boe/queries/', payload)).data,
  draftQueryResponse: async (id: number, draft_response: string) =>
    (await apiClient.post(`/boe/queries/${id}/draft_response/`, { draft_response })).data,
  approveQueryResponse: async (id: number) =>
    (await apiClient.post(`/boe/queries/${id}/approve_response/`, {})).data,
  closeQuery: async (id: number, closure_outcome: string, closure_evidence_doc_id?: number) =>
    (await apiClient.post(`/boe/queries/${id}/close_query/`, { closure_outcome, closure_evidence_doc_id })).data,
  getExaminations: async (): Promise<BoeExamination[]> => unwrap(await apiClient.get('/boe/examinations/')),
  createExamination: async (payload: any) => (await apiClient.post('/boe/examinations/', payload)).data,
  closeExamination: async (id: number, findings: string, hold_active = false, report_document_id?: number) =>
    (await apiClient.post(`/boe/examinations/${id}/close_examination/`, { findings, hold_active, report_document_id })).data,

  // Assessments, Payments, Release & Delivery
  getAssessments: async (): Promise<BoeAssessment[]> => unwrap(await apiClient.get('/boe/assessments/')),
  getPayments: async (): Promise<BoePayment[]> => unwrap(await apiClient.get('/boe/payments/')),
  createPayment: async (payload: any) => (await apiClient.post('/boe/payments/', payload)).data,
  verifyPayment: async (id: number, bank_confirmation_ref: string) =>
    (await apiClient.post(`/boe/payments/${id}/verify_payment/`, { verification_status: 'VERIFIED', bank_confirmation_ref })).data,
  releaseFinancialHold: async (id: number, reason: string) =>
    (await apiClient.post(`/boe/payments/${id}/release_hold/`, { reason })).data,
  getReleaseEvents: async (): Promise<BoeReleaseEvent[]> => unwrap(await apiClient.get('/boe/release-events/')),
  getDeliveries: async (): Promise<BoeDelivery[]> => unwrap(await apiClient.get('/boe/deliveries/')),
  createDelivery: async (payload: any) => (await apiClient.post('/boe/deliveries/', payload)).data,

  // Amendments, Refunds, Audit Cases, Comments, Integrations, Reports & Audit Logs
  getAmendments: async (): Promise<BoeAmendment[]> => unwrap(await apiClient.get('/boe/amendments/')),
  createAmendment: async (payload: any) => (await apiClient.post('/boe/amendments/', payload)).data,
  decideAmendment: async (id: number, decision: 'APPROVED' | 'REJECTED', reason = '') =>
    (await apiClient.post(`/boe/amendments/${id}/decide/`, { decision, reason })).data,
  getRefundClaims: async (): Promise<BoeRefundClaim[]> => unwrap(await apiClient.get('/boe/refund-claims/')),
  createRefundClaim: async (payload: any) => (await apiClient.post('/boe/refund-claims/', payload)).data,
  getAuditCases: async (): Promise<BoeAuditCase[]> => unwrap(await apiClient.get('/boe/audit-cases/')),
  createAuditCase: async (payload: any) => (await apiClient.post('/boe/audit-cases/', payload)).data,
  getComments: async (declaration_id: number) =>
    unwrap(await apiClient.get('/boe/comments/', { params: { declaration_id } })),
  createComment: async (payload: { declaration: number; visibility: string; body: string }) =>
    (await apiClient.post('/boe/comments/', payload)).data,
  getIntegrations: async () => unwrap(await apiClient.get('/boe/integrations/')),
  healthCheckIntegration: async (id: number) => (await apiClient.post(`/boe/integrations/${id}/health_check/`, {})).data,
  getReportJobs: async () => unwrap(await apiClient.get('/boe/reports/')),
  createReportJob: async (payload: any) => (await apiClient.post('/boe/reports/', payload)).data,
  getAuditLogs: async () => unwrap(await apiClient.get('/boe/audit-logs/')),

  // Direct Register Export Blob Download
  downloadRegisterExport: async (format: 'csv' | 'xlsx' | 'pdf', params: Record<string, string> = {}) => {
    const res = await apiClient.get('/boe/declarations/register_export/', {
      params: { export_format: format, ...params },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `boe_register.${format}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

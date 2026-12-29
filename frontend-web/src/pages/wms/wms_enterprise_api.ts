import { apiClient as client } from '../../api/client';

const unwrap = <T>(res: { data: any }): T => {
  if (res.data && Array.isArray(res.data.results)) {
    return res.data.results as T;
  }
  return res.data as T;
};

export interface WmsRmaRecord {
  id: number;
  rma_number: string;
  original_order_ref: string;
  customer_name: string;
  carrier_name: string;
  item: number | null;
  sku_code?: string;
  item_name?: string;
  quantity: string;
  lot_number: string;
  serial_number: string;
  inspection_notes: string;
  disposition: string;
  status: string;
  received_date: string | null;
  warehouse: number;
  warehouse_name?: string;
}

export interface WmsEquipmentRecord {
  id: number;
  warehouse: number;
  warehouse_name?: string;
  asset_code: string;
  name: string;
  equipment_type: string;
  status: string;
  operator_name?: string;
  battery_or_health_pct: number;
  last_safety_check_at: string | null;
  next_maintenance_date: string | null;
}

export interface WmsLabourShiftRecord {
  id: number;
  warehouse: number;
  warehouse_name?: string;
  worker_name: string;
  role_title: string;
  shift_code: string;
  shift_date: string;
  skills: string;
  tasks_completed: number;
  units_handled: string;
  utilization_pct: string;
  status: string;
}

export interface WmsClientPartnerRecord {
  id: number;
  partner_code: string;
  name: string;
  partner_type: string;
  country_iso: string;
  timezone_name: string;
  currency: string;
  uom_system: string;
  sla_target_pct: string;
  contact_email: string;
  is_active: boolean;
}

export interface WmsRateCardRecord {
  id: number;
  client_name: string;
  contract_code: string;
  charge_basis: string;
  unit_rate: string;
  currency: string;
  effective_from: string;
  is_active: boolean;
}

export interface WmsTransferRecord {
  id: number;
  transfer_number: string;
  transfer_type: string;
  sku_code?: string;
  from_bin_code?: string;
  to_bin_code?: string;
  lot_number: string;
  quantity: string;
  reason: string;
  status: string;
  executed_at: string | null;
}

export interface WmsAdjustmentRecord {
  id: number;
  adjustment_number: string;
  warehouse: number;
  warehouse_name?: string;
  sku_code?: string;
  bin_code?: string;
  lot_number: string;
  quantity_delta: string;
  reason_code: string;
  evidence_ref: string;
  status: string;
  posted_at: string | null;
}

export interface WmsQualityInspectionRecord {
  id: number;
  inspection_number: string;
  warehouse: number;
  warehouse_name?: string;
  item: number;
  sku_code?: string;
  lot_number: string;
  sample_size: number;
  defect_count: number;
  temperature_c: string | null;
  humidity_pct: string | null;
  result: string;
  capa_notes: string;
  inspected_at: string | null;
}

export interface WmsDocumentRecord {
  id: number;
  document_number: string;
  document_type: string;
  reference_number: string;
  client_owner_name: string;
  version: number;
  reprint_count: number;
  storage_uri: string;
  created_at: string;
}

export interface WmsIntegrationEventRecord {
  id: number;
  event_id: string;
  event_type: string;
  target_system: string;
  correlation_id: string;
  idempotency_key: string;
  status: string;
  retry_count: number;
  max_retries: number;
  last_error: string;
  is_simulated: boolean;
  dispatched_at: string | null;
  created_at: string;
}

export interface WmsNotificationRecord {
  id: number;
  title: string;
  message: string;
  channel: string;
  severity: string;
  is_read: boolean;
  correlation_id: string;
  created_at: string;
}

export interface WmsAuditLogRecord {
  id: number;
  actor_email?: string;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  previous_state: string;
  new_state: string;
  reason: string;
  correlation_id: string;
  created_at: string;
}

export const wmsEnterpriseApi = {
  getRmas: async (warehouseId?: number): Promise<WmsRmaRecord[]> =>
    unwrap(await client.get('/wms/rmas/', { params: warehouseId ? { warehouse: warehouseId } : {} })),
  createRma: async (data: Partial<WmsRmaRecord>) =>
    (await client.post('/wms/rmas/', data)).data,
  disposeRma: async (id: number, disposition: string, inspection_notes: string) =>
    (await client.post(`/wms/rmas/${id}/dispose/`, { disposition, inspection_notes })).data,

  getEquipment: async (warehouseId?: number): Promise<WmsEquipmentRecord[]> =>
    unwrap(await client.get('/wms/equipment/', { params: warehouseId ? { warehouse: warehouseId } : {} })),
  createEquipment: async (data: any) => (await client.post('/wms/equipment/', data)).data,

  getLabourShifts: async (warehouseId?: number): Promise<WmsLabourShiftRecord[]> =>
    unwrap(await client.get('/wms/labour-shifts/', { params: warehouseId ? { warehouse: warehouseId } : {} })),
  createLabourShift: async (data: any) => (await client.post('/wms/labour-shifts/', data)).data,

  getPartners: async (): Promise<WmsClientPartnerRecord[]> =>
    unwrap(await client.get('/wms/partners/')),
  createPartner: async (data: any) => (await client.post('/wms/partners/', data)).data,

  getRateCards: async (): Promise<WmsRateCardRecord[]> =>
    unwrap(await client.get('/wms/rate-cards/')),
  createRateCard: async (data: any) => (await client.post('/wms/rate-cards/', data)).data,

  getTransfers: async (warehouseId?: number): Promise<WmsTransferRecord[]> =>
    unwrap(await client.get('/wms/transfers/', { params: warehouseId ? { warehouse: warehouseId } : {} })),
  createTransfer: async (data: any) => (await client.post('/wms/transfers/', data)).data,

  getAdjustments: async (warehouseId?: number): Promise<WmsAdjustmentRecord[]> =>
    unwrap(await client.get('/wms/adjustments/', { params: warehouseId ? { warehouse: warehouseId } : {} })),
  createAdjustment: async (data: any) => (await client.post('/wms/adjustments/', data)).data,
  approveAdjustment: async (id: number) => (await client.post(`/wms/adjustments/${id}/approve/`, {})).data,

  getInspections: async (warehouseId?: number): Promise<WmsQualityInspectionRecord[]> =>
    unwrap(await client.get('/wms/inspections/', { params: warehouseId ? { warehouse: warehouseId } : {} })),
  createInspection: async (data: any) => (await client.post('/wms/inspections/', data)).data,

  getDocuments: async (warehouseId?: number): Promise<WmsDocumentRecord[]> =>
    unwrap(await client.get('/wms/documents/', { params: warehouseId ? { warehouse: warehouseId } : {} })),
  reprintDocument: async (id: number) => (await client.post(`/wms/documents/${id}/reprint/`, {})).data,

  getNotifications: async (): Promise<WmsNotificationRecord[]> =>
    unwrap(await client.get('/wms/notifications/')),
  markNotificationRead: async (id: number) =>
    (await client.post(`/wms/notifications/${id}/mark-read/`, {})).data,

  getIntegrationEvents: async (): Promise<WmsIntegrationEventRecord[]> =>
    unwrap(await client.get('/wms/integration-events/')),
  replayIntegrationEvent: async (id: number) =>
    (await client.post(`/wms/integration-events/${id}/replay/`, {})).data,
  simulateIntegrationFailure: async (id: number) =>
    (await client.post(`/wms/integration-events/${id}/simulate-failure/`, {})).data,

  getAuditLogs: async (): Promise<WmsAuditLogRecord[]> =>
    unwrap(await client.get('/wms/audit-logs/')),

  getReportsSummary: async (warehouseId?: number) =>
    (await client.get('/wms/reports/summary/', { params: warehouseId ? { warehouse: warehouseId } : {} })).data,

  getClientPortalOverview: async (clientName?: string) =>
    (await client.get('/wms/client-portal/overview/', { params: clientName ? { client_name: clientName } : {} })).data,

  getRbacMatrix: async () => (await client.get('/wms/rbac/matrix/')).data,

  getScopedExecutiveMetrics: async (warehouseId?: number) =>
    (await client.get('/wms/executive-metrics/', { params: warehouseId ? { warehouse: warehouseId } : {} })).data,

  getPersonaWorkspace: async (persona: string, warehouseId?: number) =>
    (await client.get('/wms/persona-dashboard/', { params: { persona, ...(warehouseId ? { warehouse: warehouseId } : {}) } })).data,

  processInboundIdempotent: async (payload: any) =>
    (await client.post('/wms/receipts/process-inbound/', payload)).data,
};

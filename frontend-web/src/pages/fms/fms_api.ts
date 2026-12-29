import { apiClient as client } from '../../api/client';
import {
  FmsDepot,
  FmsVehicleCategory,
  FmsVehicle,
  FmsTrailer,
  FmsDriver,
  FmsVehicleAssignment,
  FmsTrip,
  FmsTelematicsDevice,
  FmsGpsPosition,
  FmsGeofence,
  FmsMaintenancePlan,
  FmsWorkOrder,
  FmsInspection,
  FmsDefect,
  FmsFuelTransaction,
  FmsChargingSession,
  FmsComplianceDoc,
  FmsIncident,
  FmsFleetCost,
  FmsExecutiveMetrics
} from './fms_types';

export const fmsApi = {
  // Executive Metrics
  getExecutiveMetrics: async (): Promise<FmsExecutiveMetrics> => {
    const res = await client.get('/fms/executive-metrics/');
    return res.data;
  },

  // Vehicles & Categories
  getVehicles: async (params?: Record<string, any>): Promise<FmsVehicle[]> => {
    const res = await client.get('/fms/vehicles/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getVehicleDetail: async (id: number): Promise<FmsVehicle> => {
    const res = await client.get(`/fms/vehicles/${id}/`);
    return res.data;
  },

  createVehicle: async (data: Partial<FmsVehicle>): Promise<FmsVehicle> => {
    const res = await client.post('/fms/vehicles/', data);
    return res.data;
  },

  updateVehicle: async (id: number, data: Partial<FmsVehicle>): Promise<FmsVehicle> => {
    const res = await client.patch(`/fms/vehicles/${id}/`, data);
    return res.data;
  },

  assignDriver: async (vehicleId: number, driverId: number, notes?: string) => {
    const res = await client.post(`/fms/vehicles/${vehicleId}/assign_driver/`, { driver_id: driverId, notes });
    return res.data;
  },

  groundVehicle: async (vehicleId: number, reason: string) => {
    const res = await client.post(`/fms/vehicles/${vehicleId}/ground_vehicle/`, { reason });
    return res.data;
  },

  releaseVehicle: async (vehicleId: number) => {
    const res = await client.post(`/fms/vehicles/${vehicleId}/release_vehicle/`);
    return res.data;
  },

  getCategories: async (): Promise<FmsVehicleCategory[]> => {
    const res = await client.get('/fms/categories/');
    return res.data.results ? res.data.results : res.data;
  },

  // Depots
  getDepots: async (): Promise<FmsDepot[]> => {
    const res = await client.get('/fms/depots/');
    return res.data.results ? res.data.results : res.data;
  },

  createDepot: async (data: Partial<FmsDepot>): Promise<FmsDepot> => {
    const res = await client.post('/fms/depots/', data);
    return res.data;
  },

  // Trailers
  getTrailers: async (): Promise<FmsTrailer[]> => {
    const res = await client.get('/fms/trailers/');
    return res.data.results ? res.data.results : res.data;
  },

  // Drivers
  getDrivers: async (params?: Record<string, any>): Promise<FmsDriver[]> => {
    const res = await client.get('/fms/drivers/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createDriver: async (data: Partial<FmsDriver>): Promise<FmsDriver> => {
    const res = await client.post('/fms/drivers/', data);
    return res.data;
  },

  // Trips & Dispatch
  getTrips: async (params?: Record<string, any>): Promise<FmsTrip[]> => {
    const res = await client.get('/fms/trips/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  createTrip: async (data: Partial<FmsTrip>): Promise<FmsTrip> => {
    const res = await client.post('/fms/trips/', data);
    return res.data;
  },

  dispatchTrip: async (tripId: number) => {
    const res = await client.post(`/fms/trips/${tripId}/dispatch_trip/`);
    return res.data;
  },

  // Maintenance & Work Orders
  getWorkOrders: async (): Promise<FmsWorkOrder[]> => {
    const res = await client.get('/fms/work-orders/');
    return res.data.results ? res.data.results : res.data;
  },

  createWorkOrder: async (data: Partial<FmsWorkOrder>): Promise<FmsWorkOrder> => {
    const res = await client.post('/fms/work-orders/', data);
    return res.data;
  },

  releaseToService: async (workOrderId: number, approverName?: string) => {
    const res = await client.post(`/fms/work-orders/${workOrderId}/release_to_service/`, { approver_name: approverName });
    return res.data;
  },

  // Inspections & Defects
  getInspections: async (): Promise<FmsInspection[]> => {
    const res = await client.get('/fms/inspections/');
    return res.data.results ? res.data.results : res.data;
  },

  submitInspection: async (data: {
    vehicle_id: number;
    driver_id: number;
    inspection_type: string;
    odometer_km: number;
    overall_result: string;
    notes?: string;
    defects?: any[];
  }) => {
    const res = await client.post('/fms/inspections/submit_inspection/', data);
    return res.data;
  },

  getDefects: async (): Promise<FmsDefect[]> => {
    const res = await client.get('/fms/defects/');
    return res.data.results ? res.data.results : res.data;
  },

  // Fuel & Charging
  getFuelTransactions: async (): Promise<FmsFuelTransaction[]> => {
    const res = await client.get('/fms/fuel-transactions/');
    return res.data.results ? res.data.results : res.data;
  },

  createFuelTransaction: async (data: Partial<FmsFuelTransaction>): Promise<FmsFuelTransaction> => {
    const res = await client.post('/fms/fuel-transactions/', data);
    return res.data;
  },

  getChargingSessions: async (): Promise<FmsChargingSession[]> => {
    const res = await client.get('/fms/charging-sessions/');
    return res.data.results ? res.data.results : res.data;
  },

  // Compliance
  getComplianceDocs: async (): Promise<FmsComplianceDoc[]> => {
    const res = await client.get('/fms/compliance-docs/');
    return res.data.results ? res.data.results : res.data;
  },

  createComplianceDoc: async (data: Partial<FmsComplianceDoc>): Promise<FmsComplianceDoc> => {
    const res = await client.post('/fms/compliance-docs/', data);
    return res.data;
  },

  // Incidents
  getIncidents: async (): Promise<FmsIncident[]> => {
    const res = await client.get('/fms/incidents/');
    return res.data.results ? res.data.results : res.data;
  },

  createIncident: async (data: Partial<FmsIncident>): Promise<FmsIncident> => {
    const res = await client.post('/fms/incidents/', data);
    return res.data;
  },

  // Telematics & GPS
  getGpsPositions: async (): Promise<FmsGpsPosition[]> => {
    const res = await client.get('/fms/gps-positions/');
    return res.data.results ? res.data.results : res.data;
  },

  getGeofences: async (): Promise<FmsGeofence[]> => {
    const res = await client.get('/fms/geofences/');
    return res.data.results ? res.data.results : res.data;
  },

  // Costs
  getCosts: async (): Promise<FmsFleetCost[]> => {
    const res = await client.get('/fms/costs/');
    return res.data.results ? res.data.results : res.data;
  },

  // Standardized Enterprise CRUD, Batch Ops & Bulk CSV Import
  getVehiclesPaginated: async (params?: Record<string, any>) => {
    const res = await client.get('/fms/vehicles/', { params });
    return res.data;
  },
  updateVehicleWithReason: async (id: number, data: Record<string, any>) => {
    const res = await client.patch(`/fms/vehicles/${id}/`, data);
    return res.data;
  },
  archiveVehicle: async (id: number, reason_code: string, reason_notes = '') => {
    const res = await client.post(`/fms/vehicles/${id}/archive/`, { reason_code, reason_notes });
    return res.data;
  },
  bulkImportVehicles: async (rows: any[], dry_run = true) => {
    const res = await client.post('/fms/vehicles/bulk_import/', { rows, dry_run });
    return res.data;
  },
  batchTransferDepot: async (vehicle_ids: number[], depot_id: number, reason_for_edit: string) => {
    const res = await client.post('/fms/vehicles/batch_transfer_depot/', { vehicle_ids, depot_id, reason_for_edit });
    return res.data;
  },
  batchScheduleMaintenance: async (vehicle_ids: number[], work_type = 'SCHEDULED_PREVENTIVE', description = 'Batch service') => {
    const res = await client.post('/fms/vehicles/batch_schedule_maintenance/', { vehicle_ids, work_type, description });
    return res.data;
  },
  downloadBatchInspectionPdf: async (vehicle_ids: number[]) => {
    const res = await client.post('/fms/vehicles/batch_inspection_pdf/', { vehicle_ids }, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'fms_batch_inspection_report.pdf');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  // Enterprise Verticals & Administration
  getTelematicsDevices: async () => { const r = await client.get('/fms/telematics-devices/'); return r.data?.results ?? r.data; },
  getTrailerTelemetry: async () => { const r = await client.get('/fms/trailer-telemetry/'); return r.data?.results ?? r.data; },
  getDashcamEvents: async () => { const r = await client.get('/fms/dashcam-events/'); return r.data?.results ?? r.data; },
  getCabotagePermits: async () => { const r = await client.get('/fms/cabotage-permits/'); return r.data?.results ?? r.data; },
  getEldLogs: async () => { const r = await client.get('/fms/eld-logs/'); return r.data?.results ?? r.data; },
  getTyreAssets: async () => { const r = await client.get('/fms/tyre-assets/'); return r.data?.results ?? r.data; },
  getTollCharges: async () => { const r = await client.get('/fms/toll-charges/'); return r.data?.results ?? r.data; },
  getLeaseContracts: async () => { const r = await client.get('/fms/lease-contracts/'); return r.data?.results ?? r.data; },
  getCarbonLedger: async () => { const r = await client.get('/fms/carbon-ledger/'); return r.data?.results ?? r.data; },
  getYardMovements: async () => { const r = await client.get('/fms/yard-movements/'); return r.data?.results ?? r.data; },
  getIntegrations: async () => { const r = await client.get('/fms/integrations/'); return r.data?.results ?? r.data; },
  getAuditLogs: async () => { const r = await client.get('/fms/audit-logs/'); return r.data?.results ?? r.data; },
  getAlerts: async () => { const r = await client.get('/fms/alerts/'); return r.data?.results ?? r.data; },
  acknowledgeAlert: async (id: number) => (await client.post(`/fms/alerts/${id}/acknowledge/`, {})).data,
  getRtiAssets: async () => { const r = await client.get('/fms/rti-assets/'); return r.data?.results ?? r.data; },
  getWorkOrdersForVehicle: async (vehicleId: number) => {
    const r = await client.get('/fms/work-orders/', { params: { vehicle: vehicleId } });
    return r.data?.results ?? r.data;
  },
  getAuditLogsForEntity: async (entityType: string, entityId: number) => {
    const r = await client.get('/fms/audit-logs/', { params: { entity_type: entityType, entity_id: entityId } });
    return r.data?.results ?? r.data;
  },

  // Offline Inspection Sync & Reports Center
  syncOfflineInspections: async (events: any[]) => (await client.post('/fms/offline-inspections/sync/', { events })).data,
  getReport: async (report_type: string) => (await client.get('/fms/reports/', { params: { report_type } })).data,
  downloadReportExport: async (report_type: string, export_format: 'csv' | 'pdf') => {
    const res = await client.get('/fms/reports/', { params: { report_type, export_format }, responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `fms_${report_type.toLowerCase()}.${export_format}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }
};

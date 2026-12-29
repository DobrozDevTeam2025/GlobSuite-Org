import { apiClient as client } from '../../api/client';
import {
  TmsShipmentListItem,
  TmsShipmentDetail,
  TmsExecutiveMetrics,
  TmsCarrier,
  TmsVehicle,
  TmsDriver,
  TmsCustomsDeclaration
} from './tms_types';

export const tmsApi = {
  // Shipments
  getShipments: async (params?: Record<string, any>): Promise<TmsShipmentListItem[]> => {
    const res = await client.get('/tms/shipments/', { params });
    return res.data.results ? res.data.results : res.data;
  },

  getShipmentDetail: async (id: number): Promise<TmsShipmentDetail> => {
    const res = await client.get(`/tms/shipments/${id}/`);
    return res.data;
  },

  allocateTransport: async (
    id: number,
    data: { carrier_id: number; vehicle_id?: number; driver_id?: number }
  ): Promise<TmsShipmentDetail> => {
    const res = await client.post(`/tms/shipments/${id}/allocate_transport/`, data);
    return res.data;
  },

  postMilestone: async (
    id: number,
    data: {
      milestone_code: string;
      milestone_name: string;
      location: string;
      description?: string;
      latitude?: number;
      longitude?: number;
    }
  ) => {
    const res = await client.post(`/tms/shipments/${id}/post_milestone/`, data);
    return res.data;
  },

  verifyPod: async (
    id: number,
    data: {
      delivered_to_name: string;
      cargo_condition?: string;
      remarks?: string;
      signature?: string;
      latitude?: number;
      longitude?: number;
    }
  ) => {
    const res = await client.post(`/tms/shipments/${id}/verify_pod/`, data);
    return res.data;
  },

  generateCommercialClosure: async (id: number) => {
    const res = await client.post(`/tms/shipments/${id}/generate_commercial_closure/`);
    return res.data;
  },

  getExecutiveMetrics: async (): Promise<TmsExecutiveMetrics> => {
    const res = await client.get('/tms/shipments/executive_metrics/');
    return res.data;
  },

  getPersonaDashboard: async (role?: string) => {
    const res = await client.get('/tms/persona-dashboard/', { params: role ? { role } : {} });
    return res.data;
  },

  // Customs
  getCustomsDeclarations: async (): Promise<TmsCustomsDeclaration[]> => {
    const res = await client.get('/tms/customs/');
    return res.data.results ? res.data.results : res.data;
  },

  grantCustomsClearance: async (id: number, officer_name?: string) => {
    const res = await client.post(`/tms/customs/${id}/grant_customs_clearance/`, { officer_name });
    return res.data;
  },

  // Enquiries & Quotations
  getEnquiries: async () => {
    const res = await client.get('/tms/enquiries/');
    return res.data.results ? res.data.results : res.data;
  },

  createEnquiry: async (data: any) => {
    const res = await client.post('/tms/enquiries/', data);
    return res.data;
  },

  getQuotations: async () => {
    const res = await client.get('/tms/quotations/');
    return res.data.results ? res.data.results : res.data;
  },

  approveQuotation: async (id: number) => {
    const res = await client.post(`/tms/quotations/${id}/approve/`);
    return res.data;
  },

  convertToBooking: async (id: number) => {
    const res = await client.post(`/tms/quotations/${id}/convert_to_booking/`);
    return res.data;
  },

  // Bookings
  getBookings: async () => {
    const res = await client.get('/tms/bookings/');
    return res.data.results ? res.data.results : res.data;
  },

  convertBookingToShipment: async (id: number) => {
    const res = await client.post(`/tms/bookings/${id}/convert_to_shipment/`);
    return res.data;
  },

  // Assets
  getCarriers: async (): Promise<TmsCarrier[]> => {
    const res = await client.get('/tms/carriers/');
    return res.data.results ? res.data.results : res.data;
  },

  getPods: async () => {
    const res = await client.get('/tms/pod/');
    return res.data.results ? res.data.results : res.data;
  },

  getVehicles: async (): Promise<TmsVehicle[]> => {
    const res = await client.get('/tms/vehicles/');
    return res.data.results ? res.data.results : res.data;
  },

  getDrivers: async (): Promise<TmsDriver[]> => {
    const res = await client.get('/tms/drivers/');
    return res.data.results ? res.data.results : res.data;
  },

  // Finance
  getInvoices: async () => {
    const res = await client.get('/tms/invoices/');
    return res.data.results ? res.data.results : res.data;
  },

  getVendorBills: async () => {
    const res = await client.get('/tms/vendor-bills/');
    return res.data.results ? res.data.results : res.data;
  },

  getProfitabilityRecords: async () => {
    const res = await client.get('/tms/profitability/');
    return res.data.results ? res.data.results : res.data;
  },

  // Multimodal Masters, Rates, Route Planning & Mode Operations
  getLocations: async () => {
    const res = await client.get('/tms/locations/');
    return res.data.results ? res.data.results : res.data;
  },
  createLocation: async (data: any) => (await client.post('/tms/locations/', data)).data,

  getRateAgreements: async () => {
    const res = await client.get('/tms/rate-agreements/');
    return res.data.results ? res.data.results : res.data;
  },
  createRateAgreement: async (data: any) => (await client.post('/tms/rate-agreements/', data)).data,

  compareModes: async (data: { origin: string; destination: string; weight_kg: number; distance_km?: number }) =>
    (await client.post('/tms/shipments/compare_modes/', data)).data,

  planMultimodalLegs: async (shipmentId: number, legs: any[]) =>
    (await client.post(`/tms/shipments/${shipmentId}/plan_multimodal_legs/`, { legs })).data,

  getLegs: async () => {
    const res = await client.get('/tms/legs/');
    return res.data.results ? res.data.results : res.data;
  },
  bookLegCapacity: async (legId: number, data: any) =>
    (await client.post(`/tms/legs/${legId}/book_capacity/`, data)).data,
  amendLegBooking: async (legId: number, data: any) =>
    (await client.post(`/tms/legs/${legId}/amend_booking/`, data)).data,
  cancelLegBooking: async (legId: number) =>
    (await client.post(`/tms/legs/${legId}/cancel_booking/`, {})).data,

  // Cargo, Documents, Handovers, Exceptions, Claims & Integrations
  getCargoItems: async () => {
    const res = await client.get('/tms/cargo-items/');
    return res.data.results ? res.data.results : res.data;
  },
  createCargoItem: async (data: any) => (await client.post('/tms/cargo-items/', data)).data,

  getDocuments: async () => {
    const res = await client.get('/tms/documents/');
    return res.data.results ? res.data.results : res.data;
  },
  createDocument: async (data: any) => (await client.post('/tms/documents/', data)).data,
  releaseDocument: async (docId: number) => (await client.post(`/tms/documents/${docId}/release/`, {})).data,
  amendDocumentVersion: async (docId: number, amendment_notes: string) =>
    (await client.post(`/tms/documents/${docId}/amend_version/`, { amendment_notes })).data,
  applyDocumentHold: async (docId: number, hold_reason: string) =>
    (await client.post(`/tms/documents/${docId}/apply_hold/`, { hold_reason })).data,
  releaseDocumentHold: async (docId: number) =>
    (await client.post(`/tms/documents/${docId}/release_hold/`, {})).data,

  getHandovers: async () => {
    const res = await client.get('/tms/handovers/');
    return res.data.results ? res.data.results : res.data;
  },
  recordHandover: async (shipmentId: number, data: any) =>
    (await client.post(`/tms/shipments/${shipmentId}/record_handover/`, data)).data,

  getExceptions: async () => {
    const res = await client.get('/tms/exceptions/');
    return res.data.results ? res.data.results : res.data;
  },
  createException: async (data: any) => (await client.post('/tms/exceptions/', data)).data,
  escalateException: async (id: number, severity = 'HIGH') =>
    (await client.post(`/tms/exceptions/${id}/escalate/`, { severity })).data,
  resolveException: async (id: number, resolution_notes: string) =>
    (await client.post(`/tms/exceptions/${id}/resolve/`, { resolution_notes })).data,

  getLegCharges: async () => {
    const res = await client.get('/tms/leg-charges/');
    return res.data.results ? res.data.results : res.data;
  },
  reverseLegCharge: async (id: number) => (await client.post(`/tms/leg-charges/${id}/reverse/`, {})).data,

  getClaims: async () => {
    const res = await client.get('/tms/claims/');
    return res.data.results ? res.data.results : res.data;
  },
  createClaim: async (data: any) => (await client.post('/tms/claims/', data)).data,

  getIntegrations: async () => {
    const res = await client.get('/tms/integrations/');
    return res.data.results ? res.data.results : res.data;
  },
  retryIntegration: async (id: number) => (await client.post(`/tms/integrations/${id}/retry_event/`, {})).data,

  getPortalView: async (portal: 'CUSTOMER' | 'AGENT' | 'CARRIER') =>
    (await client.get('/tms/portal-view/', { params: { portal } })).data,
  getPermissionsMatrix: async () => (await client.get('/tms/permissions-matrix/')).data,
};

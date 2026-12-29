import { apiClient } from '../../api/client';
import {
  AircargoStation,
  AircargoPartner,
  AircargoEnquiry,
  AircargoQuotation,
  AircargoBooking,
  AircargoFlightSchedule,
  AircargoCapacityAllotment,
  AircargoMawb,
  AircargoHawb,
  AircargoWarehouseReceipt,
  AircargoScreening,
  AircargoDangerousGoods,
  AircargoUld,
  AircargoManifest,
  AircargoFlightEvent,
  AircargoCustomsDeclaration,
  AircargoDeliveryPod,
  AircargoIrregularity,
  AircargoChargeLine,
  AircargoDocument,
  AircargoExecutiveMetrics,
  WeightCalculationRequest,
  WeightCalculationResult,
  MawbValidationResult,
} from './aircargo_types';

export const aircargoApi = {
  // Executive Metrics
  getExecutiveMetrics: async (): Promise<AircargoExecutiveMetrics> => {
    const res = await apiClient.get('/aircargo/metrics/executive/');
    return res.data;
  },

  // Stations
  getStations: async (): Promise<AircargoStation[]> => {
    const res = await apiClient.get('/aircargo/stations/');
    return res.data?.results || res.data || [];
  },

  // Partners
  getPartners: async (): Promise<AircargoPartner[]> => {
    const res = await apiClient.get('/aircargo/partners/');
    return res.data?.results || res.data || [];
  },

  // Enquiries & Quotations
  getEnquiries: async (): Promise<AircargoEnquiry[]> => {
    const res = await apiClient.get('/aircargo/enquiries/');
    return res.data?.results || res.data || [];
  },

  createEnquiry: async (payload: Partial<AircargoEnquiry>): Promise<AircargoEnquiry> => {
    const res = await apiClient.post('/aircargo/enquiries/', payload);
    return res.data;
  },

  getQuotations: async (): Promise<AircargoQuotation[]> => {
    const res = await apiClient.get('/aircargo/quotations/');
    return res.data?.results || res.data || [];
  },

  createQuotation: async (payload: Partial<AircargoQuotation>): Promise<AircargoQuotation> => {
    const res = await apiClient.post('/aircargo/quotations/', payload);
    return res.data;
  },

  // Bookings
  getBookings: async (): Promise<AircargoBooking[]> => {
    const res = await apiClient.get('/aircargo/bookings/');
    return res.data?.results || res.data || [];
  },

  createBooking: async (payload: Partial<AircargoBooking>): Promise<AircargoBooking> => {
    const res = await apiClient.post('/aircargo/bookings/', payload);
    return res.data;
  },

  calculateWeight: async (payload: WeightCalculationRequest): Promise<WeightCalculationResult> => {
    const res = await apiClient.post('/aircargo/bookings/calculate-weight/', {
      piece_count: payload.pieces,
      length_cm: payload.length_cm,
      width_cm: payload.width_cm,
      height_cm: payload.height_cm,
      gross_weight_kg: payload.gross_weight_kg,
    });
    return res.data?.data || res.data;
  },

  validateMawb: async (mawbNumber: string): Promise<MawbValidationResult> => {
    const res = await apiClient.post('/aircargo/mawbs/validate-mawb/', {
      mawb_number: mawbNumber,
    });
    return res.data;
  },

  // Flight Schedules & Allotments
  getFlightSchedules: async (): Promise<AircargoFlightSchedule[]> => {
    const res = await apiClient.get('/aircargo/flight-schedules/');
    return res.data?.results || res.data || [];
  },

  getCapacityAllotments: async (): Promise<AircargoCapacityAllotment[]> => {
    const res = await apiClient.get('/aircargo/capacity-allotments/');
    return res.data?.results || res.data || [];
  },

  // MAWB & HAWB
  getMawbs: async (): Promise<AircargoMawb[]> => {
    const res = await apiClient.get('/aircargo/mawbs/');
    return res.data?.results || res.data || [];
  },

  createMawb: async (payload: Partial<AircargoMawb>): Promise<AircargoMawb> => {
    const res = await apiClient.post('/aircargo/mawbs/', payload);
    return res.data;
  },

  getHawbs: async (): Promise<AircargoHawb[]> => {
    const res = await apiClient.get('/aircargo/hawbs/');
    return res.data?.results || res.data || [];
  },

  createHawb: async (payload: Partial<AircargoHawb>): Promise<AircargoHawb> => {
    const res = await apiClient.post('/aircargo/hawbs/', payload);
    return res.data;
  },

  // Acceptance & Screening
  getWarehouseReceipts: async (): Promise<AircargoWarehouseReceipt[]> => {
    const res = await apiClient.get('/aircargo/warehouse-receipts/');
    return res.data?.results || res.data || [];
  },

  createWarehouseReceipt: async (payload: Partial<AircargoWarehouseReceipt>): Promise<AircargoWarehouseReceipt> => {
    const res = await apiClient.post('/aircargo/warehouse-receipts/', payload);
    return res.data;
  },

  getScreenings: async (): Promise<AircargoScreening[]> => {
    const res = await apiClient.get('/aircargo/screenings/');
    return res.data?.results || res.data || [];
  },

  createScreening: async (payload: Partial<AircargoScreening>): Promise<AircargoScreening> => {
    const res = await apiClient.post('/aircargo/screenings/', payload);
    return res.data;
  },

  getDangerousGoods: async (): Promise<AircargoDangerousGoods[]> => {
    const res = await apiClient.get('/aircargo/dangerous-goods/');
    return res.data?.results || res.data || [];
  },

  createDangerousGoods: async (payload: Partial<AircargoDangerousGoods>): Promise<AircargoDangerousGoods> => {
    const res = await apiClient.post('/aircargo/dangerous-goods/', payload);
    return res.data;
  },

  // ULD & Manifest
  getUlds: async (): Promise<AircargoUld[]> => {
    const res = await apiClient.get('/aircargo/ulds/');
    return res.data?.results || res.data || [];
  },

  getManifests: async (): Promise<AircargoManifest[]> => {
    const res = await apiClient.get('/aircargo/manifests/');
    return res.data?.results || res.data || [];
  },

  // Flight Tracking Events
  getFlightEvents: async (): Promise<AircargoFlightEvent[]> => {
    const res = await apiClient.get('/aircargo/flight-events/');
    return res.data?.results || res.data || [];
  },

  // Customs Declarations
  getCustomsDeclarations: async (): Promise<AircargoCustomsDeclaration[]> => {
    const res = await apiClient.get('/aircargo/customs-declarations/');
    return res.data?.results || res.data || [];
  },

  createCustomsDeclaration: async (payload: Partial<AircargoCustomsDeclaration>): Promise<AircargoCustomsDeclaration> => {
    const res = await apiClient.post('/aircargo/customs-declarations/', payload);
    return res.data;
  },

  // Delivery & POD
  getDeliveryPods: async (): Promise<AircargoDeliveryPod[]> => {
    const res = await apiClient.get('/aircargo/delivery-pods/');
    return res.data?.results || res.data || [];
  },

  createDeliveryPod: async (payload: Partial<AircargoDeliveryPod>): Promise<AircargoDeliveryPod> => {
    const res = await apiClient.post('/aircargo/delivery-pods/', payload);
    return res.data;
  },

  // Irregularities & Claims
  getIrregularities: async (): Promise<AircargoIrregularity[]> => {
    const res = await apiClient.get('/aircargo/irregularities/');
    return res.data?.results || res.data || [];
  },

  createIrregularity: async (payload: Partial<AircargoIrregularity>): Promise<AircargoIrregularity> => {
    const res = await apiClient.post('/aircargo/irregularities/', payload);
    return res.data;
  },

  // Finance & Rating Charges
  getChargeLines: async (): Promise<AircargoChargeLine[]> => {
    const res = await apiClient.get('/aircargo/charge-lines/');
    return res.data?.results || res.data || [];
  },

  // Documents
  getDocuments: async (): Promise<AircargoDocument[]> => {
    const res = await apiClient.get('/aircargo/documents/');
    return res.data?.results || res.data || [];
  },
};

import { apiClient as client } from '../../api/client';

export interface FmsTripReferenceItem {
  id: number;
  tms_shipment: number | null;
  tms_shipment_number: string;
  trip_code: string;
  external_trip_reference: string;
  origin_name: string;
  destination_name: string;
  planned_departure_utc: string | null;
  planned_arrival_utc: string | null;
  required_vehicle_category: string;
  readiness_status: string;
  assigned_vehicle: number | null;
  vehicle_registration: string | null;
  assigned_driver: number | null;
  driver_name: string | null;
  assignment_id: number | null;
  is_simulated: boolean;
  created_at: string;
}

export interface FmsVendorContractItem {
  id: number;
  contract_code: string;
  vendor_name: string;
  vendor_type: string;
  sla_response_hours: number;
  contract_currency: string;
  annual_value: string;
  status: string;
  effective_from: string;
  effective_to: string | null;
}

export interface FmsInsuranceClaimItem {
  id: number;
  claim_number: string;
  incident: number | null;
  incident_number: string | null;
  vehicle: number;
  vehicle_registration: string | null;
  insurer_name: string;
  policy_number: string;
  claimed_amount: string;
  recovered_amount: string;
  settlement_currency: string;
  status: string;
  filed_at: string;
}

export interface FmsGeofenceEventItem {
  id: number;
  geofence: number;
  geofence_name: string | null;
  vehicle: number;
  vehicle_registration: string | null;
  event_type: string;
  event_time_utc: string;
  is_simulated: boolean;
}

export interface FmsIntegrationMessageItem {
  id: number;
  correlation_id: string;
  idempotency_key: string;
  source_system: string;
  target_system: string;
  event_type: string;
  status: string;
  retry_count: number;
  last_error: string;
  is_simulated: boolean;
  created_at: string;
  processed_at: string | null;
}

export interface FmsRbacMatrixResponse {
  total_roles: number;
  total_actions: number;
  roles: Record<string, string[]>;
  abac_scopes: string[];
}

const unwrapList = <T>(res: any): T[] => (res?.data?.results ? res.data.results : Array.isArray(res?.data) ? res.data : []);

export const fmsEnterpriseApi = {
  getTripReferences: async (): Promise<FmsTripReferenceItem[]> => unwrapList(await client.get('/fms/trip-references/')),
  assignTmsTrip: async (payload: {
    vehicle: number;
    driver: number;
    tms_shipment?: number;
    origin_name?: string;
    destination_name?: string;
  }) => {
    const res = await client.post('/fms/trip-references/assign-tms-trip/', payload);
    return res.data;
  },

  getVendorContracts: async (): Promise<FmsVendorContractItem[]> => unwrapList(await client.get('/fms/vendor-contracts/')),
  createVendorContract: async (payload: Partial<FmsVendorContractItem>) => {
    const res = await client.post('/fms/vendor-contracts/', payload);
    return res.data;
  },

  getInsuranceClaims: async (): Promise<FmsInsuranceClaimItem[]> => unwrapList(await client.get('/fms/insurance-claims/')),
  escalateIncidentToClaim: async (payload: {
    incident: number;
    claimed_amount: number | string;
    insurer_name?: string;
    policy_number?: string;
  }) => {
    const res = await client.post('/fms/insurance-claims/escalate-incident/', payload);
    return res.data;
  },

  getGeofenceEvents: async (): Promise<FmsGeofenceEventItem[]> => unwrapList(await client.get('/fms/geofence-events/')),

  getIntegrationMessages: async (): Promise<FmsIntegrationMessageItem[]> => unwrapList(await client.get('/fms/integration-messages/')),
  replayIntegrationMessage: async (id: number) => {
    const res = await client.post(`/fms/integration-messages/${id}/replay/`);
    return res.data;
  },
  simulateFailureIntegrationMessage: async (id: number, error?: string) => {
    const res = await client.post(`/fms/integration-messages/${id}/simulate-failure/`, { error });
    return res.data;
  },

  getRbacMatrix: async (): Promise<FmsRbacMatrixResponse> => {
    const res = await client.get('/fms/rbac/matrix/');
    return res.data;
  },
};

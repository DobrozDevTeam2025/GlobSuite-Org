import { apiClient as client } from '../../api/client';

export interface DmsCapacityCalendarItem {
  id: number;
  hub: number;
  hub_code: string;
  zone: number | null;
  zone_code: string | null;
  service_date: string;
  max_jobs: number;
  booked_jobs: number;
  cutoff_time: string;
  is_blackout: boolean;
  blackout_reason: string;
  version: number;
}

export interface DmsDriverPayoutItem {
  id: number;
  driver: number;
  driver_name: string;
  driver_code: string;
  payout_number: string;
  period_date: string;
  delivered_stops_count: number;
  reattempt_count: number;
  distance_km: string;
  waiting_minutes: number;
  base_amount: string;
  stop_amount: string;
  distance_amount: string;
  waiting_amount: string;
  adjustment_amount: string;
  total_amount: string;
  currency: string;
  status: string;
  explanation_notes: string;
  approved_by: string;
}

export interface DmsCarrierSettlementItem {
  id: number;
  carrier: number;
  carrier_name: string;
  batch_number: string;
  period_start: string;
  period_end: string;
  job_count: number;
  gross_amount: string;
  claims_deduction: string;
  net_payable: string;
  currency: string;
  status: string;
}

export interface DmsRoutePlanRefItem {
  id: number;
  wave: number;
  wave_number: string;
  tms_shipment: number | null;
  tms_shipment_number: string | null;
  fms_vehicle: number | null;
  fms_vehicle_registration: string | null;
  eta_source_type: string;
  gps_freshness_status: 'LIVE' | 'STALE' | 'SIMULATED';
  last_gps_at_utc: string | null;
  is_simulated: boolean;
}

export interface DmsIntegrationMessageItem {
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
}

export interface DmsRbacMatrix {
  total_roles: number;
  roles: Record<string, string[]>;
  abac_scopes: string[];
}

const unwrap = <T>(res: any): T[] => (res?.data?.results ? res.data.results : Array.isArray(res?.data) ? res.data : []);

export const dmsEnterpriseApi = {
  getCapacityCalendars: async (): Promise<DmsCapacityCalendarItem[]> => unwrap(await client.get('/dms/capacity-calendars/')),
  rescheduleJob: async (payload: { job: number; requested_date: string; reason_code?: string; notes?: string }) => {
    const res = await client.post('/dms/capacity-calendars/reschedule-job/', payload);
    return res.data;
  },
  getRoutePlanRefs: async (): Promise<DmsRoutePlanRefItem[]> => unwrap(await client.get('/dms/route-plan-refs/')),
  getDriverPayouts: async (): Promise<DmsDriverPayoutItem[]> => unwrap(await client.get('/dms/driver-payouts/')),
  calculateDriverPayout: async (payload: { driver: number; waiting_minutes?: number }) => {
    const res = await client.post('/dms/driver-payouts/calculate/', payload);
    return res.data;
  },
  approveDriverPayout: async (id: number) => {
    const res = await client.post(`/dms/driver-payouts/${id}/approve/`);
    return res.data;
  },
  getCarrierSettlements: async (): Promise<DmsCarrierSettlementItem[]> => unwrap(await client.get('/dms/carrier-settlements/')),
  getIntegrationMessages: async (): Promise<DmsIntegrationMessageItem[]> => unwrap(await client.get('/dms/integration-messages/')),
  replayMessage: async (id: number) => (await client.post(`/dms/integration-messages/${id}/replay/`)).data,
  simulateMessageFailure: async (id: number) => (await client.post(`/dms/integration-messages/${id}/simulate-failure/`)).data,
  issueOtp: async (jobId: number) => (await client.post('/dms/policy-execution/', { action: 'issue_otp', job: jobId })).data,
  verifyPodWithPolicy: async (payload: {
    job: number;
    recipient_name: string;
    signature_svg?: string;
    photo_url?: string;
    otp_code?: string;
  }) => (await client.post('/dms/policy-execution/', { action: 'verify_pod', ...payload })).data,
  adjustCod: async (payload: { cod_collection: number; amount_collected: string; reason: string }) =>
    (await client.post('/dms/policy-execution/', { action: 'adjust_cod', ...payload })).data,
  syncOfflineEvent: async (payload: {
    driver: number;
    job: number;
    client_event_uuid: string;
    event_type: string;
    payload: Record<string, any>;
    occurred_at_utc: string;
  }) =>
    (
      await client.post('/dms/offline-sync/', {
        events: [
          {
            client_event_uuid: payload.client_event_uuid,
            job_id: payload.job,
            driver_id: payload.driver,
            event_type: payload.event_type,
            occurred_at_utc: payload.occurred_at_utc,
            payload: payload.payload,
          },
        ],
      })
    ).data,
  getRbacMatrix: async (): Promise<DmsRbacMatrix> => (await client.get('/dms/rbac/matrix/')).data,
};

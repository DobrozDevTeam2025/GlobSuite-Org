export interface DmsHub {
  id: number;
  code: string;
  name: string;
  hub_type: string;
  address: string;
  city: string;
  country: string;
  postal_code: string;
  latitude: string;
  longitude: string;
  daily_capacity_parcels: number;
  is_active: boolean;
}

export interface DmsDeliveryZone {
  id: number;
  hub: number;
  hub_name?: string;
  zone_code: string;
  name: string;
  postal_prefixes: string;
  service_speed: string;
  is_active: boolean;
}

export interface DmsServiceCatalogue {
  id: number;
  code: string;
  name: string;
  sla_target_hours: number;
  requires_signature: boolean;
  requires_photo_pod: boolean;
  requires_otp: boolean;
  is_cold_chain: boolean;
  is_white_glove: boolean;
  is_active: boolean;
}

export interface DmsDeliverySlot {
  id: number;
  hub: number;
  hub_code?: string;
  slot_name: string;
  slot_date?: string | null;
  start_time: string;
  end_time: string;
  max_stops: number;
  booked_stops?: number;
  is_blackout?: boolean;
  cutoff_minutes_before?: number;
  is_active: boolean;
}

export interface DmsDriver {
  id: number;
  hub: number;
  hub_name?: string;
  driver_code: string;
  name: string;
  full_name?: string;
  phone: string;
  phone_number?: string;
  license_type: string;
  vehicle_type: string;
  current_lat: string;
  current_lng: string;
  status: string;
  is_active: boolean;
}

export interface DmsCarrierPartner {
  id: number;
  code: string;
  name: string;
  contact_email: string;
  contact_phone?: string;
  service_coverage?: string;
  sla_target_pct?: string;
  rating_score?: string;
  is_active: boolean;
}

export interface DmsDeliveryPackage {
  id: number;
  package_barcode: string;
  package_type: string;
  weight_kg: string;
  dimensions_cm: string;
  is_damaged: boolean;
  status: string;
}

export interface DmsDeliveryStop {
  id: number;
  job: number;
  job_number?: string;
  consignee_name?: string;
  delivery_address?: string;
  stop_sequence: number;
  stop_type: string;
  planned_arrival: string;
  actual_arrival?: string;
  completed_at?: string;
  status: string;
}

export interface DmsTrackingEvent {
  id: number;
  event_type: string;
  latitude?: string;
  longitude?: string;
  location_name: string;
  notes?: string;
  operator_name: string;
  timestamp: string;
}

export interface DmsPodRecord {
  id: number;
  job?: number;
  delivery_job?: number;
  job_number?: string;
  pod_number: string;
  recipient_name: string;
  relationship: string;
  signature_svg_data?: string;
  photo_evidence_url?: string;
  otp_code_verified: boolean;
  gps_latitude?: string;
  gps_longitude?: string;
  latitude?: string;
  longitude?: string;
  gps_accuracy_meters?: string;
  verification_status?: string;
  captured_at: string;
}

export interface DmsDeliveryAttempt {
  id: number;
  attempt_number: number;
  reason_code: string;
  attempt_notes: string;
  photo_proof_url?: string;
  next_action: string;
  attempted_at: string;
}

export interface DmsDeliveryJob {
  id: number;
  job_number: string;
  source_system: string;
  order_reference: string;
  customer_name: string;
  consignee_name: string;
  recipient_phone: string;
  consignee_phone?: string;
  recipient_email?: string;
  delivery_address: string;
  delivery_address_line1?: string;
  city: string;
  delivery_city?: string;
  postal_code: string;
  delivery_postal_code?: string;
  country: string;
  latitude: string;
  longitude: string;
  service: number;
  service_name?: string;
  hub: number;
  hub_code?: string;
  promised_window_start: string;
  promised_window_end: string;
  delivery_slot?: number | null;
  slot_name?: string;
  delivery_zone?: number | null;
  zone_code?: string;
  route_wave?: number;
  assigned_driver?: number;
  driver_name?: string;
  assigned_carrier?: number;
  carrier_name?: string;
  execution_mode?: 'MANUAL' | 'AUTOMATED';
  address_validation_status?: string;
  geocode_confidence?: string;
  serviceability_status?: string;
  serviceability_notes?: string;
  weight_kg?: string;
  dimensions_cm?: string;
  declared_value: string;
  cod_amount: string;
  is_cod: boolean;
  special_instructions?: string;
  priority: string;
  status: string;
  packages: DmsDeliveryPackage[];
  stops: DmsDeliveryStop[];
  tracking_events: DmsTrackingEvent[];
  pod_record?: DmsPodRecord;
  created_at: string;
  updated_at: string;
}

export interface DmsManifest {
  id: number;
  manifest_number: string;
  vehicle_plate: string;
  driver_name: string;
  security_seal_number: string;
  departure_checklist_verified: boolean;
  total_packages_manifested: number;
  dispatched_at?: string;
}

export interface DmsRouteWave {
  id: number;
  hub: number;
  hub_name?: string;
  wave_number: string;
  wave_code?: string;
  service_type?: string;
  cutoff_time?: string;
  planned_departure?: string;
  wave_date?: string;
  shift?: string;
  driver?: number;
  driver_name?: string;
  carrier?: number;
  carrier_name?: string;
  total_stops?: number;
  total_packages?: number;
  planned_distance_km?: string;
  planning_mode?: 'MANUAL' | 'AUTOMATED';
  assignment_mode?: 'MANUAL' | 'AUTOMATED';
  dispatch_mode?: 'MANUAL' | 'AUTOMATED';
  status: string;
  manifest?: DmsManifest;
  created_at: string;
}

export interface DmsExceptionCase {
  id: number;
  job?: number;
  delivery_job?: number;
  job_number?: string;
  consignee_name?: string;
  case_number: string;
  case_code?: string;
  exception_type: string;
  description?: string;
  severity: string;
  status: string;
  assigned_owner?: string;
  root_cause?: string;
  resolution_notes?: string;
  created_at: string;
}

export interface DmsReturn {
  id: number;
  hub?: number;
  hub_code?: string;
  original_job?: number;
  job_number?: string;
  return_number?: string;
  return_code?: string;
  original_job_number?: string;
  rma_number?: string;
  customer_name?: string;
  pickup_address?: string;
  city?: string;
  reason?: string;
  reason_for_return?: string;
  status: string;
  created_at: string;
}

export interface DmsCodCollection {
  id: number;
  job?: number;
  delivery_job?: number;
  job_number?: string;
  collection_number?: string;
  driver?: number;
  driver_name?: string;
  collected_by_driver?: number;
  amount?: string;
  amount_due?: string;
  amount_collected?: string;
  currency?: string;
  payment_method?: string;
  status: string;
  discrepancy_amount?: string;
  bank_deposit_reference?: string;
  collected_at?: string;
}

export interface DmsCharge {
  id: number;
  job: number;
  job_number?: string;
  client_name: string;
  base_rate: string;
  fuel_surcharge: string;
  remote_area_surcharge: string;
  cod_handling_fee: string;
  total_amount: string;
  currency: string;
  billing_status: string;
}

export interface DmsExecutiveMetrics {
  total_delivery_jobs: number;
  out_for_delivery_count: number;
  delivered_count: number;
  failed_attempts_count: number;
  on_time_delivery_pct: number;
  first_attempt_success_pct: number;
  total_cod_collected_eur: number;
  open_exceptions_count: number;
  active_drivers_count: number;
  active_hubs_count: number;
}

export type DmsExecutionMode = 'MANUAL' | 'AUTOMATED' | 'HYBRID';

export interface DmsAutomationPolicy {
  id: number;
  company: number;
  intake_mode: DmsExecutionMode;
  validation_mode: DmsExecutionMode;
  serviceability_mode: DmsExecutionMode;
  slot_allocation_mode: DmsExecutionMode;
  planning_mode: DmsExecutionMode;
  assignment_mode: DmsExecutionMode;
  dispatch_mode: DmsExecutionMode;
  pod_and_events_mode: DmsExecutionMode;
  exceptions_mode: DmsExecutionMode;
  returns_mode: DmsExecutionMode;
  cod_mode: DmsExecutionMode;
  charges_mode: DmsExecutionMode;
  notifications_mode: DmsExecutionMode;
  auto_convert_valid_intake: boolean;
  auto_calculate_charges: boolean;
  auto_create_sla_exceptions: boolean;
  auto_reattempt_on_failure: boolean;
  max_delivery_attempts: number;
  max_stops_per_wave: number;
  updated_at: string;
}

export interface DmsAutomationRunLog {
  id: number;
  stage: string;
  execution_mode: 'MANUAL' | 'AUTOMATED';
  triggered_by_email?: string;
  summary: string;
  affected_count: number;
  details_json: Record<string, any>;
  created_at: string;
}

export interface DmsNotificationEvent {
  id: number;
  job?: number | null;
  job_number?: string;
  channel: string;
  event_trigger: string;
  recipient: string;
  language: string;
  subject: string;
  message_body: string;
  execution_mode: 'MANUAL' | 'AUTOMATED';
  status: string;
  retry_count: number;
  created_at: string;
  sent_at?: string | null;
}

export interface DmsDashboardSummary {
  role: string;
  kpis: Record<string, number>;
}

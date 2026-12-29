export type CbmTransportMode =
  | 'ocean_fcl'
  | 'ocean_lcl'
  | 'air'
  | 'road'
  | 'rail'
  | 'courier'
  | 'multimodal';

export type CbmServiceLevel = 'standard' | 'express' | 'deferred' | 'priority';

export type CbmLifecycleStatus =
  | 'draft'
  | 'validation_required'
  | 'pending_approval'
  | 'approved'
  | 'submitted_to_carrier'
  | 'pending_carrier_response'
  | 'provisionally_held'
  | 'confirmed'
  | 'partially_confirmed'
  | 'waitlisted'
  | 'alternative_offered'
  | 'rejected'
  | 'cargo_pending'
  | 'cargo_ready'
  | 'amendment_requested'
  | 'cancelled'
  | 'handover_ready'
  | 'handed_over';

export type CbmCutoffRisk = 'normal' | 'warning' | 'critical' | 'breached';

export type CbmPackageType =
  | 'carton'
  | 'pallet'
  | 'crate'
  | 'drum'
  | 'container_20ft'
  | 'container_40ft'
  | 'loose'
  | 'other';

export interface CbmCargoLine {
  id?: number;
  line_number: number;
  commodity_name: string;
  hs_code?: string;
  package_type: CbmPackageType;
  quantity_pieces: number;
  gross_weight_kg: number;
  net_weight_kg: number;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  calculated_cbm: number;
  volumetric_weight_kg: number;
  chargeable_weight_kg: number;
  is_stackable: boolean;
  is_fragile: boolean;
  is_dangerous_goods: boolean;
  dg_un_number?: string;
  dg_class?: string;
  dg_packing_group?: string;
  shipping_marks?: string;
}

export interface CbmCapacityHold {
  id: number;
  hold_reference: string;
  carrier_name: string;
  held_pieces: number;
  held_weight_kg: number;
  held_volume_cbm: number;
  equipment_type?: string;
  equipment_quantity: number;
  expires_at: string;
  status: 'active' | 'confirmed' | 'released' | 'expired';
  confirmed_at?: string;
}

export interface CbmCarrierSubmission {
  id: number;
  carrier_code: string;
  carrier_name: string;
  channel: 'api' | 'edi' | 'portal' | 'manual';
  external_transaction_id?: string;
  submitted_at: string;
  response_received_at?: string;
  carrier_response_status: 'pending' | 'confirmed' | 'partially_confirmed' | 'waitlisted' | 'rejected';
  carrier_confirmation_number?: string;
  response_message?: string;
  evidence_file_url?: string;
  verified_by_name?: string;
}

export interface CbmCutoffSchedule {
  id?: number;
  cargo_ready_datetime: string;
  documentation_cutoff: string;
  vgm_cutoff?: string;
  si_cutoff?: string;
  cy_cutoff?: string;
  cfs_cutoff?: string;
  departure_datetime: string;
  overall_status: CbmCutoffRisk;
}

export interface CbmDocument {
  id: number;
  document_type: string;
  document_name: string;
  file_url: string;
  file_size_kb: number;
  version: number;
  is_mandatory: boolean;
  status: string;
  uploaded_by_name?: string;
  created_at: string;
}

export interface CbmAmendment {
  id: number;
  amendment_number: string;
  change_reason: string;
  requester_name: string;
  field_changes_json: Record<string, any>;
  status: string;
  approved_by_name?: string;
  approved_at?: string;
  created_at: string;
}

export interface CbmHandover {
  id: number;
  handover_number: string;
  target_module: string;
  created_shipment_id?: string;
  handover_timestamp: string;
  operator_name?: string;
  transferred_payload_summary: Record<string, any>;
  status: string;
}

export interface CbmBooking {
  id: number;
  uuid?: string;
  booking_number: string;
  customer_name: string;
  customer_reference_po?: string;
  carrier_name: string;
  carrier_booking_number?: string;
  transport_mode: CbmTransportMode;
  service_level: CbmServiceLevel;
  origin_location: string;
  origin_port_code?: string;
  destination_location: string;
  destination_port_code?: string;
  cargo_ready_date: string;
  requested_departure_date: string;
  confirmed_departure_date?: string;
  estimated_arrival_date?: string;
  shipper_name: string;
  consignee_name: string;
  notify_party?: string;
  payment_term: string;
  total_pieces: number;
  total_gross_weight_kg: number;
  total_net_weight_kg?: number;
  total_volume_cbm: number;
  chargeable_weight_kg: number;
  vessel_name?: string;
  voyage_number?: string;
  airline_name?: string;
  flight_number?: string;
  mawb_number?: string;
  hawb_number?: string;
  equipment_size_type?: string;
  equipment_quantity?: number;
  empty_pickup_depot?: string;
  laden_gatein_terminal?: string;
  lifecycle_status: CbmLifecycleStatus;
  capacity_status: string;
  readiness_status: string;
  cutoff_risk: CbmCutoffRisk;
  handover_status: 'not_started' | 'ready' | 'completed';
  total_cost_usd?: number;
  client_price_usd?: number;
  estimated_margin_usd?: number;
  cargo_lines_count?: number;
  has_active_hold?: boolean;
  manual_confirmation_evidence?: string;
  internal_notes?: string;
  created_at: string;
  updated_at?: string;
  cargo_lines?: CbmCargoLine[];
  capacity_holds?: CbmCapacityHold[];
  carrier_submissions?: CbmCarrierSubmission[];
  cutoff_schedule?: CbmCutoffSchedule;
  documents?: CbmDocument[];
  amendments?: CbmAmendment[];
  handover?: CbmHandover;
  created_by_name?: string;
  approved_by_name?: string;
  carrier_confirmed_by_name?: string;
}

export interface CbmEnquiry {
  id: number;
  enquiry_number: string;
  customer_name: string;
  customer_email?: string;
  customer_phone?: string;
  transport_mode: CbmTransportMode;
  service_level: CbmServiceLevel;
  origin_location: string;
  origin_port_code?: string;
  destination_location: string;
  destination_port_code?: string;
  cargo_ready_date: string;
  target_departure_date?: string;
  incoterm: string;
  commodity_summary: string;
  total_pieces: number;
  estimated_gross_weight_kg: number;
  estimated_volume_cbm: number;
  is_dangerous_goods: boolean;
  is_temperature_controlled: boolean;
  status: string;
  quotation_count?: number;
  assigned_to_name?: string;
  created_at: string;
}

export interface CbmStatistics {
  total_bookings: number;
  confirmed_bookings: number;
  pending_carrier_response: number;
  confirmation_ratio_pct: number;
  cutoff_risks_count: number;
  active_holds_count: number;
  recent_enquiries_count: number;
  active_quotations_count: number;
  mode_breakdown: Array<{
    transport_mode: string;
    count: number;
    total_weight: number;
  }>;
}

// GlobSuite Air Cargo Management Types
// All models follow the 'aircargo_' domain conventions

export interface AircargoStation {
  id: number;
  station_code: string;
  icao_code: string;
  station_name: string;
  city: string;
  country: string;
  timezone: string;
  has_bonded_warehouse: boolean;
  has_cold_storage: boolean;
  has_dangerous_goods_acceptance: boolean;
  is_active: boolean;
  contact_email?: string;
  contact_phone?: string;
}

export interface AircargoPartner {
  id: number;
  partner_type: 'AIRLINE' | 'GSSA' | 'GHA' | 'TERMINAL' | 'CUSTOMS_BROKER' | 'TRUCKER' | 'SHIPPER' | 'CONSIGNEE' | 'AGENT';
  code: string;
  name: string;
  iata_prefix?: string;
  icao_code?: string;
  country: string;
  city: string;
  address?: string;
  contact_email?: string;
  contact_phone?: string;
  is_active: boolean;
  is_screened_known_consignor?: boolean;
}

export interface AircargoEnquiry {
  id: number;
  enquiry_reference: string;
  customer?: number;
  customer_name?: string;
  shipper_name?: string;
  consignee_name?: string;
  origin_station: number;
  origin_station_code?: string;
  destination_station: number;
  destination_station_code?: string;
  service_level: 'STANDARD' | 'EXPRESS' | 'CHARTER' | 'CRITICAL' | 'ECONOMY';
  cargo_ready_date: string;
  target_delivery_date?: string;
  pieces: number;
  gross_weight_kg: number;
  volumetric_weight_kg: number;
  chargeable_weight_kg: number;
  commodity_description: string;
  special_handling_codes?: string[];
  status: 'DRAFT' | 'SUBMITTED' | 'RATED' | 'QUOTED' | 'CONVERTED' | 'LOST' | 'EXPIRED';
  is_dg: boolean;
  is_temperature_controlled: boolean;
  created_at?: string;
}

export interface AircargoQuotation {
  id: number;
  quotation_reference: string;
  enquiry?: number;
  customer?: number;
  customer_name?: string;
  origin_station: number;
  origin_station_code?: string;
  destination_station: number;
  destination_station_code?: string;
  valid_from: string;
  valid_to: string;
  currency: string;
  air_freight_rate_per_kg: number;
  fsc_per_kg: number;
  ssc_per_kg: number;
  screening_fee: number;
  terminal_handling_fee: number;
  documentation_fee: number;
  other_surcharges: number;
  total_buy_amount: number;
  total_sell_amount: number;
  estimated_margin_pct: number;
  routing_airline?: number;
  airline_name?: string;
  status: 'DRAFT' | 'ISSUED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  created_at?: string;
}

export interface AircargoCargoLine {
  id: number;
  line_number: number;
  package_type: string;
  pieces: number;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  gross_weight_kg: number;
  volumetric_weight_kg: number;
  chargeable_weight_kg: number;
  hs_code?: string;
  description: string;
}

export interface AircargoBooking {
  id: number;
  booking_reference: string;
  enquiry?: number;
  quotation?: number;
  booking_type: 'DIRECT' | 'CONSOLIDATION' | 'BACK_TO_BACK' | 'CHARTER';
  customer?: number;
  customer_name?: string;
  shipper?: number;
  shipper_name?: string;
  consignee?: number;
  consignee_name?: string;
  airline?: number;
  airline_name?: string;
  origin_station: number;
  origin_station_code?: string;
  destination_station: number;
  destination_station_code?: string;
  service_level: 'STANDARD' | 'EXPRESS' | 'CHARTER' | 'CRITICAL' | 'ECONOMY';
  booking_priority: 'NORMAL' | 'HIGH' | 'AOG' | 'LIFE_SAVING';
  target_flight_date: string;
  total_pieces: number;
  gross_weight_kg: number;
  volumetric_weight_kg: number;
  chargeable_weight_kg: number;
  commodity_summary: string;
  status: 'DRAFT' | 'REQUESTED' | 'SPACE_CONFIRMED' | 'CARGO_ACCEPTED' | 'SCREENED' | 'BUILT_UP' | 'MANIFESTED' | 'DEPARTED' | 'ARRIVED' | 'RELEASED' | 'DELIVERED' | 'CANCELLED';
  special_handling_codes?: string[];
  is_temperature_controlled: boolean;
  target_temp_c?: number;
  is_dangerous_goods: boolean;
  airline_allotment_ref?: string;
  space_confirmation_source?: string;
  confirmed_at?: string;
  cargo_lines?: AircargoCargoLine[];
  created_at?: string;
}

export interface AircargoFlightSchedule {
  id: number;
  airline: number;
  airline_name?: string;
  flight_number: string;
  origin_station: number;
  origin_station_code?: string;
  destination_station: number;
  destination_station_code?: string;
  aircraft_type: string;
  cargo_capacity_kg: number;
  cargo_volume_cbm: number;
  std: string;
  sta: string;
  days_of_week?: number[];
  booking_cutoff_hours: number;
  cargo_acceptance_cutoff_hours: number;
  status: 'SCHEDULED' | 'BOARDING' | 'DEPARTED' | 'IN_FLIGHT' | 'ARRIVED' | 'DELAYED' | 'CANCELLED';
}

export interface AircargoCapacityAllotment {
  id: number;
  airline: number;
  airline_name?: string;
  allotment_reference: string;
  allotment_type: 'BSA' | 'ADHOC' | 'SOFT_BLOCK' | 'HARD_BLOCK';
  origin_station: number;
  origin_station_code?: string;
  destination_station: number;
  destination_station_code?: string;
  valid_from: string;
  valid_to: string;
  allocated_weight_kg: number;
  allocated_volume_cbm: number;
  utilised_weight_kg: number;
  utilised_volume_cbm: number;
  rate_per_kg: number;
  currency: string;
  is_active: boolean;
}

export interface AircargoMawb {
  id: number;
  mawb_number: string;
  airline_prefix: string;
  serial_number: string;
  check_digit: number;
  is_check_digit_valid: boolean;
  airline: number;
  airline_name?: string;
  issuing_carrier_name: string;
  issuing_agent_iata_code?: string;
  origin_station: number;
  origin_station_code?: string;
  destination_station: number;
  destination_station_code?: string;
  shipment_type: 'CONSOLIDATION' | 'DIRECT' | 'BACK_TO_BACK';
  pieces: number;
  gross_weight_kg: number;
  chargeable_weight_kg: number;
  nature_of_goods: string;
  status: 'ASSIGNED' | 'PRINTED' | 'EXECUTED' | 'MANIFESTED' | 'FLOWN_AS_BOOKED' | 'SPLIT' | 'ARRIVED' | 'CLOSED' | 'VOID';
  flight_number?: string;
  flight_date?: string;
  is_eawb: boolean;
  eawb_transmission_status?: string;
  special_handling_codes?: string[];
  hawbs?: AircargoHawb[];
  created_at?: string;
}

export interface AircargoHawb {
  id: number;
  mawb?: number;
  mawb_number?: string;
  hawb_number: string;
  booking?: number;
  booking_reference?: string;
  customer?: number;
  customer_name?: string;
  shipper_name: string;
  shipper_address?: string;
  consignee_name: string;
  consignee_address?: string;
  notify_party_name?: string;
  origin_station: number;
  origin_station_code?: string;
  destination_station: number;
  destination_station_code?: string;
  pieces: number;
  gross_weight_kg: number;
  chargeable_weight_kg: number;
  rate_charge: number;
  total_charges: number;
  currency: string;
  nature_of_goods: string;
  handling_information?: string;
  status: 'DRAFT' | 'ISSUED' | 'MANIFESTED' | 'IN_TRANSIT' | 'ARRIVED' | 'CUSTOMS_CLEARED' | 'DELIVERED';
  created_at?: string;
}

export interface AircargoWarehouseReceipt {
  id: number;
  receipt_number: string;
  booking?: number;
  booking_reference?: string;
  station: number;
  station_code?: string;
  received_at: string;
  received_pieces: number;
  gross_weight_kg: number;
  scale_reading_weight_kg: number;
  weight_variance_kg: number;
  warehouse_location: string;
  packaging_condition: 'INTACT' | 'SLIGHT_DAMAGE' | 'TORN' | 'CRUSHED' | 'LEAKING' | 'RE_TAPED';
  security_status: 'UNSCREENED' | 'SCREENED_SPX' | 'SCREENED_SCO' | 'KNOWN_CONSIGNOR';
  special_handling_codes?: string[];
  discrepancy_notes?: string;
}

export interface AircargoScreening {
  id: number;
  screening_reference: string;
  receipt?: number;
  booking?: number;
  booking_reference?: string;
  mawb?: number;
  mawb_number?: string;
  station: number;
  station_code?: string;
  screening_method: 'XRAY' | 'ETD' | 'EDD' | 'PHYSICAL_SEARCH' | 'KNOWN_CARGO_EXEMPTION';
  screened_pieces: number;
  machine_id?: string;
  screener_name: string;
  screener_certificate_number: string;
  screening_timestamp: string;
  result: 'PASS' | 'ALARM_CLEARED' | 'FAIL_REJECTED' | 'INCONCLUSIVE';
  security_status_code: 'SPX' | 'SCO' | 'SHR';
  notes?: string;
}

export interface AircargoDangerousGoods {
  id: number;
  booking: number;
  booking_reference?: string;
  un_number: string;
  proper_shipping_name: string;
  dg_class: string;
  packing_group?: 'I' | 'II' | 'III';
  quantity_and_type: string;
  packing_instruction: string;
  cargo_aircraft_only: boolean;
  dry_ice_kg?: number;
  overpack_used: boolean;
  shipper_declaration_signed: boolean;
  checklist_result: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  inspector_name?: string;
  inspection_timestamp?: string;
  rejection_reason?: string;
}

export interface AircargoUld {
  id: number;
  uld_type: 'PMC' | 'PAG' | 'PLA' | 'AKE' | 'AKH' | 'RAP_COOL' | 'BULK';
  uld_number: string;
  owner_airline_code: string;
  tare_weight_kg: number;
  max_gross_weight_kg: number;
  station: number;
  station_code?: string;
  current_location: string;
  contour_type?: string;
  is_serviceable: boolean;
  damage_report?: string;
}

export interface AircargoManifest {
  id: number;
  manifest_reference: string;
  flight_schedule: number;
  flight_number?: string;
  origin_station: number;
  origin_station_code?: string;
  destination_station: number;
  destination_station_code?: string;
  flight_date: string;
  uld?: number;
  uld_number?: string;
  mawb: number;
  mawb_number?: string;
  pieces: number;
  weight_kg: number;
  volume_cbm: number;
  manifest_type: 'OUTBOUND' | 'INBOUND' | 'TRANSFER';
  is_finalised: boolean;
  reconciliation_status: 'MATCHED' | 'DISCREPANT_OVER' | 'DISCREPANT_SHORT' | 'DAMAGED';
}

export interface AircargoFlightEvent {
  id: number;
  flight_schedule: number;
  flight_number?: string;
  mawb?: number;
  mawb_number?: string;
  event_type: 'DEP' | 'ARR' | 'RCF' | 'NFD' | 'AWD' | 'DLV' | 'DIS' | 'OFL' | 'HOLD';
  event_time: string;
  station: number;
  station_code?: string;
  source: 'MANUAL_AUDITED' | 'AIRLINE_MESSAGING' | 'ACARS' | 'CARGO_COMMUNITY_SYSTEM' | 'PORTAL';
  event_details?: string;
  recorded_by?: string;
}

export interface AircargoCustomsDeclaration {
  id: number;
  declaration_reference: string;
  mawb?: number;
  mawb_number?: string;
  hawb?: number;
  hawb_number?: string;
  customs_station: number;
  customs_station_code?: string;
  direction: 'IMPORT' | 'EXPORT' | 'TRANSIT';
  customs_regime: string;
  entry_number?: string;
  duty_amount: number;
  tax_amount: number;
  currency: string;
  clearance_status: 'PENDING' | 'DOCUMENT_SUBMITTED' | 'QUERY_HOLD' | 'PHYSICAL_INSPECTION' | 'RELEASED' | 'REJECTED';
  released_at?: string;
  customs_officer_ref?: string;
}

export interface AircargoDeliveryPod {
  id: number;
  hawb: number;
  hawb_number?: string;
  consignee_name: string;
  delivered_pieces: number;
  delivered_weight_kg: number;
  delivery_time: string;
  receiver_name: string;
  receiver_id_type?: string;
  receiver_id_number?: string;
  signature_captured: boolean;
  has_exceptions: boolean;
  exception_details?: string;
  pod_document_url?: string;
}

export interface AircargoIrregularity {
  id: number;
  incident_number: string;
  booking?: number;
  booking_reference?: string;
  mawb?: number;
  mawb_number?: string;
  station: number;
  station_code?: string;
  category: 'OFFLOAD' | 'DAMAGE' | 'SHORTAGE' | 'OVERAGE' | 'PILFERAGE' | 'TEMP_EXCURSION' | 'DOC_DISCREPANCY' | 'SECURITY_BREACH';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'REPORTED' | 'INVESTIGATING' | 'CLAIM_FILED' | 'SETTLED' | 'CLOSED';
  claimed_amount?: number;
  settled_amount?: number;
  currency: string;
  description: string;
  root_cause?: string;
  action_taken?: string;
}

export interface AircargoChargeLine {
  id: number;
  booking?: number;
  booking_reference?: string;
  mawb?: number;
  mawb_number?: string;
  charge_code: 'AFT' | 'FSC' | 'SSC' | 'SEC' | 'THC' | 'DOC' | 'CHG_COOL' | 'DGR' | 'CUSTOMS' | 'TRUCK' | 'OTHER';
  charge_name: string;
  buy_or_sell: 'BUY' | 'SELL';
  billing_basis: 'PER_KG' | 'FLAT' | 'PER_PIECE' | 'PER_ULD';
  rate: number;
  quantity: number;
  amount: number;
  currency: string;
  is_invoiced: boolean;
}

export interface AircargoDocument {
  id: number;
  document_type: 'MAWB' | 'HAWB' | 'EAWB_XML' | 'SCREENING_CERT' | 'DGR_DECLARATION' | 'PACKING_LIST' | 'COMMERCIAL_INVOICE' | 'CUSTOMS_RELEASE' | 'POD_RECEIPT' | 'OTHER';
  document_number: string;
  mawb?: number;
  mawb_number?: string;
  hawb?: number;
  hawb_number?: string;
  booking?: number;
  booking_reference?: string;
  file_url: string;
  is_verified: boolean;
  uploaded_at: string;
}

export interface AircargoExecutiveMetrics {
  total_bookings: number;
  active_bookings: number;
  total_mawb: number;
  total_hawb: number;
  today_gross_weight_kg: number;
  today_chargeable_weight_kg: number;
  active_flights: number;
  active_ulds: number;
  pending_screenings: number;
  customs_held_count: number;
  open_irregularities: number;
  allotment_utilization_pct: number;
  avg_margin_pct: number;
  stations_count: number;
  recent_flights: any[];
  urgent_bookings: any[];
}

export interface WeightCalculationRequest {
  pieces: number;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  gross_weight_kg: number;
}

export interface WeightCalculationResult {
  volume_cbm: number;
  volumetric_weight_kg: number;
  gross_weight_kg: number;
  chargeable_weight_kg: number;
  chargeable_basis: string;
  ratio_formula: string;
}

export interface MawbValidationResult {
  is_valid: boolean;
  prefix: string;
  serial: string;
  check_digit: number;
  expected_check_digit: number;
  message: string;
}

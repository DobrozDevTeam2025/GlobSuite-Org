export interface FreightPartner {
  id: number;
  partner_code: string;
  company_name: string;
  partner_type: string;
  contact_name?: string;
  email?: string;
  phone?: string;
  country: string;
  city: string;
  address?: string;
  tax_vat_number?: string;
  credit_limit: string;
  payment_terms_days: number;
  is_active: boolean;
}

export interface FreightQuotationLine {
  id?: number;
  charge_name: string;
  charge_category: string;
  unit_basis: string;
  quantity: string | number;
  buy_unit_price: string | number;
  sell_unit_price: string | number;
  total_buy: string | number;
  total_sell: string | number;
}

export interface FreightQuotation {
  id: number;
  quote_number: string;
  enquiry: number;
  customer: number;
  customer_name?: string;
  validity_start: string;
  validity_end: string;
  currency: string;
  total_buy_amount: string;
  total_sell_amount: string;
  margin_amount: string;
  margin_percent: string;
  estimated_transit_days: number;
  terms_and_conditions?: string;
  status: string;
  approved_by?: string;
  lines?: FreightQuotationLine[];
}

export interface FreightEnquiry {
  id: number;
  enquiry_number: string;
  customer: number;
  customer_name?: string;
  mode: string;
  origin_country: string;
  origin_port: string;
  destination_country: string;
  destination_port: string;
  cargo_ready_date: string;
  incoterms: string;
  commodity_description: string;
  hs_code?: string;
  gross_weight_kg: string;
  chargeable_weight_kg: string;
  volume_cbm: string;
  total_packages: number;
  is_dangerous_goods: boolean;
  dg_class?: string;
  is_temperature_controlled: boolean;
  target_temperature_c?: string;
  status: string;
  assigned_sales_rep?: string;
  quotations?: FreightQuotation[];
}

export interface FreightTariffRate {
  id: number;
  equipment_or_weight_break: string;
  buy_rate: string;
  sell_rate: string;
  unit: string;
}

export interface FreightRateCard {
  id: number;
  rate_card_code: string;
  carrier: number;
  carrier_name?: string;
  mode: string;
  origin_port: string;
  destination_port: string;
  effective_from: string;
  effective_to: string;
  currency: string;
  transit_time_days: number;
  is_active: boolean;
  tariff_rates?: FreightTariffRate[];
}

export interface FreightBooking {
  id: number;
  booking_number: string;
  enquiry?: number;
  quotation?: number;
  customer: number;
  customer_name?: string;
  carrier: number;
  carrier_name?: string;
  carrier_booking_reference?: string;
  mode: string;
  vessel_or_flight: string;
  voyage_or_flight_number: string;
  cargo_cut_off_date?: string;
  doc_si_cut_off_date?: string;
  vgm_cut_off_date?: string;
  equipment_quantity: number;
  status: string;
}

export interface FreightCargoLine {
  id: number;
  package_description: string;
  pieces_count: number;
  length_cm: string;
  width_cm: string;
  height_cm: string;
  gross_weight_kg: string;
  volume_cbm: string;
  marks_and_numbers?: string;
}

export interface FreightHouseShipment {
  id: number;
  house_number: string;
  house_document_number: string;
  shipper: number;
  shipper_name?: string;
  consignee: number;
  consignee_name?: string;
  notify_party?: number;
  commodity: string;
  hs_code?: string;
  packages_count: number;
  package_type: string;
  gross_weight_kg: string;
  chargeable_weight_kg: string;
  volume_cbm: string;
  declared_cargo_value: string;
  incoterm: string;
  is_pod_received: boolean;
  status: string;
  cargo_lines?: FreightCargoLine[];
}

export interface FreightContainer {
  id: number;
  container_number: string;
  container_type: string;
  seal_number: string;
  tare_weight_kg: string;
  payload_capacity_kg: string;
  vgm_weight_kg: string;
  vgm_method: string;
  vgm_signatory: string;
  gate_in_time?: string;
  loaded_on_board_time?: string;
  discharged_time?: string;
  empty_returned_time?: string;
  status: string;
}

export interface FreightTransportLeg {
  id: number;
  leg_sequence: number;
  leg_type: string;
  transport_mode: string;
  origin_location: string;
  destination_location: string;
  carrier_name: string;
  vessel_flight_truck: string;
  planned_departure: string;
  actual_departure?: string;
  planned_arrival: string;
  actual_arrival?: string;
  leg_status: string;
}

export interface FreightOceanShipment {
  id: number;
  vessel_name: string;
  imo_number?: string;
  voyage_number: string;
  shipping_line: number;
  shipping_line_name?: string;
  port_of_loading: string;
  port_of_discharge: string;
  transshipment_port?: string;
  bl_release_type: string;
  demurrage_free_days: number;
  detention_free_days: number;
  is_fcl: boolean;
}

export interface FreightAirShipment {
  id: number;
  airline: number;
  airline_name?: string;
  flight_number: string;
  airport_of_departure: string;
  airport_of_destination: string;
  chargeable_divisor: number;
  screening_status: string;
  uld_positions_count: number;
  is_consolidation: boolean;
}

export interface FreightRoadRailShipment {
  id: number;
  transporter: number;
  transporter_name?: string;
  cmr_number?: string;
  wagon_number?: string;
  driver_name?: string;
  vehicle_plate?: string;
  border_crossing_point?: string;
}

export interface FreightCustomsDeclaration {
  id: number;
  declaration_number: string;
  master_job: number;
  house_shipment?: number;
  broker?: number;
  broker_name?: string;
  declaration_type: string;
  customs_office: string;
  hs_code: string;
  duty_amount: string;
  tax_vat_amount: string;
  total_customs_payable: string;
  currency: string;
  sanctions_screening_passed: boolean;
  status: string;
  release_date?: string;
}

export interface FreightDocument {
  id: number;
  document_code: string;
  master_job: number;
  house_shipment?: number;
  document_type: string;
  document_title: string;
  file_reference_url?: string;
  version: number;
  status: string;
  is_e_signed: boolean;
  issued_at: string;
}

export interface FreightMilestone {
  id: number;
  milestone_code: string;
  milestone_name: string;
  planned_at?: string;
  estimated_at?: string;
  actual_at?: string;
  location_name: string;
  is_completed: boolean;
  updated_by: string;
}

export interface FreightException {
  id: number;
  exception_code: string;
  exception_title: string;
  severity: string;
  description: string;
  root_cause?: string;
  corrective_action?: string;
  is_resolved: boolean;
  resolved_at?: string;
}

export interface FreightChargeCode {
  id: number;
  code: string;
  name: string;
  category: string;
  currency: string;
  is_taxable: boolean;
}

export interface FreightJobCost {
  id: number;
  charge_code: string;
  description: string;
  vendor?: number;
  currency: string;
  estimated_cost: string;
  actual_vendor_cost: string;
  sell_revenue: string;
  margin: string;
  is_invoiced: boolean;
  is_reconciled: boolean;
}

export interface FreightInvoice {
  id: number;
  invoice_number: string;
  master_job: number;
  partner: number;
  partner_name?: string;
  invoice_type: string;
  invoice_date: string;
  due_date: string;
  currency: string;
  subtotal: string;
  tax_amount: string;
  total_amount: string;
  paid_amount: string;
  status: string;
}

export interface FreightClaim {
  id: number;
  claim_number: string;
  master_job: number;
  claimant: number;
  claimant_name?: string;
  claim_type: string;
  claimed_amount: string;
  settled_amount: string;
  currency: string;
  incident_date: string;
  description: string;
  surveyor_report_number?: string;
  status: string;
}

export interface FreightMasterJob {
  id: number;
  job_number: string;
  booking?: number;
  mode: string;
  direction: string;
  master_document_number: string;
  carrier: number;
  carrier_name?: string;
  origin_country: string;
  origin_port: string;
  destination_country: string;
  destination_port: string;
  planned_departure: string;
  actual_departure?: string;
  planned_arrival: string;
  actual_arrival?: string;
  total_teu: string;
  total_gross_weight_kg: string;
  total_chargeable_weight_kg: string;
  total_volume_cbm: string;
  total_packages_count: number;
  status: string;
  financial_status: string;
  currency: string;
  total_estimated_revenue: string;
  total_estimated_cost: string;
  total_actual_revenue: string;
  total_actual_cost: string;
  operational_notes?: string;
  house_shipments?: FreightHouseShipment[];
  containers?: FreightContainer[];
  legs?: FreightTransportLeg[];
  ocean_details?: FreightOceanShipment;
  air_details?: FreightAirShipment;
  road_rail_details?: FreightRoadRailShipment;
  milestones?: FreightMilestone[];
  exceptions?: FreightException[];
  documents?: FreightDocument[];
}

export interface FreightExecutiveMetrics {
  total_jobs: number;
  open_jobs: number;
  active_ocean_teu: number;
  active_air_tonnage: number;
  total_enquiries: number;
  total_quotes: number;
  total_bookings: number;
  total_revenue_usd: number;
  total_profit_usd: number;
  average_margin_pct: number;
  overdue_milestones_count: number;
  active_exceptions_count: number;
}

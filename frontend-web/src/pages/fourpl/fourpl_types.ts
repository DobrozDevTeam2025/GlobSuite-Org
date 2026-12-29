export type FourplPartnerType = 
  | 'CLIENT_4PL'
  | 'PROVIDER_3PL'
  | 'OCEAN_CARRIER'
  | 'AIR_CARRIER'
  | 'ROAD_HAULIER'
  | 'RAIL_OPERATOR'
  | 'CUSTOMS_BROKER'
  | 'WAREHOUSE_PARTNER'
  | 'LAST_MILE_COURIER';

export type FourplServiceType = '4PL_ORCHESTRATION' | '3PL_EXECUTION';

export type FourplTransportMode = 'MULTIMODAL' | 'OCEAN' | 'AIR' | 'ROAD' | 'RAIL' | 'COURIER';

export type FourplShipmentStatus = 
  | 'PLANNED'
  | 'DISPATCHED'
  | 'ORIGIN_HANDLING'
  | 'CUSTOMS_EXPORT'
  | 'IN_TRANSIT'
  | 'DESTINATION_HANDLING'
  | 'CUSTOMS_IMPORT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'FINANCIALLY_CLOSED'
  | 'EXCEPTION_HOLD'
  | 'CANCELLED';

export interface FourplPartner {
  id: number;
  partner_code: string;
  company_name: string;
  partner_type: FourplPartnerType;
  contact_name?: string;
  email?: string;
  phone?: string;
  country: string;
  city: string;
  address?: string;
  service_score: number;
  credit_limit: string;
  payment_terms_days: number;
  is_active: boolean;
}

export interface FourplCargoItem {
  id: number;
  shipment: number;
  package_description: string;
  piece_count: number;
  package_type: string;
  length_cm: string;
  width_cm: string;
  height_cm: string;
  gross_weight_kg: string;
  volume_cbm: string;
  marks_and_numbers?: string;
}

export interface FourplShipmentLeg {
  id: number;
  shipment: number;
  leg_sequence: number;
  leg_type: string;
  transport_mode: string;
  assigned_provider: number;
  provider_name?: string;
  origin_point: string;
  destination_point: string;
  planned_departure: string;
  actual_departure?: string | null;
  planned_arrival: string;
  actual_arrival?: string | null;
  provider_contract_reference?: string;
  agreed_leg_cost_usd: string;
  actual_leg_cost_usd: string;
  handover_status: 'NOT_STARTED' | 'READY_FOR_HANDOVER' | 'IN_PROGRESS' | 'HANDED_OVER' | 'EXCEPTION';
  handover_signoff_by?: string;
}

export interface FourplMilestone {
  id: number;
  shipment: number;
  leg?: number;
  milestone_code: string;
  milestone_name: string;
  planned_at: string;
  estimated_at?: string;
  actual_at?: string;
  location_name: string;
  is_completed: boolean;
  responsible_provider: string;
}

export interface FourplControlTowerEvent {
  id: number;
  shipment: number;
  shipment_number?: string;
  leg?: number;
  event_type: string;
  event_title: string;
  location: string;
  severity: 'INFO' | 'LOW_RISK' | 'MEDIUM_RISK' | 'CRITICAL_EXCEPTION';
  is_delay_risk: boolean;
  predicted_delay_hours: string;
  escalation_level: number;
  resolution_notes?: string;
  is_resolved: boolean;
  recorded_at: string;
}

export interface FourplException {
  id: number;
  exception_code: string;
  shipment: number;
  shipment_number?: string;
  leg?: number;
  exception_type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  root_cause?: string;
  corrective_preventive_action?: string;
  owner: string;
  is_resolved: boolean;
  resolved_at?: string;
  created_at: string;
}

export interface FourplShipment {
  id: number;
  shipment_number: string;
  service_type: FourplServiceType;
  customer: number;
  customer_name?: string;
  consignee?: number;
  consignee_name?: string;
  mode: FourplTransportMode;
  origin_country: string;
  origin_location: string;
  destination_country: string;
  destination_location: string;
  cargo_ready_date: string;
  target_delivery_date: string;
  incoterms: string;
  commodity_summary: string;
  hs_code?: string;
  total_packages: number;
  total_gross_weight_kg: string;
  total_volume_cbm: string;
  is_temperature_controlled: boolean;
  target_temperature_c?: string;
  is_dangerous_goods: boolean;
  status: FourplShipmentStatus;
  is_at_risk: boolean;
  risk_reason?: string;
  budgeted_cost_usd: string;
  actual_cost_usd: string;
  client_billed_usd: string;
  net_margin_usd: string;
  created_at: string;
  cargo_items?: FourplCargoItem[];
  legs?: FourplShipmentLeg[];
  milestones?: FourplMilestone[];
  control_tower_events?: FourplControlTowerEvent[];
  exceptions?: FourplException[];
}

export interface FourplOrchestrationPlan {
  id: number;
  shipment: number;
  shipment_number?: string;
  plan_code: string;
  strategy: 'LOWEST_COST' | 'FASTEST_TRANSIT' | 'HIGHEST_SLA' | 'GREEN_LOGISTICS' | 'BALANCED';
  total_legs_count: number;
  planned_transit_days: number;
  budgeted_cost_usd: string;
  predicted_carbon_kg_co2: string;
  status: 'DRAFT' | 'APPROVED' | 'ACTIVE' | 'COMPLETED';
  approved_by: string;
  created_at: string;
}

export interface FourplProviderAllocation {
  id: number;
  leg: number;
  candidate_provider: number;
  candidate_provider_name?: string;
  quoted_cost_usd: string;
  estimated_transit_hours: number;
  service_score: string;
  is_selected: boolean;
  selection_reason: string;
}

export interface FourplProviderScorecard {
  id: number;
  provider: number;
  provider_name?: string;
  partner_type?: string;
  evaluation_period: string;
  total_legs_executed: number;
  on_time_pickup_pct: string;
  on_time_delivery_pct: string;
  claims_ratio_pct: string;
  sla_compliance_score: string;
  carbon_rating: string;
  overall_grade: string;
}

export interface FourplProcurementBid {
  id: number;
  rfq: number;
  provider: number;
  provider_name?: string;
  bid_unit_rate_usd: string;
  estimated_transit_days: number;
  free_time_days: number;
  is_awarded: boolean;
}

export interface FourplProcurementRfq {
  id: number;
  rfq_number: string;
  title: string;
  origin_region: string;
  destination_region: string;
  transport_mode: string;
  target_volume_teu: string;
  validity_start: string;
  validity_end: string;
  budget_ceiling_usd: string;
  status: string;
  bids?: FourplProcurementBid[];
}

export interface FourplWarehouseOrder {
  id: number;
  order_number: string;
  shipment: number;
  shipment_number?: string;
  warehouse_partner: number;
  warehouse_partner_name?: string;
  order_type: 'INBOUND_ASN' | 'OUTBOUND_FULFILLMENT' | 'CROSS_DOCK';
  sku_lines_count: number;
  total_units_count: number;
  scheduled_date: string;
  status: string;
}

export interface FourplInventorySnapshot {
  id: number;
  warehouse_partner: number;
  warehouse_partner_name?: string;
  sku_code: string;
  sku_name: string;
  lot_batch_number?: string;
  owner_client: number;
  owner_client_name?: string;
  quantity_on_hand: number;
  quantity_allocated: number;
  bin_location: string;
}

export interface FourplTransportOrder {
  id: number;
  transport_order_number: string;
  leg: number;
  transporter: number;
  transporter_name?: string;
  vehicle_plate?: string;
  driver_name?: string;
  driver_phone?: string;
  dispatch_status: string;
}

export interface FourplDeliveryPod {
  id: number;
  shipment: number;
  shipment_number?: string;
  recipient_name: string;
  recipient_otp?: string;
  signature_url?: string;
  photo_url?: string;
  delivered_at: string;
  delivery_lat: string;
  delivery_lng: string;
  delivery_status: string;
  remarks?: string;
}

export interface FourplInvoice {
  id: number;
  invoice_number: string;
  shipment: number;
  shipment_number?: string;
  partner: number;
  partner_name?: string;
  invoice_type: 'CLIENT_INVOICE' | 'MANAGEMENT_FEE' | 'GAINSHARE' | 'VENDOR_BILL';
  invoice_date: string;
  due_date: string;
  currency: string;
  total_amount: string;
  paid_amount: string;
  payment_status: string;
}

export interface FourplCostSettlement {
  id: number;
  shipment: number;
  shipment_number?: string;
  budgeted_cost_usd: string;
  actual_provider_cost_usd: string;
  procurement_savings_usd: string;
  fourpl_management_fee_usd: string;
  fourpl_gainshare_usd: string;
  total_client_billed_usd: string;
  net_4pl_margin_usd: string;
  settlement_status: string;
}

export interface FourplClaim {
  id: number;
  claim_number: string;
  shipment: number;
  shipment_number?: string;
  claimant: number;
  claimant_name?: string;
  responsible_provider: number;
  responsible_provider_name?: string;
  claim_type: string;
  claimed_amount_usd: string;
  settled_amount_usd: string;
  surveyor_report?: string;
  status: string;
}

export interface FourplExecutiveMetrics {
  overview: {
    total_shipments: number;
    fourpl_orchestrated: number;
    threepl_execution: number;
    in_transit: number;
    delivered: number;
    at_risk: number;
    active_partners: number;
    average_sla_score: number;
    open_exceptions: number;
    open_rfqs: number;
    active_claims: number;
  };
  financials: {
    benchmark_spend: number;
    actual_3pl_spend: number;
    procurement_savings: number;
    fourpl_management_fee: number;
    fourpl_gainshare: number;
    total_client_billed: number;
    net_4pl_margin: number;
  };
  recent_control_tower_events: FourplControlTowerEvent[];
  top_scorecards: FourplProviderScorecard[];
}

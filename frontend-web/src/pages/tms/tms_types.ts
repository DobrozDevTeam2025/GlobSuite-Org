export type TmsTransportMode = 
  | 'ROAD_FTL' 
  | 'ROAD_LTL' 
  | 'OCEAN_FCL' 
  | 'OCEAN_LCL' 
  | 'AIR_FREIGHT' 
  | 'MULTIMODAL';

export type TmsShipmentStatus = 
  | 'ENQUIRY_RECEIVED'
  | 'QUOTATION_PENDING'
  | 'QUOTATION_APPROVED'
  | 'BOOKING_CONFIRMED'
  | 'SHIPMENT_CREATED'
  | 'TRANSPORT_PLANNED'
  | 'CARRIER_ALLOCATED'
  | 'PICKUP_SCHEDULED'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'CUSTOMS_INSPECTION'
  | 'CUSTOMS_CLEARED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'POD_VERIFIED'
  | 'CUSTOMER_INVOICED'
  | 'VENDOR_SETTLED'
  | 'PROFITABILITY_CLOSED';

export interface TmsCustomer {
  id: number;
  uuid: string;
  code: string;
  name: string;
  contact_person: string;
  email: string;
  phone: string;
  tax_id: string;
  billing_address: string;
  credit_limit: string;
  currency: string;
  is_active: boolean;
}

export interface TmsCarrier {
  id: number;
  code: string;
  name: string;
  carrier_type: string;
  contact_name: string;
  phone: string;
  email: string;
  rating: string;
  contract_ref: string;
  is_active: boolean;
}

export interface TmsVehicle {
  id: number;
  plate_number: string;
  vehicle_type: string;
  capacity_weight_kg: string;
  capacity_volume_cbm: string;
  carrier: number;
  carrier_name?: string;
  current_location: string;
  status: string;
}

export interface TmsDriver {
  id: number;
  driver_code: string;
  full_name: string;
  phone: string;
  license_number: string;
  carrier: number;
  carrier_name?: string;
  status: string;
}

export interface TmsShipmentListItem {
  id: number;
  uuid: string;
  shipment_number: string;
  waybill_number: string;
  transport_mode: TmsTransportMode;
  status: TmsShipmentStatus;
  priority: string;
  customer: number;
  customer_name: string;
  shipper_name: string;
  consignee_name: string;
  origin_hub: string;
  origin_country: string;
  destination_hub: string;
  destination_country: string;
  package_count: number;
  package_type: string;
  gross_weight_kg: string;
  volume_cbm: string;
  currency: string;
  incoterm: string;
  etd: string | null;
  eta: string | null;
  assigned_carrier: number | null;
  carrier_name: string | null;
  assigned_vehicle: number | null;
  vehicle_plate: string | null;
  assigned_driver: number | null;
  driver_name: string | null;
  has_pod: boolean;
  profit_margin: number | null;
  created_at: string;
}

export interface TmsTrackingEvent {
  id: number;
  milestone_code: string;
  milestone_name: string;
  location: string;
  latitude?: string;
  longitude?: string;
  event_time: string;
  description: string;
  source: string;
  operator_name?: string;
}

export interface TmsStatusHistory {
  id: number;
  previous_status: string;
  new_status: string;
  trigger_action: string;
  remarks: string;
  user_name?: string;
  created_at: string;
}

export interface TmsCustomsDeclaration {
  id: number;
  shipment?: number;
  shipment_number?: string;
  declaration_number: string;
  declaration_type: string;
  customs_office: string;
  bl_awb_number: string;
  hs_code_summary: string;
  assessable_value: string;
  customs_duty_amount: string;
  vat_tax_amount: string;
  currency: string;
  submission_date: string;
  clearance_date?: string;
  status: string;
  customs_remarks?: string;
  cleared_by_officer?: string;
}

export interface TmsPodRecord {
  id: number;
  pod_number: string;
  delivered_to_name: string;
  delivery_datetime: string;
  cargo_condition: string;
  remarks: string;
  verification_status: string;
  verified_by_name?: string;
  verified_at?: string;
}

export interface TmsProfitability {
  id: number;
  total_revenue: string;
  carrier_direct_cost: string;
  customs_clearance_cost: string;
  handling_terminal_cost: string;
  other_expenses: string;
  total_direct_costs: string;
  gross_profit: string;
  gross_margin_percentage: string;
  net_profit: string;
  financial_status: string;
  last_recalculated_at: string;
}

export interface TmsCustomerInvoice {
  id: number;
  invoice_number: string;
  customer_name: string;
  issue_date: string;
  due_date: string;
  grand_total: string;
  paid_amount: string;
  payment_status: string;
  currency: string;
}

export interface TmsVendorBill {
  id: number;
  bill_number: string;
  carrier_name: string;
  bill_date: string;
  due_date: string;
  total_bill_amount: string;
  payment_status: string;
  currency: string;
}

export interface TmsShipmentDetail extends TmsShipmentListItem {
  shipper_address: string;
  consignee_address: string;
  chargeable_weight_kg: string;
  declared_value: string;
  is_temperature_controlled: boolean;
  target_temp_celsius?: string;
  current_location: string;
  legs: any[];
  tracking_events: TmsTrackingEvent[];
  status_history: TmsStatusHistory[];
  customs_declarations: TmsCustomsDeclaration[];
  pod_record?: TmsPodRecord;
  invoices: TmsCustomerInvoice[];
  vendor_bills: TmsVendorBill[];
  profitability?: TmsProfitability;
}

export interface TmsExecutiveMetrics {
  total_shipments: number;
  in_transit_count: number;
  delivered_count: number;
  exceptions_count: number;
  total_revenue_usd: number;
  total_direct_cost_usd: number;
  gross_profit_usd: number;
  avg_margin_pct: number;
  fleet_utilization_pct: number;
  on_time_delivery_rate_pct: number;
}

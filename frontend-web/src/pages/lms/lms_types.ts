export interface LmsBranch {
  id: number;
  code: string;
  name: string;
  country_iso: string;
  city: string;
  timezone_name: string;
  default_currency: string;
}

export interface LmsLocation {
  id: number;
  unlocode: string;
  name: string;
  location_type: string;
  country_iso: string;
  city: string;
  timezone_name: string;
}

export interface LmsCustomer {
  id: number;
  branch: number | null;
  branch_name?: string;
  customer_code: string;
  name: string;
  country_iso: string;
  kyc_status: string;
  credit_limit_usd: string;
  current_exposure_usd: string;
  credit_override_approved: boolean;
  sla_tier: string;
}

export interface LmsPartner {
  id: number;
  partner_code: string;
  name: string;
  partner_role: string;
  country_iso: string;
  contact_email: string;
  on_time_score_pct: string;
}

export interface LmsOrder {
  id: number;
  order_number: string;
  customer: number;
  customer_name?: string;
  origin_location: number;
  destination_location: number;
  origin_code?: string;
  destination_code?: string;
  branch_name?: string;
  order_type: string;
  incoterm: string;
  mode_mix: string;
  status: string;
  version: number;
  promised_delivery_utc: string | null;
  current_eta_utc: string | null;
  eta_source: string;
  total_weight_kg: string;
  declared_value_usd: string;
  is_high_value: boolean;
  high_value_approved: boolean;
  credit_check_passed: boolean;
  plans?: any[];
  milestones?: any[];
  status_history?: any[];
}

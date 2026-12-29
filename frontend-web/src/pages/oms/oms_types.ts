export interface OmsLegalEntity {
  id: number;
  code: string;
  name: string;
  country_iso: string;
  default_currency: string;
  timezone_name: string;
}

export interface OmsBranch {
  id: number;
  code: string;
  name: string;
  country_iso: string;
  warehouse_code?: string;
}

export interface OmsCustomer {
  id: number;
  customer_code: string;
  name: string;
  segment: string;
  country_iso: string;
  currency: string;
  credit_limit_usd: string;
  current_exposure_usd: string;
  account_status: string;
}

export interface OmsProduct {
  id: number;
  sku_code: string;
  name: string;
  uom: string;
  hs_code: string;
  list_price: string;
  cost_floor: string;
  is_export_controlled: boolean;
}

export interface OmsSalesOrder {
  id: number;
  order_number: string;
  customer: number;
  customer_name?: string;
  legal_entity: number;
  legal_entity_code?: string;
  branch_code?: string;
  order_type: string;
  channel: string;
  header_status: string;
  fulfilment_status: string;
  shipment_status: string;
  currency: string;
  incoterm: string;
  total_amount_usd: string;
  credit_hold: boolean;
  pricing_hold: boolean;
  compliance_hold: boolean;
  revision_number: number;
  lines?: any[];
  approvals?: any[];
  status_history?: any[];
}

export interface ScmPlant {
  id: number;
  code: string;
  name: string;
  country_iso: string;
  city: string;
  warehouse_code?: string;
}

export interface ScmProductSku {
  id: number;
  sku_code: string;
  name: string;
  category: string;
  uom: string;
  moq: number;
  pack_multiple: number;
  lead_time_days: number;
  safety_stock_qty: number;
  standard_cost_usd: string;
  supplier_name?: string;
}

export interface ScmSupplier {
  id: number;
  supplier_code: string;
  name: string;
  category: string;
  country_iso: string;
  status: string;
  esg_score: string;
  risk_score: string;
  bank_change_pending_approval: boolean;
}

export interface ScmForecast {
  id: number;
  forecast_code: string;
  sku_code?: string;
  sku_name?: string;
  period_label: string;
  historical_actual_qty: string;
  statistical_baseline_qty: string;
  consensus_qty: string;
  mape_pct: string;
  bias_pct: string;
  current_version: number;
  is_locked: boolean;
}

export interface ScmPurchaseOrder {
  id: number;
  po_number: string;
  supplier_name?: string;
  plant_code?: string;
  currency: string;
  total_amount: string;
  status: string;
  asn_reference: string;
}

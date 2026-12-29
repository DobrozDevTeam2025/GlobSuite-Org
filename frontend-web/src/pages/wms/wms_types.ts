export interface WmsWarehouse {
  id: number;
  code: string;
  name: string;
  warehouse_type: string;
  address: string;
  city: string;
  country: string;
  postal_code: string;
  total_area_sqm: string;
  capacity_pallet_positions: number;
  is_bonded: boolean;
  is_temperature_controlled: boolean;
  is_active: boolean;
}

export interface WmsZone {
  id: number;
  warehouse: number;
  warehouse_name?: string;
  code: string;
  name: string;
  zone_type: string;
  temperature_class: string;
  is_active: boolean;
}

export interface WmsBin {
  id: number;
  warehouse: number;
  warehouse_code?: string;
  zone: number;
  zone_code?: string;
  bin_code: string;
  aisle: string;
  rack: string;
  shelf: string;
  bin_tier: string;
  max_weight_kg: string;
  max_volume_cbm: string;
  is_occupied: boolean;
  is_blocked: boolean;
  putaway_sequence: number;
  pick_sequence: number;
}

export interface WmsItem {
  id: number;
  sku_code: string;
  name: string;
  client_owner_name: string;
  barcode_gtin: string;
  category: string;
  uom: string;
  weight_kg: string;
  volume_cbm: string;
  storage_class: string;
  is_perishable: boolean;
  shelf_life_days: number;
  is_active: boolean;
}

export interface WmsLpn {
  id: number;
  warehouse: number;
  lpn_code: string;
  lpn_type: string;
  current_bin?: number;
  bin_code?: string;
  status: string;
  total_weight_kg: string;
}

export interface WmsInventoryBalance {
  id: number;
  warehouse: number;
  zone: number;
  zone_code?: string;
  bin: number;
  bin_code?: string;
  lpn?: number;
  lpn_code?: string;
  item: number;
  sku_code?: string;
  item_name?: string;
  client_owner_name?: string;
  lot_number: string;
  serial_number: string;
  expiry_date?: string;
  quantity_on_hand: number;
  quantity_allocated: number;
  quantity_available: number;
  stock_status: string;
}

export interface WmsInventoryLedger {
  id: number;
  warehouse: number;
  item: number;
  sku_code?: string;
  bin_source?: number;
  source_bin_code?: string;
  bin_destination?: number;
  dest_bin_code?: string;
  lpn: string;
  lot_number: string;
  transaction_type: string;
  quantity: number;
  reference_doc_type: string;
  reference_doc_number: string;
  operator_name?: string;
  timestamp: string;
}

export interface WmsDock {
  id: number;
  warehouse: number;
  warehouse_code?: string;
  dock_number: string;
  dock_type: string;
  status: string;
}

export interface WmsAsnLine {
  id: number;
  item: number;
  sku_code?: string;
  item_name?: string;
  expected_quantity: number;
  received_quantity: number;
  lot_number?: string;
  expiry_date?: string;
}

export interface WmsAsn {
  id: number;
  asn_number: string;
  po_number: string;
  warehouse: number;
  warehouse_name?: string;
  client_owner_name: string;
  supplier_name: string;
  carrier_name: string;
  expected_delivery_date: string;
  actual_arrival_date?: string;
  assigned_dock?: number;
  dock_number?: string;
  status: string;
  lines: WmsAsnLine[];
}

export interface WmsReceiptLine {
  id: number;
  item: number;
  sku_code?: string;
  item_name?: string;
  quantity_received: number;
  quantity_damaged: number;
  lot_number: string;
  cargo_condition: string;
  destination_bin_code?: string;
}

export interface WmsReceipt {
  id: number;
  receipt_number: string;
  warehouse: number;
  warehouse_name?: string;
  dock?: number;
  dock_number?: string;
  vehicle_plate: string;
  driver_name: string;
  seal_number: string;
  status: string;
  receiving_start: string;
  receiving_end?: string;
  lines: WmsReceiptLine[];
}

export interface WmsOrderLine {
  id: number;
  item: number;
  sku_code?: string;
  item_name?: string;
  ordered_quantity: number;
  allocated_quantity: number;
  picked_quantity: number;
}

export interface WmsOrder {
  id: number;
  order_number: string;
  order_type: string;
  warehouse: number;
  warehouse_name?: string;
  customer_name: string;
  ship_to_address: string;
  carrier_name: string;
  requested_ship_date: string;
  actual_dispatch_date?: string;
  priority: string;
  status: string;
  total_lines: number;
  total_units: number;
  lines: WmsOrderLine[];
}

export interface WmsTask {
  id: number;
  task_number: string;
  task_type: string;
  status: string;
  warehouse: number;
  source_bin?: number;
  source_bin_code?: string;
  dest_bin?: number;
  dest_bin_code?: string;
  item: number;
  sku_code?: string;
  item_name?: string;
  lpn?: number;
  lot_number?: string;
  quantity_requested: number;
  quantity_confirmed: number;
  assigned_username?: string;
}

export interface WmsCountPlan {
  id: number;
  count_number: string;
  count_type: string;
  status: string;
  warehouse: number;
  warehouse_name?: string;
  assigned_to?: string;
  total_locations: number;
  variance_count: number;
  lines?: any[];
}

export interface WmsInventoryHold {
  id: number;
  hold_number: string;
  warehouse: number;
  item: number;
  sku_code?: string;
  bin: number;
  bin_code?: string;
  lot_number: string;
  hold_type: string;
  reason: string;
  status: string;
}

export interface WmsBillingActivity {
  id: number;
  activity_number: string;
  warehouse: number;
  warehouse_name?: string;
  client_name: string;
  activity_type: string;
  quantity: string;
  unit_rate: string;
  total_amount: string;
  currency: string;
  billing_status: string;
}

export interface WmsExecutiveMetrics {
  total_warehouses: number;
  total_skus: number;
  total_units_on_hand: number;
  total_units_available: number;
  active_inventory_holds: number;
  space_utilization_pct: number;
  pending_tasks_count: number;
  active_inbound_asns: number;
  active_outbound_orders: number;
  dock_doors_occupied: number;
  inventory_accuracy_pct: number;
  dock_to_stock_hours: number;
  on_time_dispatch_pct: number;
  resolved_role?: string;
  warehouses_count?: number;
  total_bins?: number;
  occupied_bins?: number;
  total_on_hand?: number;
  total_allocated?: number;
  total_available?: number;
  active_holds?: number;
  pending_asns?: number;
  active_orders?: number;
  dispatched_orders?: number;
  open_tasks?: number;
  completed_tasks?: number;
  open_rmas?: number;
  qc_inspections_count?: number;
  total_3pl_revenue?: number;
  sample_data_notice?: string;
}


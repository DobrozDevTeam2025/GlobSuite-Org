/**
 * GlobSuite Batch & Serial Number Tracking System (bsnt)
 * TypeScript Interfaces & Domain Contracts
 */

export type BsntTrackingMode = 'none' | 'batch' | 'serial' | 'batch_serial' | 'expiry_controlled';
export type BsntUniquenessScope = 'tenant_product' | 'tenant_global' | 'manufacturer_product' | 'global_gtin';
export type BsntAllocationStrategy = 'FIFO' | 'FEFO' | 'LIFO' | 'CUSTOMER_LOT';

export type BsntBatchStatus =
  | 'draft'
  | 'registered'
  | 'awaiting_inspection'
  | 'quarantined'
  | 'released'
  | 'restricted'
  | 'recalled'
  | 'exhausted'
  | 'expired'
  | 'closed';

export type BsntSerialLifecycleStatus =
  | 'expected'
  | 'received'
  | 'in_stock'
  | 'reserved'
  | 'allocated'
  | 'picked'
  | 'packed'
  | 'dispatched'
  | 'in_transit'
  | 'delivered'
  | 'returned'
  | 'under_repair'
  | 'quarantined'
  | 'recalled'
  | 'scrapped'
  | 'lost';

export type BsntQualityStatus =
  | 'pending'
  | 'inspection_required'
  | 'accepted'
  | 'conditional'
  | 'rejected'
  | 'quarantined'
  | 'released';

export type BsntCustomsStatus =
  | 'not_applicable'
  | 'bonded'
  | 'customs_held'
  | 'customs_cleared'
  | 'duty_paid'
  | 'in_transit';

export interface BsntProductTrackingPolicy {
  id: number;
  sku_code: string;
  product_name: string;
  product_category: string;
  uom: string;
  hs_code: string;
  tracking_mode: BsntTrackingMode;
  uniqueness_scope: BsntUniquenessScope;
  allocation_strategy: BsntAllocationStrategy;
  min_remaining_shelf_life_days: number;
  expiry_alert_threshold_days: number;
  serial_prefix: string;
  serial_regex: string;
  serial_length?: number | null;
  check_digit_rule: 'none' | 'mod10_gs1' | 'luhn' | 'mod43';
  batch_format_regex: string;
  allow_batch_split: boolean;
  allow_batch_merge: boolean;
  require_coa_certificate: boolean;
  require_origin_evidence: boolean;
  require_cold_chain_iot: boolean;
  mandatory_fields_json: string[];
  is_active: boolean;
}

export interface BsntBatch {
  id: number;
  internal_batch_id: string;
  manufacturer_batch_code: string;
  supplier_batch_code?: string;
  manufacturer_name: string;
  production_site?: string;
  supplier_name?: string;
  source_document_ref?: string;
  sku_code: string;
  product_name: string;
  country_of_origin: string;
  manufacture_date?: string | null;
  expiry_date?: string | null;
  best_before_date?: string | null;
  retest_date?: string | null;
  uom: string;
  initial_quantity: number;
  on_hand_quantity: number;
  reserved_quantity: number;
  allocated_quantity: number;
  dispatched_quantity: number;
  quarantined_quantity: number;
  available_quantity: number;
  batch_status: BsntBatchStatus;
  quality_status: BsntQualityStatus;
  customs_status: BsntCustomsStatus;
  owner_name?: string;
  current_warehouse?: string;
  current_location_bin?: string;
  is_demo_data: boolean;
  created_at: string;
}

export interface BsntSerialNumber {
  id: number;
  serial_number: string;
  manufacturer_serial?: string;
  internal_serial?: string;
  imei_or_alt_id?: string;
  sku_code: string;
  product_name: string;
  manufacturer_name?: string;
  country_of_origin?: string;
  batch?: number | null;
  batch_internal_id?: string;
  manufacturer_batch_code?: string;
  lifecycle_status: BsntSerialLifecycleStatus;
  quality_status: BsntQualityStatus;
  customs_status: BsntCustomsStatus;
  current_owner?: string;
  current_custodian?: string;
  current_warehouse?: string;
  current_location_bin?: string;
  handling_unit_code?: string;
  container_number?: string;
  shipment_ref?: string;
  manufacture_date?: string | null;
  expiry_date?: string | null;
  warranty_start_date?: string | null;
  warranty_end_date?: string | null;
  warranty_status?: string;
  is_demo_data: boolean;
}

export interface BsntTraceabilityEvent {
  id: number;
  event_id: string;
  idempotency_key: string;
  correlation_id: string;
  batch?: number | null;
  batch_internal_id?: string;
  serial?: number | null;
  serial_number_str?: string;
  event_type: string;
  quantity_delta: number;
  previous_value?: string;
  new_value?: string;
  warehouse_name?: string;
  from_location?: string;
  to_location?: string;
  container_number?: string;
  shipment_ref?: string;
  seal_number?: string;
  source_document?: string;
  actor_name: string;
  device_id?: string;
  server_timestamp: string;
  reason?: string;
  evidence_ref?: string;
  is_offline_sync: boolean;
}

export interface BsntReservationAllocation {
  id: number;
  order_number: string;
  shipment_ref?: string;
  customer_name: string;
  strategy_used: BsntAllocationStrategy;
  batch?: number | null;
  batch_internal_id?: string;
  serial?: number | null;
  serial_number_str?: string;
  allocated_quantity: number;
  status: string;
  selection_reason: string;
  created_at: string;
}

export interface BsntInspection {
  id: number;
  inspection_number: string;
  batch?: number | null;
  batch_internal_id?: string;
  serial?: number | null;
  serial_number_str?: string;
  inspection_plan: string;
  sample_size: number;
  test_summary: string;
  decision: BsntQualityStatus;
  inspector_name: string;
  lab_name?: string;
  inspected_at: string;
  notes?: string;
}

export interface BsntCertificate {
  id: number;
  certificate_number: string;
  certificate_type: 'coa' | 'coo' | 'conformity' | 'calibration' | 'safety_msds' | 'customs_permit';
  batch?: number | null;
  batch_internal_id?: string;
  serial?: number | null;
  serial_number_str?: string;
  issuer_name: string;
  issue_date: string;
  expiry_date?: string | null;
  verification_status: 'verified' | 'pending' | 'expired' | 'revoked';
  hs_code?: string;
  country_of_origin?: string;
}

export interface BsntRecallAffectedUnit {
  id: number;
  batch_internal_id?: string;
  serial_number_str?: string;
  exposure_state: 'on_hand' | 'reserved' | 'in_transit' | 'delivered' | 'returned';
  quantity: number;
  customer_name?: string;
  shipment_ref?: string;
  location_name?: string;
  action_taken: string;
  notification_sent: boolean;
  resolved: boolean;
}

export interface BsntRecallCase {
  id: number;
  recall_number: string;
  title: string;
  classification: 'class_i_critical' | 'class_ii_moderate' | 'class_iii_advisory';
  status: string;
  trigger_type: string;
  target_sku: string;
  target_batch_code?: string;
  reason: string;
  total_affected_units: number;
  recovered_units: number;
  opened_at: string;
  closed_at?: string | null;
  affected_units: BsntRecallAffectedUnit[];
}

export interface BsntReturnRepair {
  id: number;
  rma_number: string;
  return_source: string;
  batch_internal_id?: string;
  serial_number_str?: string;
  original_shipment_ref?: string;
  customer_name: string;
  warranty_claim_eligible: boolean;
  condition_notes: string;
  disposition: string;
  replacement_serial_str?: string;
  removed_component_serial?: string;
  installed_component_serial?: string;
  service_notes?: string;
}

export interface BsntApprovalRequest {
  id: number;
  request_number: string;
  action_type: string;
  target_model: string;
  target_id: string;
  previous_value: string;
  proposed_value: string;
  reason: string;
  evidence_ref?: string;
  requester_name: string;
  approver_name?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface BsntSensorConditionEvent {
  id: number;
  sensor_id: string;
  batch_internal_id?: string;
  container_number?: string;
  metric_type: string;
  reading_value: number;
  threshold_min: number;
  threshold_max: number;
  is_excursion: boolean;
  calibration_valid: boolean;
  recorded_at: string;
  location_name?: string;
}

export interface BsntIdentifierException {
  id: number;
  exception_number: string;
  scanned_value: string;
  category: string;
  expected_sku?: string;
  facility_name: string;
  source_document?: string;
  details: string;
  is_resolved: boolean;
  resolution_notes?: string;
  detected_at: string;
}

export interface BsntDashboardStats {
  total_batches: number;
  released_batches: number;
  expiring_within_30d: number;
  expired_batches: number;
  quarantined_batches: number;
  total_serials: number;
  in_stock_serials: number;
  in_transit_serials: number;
  open_recalls: number;
  open_exceptions: number;
  pending_approvals: number;
  iot_excursions: number;
}

export interface BsntGenealogyTrace {
  batch: {
    id: number;
    internal_batch_id: string;
    manufacturer_batch_code: string;
    sku_code: string;
    product_name: string;
    status: string;
    quality_status: string;
    customs_status: string;
    on_hand_quantity: number;
  };
  backward_lineage: Array<{
    relation: string;
    parent_batch_id: number;
    parent_internal_id: string;
    child_internal_id: string;
    quantity: number;
    manufacturer: string;
    origin: string;
  }>;
  forward_lineage: Array<{
    relation: string;
    parent_internal_id: string;
    child_batch_id: number;
    child_internal_id: string;
    quantity: number;
    status: string;
    warehouse: string;
  }>;
  downstream_serials: Array<Record<string, any>>;
  event_timeline: Array<Record<string, any>>;
}

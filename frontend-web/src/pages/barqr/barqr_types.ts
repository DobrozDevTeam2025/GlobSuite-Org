/**
 * GlobSuite Barcode & QR Code Management (barqr)
 * TypeScript Type Definitions
 */

export type BarcodeSymbologyCode =
  | 'code128'
  | 'gs1_128'
  | 'sscc18'
  | 'qr_code'
  | 'datamatrix'
  | 'code39'
  | 'ean13'
  | 'pdf417';

export type IdentifierObjectType =
  | 'item_sku'
  | 'outer_carton'
  | 'pallet'
  | 'container'
  | 'location_bin'
  | 'equipment_asset'
  | 'shipment_waybill'
  | 'handling_unit';

export type IdentifierLifecycleStatus =
  | 'generated'
  | 'assigned'
  | 'printed'
  | 'active'
  | 'quarantined'
  | 'retired'
  | 'revoked';

export type PrintJobStatus =
  | 'queued'
  | 'spooling'
  | 'printing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type ScanEventType =
  | 'inbound_receiving'
  | 'dock_intake'
  | 'putaway'
  | 'wave_picking'
  | 'packing_consolidation'
  | 'pallet_aggregation'
  | 'container_stuffing'
  | 'dock_outbound_loading'
  | 'cross_dock_routing'
  | 'transit_checkpoint'
  | 'delivery_epod'
  | 'inventory_cycle_count'
  | 'damage_flag'
  | 'quarantine_entry';

export type ScanInputMethod =
  | 'camera_mobile'
  | 'laser_handheld'
  | 'fixed_industrial'
  | 'wearable_ring'
  | 'rfid_tunnel'
  | 'manual_entry';

export type ScanResultStatus =
  | 'valid'
  | 'warning_duplicate'
  | 'error_invalid'
  | 'error_mismatch'
  | 'quarantined';

export type ExceptionCategory =
  | 'unknown_identifier'
  | 'duplicate_scan'
  | 'unauthorized_location'
  | 'workflow_mismatch'
  | 'unreadable_damaged'
  | 'quarantine_locked'
  | 'checksum_failure';

export type ExceptionResolution =
  | 'pending'
  | 'investigating'
  | 'relabelled'
  | 'overridden_authorised'
  | 'rejected'
  | 'voided';

export interface BarqrScheme {
  id: string;
  name: string;
  symbology_code: BarcodeSymbologyCode;
  is_2d: boolean;
  gs1_standard: boolean;
  char_capacity: number;
  error_correction_level?: string;
  supported_printers?: string[];
  is_active: boolean;
  description?: string;
}

export interface BarqrNumberingProfile {
  id: string;
  name: string;
  code: string;
  symbology: BarcodeSymbologyCode;
  object_type: IdentifierObjectType;
  prefix: string;
  suffix?: string;
  gs1_application_identifier?: string;
  extension_digit?: number;
  company_prefix?: string;
  serial_length: number;
  current_sequence: number;
  check_digit_type: 'none' | 'mod10_gs1' | 'mod43' | 'custom';
  is_active: boolean;
  description?: string;
}

export interface BarqrIdentifier {
  id: string;
  identifier_value: string;
  encoded_data: string;
  object_type: IdentifierObjectType;
  reference_id?: string;
  reference_title?: string;
  scheme: string;
  scheme_name?: string;
  symbology_code?: BarcodeSymbologyCode;
  profile?: string;
  profile_name?: string;
  gs1_ai?: string;
  check_digit?: string;
  status: IdentifierLifecycleStatus;
  print_count: number;
  last_scanned_at?: string;
  last_location?: string;
  quarantine_reason?: string;
  payload_json?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface BarqrLabelTemplate {
  id: string;
  name: string;
  template_type: string;
  width_mm: number;
  height_mm: number;
  dpi: number;
  printer_language: 'zpl' | 'epl' | 'esc_pos' | 'pdf_raster' | 'svg';
  template_version: string;
  zpl_raw_template?: string;
  is_active: boolean;
  preview_svg?: string;
}

export interface BarqrPrintJob {
  id: string;
  job_number: string;
  template: string;
  template_name?: string;
  identifier?: string;
  identifier_value?: string;
  target_printer: string;
  printer_ip?: string;
  copies: number;
  is_reprint: boolean;
  reprint_reason?: string;
  status: PrintJobStatus;
  queued_at: string;
  completed_at?: string;
  error_message?: string;
  operator_name?: string;
}

export interface BarqrScanEvent {
  id: string;
  event_number: string;
  scanned_raw_value: string;
  identifier?: string;
  identifier_value?: string;
  event_type: ScanEventType;
  workflow_task_id?: string;
  facility_name: string;
  location_bin?: string;
  scan_input_method: ScanInputMethod;
  scan_result: ScanResultStatus;
  validation_message: string;
  is_offline_sync: boolean;
  client_timestamp: string;
  server_timestamp: string;
  idempotency_key: string;
  operator_name?: string;
  device_serial?: string;
}

export interface BarqrHandlingUnitRelation {
  id: string;
  parent_identifier: string;
  parent_value?: string;
  parent_type?: string;
  child_identifier: string;
  child_value?: string;
  child_type?: string;
  relation_type: 'item_in_carton' | 'carton_on_pallet' | 'pallet_in_container' | 'container_on_chassis';
  quantity: number;
  is_aggregated: boolean;
  aggregated_at: string;
  deaggregated_at?: string;
  operator_name?: string;
}

export interface BarqrExceptionCase {
  id: string;
  case_number: string;
  scan_event?: string;
  scanned_value: string;
  category: ExceptionCategory;
  severity: 'low' | 'medium' | 'high' | 'critical';
  facility_name: string;
  resolution_status: ExceptionResolution;
  resolution_notes?: string;
  quarantine_bin?: string;
  detected_at: string;
  resolved_at?: string;
  assigned_to_name?: string;
}

export interface BarqrDevice {
  id: string;
  device_serial: string;
  model_name: string;
  device_type: 'zebra_touch' | 'honeywell_scanner' | 'datalogic_memor' | 'ipad_kiosk' | 'fixed_conveyor' | 'wearable_ring';
  facility_name: string;
  assigned_station?: string;
  battery_level?: number;
  firmware_version?: string;
  last_ping_at?: string;
  is_online: boolean;
  is_active: boolean;
}

export interface BarqrPublicVerification {
  id: string;
  verification_token: string;
  identifier_value: string;
  public_title: string;
  origin_facility: string;
  current_status: string;
  is_tamper_flagged: boolean;
  total_public_scans: number;
  last_public_scan_at?: string;
  qr_landing_url?: string;
}

export interface BarqrMetrics {
  total_identifiers: number;
  active_identifiers: number;
  today_scans: number;
  valid_scan_rate: number;
  open_exceptions: number;
  active_print_jobs: number;
  registered_devices: number;
  online_devices: number;
  scans_by_hour: { hour: string; count: number }[];
  symbology_breakdown: { symbology: string; count: number; percentage: number }[];
}

export interface BarqrScanRequest {
  scanned_raw_value: string;
  event_type: ScanEventType;
  facility_name: string;
  location_bin?: string;
  scan_input_method?: ScanInputMethod;
  workflow_task_id?: string;
  device_serial?: string;
  client_timestamp?: string;
}

export interface BarqrGenerateIdentifierRequest {
  profile_id?: string;
  object_type: IdentifierObjectType;
  symbology_code: BarcodeSymbologyCode;
  reference_id?: string;
  reference_title?: string;
  batch_count?: number;
  facility?: string;
}

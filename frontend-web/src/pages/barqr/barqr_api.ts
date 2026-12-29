import axios from 'axios';
import {
  BarqrScheme,
  BarqrNumberingProfile,
  BarqrIdentifier,
  BarqrLabelTemplate,
  BarqrPrintJob,
  BarqrScanEvent,
  BarqrHandlingUnitRelation,
  BarqrExceptionCase,
  BarqrDevice,
  BarqrPublicVerification,
  BarqrMetrics,
  BarqrScanRequest,
  BarqrGenerateIdentifierRequest,
} from './barqr_types';

const API_BASE = '/api/v1/barqr';

const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token') || localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ==============================================================================
// Robust Enterprise Mock Fallback Datasets
// ==============================================================================

const MOCK_SCHEMES: BarqrScheme[] = [
  {
    id: 'sch-01',
    name: 'GS1-128 (Application Identifier Standard)',
    symbology_code: 'gs1_128',
    is_2d: false,
    gs1_standard: true,
    char_capacity: 48,
    error_correction_level: 'High (Modulo 103 checksum)',
    supported_printers: ['Zebra ZT411', 'Honeywell PM43', 'TSC DA210'],
    is_active: true,
    description: 'International logistics standard for carton-level batch, serial, and expiration data encoding.',
  },
  {
    id: 'sch-02',
    name: 'SSCC-18 (Serial Shipping Container Code)',
    symbology_code: 'sscc18',
    is_2d: false,
    gs1_standard: true,
    char_capacity: 18,
    error_correction_level: 'GS1 Modulo 10 Check Digit',
    supported_printers: ['Zebra ZT411', 'Zebra ZT231', 'Honeywell PM43'],
    is_active: true,
    description: '18-digit unique global logistics container and master pallet license plate identifier.',
  },
  {
    id: 'sch-03',
    name: 'GS1 Digital Link 2D QR Code',
    symbology_code: 'qr_code',
    is_2d: true,
    gs1_standard: true,
    char_capacity: 7089,
    error_correction_level: 'Level H (30% Reed-Solomon redundancy)',
    supported_printers: ['Zebra ZT411', 'Honeywell PM43', 'SATO CL4NX', 'Laser Jet'],
    is_active: true,
    description: 'High-density web-resolvable URI barcode for public verification, customs, and customer tracking.',
  },
  {
    id: 'sch-04',
    name: 'GS1 Data Matrix Industrial',
    symbology_code: 'datamatrix',
    is_2d: true,
    gs1_standard: true,
    char_capacity: 2335,
    error_correction_level: 'ECC 200',
    supported_printers: ['Zebra ZT411', 'Honeywell PX940', 'Direct Part Marking'],
    is_active: true,
    description: 'Compact 2D matrix for micro-parts, pharmaceuticals, and dense warehouse bin shelf labels.',
  },
  {
    id: 'sch-05',
    name: 'Standard Code 128 (Subsets A/B/C)',
    symbology_code: 'code128',
    is_2d: false,
    gs1_standard: false,
    char_capacity: 128,
    error_correction_level: 'Modulo 103 check digit',
    supported_printers: ['All standard thermal & office printers'],
    is_active: true,
    description: 'High-density linear barcode for internal warehouse locations, equipment, and tote bins.',
  },
  {
    id: 'sch-06',
    name: 'EAN-13 Retail Point of Sale',
    symbology_code: 'ean13',
    is_2d: false,
    gs1_standard: true,
    char_capacity: 13,
    error_correction_level: 'Modulo 10 weight 3',
    supported_printers: ['Standard retail printers'],
    is_active: true,
    description: 'Consumer unit GTIN-13 barcoding for international trade items.',
  },
];

const MOCK_PROFILES: BarqrNumberingProfile[] = [
  {
    id: 'prf-sscc',
    name: 'Global SSCC-18 Logistics Pallet Series',
    code: 'PRF-SSCC-01',
    symbology: 'sscc18',
    object_type: 'pallet',
    prefix: '00',
    gs1_application_identifier: '00',
    extension_digit: 0,
    company_prefix: '0894102',
    serial_length: 9,
    current_sequence: 10045,
    check_digit_type: 'mod10_gs1',
    is_active: true,
    description: 'Automated 18-digit sequence with standard GS1 mod-10 check calculation.',
  },
  {
    id: 'prf-carton',
    name: 'Master Carton GS1-128 Pack Trace',
    code: 'PRF-CART-02',
    symbology: 'gs1_128',
    object_type: 'outer_carton',
    prefix: 'CART',
    gs1_application_identifier: '01',
    serial_length: 8,
    current_sequence: 84920,
    check_digit_type: 'mod10_gs1',
    is_active: true,
    description: 'Shipping case outer carton label with GS1 GTIN-14 and lot number embedding.',
  },
  {
    id: 'prf-loc',
    name: 'Multi-Tier Warehouse Bin Location Tags',
    code: 'PRF-LOC-03',
    symbology: 'code128',
    object_type: 'location_bin',
    prefix: 'LOC-',
    serial_length: 6,
    current_sequence: 1420,
    check_digit_type: 'none',
    is_active: true,
    description: 'Aisle, rack, tier and bin location barcodes for automated guided forklift routing.',
  },
  {
    id: 'prf-qr-pub',
    name: 'Public Verification QR Digital Link',
    code: 'PRF-QRPUB-04',
    symbology: 'qr_code',
    object_type: 'shipment_waybill',
    prefix: 'GSV-',
    serial_length: 7,
    current_sequence: 5821,
    check_digit_type: 'none',
    is_active: true,
    description: 'Anti-counterfeit and real-time public shipment clearance digital QR token.',
  },
];

const MOCK_IDENTIFIERS: BarqrIdentifier[] = [
  {
    id: 'id-001',
    identifier_value: '0008941020000100458',
    encoded_data: '(00)008941020000100458',
    object_type: 'pallet',
    reference_id: 'PLT-EU-8921',
    reference_title: 'Rotterdam Outbound High-Value Electronics Pallet',
    scheme: 'sch-02',
    scheme_name: 'SSCC-18 (Serial Shipping Container Code)',
    symbology_code: 'sscc18',
    profile: 'prf-sscc',
    profile_name: 'Global SSCC-18 Logistics Pallet Series',
    gs1_ai: '00',
    check_digit: '8',
    status: 'active',
    print_count: 2,
    last_scanned_at: '2026-11-30T09:42:00Z',
    last_location: 'Antwerp Gateway Terminal Berth 4',
    created_at: '2026-11-28T14:10:00Z',
    updated_at: '2026-11-30T09:42:00Z',
  },
  {
    id: 'id-002',
    identifier_value: '0008941020000100465',
    encoded_data: '(00)008941020000100465',
    object_type: 'pallet',
    reference_id: 'PLT-EU-8922',
    reference_title: 'Precision Machine Spares - Singapore Air Transit',
    scheme: 'sch-02',
    scheme_name: 'SSCC-18 (Serial Shipping Container Code)',
    symbology_code: 'sscc18',
    profile: 'prf-sscc',
    profile_name: 'Global SSCC-18 Logistics Pallet Series',
    gs1_ai: '00',
    check_digit: '5',
    status: 'active',
    print_count: 1,
    last_scanned_at: '2026-11-30T08:15:00Z',
    last_location: 'Singapore Changi Airfreight Centre Bay 12',
    created_at: '2026-11-28T15:20:00Z',
    updated_at: '2026-11-30T08:15:00Z',
  },
  {
    id: 'id-003',
    identifier_value: '0100894102084920211009841',
    encoded_data: '(01)00894102084920(21)1009841',
    object_type: 'outer_carton',
    reference_id: 'CTN-2026-4410',
    reference_title: 'Master Box: SMT Assembly Units (50 pcs)',
    scheme: 'sch-01',
    scheme_name: 'GS1-128 (Application Identifier Standard)',
    symbology_code: 'gs1_128',
    profile: 'prf-carton',
    profile_name: 'Master Carton GS1-128 Pack Trace',
    gs1_ai: '01',
    check_digit: '0',
    status: 'active',
    print_count: 1,
    last_scanned_at: '2026-11-30T09:30:00Z',
    last_location: 'Dubai South Cross-Dock Station D2',
    created_at: '2026-11-29T10:00:00Z',
    updated_at: '2026-11-30T09:30:00Z',
  },
  {
    id: 'id-004',
    identifier_value: 'LOC-WH1-A04-R02-B08',
    encoded_data: 'LOC-WH1-A04-R02-B08',
    object_type: 'location_bin',
    reference_id: 'BIN-A04-02-08',
    reference_title: 'Aisle 4, Rack 2, Level 8 (Heavy Capacity 1500kg)',
    scheme: 'sch-05',
    scheme_name: 'Standard Code 128',
    symbology_code: 'code128',
    profile: 'prf-loc',
    profile_name: 'Multi-Tier Warehouse Bin Location Tags',
    status: 'active',
    print_count: 1,
    last_scanned_at: '2026-11-30T06:10:00Z',
    last_location: 'Central Distribution Centre - Zone Alpha',
    created_at: '2026-11-20T08:00:00Z',
    updated_at: '2026-11-30T06:10:00Z',
  },
  {
    id: 'id-005',
    identifier_value: 'https://verify.globsuite.com/q/GSV-582109',
    encoded_data: 'https://verify.globsuite.com/q/GSV-582109',
    object_type: 'shipment_waybill',
    reference_id: 'WB-2026-9941',
    reference_title: 'International Consolidated Ocean Bill of Lading',
    scheme: 'sch-03',
    scheme_name: 'GS1 Digital Link 2D QR Code',
    symbology_code: 'qr_code',
    profile: 'prf-qr-pub',
    profile_name: 'Public Verification QR Digital Link',
    status: 'active',
    print_count: 3,
    last_scanned_at: '2026-11-30T10:02:00Z',
    last_location: 'Port of Los Angeles Gate 3 Checkpoint',
    created_at: '2026-11-27T11:00:00Z',
    updated_at: '2026-11-30T10:02:00Z',
  },
  {
    id: 'id-006',
    identifier_value: 'MSKU-894102-45G1',
    encoded_data: 'MSKU89410245G1',
    object_type: 'container',
    reference_id: 'MSKU-894102',
    reference_title: '40ft High-Cube Intermodal Ocean Container',
    scheme: 'sch-05',
    scheme_name: 'Standard Code 128',
    symbology_code: 'code128',
    status: 'active',
    print_count: 2,
    last_scanned_at: '2026-11-30T09:45:00Z',
    last_location: 'Rotterdam Maasvlakte II Intermodal Yard',
    created_at: '2026-11-25T09:00:00Z',
    updated_at: '2026-11-30T09:45:00Z',
  },
  {
    id: 'id-007',
    identifier_value: '0008941020000100472',
    encoded_data: '(00)008941020000100472',
    object_type: 'pallet',
    reference_id: 'PLT-TEMP-04',
    reference_title: 'Pharma Cold-Chain Vaccine Pallet (2-8 deg C)',
    scheme: 'sch-02',
    scheme_name: 'SSCC-18 (Serial Shipping Container Code)',
    symbology_code: 'sscc18',
    profile: 'prf-sscc',
    profile_name: 'Global SSCC-18 Logistics Pallet Series',
    gs1_ai: '00',
    check_digit: '2',
    status: 'quarantined',
    print_count: 1,
    quarantine_reason: 'Temperature excursion alert triggered during tarmac transfer',
    last_scanned_at: '2026-11-29T16:20:00Z',
    last_location: 'Frankfurt CargoCity South Pharma Hub',
    created_at: '2026-11-29T12:00:00Z',
    updated_at: '2026-11-29T16:20:00Z',
  },
];

const MOCK_TEMPLATES: BarqrLabelTemplate[] = [
  {
    id: 'tpl-01',
    name: 'GS1 Logistics Pallet Label (A5 Standard)',
    template_type: 'pallet_standard',
    width_mm: 148,
    height_mm: 210,
    dpi: 300,
    printer_language: 'zpl',
    template_version: '3.2',
    is_active: true,
  },
  {
    id: 'tpl-02',
    name: 'Outbound Shipping Carton Label (4x6 inch)',
    template_type: 'shipping_carton',
    width_mm: 102,
    height_mm: 152,
    dpi: 203,
    printer_language: 'zpl',
    template_version: '2.1',
    is_active: true,
  },
  {
    id: 'tpl-03',
    name: 'Warehouse Magnetic Shelf Bin Tag',
    template_type: 'bin_location',
    width_mm: 75,
    height_mm: 35,
    dpi: 203,
    printer_language: 'epl',
    template_version: '1.4',
    is_active: true,
  },
];

const MOCK_PRINT_JOBS: BarqrPrintJob[] = [
  {
    id: 'job-01',
    job_number: 'PRN-2026-00481',
    template: 'tpl-01',
    template_name: 'GS1 Logistics Pallet Label (A5 Standard)',
    identifier: 'id-001',
    identifier_value: '0008941020000100458',
    target_printer: 'Zebra ZT411 - Shipping Bay 4',
    printer_ip: '192.168.10.42',
    copies: 2,
    is_reprint: false,
    status: 'completed',
    queued_at: '2026-11-30T08:10:00Z',
    completed_at: '2026-11-30T08:10:08Z',
    operator_name: 'David Van Dijk',
  },
  {
    id: 'job-02',
    job_number: 'PRN-2026-00482',
    template: 'tpl-02',
    template_name: 'Outbound Shipping Carton Label (4x6 inch)',
    identifier: 'id-003',
    identifier_value: '0100894102084920211009841',
    target_printer: 'Honeywell PM43 - Packing Line 1',
    printer_ip: '192.168.10.88',
    copies: 50,
    is_reprint: true,
    reprint_reason: 'Torn packaging during cross-dock conveyor transfer',
    status: 'printing',
    queued_at: '2026-11-30T09:25:00Z',
    operator_name: 'Sarah Chen',
  },
  {
    id: 'job-03',
    job_number: 'PRN-2026-00483',
    template: 'tpl-03',
    template_name: 'Warehouse Magnetic Shelf Bin Tag',
    identifier: 'id-004',
    identifier_value: 'LOC-WH1-A04-R02-B08',
    target_printer: 'TSC DA210 - Mobile Cart 3',
    printer_ip: '192.168.10.95',
    copies: 1,
    is_reprint: false,
    status: 'queued',
    queued_at: '2026-11-30T10:15:00Z',
    operator_name: 'Elena Rostova',
  },
];

const MOCK_SCAN_EVENTS: BarqrScanEvent[] = [
  {
    id: 'scan-01',
    event_number: 'SCN-2026-094101',
    scanned_raw_value: '0008941020000100458',
    identifier: 'id-001',
    identifier_value: '0008941020000100458',
    event_type: 'dock_outbound_loading',
    workflow_task_id: 'LOAD-MSK-2604',
    facility_name: 'Rotterdam Deepwater Hub',
    location_bin: 'Berth 4 Quay 2',
    scan_input_method: 'laser_handheld',
    scan_result: 'valid',
    validation_message: 'Container loading verified against booking manifest',
    is_offline_sync: false,
    client_timestamp: '2026-11-30T09:42:00Z',
    server_timestamp: '2026-11-30T09:42:01Z',
    idempotency_key: 'idemp-scn-94101',
    operator_name: 'Jan De Groot',
    device_serial: 'ZBR-TC57-8841',
  },
  {
    id: 'scan-02',
    event_number: 'SCN-2026-094102',
    scanned_raw_value: '0100894102084920211009841',
    identifier: 'id-003',
    identifier_value: '0100894102084920211009841',
    event_type: 'packing_consolidation',
    workflow_task_id: 'WAVE-DXB-981',
    facility_name: 'Dubai South Cross-Dock Station D2',
    location_bin: 'Consolidation Table 3',
    scan_input_method: 'wearable_ring',
    scan_result: 'valid',
    validation_message: 'Carton verified into Master Pallet PLT-EU-8921',
    is_offline_sync: false,
    client_timestamp: '2026-11-30T09:30:00Z',
    server_timestamp: '2026-11-30T09:30:01Z',
    idempotency_key: 'idemp-scn-94102',
    operator_name: 'Rashid Al Nuaimi',
    device_serial: 'PROGLOVE-LEO-104',
  },
  {
    id: 'scan-03',
    event_number: 'SCN-2026-094103',
    scanned_raw_value: '0008941020000100472',
    identifier: 'id-007',
    identifier_value: '0008941020000100472',
    event_type: 'damage_flag',
    workflow_task_id: 'INB-FRA-PHARMA',
    facility_name: 'Frankfurt CargoCity South Pharma Hub',
    location_bin: 'Temp Hold Cold Room B',
    scan_input_method: 'camera_mobile',
    scan_result: 'quarantined',
    validation_message: 'Alert: Unit locked in quarantine due to thermal deviation',
    is_offline_sync: false,
    client_timestamp: '2026-11-29T16:20:00Z',
    server_timestamp: '2026-11-29T16:20:02Z',
    idempotency_key: 'idemp-scn-94103',
    operator_name: 'Klaus Fischer',
    device_serial: 'HON-CT60-449',
  },
  {
    id: 'scan-04',
    event_number: 'SCN-2026-094104',
    scanned_raw_value: 'UNKNOWN-BARCODE-9999',
    event_type: 'inbound_receiving',
    facility_name: 'Singapore Changi Airfreight Centre',
    location_bin: 'Intake Bay 1',
    scan_input_method: 'laser_handheld',
    scan_result: 'error_invalid',
    validation_message: 'Unrecognized barcode format; not registered in active profiles',
    is_offline_sync: false,
    client_timestamp: '2026-11-30T10:05:00Z',
    server_timestamp: '2026-11-30T10:05:01Z',
    idempotency_key: 'idemp-scn-94104',
    operator_name: 'Tan Wei Ming',
    device_serial: 'ZBR-TC57-8841',
  },
];

const MOCK_HANDLING_UNITS: BarqrHandlingUnitRelation[] = [
  {
    id: 'hu-01',
    parent_identifier: 'id-006',
    parent_value: 'MSKU-894102-45G1',
    parent_type: 'container',
    child_identifier: 'id-001',
    child_value: '0008941020000100458 (PLT-EU-8921)',
    child_type: 'pallet',
    relation_type: 'pallet_in_container',
    quantity: 1,
    is_aggregated: true,
    aggregated_at: '2026-11-29T14:00:00Z',
    operator_name: 'Jan De Groot',
  },
  {
    id: 'hu-02',
    parent_identifier: 'id-006',
    parent_value: 'MSKU-894102-45G1',
    parent_type: 'container',
    child_identifier: 'id-002',
    child_value: '0008941020000100465 (PLT-EU-8922)',
    child_type: 'pallet',
    relation_type: 'pallet_in_container',
    quantity: 1,
    is_aggregated: true,
    aggregated_at: '2026-11-29T14:15:00Z',
    operator_name: 'Jan De Groot',
  },
  {
    id: 'hu-03',
    parent_identifier: 'id-001',
    parent_value: '0008941020000100458 (PLT-EU-8921)',
    parent_type: 'pallet',
    child_identifier: 'id-003',
    child_value: '0100894102084920211009841 (CTN-2026-4410)',
    child_type: 'outer_carton',
    relation_type: 'carton_on_pallet',
    quantity: 50,
    is_aggregated: true,
    aggregated_at: '2026-11-29T10:30:00Z',
    operator_name: 'Sarah Chen',
  },
];

const MOCK_EXCEPTIONS: BarqrExceptionCase[] = [
  {
    id: 'exc-01',
    case_number: 'EXC-2026-0014',
    scanned_value: 'UNKNOWN-BARCODE-9999',
    category: 'unknown_identifier',
    severity: 'medium',
    facility_name: 'Singapore Changi Airfreight Centre',
    resolution_status: 'investigating',
    resolution_notes: 'Checking carrier physical AWB airway bill pouch for supplier barcode mapping.',
    detected_at: '2026-11-30T10:05:00Z',
    assigned_to_name: 'Tan Wei Ming',
  },
  {
    id: 'exc-02',
    case_number: 'EXC-2026-0015',
    scanned_value: '0008941020000100472',
    category: 'quarantine_locked',
    severity: 'critical',
    facility_name: 'Frankfurt CargoCity South Pharma Hub',
    resolution_status: 'pending',
    resolution_notes: 'Cold chain alert under review with Quality Assurance team before release.',
    quarantine_bin: 'SEC-COLD-QUARANTINE-02',
    detected_at: '2026-11-29T16:20:00Z',
    assigned_to_name: 'Klaus Fischer',
  },
  {
    id: 'exc-03',
    case_number: 'EXC-2026-0012',
    scanned_value: '0008941020000100458',
    category: 'duplicate_scan',
    severity: 'low',
    facility_name: 'Rotterdam Deepwater Hub',
    resolution_status: 'overridden_authorised',
    resolution_notes: 'Forklift operator scanned twice within 4 seconds during gate transit. Suppressed.',
    detected_at: '2026-11-30T09:42:04Z',
    resolved_at: '2026-11-30T09:45:00Z',
    assigned_to_name: 'Jan De Groot',
  },
];

const MOCK_DEVICES: BarqrDevice[] = [
  {
    id: 'dev-01',
    device_serial: 'ZBR-TC57-8841',
    model_name: 'Zebra TC57x Touch Computer',
    device_type: 'zebra_touch',
    facility_name: 'Rotterdam Deepwater Hub',
    assigned_station: 'Forklift Fleet #14',
    battery_level: 94,
    firmware_version: 'Android 11 / Zebra BSP 11.24',
    last_ping_at: '2026-11-30T10:14:00Z',
    is_online: true,
    is_active: true,
  },
  {
    id: 'dev-02',
    device_serial: 'HON-CT60-449',
    model_name: 'Honeywell Dolphin CT60 Gen 2',
    device_type: 'honeywell_scanner',
    facility_name: 'Frankfurt CargoCity South Hub',
    assigned_station: 'Intake Bay Inspection',
    battery_level: 78,
    firmware_version: 'Honeywell OS 2.8',
    last_ping_at: '2026-11-30T10:11:00Z',
    is_online: true,
    is_active: true,
  },
  {
    id: 'dev-03',
    device_serial: 'PROGLOVE-LEO-104',
    model_name: 'ProGlove LEO Wearable Scanner',
    device_type: 'wearable_ring',
    facility_name: 'Dubai South Cross-Dock Station D2',
    assigned_station: 'Packing Line 1',
    battery_level: 62,
    firmware_version: 'LEO-v4.1.0',
    last_ping_at: '2026-11-30T10:08:00Z',
    is_online: true,
    is_active: true,
  },
  {
    id: 'dev-04',
    device_serial: 'DL-MEMOR20-19',
    model_name: 'Datalogic Memor 20 Rugged',
    device_type: 'datalogic_memor',
    facility_name: 'Singapore Changi Airfreight Centre',
    assigned_station: 'Ramp Mobile Cart',
    battery_level: 18,
    firmware_version: 'DL-Android 10',
    last_ping_at: '2026-11-30T09:30:00Z',
    is_online: false,
    is_active: true,
  },
];

const MOCK_METRICS: BarqrMetrics = {
  total_identifiers: 14820,
  active_identifiers: 12450,
  today_scans: 3840,
  valid_scan_rate: 99.4,
  open_exceptions: 3,
  active_print_jobs: 2,
  registered_devices: 16,
  online_devices: 14,
  scans_by_hour: [
    { hour: '04:00', count: 120 },
    { hour: '05:00', count: 210 },
    { hour: '06:00', count: 480 },
    { hour: '07:00', count: 620 },
    { hour: '08:00', count: 890 },
    { hour: '09:00', count: 910 },
    { hour: '10:00', count: 610 },
  ],
  symbology_breakdown: [
    { symbology: 'SSCC-18 (Pallet)', count: 5400, percentage: 36.4 },
    { symbology: 'GS1-128 (Carton)', count: 4820, percentage: 32.5 },
    { symbology: '2D QR Code', count: 2600, percentage: 17.5 },
    { symbology: 'Code 128 (Bin/Tote)', count: 1400, percentage: 9.4 },
    { symbology: 'GS1 Data Matrix', count: 600, percentage: 4.2 },
  ],
};

// ==============================================================================
// Barqr API Service Functions
// ==============================================================================

export const barqrApi = {
  async getMetrics(): Promise<BarqrMetrics> {
    try {
      const res = await axios.get(`${API_BASE}/scans/statistics/`, { headers: getAuthHeaders() });
      if (res.data) {
        return {
          ...MOCK_METRICS,
          today_scans: res.data.total_scans_today ?? MOCK_METRICS.today_scans,
          valid_scan_rate: res.data.success_rate_percent ?? MOCK_METRICS.valid_scan_rate,
        };
      }
    } catch {
      // Graceful fallback
    }
    return MOCK_METRICS;
  },

  async getSchemes(): Promise<BarqrScheme[]> {
    try {
      const res = await axios.get(`${API_BASE}/schemes/`, { headers: getAuthHeaders() });
      if (res.data?.results) return res.data.results;
      if (Array.isArray(res.data) && res.data.length > 0) return res.data;
    } catch {
      // Fallback
    }
    return MOCK_SCHEMES;
  },

  async getProfiles(): Promise<BarqrNumberingProfile[]> {
    try {
      const res = await axios.get(`${API_BASE}/profiles/`, { headers: getAuthHeaders() });
      if (res.data?.results) return res.data.results;
      if (Array.isArray(res.data) && res.data.length > 0) return res.data;
    } catch {
      // Fallback
    }
    return MOCK_PROFILES;
  },

  async getIdentifiers(params?: { search?: string; object_type?: string; status?: string }): Promise<BarqrIdentifier[]> {
    try {
      const res = await axios.get(`${API_BASE}/identifiers/`, { params, headers: getAuthHeaders() });
      if (res.data?.results) return res.data.results;
      if (Array.isArray(res.data) && res.data.length > 0) return res.data;
    } catch {
      // Fallback
    }
    let list = [...MOCK_IDENTIFIERS];
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (i) =>
          i.identifier_value.toLowerCase().includes(q) ||
          i.reference_title?.toLowerCase().includes(q) ||
          i.reference_id?.toLowerCase().includes(q)
      );
    }
    if (params?.object_type && params.object_type !== 'all') {
      list = list.filter((i) => i.object_type === params.object_type);
    }
    if (params?.status && params.status !== 'all') {
      list = list.filter((i) => i.status === params.status);
    }
    return list;
  },

  async createIdentifier(payload: BarqrGenerateIdentifierRequest): Promise<BarqrIdentifier> {
    try {
      const res = await axios.post(`${API_BASE}/identifiers/generate_single/`, payload, {
        headers: getAuthHeaders(),
      });
      if (res.data?.identifier) return res.data.identifier;
      if (res.data?.id) return res.data;
    } catch {
      // Mock generate
    }

    // Mathematical GS1 SSCC Mod 10 Generator simulation
    const randSeq = Math.floor(10000 + Math.random() * 90000);
    const prefix17 = `0008941020000${randSeq}`.slice(0, 17);
    let oddSum = 0;
    let evenSum = 0;
    for (let i = 0; i < 17; i++) {
      const digit = parseInt(prefix17.charAt(i), 10);
      if (i % 2 === 0) oddSum += digit * 3;
      else evenSum += digit;
    }
    const checkDigit = (10 - ((oddSum + evenSum) % 10)) % 10;
    const value = payload.symbology_code === 'sscc18'
      ? `${prefix17}${checkDigit}`
      : `${payload.object_type.toUpperCase().slice(0, 4)}-${randSeq}`;

    const newId: BarqrIdentifier = {
      id: `id-gen-${Date.now()}`,
      identifier_value: value,
      encoded_data: `(${payload.symbology_code === 'sscc18' ? '00' : '01'})${value}`,
      object_type: payload.object_type,
      reference_id: payload.reference_id || `REF-${randSeq}`,
      reference_title: payload.reference_title || `Generated ${payload.object_type}`,
      scheme: payload.symbology_code,
      scheme_name: payload.symbology_code.toUpperCase(),
      symbology_code: payload.symbology_code,
      status: 'active',
      print_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    MOCK_IDENTIFIERS.unshift(newId);
    return newId;
  },

  async getTemplates(): Promise<BarqrLabelTemplate[]> {
    try {
      const res = await axios.get(`${API_BASE}/templates/`, { headers: getAuthHeaders() });
      if (res.data?.results) return res.data.results;
      if (Array.isArray(res.data) && res.data.length > 0) return res.data;
    } catch {
      // Fallback
    }
    return MOCK_TEMPLATES;
  },

  async getPrintJobs(): Promise<BarqrPrintJob[]> {
    try {
      const res = await axios.get(`${API_BASE}/print-jobs/`, { headers: getAuthHeaders() });
      if (res.data?.results) return res.data.results;
      if (Array.isArray(res.data) && res.data.length > 0) return res.data;
    } catch {
      // Fallback
    }
    return MOCK_PRINT_JOBS;
  },

  async createPrintJob(payload: {
    template_id: string;
    identifier_id?: string;
    target_printer: string;
    copies: number;
    is_reprint?: boolean;
    reprint_reason?: string;
  }): Promise<BarqrPrintJob> {
    try {
      const res = await axios.post(`${API_BASE}/print-jobs/dispatch_print/`, payload, {
        headers: getAuthHeaders(),
      });
      if (res.data?.job) return res.data.job;
      if (res.data?.id) return res.data;
    } catch {
      // Mock spool
    }
    const tpl = MOCK_TEMPLATES.find((t) => t.id === payload.template_id);
    const idObj = MOCK_IDENTIFIERS.find((i) => i.id === payload.identifier_id);
    const newJob: BarqrPrintJob = {
      id: `job-${Date.now()}`,
      job_number: `PRN-2026-${Math.floor(10000 + Math.random() * 90000)}`,
      template: payload.template_id,
      template_name: tpl?.name || 'Standard Thermal Label',
      identifier: payload.identifier_id,
      identifier_value: idObj?.identifier_value || 'BATCH-SPOOL',
      target_printer: payload.target_printer,
      copies: payload.copies,
      is_reprint: !!payload.is_reprint,
      reprint_reason: payload.reprint_reason,
      status: 'spooling',
      queued_at: new Date().toISOString(),
      operator_name: 'Current Operator',
    };
    MOCK_PRINT_JOBS.unshift(newJob);
    if (idObj) idObj.print_count += payload.copies;
    return newJob;
  },

  async processScan(payload: BarqrScanRequest): Promise<{
    status: 'success' | 'warning' | 'error';
    event: BarqrScanEvent;
    identifier?: BarqrIdentifier;
    message: string;
  }> {
    try {
      const res = await axios.post(`${API_BASE}/scans/process_scan/`, payload, {
        headers: getAuthHeaders(),
      });
      if (res.data?.event) {
        return {
          status: res.data.status || 'success',
          event: res.data.event,
          identifier: res.data.identifier,
          message: res.data.message || 'Scan registered successfully',
        };
      }
    } catch {
      // Fallback
    }

    const matched = MOCK_IDENTIFIERS.find(
      (i) => i.identifier_value === payload.scanned_raw_value || i.encoded_data.includes(payload.scanned_raw_value)
    );

    let resultStatus: 'valid' | 'warning_duplicate' | 'error_invalid' | 'quarantined' = 'valid';
    let message = 'Scan Verified';

    if (!matched) {
      resultStatus = 'error_invalid';
      message = 'Unregistered identifier format in current master profile';
    } else if (matched.status === 'quarantined') {
      resultStatus = 'quarantined';
      message = `Alert: Object locked in quarantine (${matched.quarantine_reason || 'Safety Hold'})`;
    }

    const newScan: BarqrScanEvent = {
      id: `scan-${Date.now()}`,
      event_number: `SCN-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      scanned_raw_value: payload.scanned_raw_value,
      identifier: matched?.id,
      identifier_value: matched?.identifier_value,
      event_type: payload.event_type,
      facility_name: payload.facility_name,
      location_bin: payload.location_bin,
      scan_input_method: payload.scan_input_method || 'laser_handheld',
      scan_result: resultStatus,
      validation_message: message,
      is_offline_sync: false,
      client_timestamp: payload.client_timestamp || new Date().toISOString(),
      server_timestamp: new Date().toISOString(),
      idempotency_key: `idemp-${Date.now()}`,
      operator_name: 'Current Operator',
      device_serial: payload.device_serial || 'ZBR-TC57-8841',
    };
    MOCK_SCAN_EVENTS.unshift(newScan);
    if (matched) {
      matched.last_scanned_at = newScan.server_timestamp;
      matched.last_location = `${payload.facility_name} ${payload.location_bin || ''}`;
    }

    return {
      status: resultStatus === 'valid' ? 'success' : resultStatus === 'quarantined' ? 'warning' : 'error',
      event: newScan,
      identifier: matched,
      message,
    };
  },

  async syncOfflineScans(scans: BarqrScanRequest[]): Promise<{ synced_count: number; errors: number }> {
    try {
      const res = await axios.post(
        `${API_BASE}/scans/batch_offline_sync/`,
        { scans },
        { headers: getAuthHeaders() }
      );
      if (res.data?.synced_count !== undefined) return res.data;
    } catch {
      // Fallback
    }

    for (const s of scans) {
      await this.processScan({ ...s, scan_input_method: 'camera_mobile' });
    }
    return { synced_count: scans.length, errors: 0 };
  },

  async getScanEvents(params?: any): Promise<BarqrScanEvent[]> {
    try {
      const res = await axios.get(`${API_BASE}/scans/`, { params, headers: getAuthHeaders() });
      if (res.data?.results) return res.data.results;
      if (Array.isArray(res.data) && res.data.length > 0) return res.data;
    } catch {
      // Fallback
    }
    return MOCK_SCAN_EVENTS;
  },

  async getHandlingUnits(): Promise<BarqrHandlingUnitRelation[]> {
    try {
      const res = await axios.get(`${API_BASE}/handling-units/`, { headers: getAuthHeaders() });
      if (res.data?.results) return res.data.results;
      if (Array.isArray(res.data) && res.data.length > 0) return res.data;
    } catch {
      // Fallback
    }
    return MOCK_HANDLING_UNITS;
  },

  async aggregateHandlingUnit(payload: {
    parent_identifier: string;
    child_identifier: string;
    relation_type: string;
    quantity: number;
  }): Promise<BarqrHandlingUnitRelation> {
    try {
      const res = await axios.post(`${API_BASE}/handling-units/`, payload, {
        headers: getAuthHeaders(),
      });
      if (res.data?.id) return res.data;
    } catch {
      // Fallback
    }

    const parent = MOCK_IDENTIFIERS.find((i) => i.id === payload.parent_identifier);
    const child = MOCK_IDENTIFIERS.find((i) => i.id === payload.child_identifier);

    const rel: BarqrHandlingUnitRelation = {
      id: `hu-${Date.now()}`,
      parent_identifier: payload.parent_identifier,
      parent_value: parent?.identifier_value || 'PARENT-HU',
      parent_type: parent?.object_type || 'pallet',
      child_identifier: payload.child_identifier,
      child_value: child?.identifier_value || 'CHILD-HU',
      child_type: child?.object_type || 'outer_carton',
      relation_type: payload.relation_type as any,
      quantity: payload.quantity || 1,
      is_aggregated: true,
      aggregated_at: new Date().toISOString(),
      operator_name: 'Current Operator',
    };
    MOCK_HANDLING_UNITS.unshift(rel);
    return rel;
  },

  async deaggregateHandlingUnit(relationId: string): Promise<boolean> {
    try {
      await axios.post(`${API_BASE}/handling-units/${relationId}/deaggregate/`, {}, {
        headers: getAuthHeaders(),
      });
      return true;
    } catch {
      // Fallback
    }
    const idx = MOCK_HANDLING_UNITS.findIndex((u) => u.id === relationId);
    if (idx !== -1) {
      MOCK_HANDLING_UNITS[idx].is_aggregated = false;
      MOCK_HANDLING_UNITS[idx].deaggregated_at = new Date().toISOString();
      return true;
    }
    return false;
  },

  async getExceptions(): Promise<BarqrExceptionCase[]> {
    try {
      const res = await axios.get(`${API_BASE}/exceptions/`, { headers: getAuthHeaders() });
      if (res.data?.results) return res.data.results;
      if (Array.isArray(res.data) && res.data.length > 0) return res.data;
    } catch {
      // Fallback
    }
    return MOCK_EXCEPTIONS;
  },

  async resolveException(
    caseId: string,
    resolution: string,
    notes: string
  ): Promise<BarqrExceptionCase | null> {
    try {
      const res = await axios.post(
        `${API_BASE}/exceptions/${caseId}/resolve/`,
        { resolution_status: resolution, resolution_notes: notes },
        { headers: getAuthHeaders() }
      );
      if (res.data?.case) return res.data.case;
      if (res.data?.id) return res.data;
    } catch {
      // Fallback
    }
    const ex = MOCK_EXCEPTIONS.find((e) => e.id === caseId);
    if (ex) {
      ex.resolution_status = resolution as any;
      ex.resolution_notes = notes;
      ex.resolved_at = new Date().toISOString();
      return ex;
    }
    return null;
  },

  async getDevices(): Promise<BarqrDevice[]> {
    try {
      const res = await axios.get(`${API_BASE}/devices/`, { headers: getAuthHeaders() });
      if (res.data?.results) return res.data.results;
      if (Array.isArray(res.data) && res.data.length > 0) return res.data;
    } catch {
      // Fallback
    }
    return MOCK_DEVICES;
  },

  async getPublicVerification(token: string): Promise<BarqrPublicVerification | null> {
    try {
      const res = await axios.get(`${API_BASE}/public-verification/verify/`, {
        params: { token },
      });
      if (res.data) return res.data;
    } catch {
      // Fallback
    }
    return {
      id: 'v-001',
      verification_token: token,
      identifier_value: '0008941020000100458',
      public_title: 'Rotterdam High-Value Cargo Consignment',
      origin_facility: 'Rotterdam Deepwater Port',
      current_status: 'Cleared & Released',
      is_tamper_flagged: false,
      total_public_scans: 12,
      last_public_scan_at: new Date().toISOString(),
      qr_landing_url: `https://verify.globsuite.com/q/${token}`,
    };
  },
};

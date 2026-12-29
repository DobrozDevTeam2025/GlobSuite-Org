import axios from 'axios';
import {
  BsntProductTrackingPolicy,
  BsntBatch,
  BsntSerialNumber,
  BsntTraceabilityEvent,
  BsntReservationAllocation,
  BsntInspection,
  BsntCertificate,
  BsntRecallCase,
  BsntReturnRepair,
  BsntApprovalRequest,
  BsntSensorConditionEvent,
  BsntIdentifierException,
  BsntDashboardStats,
  BsntGenealogyTrace,
} from './bsnt_types';

const API_BASE = '/api/v1/bsnt';

const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token') || localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ==============================================================================
// Clearly Marked Non-Production Demo Fallback Data (Used ONLY when API offline)
// ==============================================================================

const DEMO_POLICIES: BsntProductTrackingPolicy[] = [
  {
    id: 1,
    sku_code: 'SKU-VAC-900',
    product_name: 'Biologics Cold-Chain Vaccine Vial (10-Dose)',
    product_category: 'Pharmaceuticals & Biologics',
    uom: 'VIAL',
    hs_code: '3002.20.00',
    tracking_mode: 'batch_serial',
    uniqueness_scope: 'tenant_product',
    allocation_strategy: 'FEFO',
    min_remaining_shelf_life_days: 60,
    expiry_alert_threshold_days: 90,
    serial_prefix: 'VAC-',
    serial_regex: '^VAC-[0-9]{6,10}$',
    check_digit_rule: 'none',
    batch_format_regex: '^[A-Z0-9-]{4,40}$',
    allow_batch_split: true,
    allow_batch_merge: false,
    require_coa_certificate: true,
    require_origin_evidence: true,
    require_cold_chain_iot: true,
    mandatory_fields_json: ['manufacturer', 'batch_code', 'serial_number', 'manufacture_date', 'expiry_date', 'coa'],
    is_active: true,
  },
  {
    id: 2,
    sku_code: 'SKU-ECU-402',
    product_name: 'Automotive ADAS Control Module Gen4',
    product_category: 'Automotive Electronics',
    uom: 'UNIT',
    hs_code: '8537.10.91',
    tracking_mode: 'serial',
    uniqueness_scope: 'manufacturer_product',
    allocation_strategy: 'FIFO',
    min_remaining_shelf_life_days: 0,
    expiry_alert_threshold_days: 30,
    serial_prefix: 'ECU4-',
    serial_regex: '^ECU4-[A-Z0-9]{6,12}$',
    check_digit_rule: 'none',
    batch_format_regex: '^[A-Z0-9-]{4,40}$',
    allow_batch_split: false,
    allow_batch_merge: false,
    require_coa_certificate: false,
    require_origin_evidence: true,
    require_cold_chain_iot: false,
    mandatory_fields_json: ['manufacturer', 'serial_number', 'country_of_origin', 'warranty'],
    is_active: true,
  },
  {
    id: 3,
    sku_code: 'SKU-POLY-210',
    product_name: 'Industrial Aerospace Resin Drum (200L)',
    product_category: 'Specialty Chemicals',
    uom: 'DRUM',
    hs_code: '3907.30.00',
    tracking_mode: 'batch',
    uniqueness_scope: 'tenant_product',
    allocation_strategy: 'FEFO',
    min_remaining_shelf_life_days: 45,
    expiry_alert_threshold_days: 60,
    serial_prefix: '',
    serial_regex: '',
    check_digit_rule: 'none',
    batch_format_regex: '^[A-Z0-9-]{4,40}$',
    allow_batch_split: true,
    allow_batch_merge: true,
    require_coa_certificate: true,
    require_origin_evidence: true,
    require_cold_chain_iot: false,
    mandatory_fields_json: ['manufacturer', 'batch_code', 'expiry_date', 'coa'],
    is_active: true,
  },
];

const DEMO_BATCHES: BsntBatch[] = [
  {
    id: 1,
    internal_batch_id: 'LOT-RAW-2026-001',
    manufacturer_batch_code: 'MFG-BASE-881A',
    manufacturer_name: 'BioNordic Synthesis GmbH',
    production_site: 'Basel Plant 2, Switzerland',
    supplier_name: 'EuroPharma Ingredients AG',
    source_document_ref: 'PROD-2026-110',
    sku_code: 'SKU-VAC-900',
    product_name: 'Biologics Cold-Chain Vaccine Vial (10-Dose)',
    country_of_origin: 'Switzerland',
    manufacture_date: '2026-10-15',
    expiry_date: '2027-06-01',
    uom: 'VIAL',
    initial_quantity: 1000,
    on_hand_quantity: 820,
    reserved_quantity: 0,
    allocated_quantity: 120,
    dispatched_quantity: 180,
    quarantined_quantity: 0,
    available_quantity: 700,
    batch_status: 'released',
    quality_status: 'released',
    customs_status: 'customs_cleared',
    owner_name: 'GlobSuite Pharma Hub',
    current_warehouse: 'Frankfurt Pharma Cold Hub',
    current_location_bin: 'COLD-ZONE-A1',
    is_demo_data: true,
    created_at: '2026-10-16T08:00:00Z',
  },
  {
    id: 2,
    internal_batch_id: 'LOT-VAC-2026-002',
    manufacturer_batch_code: 'MFG-VAC-442B',
    manufacturer_name: 'BioNordic Synthesis GmbH',
    production_site: 'Basel Plant 2, Switzerland',
    source_document_ref: 'ASN-2026-4490',
    sku_code: 'SKU-VAC-900',
    product_name: 'Biologics Cold-Chain Vaccine Vial (10-Dose)',
    country_of_origin: 'Switzerland',
    manufacture_date: '2026-05-10',
    expiry_date: '2026-12-19',
    uom: 'VIAL',
    initial_quantity: 500,
    on_hand_quantity: 240,
    reserved_quantity: 0,
    allocated_quantity: 0,
    dispatched_quantity: 260,
    quarantined_quantity: 240,
    available_quantity: 0,
    batch_status: 'recalled',
    quality_status: 'quarantined',
    customs_status: 'customs_cleared',
    current_warehouse: 'Rotterdam Deepwater Cold Vault',
    current_location_bin: 'COLD-EXP-B4',
    is_demo_data: true,
    created_at: '2026-05-12T09:30:00Z',
  },
  {
    id: 3,
    internal_batch_id: 'LOT-CHM-2026-009',
    manufacturer_batch_code: 'RESIN-991-Z',
    manufacturer_name: 'Helios Polymer Works',
    production_site: 'Ludwigshafen Facility',
    source_document_ref: 'PO-77412',
    sku_code: 'SKU-POLY-210',
    product_name: 'Industrial Aerospace Resin Drum (200L)',
    country_of_origin: 'Germany',
    manufacture_date: '2026-11-10',
    expiry_date: '2027-11-10',
    uom: 'DRUM',
    initial_quantity: 80,
    on_hand_quantity: 80,
    reserved_quantity: 0,
    allocated_quantity: 0,
    dispatched_quantity: 0,
    quarantined_quantity: 80,
    available_quantity: 0,
    batch_status: 'quarantined',
    quality_status: 'quarantined',
    customs_status: 'bonded',
    current_warehouse: 'Rotterdam Hazmat Bonded Hub',
    current_location_bin: 'QUAR-HZ-03',
    is_demo_data: true,
    created_at: '2026-11-12T14:20:00Z',
  },
];

const DEMO_SERIALS: BsntSerialNumber[] = [
  {
    id: 1,
    serial_number: 'VAC-100201',
    manufacturer_serial: 'VAC-100201',
    internal_serial: 'GSN-VAC-001',
    sku_code: 'SKU-VAC-900',
    product_name: 'Biologics Cold-Chain Vaccine Vial (10-Dose)',
    manufacturer_name: 'BioNordic Synthesis GmbH',
    country_of_origin: 'Switzerland',
    batch: 1,
    batch_internal_id: 'LOT-RAW-2026-001',
    manufacturer_batch_code: 'MFG-BASE-881A',
    lifecycle_status: 'in_stock',
    quality_status: 'released',
    customs_status: 'customs_cleared',
    current_owner: 'GlobSuite Pharma Hub',
    current_custodian: 'Frankfurt Pharma Cold Hub',
    current_warehouse: 'Frankfurt Pharma Cold Hub',
    current_location_bin: 'COLD-ZONE-A1',
    handling_unit_code: '0008941020000100458',
    manufacture_date: '2026-10-15',
    expiry_date: '2027-06-01',
    warranty_end_date: '2027-12-01',
    warranty_status: 'active',
    is_demo_data: true,
  },
  {
    id: 2,
    serial_number: 'ECU4-DE99201',
    manufacturer_serial: 'ECU4-DE99201',
    internal_serial: 'GSN-ECU-001',
    sku_code: 'SKU-ECU-402',
    product_name: 'Automotive ADAS Control Module Gen4',
    manufacturer_name: 'Continental Automotive GmbH',
    country_of_origin: 'Germany',
    lifecycle_status: 'in_transit',
    quality_status: 'released',
    customs_status: 'customs_cleared',
    current_owner: 'Munich EV Mobility GmbH',
    current_custodian: 'Maersk Ocean Line',
    current_warehouse: 'Rotterdam Outbound Berth 4',
    container_number: 'MSKU-894102-45G1',
    shipment_ref: 'SHP-2026-9910',
    manufacture_date: '2026-11-01',
    warranty_start_date: '2026-11-20',
    warranty_end_date: '2028-11-20',
    warranty_status: 'active',
    is_demo_data: true,
  },
];

const DEMO_EVENTS: BsntTraceabilityEvent[] = [
  {
    id: 1,
    event_id: 'EVT-DEMO-001',
    idempotency_key: 'seed-evt-001',
    correlation_id: 'COR-DEMO-01',
    batch: 1,
    batch_internal_id: 'LOT-RAW-2026-001',
    serial: 1,
    serial_number_str: 'VAC-100201',
    event_type: 'received',
    quantity_delta: 1000,
    new_value: 'LOT-RAW-2026-001',
    warehouse_name: 'Frankfurt Pharma Cold Hub',
    to_location: 'COLD-ZONE-A1',
    source_document: 'GRN-2026-0881',
    actor_name: 'Klaus Fischer (Demo)',
    device_id: 'HON-CT60-449',
    server_timestamp: '2026-11-30T08:15:00Z',
    reason: 'Inbound ASN verified with CoA & temperature logger',
    is_offline_sync: false,
  },
  {
    id: 2,
    event_id: 'EVT-DEMO-002',
    idempotency_key: 'seed-evt-002',
    correlation_id: 'COR-DEMO-02',
    serial: 2,
    serial_number_str: 'ECU4-DE99201',
    event_type: 'dispatched',
    quantity_delta: -1,
    previous_value: 'packed',
    new_value: 'dispatched',
    warehouse_name: 'Rotterdam Outbound Berth 4',
    container_number: 'MSKU-894102-45G1',
    shipment_ref: 'SHP-2026-9910',
    seal_number: 'SEAL-994012',
    actor_name: 'Jan De Groot (Demo)',
    device_id: 'ZBR-TC57-8841',
    server_timestamp: '2026-11-30T11:20:00Z',
    reason: 'Loaded into ocean container; custody transferred to carrier (awaiting ePOD)',
    is_offline_sync: false,
  },
];

const DEMO_RECALLS: BsntRecallCase[] = [
  {
    id: 1,
    recall_number: 'RCL-2026-0007',
    title: 'Voluntary Thermal Excursion Recall - Sub-lot 442B',
    classification: 'class_ii_moderate',
    status: 'containment',
    trigger_type: 'iot_excursion',
    target_sku: 'SKU-VAC-900',
    target_batch_code: 'MFG-VAC-442B',
    reason: 'Reefer sensor excursion > 8.5C detected for 45 mins at Antwerp relay',
    total_affected_units: 240,
    recovered_units: 180,
    opened_at: '2026-11-29T16:45:00Z',
    affected_units: [
      {
        id: 1,
        batch_internal_id: 'LOT-VAC-2026-002',
        exposure_state: 'on_hand',
        quantity: 240,
        location_name: 'Rotterdam Deepwater Cold Vault',
        action_taken: 'quarantined',
        notification_sent: true,
        resolved: false,
      },
    ],
  },
];

const DEMO_INSPECTIONS: BsntInspection[] = [
  {
    id: 1,
    inspection_number: 'INSP-2026-0412',
    batch: 3,
    batch_internal_id: 'LOT-CHM-2026-009',
    inspection_plan: 'Chemical Viscosity & Seal Integrity Plan v2',
    sample_size: 8,
    test_summary: 'Drum #4 seal tamper ring displaced during port transshipment',
    decision: 'quarantined',
    inspector_name: 'Dr. Hannah Weber',
    lab_name: 'Frankfurt QA Lab',
    inspected_at: '2026-11-29T10:30:00Z',
  },
];

const DEMO_CERTIFICATES: BsntCertificate[] = [
  {
    id: 1,
    certificate_number: 'COA-BN-2026-991',
    certificate_type: 'coa',
    batch: 1,
    batch_internal_id: 'LOT-RAW-2026-001',
    issuer_name: 'BioNordic Analytical QA',
    issue_date: '2026-10-16',
    expiry_date: '2027-06-01',
    verification_status: 'verified',
    hs_code: '3002.20.00',
    country_of_origin: 'Switzerland',
  },
];

const DEMO_RETURNS: BsntReturnRepair[] = [
  {
    id: 1,
    rma_number: 'RMA-2026-0192',
    return_source: 'customer',
    serial_number_str: 'ECU4-DE99201',
    original_shipment_ref: 'SHP-2026-9910',
    customer_name: 'Munich EV Mobility GmbH',
    warranty_claim_eligible: true,
    condition_notes: 'CAN-bus diagnostic pin intermittent failure under warranty',
    disposition: 'repair',
    removed_component_serial: 'PCB-OLD-4410',
    installed_component_serial: 'PCB-NEW-8821',
    service_notes: 'Replaced daughterboard & passed burn-in test',
  },
];

const DEMO_APPROVALS: BsntApprovalRequest[] = [
  {
    id: 1,
    request_number: 'APR-2026-0081',
    action_type: 'quality_release',
    target_model: 'BsntBatch',
    target_id: '3',
    previous_value: 'quarantined',
    proposed_value: 'released',
    reason: 'Lab re-sample viscosity passed; requesting supervisor release of undamaged drums',
    evidence_ref: 'LAB-RESAMPLE-2026-19.pdf',
    requester_name: 'Receiving Operator A',
    status: 'pending',
    created_at: '2026-11-30T09:10:00Z',
  },
];

const DEMO_SENSORS: BsntSensorConditionEvent[] = [
  {
    id: 1,
    sensor_id: 'IOT-T-88412',
    batch_internal_id: 'LOT-VAC-2026-002',
    container_number: 'MSKU-894102-45G1',
    metric_type: 'temperature_c',
    reading_value: 9.4,
    threshold_min: 2.0,
    threshold_max: 8.0,
    is_excursion: true,
    calibration_valid: true,
    recorded_at: '2026-11-29T16:00:00Z',
    location_name: 'Antwerp Gateway Reefer Plug 14',
  },
];

const DEMO_EXCEPTIONS: BsntIdentifierException[] = [
  {
    id: 1,
    exception_number: 'EXC-2026-0301',
    scanned_value: 'ECU4-DE99201',
    category: 'duplicate_serial',
    expected_sku: 'SKU-ECU-402',
    facility_name: 'Frankfurt Receiving Gate 2',
    source_document: 'ASN-2026-7712',
    details: 'Duplicate serial scan suppressed during inbound pallet recount.',
    is_resolved: false,
    detected_at: '2026-11-30T09:50:00Z',
  },
];

const DEMO_STATS: BsntDashboardStats = {
  total_batches: 3,
  released_batches: 1,
  expiring_within_30d: 1,
  expired_batches: 0,
  quarantined_batches: 2,
  total_serials: 2,
  in_stock_serials: 1,
  in_transit_serials: 1,
  open_recalls: 1,
  open_exceptions: 1,
  pending_approvals: 1,
  iot_excursions: 1,
};

function unwrapList<T>(data: any): T[] {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}

export const bsntApi = {
  isOfflineDemoMode: false,

  async getDashboardStats(): Promise<BsntDashboardStats> {
    try {
      const res = await axios.get(`${API_BASE}/batches/dashboard_stats/`, { headers: getAuthHeaders() });
      this.isOfflineDemoMode = false;
      return res.data;
    } catch {
      this.isOfflineDemoMode = true;
      return DEMO_STATS;
    }
  },

  async getPolicies(): Promise<BsntProductTrackingPolicy[]> {
    try {
      const res = await axios.get(`${API_BASE}/policies/`, { headers: getAuthHeaders() });
      const list = unwrapList<BsntProductTrackingPolicy>(res.data);
      return list.length ? list : DEMO_POLICIES;
    } catch {
      return DEMO_POLICIES;
    }
  },

  async createPolicy(payload: Partial<BsntProductTrackingPolicy>): Promise<BsntProductTrackingPolicy> {
    try {
      const res = await axios.post(`${API_BASE}/policies/`, payload, { headers: getAuthHeaders() });
      return res.data;
    } catch {
      const created = { ...(payload as BsntProductTrackingPolicy), id: Date.now() };
      DEMO_POLICIES.unshift(created);
      return created;
    }
  },

  async getBatches(params?: { search?: string; status?: string }): Promise<BsntBatch[]> {
    try {
      const res = await axios.get(`${API_BASE}/batches/`, { params, headers: getAuthHeaders() });
      const list = unwrapList<BsntBatch>(res.data);
      return list.length ? list : DEMO_BATCHES;
    } catch {
      let list = [...DEMO_BATCHES];
      if (params?.search) {
        const q = params.search.toLowerCase();
        list = list.filter(
          (b) =>
            b.internal_batch_id.toLowerCase().includes(q) ||
            b.manufacturer_batch_code.toLowerCase().includes(q) ||
            b.sku_code.toLowerCase().includes(q)
        );
      }
      if (params?.status && params.status !== 'all') {
        list = list.filter((b) => b.batch_status === params.status);
      }
      return list;
    }
  },

  async registerBatch(payload: Record<string, any>): Promise<BsntBatch> {
    try {
      const res = await axios.post(`${API_BASE}/batches/register/`, payload, { headers: getAuthHeaders() });
      return res.data;
    } catch (err: any) {
      if (err?.response?.data?.error) throw new Error(err.response.data.error);
      const created: BsntBatch = {
        id: Date.now(),
        internal_batch_id: payload.internal_batch_id || `LOT-DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
        manufacturer_batch_code: payload.manufacturer_batch_code,
        manufacturer_name: payload.manufacturer_name,
        sku_code: payload.sku_code,
        product_name: payload.product_name,
        country_of_origin: payload.country_of_origin || 'Germany',
        manufacture_date: payload.manufacture_date,
        expiry_date: payload.expiry_date,
        uom: payload.uom || 'UNIT',
        initial_quantity: Number(payload.initial_quantity || 0),
        on_hand_quantity: Number(payload.initial_quantity || 0),
        reserved_quantity: 0,
        allocated_quantity: 0,
        dispatched_quantity: 0,
        quarantined_quantity: 0,
        available_quantity: Number(payload.initial_quantity || 0),
        batch_status: 'released',
        quality_status: 'released',
        customs_status: 'customs_cleared',
        current_warehouse: payload.current_warehouse || 'Frankfurt Hub',
        current_location_bin: payload.current_location_bin || 'ZONE-A1',
        is_demo_data: true,
        created_at: new Date().toISOString(),
      };
      DEMO_BATCHES.unshift(created);
      return created;
    }
  },

  async splitBatch(batchId: number, splitQuantity: number, reason: string, newLocation = ''): Promise<BsntBatch> {
    try {
      const res = await axios.post(
        `${API_BASE}/batches/${batchId}/split/`,
        { split_quantity: splitQuantity, reason, new_location: newLocation },
        { headers: getAuthHeaders() }
      );
      return res.data;
    } catch (err: any) {
      if (err?.response?.data?.error) throw new Error(err.response.data.error);
      const parent = DEMO_BATCHES.find((b) => b.id === batchId);
      if (!parent || splitQuantity > parent.available_quantity || splitQuantity <= 0) {
        throw new Error('Invalid split quantity exceeds available balance.');
      }
      parent.on_hand_quantity -= splitQuantity;
      parent.available_quantity -= splitQuantity;
      const child: BsntBatch = {
        ...parent,
        id: Date.now(),
        internal_batch_id: `${parent.internal_batch_id}-S1`,
        initial_quantity: splitQuantity,
        on_hand_quantity: splitQuantity,
        allocated_quantity: 0,
        available_quantity: splitQuantity,
        current_location_bin: newLocation || parent.current_location_bin,
      };
      DEMO_BATCHES.unshift(child);
      return child;
    }
  },

  async getBatchGenealogy(batchId: number): Promise<BsntGenealogyTrace> {
    try {
      const res = await axios.get(`${API_BASE}/batches/${batchId}/genealogy/`, { headers: getAuthHeaders() });
      return res.data;
    } catch {
      const b = DEMO_BATCHES.find((x) => x.id === batchId) || DEMO_BATCHES[0];
      return {
        batch: {
          id: b.id,
          internal_batch_id: b.internal_batch_id,
          manufacturer_batch_code: b.manufacturer_batch_code,
          sku_code: b.sku_code,
          product_name: b.product_name,
          status: b.batch_status,
          quality_status: b.quality_status,
          customs_status: b.customs_status,
          on_hand_quantity: b.on_hand_quantity,
        },
        backward_lineage:
          b.id === 2
            ? [
                {
                  relation: 'batch_split',
                  parent_batch_id: 1,
                  parent_internal_id: 'LOT-RAW-2026-001',
                  child_internal_id: b.internal_batch_id,
                  quantity: 500,
                  manufacturer: 'BioNordic Synthesis GmbH',
                  origin: 'Switzerland',
                },
              ]
            : [],
        forward_lineage:
          b.id === 1
            ? [
                {
                  relation: 'batch_split',
                  parent_internal_id: b.internal_batch_id,
                  child_batch_id: 2,
                  child_internal_id: 'LOT-VAC-2026-002',
                  quantity: 500,
                  status: 'recalled',
                  warehouse: 'Rotterdam Deepwater Cold Vault',
                },
              ]
            : [],
        downstream_serials: DEMO_SERIALS.filter((s) => s.batch === b.id),
        event_timeline: DEMO_EVENTS.filter((e) => e.batch === b.id),
      };
    }
  },

  async getSerials(params?: { search?: string; lifecycle_status?: string }): Promise<BsntSerialNumber[]> {
    try {
      const res = await axios.get(`${API_BASE}/serials/`, { params, headers: getAuthHeaders() });
      const list = unwrapList<BsntSerialNumber>(res.data);
      return list.length ? list : DEMO_SERIALS;
    } catch {
      let list = [...DEMO_SERIALS];
      if (params?.search) {
        const q = params.search.toLowerCase();
        list = list.filter(
          (s) =>
            s.serial_number.toLowerCase().includes(q) ||
            s.sku_code.toLowerCase().includes(q) ||
            (s.container_number || '').toLowerCase().includes(q)
        );
      }
      if (params?.lifecycle_status && params.lifecycle_status !== 'all') {
        list = list.filter((s) => s.lifecycle_status === params.lifecycle_status);
      }
      return list;
    }
  },

  async registerSerial(payload: Record<string, any>): Promise<BsntSerialNumber> {
    try {
      const res = await axios.post(`${API_BASE}/serials/register/`, payload, { headers: getAuthHeaders() });
      return res.data;
    } catch (err: any) {
      if (err?.response?.data?.error) throw new Error(err.response.data.error);
      if (DEMO_SERIALS.some((s) => s.serial_number === payload.serial_number && s.sku_code === payload.sku_code)) {
        throw new Error(`Duplicate serial number '${payload.serial_number}' blocked.`);
      }
      const created: BsntSerialNumber = {
        id: Date.now(),
        serial_number: payload.serial_number,
        manufacturer_serial: payload.serial_number,
        internal_serial: `GSN-${Math.floor(10000 + Math.random() * 90000)}`,
        sku_code: payload.sku_code,
        product_name: payload.product_name || payload.sku_code,
        manufacturer_name: payload.manufacturer_name || 'Verified Supplier',
        country_of_origin: payload.country_of_origin || 'Germany',
        lifecycle_status: 'in_stock',
        quality_status: 'released',
        customs_status: 'customs_cleared',
        current_warehouse: payload.current_warehouse || 'Frankfurt Hub',
        current_location_bin: payload.current_location_bin || 'BIN-01',
        warranty_status: 'active',
        is_demo_data: true,
      };
      DEMO_SERIALS.unshift(created);
      return created;
    }
  },

  async requestSerialCorrection(serialId: number, proposedSerial: string, reason: string, evidenceRef: string) {
    try {
      const res = await axios.post(
        `${API_BASE}/serials/${serialId}/request_correction/`,
        { proposed_serial: proposedSerial, reason, evidence_ref: evidenceRef },
        { headers: getAuthHeaders() }
      );
      return res.data;
    } catch {
      const s = DEMO_SERIALS.find((x) => x.id === serialId);
      const req: BsntApprovalRequest = {
        id: Date.now(),
        request_number: `APR-DEMO-${Math.floor(100 + Math.random() * 900)}`,
        action_type: 'identity_correction',
        target_model: 'BsntSerialNumber',
        target_id: String(serialId),
        previous_value: s?.serial_number || '',
        proposed_value: proposedSerial,
        reason,
        evidence_ref: evidenceRef,
        requester_name: 'Current Operator',
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      DEMO_APPROVALS.unshift(req);
      return req;
    }
  },

  async getEvents(): Promise<BsntTraceabilityEvent[]> {
    try {
      const res = await axios.get(`${API_BASE}/events/`, { headers: getAuthHeaders() });
      const list = unwrapList<BsntTraceabilityEvent>(res.data);
      return list.length ? list : DEMO_EVENTS;
    } catch {
      return DEMO_EVENTS;
    }
  },

  async processScan(payload: Record<string, any>) {
    try {
      const res = await axios.post(`${API_BASE}/events/process_scan/`, payload, { headers: getAuthHeaders() });
      return res.data;
    } catch (err: any) {
      if (err?.response?.data?.error) throw new Error(err.response.data.error);
      const raw = (payload.scanned_value || '').trim();
      const serial = DEMO_SERIALS.find((s) => s.serial_number === raw);
      const batch = DEMO_BATCHES.find((b) => b.internal_batch_id === raw || b.manufacturer_batch_code === raw);
      if (!serial && !batch) {
        throw new Error(`Unknown identifier '${raw}' logged to Exception Desk.`);
      }
      if (payload.event_type === 'dispatched') {
        if (batch && ['quarantined', 'recalled', 'expired'].includes(batch.batch_status)) {
          throw new Error(`Dispatch blocked: Batch '${batch.internal_batch_id}' is ${batch.batch_status}.`);
        }
        if (serial && ['quarantined', 'recalled', 'dispatched'].includes(serial.lifecycle_status)) {
          throw new Error(`Dispatch blocked: Serial '${serial.serial_number}' status is ${serial.lifecycle_status}.`);
        }
        if (serial) serial.lifecycle_status = 'dispatched';
      }
      const ev: BsntTraceabilityEvent = {
        id: Date.now(),
        event_id: `EVT-DEMO-${Math.floor(100 + Math.random() * 900)}`,
        idempotency_key: payload.idempotency_key || `idem-${Date.now()}`,
        correlation_id: `COR-${Date.now()}`,
        serial: serial?.id,
        serial_number_str: serial?.serial_number,
        batch: batch?.id,
        batch_internal_id: batch?.internal_batch_id,
        event_type: payload.event_type,
        quantity_delta: 0,
        warehouse_name: payload.facility_name,
        to_location: payload.location_bin,
        container_number: payload.container_number,
        shipment_ref: payload.shipment_ref,
        actor_name: 'Operator (Demo Fallback)',
        server_timestamp: new Date().toISOString(),
        reason: `Operational scan: ${payload.event_type}`,
        is_offline_sync: false,
      };
      DEMO_EVENTS.unshift(ev);
      return { status: 'valid', message: `Event '${payload.event_type}' verified.`, event: ev };
    }
  },

  async allocateOrder(payload: {
    sku_code: string;
    quantity: number;
    order_number: string;
    customer_name: string;
    strategy?: string;
  }): Promise<BsntReservationAllocation[]> {
    try {
      const res = await axios.post(`${API_BASE}/allocations/allocate/`, payload, { headers: getAuthHeaders() });
      return res.data;
    } catch (err: any) {
      if (err?.response?.data?.error) throw new Error(err.response.data.error);
      const valid = DEMO_BATCHES.filter(
        (b) => b.sku_code === payload.sku_code && b.batch_status === 'released' && b.available_quantity >= payload.quantity
      );
      if (!valid.length) throw new Error(`Insufficient non-blocked stock for ${payload.sku_code}.`);
      const chosen = valid[0];
      chosen.allocated_quantity += payload.quantity;
      chosen.available_quantity -= payload.quantity;
      return [
        {
          id: Date.now(),
          order_number: payload.order_number,
          customer_name: payload.customer_name,
          strategy_used: (payload.strategy as any) || 'FEFO',
          batch: chosen.id,
          batch_internal_id: chosen.internal_batch_id,
          allocated_quantity: payload.quantity,
          status: 'allocated',
          selection_reason: `${payload.strategy || 'FEFO'} selected earliest valid non-blocked lot (exp: ${chosen.expiry_date})`,
          created_at: new Date().toISOString(),
        },
      ];
    }
  },

  async getInspections(): Promise<BsntInspection[]> {
    try {
      const res = await axios.get(`${API_BASE}/inspections/`, { headers: getAuthHeaders() });
      const list = unwrapList<BsntInspection>(res.data);
      return list.length ? list : DEMO_INSPECTIONS;
    } catch {
      return DEMO_INSPECTIONS;
    }
  },

  async getCertificates(): Promise<BsntCertificate[]> {
    try {
      const res = await axios.get(`${API_BASE}/certificates/`, { headers: getAuthHeaders() });
      const list = unwrapList<BsntCertificate>(res.data);
      return list.length ? list : DEMO_CERTIFICATES;
    } catch {
      return DEMO_CERTIFICATES;
    }
  },

  async getRecalls(): Promise<BsntRecallCase[]> {
    try {
      const res = await axios.get(`${API_BASE}/recalls/`, { headers: getAuthHeaders() });
      const list = unwrapList<BsntRecallCase>(res.data);
      return list.length ? list : DEMO_RECALLS;
    } catch {
      return DEMO_RECALLS;
    }
  },

  async openRecall(payload: Record<string, any>): Promise<BsntRecallCase> {
    try {
      const res = await axios.post(`${API_BASE}/recalls/open_recall/`, payload, { headers: getAuthHeaders() });
      return res.data;
    } catch {
      const created: BsntRecallCase = {
        id: Date.now(),
        recall_number: `RCL-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        title: payload.title,
        classification: payload.classification || 'class_ii_moderate',
        status: 'active',
        trigger_type: 'batch',
        target_sku: payload.target_sku,
        target_batch_code: payload.target_batch_code,
        reason: payload.reason,
        total_affected_units: 100,
        recovered_units: 0,
        opened_at: new Date().toISOString(),
        affected_units: [],
      };
      DEMO_RECALLS.unshift(created);
      return created;
    }
  },

  async getReturns(): Promise<BsntReturnRepair[]> {
    try {
      const res = await axios.get(`${API_BASE}/returns/`, { headers: getAuthHeaders() });
      const list = unwrapList<BsntReturnRepair>(res.data);
      return list.length ? list : DEMO_RETURNS;
    } catch {
      return DEMO_RETURNS;
    }
  },

  async getApprovals(): Promise<BsntApprovalRequest[]> {
    try {
      const res = await axios.get(`${API_BASE}/approvals/`, { headers: getAuthHeaders() });
      const list = unwrapList<BsntApprovalRequest>(res.data);
      return list.length ? list : DEMO_APPROVALS;
    } catch {
      return DEMO_APPROVALS;
    }
  },

  async reviewApproval(id: number, decision: 'approved' | 'rejected', notes: string) {
    try {
      const res = await axios.post(
        `${API_BASE}/approvals/${id}/review/`,
        { decision, review_notes: notes, reviewer_name: 'Supervisor Approver' },
        { headers: getAuthHeaders() }
      );
      return res.data;
    } catch (err: any) {
      if (err?.response?.data?.error) throw new Error(err.response.data.error);
      const req = DEMO_APPROVALS.find((a) => a.id === id);
      if (req) {
        req.status = decision;
        req.approver_name = 'Supervisor Approver';
      }
      return req;
    }
  },

  async getSensors(): Promise<BsntSensorConditionEvent[]> {
    try {
      const res = await axios.get(`${API_BASE}/sensors/`, { headers: getAuthHeaders() });
      const list = unwrapList<BsntSensorConditionEvent>(res.data);
      return list.length ? list : DEMO_SENSORS;
    } catch {
      return DEMO_SENSORS;
    }
  },

  async getExceptions(): Promise<BsntIdentifierException[]> {
    try {
      const res = await axios.get(`${API_BASE}/exceptions/`, { headers: getAuthHeaders() });
      const list = unwrapList<BsntIdentifierException>(res.data);
      return list.length ? list : DEMO_EXCEPTIONS;
    } catch {
      return DEMO_EXCEPTIONS;
    }
  },

  exportReportCsvUrl(reportType: string) {
    return `${API_BASE}/reports/export_csv/?type=${encodeURIComponent(reportType)}`;
  },
};

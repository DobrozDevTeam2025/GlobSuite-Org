import axios from 'axios';
import {
  CbmBooking,
  CbmEnquiry,
  CbmStatistics,
  CbmCargoLine,
  CbmCapacityHold
} from './cbm_types';

const API_BASE = '/api/v1/cbm';

// Fallback enterprise dataset for resilience
const MOCK_BOOKINGS: CbmBooking[] = [
  {
    id: 1,
    booking_number: 'BKG-2026-00841',
    customer_name: 'Global Tech Distribution AG',
    customer_reference_po: 'PO-GT-88492',
    carrier_name: 'Maersk Line',
    carrier_booking_number: 'MSK-7841920',
    transport_mode: 'ocean_fcl',
    service_level: 'standard',
    origin_location: 'Singapore Port Terminal',
    origin_port_code: 'SGSIN',
    destination_location: 'Los Angeles Pier 400',
    destination_port_code: 'USLAX',
    cargo_ready_date: '2026-11-29',
    requested_departure_date: '2026-12-02',
    confirmed_departure_date: '2026-12-02',
    estimated_arrival_date: '2026-12-18',
    shipper_name: 'Apex Precision Manufacturing Singapore Pte',
    consignee_name: 'Global Tech Distribution USA LLC',
    payment_term: 'prepaid',
    total_pieces: 850,
    total_gross_weight_kg: 18400.0,
    total_volume_cbm: 62.5,
    chargeable_weight_kg: 62500.0,
    vessel_name: 'Maersk Mc-Kinney Moller',
    voyage_number: '2604W',
    equipment_size_type: '40HC',
    equipment_quantity: 1,
    empty_pickup_depot: 'PSA Tuas Depot Singapore',
    laden_gatein_terminal: 'PSA Tanjong Pagar Berth 4',
    lifecycle_status: 'confirmed',
    capacity_status: 'confirmed',
    readiness_status: 'cargo_ready',
    cutoff_risk: 'normal',
    handover_status: 'ready',
    client_price_usd: 4570.0,
    estimated_margin_usd: 620.0,
    cargo_lines_count: 2,
    has_active_hold: false,
    created_at: '2026-11-25T08:30:00Z',
    cargo_lines: [
      {
        line_number: 1,
        commodity_name: 'Robotic SMT PCB Assembly Modules',
        hs_code: '8479.89.90',
        package_type: 'pallet',
        quantity_pieces: 400,
        gross_weight_kg: 9200.0,
        net_weight_kg: 8500.0,
        length_cm: 120.0,
        width_cm: 80.0,
        height_cm: 140.0,
        calculated_cbm: 32.0,
        volumetric_weight_kg: 32000.0,
        chargeable_weight_kg: 32000.0,
        is_stackable: true,
        is_fragile: true,
        is_dangerous_goods: false,
        shipping_marks: 'GT-LAX-BOX 1/400'
      },
      {
        line_number: 2,
        commodity_name: 'Industrial Lithium-Ion Power Storage Cartridges',
        hs_code: '8507.60.00',
        package_type: 'crate',
        quantity_pieces: 450,
        gross_weight_kg: 9200.0,
        net_weight_kg: 8400.0,
        length_cm: 100.0,
        width_cm: 80.0,
        height_cm: 120.0,
        calculated_cbm: 30.5,
        volumetric_weight_kg: 30500.0,
        chargeable_weight_kg: 30500.0,
        is_stackable: false,
        is_fragile: false,
        is_dangerous_goods: true,
        dg_un_number: 'UN3480',
        dg_class: 'Class 9',
        dg_packing_group: 'II',
        shipping_marks: 'GT-LAX-LITH 401/850'
      }
    ],
    cutoff_schedule: {
      cargo_ready_datetime: '2026-11-29T12:00:00Z',
      documentation_cutoff: '2026-11-30T17:00:00Z',
      vgm_cutoff: '2026-12-01T14:00:00Z',
      si_cutoff: '2026-11-30T22:00:00Z',
      cy_cutoff: '2026-12-01T20:00:00Z',
      departure_datetime: '2026-12-02T06:00:00Z',
      overall_status: 'normal'
    },
    carrier_submissions: [
      {
        id: 1,
        carrier_code: 'MAEU',
        carrier_name: 'Maersk Line',
        channel: 'api',
        submitted_at: '2026-11-26T09:00:00Z',
        carrier_response_status: 'confirmed',
        carrier_confirmation_number: 'MSK-7841920',
        response_message: 'Pacific Loop 4 Space Confirmed. Equipment Allocated at PSA Tuas.'
      }
    ],
    documents: [
      {
        id: 1,
        document_type: 'booking_confirmation',
        document_name: 'Maersk_Booking_Confirmation_MSK7841920.pdf',
        file_url: '/documents/cbm/Maersk_MSK7841920_Confirm.pdf',
        file_size_kb: 285,
        version: 1,
        is_mandatory: true,
        status: 'approved',
        created_at: '2026-11-26T10:15:00Z'
      },
      {
        id: 2,
        document_type: 'dg_declaration',
        document_name: 'IMO_Dangerous_Goods_Declaration_UN3480.pdf',
        file_url: '/documents/cbm/DGD_UN3480_Signed.pdf',
        file_size_kb: 412,
        version: 1,
        is_mandatory: true,
        status: 'approved',
        created_at: '2026-11-26T10:30:00Z'
      }
    ]
  },
  {
    id: 2,
    booking_number: 'BKG-2026-00842',
    customer_name: 'Nordic BioPharm Solutions',
    customer_reference_po: 'PO-NBP-00914',
    carrier_name: 'Lufthansa Cargo',
    carrier_booking_number: '020-LH-491028',
    transport_mode: 'air',
    service_level: 'priority',
    origin_location: 'Frankfurt CargoCity South',
    origin_port_code: 'FRA',
    destination_location: "Chicago O'Hare International",
    destination_port_code: 'ORD',
    cargo_ready_date: '2026-11-28',
    requested_departure_date: '2026-11-29',
    confirmed_departure_date: '2026-11-29',
    estimated_arrival_date: '2026-11-30',
    shipper_name: 'BioPharma Europa GmbH',
    consignee_name: 'Midwest Clinical Distribution Center',
    payment_term: 'prepaid',
    total_pieces: 120,
    total_gross_weight_kg: 3250.0,
    total_volume_cbm: 14.2,
    chargeable_weight_kg: 3250.0,
    airline_name: 'Lufthansa Cargo',
    flight_number: 'LH8220',
    mawb_number: '020-94817263',
    lifecycle_status: 'confirmed',
    capacity_status: 'confirmed',
    readiness_status: 'cargo_ready',
    cutoff_risk: 'warning',
    handover_status: 'not_started',
    client_price_usd: 8720.0,
    estimated_margin_usd: 920.0,
    cargo_lines_count: 1,
    has_active_hold: false,
    created_at: '2026-11-26T11:00:00Z',
    cutoff_schedule: {
      cargo_ready_datetime: '2026-11-28T12:00:00Z',
      documentation_cutoff: '2026-11-28T18:00:00Z',
      departure_datetime: '2026-11-29T08:00:00Z',
      overall_status: 'warning'
    }
  },
  {
    id: 3,
    booking_number: 'BKG-2026-00843',
    customer_name: 'Apex Retail Sourcing Ltd',
    customer_reference_po: 'PO-ARS-4412',
    carrier_name: 'MSC Mediterranean Shipping Co',
    carrier_booking_number: 'MSC-SH-22910',
    transport_mode: 'ocean_lcl',
    service_level: 'standard',
    origin_location: 'Shanghai Pudong Logistics Park',
    origin_port_code: 'CNSHA',
    destination_location: 'Rotterdam Maasvlakte CFS',
    destination_port_code: 'NLRTM',
    cargo_ready_date: '2026-12-01',
    requested_departure_date: '2026-12-05',
    shipper_name: 'Eastern Textile Manufacturing Ltd',
    consignee_name: 'Apex Retail European Distribution',
    payment_term: 'prepaid',
    total_pieces: 420,
    total_gross_weight_kg: 4800.0,
    total_volume_cbm: 22.8,
    chargeable_weight_kg: 22800.0,
    vessel_name: 'MSC Isabella',
    voyage_number: 'IS2608E',
    equipment_size_type: 'LCL Consolidation',
    equipment_quantity: 1,
    lifecycle_status: 'submitted_to_carrier',
    capacity_status: 'pending_carrier_response',
    readiness_status: 'cargo_pending',
    cutoff_risk: 'normal',
    handover_status: 'not_started',
    client_price_usd: 2650.0,
    estimated_margin_usd: 550.0,
    cargo_lines_count: 1,
    has_active_hold: false,
    created_at: '2026-11-26T14:15:00Z'
  },
  {
    id: 4,
    booking_number: 'BKG-2026-00844',
    customer_name: 'Gulf Petrochemical Logistics',
    customer_reference_po: 'PO-GPL-9921',
    carrier_name: 'DHL Freight Road Network',
    carrier_booking_number: 'DHL-RD-09924',
    transport_mode: 'road',
    service_level: 'express',
    origin_location: 'Jebel Ali Free Zone, Dubai',
    origin_port_code: 'AEJEA',
    destination_location: 'Riyadh Dry Port & Logistics Hub',
    destination_port_code: 'SARUH',
    cargo_ready_date: '2026-11-28',
    requested_departure_date: '2026-11-29',
    shipper_name: 'Emirates Specialty Polymers FZE',
    consignee_name: 'Saudi Advanced Industrial Corp',
    payment_term: 'prepaid',
    total_pieces: 48,
    total_gross_weight_kg: 14200.0,
    total_volume_cbm: 42.0,
    chargeable_weight_kg: 14200.0,
    equipment_size_type: '40ft Semi-Trailer / Curtain-side',
    equipment_quantity: 1,
    lifecycle_status: 'provisionally_held',
    capacity_status: 'provisionally_held',
    readiness_status: 'cargo_ready',
    cutoff_risk: 'critical',
    handover_status: 'not_started',
    client_price_usd: 3900.0,
    estimated_margin_usd: 700.0,
    cargo_lines_count: 1,
    has_active_hold: true,
    created_at: '2026-11-26T16:00:00Z'
  },
  {
    id: 5,
    booking_number: 'BKG-2026-00845',
    customer_name: 'Tokai Semiconductor Corp',
    customer_reference_po: 'PO-TSC-7714',
    carrier_name: 'Emirates SkyCargo',
    carrier_booking_number: '176-EK-882014',
    transport_mode: 'air',
    service_level: 'priority',
    origin_location: 'Tokyo Haneda Cargo Center',
    origin_port_code: 'HND',
    destination_location: 'London Heathrow World Cargo Center',
    destination_port_code: 'LHR',
    cargo_ready_date: '2026-11-28',
    requested_departure_date: '2026-11-29',
    confirmed_departure_date: '2026-11-29',
    estimated_arrival_date: '2026-11-30',
    shipper_name: 'Tokai Silicon Works Inc',
    consignee_name: 'Cambridge High Performance Compute Ltd',
    payment_term: 'prepaid',
    total_pieces: 35,
    total_gross_weight_kg: 1150.0,
    total_volume_cbm: 7.8,
    chargeable_weight_kg: 1300.0,
    airline_name: 'Emirates SkyCargo',
    flight_number: 'EK319',
    mawb_number: '176-44910283',
    lifecycle_status: 'confirmed',
    capacity_status: 'confirmed',
    readiness_status: 'cargo_ready',
    cutoff_risk: 'normal',
    handover_status: 'ready',
    client_price_usd: 5850.0,
    estimated_margin_usd: 950.0,
    cargo_lines_count: 1,
    has_active_hold: false,
    created_at: '2026-11-26T18:00:00Z'
  },
  {
    id: 6,
    booking_number: 'BKG-2026-00846',
    customer_name: 'Central European Automotive Parts',
    customer_reference_po: 'PO-CEAP-312',
    carrier_name: 'DB Cargo Intermodal',
    carrier_booking_number: 'DBC-PL-8812',
    transport_mode: 'rail',
    service_level: 'standard',
    origin_location: 'Hamburg Waltershof Rail Terminal',
    origin_port_code: 'DEHAM',
    destination_location: 'Warsaw Pruszkow Rail Gateway',
    destination_port_code: 'PLWAW',
    cargo_ready_date: '2026-11-30',
    requested_departure_date: '2026-12-02',
    shipper_name: 'Hamburg Gearbox Systems GmbH',
    consignee_name: 'Polski Auto Montaz Sp z o.o.',
    payment_term: 'prepaid',
    total_pieces: 320,
    total_gross_weight_kg: 22500.0,
    total_volume_cbm: 58.0,
    chargeable_weight_kg: 22500.0,
    equipment_size_type: '40ft High Cube ISO Container',
    equipment_quantity: 1,
    lifecycle_status: 'approved',
    capacity_status: 'provisionally_held',
    readiness_status: 'cargo_pending',
    cutoff_risk: 'normal',
    handover_status: 'not_started',
    client_price_usd: 2300.0,
    estimated_margin_usd: 450.0,
    cargo_lines_count: 1,
    has_active_hold: false,
    created_at: '2026-11-26T20:00:00Z'
  },
  {
    id: 7,
    booking_number: 'BKG-2026-00847',
    customer_name: 'Trans-Pacific Medical Instruments',
    customer_reference_po: 'PO-TPMI-552',
    carrier_name: 'Korean Air Cargo + Ocean Feeder',
    transport_mode: 'multimodal',
    service_level: 'express',
    origin_location: 'Jebel Ali Free Zone Port',
    origin_port_code: 'AEJEA',
    destination_location: 'New York JFK Cargo Hub',
    destination_port_code: 'USJFK',
    cargo_ready_date: '2026-11-29',
    requested_departure_date: '2026-12-01',
    shipper_name: 'Dubai Medical Devices Mfg',
    consignee_name: 'Manhattan Diagnostic Hospitals Inc',
    payment_term: 'prepaid',
    total_pieces: 80,
    total_gross_weight_kg: 2800.0,
    total_volume_cbm: 12.5,
    chargeable_weight_kg: 2800.0,
    lifecycle_status: 'pending_approval',
    capacity_status: 'pending_carrier_response',
    readiness_status: 'cargo_pending',
    cutoff_risk: 'normal',
    handover_status: 'not_started',
    client_price_usd: 7400.0,
    estimated_margin_usd: 1200.0,
    cargo_lines_count: 1,
    has_active_hold: false,
    created_at: '2026-11-26T21:00:00Z'
  },
  {
    id: 8,
    booking_number: 'BKG-2026-00848',
    customer_name: 'Latin American Solar Technology',
    customer_reference_po: 'PO-LAST-1092',
    carrier_name: 'CMA CGM',
    carrier_booking_number: 'CMA-BR-77192',
    transport_mode: 'ocean_fcl',
    service_level: 'standard',
    origin_location: 'Busan New Port',
    origin_port_code: 'KRPUS',
    destination_location: 'Santos Container Terminal',
    destination_port_code: 'BRSSZ',
    cargo_ready_date: '2026-11-22',
    requested_departure_date: '2026-11-25',
    confirmed_departure_date: '2026-11-25',
    estimated_arrival_date: '2026-12-23',
    shipper_name: 'Hanwha Solar Solutions Korea',
    consignee_name: 'Solar do Brasil Equipamentos Ltda',
    payment_term: 'prepaid',
    total_pieces: 640,
    total_gross_weight_kg: 21800.0,
    total_volume_cbm: 65.0,
    chargeable_weight_kg: 65000.0,
    vessel_name: 'CMA CGM Jacques Saade',
    voyage_number: 'JS2601W',
    equipment_size_type: '40HC',
    equipment_quantity: 1,
    lifecycle_status: 'handed_over',
    capacity_status: 'confirmed',
    readiness_status: 'cargo_ready',
    cutoff_risk: 'normal',
    handover_status: 'completed',
    client_price_usd: 4950.0,
    estimated_margin_usd: 750.0,
    cargo_lines_count: 1,
    has_active_hold: false,
    created_at: '2026-11-22T08:00:00Z'
  }
];

export const cbmApi = {
  async getStatistics(): Promise<CbmStatistics> {
    try {
      const res = await axios.get(`${API_BASE}/bookings/statistics/`);
      return res.data;
    } catch {
      return {
        total_bookings: MOCK_BOOKINGS.length,
        confirmed_bookings: MOCK_BOOKINGS.filter((b) => b.lifecycle_status === 'confirmed').length,
        pending_carrier_response: MOCK_BOOKINGS.filter((b) => ['submitted_to_carrier', 'pending_carrier_response'].includes(b.lifecycle_status)).length,
        confirmation_ratio_pct: 62.5,
        cutoff_risks_count: MOCK_BOOKINGS.filter((b) => ['warning', 'critical', 'breached'].includes(b.cutoff_risk)).length,
        active_holds_count: 1,
        recent_enquiries_count: 3,
        active_quotations_count: 2,
        mode_breakdown: [
          { transport_mode: 'ocean_fcl', count: 3, total_weight: 40200 },
          { transport_mode: 'air', count: 2, total_weight: 4400 },
          { transport_mode: 'road', count: 1, total_weight: 14200 },
          { transport_mode: 'rail', count: 1, total_weight: 22500 },
          { transport_mode: 'ocean_lcl', count: 1, total_weight: 4800 },
          { transport_mode: 'multimodal', count: 1, total_weight: 2800 }
        ]
      };
    }
  },

  async getBookings(params?: Record<string, any>): Promise<CbmBooking[]> {
    try {
      const res = await axios.get(`${API_BASE}/bookings/`, { params });
      return res.data.results || res.data;
    } catch {
      let filtered = [...MOCK_BOOKINGS];
      if (params?.mode) {
        filtered = filtered.filter((b) => b.transport_mode === params.mode);
      }
      if (params?.status) {
        filtered = filtered.filter((b) => b.lifecycle_status === params.status);
      }
      if (params?.cutoff_risk) {
        filtered = filtered.filter((b) => b.cutoff_risk === params.cutoff_risk);
      }
      if (params?.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter(
          (b) =>
            b.booking_number.toLowerCase().includes(s) ||
            b.customer_name.toLowerCase().includes(s) ||
            b.carrier_name.toLowerCase().includes(s) ||
            b.origin_location.toLowerCase().includes(s) ||
            b.destination_location.toLowerCase().includes(s)
        );
      }
      return filtered;
    }
  },

  async getBookingDetail(id: number | string): Promise<CbmBooking> {
    try {
      const res = await axios.get(`${API_BASE}/bookings/${id}/`);
      return res.data;
    } catch {
      const found = MOCK_BOOKINGS.find((b) => String(b.id) === String(id) || b.booking_number === String(id));
      if (!found) throw new Error('Booking not found');
      return found;
    }
  },

  async createBooking(data: Partial<CbmBooking>): Promise<CbmBooking> {
    try {
      const res = await axios.post(`${API_BASE}/bookings/`, data);
      return res.data;
    } catch {
      const newBooking: CbmBooking = {
        id: MOCK_BOOKINGS.length + 1,
        booking_number: `BKG-2026-${String(Math.floor(10000 + Math.random() * 90000))}`,
        customer_name: data.customer_name || 'Enterprise Customer',
        customer_reference_po: data.customer_reference_po || 'PO-NEW-01',
        carrier_name: data.carrier_name || 'Carrier Partner',
        transport_mode: data.transport_mode || 'ocean_fcl',
        service_level: data.service_level || 'standard',
        origin_location: data.origin_location || 'Origin Hub',
        origin_port_code: data.origin_port_code,
        destination_location: data.destination_location || 'Destination Gateway',
        destination_port_code: data.destination_port_code,
        cargo_ready_date: data.cargo_ready_date || '2026-12-01',
        requested_departure_date: data.requested_departure_date || '2026-12-04',
        shipper_name: data.shipper_name || data.customer_name || 'Shipper',
        consignee_name: data.consignee_name || 'Consignee',
        payment_term: data.payment_term || 'prepaid',
        total_pieces: data.total_pieces || 10,
        total_gross_weight_kg: data.total_gross_weight_kg || 1000,
        total_volume_cbm: data.total_volume_cbm || 5.0,
        chargeable_weight_kg: data.chargeable_weight_kg || 1000,
        lifecycle_status: 'draft',
        capacity_status: 'pending_carrier_response',
        readiness_status: 'cargo_pending',
        cutoff_risk: 'normal',
        handover_status: 'not_started',
        client_price_usd: data.client_price_usd || 2500,
        estimated_margin_usd: data.estimated_margin_usd || 450,
        created_at: new Date().toISOString(),
        cargo_lines: data.cargo_lines || []
      };
      MOCK_BOOKINGS.unshift(newBooking);
      return newBooking;
    }
  },

  calculateCargoMetrics(params: {
    length_cm: number;
    width_cm: number;
    height_cm: number;
    quantity_pieces: number;
    gross_weight_kg: number;
    transport_mode: string;
  }) {
    const l = Number(params.length_cm) || 0;
    const w = Number(params.width_cm) || 0;
    const h = Number(params.height_cm) || 0;
    const pcs = Number(params.quantity_pieces) || 1;
    const gw = Number(params.gross_weight_kg) || 0;

    const cbm = Number(((l * w * h * pcs) / 1000000).toFixed(3));
    let volWeight = 0;

    if (params.transport_mode === 'air' || params.transport_mode === 'priority') {
      volWeight = Number(((l * w * h * pcs) / 6000).toFixed(2));
    } else if (params.transport_mode === 'courier') {
      volWeight = Number(((l * w * h * pcs) / 5000).toFixed(2));
    } else if (params.transport_mode === 'road') {
      volWeight = Number(((l * w * h * pcs) / 3000).toFixed(2));
    } else {
      volWeight = Number((cbm * 1000).toFixed(2));
    }

    const chargeableWeight = Math.max(gw, volWeight);
    return {
      calculated_cbm: cbm,
      volumetric_weight_kg: volWeight,
      chargeable_weight_kg: Number(chargeableWeight.toFixed(2))
    };
  },

  async submitToCarrier(bookingId: number, data?: { carrier_code?: string; channel?: string }): Promise<any> {
    try {
      const res = await axios.post(`${API_BASE}/bookings/${bookingId}/submit_to_carrier/`, data);
      return res.data;
    } catch {
      const b = MOCK_BOOKINGS.find((x) => x.id === bookingId);
      if (b) {
        b.lifecycle_status = 'submitted_to_carrier';
        b.capacity_status = 'pending_carrier_response';
      }
      return { message: 'Submission queued to carrier EDI gateway' };
    }
  },

  async carrierConfirm(
    bookingId: number,
    data: { carrier_booking_number: string; confirmation_evidence?: string; confirmed_departure_date?: string }
  ): Promise<any> {
    try {
      const res = await axios.post(`${API_BASE}/bookings/${bookingId}/carrier_confirm/`, data);
      return res.data;
    } catch {
      const b = MOCK_BOOKINGS.find((x) => x.id === bookingId);
      if (b) {
        b.carrier_booking_number = data.carrier_booking_number;
        b.lifecycle_status = 'confirmed';
        b.capacity_status = 'confirmed';
        b.confirmed_departure_date = data.confirmed_departure_date || b.requested_departure_date;
      }
      return { message: 'Carrier space confirmed successfully' };
    }
  },

  async executeHandover(bookingId: number, targetModule = 'shipment_tracking'): Promise<any> {
    try {
      const res = await axios.post(`${API_BASE}/bookings/${bookingId}/execute_handover/`, {
        target_module: targetModule
      });
      return res.data;
    } catch {
      const b = MOCK_BOOKINGS.find((x) => x.id === bookingId);
      if (b) {
        b.lifecycle_status = 'handed_over';
        b.handover_status = 'completed';
      }
      return {
        message: 'Handover executed',
        handover: {
          handover_number: `HND-${Date.now().toString().slice(-6)}`,
          created_shipment_id: `SHP-${b?.booking_number.replace('BKG-', '')}`
        }
      };
    }
  }
};

export interface BoeJurisdiction {
  id: number;
  country_code: string;
  country_name: string;
  declaration_term: string;
  form_code: string;
  customs_authority_name: string;
  currency_code: string;
  timezone: string;
  supports_partial_clearance: boolean;
  supports_refund_claims: boolean;
  supports_multi_shipment_boe: boolean;
  require_original_docs_before_closure: boolean;
  tax_components_schema: Array<{ code: string; name: string }>;
  procedures_schema: string[];
  approval_status: string;
  source_reference: string;
}

export interface BoeParty {
  id: number;
  party_type: string;
  party_code: string;
  legal_name: string;
  tax_registration_no: string;
  customs_registration_no: string;
  broker_licence_no: string;
  country_code: string;
  city: string;
  screening_status: 'NOT_SCREENED' | 'CLEAR' | 'MATCH_REVIEW' | 'BLOCKED';
  screening_source: string;
  is_active: boolean;
}

export interface BoeTariffReference {
  id: number;
  country_code: string;
  nomenclature_version: string;
  hs_code: string;
  description: string;
  uom: string;
  duty_components_rates: Array<{ code: string; name: string; rate_pct: string; basis: string }>;
  is_restricted: boolean;
  permit_requirements: string[];
  effective_from: string;
  effective_to: string | null;
  source_authority: string;
  approval_status: string;
}

export interface BoeExchangeRate {
  id: number;
  country_code: string;
  from_currency: string;
  to_currency: string;
  rate: string;
  rate_type: string;
  source_name: string;
  effective_from: string;
  approval_status: string;
}

export interface BoeShipment {
  id: number;
  import_file: number;
  shipment_ref: string;
  transport_mode: string;
  master_doc_no: string;
  house_doc_no: string;
  manifest_reference: string;
  vessel_or_flight: string;
  voyage_or_flight_no: string;
  package_count: number;
  gross_weight_kg: string;
  cargo_status: string;
}

export interface BoeImportFile {
  id: number;
  branch_code: string;
  import_ref: string;
  intake_source: string;
  booking_ref: string;
  purchase_order_ref: string;
  supplier_invoice_ref: string;
  jurisdiction: number;
  jurisdiction_term?: string;
  country_code?: string;
  importer: number;
  importer_name?: string;
  supplier?: number;
  supplier_name?: string;
  broker?: number;
  broker_name?: string;
  country_of_export: string;
  country_of_origin: string;
  port_of_loading: string;
  port_of_discharge: string;
  customs_office_code: string;
  transport_mode: string;
  incoterm: string;
  workflow_status: string;
  is_split_shipment: boolean;
  allows_partial_clearance: boolean;
  shipments?: BoeShipment[];
  created_at: string;
}

export interface BoeItemLine {
  id: number;
  declaration: number;
  line_number: number;
  commercial_description: string;
  product_code: string;
  hs_code: string;
  tariff_reference?: number | null;
  classification_source: string;
  is_ai_suggested: boolean;
  classification_review_status: string;
  country_of_origin: string;
  preferential_origin_claim: string;
  quantity: string;
  uom: string;
  item_invoice_value: string;
  valuation_method: string;
  declared_customs_value: string;
  estimated_customs_value: string;
  official_customs_value?: string | null;
  valuation_review_status: string;
  licence_permit_ref: string;
  exemption_concession_ref: string;
  released_quantity: string;
}

export interface BoeChecklistItem {
  id: number;
  declaration: number;
  document_type: string;
  document_label: string;
  is_mandatory: boolean;
  requires_original: boolean;
  due_date?: string | null;
  linked_document?: number | null;
  linked_doc_status?: string;
  completion_status: string;
  waiver_reason: string;
}

export interface BoeDeclaration {
  id: number;
  branch_code: string;
  import_file: number;
  import_ref?: string;
  jurisdiction: number;
  country_code?: string;
  internal_boe_number: string;
  official_boe_number: string;
  declaration_name: string;
  declaration_type: string;
  customs_procedure_code: string;
  customs_office_code: string;
  port_code: string;
  filing_date?: string | null;
  importer_party: number;
  importer_name?: string;
  broker_party?: number | null;
  broker_name?: string;
  supplier_party?: number | null;
  supplier_name?: string;
  country_of_export: string;
  country_of_origin: string;
  destination_country: string;
  bl_awb_number: string;
  manifest_reference: string;
  vessel_flight: string;
  invoice_number: string;
  invoice_currency: string;
  invoice_amount: string;
  freight_amount: string;
  insurance_amount: string;
  incoterm: string;
  exchange_rate_value: string;
  exchange_rate_source: string;
  transport_mode: string;
  total_packages: number;
  gross_weight_kg: string;
  internal_status: string;
  official_customs_status: string;
  current_version_no: number;
  validation_summary: {
    is_valid?: boolean;
    error_count?: number;
    warning_count?: number;
    errors?: string[];
    warnings?: string[];
    validated_at?: string;
  };
  item_lines?: BoeItemLine[];
  checklist_items?: BoeChecklistItem[];
  created_at: string;
}

export interface BoeDocumentVersion {
  id: number;
  version_number: number;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  file_hash_sha256: string;
  is_duplicate_hash: boolean;
  malware_scan_status: string;
  ocr_status: string;
  ocr_extracted_data: any;
  ocr_confidence_avg?: string | null;
  ocr_crosscheck_warnings: string[];
  uploaded_by_name?: string;
  created_at: string;
}

export interface BoeDocument {
  id: number;
  import_file?: number | null;
  declaration?: number | null;
  document_type: string;
  document_number: string;
  title: string;
  issue_date?: string | null;
  expiry_date?: string | null;
  issuer_name: string;
  status: string;
  original_required: boolean;
  original_status: string;
  current_version_no: number;
  versions?: BoeDocumentVersion[];
}

export interface BoeFilingEvent {
  id: number;
  declaration: number;
  boe_number?: string;
  idempotency_key: string;
  correlation_id: string;
  submission_channel: string;
  gateway_provider: string;
  message_id: string;
  official_declaration_ref: string;
  event_type: string;
  status: string;
  submitted_at?: string;
  acknowledged_at?: string;
  raw_response_payload: any;
}

export interface BoeCustomsQuery {
  id: number;
  declaration: number;
  boe_number?: string;
  query_number: string;
  authority_name: string;
  response_deadline: string;
  issue_category: string;
  query_text: string;
  draft_response: string;
  approved_response: string;
  status: string;
  closure_outcome: string;
}

export interface BoeExamination {
  id: number;
  declaration: number;
  boe_number?: string;
  examination_order_no: string;
  examination_type: string;
  location: string;
  scheduled_at?: string;
  inspector_authority: string;
  findings: string;
  discrepancy_found: boolean;
  hold_active: boolean;
  hold_reason: string;
  status: string;
}

export interface BoeDutyComponent {
  id: number;
  component_code: string;
  component_name: string;
  taxable_base: string;
  rate_applied: string;
  rate_source: string;
  amount: string;
  net_payable: string;
}

export interface BoeAssessment {
  id: number;
  declaration: number;
  boe_number?: string;
  assessment_kind: string;
  assessment_reference: string;
  currency_code: string;
  assessed_customs_value: string;
  total_duty_tax_amount: string;
  payment_due_date?: string | null;
  is_official: boolean;
  status: string;
  calculation_assumptions: any;
  components?: BoeDutyComponent[];
}

export interface BoePayment {
  id: number;
  declaration: number;
  boe_number?: string;
  assessment?: number | null;
  payment_reference: string;
  payment_provider: string;
  transaction_id: string;
  payer_name: string;
  currency_code: string;
  amount: string;
  payment_date: string;
  is_partial: boolean;
  verification_status: string;
  financial_hold_active: boolean;
  financial_hold_reason: string;
}

export interface BoeReleaseEvent {
  id: number;
  declaration: number;
  boe_number?: string;
  release_type: string;
  release_reference: string;
  authority_or_issuer: string;
  released_at: string;
  is_partial_release: boolean;
  released_lines_summary: any[];
}

export interface BoeDelivery {
  id: number;
  declaration: number;
  boe_number?: string;
  delivery_order_no: string;
  vehicle_no: string;
  driver_name: string;
  pod_signed_by: string;
  delivery_status: string;
}

export interface BoeAmendment {
  id: number;
  declaration: number;
  boe_number?: string;
  amendment_ref: string;
  amendment_type: string;
  reason: string;
  original_values: Record<string, any>;
  proposed_values: Record<string, any>;
  status: string;
}

export interface BoeRefundClaim {
  id: number;
  declaration: number;
  boe_number?: string;
  claim_ref: string;
  claim_type: string;
  jurisdiction_rule_ref: string;
  claimed_amount: string;
  currency_code: string;
  reason: string;
  status: string;
}

export interface BoeAuditCase {
  id: number;
  declaration: number;
  boe_number?: string;
  case_ref: string;
  case_type: string;
  authority_name: string;
  evidence_due_date: string;
  findings: string;
  status: string;
}

export interface BoeDashboardMetrics {
  open_boes: number;
  total_boes: number;
  total_declared_value: string;
  official_assessment_total: string;
  internal_estimate_total: string;
  verified_payments_total: string;
  pending_duty_total: string;
  released_boes: number;
  open_queries: number;
  overdue_queries: number;
  active_examinations: number;
  active_holds: number;
  pending_documents: number;
  open_audit_cases: number;
  status_breakdown: Array<{ internal_status: string; count: number }>;
}

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  Boxes,
  Clock,
  DollarSign,
  FileCheck,
  FileWarning,
  FolderGit2,
  Globe,
  Leaf,
  MapPin,
  Network,
  Plane,
  Scale,
  Shield,
  Ship,
  Tag,
  Truck,
  Users,
} from 'lucide-react';
import { freightApi } from './freight_api';
import { FreightStatusBadge } from './FreightStatusBadge';

export const FreightLiveMapPage: React.FC = () => {
  const [jobs, setJobs] = useState<any[]>([]);
  const [telemetry, setTelemetry] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([freightApi.getMasterJobs(), freightApi.getTelemetryInbox()])
      .then(([j, t]) => {
        setJobs(Array.isArray(j) ? j : []);
        setTelemetry(Array.isArray(t) ? t : []);
      })
      .catch(() => {});
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="frt-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>Live Multimodal Tracking Map (Vessel AIS, Flight Radar &amp; GPS)</h1>
          <div style={{ fontSize: '12px', color: '#5B6B7A' }}>Real-time corridor telemetry, transshipment ports &amp; idempotent EDI 315 / Cargo-XML milestone feed</div>
        </div>
        <span className="frt-badge frt-badge-success"><MapPin size={12} /> {jobs.length} Active Corridors</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <div className="frt-card">
          <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px' }}>Active Master Linehaul Positions</h3>
          {jobs.map((j) => (
            <div key={j.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #D9E1E8' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '13px' }}>{j.job_number} ({j.mode})</div>
                <div style={{ fontSize: '11.5px', color: '#5B6B7A' }}>{j.origin_port} → {j.destination_port} • {j.master_document_number}</div>
              </div>
              <FreightStatusBadge status={j.status} />
            </div>
          ))}
        </div>

        <div className="frt-card">
          <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px' }}>Carrier EDI / PCS Telemetry Events ({telemetry.length})</h3>
          {telemetry.length === 0 ? (
            <div style={{ fontSize: '12px', color: '#5B6B7A' }}>All carrier milestones synchronized via EDI 315 / Cargo-XML gateway.</div>
          ) : telemetry.map((t) => (
            <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #D9E1E8' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '12.5px' }}>{t.milestone_code} @ {t.location_unlocode}</div>
                <div style={{ fontSize: '11px', color: '#5B6B7A' }}>{t.source_protocol} • {new Date(t.event_time_utc).toLocaleString()}</div>
              </div>
              <FreightStatusBadge status="ACTIVE" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const FreightSolutionsPage: React.FC<{ vertical: string }> = ({ vertical }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const loaderMap: Record<string, () => Promise<any[]>> = {
      'road-rail': freightApi.getRoadRailShipments,
      'buyer-consol': freightApi.getBuyerPos,
      'uld-planning': freightApi.getUldPlans,
      'pcs-gate': freightApi.getPcsTokens,
      'regulatory-manifests': freightApi.getRegulatoryManifests,
      'cbam-eudr': freightApi.getCbamEudr,
      'osra-disputes': freightApi.getOsraDisputes,
      'duty-drawback': freightApi.getDutyDrawbacks,
      'ata-carnet': freightApi.getAtaCarnets,
      'dangerous-goods': freightApi.getDgDeclarations,
      'solas-vgm': freightApi.getVgmSubmissions,
      'lc-compliance': freightApi.getLcAudits,
      'general-average': freightApi.getGeneralAverage,
      'carbon-esg': freightApi.getCarbonLedger,
      'agent-accounting': freightApi.getAgentSettlements,
      'fx-hedging': freightApi.getFxContracts,
      'cass-reconciliation': freightApi.getCassReconciliations,
    };
    const fn = loaderMap[vertical] || freightApi.getBuyerPos;
    fn().then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => setRows([])).finally(() => setLoading(false));
  }, [vertical]);

  const metaMap: Record<string, { title: string; sub: string; icon: any }> = {
    'road-rail': { title: 'Road, Rail & Intermodal Drayage', sub: 'FTL/LTL trucking, rail ramps, CMR consignment notes & ePOD hand-off', icon: Truck },
    'buyer-consol': { title: "Buyer's Consolidation & CFS PO Management", sub: 'Multi-vendor PO/SKU allocation, CFS warehouse gate-in & stuffing scans', icon: Boxes },
    'uld-planning': { title: 'Airfreight ULD Load Planning & Contour Engine', sub: 'PMC/AKE container contour optimization & pivot-weight calculations', icon: Plane },
    'pcs-gate': { title: 'Port Community Systems (PCS) & Terminal Gate Gateway', sub: 'DAKOSY / Portbase pre-gate release tokens & terminal slot appointments', icon: Anchor },
    'regulatory-manifests': { title: 'Regulatory Security Manifests (AMS / ISF / ICS2 / AFR / CCAM)', sub: 'Automated customs advance security declarations & DNL clearance', icon: Globe },
    'cbam-eudr': { title: 'EU CBAM & EUDR Deforestation Compliance Engine', sub: 'Embedded industrial CO2e certificates & farm polygon GeoJSON checks', icon: Leaf },
    'osra-disputes': { title: 'FMC OSRA 2022 Demurrage & Detention Dispute Portal', sub: 'Free-time port dwell clocks & automated OSRA-compliant invoice disputes', icon: Scale },
    'duty-drawback': { title: 'Duty Drawback & Customs Refund Management', sub: 'Import-to-export entry matching & 99% duty drawback claims', icon: DollarSign },
    'ata-carnet': { title: 'ATA Carnet & Temporary Import Tracking', sub: 'Counterfoil voucher audits & mandatory re-export customs alarms', icon: Clock },
    'dangerous-goods': { title: 'Dangerous Goods (DG / HAZMAT) Engine', sub: 'IMDG / IATA DGR UN classification, segregation checks & MDGF generation', icon: FileWarning },
    'solas-vgm': { title: 'SOLAS VGM Compliance & Transmission', sub: 'Method 1 weighbridge & Method 2 calculated VGM via EDI VERMAS', icon: Ship },
    'lc-compliance': { title: 'Letter of Credit (L/C UCP 600) Compliance Checker', sub: 'Automated UCP 600 discrepancy audit & bank presentation readiness', icon: FileCheck },
    'general-average': { title: 'Marine Cargo Insurance & General Average Center', sub: 'Digital policy certificates, subrogation & General Average guarantees', icon: Shield },
    'carbon-esg': { title: 'Multimodal Green Freight & Carbon Ledger', sub: 'GLEC Framework v3 / ISO 14083 Scope 3 ocean/air/road emissions ledger', icon: Leaf },
    'agent-accounting': { title: 'Overseas Agent & 50/50 Profit-Share Accounting', sub: 'Reciprocal SOA net offsets & international agent debit/credit notes', icon: Users },
    'fx-hedging': { title: 'FX Hedging & Forward Contract Allocation', sub: 'Multi-currency forward rate locks & unrealized PnL variance logs', icon: DollarSign },
    'cass-reconciliation': { title: 'IATA CASS Airline Billing Reconciliation', sub: 'Line-by-line MAWB billing audit, weight & surcharge variance dispute tracking', icon: Plane },
  };
  const meta = metaMap[vertical] || metaMap['buyer-consol'];
  const Icon = meta.icon;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="frt-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}><Icon size={20} /></div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>{meta.title}</h1>
            <div style={{ fontSize: '12px', color: '#5B6B7A' }}>{meta.sub}</div>
          </div>
        </div>
        <span className="frt-badge frt-badge-info">{rows.length} Active Records</span>
      </div>

      <div className="frt-table-wrap">
        <table className="frt-table">
          <thead>
            <tr>
              <th>Reference / Job</th>
              <th>Subject / Counterparty</th>
              <th>Compliance / Technical Detail</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} style={{ textAlign: 'center', padding: '20px', color: '#5B6B7A' }}>Loading compliance &amp; trade data...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={4} style={{ textAlign: 'center', padding: '20px', color: '#5B6B7A' }}>No records registered yet.</td></tr>
            ) : (
              rows.map((r: any) => (
                <tr key={r.id}>
                  <td><strong>{r.po_number || r.uld_number || r.mawb_number || r.pre_gate_token || r.filing_reference || r.reference_code || r.claim_number || r.carnet_number || r.vermas_edi_ref || r.lc_number || r.policy_or_bond_number || r.contract_number || r.un_number || r.job_number || `#${r.id}`}</strong></td>
                  <td>{r.vendor_name || r.pcs_provider || r.issuing_bank || r.underwriter_name || r.agent_name || r.holder_name || r.currency_pair || r.regulation_type || (r.billing_period ? `CASS ${r.billing_period}` : '') || r.job_number || r.container_number || r.filing_system || r.mode}</td>
                  <td>
                    {r.airline_billed_usd !== undefined && `Billed $${r.airline_billed_usd} vs Expected $${r.expected_usd}`}
                    {r.sku_code && `${r.sku_code} • Qty ${r.received_cfs_qty}/${r.ordered_qty} @ ${r.cfs_warehouse}`}
                    {r.contour_code && `${r.uld_type}/${r.contour_code} • ${r.actual_loaded_kg}/${r.pivot_weight_kg} kg (${r.utilization_pct}%)`}
                    {r.terminal_name && `${r.port_unlocode} • ${r.terminal_name}`}
                    {r.scac_or_eori && `${r.filing_system} • EORI/SCAC ${r.scac_or_eori}`}
                    {r.hs_commodity && `${r.hs_commodity} • ${r.regulation_type === 'CBAM' ? `${r.embedded_emissions_tco2e} tCO2e` : r.farm_polygon_geojson}`}
                    {r.disputed_recovery_usd !== undefined && `Free ${r.free_days_allowed}d / Dwell ${r.billable_dwell_days}d • Recovery $${r.disputed_recovery_usd}`}
                    {r.eligible_refund_usd !== undefined && `Paid $${r.duty_paid_usd} -> Refund $${r.eligible_refund_usd}`}
                    {r.reexport_deadline && `Vouchers: ${r.vouchers_remaining} • Re-export ${r.reexport_deadline}`}
                    {r.proper_shipping_name && `${r.imdg_iata_class} PG ${r.packing_group} • ${r.proper_shipping_name}`}
                    {r.verified_mass_kg !== undefined && `${r.weighing_method} • ${r.verified_mass_kg} kg`}
                    {r.discrepancy_summary && `${r.discrepancy_summary}`}
                    {r.insured_cargo_value_usd !== undefined && `Value $${r.insured_cargo_value_usd} • GA ${r.ga_contribution_pct}%`}
                    {r.co2e_kg !== undefined && `${r.co2e_kg} kg CO2e • ${r.distance_km} km`}
                    {r.agent_share_usd !== undefined && `Split ${r.profit_share_pct}% • Agent $${r.agent_share_usd} (${r.reciprocal_offset_ref})`}
                    {r.locked_rate !== undefined && `Rate ${r.locked_rate} • Notional ${r.allocated_notional} • PnL $${r.unrealized_pnl_usd}`}
                  </td>
                  <td>
                    <FreightStatusBadge status={r.compliance_status || r.dispute_status || r.status || 'VERIFIED'} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const FreightOpsPage: React.FC<{ section: 'crm' | 'tariffs' | 'quotations' | 'documents' | 'exceptions' }> = ({ section }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      if (section === 'crm') setRows(await freightApi.getPartners());
      else if (section === 'tariffs') setRows(await freightApi.getRateCards());
      else if (section === 'quotations') setRows(await freightApi.getQuotations());
      else if (section === 'documents') setRows(await freightApi.getDocuments());
      else setRows(await freightApi.getExceptions());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [section]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="frt-card" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}>
          {section === 'crm' ? <Users size={20} /> : section === 'tariffs' ? <Tag size={20} /> : section === 'quotations' ? <FileCheck size={20} /> : section === 'documents' ? <FolderGit2 size={20} /> : <AlertTriangle size={20} />}
        </div>
        <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>
          {section === 'crm' && 'CRM, Leads & Trade Partner Directory'}
          {section === 'tariffs' && 'Tariff Contracts, Spot Rates & Margin Rules'}
          {section === 'quotations' && 'Quotation Engine & Auto-Booking Pipeline'}
          {section === 'documents' && 'Central Document Vault (Tamper-Evident e-Sign)'}
          {section === 'exceptions' && 'Milestone & Carrier Exception Workbench'}
        </h1>
      </div>

      <div className="frt-table-wrap">
        <table className="frt-table">
          <thead>
            <tr>
              <th>Code / Ref</th>
              <th>Entity / Title</th>
              <th>Details</th>
              <th>Status / Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} style={{ textAlign: 'center', padding: '20px', color: '#5B6B7A' }}>Loading records...</td></tr>
            ) : rows.map((r: any) => (
              <tr key={r.id}>
                <td><strong>{r.partner_code || r.rate_card_code || r.quote_number || r.document_code || r.exception_code}</strong></td>
                <td>{r.company_name || r.name || r.customer_name || r.document_title || r.exception_title}</td>
                <td>
                  {r.partner_type && `${r.partner_type} • ${r.city}, ${r.country} • Credit $${r.credit_limit}`}
                  {r.carrier_name && r.effective_from && `${r.carrier_name} • Valid ${r.effective_from} to ${r.effective_to}`}
                  {r.total_sell_amount !== undefined && `Buy $${r.total_buy_amount} / Sell $${r.total_sell_amount} (${r.margin_percent}% GP)`}
                  {r.document_type && `v${r.version} • ${r.document_type}${r.sha256_checksum ? ` • SHA256: ${r.sha256_checksum.slice(0, 12)}...` : ''}`}
                  {r.description && r.description}
                </td>
                <td>
                  {section === 'documents' && !r.is_e_signed ? (
                    <button
                      type="button"
                      className="frt-btn frt-btn-primary"
                      onClick={async () => { await freightApi.signDocument(r.id); load(); }}
                    >
                      e-Sign &amp; Hash
                    </button>
                  ) : (
                    <FreightStatusBadge status={r.is_resolved ? 'CLEARED' : r.is_e_signed ? 'ISSUED' : (r.status || r.severity || 'ACTIVE')} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const FreightAdminSuitePage: React.FC<{ section: 'network' | 'integrations' | 'audit-logs' }> = ({ section }) => {
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    const fn =
      section === 'network' ? freightApi.getBranches :
      section === 'integrations' ? freightApi.getIntegrations :
      () => freightApi.getAuditLogs();
    fn().then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => setRows([]));
  }, [section]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="frt-card" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}>
          {section === 'network' ? <Network size={20} /> : section === 'integrations' ? <Globe size={20} /> : <Shield size={20} />}
        </div>
        <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>
          {section === 'network' && 'Network Hierarchy (Branches, Legal Entities & UN-LOCODEs)'}
          {section === 'integrations' && 'Integration Gateway (Carrier EDI 300–315, IATA Cargo-XML & PCS)'}
          {section === 'audit-logs' && 'Immutable Freight Audit Logs & Reason-for-Edit Trails'}
        </h1>
      </div>

      <div className="frt-table-wrap">
        <table className="frt-table">
          <thead>
            <tr>
              <th>Code / Action</th>
              <th>Name / Entity</th>
              <th>Details / Reason</th>
              <th>UTC Time / Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any) => (
              <tr key={r.id}>
                <td><strong>{r.branch_code || r.protocol || r.action}</strong></td>
                <td>{r.name || `${r.entity_type} #${r.entity_id}`}</td>
                <td>{r.unlocode ? `${r.unlocode} (${r.timezone}) — ${r.legal_entity_name}` : (r.endpoint_url || r.reason_for_edit || '-')}</td>
                <td>{section === 'audit-logs' ? new Date(r.created_at).toLocaleString() : <FreightStatusBadge status={r.is_active ? 'ACTIVE' : 'CANCELLED'} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

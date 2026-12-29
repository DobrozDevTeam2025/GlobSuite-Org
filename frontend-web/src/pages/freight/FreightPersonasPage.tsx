import React, { useState } from 'react';
import {
  Users,
  ShieldCheck,
  Building2,
  Ship,
  Plane,
  Truck,
  DollarSign,
  FileText,
  Search,
  Filter,
  CheckCircle2,
  Lock,
  Activity,
  Compass,
  Anchor,
  Scale
} from 'lucide-react';

interface FreightPersona {
  code: string;
  title: string;
  category: 'Executive' | 'Commercial' | 'Operations' | 'Modes' | 'Customs' | 'Finance' | 'External';
  scope: string;
  description: string;
  coreResponsibilities: string[];
  systemPermissions: string[];
  keyKpis: string[];
}

export const FreightPersonasPage: React.FC = () => {
  const [selectedPersonaCode, setSelectedPersonaCode] = useState<string>('FREIGHT_DIRECTOR');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const personas: FreightPersona[] = [
    {
      code: 'PLATFORM_SUPER_ADMIN',
      title: 'Platform Super Administrator',
      category: 'Executive',
      scope: 'Global Multi-Tenant SaaS',
      description: 'Global SaaS root administrator governing platform-wide multi-tenant data boundaries, tenant provisioning, cross-company security policies, and carrier EDI API hubs.',
      coreResponsibilities: [
        'Multi-tenant schema isolation and tenant provisioning',
        'Global role definition and security boundary enforcement',
        'System audit trails and infrastructure health monitoring'
      ],
      systemPermissions: ['SUPER_ADMIN_ALL', 'TENANT_PROVISION', 'AUDIT_LOG_READ'],
      keyKpis: ['Uptime: 99.99%', 'API Gateway Latency < 45ms', '0 Cross-Tenant Leaks']
    },
    {
      code: 'COMPANY_ADMIN',
      title: 'Company Administrator',
      category: 'Executive',
      scope: 'Company-Wide',
      description: 'Company-level administrator managing legal entities, international branch offices, user role assignments, and organizational forwarding policies.',
      coreResponsibilities: [
        'Branch office creation and staff assignment',
        'Company-wide role assignments and user permissions',
        'Integration configurations with customs and accounting platforms'
      ],
      systemPermissions: ['COMPANY_MANAGE', 'USER_ROLE_ASSIGN', 'BRANCH_CREATE'],
      keyKpis: ['Branch Operational Readiness: 100%', 'User Authorization SLA < 2h']
    },
    {
      code: 'BRANCH_MANAGER',
      title: 'Branch Manager',
      category: 'Executive',
      scope: 'Assigned Branch Office',
      description: 'Executive managing branch profit & loss, local freight forwarding operations, team performance, and local carrier relationships.',
      coreResponsibilities: [
        'Branch P&L tracking, gross margin oversight, and budget controls',
        'Operational escalation resolution and customer dispute management',
        'Service level agreements (SLAs) with local drayage and customs partners'
      ],
      systemPermissions: ['BRANCH_SCOPED_MANAGE', 'BUDGET_APPROVAL', 'JOB_ESCALATION_OVERRIDE'],
      keyKpis: ['Branch Gross Margin > 22%', 'On-Time Delivery > 98.2%']
    },
    {
      code: 'FREIGHT_DIRECTOR',
      title: 'Freight Operations Director',
      category: 'Executive',
      scope: 'Global Forwarding Network',
      description: 'Executive head of international freight operations governing global carrier procurement, multi-modal capacity, linehaul trade lanes, and SLA quality.',
      coreResponsibilities: [
        'Global procurement agreements with ocean shipping lines and airlines',
        'Trade lane performance analysis and capacity balancing',
        'Corporate risk management and trade compliance governance'
      ],
      systemPermissions: ['FREIGHT_EXECUTIVE_READ', 'GLOBAL_PROCUREMENT', 'SLA_GOVERNANCE'],
      keyKpis: ['Global Volume: 45,000 TEU / 12,000 Tons', 'Procurement Savings: +8.4%']
    },
    {
      code: 'FREIGHT_OPERATIONS_MANAGER',
      title: 'Freight Operations Manager',
      category: 'Operations',
      scope: 'Assigned Offices & Corridors',
      description: 'Operational leader managing day-to-day job file execution, milestone timeliness, customs release overwatch, and operational approvals.',
      coreResponsibilities: [
        'Master job file progression from booking to delivery',
        'Supervision of export/import operational desks',
        'Demurrage & detention exposure mitigation'
      ],
      systemPermissions: ['JOB_FULL_MANAGE', 'MILESTONE_OVERRIDE', 'EXCEPTION_RESOLVE'],
      keyKpis: ['Job Cycle Time < 18 Days', 'Zero Demurrage Penalties']
    },
    {
      code: 'SALES_MANAGER',
      title: 'Freight Sales Manager',
      category: 'Commercial',
      scope: 'Regional Sales Territory',
      description: 'Commercial manager leading sales pipeline, commercial quotation margin approvals, customer contracts, and sales executive target tracking.',
      coreResponsibilities: [
        'Quotation margin approval below threshold (< 15%)',
        'Customer credit profile reviews and payment terms sign-off',
        'Trade lane sales strategy and customer retention'
      ],
      systemPermissions: ['SALES_PIPELINE_MANAGE', 'MARGIN_APPROVAL', 'CREDIT_OVERRIDE'],
      keyKpis: ['Quote-to-Booking Conversion: 42%', 'Sales Target Achievement: 104%']
    },
    {
      code: 'SALES_EXECUTIVE',
      title: 'Freight Sales Executive',
      category: 'Commercial',
      scope: 'Assigned Customer Accounts',
      description: 'Commercial representative capturing shipper enquiries, pricing RFQs, negotiating spot rates, and following up on commercial quotations.',
      coreResponsibilities: [
        'Customer enquiry intake and cargo specifications capture',
        'Rapid spot quotation generation and pricing presentation',
        'Customer relationship management and booking conversion'
      ],
      systemPermissions: ['ENQUIRY_CREATE', 'QUOTE_GENERATE', 'CUSTOMER_CRM_ACCESS'],
      keyKpis: ['Quote Response Time < 2h', 'Monthly Booked Revenue: $180k']
    },
    {
      code: 'PRICING_RATE_MANAGER',
      title: 'Pricing & Rate Manager',
      category: 'Commercial',
      scope: 'Trade Lane Tariff Desk',
      description: 'Procurement and pricing specialist managing buy/sell tariffs, ocean shipping line BAF/THC surcharges, air weight breaks, and contract rate cards.',
      coreResponsibilities: [
        'Carrier rate card imports and validity maintenance',
        'Dynamic margin calculations by trade lane and commodity',
        'Tariff amendment approvals and expiry notifications'
      ],
      systemPermissions: ['RATE_CARD_MANAGE', 'TARIFF_IMPORT', 'SURCHARGE_CONFIG'],
      keyKpis: ['Rate Card Accuracy: 99.8%', 'Zero Unapproved Expired Rates Used']
    },
    {
      code: 'CUSTOMER_SERVICE_EXECUTIVE',
      title: 'Customer Service Executive',
      category: 'Commercial',
      scope: 'Assigned Accounts & Jobs',
      description: 'Frontline coordinator delivering proactive milestone updates, delay alerts, document downloads, and issue resolution to shippers and consignees.',
      coreResponsibilities: [
        'Shipment status communications and ETA updates',
        'Customer exception notification and resolution tracking',
        'Portal onboarding support and document distribution'
      ],
      systemPermissions: ['CUSTOMER_COMMS_MANAGE', 'MILESTONE_READ', 'DOC_SHARE'],
      keyKpis: ['Customer CSAT: 4.8 / 5.0', 'Exception First-Contact < 30m']
    },
    {
      code: 'EXPORT_EXECUTIVE',
      title: 'Export Operations Executive',
      category: 'Operations',
      scope: 'Assigned Export Jobs',
      description: 'Forwarding specialist handling export booking confirmations, origin CFS cargo receipt, AES export customs clearance, and vessel/flight departure.',
      coreResponsibilities: [
        'Export booking placement with carriers and shipping instructions',
        'Origin CFS receipt, tally verification, and export documentation',
        'Gate-in and vessel/flight departure milestone confirmations'
      ],
      systemPermissions: ['EXPORT_JOB_MANAGE', 'BOOKING_CREATE', 'SI_SUBMIT'],
      keyKpis: ['Export SI Cut-off Adherence: 100%', 'Zero Export Gate-in Misses']
    },
    {
      code: 'IMPORT_EXECUTIVE',
      title: 'Import Operations Executive',
      category: 'Operations',
      scope: 'Assigned Import Jobs',
      description: 'Forwarding specialist managing inbound arrival notices, destination port customs release, delivery order (DO) issuance, and empty container return.',
      coreResponsibilities: [
        'Arrival notice generation and delivery order processing',
        'Destination terminal handling and delivery coordination',
        'Empty container return tracking to avoid detention'
      ],
      systemPermissions: ['IMPORT_JOB_MANAGE', 'DO_ISSUE', 'ARRIVAL_NOTICE_DISPATCH'],
      keyKpis: ['Arrival Notice Turnaround < 4h', 'Zero Container Detention Days']
    },
    {
      code: 'AIR_FREIGHT_EXECUTIVE',
      title: 'Air Freight Executive',
      category: 'Modes',
      scope: 'Air Freight Desk',
      description: 'Specialist governing air booking allotments, MAWB/HAWB execution, IATA chargeable weight calculation (1:6000), security screening (SPX), and ULD build-up.',
      coreResponsibilities: [
        'Airline space booking and e-AWB transmission',
        'Master-house consolidation and cargo manifest closure',
        'Cargo acceptance and airport terminal handover'
      ],
      systemPermissions: ['AIR_SHIPMENT_MANAGE', 'MAWB_HAWB_ISSUE', 'E_AWB_TRANSMIT'],
      keyKpis: ['Volumetric Weight Optimization: +12%', '100% Security Screening Compliant']
    },
    {
      code: 'OCEAN_FREIGHT_EXECUTIVE',
      title: 'Ocean Freight Executive',
      category: 'Modes',
      scope: 'Maritime Operations Desk',
      description: 'Specialist managing ocean FCL/LCL consignments, shipping line vessel schedules, container allocations, VGM weighbridge verification, and HBL/MBL release.',
      coreResponsibilities: [
        'Container allocation, seal integrity, and VGM compliance',
        'Original/Seaway/Telex Bill of Lading reviews and release',
        'Transshipment monitoring and free-time tracking'
      ],
      systemPermissions: ['OCEAN_SHIPMENT_MANAGE', 'BL_RELEASE', 'VGM_VERIFY'],
      keyKpis: ['VGM 100% On-Time', 'Container Utilization > 92%']
    },
    {
      code: 'ROAD_RAIL_COORDINATOR',
      title: 'Road & Rail Coordinator',
      category: 'Modes',
      scope: 'Inland Transport Desk',
      description: 'Inland coordinator organizing pre-carriage and on-carriage road haulage, CMR consignment notes, rail wagon booking, and border checkpoint clearance.',
      coreResponsibilities: [
        'Road haulier dispatch and CMR documentation',
        'Rail terminal container transfers and wagon tracking',
        'Cross-border customs transit (T1 / TIR) coordination'
      ],
      systemPermissions: ['ROAD_RAIL_MANAGE', 'CMR_ISSUE', 'INLAND_DISPATCH'],
      keyKpis: ['On-Time Inland Pickup: 98.9%', 'CMR POD Turnaround < 24h']
    },
    {
      code: 'CUSTOMS_BROKER',
      title: 'Customs Broker / Trade Compliance',
      category: 'Customs',
      scope: 'Customs Declarations',
      description: 'Licensed customs broker managing import/export declarations (AES, ATLAS, ACE), HS code classification, duties/tax calculations, and customs releases.',
      coreResponsibilities: [
        'HS tariff code classification and customs value declaration',
        'Lodging electronic declarations with customs authorities',
        'Resolving customs physical/document examination holds'
      ],
      systemPermissions: ['CUSTOMS_LODGE', 'HS_CLASSIFY', 'RELEASE_NOTE_VERIFY'],
      keyKpis: ['Customs Release within 4h', 'Zero Compliance Penalty Incidents']
    },
    {
      code: 'DOCUMENTATION_EXECUTIVE',
      title: 'Documentation Executive',
      category: 'Operations',
      scope: 'Document Control Desk',
      description: 'Specialist responsible for shipping instructions, draft BL/AWB verification, Certificates of Origin, legalization, e-signatures, and secure distribution.',
      coreResponsibilities: [
        'Bill of Lading and Air Waybill draft proofreading',
        'Certificate of Origin and Chamber of Commerce attestations',
        'Document package archival and e-signature release'
      ],
      systemPermissions: ['DOCUMENT_VAULT_MANAGE', 'DOC_RELEASE', 'DRAFT_VERIFY'],
      keyKpis: ['Document Accuracy Rate: 99.6%', 'Draft Turnaround < 3h']
    },
    {
      code: 'WAREHOUSE_CONSOLIDATION_OPERATOR',
      title: 'CFS / Consolidation Operator',
      category: 'Operations',
      scope: 'Warehouse / CFS Facility',
      description: 'Warehouse supervisor managing origin CFS cargo receipt, tally sheets, buyer consolidation, container stuffing reports, and ULD build-up.',
      coreResponsibilities: [
        'Inbound cargo receipt, dimensional measuring, and condition tally',
        'Container stuffing plan optimization and seal logging',
        'De-consolidation breakdown and sorting at destination CFS'
      ],
      systemPermissions: ['CFS_OPERATIONS', 'CARGO_TALLY_SCAN', 'STUFFING_REPORT_SUBMIT'],
      keyKpis: ['Cargo Tally Accuracy: 100%', 'Stuffing Capacity Utilization > 94%']
    },
    {
      code: 'TRANSPORT_COORDINATOR',
      title: 'Local Transport Coordinator',
      category: 'Operations',
      scope: 'Port Drayage & Last-Mile',
      description: 'Dispatcher handling port drayage, empty container dispatch, warehouse delivery appointments, and handoff to GlobSuite TMS.',
      coreResponsibilities: [
        'Container drayage dispatch between terminal and warehouse',
        'Driver appointment scheduling and delivery windows',
        'Delivery exception recording and POD reconciliation'
      ],
      systemPermissions: ['TRANSPORT_LEG_DISPATCH', 'TMS_SYNC', 'POD_AUDIT'],
      keyKpis: ['Drayage Turn Time < 45m', 'POD Upload within 2h']
    },
    {
      code: 'FINANCE_MANAGER',
      title: 'Freight Finance Manager',
      category: 'Finance',
      scope: 'Company & Branch Finance',
      description: 'Finance leader controlling multi-currency job costing, vendor bill approval, AR/AP controls, accruals, margin audit, and monthly ERP close.',
      coreResponsibilities: [
        'Shipment profitability audit and financial closure authorization',
        'Foreign exchange (FX) conversion policy and variance review',
        'Posting reconciled freight transactions to ERP / General Ledger'
      ],
      systemPermissions: ['FINANCE_FULL_MANAGE', 'FINANCIAL_CLOSE', 'ERP_POSTING'],
      keyKpis: ['Month-End Close in 3 Days', 'Accrual Variance < 1.0%']
    },
    {
      code: 'ACCOUNTS_RECEIVABLE',
      title: 'Accounts Receivable Clerk',
      category: 'Finance',
      scope: 'Customer Debtor Accounts',
      description: 'Accountant generating customer freight invoices, credit notes, cash receipts, and managing debtor collection ageing.',
      coreResponsibilities: [
        'Customer freight tax invoice generation from job file data',
        'Payment application and bank reconciliation',
        'Overdue AR collection follow-up and credit hold enforcement'
      ],
      systemPermissions: ['INVOICE_CREATE', 'PAYMENT_RECEIVE', 'CREDIT_HOLD_TOGGLE'],
      keyKpis: ['Days Sales Outstanding (DSO) < 38 Days', 'Invoice Issuance within 24h of Departure']
    },
    {
      code: 'ACCOUNTS_PAYABLE',
      title: 'Accounts Payable Clerk',
      category: 'Finance',
      scope: 'Carrier & Vendor Creditors',
      description: 'Accountant verifying shipping line, airline, drayage, and customs broker vendor bills against booked cost accruals.',
      coreResponsibilities: [
        'Vendor bill capture and 3-way matching against job costing',
        'Discrepancy resolution with carriers for demurrage/detention charges',
        'Payment batch preparation according to agreed terms'
      ],
      systemPermissions: ['VENDOR_BILL_MATCH', 'ACCRUAL_AUDIT', 'PAYMENT_PREPARE'],
      keyKpis: ['3-Way Matching Rate: 96%', 'Carrier Invoice Discrepancy SLA < 48h']
    },
    {
      code: 'OVERSEAS_AGENT',
      title: 'Overseas Agent / Partner',
      category: 'External',
      scope: 'Nominated Partner Jobs',
      description: 'International network partner handling origin/destination legs, pre-alerts, local handling, customs clearance, and delivery on nominated shipments.',
      coreResponsibilities: [
        'Pre-alert acknowledgment and arrival coordination',
        'Destination local handling and collection of DDU/DDP charges',
        'Milestone updates and local customs clearance evidence upload'
      ],
      systemPermissions: ['PARTNER_PORTAL_READ', 'NOMINATED_JOB_UPDATE', 'PARTNER_DOC_UPLOAD'],
      keyKpis: ['Milestone Sync < 15m', 'Partner Scorecard Rating: 98%']
    },
    {
      code: 'CARRIER_VENDOR_USER',
      title: 'Carrier / Vendor Representative',
      category: 'External',
      scope: 'Assigned Bookings',
      description: 'Shipping line, airline, or haulier representative accessing assigned bookings to confirm space, upload vessel schedules, and update container gates.',
      coreResponsibilities: [
        'Carrier space booking confirmation and cut-off updates',
        'Vessel departure/arrival and container milestone updates',
        'Vendor bill submission and freight reconciliation'
      ],
      systemPermissions: ['CARRIER_PORTAL_READ', 'SCHEDULE_UPDATE', 'CONTAINER_EVENT_POST'],
      keyKpis: ['Carrier EDI Uptime: 99.8%', 'Booking Confirmation Turnaround < 1h']
    },
    {
      code: 'CUSTOMER_SHIPPER_CONSIGNEE',
      title: 'Customer / Shipper / Consignee',
      category: 'External',
      scope: 'Own Organization Consignments',
      description: 'Shipper or consignee accessing the branded customer portal to request quotes, approve bookings, track live shipments, and download transport documents.',
      coreResponsibilities: [
        'Enquiry submission and quotation acceptance',
        'Real-time shipment tracking across all trade lanes',
        'Download of commercial invoices, HBLs, and ePOD certificates'
      ],
      systemPermissions: ['CUSTOMER_PORTAL_READ', 'ENQUIRY_SUBMIT', 'DOC_DOWNLOAD'],
      keyKpis: ['Self-Service Portal Usage: 82%', 'Customer Satisfaction: 4.9 / 5.0']
    },
    {
      code: 'AUDITOR_COMPLIANCE_OFFICER',
      title: 'Auditor & Trade Compliance Officer',
      category: 'Executive',
      scope: 'Full Read-Only Audit Scope',
      description: 'Independent auditor reviewing sanctions screening evidence, dual-use export control authorizations, financial posting integrity, and regulatory compliance.',
      coreResponsibilities: [
        'Independent inspection of customs declarations and sanctions logs',
        'Audit of rate approval overrides and financial adjustments',
        'Export of regulatory compliance reports and proof logs'
      ],
      systemPermissions: ['AUDIT_FULL_READ', 'SANCTIONS_LOG_AUDIT', 'COMPLIANCE_EXPORT'],
      keyKpis: ['100% Audit Traceability', 'Zero Incomplete Document Releases']
    },
    {
      code: 'INTEGRATION_SERVICE',
      title: 'Automated API Service Principal',
      category: 'Operations',
      scope: 'Machine-to-Machine Integration',
      description: 'Machine-to-machine service principal automating carrier EDI telemetry (INTTRA, CargoSmart), airline e-AWB, customs API webhooks, and GlobSuite TMS/WMS sync.',
      coreResponsibilities: [
        'High-throughput telemetry milestone ingestion from carrier platforms',
        'Automated customs clearance webhook processing',
        'Bi-directional synchronization with GlobSuite TMS and ERP accounting'
      ],
      systemPermissions: ['API_TELEMETRY_INGEST', 'SYSTEM_WEBHOOK_EMIT', 'TMS_SYNC'],
      keyKpis: ['Message Throughput > 20,000 msgs/min', 'Zero Dropped Events', 'OAuth 2.0 Mutual TLS']
    }
  ];

  const filteredPersonas = personas.filter(p => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    return true;
  });

  const activePersona = personas.find(p => p.code === selectedPersonaCode) || personas[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Freight Management Personas & Scoped RBAC System
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              26 Enterprise Personas
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <span className="gs-badge gs-badge-success" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle2 size={13} />
            Seeded in Security Authority
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="gs-card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {(['all', 'Executive', 'Commercial', 'Operations', 'Modes', 'Customs', 'Finance', 'External'] as const).map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`gs-btn ${categoryFilter === cat ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              {cat.toUpperCase()}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: '300px' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--gs-text-secondary)' }} />
          <input
            type="text"
            className="gs-input"
            placeholder="Search personas, permissions..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '34px', width: '100%' }}
          />
        </div>
      </div>

      {/* Split Deck: Persona Directory & Interactive Scoped Detail Workbench */}
      <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: '20px', minHeight: '620px' }}>
        {/* Left Column: Personas Directory */}
        <div className="gs-card" style={{ padding: '0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--gs-border)', backgroundColor: '#FAFBFD', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 700 }}>Persona Roster ({filteredPersonas.length})</span>
            <span style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Click to inspect RBAC scope</span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', maxHeight: '580px', display: 'flex', flexDirection: 'column' }}>
            {filteredPersonas.map(persona => {
              const isSelected = persona.code === selectedPersonaCode;
              return (
                <div
                  key={persona.code}
                  onClick={() => setSelectedPersonaCode(persona.code)}
                  style={{
                    padding: '14px 18px',
                    borderBottom: '1px solid var(--gs-border)',
                    backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                    borderLeft: isSelected ? '4px solid var(--gs-blue-royal)' : '4px solid transparent',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontWeight: 700, fontSize: '13px', color: isSelected ? 'var(--gs-blue-royal)' : 'var(--gs-text-primary)' }}>
                      {persona.title}
                    </div>
                    <span
                      className={`gs-badge ${
                        persona.category === 'Executive'
                          ? 'gs-badge-info'
                          : persona.category === 'Commercial'
                          ? 'gs-badge-teal'
                          : persona.category === 'Customs'
                          ? 'gs-badge-warning'
                          : persona.category === 'Finance'
                          ? 'gs-badge-success'
                          : 'gs-badge-info'
                      }`}
                      style={{ fontSize: '10px' }}
                    >
                      {persona.category}
                    </span>
                  </div>

                  <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                    Scope: <span style={{ fontWeight: 600 }}>{persona.scope}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Scoped Workbench & Security Profile */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="gs-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Top Identity Profile */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h2 style={{ fontSize: '22px', fontWeight: 800 }}>{activePersona.title}</h2>
                  <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
                    {activePersona.category}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--gs-blue-royal)', fontFamily: 'monospace', marginTop: '4px', fontWeight: 600 }}>
                  ROLE CODE: {activePersona.code}
                </div>
              </div>

              <div style={{ padding: '6px 12px', backgroundColor: 'var(--gs-bg-page)', borderRadius: '6px', border: '1px solid var(--gs-border)', fontSize: '12px' }}>
                <span style={{ color: 'var(--gs-text-secondary)' }}>Jurisdiction Scope: </span>
                <span style={{ fontWeight: 700 }}>{activePersona.scope}</span>
              </div>
            </div>

            {/* Description Card */}
            <div style={{ padding: '14px', backgroundColor: '#FAFBFD', borderRadius: '6px', border: '1px solid var(--gs-border)', fontSize: '13px', lineHeight: '1.6', color: 'var(--gs-text-primary)' }}>
              {activePersona.description}
            </div>

            {/* Core Responsibilities */}
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--gs-navy-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={16} color="var(--gs-teal)" />
                Core Forwarding Responsibilities
              </div>
              <ul style={{ margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: 'var(--gs-text-primary)' }}>
                {activePersona.coreResponsibilities.map((resp, idx) => (
                  <li key={idx}>{resp}</li>
                ))}
              </ul>
            </div>

            {/* RBAC Permission Tokens */}
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--gs-navy-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Lock size={16} color="var(--gs-blue-royal)" />
                Scoped Security Permissions Matrix
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {activePersona.systemPermissions.map((perm, idx) => (
                  <span
                    key={idx}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '4px',
                      backgroundColor: '#EFF6FF',
                      border: '1px solid #BFDBFE',
                      color: 'var(--gs-blue-royal)',
                      fontFamily: 'monospace',
                      fontSize: '11px',
                      fontWeight: 700
                    }}
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>

            {/* Executive KPIs & Target Service Levels */}
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--gs-navy-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Activity size={16} color="var(--gs-warning)" />
                Key Performance Indicators (KPI Targets)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                {activePersona.keyKpis.map((kpi, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '10px 14px',
                      backgroundColor: 'var(--gs-bg-page)',
                      borderRadius: '6px',
                      border: '1px solid var(--gs-border)',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: 'var(--gs-text-primary)'
                    }}
                  >
                    {kpi}
                  </div>
                ))}
              </div>
            </div>

            {/* Operational Note */}
            <div style={{ padding: '12px 16px', backgroundColor: '#EBF7EE', border: '1px solid #BBF7D0', borderRadius: '6px', fontSize: '12px', color: '#166534', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={18} />
              <span>
                Job-Level Isolation Enforced: When acting as this persona, backend APIs restrict queries strictly to authorized branch, customer, trade lane, and nominated job file records.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

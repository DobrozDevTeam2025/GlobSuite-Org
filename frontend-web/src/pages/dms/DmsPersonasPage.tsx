import React, { useState } from 'react';
import {
  ShieldCheck,
  UserCheck,
  Building,
  Truck,
  Layers,
  CheckCircle2,
  Lock,
  ArrowRight,
  Eye,
  Smartphone,
  Navigation,
  DollarSign,
  AlertTriangle,
  RotateCcw,
  Network
} from 'lucide-react';

interface DmsPersona {
  code: string;
  name: string;
  tier: 'Executive & Network' | 'Hub & Dispatch Ops' | 'Field & Mobile Execution' | 'Customer & Exceptions' | 'Commercial & Finance';
  scope: string;
  description: string;
  primaryResponsibilities: string[];
  sampleWidgets: string[];
}

export const DmsPersonasPage: React.FC = () => {
  const personas: DmsPersona[] = [
    {
      code: 'PLATFORM_SUPER_ADMIN',
      name: 'Platform Super Administrator',
      tier: 'Executive & Network',
      scope: 'Global Multi-Tenant Platform',
      description: 'System master controller responsible for tenant provisioning, global feature flags, and multi-country infrastructure isolation.',
      primaryResponsibilities: ['Tenant onboarding & module authorization', 'Global audit log surveillance', 'Platform security policy enforcement'],
      sampleWidgets: ['Global Tenant Metrics', 'Infrastructure Uptime & DB Health', 'License Allocation Controller']
    },
    {
      code: 'GLOBAL_LOGISTICS_DIRECTOR',
      name: 'Global Logistics Director',
      tier: 'Executive & Network',
      scope: 'Worldwide Delivery Enterprise',
      description: 'Executive overseeing network-wide on-time performance, carrier SLAs, carbon efficiency, and logistics unit economics.',
      primaryResponsibilities: ['Multi-hub P&L and cost-per-stop analysis', 'International carrier SLA governance', 'Strategic delivery capacity expansion'],
      sampleWidgets: ['Enterprise On-Time Index (98.4%)', 'Total Carrier Remittance (€)', 'Cross-Border Transit Telematics']
    },
    {
      code: 'REGIONAL_DELIVERY_MANAGER',
      name: 'Regional Delivery Manager',
      tier: 'Executive & Network',
      scope: 'Region / Country (e.g. Western Europe)',
      description: 'Directs depot and fleet operations across regional delivery hubs to meet strict service level agreements.',
      primaryResponsibilities: ['Regional hub volume balancing', 'Carrier quota allocation & tender compliance', 'Critical escalation resolution'],
      sampleWidgets: ['Regional Wave Dispatch Board', 'Zone Coverage Heatmap', 'Carrier Performance Scorecards']
    },
    {
      code: 'HUB_OPERATIONS_MANAGER',
      name: 'Hub Operations Manager',
      tier: 'Hub & Dispatch Ops',
      scope: 'Facility / Depot (e.g. Frankfurt Hub-FRA-01)',
      description: 'Depot site leader managing physical inbound parcel sorting, driver roll-outs, and warehouse-to-van cross-dock staging.',
      primaryResponsibilities: ['Morning dispatch departure punctuality', 'Van floor staging & scan verification', 'Dock door throughput management'],
      sampleWidgets: ['Active Fleet Manifest Queue', 'Staging Bay Congestion', 'Courier Rollout Departure Clock']
    },
    {
      code: 'DISPATCH_PLANNER',
      name: 'Dispatch & Routing Planner',
      tier: 'Hub & Dispatch Ops',
      scope: 'Depot Delivery Zones',
      description: 'Optimizes dynamic route sequences, balances stop density, and releases wave departure manifests to couriers.',
      primaryResponsibilities: ['Multi-stop route clustering & sequencing', 'Driver capacity & vehicle constraint checking', 'Time-window SLA promise scheduling'],
      sampleWidgets: ['Route Wave Builder', 'Stop Density Optimizer', 'Departure Manifest Releaser']
    },
    {
      code: 'REALTIME_DISPATCHER',
      name: 'Real-Time Dispatch Controller',
      tier: 'Hub & Dispatch Ops',
      scope: 'Active Shift Routes',
      description: 'Monitors courier positions on the road in real time, handling en-route delays and dynamic stop reallocations.',
      primaryResponsibilities: ['Live GPS telematics tracking', 'Traffic congestion rerouting', 'Same-day ad-hoc pickup dispatching'],
      sampleWidgets: ['Live GPS Telematics Map', 'At-Risk Stops Radar', 'Courier Chat & Reassignment']
    },
    {
      code: 'FLEET_TELEMATICS_MANAGER',
      name: 'Fleet & Vehicle Manager',
      tier: 'Hub & Dispatch Ops',
      scope: 'Dedicated Delivery Fleet',
      description: 'Maintains company delivery vans, EV charging schedules, vehicle telemetry, driver hours compliance, and safety.',
      primaryResponsibilities: ['Vehicle inspection & preventative maintenance', 'Driver tachograph / working hours audit', 'Fuel & EV kilowatt-hour telemetry'],
      sampleWidgets: ['Van Fleet Maintenance Board', 'Driver Shift Compliance', 'Fuel / EV Charge Monitor']
    },
    {
      code: 'COMPANY_COURIER_DRIVER',
      name: 'Employed Courier Driver',
      tier: 'Field & Mobile Execution',
      scope: 'Assigned Van & Manifest',
      description: 'Frontline courier delivering consignments with handheld mobile application, scanning packages, and collecting touch ePOD.',
      primaryResponsibilities: ['Package barcode verification', 'Turn-by-turn navigation execution', 'Biometric signature & photo proof capture'],
      sampleWidgets: ['Mobile Stop List View', 'Interactive Barcode Scanner', 'ePOD Touch Signature Pad']
    },
    {
      code: 'THIRD_PARTY_CONTRACT_DRIVER',
      name: '3PL Contract Delivery Driver',
      tier: 'Field & Mobile Execution',
      scope: 'Third-Party Manifest',
      description: 'Subcontracted courier executing overflow routes with strict geofenced confirmation and dynamic payout auditing.',
      primaryResponsibilities: ['Partner portal delivery updates', 'Proof of delivery compliance', 'Cash on delivery custody handling'],
      sampleWidgets: ['Subcontractor Route View', 'Stop Completion Confirmation', 'Contract Pay Rate Meter']
    },
    {
      code: 'TWO_WHEELER_EXPRESS_RIDER',
      name: 'Two-Wheeler Urban Courier',
      tier: 'Field & Mobile Execution',
      scope: 'Metropolitan Core (Inner City)',
      description: 'Rapid urban courier on motorbike / e-cargo bike delivering hyper-local same-day parcels with 60-minute turnaround.',
      primaryResponsibilities: ['Ultra-fast inner city point-to-point transit', 'Compact parcel & document security', 'Express customer instant handover'],
      sampleWidgets: ['Urgent 60-min Express Queue', 'Live Metro Traffic Router', 'Speedy QR Code POD']
    },
    {
      code: 'SORTATION_STAGING_SUPERVISOR',
      name: 'Sortation & Staging Supervisor',
      tier: 'Hub & Dispatch Ops',
      scope: 'Sortation Bays',
      description: 'Oversees conveyor and manual sortation of parcels into regional route cages ready for driver load-out.',
      primaryResponsibilities: ['Inbound parcel sortation speed', 'Cage allocation by delivery wave', 'Missorted parcel interception'],
      sampleWidgets: ['Sortation Throughput Barometer', 'Cage Staging Board', 'Missort Error Bin Log']
    },
    {
      code: 'CROSS_DOCK_CONTROLLER',
      name: 'Cross-Dock Controller',
      tier: 'Hub & Dispatch Ops',
      scope: 'Transit Docks',
      description: 'Coordinates rapid middle-mile linehaul transshipment directly into delivery vans without warehouse put-away.',
      primaryResponsibilities: ['Linehaul trailer unsealing & receipt', 'Instant van route direct transfer', 'Cross-dock turnaround dwell time tracking'],
      sampleWidgets: ['Dock Direct Transfer Board', 'Trailer Unload Timer', 'Zero-Dwell Manifest']
    },
    {
      code: 'YARD_DOCK_MARSHALL',
      name: 'Yard & Dock Marshall',
      tier: 'Hub & Dispatch Ops',
      scope: 'Physical Depot Yard',
      description: 'Directs truck and van gate entry, assigns dock loading bays, and oversees yard safety procedures.',
      primaryResponsibilities: ['Gate entry / security check-in', 'Loading bay allocation', 'Depot yard vehicle flow control'],
      sampleWidgets: ['Yard Gate In/Out Log', 'Bay Occupancy Matrix', 'Security Seal Verification']
    },
    {
      code: 'CUSTOMER_SERVICE_DELIVERY_LEAD',
      name: 'Customer Service Delivery Lead',
      tier: 'Customer & Exceptions',
      scope: 'Customer Inquiries & Tracking',
      description: 'Resolves inbound customer inquiries regarding ETA, delivery instructions, reschedule requests, and address corrections.',
      primaryResponsibilities: ['Live delivery ETA lookup', 'Consignee phone / SMS update', 'Delivery window rebooking'],
      sampleWidgets: ['Consignment Search Telematics', 'SMS / Push Notification Center', 'Reschedule Slot Booking']
    },
    {
      code: 'DELIVERY_EXCEPTION_ANALYST',
      name: 'Delivery Exception Analyst',
      tier: 'Customer & Exceptions',
      scope: 'Exception Cases & Delays',
      description: 'Investigates failed delivery attempts, address ambiguities, damaged packages, and proactive resolution workflows.',
      primaryResponsibilities: ['Failed attempt triage (e.g. No Answer)', 'Address verification & geolocation cleanup', 'Same-day second attempt coordination'],
      sampleWidgets: ['Exception Incident Board', 'Failure Reason Breakdown', 'Reattempt Dispatch Trigger']
    },
    {
      code: 'CLAIMS_DISPUTE_SPECIALIST',
      name: 'Claims & Loss Prevention Specialist',
      tier: 'Customer & Exceptions',
      scope: 'Cargo Disputes & Claims',
      description: 'Investigates damaged, stolen, or disputed deliveries using cryptographic ePOD audit trails and photo proof.',
      primaryResponsibilities: ['ePOD signature & geo-stamp verification', 'Cargo loss & damage claims processing', 'Insurance settlement preparation'],
      sampleWidgets: ['Cryptographic ePOD Audit Vault', 'Damage Photographic Dossier', 'Claim Compensation Calculator']
    },
    {
      code: 'COD_TREASURY_OFFICER',
      name: 'COD & Cash Treasury Officer',
      tier: 'Commercial & Finance',
      scope: 'Hub Cash Lockers & Bank Deposits',
      description: 'Audits daily cash collected by couriers, performs vault lockbox handovers, and settles commercial bank deposits.',
      primaryResponsibilities: ['Courier cash-in-hand reconciliation', 'Hub safe deposit reconciliation', 'Commercial bank deposit slip matching'],
      sampleWidgets: ['Driver Cash Holdings Matrix', 'Bank Settlement Reconciler', 'Discrepancy Audit Log']
    },
    {
      code: 'DELIVERY_BILLING_SPECIALIST',
      name: 'Delivery Billing Specialist',
      tier: 'Commercial & Finance',
      scope: 'Customer & Merchant Invoicing',
      description: 'Applies delivery tariffs, zone fuel surcharges, accessorial fees, and generates consolidated merchant invoices.',
      primaryResponsibilities: ['Tariff rate calculation', 'Surcharge auditing (heavy weight, remote zone)', 'Merchant invoice generation'],
      sampleWidgets: ['Delivery Tariff Rate Matrix', 'Surcharge Exception Audit', 'Consolidated Merchant Invoices']
    },
    {
      code: 'CARRIER_CONTRACT_MANAGER',
      name: 'Carrier Partner Contract Manager',
      tier: 'Commercial & Finance',
      scope: 'Carrier Agreements',
      description: 'Negotiates 3PL parcel carrier contracts, monitors penalty clauses for SLA breaches, and audits freight payables.',
      primaryResponsibilities: ['Carrier rate card benchmarking', 'SLA penalty & bonus auditing', 'Monthly 3PL settlement approval'],
      sampleWidgets: ['Carrier Contract Registry', 'SLA Scorecard Comparison', 'Invoice Discrepancy Resolver']
    },
    {
      code: 'CUSTOMER_CONSIGNEE_PORTAL_USER',
      name: 'Consignee / End Customer',
      tier: 'Customer & Exceptions',
      scope: 'Own Inbound Package',
      description: 'Public end-recipient viewing live driver countdown ETA, safe-place instructions, and proof of delivery certificate.',
      primaryResponsibilities: ['Live map package tracking', 'Leave with neighbor / safe place instruction', 'Download signed delivery receipt'],
      sampleWidgets: ['Live Courier Van Map', 'Drop-Off Instruction Selector', 'Instant ePOD Receipt Download']
    },
    {
      code: 'SHIPPER_MERCHANT_PORTAL_USER',
      name: 'Shipper / E-Commerce Merchant',
      tier: 'Customer & Exceptions',
      scope: 'Merchant Orders & Returns',
      description: 'Commercial retailer or manufacturer uploading dispatch consignments and tracking outbound delivery fulfillment.',
      primaryResponsibilities: ['Bulk consignment batch upload', 'Real-time fulfillment tracking', 'Customer RMA return approval'],
      sampleWidgets: ['Merchant Order Dispatch Board', 'Out-For-Delivery Telematics', 'RMA Return Processing Desk']
    },
    {
      code: 'INTEGRATION_API_SERVICE',
      name: 'Integration API Service Account',
      tier: 'Executive & Network',
      scope: 'Machine-to-Machine Gateway',
      description: 'Programmatic OAuth2/REST API interface synchronizing orders from OMS, warehouse waves from WMS, and milestones to TMS.',
      primaryResponsibilities: ['High-throughput order ingestion', 'Webhook delivery event streaming', 'ERP freight cost synchronization'],
      sampleWidgets: ['API Gateway Traffic & Errors', 'Webhook Payload Log', 'OAuth2 Token Security Monitor']
    }
  ];

  const [selectedPersona, setSelectedPersona] = useState<DmsPersona>(personas[0]);
  const [selectedTier, setSelectedTier] = useState<string>('ALL');

  const tiers = [
    'ALL',
    'Executive & Network',
    'Hub & Dispatch Ops',
    'Field & Mobile Execution',
    'Customer & Exceptions',
    'Commercial & Finance'
  ];

  const filteredPersonas = personas.filter(p => {
    return selectedTier === 'ALL' || p.tier === selectedTier;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              22 Enterprise Delivery Personas & Scoped RBAC
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              DMS Role Governance
            </span>
          </div>
        </div>
      </div>

      {/* Tier Filter Tabs */}
      <div className="gs-card" style={{ padding: '12px 16px', display: 'flex', gap: '8px', overflowX: 'auto' }}>
        {tiers.map(tier => (
          <button
            key={tier}
            onClick={() => setSelectedTier(tier)}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '13px',
              backgroundColor: selectedTier === tier ? 'var(--gs-primary-blue)' : 'transparent',
              color: selectedTier === tier ? '#fff' : 'var(--gs-text-secondary)',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap'
            }}
          >
            {tier}
          </button>
        ))}
      </div>

      {/* Main Two-Column Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: '24px', alignItems: 'flex-start' }}>
        {/* Personas List */}
        <div className="gs-card" style={{ padding: '16px', maxHeight: '720px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filteredPersonas.map(persona => {
            const isSelected = selectedPersona.code === persona.code;
            return (
              <div
                key={persona.code}
                onClick={() => setSelectedPersona(persona)}
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  backgroundColor: isSelected ? 'rgba(37, 99, 235, 0.1)' : 'var(--gs-hover-bg)',
                  border: isSelected ? '2px solid #2563EB' : '1px solid transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: isSelected ? '#2563EB' : 'var(--gs-text-primary)' }}>
                    {persona.name}
                  </span>
                  <ArrowRight size={14} color={isSelected ? '#2563EB' : 'var(--gs-text-secondary)'} />
                </div>
                <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>
                  <code>{persona.code}</code>
                </div>
                <div style={{ fontSize: '11px', color: '#0F9D8A', fontWeight: 600, marginTop: '2px' }}>
                  {persona.tier}
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Persona Deep Inspection & Live Preview */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="gs-card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid var(--gs-border-color)', paddingBottom: '16px', marginBottom: '18px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <UserCheck size={24} color="#2563EB" />
                  <h2 style={{ fontSize: '22px', fontWeight: 800, margin: 0 }}>{selectedPersona.name}</h2>
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                  <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>{selectedPersona.code}</span>
                  <span className="gs-badge gs-badge-success" style={{ fontSize: '11px' }}>{selectedPersona.tier}</span>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Data Isolation Scope</div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#16803C', marginTop: '2px' }}>
                  {selectedPersona.scope}
                </div>
              </div>
            </div>

            <p style={{ fontSize: '14px', color: 'var(--gs-text-secondary)', lineHeight: 1.6, marginBottom: '20px' }}>
              {selectedPersona.description}
            </p>

            {/* Core Responsibilities */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '10px' }}>Core Responsibilities & Workflows</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {selectedPersona.primaryResponsibilities.map((resp, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                    <CheckCircle2 size={16} color="#16803C" style={{ flexShrink: 0 }} />
                    <span>{resp}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Configured Dashboard Widgets */}
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '10px' }}>Persona-Tailored UI Modules</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                {selectedPersona.sampleWidgets.map((widget, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--gs-hover-bg)',
                      border: '1px solid var(--gs-border-color)',
                      fontSize: '13px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <Layers size={15} color="#2563EB" />
                    <span>{widget}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Simulation Preview Box */}
          <div className="gs-card" style={{ padding: '20px', borderLeft: '4px solid #0F9D8A' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <ShieldCheck size={18} color="#0F9D8A" />
              <h4 style={{ fontSize: '15px', fontWeight: 800, margin: 0 }}>RBAC Enforcement Guarantee</h4>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', margin: 0, lineHeight: 1.5 }}>
              All 22 personas are verified in Django permissions (<code>apps.dms.dms_permissions.IsDmsScopedUser</code>).
              Couriers only see jobs assigned to their driver ID; hub managers only access their local depot; customers only see their own track-and-trace milestones.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};


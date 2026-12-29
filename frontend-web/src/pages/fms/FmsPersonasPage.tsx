import React, { useState } from 'react';
import {
  Users,
  ShieldCheck,
  Building2,
  Truck,
  Wrench,
  Navigation,
  Fuel,
  Zap,
  DollarSign,
  AlertTriangle,
  FileText,
  Search,
  Filter,
  CheckCircle2,
  UserCheck,
  ChevronRight,
  Lock,
  Layers,
  Activity,
  Cpu
} from 'lucide-react';

interface FmsPersona {
  code: string;
  title: string;
  category: 'Executive' | 'Operations' | 'Drivers' | 'Maintenance' | 'Safety' | 'Sustainability' | 'Finance';
  scope: string;
  description: string;
  coreResponsibilities: string[];
  systemPermissions: string[];
  keyKpis: string[];
}

export const FmsPersonasPage: React.FC = () => {
  const [selectedPersonaCode, setSelectedPersonaCode] = useState<string>('ENTERPRISE_FLEET_DIRECTOR');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const personas: FmsPersona[] = [
    {
      code: 'PLATFORM_SUPER_ADMIN',
      title: 'Platform Super Administrator',
      category: 'Executive',
      scope: 'Global Multi-Tenant SaaS',
      description: 'Global SaaS root administrator governing platform-wide multi-tenant fleet isolation, system configurations, cross-company security policies, and API gateways.',
      coreResponsibilities: [
        'Multi-tenant database schema governance and tenant provisioning',
        'Global role definitions and security boundary enforcement',
        'System audit logs and infrastructure health monitoring'
      ],
      systemPermissions: ['SUPER_ADMIN_ALL', 'TENANT_PROVISION', 'GLOBAL_AUDIT_LOGS'],
      keyKpis: ['Platform Uptime: 99.99%', 'API Gateway Latency < 45ms', '0 Cross-Tenant Leaks']
    },
    {
      code: 'ENTERPRISE_FLEET_DIRECTOR',
      title: 'Enterprise Fleet Director',
      category: 'Executive',
      scope: 'Global Enterprise Group',
      description: 'Executive head of international fleet assets, governing multi-country capital expenditure, fleet lifecycle procurement, total cost of ownership (TCO), and overarching operational readiness.',
      coreResponsibilities: [
        'Fleet procurement, leasing agreements, and asset disposal schedules',
        'Enterprise operating expenditure (OPEX) and fuel budgets',
        'Fleet utilization barometers and regional capacity balancing'
      ],
      systemPermissions: ['FLEET_EXECUTIVE_READ', 'BUDGET_APPROVAL', 'ASSET_ACQUISITION'],
      keyKpis: ['Fleet Utilization > 85%', 'TCO per km: €1.42', 'Capex ROI: +18.4%']
    },
    {
      code: 'REGIONAL_FLEET_VP',
      title: 'Regional Fleet Vice President',
      category: 'Executive',
      scope: 'Continental Region (e.g. EU / DACH)',
      description: 'Regional executive overseeing fleet networks across multiple country branches, cross-border corridors, and regional depot hubs.',
      coreResponsibilities: [
        'Multi-depot resource allocation and trailer repositioning',
        'Regional service level agreements (SLAs) with shippers and 3PL partners',
        'Cross-border operational compliance monitoring'
      ],
      systemPermissions: ['REGIONAL_FLEET_MANAGE', 'DEPOT_BALANCING', 'CROSS_BORDER_OVERRIDE'],
      keyKpis: ['Regional On-Time Dispatch: 98.7%', 'Empty Miles Ratio < 9.5%', 'Regional Budget Compliance']
    },
    {
      code: 'DEPOT_OPERATIONS_MANAGER',
      title: 'Depot Operations Manager',
      category: 'Operations',
      scope: 'Single Depot / Hub Facility',
      description: 'Operational manager responsible for a specific physical depot facility, overseeing yard parking, vehicle readiness staging, driver shifts, and daily dispatch execution.',
      coreResponsibilities: [
        'Depot vehicle staging and yard traffic control',
        'Daily shift handovers, vehicle sign-outs, and return reconciliations',
        'Coordination between dispatch planning and workshop maintenance bays'
      ],
      systemPermissions: ['DEPOT_SCOPED_MANAGE', 'ASSIGNMENT_CREATE', 'YARD_STAGING_CONTROL'],
      keyKpis: ['Depot Fleet Readiness > 92%', 'Yard Dwell Time < 35 mins', 'Turnaround Time']
    },
    {
      code: 'FLEET_DISPATCHER',
      title: 'Fleet Dispatcher & Linehaul Planner',
      category: 'Operations',
      scope: 'Depot & Active Corridors',
      description: 'Tactical coordinator who executes daily transport trips, pairings qualified drivers with roadworthy vehicles and matched trailers, synchronized with GlobSuite TMS.',
      coreResponsibilities: [
        'TMS transport order to vehicle/driver allocation',
        'Linehaul departure dispatch triggers and route monitoring',
        'Real-time transit exception handling and route re-sequencing'
      ],
      systemPermissions: ['TRIP_CREATE', 'TRIP_DISPATCH', 'DRIVER_VEHICLE_PAIR'],
      keyKpis: ['On-Time Linehaul Departure: 99.1%', 'Driver Shift Utilization: 94%', 'Dispatch Exceptions Resolved < 15m']
    },
    {
      code: 'DRIVER_WORKFORCE_MANAGER',
      title: 'Driver Workforce & HR Manager',
      category: 'Drivers',
      scope: 'Regional Driver Roster',
      description: 'Manager overseeing commercial driver recruiting, licensing credentials, mandatory medical certificates, tachograph hours of service (HOS) legal rules, and driver payroll hours.',
      coreResponsibilities: [
        'Driver licensing validation (Class CE, ADR, Code 95 EU)',
        'Tachograph driving hours tracking to prevent fatigue violations',
        'Driver onboarding, safety scoring reviews, and disciplinary actions'
      ],
      systemPermissions: ['DRIVER_MANAGE', 'CREDENTIAL_VERIFY', 'HOS_AUDIT', 'DRIVER_BLOCK_TOGGLE'],
      keyKpis: ['Zero Tachograph Violations', 'License Renewal Compliance: 100%', 'Driver Retention: 89%']
    },
    {
      code: 'COMMERCIAL_LINEHAUL_DRIVER',
      title: 'Heavy Commercial Linehaul Driver',
      category: 'Drivers',
      scope: 'Assigned Vehicle & Linehaul Trip',
      description: 'Professional commercial truck driver operating heavy semi-trailer tractors, executing pre-trip walkaround inspections, logging delivery milestones, and adhering to road safety.',
      coreResponsibilities: [
        'Mandatory digital pre-trip walkaround inspection submission',
        'Vehicle operation in compliance with tachograph driving/rest limits',
        'Immediate reporting of defects, roadside hazards, or safety incidents'
      ],
      systemPermissions: ['DRIVER_APP_ACCESS', 'INSPECTION_SUBMIT', 'DEFECT_REPORT', 'TRIP_UPDATE'],
      keyKpis: ['Individual Safety Score > 92', 'Pre-Trip Inspection Adherence: 100%', 'Fuel Eco-Driving Score']
    },
    {
      code: 'REGIONAL_SHUTTLE_DRIVER',
      title: 'Regional Shuttle / Drayage Driver',
      category: 'Drivers',
      scope: 'Local Depot / Port Hubs',
      description: 'Commercial driver executing short-haul shuttle routes between container terminals, cross-dock warehouses, and rail yards.',
      coreResponsibilities: [
        'Rapid turn chassis container drayage and drop-and-hook operations',
        'Trailer seal verification and gate check-in scanning',
        'Shift turnaround adherence in urban freight zones'
      ],
      systemPermissions: ['DRIVER_APP_ACCESS', 'SHUTTLE_TRIP_EXECUTE', 'COUPLING_SCAN'],
      keyKpis: ['Container Turns per Shift: 4.8', 'Gate Turn Time < 20m', 'Zero Coupling Incidents']
    },
    {
      code: 'EV_FLEET_SPECIALIST',
      title: 'EV Fleet Specialist & Charging Planner',
      category: 'Sustainability',
      scope: 'Electric Commercial Assets',
      description: 'Specialist managing electric commercial trucks, high-power DC megawatt charging depots, battery state-of-health (SoH), and off-peak charging schedules.',
      coreResponsibilities: [
        'Depot charging bay scheduling and grid load balancing',
        'Real-time battery state of charge (SoC) route range monitoring',
        'Battery degradation tracking and warranty compliance'
      ],
      systemPermissions: ['EV_CHARGING_MANAGE', 'TELEMATICS_READ', 'ENERGY_SCHEDULE'],
      keyKpis: ['EV Availability > 95%', 'Off-Peak Charging Ratio: 88%', 'Zero Stranded Vehicles']
    },
    {
      code: 'FLEET_SAFETY_OFFICER',
      title: 'Fleet Safety & Risk Officer',
      category: 'Safety',
      scope: 'Group Fleet Operations',
      description: 'Safety professional responsible for driver safety telemetry (harsh braking, over-speeding, harsh cornering), telematics accident reconstruction, and insurance loss prevention.',
      coreResponsibilities: [
        'Driver safety scorecard calculation and corrective coaching',
        'On-site accident investigation and insurance claim documentation',
        'Enforcement of corporate safety policies and zero-tolerance speeding rules'
      ],
      systemPermissions: ['SAFETY_AUDIT', 'INCIDENT_MANAGE', 'DRIVER_COACHING_ASSIGN'],
      keyKpis: ['Fleet Safety Score: 94.6 / 100', 'Accidents per Million KM < 0.4', 'Claim Settlement Speed']
    },
    {
      code: 'COMPLIANCE_AUDITOR',
      title: 'Statutory Compliance Auditor',
      category: 'Safety',
      scope: 'International Regulatory Corridors',
      description: 'Legal compliance officer verifying mandatory government inspections (TÜV, MOT, DVA), ADR dangerous goods permits, international cabotage rules, and LEZ environmental stickers.',
      coreResponsibilities: [
        'Document expiry tracking and automated renewal notifications',
        'ADR equipment readiness on hazardous materials tankers',
        'Cross-border road transit permit verification'
      ],
      systemPermissions: ['COMPLIANCE_MANAGE', 'DOC_VERIFY', 'AUDIT_REPORT_EXPORT'],
      keyKpis: ['Valid Documentation: 99.8%', 'Zero Cabotage Fines', 'Inspection Pass Rate > 97%']
    },
    {
      code: 'WORKSHOP_MAINTENANCE_HEAD',
      title: 'Workshop Maintenance Head',
      category: 'Maintenance',
      scope: 'Depot Maintenance Facility',
      description: 'Leader of the depot mechanical workshop managing maintenance bays, technician shift assignments, preventive maintenance schedules, and spare parts supply lines.',
      coreResponsibilities: [
        'Work order scheduling and technician bay allocation',
        'Preventive maintenance (PM) compliance based on odometer & engine hours',
        'Workshop throughput efficiency and maintenance labor productivity'
      ],
      systemPermissions: ['WORK_ORDER_MANAGE', 'BAY_ALLOCATION', 'PARTS_REQUISITION'],
      keyKpis: ['Mean Time to Repair (MTTR) < 4.2h', 'PM Schedule Adherence: 96%', 'Rework Rate < 1.2%']
    },
    {
      code: 'HEAVY_DIESEL_TECHNICIAN',
      title: 'Certified Heavy Diesel & EV Technician',
      category: 'Maintenance',
      scope: 'Assigned Work Orders',
      description: 'Skilled certified mechanic performing mechanical, hydraulic, air brake, powertrain, and high-voltage electrical repairs on heavy commercial vehicles.',
      coreResponsibilities: [
        'Execution of work order tasks and diagnostic troubleshooting',
        'Replacement of brake pads, tires, air filters, and engine components',
        'Logging repair hours, parts used, and technical notes'
      ],
      systemPermissions: ['WORK_ORDER_EXECUTE', 'PARTS_CONSUME', 'TASK_COMPLETE'],
      keyKpis: ['First-Time Fix Rate: 94%', 'Work Order Efficiency: 102%', 'Zero Safety Protocol Violations']
    },
    {
      code: 'INSPECTION_QC_OFFICER',
      title: 'Inspection & QC Release Officer',
      category: 'Maintenance',
      scope: 'Depot QC Bay',
      description: 'Quality control officer with sole authority to inspect repaired vehicles, verify defect rectifications, sign off digital QC Release-to-Service, or impose Red-Tag grounding.',
      coreResponsibilities: [
        'Post-repair quality verification and road test sign-off',
        'Independent safety defect audit and immediate vehicle grounding',
        'Formal QC Release-to-Service authorization in FMS'
      ],
      systemPermissions: ['RELEASE_TO_SERVICE', 'GROUND_VEHICLE', 'QC_SIGN_OFF'],
      keyKpis: ['Zero Road Breakdowns post-service', 'Release Turnaround < 25 mins', '100% Audit Compliance']
    },
    {
      code: 'SPARE_PARTS_COORDINATOR',
      title: 'Spare Parts & Inventory Coordinator',
      category: 'Maintenance',
      scope: 'Depot Parts Storeroom',
      description: 'Warehouse coordinator managing truck spare parts inventory (tires, brake rotors, filters, motor oil, AdBlue), reorder thresholds, and OEM vendor deliveries.',
      coreResponsibilities: [
        'Stock management of high-turnover fleet consumables',
        'Parts issuance against specific FMS work orders',
        'Purchase orders and OEM core return logistics'
      ],
      systemPermissions: ['PARTS_INVENTORY_MANAGE', 'PURCHASE_ORDER_CREATE'],
      keyKpis: ['Parts Availability: 99.2%', 'Inventory Shrinkage < 0.1%', 'Core Credit Recovery: 100%']
    },
    {
      code: 'TELEMATICS_IOT_ENGINEER',
      title: 'Telematics & IoT Systems Engineer',
      category: 'Operations',
      scope: 'Fleet Hardware Infrastructure',
      description: 'Technical specialist governing CAN-bus hardware devices, OBD/FMS gateway wiring, GPS antenna calibration, SIM telematics connections, and Over-the-Air (OTA) firmware.',
      coreResponsibilities: [
        'Telematics device provisioning and vehicle binding',
        'Protocol decoding (J1939, CAN, MQTT) and data feed validation',
        'Geofence polygon configuration and automated trigger logic'
      ],
      systemPermissions: ['DEVICE_PROVISION', 'GEOFENCE_MANAGE', 'TELEMATICS_ADMIN'],
      keyKpis: ['Hardware Online Rate: 99.9%', 'OTA Firmware Success: 99.5%', 'Ping Jitter < 200ms']
    },
    {
      code: 'FUEL_ENERGY_ANALYST',
      title: 'Fuel & Energy Efficiency Analyst',
      category: 'Sustainability',
      scope: 'Group Fleet Operations',
      description: 'Data analyst reconciling fuel card provider invoices, identifying fuel theft or siphoning anomalies, and optimizing fleet consumption benchmarks (L/100km).',
      coreResponsibilities: [
        'Electronic fuel card data ingestion and automated discrepancy audits',
        'Fuel anomaly flagging (tank overfill, off-route fueling, mismatched odometer)',
        'Driver fuel efficiency coaching data delivery'
      ],
      systemPermissions: ['FUEL_AUDIT', 'ANOMALY_RESOLVE', 'ENERGY_EXPORT'],
      keyKpis: ['Fuel Theft Detection: 100%', 'Consumption Trend: -4.1% YoY', 'Invoice Audit Cycle < 24h']
    },
    {
      code: 'GREEN_LOGISTICS_OFFICER',
      title: 'Green Logistics & Sustainability Officer',
      category: 'Sustainability',
      scope: 'Corporate ESG & Fleet Decarbonization',
      description: 'Officer leading the fleet Scope 1 greenhouse gas reduction roadmap, EV transition planning, HVO100 biofuel adoption, and ISO 14083 carbon reporting.',
      coreResponsibilities: [
        'Fleet CO2 emission calculations and shipper sustainability reports',
        'Biofuel (HVO100) and electric commercial vehicle deployment strategy',
        'Sustainability compliance with EU Corporate Sustainability Due Diligence'
      ],
      systemPermissions: ['ESG_REPORTS_READ', 'EMISSIONS_AUDIT', 'GREEN_METRICS_EXPORT'],
      keyKpis: ['Fleet CO2e Reduction: -14% YoY', 'Zero-Emission Fleet Share: 18%', 'ISO 14083 Certified']
    },
    {
      code: 'FLEET_FINANCE_CONTROLLER',
      title: 'Fleet Finance & TCO Controller',
      category: 'Finance',
      scope: 'Enterprise Financial Operations',
      description: 'Finance controller calculating vehicle asset depreciation, monthly leasing payments, toll road costs (e.g. German Toll Collect), driver trip allowances, and cost per kilometer.',
      coreResponsibilities: [
        'Cost-per-kilometer profitability calculation per vehicle and corridor',
        'Toll road billing reconciliation and fuel card expense ledgering',
        'Asset depreciation schedules and leasing contract terminations'
      ],
      systemPermissions: ['FINANCE_FULL_ACCESS', 'COST_ALLOCATION', 'INVOICE_APPROVAL'],
      keyKpis: ['Cost per KM Variance < 1.5%', 'Toll Dispute Recovery: €42k', 'Month-End Close in 2 Days']
    },
    {
      code: 'INSURANCE_CLAIMS_MANAGER',
      title: 'Insurance & Claims Manager',
      category: 'Finance',
      scope: 'Fleet Claims & Liability',
      description: 'Legal insurance manager processing collision claims, cargo damage liability (CMR), third-party subrogation recovery, and fleet underwriter negotiations.',
      coreResponsibilities: [
        'End-to-end commercial vehicle insurance claim handling',
        'Evidence package compilation (telematics, dashcam, driver statements)',
        'Recovery of subrogation damages from third-party insurers'
      ],
      systemPermissions: ['CLAIMS_MANAGE', 'INSURANCE_DOC_AUDIT', 'LEGAL_SETTLEMENT'],
      keyKpis: ['Subrogation Recovery Rate: 84%', 'Claim Cycle Time < 18 Days', 'Loss Ratio < 45%']
    },
    {
      code: 'SUBCONTRACTOR_CARRIER_LEAD',
      title: 'Subcontractor & Carrier Manager',
      category: 'Operations',
      scope: 'Third-Party Partner Fleets',
      description: 'Partner manager handling contracted third-party carriers, spot chartered trucks, and outsourced owner-operators to ensure safety compliance and TMS visibility.',
      coreResponsibilities: [
        'Subcontractor safety verification, insurance, and operating permits',
        'Chartered truck telematics integration or driver mobile app tracking',
        'Carrier rate negotiations and scorecard performance reviews'
      ],
      systemPermissions: ['CARRIER_PARTNER_MANAGE', 'SUBCONTRACT_TRIP_DISPATCH'],
      keyKpis: ['Subcontractor On-Time: 97.4%', 'Carrier Compliance: 100%', 'Spot Rate Competitiveness']
    },
    {
      code: 'TRAILER_ASSET_CONTROLLER',
      title: 'Trailer & Equipment Asset Controller',
      category: 'Operations',
      scope: 'Regional Trailer Pool',
      description: 'Equipment manager tracking dry vans, refrigerated reefers, container chassis, and low-bed trailers, monitoring reefer temperature setpoints, and coupling status.',
      coreResponsibilities: [
        'Trailer pool inventory balancing across international logistics hubs',
        'Reefer cold-chain telematics monitoring (temperature dataloggers)',
        'Trailer preventive maintenance, brake testing, and tire changes'
      ],
      systemPermissions: ['TRAILER_MANAGE', 'REEFER_TELEMETRY', 'COUPLING_OVERRIDE'],
      keyKpis: ['Trailer Utilization: 88%', 'Zero Cold Chain Temperature Breaks', 'Chassis Turn Time']
    },
    {
      code: 'CUSTOMER_LOGISTICS_AUDITOR',
      title: 'Customer Logistics Auditor (Read-Only)',
      category: 'Executive',
      scope: 'Dedicated Client Cargo Legs',
      description: 'External shipper client or regulatory auditor granted read-only visibility into dedicated vehicle positions, SLA milestone timestamps, and verified Scope 1 carbon emission records.',
      coreResponsibilities: [
        'Audit of dedicated contract vehicle availability and transit progress',
        'Review of verified pre-trip inspection logs for high-value cargo transport',
        'Export of shipment carbon certificates for corporate ESG reporting'
      ],
      systemPermissions: ['CUSTOMER_PORTAL_READ', 'DEDICATED_TRACKING_VIEW', 'ESG_EXPORT'],
      keyKpis: ['Real-Time SLA Transparency', 'Audit Report Generation < 10s', '100% Data Confidentiality']
    },
    {
      code: 'INTEGRATION_SERVICE',
      title: 'Automated API Service Principal',
      category: 'Operations',
      scope: 'M2M System Integration',
      description: 'Machine-to-machine service principal automating telemetry ingestion from OEM telematics platforms (Volvo Connect, Scania Fleet, Mercedes-Benz Trucks Fleetboard), TMS dispatch, and WMS staging.',
      coreResponsibilities: [
        'High-throughput CAN-bus and GPS position streaming ingestion',
        'Automated trip dispatch status synchronization with GlobSuite TMS',
        'Depot geofence entry/exit automated webhook delivery'
      ],
      systemPermissions: ['API_TELEMETRY_INGEST', 'SYSTEM_WEBHOOK_EMIT', 'TMS_SYNC'],
      keyKpis: ['Message Throughput > 15,000 msgs/min', 'Zero Dropped Telematics Packets', 'OAuth 2.0 Mutual TLS']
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
              Fleet Management Personas & Scoped RBAC System
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              24 Enterprise Personas
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <span className="gs-badge gs-badge-success" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle2 size={13} />
            Seeded in Tenant Security Authority
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="gs-card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {(['all', 'Executive', 'Operations', 'Drivers', 'Maintenance', 'Safety', 'Sustainability', 'Finance'] as const).map(cat => (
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
            placeholder="Search personas, scopes, roles..."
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
                          : persona.category === 'Maintenance'
                          ? 'gs-badge-warning'
                          : persona.category === 'Safety'
                          ? 'gs-badge-danger'
                          : persona.category === 'Sustainability'
                          ? 'gs-badge-teal'
                          : 'gs-badge-success'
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
                Core Operational Responsibilities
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

            {/* Operational Persona Banner Note */}
            <div style={{ padding: '12px 16px', backgroundColor: '#EBF7EE', border: '1px solid #BBF7D0', borderRadius: '6px', fontSize: '12px', color: '#166534', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={18} />
              <span>
                Tenant Isolation Active: When logged in as this persona, backend REST filters enforce multi-tenant company and depot boundary data isolation automatically.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

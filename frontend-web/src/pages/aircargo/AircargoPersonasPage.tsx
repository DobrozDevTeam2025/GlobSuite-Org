import React, { useState } from 'react';
import {
  Users,
  Shield,
  Plane,
  Scale,
  ShieldCheck,
  Flame,
  Layers,
  Warehouse,
  Truck,
  DollarSign,
  FileText,
  Building2,
  CheckCircle2,
  ArrowRight,
  Briefcase
} from 'lucide-react';

interface AirPersona {
  code: string;
  name: string;
  category: string;
  description: string;
  iconName: string;
  permissions: string[];
  stationScope: string;
}

const AIR_PERSONAS: AirPersona[] = [
  {
    code: 'AIR_EXPORT_SPECIALIST',
    name: 'Air Export Operations Specialist',
    category: 'Commercial & Export Ops',
    description: 'Manages air cargo enquiries, customer quotations, routing options, and booking creations.',
    iconName: 'Plane',
    permissions: ['aircargo.create_booking', 'aircargo.view_quotations', 'aircargo.calculate_weight'],
    stationScope: 'Origin Station',
  },
  {
    code: 'AIR_IMPORT_SPECIALIST',
    name: 'Air Import & Delivery Coordinator',
    category: 'Import & Delivery',
    description: 'Handles arrival notices, flight de-manifesting, cargo breakdown, and delivery scheduling.',
    iconName: 'Warehouse',
    permissions: ['aircargo.view_manifests', 'aircargo.process_breakdown', 'aircargo.create_pod'],
    stationScope: 'Destination Station',
  },
  {
    code: 'AIR_PRICING_MANAGER',
    name: 'Airfreight Pricing & Yield Manager',
    category: 'Finance & Yield',
    description: 'Configures airline rate cards, fuel/security surcharges, and minimum chargeable weight rules.',
    iconName: 'DollarSign',
    permissions: ['aircargo.manage_rates', 'aircargo.view_margins', 'aircargo.approve_discounts'],
    stationScope: 'Global / Enterprise',
  },
  {
    code: 'AIR_SPACE_CONTROLLER',
    name: 'Flight Capacity & Allotment Controller',
    category: 'Airline Capacity & BSA',
    description: 'Monitors Block Space Agreements (BSA), hard/soft blocks, flight cutoffs, and space confirmations.',
    iconName: 'Layers',
    permissions: ['aircargo.manage_bsa', 'aircargo.allocate_capacity', 'aircargo.confirm_space'],
    stationScope: 'Regional Airline Station',
  },
  {
    code: 'FLIGHT_OPERATIONS_CONTROLLER',
    name: 'Flight Radar & ACARS Tracking Officer',
    category: 'Flight Telemetry',
    description: 'Monitors live flight milestones (DEP, ARR, AWD, NFD), delays, and air traffic slot restrictions.',
    iconName: 'Plane',
    permissions: ['aircargo.view_flight_events', 'aircargo.record_flight_events'],
    stationScope: 'Operations Control Center',
  },
  {
    code: 'AVIATION_SECURITY_OFFICER',
    name: 'Certified Aviation Security Screener',
    category: 'Security & Compliance',
    description: 'Conducts dual-view X-Ray, Explosive Trace Detection (ETD), and assigns SPX/SCO security status.',
    iconName: 'ShieldCheck',
    permissions: ['aircargo.conduct_screening', 'aircargo.issue_spx_cert', 'aircargo.reject_cargo'],
    stationScope: 'Airport Security Checkpoint',
  },
  {
    code: 'DGR_COMPLIANCE_INSPECTOR',
    name: 'IATA Dangerous Goods (DGR) Specialist',
    category: 'Hazmat & Compliance',
    description: 'Performs UN packaging inspections, verification of Shipper Declarations, and CAO restrictions.',
    iconName: 'Flame',
    permissions: ['aircargo.review_dg_declaration', 'aircargo.sign_dgr_checklist'],
    stationScope: 'Hazmat Staging Bay',
  },
  {
    code: 'RAMP_LOADMASTER',
    name: 'Airport Ramp Loadmaster & ULD Planner',
    category: 'Ramp & ULD Operations',
    description: 'Plans ULD pallet/container build-up, aircraft position allocation, and deadload manifest reconciliation.',
    iconName: 'Layers',
    permissions: ['aircargo.build_uld', 'aircargo.reconcile_manifest', 'aircargo.finalize_flight_load'],
    stationScope: 'Ramp / Apron Staging',
  },
  {
    code: 'ORIGIN_WAREHOUSE_LEAD',
    name: 'Terminal Acceptance & Scale Inspector',
    category: 'Terminal Receiving',
    description: 'Receives cargo at the origin warehouse, scans barcodes, and verifies gross weight against scale reading.',
    iconName: 'Scale',
    permissions: ['aircargo.create_receipt', 'aircargo.inspect_packaging', 'aircargo.flag_variance'],
    stationScope: 'Origin Airport Terminal',
  },
  {
    code: 'CUSTOMS_BROKER_AIR',
    name: 'Airport Customs Clearance Broker',
    category: 'Customs & Milestones',
    description: 'Submits import/export declarations, monitors bonded warehouse entry, and logs customs releases.',
    iconName: 'FileText',
    permissions: ['aircargo.submit_declaration', 'aircargo.log_customs_release'],
    stationScope: 'Customs Terminal Station',
  },
  {
    code: 'AIR_CLAIMS_SETTLEMENT_OFFICER',
    name: 'Cargo Irregularity & Claims Specialist',
    category: 'Claims & Quality',
    description: 'Investigates offloads, cargo damage, shortages, temperature excursions, and processes claims.',
    iconName: 'AlertTriangle',
    permissions: ['aircargo.record_irregularity', 'aircargo.settle_claims'],
    stationScope: 'Global Claims Center',
  },
  {
    code: 'AIR_EXECUTIVE_DIRECTOR',
    name: 'Global Air Cargo Managing Director',
    category: 'Executive Governance',
    description: 'Oversees enterprise air freight network, global station yields, capacity contracts, and customer SLAs.',
    iconName: 'Briefcase',
    permissions: ['aircargo.admin_all', 'aircargo.view_executive_tower', 'aircargo.audit_compliance'],
    stationScope: 'Global HQ',
  },
];

export const AircargoPersonasPage: React.FC = () => {
  const [selectedPersona, setSelectedPersona] = useState<AirPersona>(AIR_PERSONAS[0]);
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const categories = ['ALL', ...Array.from(new Set(AIR_PERSONAS.map((p) => p.category)))];

  const filteredPersonas = AIR_PERSONAS.filter(
    (p) => activeCategory === 'ALL' || p.category === activeCategory
  );

  return (
    <div className="p-6 bg-[#F5F7FA] min-h-screen text-[#263746]">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-[#DCE3EA] gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#12304A] text-white rounded-lg shadow-sm">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#12304A]">Air Cargo Enterprise Personas & RBAC Directory</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 bg-blue-50 text-[#12304A] rounded-lg text-xs font-bold border border-blue-200">
            24 Roles Configured in tenant_roles
          </span>
        </div>
      </div>

      {/* Category Pills */}
      <div className="mt-6 flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeCategory === cat
                ? 'bg-[#12304A] text-white shadow-sm'
                : 'bg-white border border-[#DCE3EA] text-gray-600 hover:bg-gray-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Personas Grid & Detail Pane */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Persona List */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPersonas.map((p) => (
            <div
              key={p.code}
              onClick={() => setSelectedPersona(p)}
              className={`p-4 rounded-xl border cursor-pointer transition shadow-sm ${
                selectedPersona.code === p.code
                  ? 'bg-blue-50/60 border-[#167D9A] ring-1 ring-[#167D9A]'
                  : 'bg-white border-[#DCE3EA] hover:border-gray-300'
              }`}
            >
              <div className="flex justify-between items-start">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                  {p.category}
                </span>
                <span className="text-[11px] font-mono text-gray-400">{p.stationScope}</span>
              </div>
              <h3 className="font-bold text-sm text-[#12304A] mt-2">{p.name}</h3>
              <p className="text-xs text-gray-500 mt-1 line-clamp-2">{p.description}</p>
              <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between">
                <span className="text-[11px] font-mono font-semibold text-[#167D9A]">{p.code}</span>
                <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
              </div>
            </div>
          ))}
        </div>

        {/* Right: Selected Persona Profile Card */}
        <div className="bg-white p-6 rounded-xl border border-[#DCE3EA] shadow-sm h-fit sticky top-6">
          <div className="flex items-center gap-3 pb-4 border-b border-[#DCE3EA]">
            <div className="p-3 bg-[#12304A] text-white rounded-xl">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold tracking-wider uppercase text-[#167D9A]">
                {selectedPersona.category}
              </span>
              <h2 className="text-base font-bold text-[#12304A]">{selectedPersona.name}</h2>
              <p className="text-xs font-mono text-gray-400">{selectedPersona.code}</p>
            </div>
          </div>

          <div className="mt-4">
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Role Responsibilities</h4>
            <p className="text-xs text-gray-600 mt-1 leading-relaxed bg-gray-50 p-3 rounded-lg border border-gray-100">
              {selectedPersona.description}
            </p>
          </div>

          <div className="mt-4">
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Station & Facility Scope</h4>
            <p className="text-xs font-semibold text-[#12304A] mt-1 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-[#167D9A]" />
              {selectedPersona.stationScope}
            </p>
          </div>

          <div className="mt-5">
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Assigned System Permissions</h4>
            <div className="mt-2 space-y-1.5">
              {selectedPersona.permissions.map((perm) => (
                <div key={perm} className="flex items-center gap-2 text-xs font-mono text-gray-700 bg-blue-50/40 px-2.5 py-1 rounded border border-blue-100">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#167D9A]" />
                  {perm}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => alert(`Simulating active session as ${selectedPersona.name}`)}
            className="w-full mt-6 bg-[#12304A] hover:bg-[#1b4366] text-white py-2.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-2 shadow-sm"
          >
            <CheckCircle2 className="w-4 h-4" />
            Switch Active Persona Context
          </button>
        </div>
      </div>
    </div>
  );
};
export default AircargoPersonasPage;

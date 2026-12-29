import React, { useState } from 'react';
import {
  Users,
  Shield,
  CheckCircle2,
  Search,
  Filter,
  Compass,
  Cpu,
  BarChart3,
  Building2,
  DollarSign,
  AlertTriangle,
  Leaf,
  Globe2,
  ArrowRight
} from 'lucide-react';

interface FourplPersona {
  code: string;
  name: string;
  category: 'LEADERSHIP' | 'OPERATIONS' | 'SOURCING_GOVERNANCE' | 'FINANCE_LEGAL' | 'EXTERNAL_PORTAL';
  description: string;
  permissionsCount: number;
  dataScope: string;
}

export const FourplPersonasPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [activePersona, setActivePersona] = useState<string>('fourpl_control_tower_mgr');

  const personas: FourplPersona[] = [
    {
      code: 'fourpl_super_admin',
      name: 'Global 4PL Network Super Administrator',
      category: 'LEADERSHIP',
      description: 'Super administrative control across all global 4PL networks, multi-company tenants, orchestration rules, and core configuration.',
      permissionsCount: 88,
      dataScope: 'Global Multi-Tenant',
    },
    {
      code: 'fourpl_network_director',
      name: '4PL Supply Chain Solutions Director',
      category: 'LEADERSHIP',
      description: 'Oversees global supply chain orchestration strategy, partner commercial agreements, network design, and client value generation.',
      permissionsCount: 72,
      dataScope: 'Enterprise Network',
    },
    {
      code: 'fourpl_control_tower_mgr',
      name: '4PL Control Tower Operations Manager',
      category: 'OPERATIONS',
      description: 'Directs 24/7 global control tower operations, tracking live multi-modal movements, transit risk interventions, and operational escalations.',
      permissionsCount: 65,
      dataScope: 'Active Movements & Escalations',
    },
    {
      code: 'fourpl_orchestration_spec',
      name: 'Multi-Provider Logistics Orchestrator',
      category: 'OPERATIONS',
      description: 'Designs end-to-end multi-leg execution plans, evaluates provider routing options (cost, SLA, transit, green), and manages handovers.',
      permissionsCount: 58,
      dataScope: 'Leg Allocations & Routing',
    },
    {
      code: 'fourpl_procurement_mgr',
      name: 'Freight Procurement & Sourcing Manager',
      category: 'SOURCING_GOVERNANCE',
      description: 'Manages carrier RFQs, tenders, freight contract benchmarking, dynamic spot bidding, and procurement optimization.',
      permissionsCount: 54,
      dataScope: 'Tenders & Sourcing Contracts',
    },
    {
      code: 'fourpl_sla_governance_mgr',
      name: 'SLA Governance & Carrier Performance Auditor',
      category: 'SOURCING_GOVERNANCE',
      description: 'Audits provider contract SLAs, calculates on-time metrics, leads monthly partner scorecards, and enforces performance penalties.',
      permissionsCount: 48,
      dataScope: 'Carrier Audits & Scorecards',
    },
    {
      code: 'fourpl_risk_analyst',
      name: 'Supply Chain Risk & Disruption Analyst',
      category: 'OPERATIONS',
      description: 'Monitors global geopolitical events, severe weather disruption, port congestion, strike alerts, and rerouting contingencies.',
      permissionsCount: 42,
      dataScope: 'Risk Feeds & Interventions',
    },
    {
      code: 'fourpl_operations_coord',
      name: '3PL Multi-Modal Shipment Coordinator',
      category: 'OPERATIONS',
      description: 'Manages hands-on 3PL transport execution, booking confirmations, linehaul scheduling, and carrier dispatch instructions.',
      permissionsCount: 50,
      dataScope: 'Shipment Operations',
    },
    {
      code: 'fourpl_customs_mgr',
      name: 'International Trade & Customs Compliance Specialist',
      category: 'SOURCING_GOVERNANCE',
      description: 'Coordinates cross-border customs declarations, tariff codes, bonded transfers, regulatory sanctions, and import/export releases.',
      permissionsCount: 46,
      dataScope: 'Customs Cases & Sanctions',
    },
    {
      code: 'fourpl_3pl_warehouse_lead',
      name: '3PL Contract Warehousing & Distribution Lead',
      category: 'OPERATIONS',
      description: 'Coordinates distributed 3PL warehouses, cross-dock ASN receiving, inventory batch allocation, and fulfillment dispatch.',
      permissionsCount: 44,
      dataScope: 'Warehouse Orders & Stock',
    },
    {
      code: 'fourpl_carrier_partner_mgr',
      name: 'Carrier Network & Partner Relationship Manager',
      category: 'SOURCING_GOVERNANCE',
      description: 'Onboards and credentials 3PL logistics service providers, ocean carriers, airlines, and regional hauliers.',
      permissionsCount: 40,
      dataScope: 'Partner Profiles & Credentials',
    },
    {
      code: 'fourpl_finance_settlement',
      name: 'Gainshare & Cost Settlement Accountant',
      category: 'FINANCE_LEGAL',
      description: 'Audits carrier freight bills, verifies rate cards, manages pass-through client invoices, and calculates 4PL gainshare fee savings.',
      permissionsCount: 52,
      dataScope: 'Billing & Gainshare Ledger',
    },
    {
      code: 'fourpl_claims_adjuster',
      name: 'Cargo Claims & Liability Adjuster',
      category: 'FINANCE_LEGAL',
      description: 'Investigates cargo damage, transit loss, temperature excursions, carrier liability limits, and insurance recovery.',
      permissionsCount: 38,
      dataScope: 'Claims & Incident Reports',
    },
    {
      code: 'fourpl_customer_success',
      name: 'Client Account Executive & Service Desk Lead',
      category: 'OPERATIONS',
      description: 'Manages enterprise client communications, proactive milestone visibility, customer exceptions, and service requests.',
      permissionsCount: 36,
      dataScope: 'Client Accounts & Tickets',
    },
    {
      code: 'fourpl_enterprise_shipper',
      name: 'Enterprise Shipper (Client Portal)',
      category: 'EXTERNAL_PORTAL',
      description: 'Enterprise client representative ordering freight, viewing multi-provider tracking milestones, and monitoring supply chain KPIs.',
      permissionsCount: 22,
      dataScope: 'Customer Scoped Data',
    },
    {
      code: 'fourpl_contract_carrier',
      name: 'Contracted Carrier / Haulier Partner',
      category: 'EXTERNAL_PORTAL',
      description: 'External partner accessing assigned shipment legs, confirming pickup/dispatch, uploading PODs, and reporting exceptions.',
      permissionsCount: 20,
      dataScope: 'Assigned Legs Only',
    },
    {
      code: 'fourpl_esg_analyst',
      name: 'Green Logistics & Carbon Footprint Auditor',
      category: 'SOURCING_GOVERNANCE',
      description: 'Measures Scope 3 emissions across multimodal lanes, benchmarks green carrier ratings, and prepares ESG compliance audits.',
      permissionsCount: 34,
      dataScope: 'Emissions & Carbon Ratings',
    },
  ];

  const filtered = personas.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="p-6 bg-[#F4F6F8] min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-[#D9E1E8] mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-white bg-[#123456] rounded">
              3PL / 4PL Logistics Management Platform
            </span>
            <span className="text-xs text-gray-500 font-medium">Enterprise Role Governance</span>
          </div>
          <h1 className="text-2xl font-bold text-[#123456] mt-1.5 flex items-center gap-2">
            <Users className="w-7 h-7 text-[#2563EB]" />
            Enterprise Role Directory & Persona Simulator
          </h1>
        </div>
        <div className="flex items-center gap-3 mt-4 md:mt-0">
          <span className="text-xs px-3 py-1.5 font-bold rounded bg-emerald-100 text-emerald-800 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            17 Personas Active in System Roles
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-lg border border-[#D9E1E8] shadow-sm mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            placeholder="Search personas by name, code, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-[#D9E1E8] rounded bg-gray-50/50 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs flex-wrap">
          {['ALL', 'LEADERSHIP', 'OPERATIONS', 'SOURCING_GOVERNANCE', 'FINANCE_LEGAL', 'EXTERNAL_PORTAL'].map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCategory(c)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                selectedCategory === c
                  ? 'bg-[#123456] text-white'
                  : 'bg-white border border-[#D9E1E8] text-gray-600 hover:bg-gray-100'
              }`}
            >
              {c.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Personas Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((persona) => {
          const isActive = activePersona === persona.code;
          return (
            <div
              key={persona.code}
              className={`bg-white rounded-lg border shadow-sm p-5 transition-all flex flex-col justify-between ${
                isActive
                  ? 'border-[#2563EB] ring-2 ring-blue-100'
                  : 'border-[#D9E1E8] hover:border-gray-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-100 text-[#123456]">
                    {persona.category.replace(/_/g, ' ')}
                  </span>
                  {isActive ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      Simulated Role
                    </span>
                  ) : (
                    <button
                      onClick={() => setActivePersona(persona.code)}
                      className="text-[10px] font-semibold text-[#2563EB] hover:underline"
                    >
                      Simulate &rarr;
                    </button>
                  )}
                </div>

                <h3 className="font-bold text-sm text-[#123456] mt-1">{persona.name}</h3>
                <code className="text-[11px] text-[#2563EB] block font-mono mt-0.5">
                  {persona.code}
                </code>

                <p className="text-xs text-gray-600 mt-2.5 line-clamp-3 leading-relaxed">
                  {persona.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-gray-400 block">Data Isolation</span>
                  <span className="font-semibold text-gray-700">{persona.dataScope}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-gray-400 block">RBAC Grants</span>
                  <span className="font-bold text-[#0F9D8A]">{persona.permissionsCount} permissions</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FourplPersonasPage;

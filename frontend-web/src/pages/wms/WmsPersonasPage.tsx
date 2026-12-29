import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Shield,
  ShieldCheck,
  Warehouse,
  Boxes,
  Truck,
  CheckCircle2,
  Lock,
  ArrowRight,
  Eye,
  Key,
  Layers,
  FileText,
  DollarSign,
  QrCode
} from 'lucide-react';

interface PersonaSpec {
  code: string;
  name: string;
  scope: string;
  category: 'LEADERSHIP' | 'FLOOR' | 'PARTNERS' | 'COMPLIANCE';
  description: string;
  primaryKpis: string[];
  permissions: { resource: string; read: boolean; write: boolean; approve: boolean }[];
  quickActions: { label: string; route: string }[];
}

export const WmsPersonasPage: React.FC = () => {
  const navigate = useNavigate();

  const personas: PersonaSpec[] = [
    {
      code: 'SUPER_ADMIN',
      name: 'Platform Super Admin',
      scope: 'Global Multi-Tenant Platform',
      category: 'LEADERSHIP',
      description: 'Platform tenant administration, global infrastructure, cross-company isolation and service health.',
      primaryKpis: ['Tenant Count: 14', 'Global API Latency: 18ms', 'System Uptime: 99.99%'],
      permissions: [
        { resource: 'Multi-Tenant Config', read: true, write: true, approve: true },
        { resource: 'Facility Master', read: true, write: true, approve: true },
        { resource: 'Stock Balances', read: true, write: true, approve: true },
        { resource: '3PL Billing Master', read: true, write: true, approve: true },
      ],
      quickActions: [
        { label: 'Executive Command Tower', route: '/wms' },
        { label: 'Platform Tenant Control', route: '/admin/dashboard' }
      ]
    },
    {
      code: 'COMPANY_ADMIN',
      name: 'Company Admin',
      scope: 'Enterprise Legal Entity & All Facilities',
      category: 'LEADERSHIP',
      description: 'Company-wide warehouse networks, SLA policy, customer contracts and billing configurations.',
      primaryKpis: ['Warehouses: 2 Active', 'Contracted Clients: 8', 'Fill Rate: 99.4%'],
      permissions: [
        { resource: 'Facility Master', read: true, write: true, approve: true },
        { resource: 'Inbound ASNs', read: true, write: true, approve: true },
        { resource: 'Outbound Orders', read: true, write: true, approve: true },
        { resource: '3PL Billing', read: true, write: true, approve: true },
      ],
      quickActions: [
        { label: 'WMS Overview', route: '/wms' },
        { label: '3PL Billing Invoices', route: '/wms/billing' }
      ]
    },
    {
      code: 'WAREHOUSE_MANAGER',
      name: 'Warehouse Manager',
      scope: 'Dedicated Facility (WH-FRA-01)',
      category: 'LEADERSHIP',
      description: 'Single-facility operational throughput, labor planning, dock congestion and SLA compliance.',
      primaryKpis: ['Space Utilization: 78.4%', 'Dock-to-Stock: 1.8h', 'Labor Efficiency: 104%'],
      permissions: [
        { resource: 'Facility Zones & Bins', read: true, write: true, approve: true },
        { resource: 'Task Allocation', read: true, write: true, approve: true },
        { resource: 'Cycle Count Plans', read: true, write: true, approve: true },
        { resource: 'Dock Scheduling', read: true, write: true, approve: true },
      ],
      quickActions: [
        { label: 'WMS Command Tower', route: '/wms' },
        { label: 'Dock Doors & Yard', route: '/wms/yard-dock' },
        { label: 'Inventory Balances', route: '/wms/inventory' }
      ]
    },
    {
      code: 'WAREHOUSE_SUPERVISOR',
      name: 'Warehouse Supervisor',
      scope: 'Shift & Zone Operations',
      category: 'LEADERSHIP',
      description: 'Floor task assignment, picking wave monitoring, exception handling and operator coaching.',
      primaryKpis: ['Floor Tasks Active: 14', 'Open Waves: 1', 'Picker Pace: 88 picks/hr'],
      permissions: [
        { resource: 'Floor Tasks Queue', read: true, write: true, approve: true },
        { resource: 'Pick Wave Release', read: true, write: true, approve: true },
        { resource: 'Put-Away Planning', read: true, write: true, approve: false },
        { resource: 'Cycle Counts', read: true, write: true, approve: true },
      ],
      quickActions: [
        { label: 'Task Execution Board', route: '/wms/tasks' },
        { label: 'Outbound Fulfillment', route: '/wms/outbound' }
      ]
    },
    {
      code: 'INBOUND_MANAGER',
      name: 'Inbound Manager',
      scope: 'Receiving Dock & Staging',
      category: 'LEADERSHIP',
      description: 'Advance Shipment Notices, vendor scheduling, dock appointments and put-away strategies.',
      primaryKpis: ['Scheduled ASNs: 2', 'Docks Occupied: 3', 'Receiving Velocity: 45 min/trailer'],
      permissions: [
        { resource: 'Inbound ASNs', read: true, write: true, approve: true },
        { resource: 'Dock Appointments', read: true, write: true, approve: true },
        { resource: 'Put-Away Rules', read: true, write: true, approve: true },
        { resource: 'Damage Claims', read: true, write: true, approve: false },
      ],
      quickActions: [
        { label: 'Inbound Receiving', route: '/wms/inbound' },
        { label: 'Dock Doors & Yard', route: '/wms/yard-dock' }
      ]
    },
    {
      code: 'RECEIVING_CLERK',
      name: 'Receiving Clerk',
      scope: 'Inbound Unloading Bay',
      category: 'FLOOR',
      description: 'Physical barcode verification, seal checking, carton counting, damage tagging and staging receipt.',
      primaryKpis: ['Pallets Scanned Today: 48', 'Discrepancies Flagged: 0', 'Avg Receipt: 12 min'],
      permissions: [
        { resource: 'Inbound ASNs', read: true, write: false, approve: false },
        { resource: 'Scan Goods Receipt', read: true, write: true, approve: false },
        { resource: 'Print LPN Barcodes', read: true, write: true, approve: false },
        { resource: 'Damage Tagging', read: true, write: true, approve: false },
      ],
      quickActions: [
        { label: 'Scan & Receive ASN', route: '/wms/inbound' },
        { label: 'RF Scanner Mode', route: '/wms/tasks' }
      ]
    },
    {
      code: 'INVENTORY_CONTROLLER',
      name: 'Inventory Controller',
      scope: 'Facility Inventory Accuracy',
      category: 'FLOOR',
      description: 'Cycle count plans, stock reconciliation, bin moves, quarantine holds and ledger auditing.',
      primaryKpis: ['Inventory Accuracy: 99.8%', 'Variances Open: 0', 'Holds Active: 2'],
      permissions: [
        { resource: 'Stock Balances', read: true, write: true, approve: true },
        { resource: 'Immutable Ledger', read: true, write: false, approve: false },
        { resource: 'Quarantine Holds', read: true, write: true, approve: true },
        { resource: 'Cycle Count Post', read: true, write: true, approve: true },
      ],
      quickActions: [
        { label: 'Inventory & FEFO Matrix', route: '/wms/inventory' },
        { label: 'Quarantine Holds', route: '/wms/quality' }
      ]
    },
    {
      code: 'PICKER',
      name: 'Picker',
      scope: 'Picking Zones & Aisles',
      category: 'FLOOR',
      description: 'Order fulfillment pick paths, batch/zone picking, handheld RF barcode verification and tote staging.',
      primaryKpis: ['Pick Speed: 110 lines/hr', 'Pick Accuracy: 99.9%', 'Active Tasks: 7'],
      permissions: [
        { resource: 'Picking Tasks', read: true, write: true, approve: false },
        { resource: 'Bin Verification Scan', read: true, write: true, approve: false },
        { resource: 'Short Pick Exception', read: true, write: true, approve: false },
      ],
      quickActions: [
        { label: 'Handheld Scanner Picking', route: '/wms/tasks' }
      ]
    },
    {
      code: 'PACKER',
      name: 'Packer',
      scope: 'Packing & Cartonisation Benches',
      category: 'FLOOR',
      description: 'Order verification, carton packaging, void-fill, scale weighing, shipping label and packing slip.',
      primaryKpis: ['Cartons Packed: 140', 'Pack Errors: 0', 'Avg Pack Time: 42s'],
      permissions: [
        { resource: 'Packing Orders', read: true, write: true, approve: false },
        { resource: 'Label Generation', read: true, write: true, approve: false },
        { resource: 'Scale Weight Capture', read: true, write: true, approve: false },
      ],
      quickActions: [
        { label: 'Outbound Packing', route: '/wms/outbound' }
      ]
    },
    {
      code: 'DISPATCH_COORDINATOR',
      name: 'Dispatch Coordinator',
      scope: 'Outbound Staging & Loading Bays',
      category: 'FLOOR',
      description: 'Vehicle loading manifests, carrier handover, tamper-evident seals and bill of lading generation.',
      primaryKpis: ['Dispatches Today: 6', 'On-Time Departure: 99.4%', 'Carrier Turnaround: 24 min'],
      permissions: [
        { resource: 'Dispatch Confirmation', read: true, write: true, approve: true },
        { resource: 'Waybill & BOL', read: true, write: true, approve: true },
        { resource: 'Seal Registration', read: true, write: true, approve: true },
      ],
      quickActions: [
        { label: 'Outbound Dispatch', route: '/wms/outbound' },
        { label: 'Yard & Gate Visits', route: '/wms/yard-dock' }
      ]
    },
    {
      code: 'EQUIPMENT_OPERATOR',
      name: 'Forklift / Equipment Operator',
      scope: 'High-Bay Pallet Racking',
      category: 'FLOOR',
      description: 'Heavy pallet put-away, high-bay replenishment, bulk movements and truck cross-docking.',
      primaryKpis: ['Pallet Moves: 74/shift', 'Replenishments: 12', 'Equipment Safety Score: 100%'],
      permissions: [
        { resource: 'Put-Away Tasks', read: true, write: true, approve: false },
        { resource: 'Replenish Tasks', read: true, write: true, approve: false },
        { resource: 'High-Bay Bin Scans', read: true, write: true, approve: false },
      ],
      quickActions: [
        { label: 'Equipment RF Screen', route: '/wms/tasks' }
      ]
    },
    {
      code: 'QUALITY_INSPECTOR',
      name: 'Quality Inspector',
      scope: 'Quarantine Vault & Sampling Lab',
      category: 'COMPLIANCE',
      description: 'Pharma cold-chain audits, damaged cargo inspection, quarantine hold placement and disposition.',
      primaryKpis: ['Active Holds: 2', 'Inspection SLA: 100%', 'Batch Purity: 99.4%'],
      permissions: [
        { resource: 'Quarantine Holds', read: true, write: true, approve: true },
        { resource: 'Disposition Sign-Off', read: true, write: true, approve: true },
        { resource: 'Temp Log Audits', read: true, write: false, approve: false },
      ],
      quickActions: [
        { label: 'Quarantine Holds & Inspection', route: '/wms/quality' },
        { label: 'Inventory FEFO Matrix', route: '/wms/inventory' }
      ]
    },
    {
      code: 'RETURNS_OPERATOR',
      name: 'Returns Operator',
      scope: 'Reverse Logistics Station',
      category: 'FLOOR',
      description: 'Customer return (RMA) receipt, triage, grading (grade A restock, refurbish, scrap) and credit trigger.',
      primaryKpis: ['Open RMAs: 1', 'Triage TAT: &lt;24h', 'Restock Rate: 84%'],
      permissions: [
        { resource: 'RMA Management', read: true, write: true, approve: true },
        { resource: 'Restock Put-Away', read: true, write: true, approve: false },
        { resource: 'Scrap Approval', read: true, write: false, approve: false },
      ],
      quickActions: [
        { label: 'Returns & Inbound', route: '/wms/inbound' }
      ]
    },
    {
      code: 'CUSTOMER_USER',
      name: 'Customer / Client User',
      scope: 'Tenant-Scoped (Own Inventory Only)',
      category: 'PARTNERS',
      description: '3PL client portal to view on-hand stock, batch expiry, tracking orders and requesting fulfillment.',
      primaryKpis: ['Client SKUs: 3', 'On-Hand Units: 2,500', 'Orders Placed: 1'],
      permissions: [
        { resource: 'Own Stock Balances', read: true, write: false, approve: false },
        { resource: 'Own Fulfillment Orders', read: true, write: true, approve: false },
        { resource: 'Own Receipts', read: true, write: false, approve: false },
      ],
      quickActions: [
        { label: 'Client Inventory View', route: '/wms/inventory' },
        { label: 'Submit Order Request', route: '/wms/outbound' }
      ]
    },
    {
      code: 'SUPPLIER_VENDOR',
      name: 'Supplier / Vendor',
      scope: 'Inbound PO & Delivery Notices',
      category: 'PARTNERS',
      description: 'Submit Advance Shipment Notices (ASNs), generate carton/pallet labels and request dock time slots.',
      primaryKpis: ['Active ASNs: 1', 'Dock Slot: Confirmed', 'Label Compliance: 100%'],
      permissions: [
        { resource: 'Submit ASN', read: true, write: true, approve: false },
        { resource: 'Request Dock Slot', read: true, write: true, approve: false },
        { resource: 'Receipt Confirmation', read: true, write: false, approve: false },
      ],
      quickActions: [
        { label: 'Supplier Inbound Notices', route: '/wms/inbound' }
      ]
    },
    {
      code: 'CARRIER_PARTNER',
      name: 'Carrier / Transport Partner',
      scope: 'Assigned Collections & Deliveries',
      category: 'PARTNERS',
      description: 'View assigned dock doors, driver security check-in, trailer status and signed electronic waybills.',
      primaryKpis: ['Assigned Docks: 2', 'Gate Clearance: Approved', 'Turnaround: 18 min'],
      permissions: [
        { resource: 'Assigned Dock Status', read: true, write: false, approve: false },
        { resource: 'Gate Check-In Self-Service', read: true, write: true, approve: false },
        { resource: 'Download Waybill', read: true, write: false, approve: false },
      ],
      quickActions: [
        { label: 'Yard & Gate Portal', route: '/wms/yard-dock' }
      ]
    },
    {
      code: 'FINANCE_BILLING',
      name: 'Finance / Billing User',
      scope: '3PL Warehouse Costing & Invoicing',
      category: 'COMPLIANCE',
      description: 'Storage pallet charges, inbound/outbound handling fees, VAS kitting tariffs and month-end invoicing.',
      primaryKpis: ['Unbilled Accruals: €12,450', 'Invoiced: €38,900', 'Margin: 38.2%'],
      permissions: [
        { resource: '3PL Billing Ledger', read: true, write: true, approve: true },
        { resource: 'Tariff Rate Cards', read: true, write: true, approve: true },
        { resource: 'Post Invoice to TMS GL', read: true, write: true, approve: true },
      ],
      quickActions: [
        { label: '3PL Billing & Activities', route: '/wms/billing' }
      ]
    },
    {
      code: 'AUDITOR_COMPLIANCE',
      name: 'Auditor / Compliance Officer',
      scope: 'Read-Only Cryptographic Audit Trail',
      category: 'COMPLIANCE',
      description: 'Inspect immutable inventory ledgers, GDP pharma compliance, hazardous goods documentation and logs.',
      primaryKpis: ['Ledger Entries: 142', 'Integrity: 100% Chained', 'Zero Tampering'],
      permissions: [
        { resource: 'Immutable Stock Ledger', read: true, write: false, approve: false },
        { resource: 'Audit Logs', read: true, write: false, approve: false },
        { resource: 'Quality Certs', read: true, write: false, approve: false },
      ],
      quickActions: [
        { label: 'Immutable Audit Ledger', route: '/wms/inventory' },
        { label: 'Quality Hold Logs', route: '/wms/quality' }
      ]
    },
    {
      code: 'INTEGRATION_SERVICE',
      name: 'Integration Service Account',
      scope: 'Machine-to-Machine REST/EDI Gateway',
      category: 'COMPLIANCE',
      description: 'High-speed automated API access for ERP synchronization, automated ASNs, IoT sensor telemetry.',
      primaryKpis: ['API Requests: 18,400/hr', 'EDI 856 / 940 Synced', 'Error Rate: 0.001%'],
      permissions: [
        { resource: 'REST Endpoints', read: true, write: true, approve: false },
        { resource: 'EDI Inbound/Outbound', read: true, write: true, approve: false },
        { resource: 'IoT Telemetry Feed', read: true, write: true, approve: false },
      ],
      quickActions: [
        { label: 'WMS API Endpoints', route: '/wms' }
      ]
    }
  ];

  const [selectedPersona, setSelectedPersona] = useState<PersonaSpec>(personas[0]);
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  const filteredPersonas = personas.filter(p => filterCategory === 'ALL' || p.category === filterCategory);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#123456] flex items-center justify-center text-white font-bold">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#172B4D]">19 Enterprise WMS Personas & RBAC Scoping</h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {['ALL', 'LEADERSHIP', 'FLOOR', 'PARTNERS', 'COMPLIANCE'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterCategory === cat
                  ? 'bg-[#123456] text-white'
                  : 'bg-[#F4F6F8] text-[#5B6B7A] hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Persona List (Left) + Detail & Preview (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: List of 19 Roles */}
        <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-sm p-4 space-y-2 max-h-[750px] overflow-y-auto">
          <div className="text-xs font-bold uppercase tracking-wider text-[#5B6B7A] px-2 pb-2 border-b border-[#D9E1E8]">
            Select Persona to Inspect ({filteredPersonas.length} Roles)
          </div>

          {filteredPersonas.map((persona) => {
            const isSelected = selectedPersona.code === persona.code;
            return (
              <div
                key={persona.code}
                onClick={() => setSelectedPersona(persona)}
                className={`p-3 rounded-lg border transition-all cursor-pointer select-none ${
                  isSelected
                    ? 'border-[#2563EB] bg-blue-50/50 shadow-sm'
                    : 'border-transparent hover:border-[#D9E1E8] hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sm text-[#172B4D]">{persona.name}</div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-[#5B6B7A]">
                    {persona.category}
                  </span>
                </div>
                <div className="text-xs text-[#5B6B7A] mt-1 truncate">{persona.scope}</div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Persona Deep-Dive & Simulated Work Environment */}
        <div className="lg:col-span-2 space-y-5">
          {/* Active Persona Header Card */}
          <div className="bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#D9E1E8]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-blue-100 text-[#2563EB] font-mono text-xs font-bold rounded">
                    {selectedPersona.code}
                  </span>
                  <h2 className="text-xl font-bold text-[#172B4D]">{selectedPersona.name}</h2>
                </div>
                <p className="text-xs text-[#5B6B7A] mt-1">{selectedPersona.description}</p>
              </div>

              <div className="text-right">
                <span className="text-xs text-[#5B6B7A]">Enforced Security Boundary:</span>
                <div className="text-sm font-semibold text-[#123456] flex items-center justify-end gap-1">
                  <Lock className="w-3.5 h-3.5 text-[#0F9D8A]" />
                  <span>{selectedPersona.scope}</span>
                </div>
              </div>
            </div>

            {/* Persona Target KPIs */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#5B6B7A] mb-2">
                Primary Operational Metrics & SLA Dashboard
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {selectedPersona.primaryKpis.map((kpi, idx) => (
                  <div key={idx} className="p-3 bg-[#F4F6F8] rounded-lg border border-[#D9E1E8] text-center">
                    <span className="text-sm font-bold text-[#172B4D]">{kpi}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Granular Permissions Matrix */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#5B6B7A] mb-2">
                RBAC Access Control Matrix (Database Scoped)
              </div>
              <div className="overflow-x-auto border border-[#D9E1E8] rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F4F6F8] text-[#5B6B7A] font-semibold border-b border-[#D9E1E8]">
                    <tr>
                      <th className="py-2.5 px-3">Resource / Operation</th>
                      <th className="py-2.5 px-3 text-center">Read / Inquire</th>
                      <th className="py-2.5 px-3 text-center">Write / Execute</th>
                      <th className="py-2.5 px-3 text-center">Approve / Post</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9E1E8]">
                    {selectedPersona.permissions.map((perm, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-semibold text-[#172B4D]">{perm.resource}</td>
                        <td className="py-2 px-3 text-center">
                          {perm.read ? (
                            <CheckCircle2 className="w-4 h-4 text-[#16803C] mx-auto" />
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {perm.write ? (
                            <CheckCircle2 className="w-4 h-4 text-[#2563EB] mx-auto" />
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {perm.approve ? (
                            <CheckCircle2 className="w-4 h-4 text-[#0F9D8A] mx-auto" />
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Direct Workflow Launcher for this Persona */}
            <div className="pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#5B6B7A] mb-2">
                Launch Persona-Tailored Workflow
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {selectedPersona.quickActions.map((qa, idx) => (
                  <button
                    key={idx}
                    onClick={() => navigate(qa.route)}
                    className="flex items-center gap-2 px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
                  >
                    <span>Launch {qa.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


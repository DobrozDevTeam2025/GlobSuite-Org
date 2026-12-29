import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  AlertTriangle,
  History,
  CheckCircle2
} from 'lucide-react';
import { BsntIdentifierException, BsntTraceabilityEvent } from './bsnt_types';
import { bsntApi } from './bsnt_api';

const REPORT_CATALOGUE = [
  { id: 'batch_inventory', title: 'Batch Inventory Summary', desc: 'Batch, product, owner, location, quantity, status, manufacture/expiry dates.' },
  { id: 'serial_register', title: 'Serial Number Register', desc: 'Serial, product, batch, current owner/location, lifecycle status and warranty.' },
  { id: 'forward_traceability', title: 'Forward Traceability', desc: 'Supplier/manufacturer batch to receipts, movements, shipments and customers.' },
  { id: 'backward_traceability', title: 'Backward Traceability', desc: 'Customer/shipment serial or batch back to manufacturer and source documents.' },
  { id: 'batch_genealogy', title: 'Batch Genealogy', desc: 'Input lots, output batches, split/merge lineage and quantity reconciliation.' },
  { id: 'expiry_shelf_life', title: 'Expiry and Shelf-Life', desc: 'Near-expiry, expired, remaining shelf life and FEFO risk.' },
  { id: 'serial_movement_history', title: 'Serial Movement History', desc: 'All scan, receipt, movement, allocation, dispatch, delivery and return events.' },
  { id: 'recall_impact', title: 'Recall Impact and Effectiveness', desc: 'Affected quantities, locations, customers, notices, recovery and closure.' },
  { id: 'identifier_exceptions', title: 'Duplicate & Invalid Exceptions', desc: 'Duplicate serials, malformed codes, unknown labels and mismatched products.' },
  { id: 'quality_quarantine', title: 'Quality and Quarantine Register', desc: 'Inspection results, holds, rejected batches and release approvals.' },
  { id: 'shipment_container', title: 'Shipment / Container Traceability', desc: 'Batch/serial contents by booking, shipment, container, seal and destination.' },
  { id: 'warranty_repair', title: 'Warranty and Repair History', desc: 'Warranty status, service events, repaired/replaced components and customer.' },
  { id: 'certificate_expiry', title: 'Certificate & Document Expiry', desc: 'Missing, expired and unverified certificates linked to tracked identities.' },
  { id: 'audit_activity', title: 'Audit and User Activity', desc: 'Identity changes, overrides, approvals, exports and access events.' },
];

export const BsntReportsAuditPage: React.FC = () => {
  const [exceptions, setExceptions] = useState<BsntIdentifierException[]>([]);
  const [events, setEvents] = useState<BsntTraceabilityEvent[]>([]);

  useEffect(() => {
    Promise.all([bsntApi.getExceptions(), bsntApi.getEvents()]).then(([ex, ev]) => {
      setExceptions(ex);
      setEvents(ev);
    });
  }, []);

  return (
    <div className="space-y-6 text-[#263746]">
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold text-[#167D9A] uppercase tracking-wider mb-1">
          <FileSpreadsheet className="w-4 h-4" />
          <span>Regulatory Evidence Exports & Immutable Event Audit</span>
        </div>
        <h1 className="text-xl font-bold text-[#12304A]">Traceability Reports, Exception Log & Audit Ledger</h1>
      </div>

      {/* 14 Standardized Report Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {REPORT_CATALOGUE.map((r) => (
          <div key={r.id} className="bg-white border border-[#DCE3EA] rounded-xl p-4 shadow-sm flex flex-col justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#12304A]">{r.title}</h3>
              <p className="text-xs text-gray-600 mt-1">{r.desc}</p>
            </div>
            <a
              href={bsntApi.exportReportCsvUrl(r.id)}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2 px-3 bg-[#F5F7FA] hover:bg-[#12304A] text-[#12304A] hover:text-white border border-[#DCE3EA] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV Evidence
            </a>
          </div>
        ))}
      </div>

      {/* Duplicate & Invalid Identifier Exceptions */}
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-[#12304A] flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-[#E6A23C]" />
          Duplicate & Invalid Identifier Exceptions ({exceptions.length})
        </h2>
        <div className="space-y-2 text-xs">
          {exceptions.map((ex) => (
            <div key={ex.id} className="p-3 rounded-lg border border-[#DCE3EA] bg-[#F5F7FA] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono font-bold text-[#12304A]">{ex.exception_number} &bull; Scanned: {ex.scanned_value}</div>
                <div className="text-gray-600">{ex.details} ({ex.facility_name})</div>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${ex.is_resolved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
                {ex.is_resolved ? 'Resolved' : ex.category.replace(/_/g, ' ')}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Immutable Audit Ledger */}
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-[#12304A] flex items-center gap-2">
          <History className="w-5 h-5 text-[#167D9A]" />
          Append-Only Traceability Audit History ({events.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#DCE3EA] text-xs">
            <thead className="bg-[#F5F7FA]">
              <tr>
                <th className="px-3 py-2 text-left font-bold text-[#12304A]">Event ID</th>
                <th className="px-3 py-2 text-left font-bold text-[#12304A]">Type</th>
                <th className="px-3 py-2 text-left font-bold text-[#12304A]">Before / After</th>
                <th className="px-3 py-2 text-left font-bold text-[#12304A]">Actor & Reason</th>
                <th className="px-3 py-2 text-left font-bold text-[#12304A]">UTC Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3EA]">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-[#F5F7FA]">
                  <td className="px-3 py-2 font-mono font-bold text-[#12304A]">{ev.event_id}</td>
                  <td className="px-3 py-2 font-semibold text-[#167D9A] uppercase">{ev.event_type}</td>
                  <td className="px-3 py-2 font-mono">{ev.previous_value || '-'} &rarr; {ev.new_value || '-'}</td>
                  <td className="px-3 py-2">{ev.actor_name}: {ev.reason}</td>
                  <td className="px-3 py-2 font-mono text-gray-600">{ev.server_timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BsntReportsAuditPage;

import React, { useState } from 'react';
import { Plus, Ship, ArrowRight } from 'lucide-react';
import { boeApi } from './boe_api';
import { BoeImportFile, BoeJurisdiction, BoeParty } from './boe_types';
import { BoeStatusBadge } from './BoeStatusBadge';

interface Props {
  importFiles: BoeImportFile[];
  jurisdictions: BoeJurisdiction[];
  parties: BoeParty[];
  onRefresh: () => void;
  onMessage: (msg: string, isError?: boolean) => void;
}

const WORKFLOW_STAGES = [
  'DRAFT',
  'PRE_ALERT_RECEIVED',
  'ARRIVAL_CONFIRMED',
  'DOCUMENTS_REQUESTED',
  'DOCUMENTS_RECEIVED',
  'BOE_PREPARATION',
  'REVIEW',
  'BROKER_ASSIGNED',
  'CLOSED',
];

export const BoeImportFilesPage: React.FC<Props> = ({
  importFiles,
  jurisdictions,
  parties,
  onRefresh,
  onMessage,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    import_ref: `IMP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
    intake_source: 'PRE_ALERT',
    booking_ref: '',
    purchase_order_ref: '',
    supplier_invoice_ref: '',
    jurisdiction: jurisdictions[0]?.id || '',
    importer: parties.find((p) => p.party_type === 'IMPORTER')?.id || '',
    supplier: parties.find((p) => p.party_type === 'SUPPLIER')?.id || '',
    broker: parties.find((p) => p.party_type === 'CUSTOMS_BROKER')?.id || '',
    country_of_export: 'CN',
    country_of_origin: 'CN',
    port_of_loading: 'CNSZX',
    port_of_discharge: 'INNSA',
    customs_office_code: 'INNSA1',
    transport_mode: 'FCL',
    incoterm: 'CIF',
    allows_partial_clearance: true,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await boeApi.createImportFile({
        ...form,
        jurisdiction: Number(form.jurisdiction),
        importer: Number(form.importer),
        supplier: form.supplier ? Number(form.supplier) : null,
        broker: form.broker ? Number(form.broker) : null,
      });
      setShowCreate(false);
      onMessage('Import file created successfully.');
      onRefresh();
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'Failed to create import file.', true);
    }
  };

  const handleAdvance = async (imp: BoeImportFile) => {
    const idx = WORKFLOW_STAGES.indexOf(imp.workflow_status);
    const next = idx >= 0 && idx < WORKFLOW_STAGES.length - 1 ? WORKFLOW_STAGES[idx + 1] : null;
    if (!next) return;
    try {
      await boeApi.advanceImportFileStatus(imp.id, next);
      onMessage(`Import file ${imp.import_ref} moved to ${next}.`);
      onRefresh();
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'Failed to advance import file status.', true);
    }
  };

  const filtered = importFiles.filter(
    (f) =>
      f.import_ref.toLowerCase().includes(search.toLowerCase()) ||
      (f.booking_ref || '').toLowerCase().includes(search.toLowerCase()) ||
      (f.importer_name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="boe-card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#12304A' }}>Import File Intake & Shipment Linkage</h2>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <input
            aria-label="Search import files"
            className="boe-input"
            style={{ width: '240px' }}
            placeholder="Search ref, booking, importer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="boe-btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Import File
          </button>
        </div>
      </div>

      <div className="boe-table-wrap">
        <table className="boe-table">
          <thead>
            <tr>
              <th>Import Ref</th>
              <th>Jurisdiction / Office</th>
              <th>Importer & Supplier</th>
              <th>Route & Mode</th>
              <th>Shipments</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((imp) => (
              <tr key={imp.id}>
                <td>
                  <div style={{ fontWeight: 700, color: '#12304A' }}>{imp.import_ref}</div>
                  <div style={{ fontSize: '11px', opacity: 0.75 }}>{imp.intake_source} • PO: {imp.purchase_order_ref || '-'}</div>
                </td>
                <td>
                  <div style={{ fontWeight: 600 }}>{imp.country_code || '-'} • {imp.customs_office_code}</div>
                  <div style={{ fontSize: '11px', opacity: 0.75 }}>{imp.jurisdiction_term}</div>
                </td>
                <td>
                  <div>{imp.importer_name || '-'}</div>
                  <div style={{ fontSize: '11px', opacity: 0.7 }}>Sup: {imp.supplier_name || '-'}</div>
                </td>
                <td>
                  <div>{imp.port_of_loading} → {imp.port_of_discharge}</div>
                  <div style={{ fontSize: '11px', opacity: 0.75 }}>{imp.transport_mode} • {imp.incoterm}</div>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                    <Ship size={14} color="#167D9A" />
                    <span>{imp.shipments?.length || 0} linked</span>
                  </div>
                </td>
                <td><BoeStatusBadge status={imp.workflow_status} /></td>
                <td>
                  {imp.workflow_status !== 'CLOSED' && (
                    <button className="boe-btn-outline" onClick={() => handleAdvance(imp)}>
                      Advance <ArrowRight size={13} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '24px', opacity: 0.7 }}>
                  No import files match your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <div className="boe-modal-overlay" role="dialog" aria-modal="true" aria-label="Create Import File">
          <div className="boe-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#12304A' }}>Create Import File</h3>
              <button className="boe-btn-outline" onClick={() => setShowCreate(false)}>Close</button>
            </div>
            <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label className="boe-label">Import Reference *</label>
                <input className="boe-input" required value={form.import_ref} onChange={(e) => setForm({ ...form, import_ref: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">Intake Source</label>
                <select className="boe-select" value={form.intake_source} onChange={(e) => setForm({ ...form, intake_source: e.target.value })}>
                  <option value="PRE_ALERT">Pre-Alert</option>
                  <option value="MANUAL">Manual</option>
                  <option value="CUSTOMER_PORTAL">Customer Portal</option>
                  <option value="ERP_API">ERP API</option>
                  <option value="TMS_API">TMS API</option>
                  <option value="EDI">EDI</option>
                </select>
              </div>
              <div>
                <label className="boe-label">Jurisdiction *</label>
                <select className="boe-select" required value={form.jurisdiction} onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })}>
                  <option value="">Select jurisdiction</option>
                  {jurisdictions.map((j) => (
                    <option key={j.id} value={j.id}>{j.country_code} — {j.declaration_term}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="boe-label">Importer *</label>
                <select className="boe-select" required value={form.importer} onChange={(e) => setForm({ ...form, importer: e.target.value })}>
                  <option value="">Select importer</option>
                  {parties.filter((p) => p.party_type === 'IMPORTER').map((p) => (
                    <option key={p.id} value={p.id}>{p.legal_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="boe-label">Port of Loading *</label>
                <input className="boe-input" required value={form.port_of_loading} onChange={(e) => setForm({ ...form, port_of_loading: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">Port of Discharge *</label>
                <input className="boe-input" required value={form.port_of_discharge} onChange={(e) => setForm({ ...form, port_of_discharge: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">Customs Office Code *</label>
                <input className="boe-input" required value={form.customs_office_code} onChange={(e) => setForm({ ...form, customs_office_code: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">Transport Mode</label>
                <select className="boe-select" value={form.transport_mode} onChange={(e) => setForm({ ...form, transport_mode: e.target.value })}>
                  <option value="FCL">Sea FCL</option>
                  <option value="LCL">Sea LCL</option>
                  <option value="AIR">Air Freight</option>
                  <option value="ROAD">Road</option>
                  <option value="RAIL">Rail</option>
                  <option value="COURIER">Courier</option>
                  <option value="MULTIMODAL">Multimodal</option>
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" className="boe-btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="boe-btn-primary">Create Import File</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

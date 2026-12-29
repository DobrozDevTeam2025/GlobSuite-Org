import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCheck,
  History,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { boeApi } from './boe_api';
import {
  BoeDeclaration,
  BoeImportFile,
  BoeJurisdiction,
  BoeParty,
  BoeTariffReference,
} from './boe_types';
import { BoeStatusBadge } from './BoeStatusBadge';

interface Props {
  declarations: BoeDeclaration[];
  importFiles: BoeImportFile[];
  jurisdictions: BoeJurisdiction[];
  parties: BoeParty[];
  selectedDeclaration: BoeDeclaration | null;
  onSelectDeclaration: (d: BoeDeclaration) => void;
  onRefresh: () => void;
  onMessage: (msg: string, isError?: boolean) => void;
}

export const BoeRegisterPrepPage: React.FC<Props> = ({
  declarations,
  importFiles,
  jurisdictions,
  parties,
  selectedDeclaration,
  onSelectDeclaration,
  onRefresh,
  onMessage,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [showAddLine, setShowAddLine] = useState(false);
  const [versions, setVersions] = useState<any[] | null>(null);
  const [aiQuery, setAiQuery] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<BoeTariffReference[]>([]);

  const [newDecl, setNewDecl] = useState({
    import_file: importFiles[0]?.id || '',
    jurisdiction: jurisdictions[0]?.id || '',
    internal_boe_number: `BOE-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
    declaration_type: 'HOME_CONSUMPTION',
    customs_procedure_code: '4000',
    customs_office_code: 'INNSA1',
    port_code: 'INNSA',
    importer_party: parties.find((p) => p.party_type === 'IMPORTER')?.id || '',
    broker_party: parties.find((p) => p.party_type === 'CUSTOMS_BROKER')?.id || '',
    country_of_export: 'CN',
    country_of_origin: 'CN',
    destination_country: 'IN',
    bl_awb_number: '',
    invoice_number: '',
    invoice_currency: 'USD',
    invoice_amount: '10000.00',
    freight_amount: '500.00',
    insurance_amount: '100.00',
    incoterm: 'CIF',
    transport_mode: 'FCL',
  });

  const [newLine, setNewLine] = useState({
    line_number: 1,
    commercial_description: '',
    product_code: '',
    hs_code: '',
    country_of_origin: 'CN',
    quantity: '10.000',
    uom: 'PCS',
    item_invoice_value: '1000.00',
    valuation_method: 'METHOD_1_TRANSACTION',
    is_ai_suggested: false,
    classification_source: 'MANUAL',
    licence_permit_ref: '',
  });

  const activeDecl =
    declarations.find((d) => d.id === selectedDeclaration?.id) || selectedDeclaration || declarations[0] || null;

  const filtered = declarations.filter((d) => {
    if (statusFilter !== 'ALL' && d.internal_status !== statusFilter) return false;
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (
      d.internal_boe_number.toLowerCase().includes(s) ||
      (d.official_boe_number || '').toLowerCase().includes(s) ||
      (d.invoice_number || '').toLowerCase().includes(s) ||
      (d.importer_name || '').toLowerCase().includes(s)
    );
  });

  const handleCreateDecl = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await boeApi.createDeclaration({
        ...newDecl,
        import_file: Number(newDecl.import_file),
        jurisdiction: Number(newDecl.jurisdiction),
        importer_party: Number(newDecl.importer_party),
        broker_party: newDecl.broker_party ? Number(newDecl.broker_party) : null,
      });
      setShowCreate(false);
      onSelectDeclaration(created);
      onMessage(`Declaration ${created.internal_boe_number} created.`);
      onRefresh();
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'Failed to create BOE declaration.', true);
    }
  };

  const handleAddLine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDecl) return;
    try {
      await boeApi.createItemLine({
        ...newLine,
        declaration: activeDecl.id,
        line_number: (activeDecl.item_lines?.length || 0) + 1,
      });
      setShowAddLine(false);
      onMessage('BOE item line added.');
      onRefresh();
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'Failed to add item line.', true);
    }
  };

  const handleSuggestHs = async () => {
    try {
      const res = await boeApi.suggestTariffs(aiQuery || newLine.commercial_description, activeDecl?.country_code);
      setAiSuggestions(res.suggestions || []);
    } catch (err: any) {
      onMessage('Failed to fetch tariff suggestions.', true);
    }
  };

  const runAction = async (fn: () => Promise<any>, okText: string) => {
    try {
      await fn();
      onMessage(okText);
      onRefresh();
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'Workflow action failed.', true);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Filter & Export Bar */}
      <div className="boe-card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', opacity: 0.6 }} />
            <input
              aria-label="Search BOE register"
              className="boe-input"
              style={{ paddingLeft: '32px', width: '240px' }}
              placeholder="Search BOE no, invoice, importer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter by internal status"
            className="boe-select"
            style={{ width: '190px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Internal Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="VALIDATION">Validated</option>
            <option value="INTERNAL_APPROVAL">Internal Approval</option>
            <option value="BROKER_REVIEW">Broker Review</option>
            <option value="READY_TO_SUBMIT">Ready to Submit</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="ASSESSED">Assessed</option>
            <option value="PAYMENT_PENDING">Payment Pending</option>
            <option value="PAYMENT_VERIFIED">Payment Verified</option>
            <option value="CUSTOMS_RELEASED">Customs Released</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button className="boe-btn-outline" onClick={() => boeApi.downloadRegisterExport('csv', { internal_status: statusFilter })}>
            <Download size={14} /> CSV
          </button>
          <button className="boe-btn-outline" onClick={() => boeApi.downloadRegisterExport('xlsx', { internal_status: statusFilter })}>
            <Download size={14} /> XLSX
          </button>
          <button className="boe-btn-outline" onClick={() => boeApi.downloadRegisterExport('pdf', { internal_status: statusFilter })}>
            <Download size={14} /> PDF
          </button>
          <button className="boe-btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={15} /> Prepare New BOE
          </button>
        </div>
      </div>

      {/* BOE Register Table */}
      <div className="boe-table-wrap">
        <table className="boe-table">
          <thead>
            <tr>
              <th>Internal / Official BOE</th>
              <th>Jurisdiction & Office</th>
              <th>Importer & Broker</th>
              <th>Invoice Value</th>
              <th>Internal Status</th>
              <th>Official Customs Status</th>
              <th>Ver</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => {
              const isSel = activeDecl?.id === d.id;
              return (
                <tr
                  key={d.id}
                  onClick={() => {
                    onSelectDeclaration(d);
                    setVersions(null);
                  }}
                  style={{
                    cursor: 'pointer',
                    backgroundColor: isSel ? 'rgba(22, 125, 154, 0.10)' : undefined,
                  }}
                >
                  <td>
                    <div style={{ fontWeight: 700, color: '#12304A' }}>{d.internal_boe_number}</div>
                    <div style={{ fontSize: '11px', opacity: 0.75 }}>Official: {d.official_boe_number || 'Pending Filing'}</div>
                  </td>
                  <td>
                    <div>{d.country_code} • {d.declaration_name}</div>
                    <div style={{ fontSize: '11px', opacity: 0.75 }}>{d.customs_office_code} / {d.port_code}</div>
                  </td>
                  <td>
                    <div>{d.importer_name || '-'}</div>
                    <div style={{ fontSize: '11px', opacity: 0.75 }}>Broker: {d.broker_name || 'Unassigned'}</div>
                  </td>
                  <td>
                    <strong>{d.invoice_currency} {Number(d.invoice_amount).toLocaleString()}</strong>
                    <div style={{ fontSize: '11px', opacity: 0.7 }}>{d.incoterm} • {d.transport_mode}</div>
                  </td>
                  <td><BoeStatusBadge status={d.internal_status} /></td>
                  <td><BoeStatusBadge status={d.official_customs_status} /></td>
                  <td><strong>v{d.current_version_no}</strong></td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '24px', opacity: 0.7 }}>No declarations found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Selected Declaration Workbench */}
      {activeDecl && (
        <div className="boe-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--boe-border)', paddingBottom: '12px' }}>
            <div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: '#12304A' }}>
                Declaration Workbench: {activeDecl.internal_boe_number}
              </div>
              <div style={{ fontSize: '12px', opacity: 0.78 }}>
                BL/AWB: {activeDecl.bl_awb_number || '-'} • Invoice: {activeDecl.invoice_number || '-'} • Rate Source: {activeDecl.exchange_rate_source || 'Configured Reference'}
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button className="boe-btn-outline" onClick={() => runAction(() => boeApi.validateDeclaration(activeDecl.id), 'Validation completed.')}>
                <FileCheck size={14} /> Validate
              </button>
              <button className="boe-btn-outline" onClick={() => runAction(() => boeApi.syncChecklist(activeDecl.id), 'Conditional checklist synced.')}>
                Sync Checklist
              </button>
              <button className="boe-btn-teal" onClick={() => runAction(() => boeApi.submitForApproval(activeDecl.id), 'Submitted for maker-checker approval.')}>
                <Send size={14} /> Submit Review
              </button>
              <button className="boe-btn-primary" onClick={() => runAction(() => boeApi.decideApproval(activeDecl.id, 'APPROVED'), 'Declaration approved (Checker).')}>
                <CheckCircle2 size={14} /> Approve (Checker)
              </button>
              <button
                className="boe-btn-outline"
                onClick={async () => {
                  const v = await boeApi.getDeclarationVersions(activeDecl.id);
                  setVersions(v);
                }}
              >
                <History size={14} /> Versions
              </button>
            </div>
          </div>

          {/* Validation Summary */}
          {activeDecl.validation_summary?.validated_at && (
            <div className={activeDecl.validation_summary.is_valid ? 'boe-alert-info' : 'boe-alert-warning'}>
              <strong>Validation Result ({activeDecl.validation_summary.is_valid ? 'PASS' : 'BLOCKED'}):</strong>{' '}
              {(activeDecl.validation_summary.errors || []).length} errors, {(activeDecl.validation_summary.warnings || []).length} warnings.
              {(activeDecl.validation_summary.errors || []).map((err, i) => (
                <div key={i} style={{ color: '#A62F2B', marginTop: '4px' }}>• {err}</div>
              ))}
              {(activeDecl.validation_summary.warnings || []).map((w, i) => (
                <div key={i} style={{ color: '#8D5B0C', marginTop: '4px' }}>• Warning: {w}</div>
              ))}
            </div>
          )}

          {/* Item Lines Table */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#12304A' }}>BOE Item Lines & Classification / Valuation Review</h4>
              <button className="boe-btn-outline" onClick={() => setShowAddLine(true)}>
                <Plus size={14} /> Add Item Line
              </button>
            </div>
            <div className="boe-table-wrap">
              <table className="boe-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Description & Product</th>
                    <th>HS Code</th>
                    <th>Origin</th>
                    <th>Qty & Value</th>
                    <th>Classification / Valuation Review</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(activeDecl.item_lines || []).map((ln) => (
                    <tr key={ln.id}>
                      <td>{ln.line_number}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{ln.commercial_description}</div>
                        <div style={{ fontSize: '11px', opacity: 0.7 }}>
                          {ln.is_ai_suggested ? 'AI Suggested (Non-Binding)' : ln.classification_source} • Released Qty: {ln.released_quantity}/{ln.quantity}
                        </div>
                      </td>
                      <td><strong>{ln.hs_code}</strong></td>
                      <td>{ln.country_of_origin}</td>
                      <td>
                        <div>{ln.quantity} {ln.uom}</div>
                        <div style={{ fontSize: '11px' }}>{activeDecl.invoice_currency} {ln.item_invoice_value}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <BoeStatusBadge status={ln.classification_review_status} />
                          <BoeStatusBadge status={ln.valuation_review_status} />
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {ln.classification_review_status !== 'APPROVED' && (
                            <button
                              className="boe-btn-outline"
                              onClick={() => runAction(() => boeApi.reviewLineClassification(ln.id, 'APPROVED', 'Confirmed by specialist'), 'Line classification approved.')}
                            >
                              <ShieldCheck size={13} /> Confirm HS
                            </button>
                          )}
                          {ln.valuation_review_status !== 'APPROVED' && (
                            <button
                              className="boe-btn-outline"
                              onClick={() => runAction(() => boeApi.reviewLineValuation(ln.id, 'APPROVED'), 'Line valuation approved.')}
                            >
                              Confirm Value
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(activeDecl.item_lines || []).length === 0 && (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: '16px', opacity: 0.7 }}>No item lines yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Conditional Checklist */}
          <div>
            <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#12304A', marginBottom: '8px' }}>
              Conditional Document Checklist
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
              {(activeDecl.checklist_items || []).map((c) => (
                <div key={c.id} className="boe-card" style={{ padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '13px' }}>{c.document_label}</div>
                    <div style={{ fontSize: '11px', opacity: 0.72 }}>
                      {c.is_mandatory ? 'Mandatory' : 'Optional'} • {c.requires_original ? 'Original Required' : 'Digital OK'}
                    </div>
                  </div>
                  <BoeStatusBadge status={c.completion_status} />
                </div>
              ))}
            </div>
          </div>

          {/* Immutable Versions Drawer */}
          {versions && (
            <div className="boe-card" style={{ backgroundColor: 'rgba(18, 48, 74, 0.03)' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#12304A', marginBottom: '8px' }}>
                Immutable Declaration Version History
              </h4>
              {versions.length === 0 ? (
                <div style={{ fontSize: '12.5px', opacity: 0.7 }}>No immutable snapshots recorded yet (created on submission or amendment approval).</div>
              ) : (
                versions.map((v) => (
                  <div key={v.id} style={{ fontSize: '12.5px', padding: '6px 0', borderBottom: '1px solid var(--boe-border)' }}>
                    <strong>v{v.version_number}</strong> — {v.snapshot_reason} • Locked: {v.is_locked ? 'Yes' : 'No'} • {new Date(v.created_at).toLocaleString()}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Create BOE Modal */}
      {showCreate && (
        <div className="boe-modal-overlay" role="dialog" aria-modal="true" aria-label="Create BOE Declaration">
          <div className="boe-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#12304A' }}>Prepare New Import Declaration (BOE)</h3>
              <button className="boe-btn-outline" onClick={() => setShowCreate(false)}>Close</button>
            </div>
            <form onSubmit={handleCreateDecl} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label className="boe-label">Internal BOE Number *</label>
                <input className="boe-input" required value={newDecl.internal_boe_number} onChange={(e) => setNewDecl({ ...newDecl, internal_boe_number: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">Import File *</label>
                <select className="boe-select" required value={newDecl.import_file} onChange={(e) => setNewDecl({ ...newDecl, import_file: e.target.value })}>
                  <option value="">Select Import File</option>
                  {importFiles.map((f) => <option key={f.id} value={f.id}>{f.import_ref} ({f.country_code})</option>)}
                </select>
              </div>
              <div>
                <label className="boe-label">Jurisdiction *</label>
                <select className="boe-select" required value={newDecl.jurisdiction} onChange={(e) => setNewDecl({ ...newDecl, jurisdiction: e.target.value })}>
                  <option value="">Select Jurisdiction</option>
                  {jurisdictions.map((j) => <option key={j.id} value={j.id}>{j.country_code} — {j.declaration_term}</option>)}
                </select>
              </div>
              <div>
                <label className="boe-label">Importer *</label>
                <select className="boe-select" required value={newDecl.importer_party} onChange={(e) => setNewDecl({ ...newDecl, importer_party: e.target.value })}>
                  <option value="">Select Importer</option>
                  {parties.filter((p) => p.party_type === 'IMPORTER').map((p) => <option key={p.id} value={p.id}>{p.legal_name}</option>)}
                </select>
              </div>
              <div>
                <label className="boe-label">Customs Office Code *</label>
                <input className="boe-input" required value={newDecl.customs_office_code} onChange={(e) => setNewDecl({ ...newDecl, customs_office_code: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">Port Code *</label>
                <input className="boe-input" required value={newDecl.port_code} onChange={(e) => setNewDecl({ ...newDecl, port_code: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">Invoice Number</label>
                <input className="boe-input" value={newDecl.invoice_number} onChange={(e) => setNewDecl({ ...newDecl, invoice_number: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">Invoice Amount & Currency</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input className="boe-input" style={{ width: '80px' }} value={newDecl.invoice_currency} onChange={(e) => setNewDecl({ ...newDecl, invoice_currency: e.target.value })} />
                  <input className="boe-input" type="number" step="0.01" value={newDecl.invoice_amount} onChange={(e) => setNewDecl({ ...newDecl, invoice_amount: e.target.value })} />
                </div>
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="boe-btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="boe-btn-primary">Create BOE</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Item Line Modal with Non-Binding AI HS Suggest */}
      {showAddLine && (
        <div className="boe-modal-overlay" role="dialog" aria-modal="true" aria-label="Add BOE Item Line">
          <div className="boe-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#12304A' }}>Add BOE Item Line</h3>
              <button className="boe-btn-outline" onClick={() => setShowAddLine(false)}>Close</button>
            </div>
            <div className="boe-alert-warning" style={{ marginBottom: '12px' }}>
              Suggested HS classifications are non-binding aids. Qualified human confirmation is required before filing.
            </div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <input
                className="boe-input"
                placeholder="Search tariff / AI suggestion by product description..."
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
              />
              <button type="button" className="boe-btn-teal" onClick={handleSuggestHs}>
                <Sparkles size={14} /> Suggest HS
              </button>
            </div>
            {aiSuggestions.length > 0 && (
              <div style={{ marginBottom: '12px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {aiSuggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="boe-btn-outline"
                    onClick={() => setNewLine({ ...newLine, hs_code: s.hs_code, is_ai_suggested: true, classification_source: 'AI_SUGGESTION' })}
                  >
                    Use {s.hs_code}: {s.description.slice(0, 32)}...
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={handleAddLine} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="boe-label">Commercial Description *</label>
                <input className="boe-input" required value={newLine.commercial_description} onChange={(e) => setNewLine({ ...newLine, commercial_description: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">HS / Tariff Code *</label>
                <input className="boe-input" required value={newLine.hs_code} onChange={(e) => setNewLine({ ...newLine, hs_code: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">Country of Origin *</label>
                <input className="boe-input" required maxLength={3} value={newLine.country_of_origin} onChange={(e) => setNewLine({ ...newLine, country_of_origin: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">Quantity & UOM *</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input className="boe-input" type="number" step="0.001" required value={newLine.quantity} onChange={(e) => setNewLine({ ...newLine, quantity: e.target.value })} />
                  <input className="boe-input" style={{ width: '80px' }} value={newLine.uom} onChange={(e) => setNewLine({ ...newLine, uom: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="boe-label">Item Invoice Value *</label>
                <input className="boe-input" type="number" step="0.01" required value={newLine.item_invoice_value} onChange={(e) => setNewLine({ ...newLine, item_invoice_value: e.target.value })} />
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="boe-btn-outline" onClick={() => setShowAddLine(false)}>Cancel</button>
                <button type="submit" className="boe-btn-primary">Add Item Line</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

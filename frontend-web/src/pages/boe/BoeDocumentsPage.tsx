import React, { useState } from 'react';
import { CheckCircle2, Download, FileText, Plus, ScanSearch, Upload } from 'lucide-react';
import { boeApi } from './boe_api';
import { BoeDeclaration, BoeDocument } from './boe_types';
import { BoeStatusBadge } from './BoeStatusBadge';

interface Props {
  documents: BoeDocument[];
  declarations: BoeDeclaration[];
  onRefresh: () => void;
  onMessage: (msg: string, isError?: boolean) => void;
}

export const BoeDocumentsPage: React.FC<Props> = ({ documents, declarations, onRefresh, onMessage }) => {
  const [selectedDoc, setSelectedDoc] = useState<BoeDocument | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [runOcr, setRunOcr] = useState(true);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    declaration: declarations[0]?.id || '',
    document_type: 'COMMERCIAL_INVOICE',
    document_number: '',
    title: '',
    issuer_name: '',
    original_required: false,
  });

  const activeDoc = documents.find((d) => d.id === selectedDoc?.id) || selectedDoc || documents[0] || null;
  const latestVer = activeDoc?.versions?.[0];

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await boeApi.createDocument({
        ...form,
        declaration: form.declaration ? Number(form.declaration) : null,
      });
      setShowCreate(false);
      setSelectedDoc(created);
      onMessage('Document record created. Upload a file version below.');
      onRefresh();
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'Failed to create document.', true);
    }
  };

  const handleUpload = async () => {
    if (!activeDoc) return;
    try {
      if (uploadFile) {
        const fd = new FormData();
        fd.append('file', uploadFile);
        fd.append('run_ocr', String(runOcr));
        await boeApi.uploadDocumentVersion(activeDoc.id, fd);
      } else {
        await boeApi.uploadDocumentVersion(activeDoc.id, {
          filename: `${activeDoc.document_type.toLowerCase()}_v${activeDoc.current_version_no + 1}.txt`,
          content_text: `Document ${activeDoc.title} (${activeDoc.document_number || 'N/A'}) Currency USD`,
          run_ocr: runOcr,
        });
      }
      setUploadFile(null);
      onMessage('Document version uploaded, malware-scanned & hashed.');
      onRefresh();
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'Document upload blocked or failed.', true);
    }
  };

  const handleDownload = async (doc: BoeDocument) => {
    try {
      const signed = await boeApi.getSignedDownload(doc.id);
      const baseUrl = (import.meta as any).env?.VITE_API_URL?.replace('/api/v1', '') || 'http://127.0.0.1:8000';
      window.open(`${baseUrl}${signed.download_url}`, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'No downloadable version available.', true);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="boe-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#12304A' }}>Document Repository, Malware Scan & OCR Verification</h2>
        </div>
        <button className="boe-btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={15} /> Register Document
        </button>
      </div>

      <div className="boe-grid-2">
        {/* Document List */}
        <div className="boe-table-wrap">
          <table className="boe-table">
            <thead>
              <tr>
                <th>Type & Title</th>
                <th>Status</th>
                <th>Originals</th>
                <th>Ver</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr
                  key={doc.id}
                  onClick={() => setSelectedDoc(doc)}
                  style={{
                    cursor: 'pointer',
                    backgroundColor: activeDoc?.id === doc.id ? 'rgba(22, 125, 154, 0.10)' : undefined,
                  }}
                >
                  <td>
                    <div style={{ fontWeight: 700, color: '#12304A' }}>{doc.title}</div>
                    <div style={{ fontSize: '11px', opacity: 0.72 }}>{doc.document_type} • #{doc.document_number || '-'}</div>
                  </td>
                  <td><BoeStatusBadge status={doc.status} /></td>
                  <td><BoeStatusBadge status={doc.original_status} /></td>
                  <td><strong>v{doc.current_version_no}</strong></td>
                </tr>
              ))}
              {documents.length === 0 && (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: '20px', opacity: 0.7 }}>No documents found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Version Upload & OCR Inspection Panel */}
        <div className="boe-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {activeDoc ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--boe-border)', paddingBottom: '10px' }}>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#12304A' }}>{activeDoc.title}</div>
                  <div style={{ fontSize: '12px', opacity: 0.75 }}>{activeDoc.document_type} • Original Required: {activeDoc.original_required ? 'Yes' : 'No'}</div>
                </div>
                {activeDoc.current_version_no > 0 && (
                  <button className="boe-btn-outline" onClick={() => handleDownload(activeDoc)}>
                    <Download size={14} /> Signed Download
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <label className="boe-label">Upload Immutable File Version (Malware-Scanned & SHA-256 Hashed)</label>
                <input
                  aria-label="Choose document file"
                  type="file"
                  className="boe-input"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                />
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px' }}>
                  <input type="checkbox" checked={runOcr} onChange={(e) => setRunOcr(e.target.checked)} />
                  Run non-binding OCR extraction on upload
                </label>
                <button className="boe-btn-teal" onClick={handleUpload}>
                  <Upload size={14} /> Upload Version {activeDoc.current_version_no + 1}
                </button>
              </div>

              {latestVer && (
                <div className="boe-card" style={{ padding: '14px', backgroundColor: 'rgba(18, 48, 74, 0.03)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <strong style={{ fontSize: '13px', color: '#12304A' }}>
                      <FileText size={14} style={{ marginRight: '4px' }} />
                      v{latestVer.version_number}: {latestVer.original_filename}
                    </strong>
                    <BoeStatusBadge status={latestVer.malware_scan_status} />
                  </div>
                  <div style={{ fontSize: '11.5px', opacity: 0.78, wordBreak: 'break-all' }}>
                    SHA-256: {latestVer.file_hash_sha256} {latestVer.is_duplicate_hash ? '(Duplicate Hash Detected)' : ''}
                  </div>

                  {latestVer.ocr_status !== 'NOT_REQUESTED' && (
                    <div style={{ marginTop: '10px', borderTop: '1px solid var(--boe-border)', paddingTop: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontSize: '12.5px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <ScanSearch size={14} color="#167D9A" /> OCR Suggestions (Avg Conf: {latestVer.ocr_confidence_avg || '-'}%)
                        </span>
                        <BoeStatusBadge status={latestVer.ocr_status} />
                      </div>
                      <pre style={{ fontSize: '11px', backgroundColor: '#fff', border: '1px solid var(--boe-border)', padding: '8px', borderRadius: '6px', overflowX: 'auto' }}>
                        {JSON.stringify(latestVer.ocr_extracted_data?.fields || latestVer.ocr_extracted_data, null, 2)}
                      </pre>
                      {latestVer.ocr_status === 'COMPLETED' && (
                        <button
                          className="boe-btn-primary"
                          style={{ marginTop: '8px' }}
                          onClick={async () => {
                            await boeApi.verifyOcr(activeDoc.id, latestVer.id);
                            onMessage('OCR values verified by qualified reviewer.');
                            onRefresh();
                          }}
                        >
                          <CheckCircle2 size={14} /> Verify & Approve OCR Values
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div style={{ opacity: 0.7, fontSize: '13px' }}>Select a document to upload versions or review OCR suggestions.</div>
          )}
        </div>
      </div>

      {showCreate && (
        <div className="boe-modal-overlay" role="dialog" aria-modal="true" aria-label="Register Document">
          <div className="boe-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#12304A' }}>Register Supporting Document</h3>
              <button className="boe-btn-outline" onClick={() => setShowCreate(false)}>Close</button>
            </div>
            <form onSubmit={handleCreateDoc} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label className="boe-label">BOE Declaration</label>
                <select className="boe-select" value={form.declaration} onChange={(e) => setForm({ ...form, declaration: e.target.value })}>
                  <option value="">None</option>
                  {declarations.map((d) => <option key={d.id} value={d.id}>{d.internal_boe_number}</option>)}
                </select>
              </div>
              <div>
                <label className="boe-label">Document Type *</label>
                <select className="boe-select" value={form.document_type} onChange={(e) => setForm({ ...form, document_type: e.target.value })}>
                  <option value="COMMERCIAL_INVOICE">Commercial Invoice</option>
                  <option value="PACKING_LIST">Packing List</option>
                  <option value="BILL_OF_LADING">Bill of Lading</option>
                  <option value="AIR_WAYBILL">Air Waybill</option>
                  <option value="CERTIFICATE_OF_ORIGIN">Certificate of Origin</option>
                  <option value="IMPORT_LICENCE">Import Licence</option>
                  <option value="PRODUCT_REGISTRATION">Product Registration</option>
                  <option value="AUTHORITY_CORRESPONDENCE">Authority Correspondence</option>
                  <option value="PAYMENT_PROOF">Payment Proof</option>
                </select>
              </div>
              <div>
                <label className="boe-label">Document Title *</label>
                <input className="boe-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label className="boe-label">Document Number</label>
                <input className="boe-input" value={form.document_number} onChange={(e) => setForm({ ...form, document_number: e.target.value })} />
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" checked={form.original_required} onChange={(e) => setForm({ ...form, original_required: e.target.checked })} />
                <span style={{ fontSize: '12.5px' }}>Physical original / certified copy required by jurisdiction</span>
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="boe-btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="boe-btn-primary">Create Document</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

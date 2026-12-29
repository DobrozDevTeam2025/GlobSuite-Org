import React, { useState, useEffect, useCallback } from 'react';
import { freightApi } from './freight_api';
import { FreightMasterJob, FreightPartner } from './freight_types';
import { FreightStatusBadge } from './FreightStatusBadge';
import {
  Boxes,
  Plus,
  Search,
  RefreshCw,
  Upload,
  Columns,
  ArrowUpDown,
  FileText,
  Archive,
  Edit3,
  Eye,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Receipt,
  Send,
  X
} from 'lucide-react';

type ColKey = 'corridor' | 'carrier' | 'cargo' | 'gp' | 'status';

const COL_LABELS: Record<ColKey, string> = {
  corridor: 'Mode & Corridor',
  carrier: 'Carrier & Doc #',
  cargo: 'TEU / Gross Weight',
  gp: 'Est / Actual GP',
  status: 'Operational Status',
};

export const FreightShipmentsPage: React.FC = () => {
  const [jobs, setJobs] = useState<FreightMasterJob[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [partners, setPartners] = useState<FreightPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Server-side pagination, sorting, saved views & column visibility
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [savedView, setSavedView] = useState('ALL_JOBS');
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [ordering, setOrdering] = useState('-created_at');

  const [showColMenu, setShowColMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState<Record<ColKey, boolean>>({
    corridor: true, carrier: true, cargo: true, gp: true, status: true,
  });
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Slide-over Create Drawer, Detail Dossier Drawer, Edit Modal, Archive Modal, Bulk CSV Modal
  const [showCreateDrawer, setShowCreateDrawer] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [createForm, setCreateForm] = useState({
    job_number: '',
    master_document_number: '',
    mode: 'OCEAN',
    direction: 'EXPORT',
    carrier: '',
    origin_port: 'DEHAM',
    destination_port: 'USNYC',
    total_teu: '2.00',
    total_gross_weight_kg: '21500.00',
    total_estimated_revenue: '4800.00',
    total_estimated_cost: '3400.00',
  });

  const [detailJob, setDetailJob] = useState<FreightMasterJob | null>(null);
  const [detailLogs, setDetailLogs] = useState<any[]>([]);

  const [editJob, setEditJob] = useState<FreightMasterJob | null>(null);
  const [editStatus, setEditStatus] = useState('OPEN');
  const [editBranch, setEditBranch] = useState('DEHAM-HQ');
  const [editReason, setEditReason] = useState('');
  const [editError, setEditError] = useState('');

  const [archiveTarget, setArchiveTarget] = useState<FreightMasterJob | null>(null);
  const [archiveCode, setArchiveCode] = useState('SHIPPER_CANCELLED');
  const [archiveNotes, setArchiveNotes] = useState('');
  const [archiveError, setArchiveError] = useState('');

  const [showImportModal, setShowImportModal] = useState(false);
  const [csvText, setCsvText] = useState(
    'job_number,master_document_number,mode,origin_port,destination_port\nJOB-IMP-901,MBL-NLRTM-901,OCEAN,NLRTM,SGSIN\nJOB-IMP-902,MAWB-FRA-902,AIR,EDDF,KORD'
  );
  const [dryRunResult, setDryRunResult] = useState<any | null>(null);

  const notify = (type: 'success' | 'error', msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 5000);
  };

  const loadRefData = useCallback(async () => {
    try {
      const pList = await freightApi.getPartners();
      setPartners(pList);
      if (pList[0]?.id) setCreateForm((f) => ({ ...f, carrier: f.carrier || String(pList[0].id) }));
    } catch {}
  }, []);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, page_size: pageSize, ordering };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (modeFilter !== 'ALL') params.mode = modeFilter;

      const data = await freightApi.getMasterJobsPaginated(params);
      if (Array.isArray(data)) {
        setJobs(data);
        setTotalCount(data.length);
      } else {
        setJobs(data.results || []);
        setTotalCount(typeof data.count === 'number' ? data.count : (data.results || []).length);
      }
    } catch {
      notify('error', 'Failed to load freight master jobs.');
    } finally {
      setLoading(false);
    }
  }, [page, ordering, searchQuery, statusFilter, modeFilter]);

  useEffect(() => { loadRefData(); }, [loadRefData]);
  useEffect(() => { loadJobs(); }, [loadJobs]);

  const applySavedView = (key: string) => {
    setSavedView(key);
    setPage(1);
    if (key === 'ALL_JOBS') { setModeFilter('ALL'); setStatusFilter('ALL'); }
    else if (key === 'OCEAN_ONLY') { setModeFilter('OCEAN'); setStatusFilter('ALL'); }
    else if (key === 'AIR_ONLY') { setModeFilter('AIR'); setStatusFilter('ALL'); }
    else if (key === 'IN_TRANSIT') { setModeFilter('ALL'); setStatusFilter('IN_TRANSIT'); }
  };

  const openCreateDrawer = () => {
    const key = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `frt-${Date.now()}`;
    setIdempotencyKey(key);
    const rnd = Math.floor(1000 + Math.random() * 8999);
    setCreateForm((prev) => ({
      ...prev,
      job_number: `JOB-2026-${rnd}`,
      master_document_number: `MBL-DEHAM-${rnd}`,
    }));
    setShowCreateDrawer(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const now = new Date();
      const dep = new Date(now.getTime() + 4 * 86400 * 1000).toISOString();
      const arr = new Date(now.getTime() + 20 * 86400 * 1000).toISOString();
      const created = await freightApi.createMasterJob({
        ...createForm,
        idempotency_key: idempotencyKey,
        carrier: Number(createForm.carrier),
        planned_departure: dep,
        planned_arrival: arr,
      });
      notify('success', `Master job ${created.job_number} created cleanly.`);
      setShowCreateDrawer(false);
      await loadJobs();
    } catch (err: any) {
      notify('error', JSON.stringify(err?.response?.data || 'Creation failed'));
    }
  };

  const openDetailDrawer = async (j: FreightMasterJob) => {
    setDetailJob(j);
    try {
      const logs = await freightApi.getAuditLogs({ entity_type: 'FreightMasterJob', entity_id: j.id });
      setDetailLogs(Array.isArray(logs) ? logs : []);
    } catch {
      setDetailLogs([]);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editJob) return;
    setEditError('');
    try {
      await freightApi.updateMasterJobWithReason(editJob.id, {
        status: editStatus,
        branch_code: editBranch,
        reason_for_edit: editReason,
      });
      notify('success', `Updated ${editJob.job_number} & logged audit record.`);
      setEditJob(null);
      await loadJobs();
    } catch (err: any) {
      setEditError(err?.response?.data?.detail || err?.response?.data?.reason_for_edit?.[0] || 'Validation failed.');
    }
  };

  const handleArchiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archiveTarget) return;
    setArchiveError('');
    try {
      await freightApi.archiveMasterJob(archiveTarget.id, archiveCode, archiveNotes);
      notify('success', `Archived master job ${archiveTarget.job_number}.`);
      setArchiveTarget(null);
      await loadJobs();
    } catch (err: any) {
      setArchiveError(err?.response?.data?.detail || 'Hard-delete lock active.');
    }
  };

  const parseCsvRows = () => {
    const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];
    const hdr = lines[0].split(',').map((h) => h.trim());
    return lines.slice(1).map((ln) => {
      const cols = ln.split(',').map((c) => c.trim());
      const r: Record<string, any> = {};
      hdr.forEach((h, i) => { r[h] = cols[i] ?? ''; });
      return r;
    });
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {notice && (
        <div
          role="alert"
          style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '10px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600,
            background: notice.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            color: notice.type === 'success' ? '#16803C' : '#C0392B',
            border: `1px solid ${notice.type === 'success' ? '#A7F3D0' : '#FECACA'}`,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {notice.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />} {notice.msg}
          </span>
          <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={15} /></button>
        </div>
      )}

      {/* Header */}
      <div className="frt-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}><Boxes size={20} /></div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 800, margin: 0 }}>Bookings &amp; Master Job Operations</h1>
            <div style={{ fontSize: '12px', color: '#5B6B7A' }}>Master/House Consol, Legal Doc Locks, Reason-Logged Amendments &amp; EDI Batch Actions</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => { setDryRunResult(null); setShowImportModal(true); }} className="frt-btn"><Upload size={14} /> Bulk CSV Import</button>
          <button type="button" onClick={openCreateDrawer} className="frt-btn frt-btn-primary"><Plus size={15} /> New Master Job</button>
          <button type="button" onClick={loadJobs} className="frt-btn"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /></button>
        </div>
      </div>

      {/* Filters, Saved Views & Column Toggles */}
      <div className="frt-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '240px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#5B6B7A' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              placeholder="Search Job #, MBL/MAWB, Port..."
              style={{ width: '100%', padding: '7px 10px 7px 30px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12.5px' }}
            />
          </div>
          <select value={savedView} onChange={(e) => applySavedView(e.target.value)} style={{ padding: '6px 9px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12px', background: '#F4F6F8', fontWeight: 600 }}>
            <option value="ALL_JOBS">Saved View: All Master Files</option>
            <option value="OCEAN_ONLY">Saved View: Ocean FCL / LCL</option>
            <option value="AIR_ONLY">Saved View: Airfreight Consol</option>
            <option value="IN_TRANSIT">Saved View: Active Linehaul Transit</option>
          </select>
        </div>

        <div style={{ position: 'relative' }}>
          <button type="button" onClick={() => setShowColMenu((s) => !s)} className="frt-btn"><Columns size={14} /> Columns</button>
          {showColMenu && (
            <div className="frt-card" style={{ position: 'absolute', right: 0, top: '38px', width: '200px', zIndex: 25, padding: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {(Object.keys(COL_LABELS) as ColKey[]).map((k) => (
                <label key={k} style={{ display: 'flex', gap: '6px', fontSize: '12px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={visibleCols[k]} onChange={() => setVisibleCols((p) => ({ ...p, [k]: !p[k] }))} />
                  {COL_LABELS[k]}
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Multi-Row Batch Actions Bar */}
      {selectedIds.length > 0 && (
        <div style={{ background: '#0B1F33', color: '#FFFFFF', padding: '10px 14px', borderRadius: '10px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 700 }}>{selectedIds.length} master file(s) selected</span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="frt-btn frt-btn-primary" onClick={async () => { await freightApi.batchBookingRequest(selectedIds); notify('success', `Sent EDI 300 booking requests for ${selectedIds.length} jobs.`); }}>
              <Send size={13} /> Batch Carrier Booking
            </button>
            <button type="button" className="frt-btn frt-btn-teal" onClick={async () => { const r = await freightApi.batchManifestSubmit(selectedIds); notify('success', `Filed ${r.filed_references.length} ICS2 manifests.`); }}>
              Batch Submit Manifests
            </button>
            <button type="button" className="frt-btn" onClick={async () => { const r = await freightApi.batchInvoiceGenerate(selectedIds); notify('success', `Generated ${r.generated_invoices.length} invoices.`); }}>
              <Receipt size={13} /> Batch Invoice
            </button>
            <button type="button" className="frt-btn" onClick={() => freightApi.downloadBatchManifestPdf(selectedIds)}>
              <FileText size={13} /> Manifest PDF
            </button>
          </div>
        </div>
      )}

      {/* Master Jobs Data Grid */}
      <div className="frt-table-wrap">
        <table className="frt-table">
          <thead>
            <tr>
              <th>
                <input type="checkbox" checked={jobs.length > 0 && selectedIds.length === jobs.length} onChange={() => setSelectedIds(selectedIds.length === jobs.length ? [] : jobs.map((j) => j.id))} />
              </th>
              <th>
                <button type="button" onClick={() => setOrdering((o) => o === 'job_number' ? '-job_number' : 'job_number')} style={{ background: 'none', border: 'none', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  Job # / Direction <ArrowUpDown size={12} />
                </button>
              </th>
              {visibleCols.corridor && <th>Mode &amp; UN-LOCODE Corridor</th>}
              {visibleCols.carrier && <th>Carrier &amp; MBL/MAWB</th>}
              {visibleCols.cargo && <th>TEU / Gross Kg</th>}
              {visibleCols.gp && <th>Est Revenue / GP</th>}
              {visibleCols.status && <th>Status</th>}
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id}>
                <td><input type="checkbox" checked={selectedIds.includes(j.id)} onChange={() => setSelectedIds((p) => p.includes(j.id) ? p.filter((x) => x !== j.id) : [...p, j.id])} /></td>
                <td>
                  <div style={{ fontWeight: 700, color: '#2563EB' }}>{j.job_number}</div>
                  <div style={{ fontSize: '11px', color: '#5B6B7A' }}>{j.direction} • {(j as any).branch_code || 'DEHAM-HQ'}</div>
                </td>
                {visibleCols.corridor && (
                  <td>
                    <div style={{ fontWeight: 600 }}>{j.mode}</div>
                    <div style={{ fontSize: '11.5px', color: '#5B6B7A' }}>{j.origin_port} → {j.destination_port}</div>
                  </td>
                )}
                {visibleCols.carrier && (
                  <td>
                    <div>{j.carrier_name || '-'}</div>
                    <div style={{ fontSize: '11px', fontFamily: 'monospace', color: '#5B6B7A' }}>{j.master_document_number}</div>
                  </td>
                )}
                {visibleCols.cargo && <td>{j.total_teu} TEU • {Number(j.total_gross_weight_kg || 0).toLocaleString()} kg</td>}
                {visibleCols.gp && <td>${Number(j.total_actual_revenue || j.total_estimated_revenue || 0).toLocaleString()}</td>}
                {visibleCols.status && <td><FreightStatusBadge status={j.status} /></td>}
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'inline-flex', gap: '5px' }}>
                    <button type="button" className="frt-btn" style={{ padding: '4px 8px' }} title="Inspect Dossier & Audit Trail" onClick={() => openDetailDrawer(j)}><Eye size={13} color="#2563EB" /></button>
                    <button type="button" className="frt-btn" style={{ padding: '4px 8px' }} title="Edit Regulated Status / Branch" onClick={() => { setEditJob(j); setEditStatus(j.status); setEditBranch((j as any).branch_code || 'DEHAM-HQ'); setEditReason(''); setEditError(''); }}><Edit3 size={13} color="#0F9D8A" /></button>
                    <button type="button" className="frt-btn" style={{ padding: '4px 8px' }} title="Archive Master Job" onClick={() => { setArchiveTarget(j); setArchiveError(''); }}><Archive size={13} color="#C0392B" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#5B6B7A', borderTop: '1px solid #D9E1E8' }}>
          <span>Page {page} of {totalPages} • Total {totalCount} master jobs</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="frt-btn"><ChevronLeft size={13} /> Prev</button>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="frt-btn">Next <ChevronRight size={13} /></button>
          </div>
        </div>
      </div>

      {/* Slide-Over Create Drawer */}
      {showCreateDrawer && (
        <div className="frt-drawer-backdrop">
          <div className="frt-drawer-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #D9E1E8', paddingBottom: '12px', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>New Master Shipment Job</h3>
                <div style={{ fontSize: '11px', color: '#5B6B7A', fontFamily: 'monospace' }}>Idempotency Key: {idempotencyKey}</div>
              </div>
              <button type="button" className="frt-btn" onClick={() => setShowCreateDrawer(false)}><X size={14} /></button>
            </div>
            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
              <input required placeholder="Job Number *" value={createForm.job_number} onChange={(e) => setCreateForm({ ...createForm, job_number: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
              <input required placeholder="MBL / MAWB Document # *" value={createForm.master_document_number} onChange={(e) => setCreateForm({ ...createForm, master_document_number: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
              <select value={createForm.mode} onChange={(e) => setCreateForm({ ...createForm, mode: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }}>
                <option value="OCEAN">OCEAN</option>
                <option value="AIR">AIR</option>
                <option value="ROAD">ROAD</option>
                <option value="RAIL">RAIL</option>
              </select>
              <select value={createForm.carrier} onChange={(e) => setCreateForm({ ...createForm, carrier: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }}>
                {partners.map((p) => <option key={p.id} value={p.id}>{p.company_name} ({p.partner_type})</option>)}
              </select>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input required placeholder="Origin Port" value={createForm.origin_port} onChange={(e) => setCreateForm({ ...createForm, origin_port: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
                <input required placeholder="Destination Port" value={createForm.destination_port} onChange={(e) => setCreateForm({ ...createForm, destination_port: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" className="frt-btn" onClick={() => setShowCreateDrawer(false)}>Cancel</button>
                <button type="submit" className="frt-btn frt-btn-primary">Create Master Job</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Slide-Over Detail Drawer */}
      {detailJob && (
        <div className="frt-drawer-backdrop">
          <div className="frt-drawer-panel" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #D9E1E8', paddingBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>{detailJob.job_number} — {detailJob.master_document_number}</h3>
                <div style={{ fontSize: '12px', color: '#5B6B7A' }}>{detailJob.origin_port} → {detailJob.destination_port} • {detailJob.carrier_name}</div>
              </div>
              <button type="button" className="frt-btn" onClick={() => setDetailJob(null)}><X size={14} /></button>
            </div>

            <div className="frt-card" style={{ background: '#F4F6F8', padding: '12px', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', color: '#123456' }}>
                <MapPin size={14} /> Localized Branch Schedule ({(detailJob as any).branch_timezone || 'Europe/Berlin'})
              </div>
              <div>ETD: <strong>{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: (detailJob as any).branch_timezone || 'Europe/Berlin' }).format(new Date(detailJob.planned_departure))}</strong></div>
              <div>ETA: <strong>{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: (detailJob as any).branch_timezone || 'Europe/Berlin' }).format(new Date(detailJob.planned_arrival))}</strong></div>
              <div>House Shipments Linked: <strong>{detailJob.house_shipments?.length || 0}</strong></div>
            </div>

            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>Immutable Compliance Audit Trail ({detailLogs.length})</div>
              {detailLogs.map((a) => (
                <div key={a.id} style={{ padding: '8px', borderBottom: '1px solid #D9E1E8', fontSize: '11.5px' }}>
                  <div><strong>{a.action}</strong> by {a.actor_username || 'System'} • {new Date(a.created_at).toLocaleString()}</div>
                  {a.reason_for_edit && <div style={{ color: '#0F9D8A' }}>Reason: {a.reason_for_edit}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Reason-Logged Edit Modal */}
      {editJob && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,31,51,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <form onSubmit={handleEditSubmit} className="frt-card" style={{ width: '440px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
            <h3 style={{ margin: 0 }}>Amend Master File {editJob.job_number}</h3>
            {editError && <div style={{ color: '#C0392B', background: '#FEF2F2', padding: '8px', borderRadius: '6px', fontWeight: 600 }}>{editError}</div>}
            <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }}>
              <option value="OPEN">OPEN</option>
              <option value="CUSTOMS_EXPORT">CUSTOMS_EXPORT</option>
              <option value="DEPARTED">DEPARTED</option>
              <option value="IN_TRANSIT">IN_TRANSIT</option>
              <option value="ARRIVED">ARRIVED</option>
              <option value="DELIVERED">DELIVERED</option>
            </select>
            <input value={editBranch} onChange={(e) => setEditBranch(e.target.value)} placeholder="Branch Code" style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
            <input placeholder="Mandatory Reason for Edit *" value={editReason} onChange={(e) => setEditReason(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="frt-btn" onClick={() => setEditJob(null)}>Cancel</button>
              <button type="submit" className="frt-btn frt-btn-teal">Save &amp; Audit</button>
            </div>
          </form>
        </div>
      )}

      {/* Archive / Hard-Delete Lock Modal */}
      {archiveTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,31,51,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <form onSubmit={handleArchiveSubmit} className="frt-card" style={{ width: '440px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
            <h3 style={{ margin: 0 }}>Archive Master File {archiveTarget.job_number}</h3>
            {archiveError && <div style={{ color: '#C0392B', background: '#FEF2F2', padding: '8px', borderRadius: '6px', fontWeight: 600 }}>{archiveError}</div>}
            <select value={archiveCode} onChange={(e) => setArchiveCode(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }}>
              <option value="SHIPPER_CANCELLED">Shipper Cancelled Booking</option>
              <option value="CONSOLIDATED_ELSEWHERE">Consolidated Under Alternate Master</option>
              <option value="DATA_CORRECTION">Administrative Entry Cleanup</option>
            </select>
            <textarea rows={2} placeholder="Audit notes..." value={archiveNotes} onChange={(e) => setArchiveNotes(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="frt-btn" onClick={() => setArchiveTarget(null)}>Cancel</button>
              <button type="submit" className="frt-btn frt-btn-danger">Confirm Archive</button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {showImportModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,31,51,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <div className="frt-card" style={{ width: '560px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
            <h3 style={{ margin: 0 }}>Bulk CSV Master Job Import (Dry-Run Validation)</h3>
            <textarea rows={5} value={csvText} onChange={(e) => setCsvText(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px', fontFamily: 'monospace' }} />
            {dryRunResult && (
              <div style={{ padding: '8px', background: '#E9F3FC', borderRadius: '6px' }}>
                Valid: {dryRunResult.valid_rows} • Errors: {dryRunResult.error_rows}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="frt-btn" onClick={() => setShowImportModal(false)}>Close</button>
              <button type="button" className="frt-btn frt-btn-primary" onClick={async () => setDryRunResult(await freightApi.bulkImportMasterJobs(parseCsvRows(), true))}>Validate Dry-Run</button>
              <button type="button" disabled={!dryRunResult || !dryRunResult.valid_rows} className="frt-btn frt-btn-teal" onClick={async () => { const res = await freightApi.bulkImportMasterJobs(parseCsvRows(), false); notify('success', `Imported ${(res.created_job_ids || []).length} master jobs.`); setShowImportModal(false); loadJobs(); }}>Commit Import</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

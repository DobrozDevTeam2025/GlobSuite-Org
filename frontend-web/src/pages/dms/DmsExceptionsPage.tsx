import React, { useState, useEffect, useCallback } from 'react';
import { dmsApi } from './dms_api';
import { DmsExceptionCase, DmsDeliveryJob } from './dms_types';
import { DmsStatusBadge } from './DmsStatusBadge';
import {
  AlertTriangle,
  Search,
  CheckCircle2,
  ShieldAlert,
  UserCheck,
  Send,
  RefreshCw,
  Plus,
  AlertCircle,
  X,
  Zap
} from 'lucide-react';

export const DmsExceptionsPage: React.FC = () => {
  const [exceptions, setExceptions] = useState<DmsExceptionCase[]>([]);
  const [jobs, setJobs] = useState<DmsDeliveryJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');
  const [selectedCase, setSelectedCase] = useState<DmsExceptionCase | null>(null);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [resolveForm, setResolveForm] = useState({
    status: 'RESOLVED',
    root_cause: 'CUSTOMER_UNAVAILABLE',
    resolution_notes: 'Consignee contacted via customer service; delivery rescheduled for next window.',
  });

  const [createForm, setCreateForm] = useState({
    job: '',
    exception_type: 'SLA_BREACH_ALERT',
    severity: 'HIGH',
    assigned_owner: 'Last-Mile Supervisor',
    root_cause: 'TRAFFIC_CONGESTION',
    resolution_notes: '',
  });

  const notify = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [excData, jobData] = await Promise.all([
        dmsApi.getExceptions(),
        dmsApi.getJobs(),
      ]);
      setExceptions(Array.isArray(excData) ? excData : []);
      const jobList = Array.isArray(jobData) ? jobData : [];
      setJobs(jobList);
      if (jobList.length > 0) {
        setCreateForm((prev) => ({ ...prev, job: prev.job || String(jobList[0].id) }));
      }
    } catch (err: any) {
      notify('error', err?.response?.data?.detail || 'Failed to load delivery exceptions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenManage = (item: DmsExceptionCase) => {
    setSelectedCase(item);
    setResolveForm({
      status: item.status === 'RESOLVED' ? 'RESOLVED' : 'RESOLVED',
      root_cause: (item as any).root_cause || 'CUSTOMER_UNAVAILABLE',
      resolution_notes: (item as any).resolution_notes || item.description || '',
    });
    setIsResolveModalOpen(true);
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;
    try {
      await dmsApi.resolveException(selectedCase.id, {
        status: resolveForm.status,
        root_cause: resolveForm.root_cause,
        resolution_notes: resolveForm.resolution_notes,
      } as any);
      const code = (selectedCase as any).case_number || selectedCase.case_code || `#${selectedCase.id}`;
      notify('success', `Exception ${code} updated to ${resolveForm.status}.`);
      setIsResolveModalOpen(false);
      await fetchData();
    } catch (err: any) {
      const msg = err?.response?.data?.detail || JSON.stringify(err?.response?.data || 'Resolution update failed');
      notify('error', String(msg));
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const caseNumber = `EXC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
      await dmsApi.createException({
        job: Number(createForm.job),
        case_number: caseNumber,
        exception_type: createForm.exception_type,
        severity: createForm.severity,
        status: 'OPEN',
        assigned_owner: createForm.assigned_owner,
        root_cause: createForm.root_cause,
        resolution_notes: createForm.resolution_notes,
      } as any);
      notify('success', `Exception case ${caseNumber} logged.`);
      setIsCreateModalOpen(false);
      setCreateForm((prev) => ({ ...prev, resolution_notes: '' }));
      await fetchData();
    } catch (err: any) {
      const msg = err?.response?.data?.detail || JSON.stringify(err?.response?.data || 'Failed to create exception');
      notify('error', String(msg));
    }
  };

  const filteredExceptions = exceptions.filter((item) => {
    const query = searchQuery.toLowerCase();
    const caseCode = ((item as any).case_number || item.case_code || '').toLowerCase();
    const jobNum = (item.job_number || '').toLowerCase();
    const consignee = ((item as any).consignee_name || '').toLowerCase();
    const desc = ((item as any).resolution_notes || item.description || (item as any).root_cause || '').toLowerCase();

    const matchesSearch =
      caseCode.includes(query) ||
      jobNum.includes(query) ||
      consignee.includes(query) ||
      desc.includes(query);
    const matchesSeverity = selectedSeverity === 'ALL' || item.severity === selectedSeverity;
    return matchesSearch && matchesSeverity;
  });

  const openCount = exceptions.filter((e) => e.status === 'OPEN').length;
  const investigatingCount = exceptions.filter((e) => e.status === 'INVESTIGATING').length;
  const criticalCount = exceptions.filter((e) => e.severity === 'CRITICAL').length;
  const resolvedCount = exceptions.filter((e) => e.status === 'RESOLVED').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {notice && (
        <div
          role="alert"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 16px',
            borderRadius: '8px',
            border: `1px solid ${notice.type === 'success' ? '#A7F3D0' : '#FECACA'}`,
            background: notice.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            color: notice.type === 'success' ? '#16803C' : '#C0392B',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {notice.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            {notice.text}
          </span>
          <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="dms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: '#172B4D' }}>
              Delivery Exception Workbench
            </h1>
            <span className="dms-badge dms-badge-danger">Incident Command &amp; SLA Protection</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={fetchData} className="dms-btn" title="Refresh exceptions">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await dmsApi.runAutomation('EXCEPTIONS', false);
                notify('success', `Auto-scan complete: ${res.result?.exceptions_created ?? 0} new exception(s) opened.`);
                await fetchData();
              } catch (err: any) {
                notify('error', err?.response?.data?.detail || 'Auto-scan failed');
              }
            }}
            className="dms-btn dms-btn-teal"
          >
            <Zap size={15} />
            <span>Auto-Scan SLA &amp; COD</span>
          </button>
          <button type="button" onClick={() => setIsCreateModalOpen(true)} className="dms-btn dms-btn-primary">
            <Plus size={16} />
            <span>Manual Log Exception</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
        <div className="dms-card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '9px', background: '#FDECEB', color: '#C0392B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11.5px', color: '#5B6B7A', fontWeight: 600 }}>Open Cases</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#172B4D' }}>{openCount}</div>
          </div>
        </div>

        <div className="dms-card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '9px', background: '#FEF6E7', color: '#B7791F', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldAlert size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11.5px', color: '#5B6B7A', fontWeight: 600 }}>Critical Severity</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#172B4D' }}>{criticalCount}</div>
          </div>
        </div>

        <div className="dms-card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '9px', background: '#E9F3FC', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UserCheck size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11.5px', color: '#5B6B7A', fontWeight: 600 }}>Investigating</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#172B4D' }}>{investigatingCount}</div>
          </div>
        </div>

        <div className="dms-card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '9px', background: '#E8F7F0', color: '#16803C', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11.5px', color: '#5B6B7A', fontWeight: 600 }}>Resolved Cases</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#172B4D' }}>{resolvedCount}</div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="dms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '280px' }}>
            <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#5B6B7A' }} />
            <input
              type="text"
              placeholder="Search case #, job #, consignee..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%', padding: '8px 12px 8px 32px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '13px' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#5B6B7A' }}>Severity:</span>
            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '13px', background: '#FFFFFF' }}
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>
        </div>

        <div style={{ fontSize: '12.5px', color: '#5B6B7A' }}>
          Showing <strong>{filteredExceptions.length}</strong> incident cases
        </div>
      </div>

      {/* Exception Table */}
      <div className="dms-table-wrap">
        <table className="dms-table">
          <thead>
            <tr>
              <th>Case Number</th>
              <th>Related Consignment</th>
              <th>Type &amp; Root Cause</th>
              <th>Severity</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#5B6B7A' }}>
                  Loading Delivery Exception Workbench...
                </td>
              </tr>
            ) : filteredExceptions.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#5B6B7A' }}>
                  No delivery exceptions match the current filters.
                </td>
              </tr>
            ) : (
              filteredExceptions.map((item) => {
                const caseLabel = (item as any).case_number || item.case_code || `EXC-${item.id}`;
                const jobIdFallback = (item as any).job || item.delivery_job;
                const notes = (item as any).resolution_notes || item.description || (item as any).root_cause || 'No details recorded';
                return (
                  <tr key={item.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#172B4D' }}>
                        <AlertTriangle size={15} color={item.severity === 'CRITICAL' ? '#C0392B' : '#B7791F'} />
                        <span>{caseLabel}</span>
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#5B6B7A' }}>Owner: {(item as any).assigned_owner || 'Ops Team'}</div>
                    </td>
                    <td>
                      <span className="dms-badge dms-badge-info">
                        {item.job_number || `JOB-#${jobIdFallback}`}
                      </span>
                      {(item as any).consignee_name && (
                        <div style={{ fontSize: '11.5px', color: '#5B6B7A', marginTop: '3px' }}>{(item as any).consignee_name}</div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: '12.5px' }}>{item.exception_type}</div>
                      <div style={{ fontSize: '12px', color: '#5B6B7A', marginTop: '2px', maxWidth: '380px' }}>{notes}</div>
                    </td>
                    <td>
                      <DmsStatusBadge status={item.severity} />
                    </td>
                    <td>
                      <DmsStatusBadge status={item.status === 'RESOLVED' ? 'COMPLETED' : item.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" onClick={() => handleOpenManage(item)} className="dms-btn dms-btn-primary">
                        <UserCheck size={14} />
                        <span>Manage Case</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Exception Resolution Modal */}
      {isResolveModalOpen && selectedCase && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 31, 51, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 60,
          }}
        >
          <div className="dms-card" style={{ width: '540px', maxWidth: '100%', padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 800, margin: 0 }}>
                Resolve Exception {(selectedCase as any).case_number || selectedCase.case_code}
              </h3>
              <button type="button" onClick={() => setIsResolveModalOpen(false)} className="dms-btn" style={{ padding: '4px 8px' }}>
                <X size={15} />
              </button>
            </div>

            <div style={{ padding: '12px', borderRadius: '8px', background: '#F4F6F8', border: '1px solid #D9E1E8', marginBottom: '14px', fontSize: '12.5px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div><strong>Consignment:</strong> {selectedCase.job_number || `JOB-#${(selectedCase as any).job || selectedCase.delivery_job}`}</div>
              <div><strong>Exception Type:</strong> {selectedCase.exception_type}</div>
              <div><strong>Root Cause:</strong> {(selectedCase as any).root_cause || 'Unspecified'}</div>
            </div>

            <form onSubmit={handleResolveSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12.5px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Status</label>
                  <select
                    value={resolveForm.status}
                    onChange={(e) => setResolveForm({ ...resolveForm, status: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', background: '#FFFFFF' }}
                  >
                    <option value="OPEN">Open</option>
                    <option value="INVESTIGATING">Under Investigation</option>
                    <option value="RESOLVED">Resolved</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Root Cause</label>
                  <input
                    type="text"
                    value={resolveForm.root_cause}
                    onChange={(e) => setResolveForm({ ...resolveForm, root_cause: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Resolution Actions &amp; Field Notes *</label>
                <textarea
                  value={resolveForm.resolution_notes}
                  onChange={(e) => setResolveForm({ ...resolveForm, resolution_notes: e.target.value })}
                  rows={4}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12.5px' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button type="button" onClick={() => setIsResolveModalOpen(false)} className="dms-btn">
                  Cancel
                </button>
                <button type="submit" className="dms-btn dms-btn-primary">
                  <Send size={14} />
                  <span>Save Resolution</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Exception Modal */}
      {isCreateModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 31, 51, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 60,
          }}
        >
          <div className="dms-card" style={{ width: '500px', maxWidth: '100%', padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 800, margin: 0 }}>Log Delivery Exception</h3>
              <button type="button" onClick={() => setIsCreateModalOpen(false)} className="dms-btn" style={{ padding: '4px 8px' }}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12.5px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Consignment *</label>
                <select
                  value={createForm.job}
                  onChange={(e) => setCreateForm({ ...createForm, job: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', background: '#FFFFFF' }}
                  required
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={String(j.id)}>
                      {j.job_number} — {j.consignee_name} ({j.city})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Exception Type</label>
                  <select
                    value={createForm.exception_type}
                    onChange={(e) => setCreateForm({ ...createForm, exception_type: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', background: '#FFFFFF' }}
                  >
                    <option value="SLA_BREACH_ALERT">SLA Breach Alert</option>
                    <option value="DAMAGED_PARCEL">Damaged Parcel</option>
                    <option value="SCAN_GAP">Missing Scan Event</option>
                    <option value="MISSING_POD">Missing POD</option>
                    <option value="COD_MISMATCH">COD Mismatch</option>
                    <option value="ADDRESS_DEFECT">Address Defect</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Severity</label>
                  <select
                    value={createForm.severity}
                    onChange={(e) => setCreateForm({ ...createForm, severity: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', background: '#FFFFFF' }}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Assigned Owner</label>
                  <input
                    type="text"
                    value={createForm.assigned_owner}
                    onChange={(e) => setCreateForm({ ...createForm, assigned_owner: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Root Cause</label>
                  <input
                    type="text"
                    value={createForm.root_cause}
                    onChange={(e) => setCreateForm({ ...createForm, root_cause: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Incident Notes *</label>
                <textarea
                  value={createForm.resolution_notes}
                  onChange={(e) => setCreateForm({ ...createForm, resolution_notes: e.target.value })}
                  rows={3}
                  required
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button type="button" onClick={() => setIsCreateModalOpen(false)} className="dms-btn">
                  Cancel
                </button>
                <button type="submit" className="dms-btn dms-btn-primary">
                  <Plus size={14} />
                  <span>Create Case</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

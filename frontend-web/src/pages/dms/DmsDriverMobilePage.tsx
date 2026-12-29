import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CloudOff,
  MapPin,
  Navigation,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  UploadCloud,
} from 'lucide-react';
import { dmsApi } from './dms_api';
import { dmsEnterpriseApi } from './dms_enterprise_api';
import { DmsDeliveryJob, DmsDriver } from './dms_types';

interface QueuedOfflineAction {
  client_event_uuid: string;
  driver: number;
  job: number;
  job_number: string;
  event_type: string;
  payload: Record<string, any>;
  occurred_at_utc: string;
}

const OFFLINE_STORAGE_KEY = 'globsuite_dms_driver_offline_queue_v1';

export const DmsDriverMobilePage: React.FC = () => {
  const [jobs, setJobs] = useState<DmsDeliveryJob[]>([]);
  const [drivers, setDrivers] = useState<DmsDriver[]>([]);
  const [selectedDriverId, setSelectedDriverId] = useState<number>(0);
  const [activeJob, setActiveJob] = useState<DmsDeliveryJob | null>(null);
  const [offlineMode, setOfflineMode] = useState<boolean>(false);
  const [offlineQueue, setOfflineQueue] = useState<QueuedOfflineAction[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(OFFLINE_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [scanInput, setScanInput] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [signatureText, setSignatureText] = useState('M. Weber (Signed)');
  const [photoUrl, setPhotoUrl] = useState('https://evidence.globsuite.local/demo/pod-parcel.jpg');
  const [otpCode, setOtpCode] = useState('');
  const [otpDemoPreview, setOtpDemoPreview] = useState<string | null>(null);
  const [failReason, setFailReason] = useState('RECIPIENT_UNAVAILABLE');
  const [failNotes, setFailNotes] = useState('');

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const persistQueue = (items: QueuedOfflineAction[]) => {
    setOfflineQueue(items);
    localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(items));
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [jobList, driverList] = await Promise.all([dmsApi.getJobs(), dmsApi.getDrivers()]);
      const j = Array.isArray(jobList) ? jobList : [];
      const d = Array.isArray(driverList) ? driverList : [];
      setJobs(j);
      setDrivers(d);
      if (d.length > 0 && !selectedDriverId) setSelectedDriverId(d[0].id);
      if (j.length > 0 && !activeJob) {
        setActiveJob(j[0]);
        setRecipientName(j[0].consignee_name || '');
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Unable to load assigned delivery stops.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const queueOrRunOffline = (job: DmsDeliveryJob, event_type: string, payload: Record<string, any>) => {
    const item: QueuedOfflineAction = {
      client_event_uuid: `OFF-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      driver: selectedDriverId || job.assigned_driver || drivers[0]?.id || 1,
      job: job.id,
      job_number: job.job_number,
      event_type,
      payload,
      occurred_at_utc: new Date().toISOString(),
    };
    persistQueue([...offlineQueue, item]);
    setNotice(`Queued offline action ${event_type} for ${job.job_number}. Tap "Sync Queue" when online.`);
  };

  const handleArrival = async (job: DmsDeliveryJob) => {
    setError(null);
    setNotice(null);
    if (offlineMode) {
      queueOrRunOffline(job, 'STOP_ARRIVED', { lat: job.latitude, lng: job.longitude });
      return;
    }
    try {
      await dmsApi.recordArrival(job.id, { latitude: String(job.latitude), longitude: String(job.longitude) });
      setNotice(`Arrived at stop ${job.job_number}.`);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Arrival update failed.');
    }
  };

  const handleIssueOtp = async (job: DmsDeliveryJob) => {
    setError(null);
    try {
      const res = await dmsEnterpriseApi.issueOtp(job.id);
      setOtpDemoPreview(res.otp_preview_for_demo);
      setNotice(`Demo OTP generated (Simulated SMS): ${res.otp_preview_for_demo}`);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to issue OTP.');
    }
  };

  const handleCompletePod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeJob) return;
    setError(null);
    setNotice(null);
    if (offlineMode) {
      queueOrRunOffline(activeJob, 'POD_CAPTURED', {
        recipient_name: recipientName || activeJob.consignee_name,
        signature_svg: signatureText,
        photo_url: photoUrl,
      });
      return;
    }
    try {
      const res = await dmsEnterpriseApi.verifyPodWithPolicy({
        job: activeJob.id,
        recipient_name: recipientName || activeJob.consignee_name,
        signature_svg: signatureText,
        photo_url: photoUrl,
        otp_code: otpCode,
      });
      setNotice(`Verified & closed ${activeJob.job_number} -> ePOD ${res.pod_number}`);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'POD blocked by evidence policy (exception logged).');
    }
  };

  const handleFailedAttempt = async () => {
    if (!activeJob) return;
    setError(null);
    setNotice(null);
    if (offlineMode) {
      queueOrRunOffline(activeJob, 'FAILED_ATTEMPT', { reason_code: failReason, notes: failNotes || 'No access at gate' });
      return;
    }
    try {
      await dmsApi.recordFailedAttempt(activeJob.id, {
        reason_code: failReason,
        attempt_notes: failNotes || 'Attempt recorded via driver mobile console',
        next_action: 'REATTEMPT_NEXT_DAY',
      });
      setNotice(`Failed delivery logged for ${activeJob.job_number} (${failReason}).`);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to record attempt.');
    }
  };

  const handleSyncOfflineQueue = async () => {
    if (offlineQueue.length === 0) return;
    setError(null);
    setNotice(null);
    let synced = 0;
    const remaining: QueuedOfflineAction[] = [];
    for (const item of offlineQueue) {
      try {
        await dmsEnterpriseApi.syncOfflineEvent({
          driver: item.driver,
          job: item.job,
          client_event_uuid: item.client_event_uuid,
          event_type: item.event_type,
          payload: item.payload,
          occurred_at_utc: item.occurred_at_utc,
        });
        synced += 1;
      } catch {
        remaining.push(item);
      }
    }
    persistQueue(remaining);
    setNotice(`Offline sync completed: ${synced} reconciled idempotently, ${remaining.length} remaining.`);
    await loadData();
  };

  const handleBarcodeMatch = () => {
    const q = scanInput.trim().toLowerCase();
    if (!q) return;
    const matched = jobs.find((j) => j.job_number.toLowerCase().includes(q) || j.order_reference.toLowerCase().includes(q));
    if (matched) {
      setActiveJob(matched);
      setRecipientName(matched.consignee_name);
      setNotice(`Scanned parcel matched ${matched.job_number}.`);
    } else {
      setError(`No job matching scanned code "${scanInput}".`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '1080px', margin: '0 auto' }}>
      {/* Mobile Header & Offline / GPS Freshness Bar */}
      <div className="dms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Smartphone size={22} color="#123456" />
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#123456' }}>Driver &amp; Courier Mobile Execution</h2>
            <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
              <span className="dms-badge dms-badge-warning">GPS: SIMULATED FEED</span>
              <span className={`dms-badge ${offlineMode ? 'dms-badge-danger' : 'dms-badge-success'}`}>
                {offlineMode ? 'OFFLINE QUEUE MODE' : 'ONLINE'}
              </span>
              <span className="dms-badge dms-badge-info">Offline Queue: {offlineQueue.length}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            aria-label="Active Driver Profile"
            value={selectedDriverId}
            onChange={(e) => setSelectedDriverId(Number(e.target.value))}
            style={{ minHeight: '42px', padding: '6px 10px', borderRadius: '8px', border: '1px solid #D9E1E8' }}
          >
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>{d.name} ({d.driver_code})</option>
            ))}
          </select>

          <button
            type="button"
            className={`dms-btn ${offlineMode ? 'dms-btn-danger' : ''}`}
            style={{ minHeight: '42px' }}
            onClick={() => setOfflineMode((m) => !m)}
          >
            <CloudOff size={15} /> {offlineMode ? 'Go Online' : 'Simulate Offline'}
          </button>

          <button
            type="button"
            className="dms-btn dms-btn-teal"
            style={{ minHeight: '42px' }}
            disabled={offlineMode || offlineQueue.length === 0}
            onClick={handleSyncOfflineQueue}
          >
            <UploadCloud size={15} /> Sync Queue ({offlineQueue.length})
          </button>

          <button type="button" className="dms-btn" style={{ minHeight: '42px' }} onClick={loadData}>
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {error && (
        <div className="dms-card" role="alert" style={{ background: '#FDECEB', borderColor: '#F2B5B0', color: '#A62B20', fontWeight: 600 }}>
          <AlertTriangle size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
          {error}
        </div>
      )}
      {notice && (
        <div className="dms-card" style={{ background: '#E8F5EC', borderColor: '#B7DEC3', color: '#16803C', fontWeight: 600 }}>
          <CheckCircle2 size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
          {notice}
        </div>
      )}

      {/* Barcode / Parcel Scan Quick Lookup */}
      <div className="dms-card" style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
        <QrCode size={18} color="#2563EB" />
        <input
          type="text"
          value={scanInput}
          onChange={(e) => setScanInput(e.target.value)}
          placeholder="Scan parcel barcode / job # (e.g. DMS-2026)"
          style={{ flex: 1, minWidth: '220px', minHeight: '44px', padding: '8px 12px', borderRadius: '8px', border: '1px solid #D9E1E8' }}
        />
        <button type="button" className="dms-btn dms-btn-primary" style={{ minHeight: '44px' }} onClick={handleBarcodeMatch}>
          Match Scan
        </button>
      </div>

      {loading ? (
        <div className="dms-card">Loading driver mobile route manifest...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '16px' }}>
          {/* Left: Touch-first Stop Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {jobs.length === 0 ? (
              <div className="dms-card">No assigned stops in current scope.</div>
            ) : jobs.map((job, idx) => {
              const selected = activeJob?.id === job.id;
              return (
                <div
                  key={job.id}
                  onClick={() => { setActiveJob(job); setRecipientName(job.consignee_name); }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setActiveJob(job)}
                  className="dms-card"
                  style={{
                    cursor: 'pointer',
                    borderColor: selected ? '#2563EB' : '#D9E1E8',
                    borderWidth: selected ? '2px' : '1px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 800, color: '#123456' }}>Stop #{idx + 1} • {job.job_number}</span>
                    <span className="dms-badge dms-badge-info">{job.status}</span>
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600 }}>{job.consignee_name}</div>
                  <div style={{ fontSize: '12px', color: '#5B6B7A', marginTop: '2px' }}>
                    <MapPin size={12} style={{ verticalAlign: 'middle' }} /> {job.delivery_address}, {job.city} {job.postal_code}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="dms-btn"
                      style={{ minHeight: '42px', flex: 1, justifyContent: 'center' }}
                      onClick={(e) => { e.stopPropagation(); handleArrival(job); }}
                    >
                      <Navigation size={14} /> Arrive Stop
                    </button>
                    {job.is_cod && (
                      <span className="dms-badge dms-badge-warning" style={{ padding: '6px 10px' }}>COD €{job.cod_amount}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Active Stop POD & Failed Attempt Actions */}
          {activeJob && (
            <div className="dms-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ borderBottom: '1px solid #D9E1E8', paddingBottom: '10px' }}>
                <div style={{ fontSize: '16px', fontWeight: 800, color: '#123456' }}>
                  Execute Stop: {activeJob.job_number}
                </div>
                <div style={{ fontSize: '12px', color: '#5B6B7A' }}>
                  {activeJob.consignee_name} • {activeJob.service_name || 'Standard Delivery'}
                </div>
              </div>

              <form onSubmit={handleCompletePod} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontWeight: 700, fontSize: '13px', color: '#16803C', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={15} /> Policy-Gated ePOD Capture
                </div>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Recipient Full Name"
                  style={{ minHeight: '44px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #D9E1E8' }}
                />
                <input
                  type="text"
                  value={signatureText}
                  onChange={(e) => setSignatureText(e.target.value)}
                  placeholder="Signature SVG / Capture Ref"
                  style={{ minHeight: '44px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #D9E1E8' }}
                />
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    value={photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                    placeholder="Photo Evidence URL"
                    style={{ flex: 1, minHeight: '44px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #D9E1E8' }}
                  />
                  <span className="dms-btn" style={{ minHeight: '44px' }} title="Camera evidence tag"><Camera size={16} /></span>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder={otpDemoPreview ? `OTP (Demo: ${otpDemoPreview})` : 'OTP Code (if required by service)'}
                    style={{ flex: 1, minHeight: '44px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #D9E1E8' }}
                  />
                  <button type="button" className="dms-btn" style={{ minHeight: '44px' }} onClick={() => handleIssueOtp(activeJob)}>
                    Send OTP
                  </button>
                </div>
                <button type="submit" className="dms-btn dms-btn-teal" style={{ minHeight: '46px', justifyContent: 'center', fontSize: '14px' }}>
                  Verify Policy &amp; Deliver
                </button>
              </form>

              <div style={{ borderTop: '1px solid #D9E1E8', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontWeight: 700, fontSize: '13px', color: '#C0392B' }}>Record Failed Delivery Attempt</div>
                <select
                  value={failReason}
                  onChange={(e) => setFailReason(e.target.value)}
                  style={{ minHeight: '42px', padding: '6px 10px', borderRadius: '8px', border: '1px solid #D9E1E8' }}
                >
                  <option value="RECIPIENT_UNAVAILABLE">Recipient Unavailable</option>
                  <option value="ADDRESS_NOT_FOUND">Address Issue / No Access</option>
                  <option value="REFUSED_CONSIGNMENT">Consignment Refused</option>
                  <option value="DAMAGED_IN_TRANSIT">Parcel Damaged</option>
                </select>
                <input
                  type="text"
                  value={failNotes}
                  onChange={(e) => setFailNotes(e.target.value)}
                  placeholder="Driver note & next step..."
                  style={{ minHeight: '42px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #D9E1E8' }}
                />
                <button type="button" className="dms-btn dms-btn-danger" style={{ minHeight: '44px', justifyContent: 'center' }} onClick={handleFailedAttempt}>
                  Log Failed Attempt
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

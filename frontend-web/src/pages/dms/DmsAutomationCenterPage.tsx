import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  CheckCircle2,
  Cpu,
  Hand,
  Play,
  RefreshCw,
  Save,
  Send,
  Sliders,
  Zap,
} from 'lucide-react';
import { dmsApi } from './dms_api';
import {
  DmsAutomationPolicy,
  DmsAutomationRunLog,
  DmsExecutionMode,
  DmsNotificationEvent,
} from './dms_types';
import { DmsStatusBadge } from './DmsStatusBadge';

const STAGE_FIELDS: Array<{ key: keyof DmsAutomationPolicy; label: string; desc: string }> = [
  { key: 'intake_mode', label: '1. Order Intake (OMS/WMS/EDI/CSV)', desc: 'Manual queue conversion vs automated ingestion & job creation' },
  { key: 'validation_mode', label: '2. Address Validation & Geocoding', desc: 'Manual work-queue override vs automated postal/duplicate checks' },
  { key: 'serviceability_mode', label: '3. Serviceability & Coverage', desc: 'Manual hub/zone override vs automated postal prefix & weight checks' },
  { key: 'slot_allocation_mode', label: '4. Delivery Slots & Appointments', desc: 'Manual slot picker vs automated capacity & blackout allocation' },
  { key: 'planning_mode', label: '5. Route Wave Planning', desc: 'Manual wave builder vs automated clustering by hub, zone & priority' },
  { key: 'assignment_mode', label: '6. Driver / Vehicle / Carrier Assignment', desc: 'Manual driver selection vs automated ELD, cold-chain & load check' },
  { key: 'dispatch_mode', label: '7. Hub Loading, Manifest & Dispatch', desc: 'Manual gate-out checklist vs automated ready-wave dispatch' },
  { key: 'pod_and_events_mode', label: '8. Delivery Events & ePOD Rules', desc: 'Manual operator milestone entry vs automated sync/trigger' },
  { key: 'exceptions_mode', label: '9. Exceptions & SLA Monitoring', desc: 'Manual case creation vs automated SLA breach & mismatch scanner' },
  { key: 'returns_mode', label: '10. Reverse Logistics & RMA Returns', desc: 'Manual RMA scheduling vs automated reverse pickup progression' },
  { key: 'cod_mode', label: '11. Cash on Delivery (COD) Reconciliation', desc: 'Manual bank deposit match vs automated reconciliation & discrepancy scan' },
  { key: 'charges_mode', label: '12. Tariff & Accessorial Charges', desc: 'Manual tariff entry vs automated base, fuel, remote & COD fee calc' },
  { key: 'notifications_mode', label: '13. Customer & Partner Notifications', desc: 'Manual message trigger vs automated event-driven Email/SMS/Push' },
];

const PIPELINE_STAGES = [
  { id: 'FULL_PIPELINE', label: 'Full End-to-End Pipeline' },
  { id: 'INTAKE', label: 'Process Intake Queue' },
  { id: 'VALIDATE', label: 'Validate Pending Addresses' },
  { id: 'SERVICEABILITY', label: 'Check Serviceability' },
  { id: 'SLOTS', label: 'Allocate Delivery Slots' },
  { id: 'PLAN_WAVES', label: 'Auto-Plan Route Waves' },
  { id: 'ASSIGN', label: 'Auto-Assign Drivers / Carriers' },
  { id: 'HUB_SORTATION', label: 'Advance Hub Sortation Scans' },
  { id: 'DISPATCH', label: 'Auto-Dispatch Ready Waves' },
  { id: 'CHARGES', label: 'Calculate Missing Charges' },
  { id: 'EXCEPTIONS', label: 'Scan SLA & COD Exceptions' },
  { id: 'COD_RECONCILE', label: 'Auto-Reconcile COD' },
  { id: 'RETURNS', label: 'Auto-Progress RMA Returns' },
];

export const DmsAutomationCenterPage: React.FC = () => {
  const [policy, setPolicy] = useState<DmsAutomationPolicy | null>(null);
  const [runs, setRuns] = useState<DmsAutomationRunLog[]>([]);
  const [notifications, setNotifications] = useState<DmsNotificationEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningStage, setRunningStage] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<any>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'policy' | 'runner' | 'notifications' | 'logs'>('policy');

  const [manualNotif, setManualNotif] = useState({
    channel: 'EMAIL',
    language: 'en',
    recipient: 'customer@example.com',
    event_trigger: 'MANUAL_DISPATCH_ALERT',
    subject: 'Delivery Window Update',
    message_body: 'Your GlobSuite consignment is scheduled for delivery today.',
  });

  const flash = (type: 'success' | 'error', msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 5000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pol, runList, notifList] = await Promise.all([
        dmsApi.getAutomationPolicy(),
        dmsApi.getAutomationRuns(),
        dmsApi.getNotifications(),
      ]);
      setPolicy(pol);
      setRuns(Array.isArray(runList) ? runList : []);
      setNotifications(Array.isArray(notifList) ? notifList : []);
    } catch (err: any) {
      flash('error', err?.response?.data?.detail || 'Failed to load DMS automation settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const applyPreset = (mode: DmsExecutionMode) => {
    if (!policy) return;
    const next = { ...policy };
    STAGE_FIELDS.forEach((f) => {
      (next as any)[f.key] = mode;
    });
    setPolicy(next);
  };

  const handleSavePolicy = async () => {
    if (!policy) return;
    setSaving(true);
    try {
      const updated = await dmsApi.updateAutomationPolicy(policy);
      setPolicy(updated);
      flash('success', 'DMS Manual / Automated workflow policy saved.');
      await loadAll();
    } catch (err: any) {
      flash('error', err?.response?.data?.detail || 'Failed to save policy.');
    } finally {
      setSaving(false);
    }
  };

  const handleRunStage = async (stage: string, dryRun = false) => {
    setRunningStage(stage);
    try {
      const res = await dmsApi.runAutomation(stage, dryRun);
      setLastResult(res);
      flash('success', `${dryRun ? 'Dry-run preview' : 'Execution'} completed for ${stage}.`);
      if (!dryRun) await loadAll();
    } catch (err: any) {
      flash('error', err?.response?.data?.detail || `Failed running ${stage}.`);
    } finally {
      setRunningStage(null);
    }
  };

  const handleSendManualNotif = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await dmsApi.sendManualNotification(manualNotif);
      flash('success', `Manual ${manualNotif.channel} notification sent to ${manualNotif.recipient}.`);
      await loadAll();
    } catch (err: any) {
      flash('error', err?.response?.data?.detail || 'Failed to send notification.');
    }
  };

  if (loading || !policy) {
    return <div className="dms-card">Loading DMS Automation &amp; Manual Workflow Center...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {notice && (
        <div
          className="dms-card"
          style={{
            borderColor: notice.type === 'success' ? '#A7F3D0' : '#FECACA',
            background: notice.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            color: notice.type === 'success' ? '#16803C' : '#C0392B',
            fontWeight: 600,
          }}
        >
          {notice.msg}
        </div>
      )}

      {/* Header */}
      <div className="dms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', background: '#123456', color: '#FFFFFF' }}>
            <Sliders size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: '19px', fontWeight: 800, margin: 0 }}>DMS Manual &amp; Automated Workflow Center</h1>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="dms-btn" onClick={() => handleRunStage('FULL_PIPELINE', true)} disabled={!!runningStage}>
            <Activity size={14} /> Preview Pipeline
          </button>
          <button className="dms-btn dms-btn-primary" onClick={() => handleRunStage('FULL_PIPELINE', false)} disabled={!!runningStage}>
            <Zap size={14} /> {runningStage === 'FULL_PIPELINE' ? 'Running...' : 'Auto-Run Full Pipeline'}
          </button>
        </div>
      </div>

      {/* Tab Bar */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'policy', label: '1. Manual / Auto Policy Matrix', icon: Sliders },
          { id: 'runner', label: '2. Stage Automation Runners', icon: Play },
          { id: 'notifications', label: `3. Notifications (${notifications.length})`, icon: Bell },
          { id: 'logs', label: `4. Execution Audit Log (${runs.length})`, icon: Activity },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`dms-btn ${activeTab === t.id ? 'dms-btn-primary' : ''}`}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {lastResult && (
        <div className="dms-card" style={{ background: '#F8FAFC', borderColor: '#B5D5F2' }}>
          <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#123456', marginBottom: '6px' }}>
            Last Execution Result ({lastResult.stage} {lastResult.dry_run ? '— Dry Run' : ''})
          </div>
          <pre style={{ margin: 0, fontSize: '11.5px', overflowX: 'auto', color: '#172B4D' }}>
            {JSON.stringify(lastResult.result, null, 2)}
          </pre>
        </div>
      )}

      {activeTab === 'policy' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="dms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#5B6B7A' }}>Quick Presets:</span>
              <button className="dms-btn" onClick={() => applyPreset('MANUAL')}>
                <Hand size={14} /> Set All Manual
              </button>
              <button className="dms-btn" onClick={() => applyPreset('HYBRID')}>
                <RefreshCw size={14} /> Set All Hybrid
              </button>
              <button className="dms-btn dms-btn-teal" onClick={() => applyPreset('AUTOMATED')}>
                <Cpu size={14} /> Set All Automated
              </button>
            </div>
            <button className="dms-btn dms-btn-primary" onClick={handleSavePolicy} disabled={saving}>
              <Save size={14} /> {saving ? 'Saving...' : 'Save Workflow Policy'}
            </button>
          </div>

          <div className="dms-table-wrap">
            <table className="dms-table">
              <thead>
                <tr>
                  <th>Workflow Stage</th>
                  <th>Description</th>
                  <th>Execution Mode</th>
                </tr>
              </thead>
              <tbody>
                {STAGE_FIELDS.map((st) => {
                  const val = policy[st.key] as DmsExecutionMode;
                  return (
                    <tr key={st.key}>
                      <td><strong>{st.label}</strong></td>
                      <td style={{ color: '#5B6B7A' }}>{st.desc}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {(['MANUAL', 'HYBRID', 'AUTOMATED'] as DmsExecutionMode[]).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setPolicy({ ...policy, [st.key]: m })}
                              className={`dms-btn ${val === m ? 'dms-btn-primary' : ''}`}
                              style={{ padding: '4px 10px', fontSize: '11.5px' }}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="dms-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
            {[
              { key: 'auto_convert_valid_intake', label: 'Auto-convert valid intake items to jobs' },
              { key: 'auto_calculate_charges', label: 'Auto-calculate delivery tariff & surcharges' },
              { key: 'auto_create_sla_exceptions', label: 'Auto-create exceptions on SLA breach / mismatch' },
              { key: 'auto_reattempt_on_failure', label: 'Auto-reschedule failed attempts (up to max)' },
            ].map((chk) => (
              <label key={chk.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={Boolean((policy as any)[chk.key])}
                  onChange={(e) => setPolicy({ ...policy, [chk.key]: e.target.checked })}
                />
                {chk.label}
              </label>
            ))}
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Max Delivery Attempts Before Return</label>
              <input
                type="number"
                min={1}
                max={10}
                value={policy.max_delivery_attempts}
                onChange={(e) => setPolicy({ ...policy, max_delivery_attempts: Number(e.target.value) || 3 })}
                style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #D9E1E8', width: '100%' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Max Stops Per Auto-Planned Wave</label>
              <input
                type="number"
                min={1}
                max={200}
                value={policy.max_stops_per_wave}
                onChange={(e) => setPolicy({ ...policy, max_stops_per_wave: Number(e.target.value) || 25 })}
                style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #D9E1E8', width: '100%' }}
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'runner' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
          {PIPELINE_STAGES.map((st) => (
            <div key={st.id} className="dms-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '10px' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '14px' }}>{st.label}</div>
                <div style={{ fontSize: '11.5px', color: '#5B6B7A', marginTop: '2px' }}>Stage Key: {st.id}</div>
              </div>
              <button
                className="dms-btn dms-btn-primary"
                onClick={() => handleRunStage(st.id, false)}
                disabled={!!runningStage}
              >
                <Zap size={14} /> {runningStage === st.id ? 'Running...' : 'Run Automated Step'}
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <form onSubmit={handleSendManualNotif} className="dms-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', alignItems: 'end' }}>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 600 }}>Channel</label>
              <select
                value={manualNotif.channel}
                onChange={(e) => setManualNotif({ ...manualNotif, channel: e.target.value })}
                style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              >
                <option value="EMAIL">Email</option>
                <option value="SMS">SMS</option>
                <option value="PUSH">Mobile Push</option>
                <option value="WHATSAPP">WhatsApp</option>
                <option value="WEBHOOK">Webhook</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 600 }}>Language</label>
              <select
                value={manualNotif.language}
                onChange={(e) => setManualNotif({ ...manualNotif, language: e.target.value })}
                style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              >
                <option value="en">English (en)</option>
                <option value="de">Deutsch (de)</option>
                <option value="fr">Français (fr)</option>
                <option value="es">Español (es)</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 600 }}>Recipient</label>
              <input
                required
                value={manualNotif.recipient}
                onChange={(e) => setManualNotif({ ...manualNotif, recipient: e.target.value })}
                style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 600 }}>Subject</label>
              <input
                required
                value={manualNotif.subject}
                onChange={(e) => setManualNotif({ ...manualNotif, subject: e.target.value })}
                style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ fontSize: '11.5px', fontWeight: 600 }}>Message Body</label>
              <input
                required
                value={manualNotif.message_body}
                onChange={(e) => setManualNotif({ ...manualNotif, message_body: e.target.value })}
                style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
            </div>
            <button type="submit" className="dms-btn dms-btn-primary">
              <Send size={14} /> Send Manual Notification
            </button>
          </form>

          <div className="dms-table-wrap">
            <table className="dms-table">
              <thead>
                <tr>
                  <th>Trigger / Mode</th>
                  <th>Channel / Lang</th>
                  <th>Recipient</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map((n) => (
                  <tr key={n.id}>
                    <td>
                      <strong>{n.event_trigger}</strong>
                      <div style={{ fontSize: '11px', color: '#5B6B7A' }}>{n.execution_mode}</div>
                    </td>
                    <td>{n.channel} ({n.language})</td>
                    <td>{n.recipient}</td>
                    <td>{n.subject}</td>
                    <td><DmsStatusBadge status={n.status} /></td>
                    <td>
                      <button
                        className="dms-btn"
                        style={{ padding: '4px 8px', fontSize: '11.5px' }}
                        onClick={async () => {
                          await dmsApi.retryNotification(n.id);
                          loadAll();
                        }}
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ))}
                {notifications.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: '18px', color: '#5B6B7A' }}>No notification events logged yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="dms-table-wrap">
          <table className="dms-table">
            <thead>
              <tr>
                <th>Stage</th>
                <th>Mode</th>
                <th>Summary</th>
                <th>Affected</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.stage}</strong></td>
                  <td><DmsStatusBadge status={r.execution_mode === 'AUTOMATED' ? 'OK' : 'PENDING'} /></td>
                  <td>{r.summary}</td>
                  <td>{r.affected_count}</td>
                  <td>{new Date(r.created_at).toLocaleString()}</td>
                </tr>
              ))}
              {runs.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '18px', color: '#5B6B7A' }}>No workflow runs recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

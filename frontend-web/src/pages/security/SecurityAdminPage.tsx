import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  FileLock2,
  HardDriveDownload,
  History,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import { securityApi } from './security_api';

type SecuritySection =
  | 'overview'
  | 'users'
  | 'roles'
  | 'permissions'
  | 'mfa'
  | 'login-history'
  | 'sessions'
  | 'failed-logins'
  | 'audit-logs'
  | 'suspicious'
  | 'api-security'
  | 'file-security'
  | 'database'
  | 'config'
  | 'backups';

const SECTIONS: { key: SecuritySection; label: string; icon: any }[] = [
  { key: 'overview', label: '1. Security Overview', icon: ShieldCheck },
  { key: 'users', label: '2. User Management', icon: Users },
  { key: 'roles', label: '3. Role Management', icon: ShieldAlert },
  { key: 'permissions', label: '4. Permission & Scopes', icon: Lock },
  { key: 'mfa', label: '5. MFA Configuration', icon: KeyRound },
  { key: 'login-history', label: '6. Login History', icon: History },
  { key: 'sessions', label: '7. Active Sessions', icon: LogOut },
  { key: 'failed-logins', label: '8. Failed Logins', icon: AlertTriangle },
  { key: 'audit-logs', label: '9. Audit Logs', icon: Activity },
  { key: 'suspicious', label: '10. Suspicious Activity', icon: ShieldAlert },
  { key: 'api-security', label: '11. API Security', icon: Activity },
  { key: 'file-security', label: '12. File Security', icon: FileLock2 },
  { key: 'database', label: '13. Database Status', icon: Database },
  { key: 'config', label: '14. Security Config', icon: Settings },
  { key: 'backups', label: '15. Backup & Recovery', icon: HardDriveDownload },
];

export const SecurityAdminPage: React.FC = () => {
  const [section, setSection] = useState<SecuritySection>('overview');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [permissionsList, setPermissionsList] = useState<any[]>([]);
  const [scopes, setScopes] = useState<any[]>([]);
  const [loginEvents, setLoginEvents] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [apiLogs, setApiLogs] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [fileAccessLogs, setFileAccessLogs] = useState<any[]>([]);
  const [policy, setPolicy] = useState<any>(null);
  const [backups, setBackups] = useState<any[]>([]);

  const [mfaSetup, setMfaSetup] = useState<{ secret: string; provisioning_uri: string } | null>(null);
  const [mfaVerifyCode, setMfaVerifyCode] = useState('');
  const [scopeForm, setScopeForm] = useState({
    user: '',
    role_name: 'Branch Manager',
    branch_ref: 'HQ-BRANCH',
    warehouse_ref: 'WH-01',
    department_ref: 'OPS',
    can_read: true,
    can_create: true,
    can_update: true,
    can_delete: false,
    can_export: true,
    can_approve: false,
  });

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, u, r, p, sc, lh, ss, al, apiA, fl, flLogs, cfg, bkp] = await Promise.all([
        securityApi.getOverview(),
        securityApi.getUsers(),
        securityApi.getRoles(),
        securityApi.getPermissions(),
        securityApi.getScopes(),
        securityApi.getLoginHistory(),
        securityApi.getSessions(),
        securityApi.getAuditLogs(),
        securityApi.getApiActivity(),
        securityApi.getFiles(),
        securityApi.getFileAccessLogs(),
        securityApi.getPolicyConfig(),
        securityApi.getBackups(),
      ]);
      setOverview(ov);
      setUsers(u);
      setRoles(r);
      setPermissionsList(p);
      setScopes(sc);
      setLoginEvents(lh);
      setSessions(ss);
      setAuditLogs(al);
      setApiLogs(apiA);
      setFiles(fl);
      setFileAccessLogs(flLogs);
      setPolicy(cfg);
      setBackups(bkp);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.response?.data?.message || 'Unable to load Security Administration telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('module_name', 'SECURITY_VAULT');
    try {
      const uploaded = await securityApi.uploadFile(fd);
      setNotice(`Encrypted & verified file "${uploaded.original_filename}" (SHA-256: ${uploaded.sha256_checksum.slice(0, 14)}...)`);
      await loadAll();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Upload blocked by extension/MIME/size validator.');
    }
  };

  const handleSignedDownload = async (fileId: number) => {
    setError(null);
    try {
      const res = await securityApi.issueSignedUrl(fileId);
      setNotice(`Signed URL issued (TTL ${res.expires_in_seconds}s). Access audited.`);
      window.open(`http://127.0.0.1:8000${res.download_path}`, '_blank', 'noopener');
      await loadAll();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Unable to issue signed download link.');
    }
  };

  const filterMatch = (val: any) =>
    !search.trim() || JSON.stringify(val).toLowerCase().includes(search.toLowerCase());

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="gs-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#12304A' }}>
            GlobSuite Enterprise Security Administration
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            type="text"
            className="gs-input"
            placeholder="Filter records..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '210px' }}
          />
          <button type="button" className="gs-btn-secondary" onClick={loadAll}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="gs-card" role="alert" style={{ background: '#FCEAEA', borderColor: '#F2B5B0', color: '#C44545', fontWeight: 600 }}>
          {error}
        </div>
      )}
      {notice && (
        <div className="gs-card" style={{ background: '#E9F5EE', borderColor: '#B7DEC3', color: '#23845B', fontWeight: 600 }}>
          <CheckCircle2 size={15} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
          {notice}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '16px', alignItems: 'start' }}>
        {/* Left 15-Section Menu */}
        <div className="gs-card" style={{ padding: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const active = section === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => setSection(s.key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: 'none',
                  textAlign: 'left',
                  fontSize: '12.5px',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  backgroundColor: active ? '#12304A' : 'transparent',
                  color: active ? '#FFFFFF' : 'var(--gs-text-primary)',
                }}
              >
                <Icon size={14} />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Workspace Content */}
        <div className="gs-card" style={{ minHeight: '420px', overflowX: 'auto' }}>
          {loading ? (
            <div>Loading live security telemetry...</div>
          ) : section === 'overview' && overview ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              {Object.entries(overview.metrics).map(([k, v]) => (
                <div key={k} style={{ padding: '14px', borderRadius: '10px', border: '1px solid var(--gs-border)', background: 'var(--gs-hover-bg)' }}>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--gs-text-secondary)', fontWeight: 700 }}>
                    {k.replace(/_/g, ' ')}
                  </div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#12304A', marginTop: '4px' }}>{String(v)}</div>
                </div>
              ))}
            </div>
          ) : section === 'users' ? (
            <table className="gs-table">
              <thead>
                <tr><th>Email</th><th>Company</th><th>Role</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {users.filter(filterMatch).map((u) => (
                  <tr key={u.id}>
                    <td>{u.email}</td>
                    <td>{u.company_name}</td>
                    <td>{u.is_platform_admin ? 'Platform Super Admin' : u.company_role}</td>
                    <td>{u.is_active ? 'Active' : 'Suspended'}</td>
                    <td style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="gs-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '11.5px' }}
                        onClick={async () => {
                          await securityApi.toggleUserLockState(u.id, u.is_active ? 'suspend' : 'unlock');
                          setNotice(`Updated account state for ${u.email}`);
                          await loadAll();
                        }}
                      >
                        {u.is_active ? 'Suspend' : 'Unlock / Activate'}
                      </button>
                      <button
                        type="button"
                        className="gs-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '11.5px' }}
                        onClick={async () => {
                          await securityApi.revokeAllSessions(u.id);
                          setNotice(`Revoked all active sessions for ${u.email}`);
                          await loadAll();
                        }}
                      >
                        Force Logout
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : section === 'roles' ? (
            <table className="gs-table">
              <thead><tr><th>Code</th><th>Role Name</th><th>System</th><th>Company</th></tr></thead>
              <tbody>
                {roles.filter(filterMatch).map((r) => (
                  <tr key={r.id}><td><code>{r.code}</code></td><td>{r.name}</td><td>{r.is_system ? 'Yes' : 'Custom'}</td><td>{r.company_name || 'Global'}</td></tr>
                ))}
              </tbody>
            </table>
          ) : section === 'permissions' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await securityApi.createScope({ ...scopeForm, user: Number(scopeForm.user) });
                  setNotice('Assigned granular Branch/Warehouse/Department scope.');
                  await loadAll();
                }}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px', alignItems: 'end' }}
              >
                <select required value={scopeForm.user} onChange={(e) => setScopeForm({ ...scopeForm, user: e.target.value })} className="gs-input">
                  <option value="">Select user...</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.email}</option>)}
                </select>
                <input className="gs-input" value={scopeForm.role_name} onChange={(e) => setScopeForm({ ...scopeForm, role_name: e.target.value })} placeholder="Role Label" />
                <input className="gs-input" value={scopeForm.branch_ref} onChange={(e) => setScopeForm({ ...scopeForm, branch_ref: e.target.value })} placeholder="Branch" />
                <input className="gs-input" value={scopeForm.warehouse_ref} onChange={(e) => setScopeForm({ ...scopeForm, warehouse_ref: e.target.value })} placeholder="Warehouse" />
                <input className="gs-input" value={scopeForm.department_ref} onChange={(e) => setScopeForm({ ...scopeForm, department_ref: e.target.value })} placeholder="Department" />
                <button type="submit" className="gs-btn-primary">Grant Scope</button>
              </form>
              <table className="gs-table">
                <thead><tr><th>User</th><th>Role</th><th>Branch / WH / Dept</th><th>CRUD &amp; Actions</th></tr></thead>
                <tbody>
                  {scopes.filter(filterMatch).map((s) => (
                    <tr key={s.id}>
                      <td>{s.user_email}</td><td>{s.role_name}</td><td>{s.branch_ref} / {s.warehouse_ref} / {s.department_ref}</td>
                      <td>{[s.can_read && 'R', s.can_create && 'C', s.can_update && 'U', s.can_delete && 'D', s.can_export && 'Export', s.can_approve && 'Approve'].filter(Boolean).join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>Catalog permissions registered: {permissionsList.length}</div>
            </div>
          ) : section === 'mfa' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '520px' }}>
              <button
                type="button"
                className="gs-btn-primary"
                onClick={async () => {
                  const res = await securityApi.manageMfa({ action: 'setup' });
                  setMfaSetup(res);
                  setNotice('Generated RFC 6238 TOTP secret. Add it to your Authenticator app and enter the 6-digit code below.');
                }}
              >
                Generate New TOTP Secret
              </button>
              {mfaSetup && (
                <div style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--gs-border)', background: 'var(--gs-hover-bg)', fontSize: '12.5px' }}>
                  <div><strong>Secret Key:</strong> <code>{mfaSetup.secret}</code></div>
                  <div style={{ wordBreak: 'break-all', marginTop: '6px' }}><strong>URI:</strong> <code>{mfaSetup.provisioning_uri}</code></div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                    <input className="gs-input" maxLength={6} placeholder="Enter 6-digit TOTP" value={mfaVerifyCode} onChange={(e) => setMfaVerifyCode(e.target.value)} />
                    <button
                      type="button"
                      className="gs-btn-primary"
                      onClick={async () => {
                        const res = await securityApi.manageMfa({ action: 'enable', code: mfaVerifyCode });
                        setNotice(res.message);
                        await loadAll();
                      }}
                    >
                      Verify &amp; Activate
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (section === 'login-history' || section === 'failed-logins' || section === 'suspicious') ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <a href="http://127.0.0.1:8000/api/v1/security/login-history/export-csv/" target="_blank" rel="noreferrer" className="gs-btn-secondary" style={{ fontSize: '12px' }}>
                  Export CSV
                </a>
              </div>
              <table className="gs-table">
                <thead><tr><th>Timestamp</th><th>Identifier</th><th>Event</th><th>IP</th><th>Suspicious</th><th>Reason</th></tr></thead>
                <tbody>
                  {loginEvents
                    .filter((ev) => (section === 'failed-logins' ? !ev.success : section === 'suspicious' ? ev.is_suspicious : true))
                    .filter(filterMatch)
                    .map((ev) => (
                      <tr key={ev.id}>
                        <td>{new Date(ev.timestamp).toLocaleString()}</td>
                        <td>{ev.identifier_attempted}</td>
                        <td>{ev.event_type}</td>
                        <td>{ev.ip_address}</td>
                        <td>{ev.is_suspicious ? 'FLAGGED' : 'Normal'}</td>
                        <td>{ev.failure_reason || 'OK'}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ) : section === 'sessions' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="gs-btn-primary" style={{ backgroundColor: '#C44545' }} onClick={async () => { await securityApi.revokeAllSessions(); setNotice('Logged out all your devices.'); await loadAll(); }}>
                  Logout All My Devices
                </button>
              </div>
              <table className="gs-table">
                <thead><tr><th>User</th><th>IP</th><th>Created</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {sessions.filter(filterMatch).map((s) => (
                    <tr key={s.id}>
                      <td>{s.user_email}</td><td>{s.ip_address}</td><td>{new Date(s.created_at).toLocaleString()}</td>
                      <td>{s.is_revoked ? `Revoked (${s.revoked_reason})` : 'Active'}</td>
                      <td>
                        {!s.is_revoked && (
                          <button type="button" className="gs-btn-secondary" style={{ fontSize: '11.5px', padding: '4px 8px' }} onClick={async () => { await securityApi.revokeSession(s.id); await loadAll(); }}>
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : section === 'audit-logs' ? (
            <table className="gs-table">
              <thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Resource</th><th>IP</th></tr></thead>
              <tbody>
                {auditLogs.filter(filterMatch).map((a) => (
                  <tr key={a.id}><td>{new Date(a.timestamp).toLocaleString()}</td><td>{a.user_email || 'System'}</td><td>{a.action}</td><td>{a.resource_type}:{a.resource_id}</td><td>{a.ip_address || '-'}</td></tr>
                ))}
              </tbody>
            </table>
          ) : section === 'api-security' && overview ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <pre style={{ padding: '12px', borderRadius: '8px', background: '#0B1F33', color: '#E2E8F0', fontSize: '12px', overflowX: 'auto' }}>
                {JSON.stringify(overview.api_security, null, 2)}
              </pre>
              <table className="gs-table">
                <thead><tr><th>Method</th><th>Path</th><th>Status</th><th>IP</th><th>ms</th></tr></thead>
                <tbody>
                  {apiLogs.filter(filterMatch).map((l) => (
                    <tr key={l.id}><td>{l.method}</td><td><code>{l.path}</code></td><td>{l.status_code}</td><td>{l.ip_address}</td><td>{l.duration_ms}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : section === 'file-security' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <label className="gs-btn-primary" style={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
                <Upload size={14} /> Upload Private File (PDF/PNG/JPG/CSV/XML &lt; 10MB)
                <input type="file" hidden onChange={handleFileUpload} />
              </label>
              <table className="gs-table">
                <thead><tr><th>Filename</th><th>MIME</th><th>Size</th><th>AV Scan</th><th>Action</th></tr></thead>
                <tbody>
                  {files.filter(filterMatch).map((f) => (
                    <tr key={f.id}>
                      <td>{f.original_filename}</td><td>{f.content_type}</td><td>{f.size_bytes} B</td><td>{f.av_scan_status}</td>
                      <td>
                        <button type="button" className="gs-btn-secondary" style={{ fontSize: '11.5px', padding: '4px 10px' }} onClick={() => handleSignedDownload(f.id)}>
                          Issue Signed URL &amp; Download
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ fontSize: '12px', fontWeight: 700 }}>Recent File Access Logs ({fileAccessLogs.length})</div>
            </div>
          ) : section === 'database' && overview ? (
            <pre style={{ padding: '14px', borderRadius: '8px', background: '#0B1F33', color: '#E2E8F0', fontSize: '12.5px' }}>
              {JSON.stringify(overview.database_status, null, 2)}
            </pre>
          ) : section === 'config' && policy ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', alignItems: 'end' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700 }}>Min Password Length</label>
                <input type="number" className="gs-input" value={policy.min_password_length} onChange={(e) => setPolicy({ ...policy, min_password_length: Number(e.target.value) })} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700 }}>Max Failed Login Attempts</label>
                <input type="number" className="gs-input" value={policy.max_failed_login_attempts} onChange={(e) => setPolicy({ ...policy, max_failed_login_attempts: Number(e.target.value) })} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700 }}>Idle Timeout (Minutes)</label>
                <input type="number" className="gs-input" value={policy.session_idle_timeout_minutes} onChange={(e) => setPolicy({ ...policy, session_idle_timeout_minutes: Number(e.target.value) })} />
              </div>
              <button
                type="button"
                className="gs-btn-primary"
                onClick={async () => {
                  const updated = await securityApi.updatePolicyConfig(policy);
                  setPolicy(updated);
                  setNotice('Security policy configuration saved and audited.');
                }}
              >
                Save Security Policy
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button type="button" className="gs-btn-primary" style={{ alignSelf: 'flex-start' }} onClick={async () => { await securityApi.triggerBackupCheck(); setNotice('Database backup integrity check recorded.'); await loadAll(); }}>
                Run Backup &amp; Recovery Readiness Check
              </button>
              <table className="gs-table">
                <thead><tr><th>Backup Code</th><th>Type</th><th>Status</th><th>Checksum</th><th>Timestamp</th></tr></thead>
                <tbody>
                  {backups.filter(filterMatch).map((b) => (
                    <tr key={b.id}><td>{b.backup_code}</td><td>{b.backup_type}</td><td>{b.status}</td><td><code>{b.checksum_sha256.slice(0, 16)}...</code></td><td>{new Date(b.created_at).toLocaleString()}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

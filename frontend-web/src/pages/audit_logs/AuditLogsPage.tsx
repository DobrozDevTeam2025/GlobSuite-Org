import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import { FileText, Shield, Clock } from 'lucide-react';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/audit-logs/')
      .then(res => setLogs(res.data.results || res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading Platform Audit Logs...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div>
        <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
          Global Security & Compliance Audit Trail
        </h1>
      </div>

      <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="gs-table">
          <thead>
            <tr>
              <th>Timestamp (UTC)</th>
              <th>Action Executed</th>
              <th>Acting User</th>
              <th>Company</th>
              <th>Resource Type</th>
              <th>IP Address</th>
              <th>Changes Summary</th>
            </tr>
          </thead>
          <tbody>
            {logs.map(log => (
              <tr key={log.id}>
                <td style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                  {new Date(log.timestamp).toLocaleString()}
                </td>
                <td>
                  <span className="gs-badge gs-badge-info" style={{ fontFamily: 'monospace' }}>
                    {log.action}
                  </span>
                </td>
                <td style={{ fontWeight: 600 }}>{log.username || 'System Automation'}</td>
                <td>{log.company_name || 'GlobSuite HQ'}</td>
                <td><code>{log.resource_type}:{log.resource_id}</code></td>
                <td>{log.ip_address || 'Internal'}</td>
                <td style={{ fontSize: '12px', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {JSON.stringify(log.changes_snapshot || {})}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};


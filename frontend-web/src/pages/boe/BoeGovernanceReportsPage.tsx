import React, { useState } from 'react';
import { Activity, FileSpreadsheet, Globe, Scale, Shield, ShieldCheck } from 'lucide-react';
import { boeApi } from './boe_api';
import {
  BoeAmendment,
  BoeAuditCase,
  BoeDeclaration,
  BoeExchangeRate,
  BoeJurisdiction,
  BoeRefundClaim,
  BoeTariffReference,
} from './boe_types';
import { BoeStatusBadge } from './BoeStatusBadge';

interface Props {
  declarations: BoeDeclaration[];
  amendments: BoeAmendment[];
  refundClaims: BoeRefundClaim[];
  auditCases: BoeAuditCase[];
  jurisdictions: BoeJurisdiction[];
  tariffs: BoeTariffReference[];
  exchangeRates: BoeExchangeRate[];
  integrations: any[];
  auditLogs: any[];
  rbacCatalogue: any;
  myAccess: any;
  onRefresh: () => void;
  onMessage: (msg: string, isError?: boolean) => void;
}

export const BoeGovernanceReportsPage: React.FC<Props> = ({
  declarations,
  amendments,
  refundClaims,
  auditCases,
  jurisdictions,
  tariffs,
  exchangeRates,
  integrations,
  auditLogs,
  rbacCatalogue,
  myAccess,
  onRefresh,
  onMessage,
}) => {
  const [subTab, setSubTab] = useState<'AMENDMENTS' | 'MASTER' | 'INTEGRATIONS' | 'RBAC_AUDIT'>('AMENDMENTS');
  const [amdDeclId, setAmdDeclId] = useState<number>(declarations[0]?.id || 0);
  const [amdReason, setAmdReason] = useState('');
  const [amdFreight, setAmdFreight] = useState('650.00');

  const run = async (fn: () => Promise<any>, ok: string) => {
    try {
      await fn();
      onMessage(ok);
      onRefresh();
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'Operation failed.', true);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="boe-tabs" role="tablist">
        <button className={`boe-tab-btn ${subTab === 'AMENDMENTS' ? 'active' : ''}`} onClick={() => setSubTab('AMENDMENTS')}>
          <Scale size={14} /> Amendments, Refunds & PCA
        </button>
        <button className={`boe-tab-btn ${subTab === 'MASTER' ? 'active' : ''}`} onClick={() => setSubTab('MASTER')}>
          <Globe size={14} /> Jurisdictions, Tariffs & FX
        </button>
        <button className={`boe-tab-btn ${subTab === 'INTEGRATIONS' ? 'active' : ''}`} onClick={() => setSubTab('INTEGRATIONS')}>
          <Activity size={14} /> Integrations & Reports
        </button>
        <button className={`boe-tab-btn ${subTab === 'RBAC_AUDIT' ? 'active' : ''}`} onClick={() => setSubTab('RBAC_AUDIT')}>
          <ShieldCheck size={14} /> RBAC Matrix & Audit Log
        </button>
      </div>

      {subTab === 'AMENDMENTS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="boe-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A' }}>Amendments & Reassessment (Immutable History Preserved)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '8px', alignItems: 'end' }}>
              <div>
                <label className="boe-label">Declaration</label>
                <select className="boe-select" value={amdDeclId} onChange={(e) => setAmdDeclId(Number(e.target.value))}>
                  {declarations.map((d) => <option key={d.id} value={d.id}>{d.internal_boe_number}</option>)}
                </select>
              </div>
              <div>
                <label className="boe-label">Amendment Reason *</label>
                <input className="boe-input" value={amdReason} onChange={(e) => setAmdReason(e.target.value)} placeholder="Reason for amendment" />
              </div>
              <div>
                <label className="boe-label">Proposed Freight Amount</label>
                <input className="boe-input" value={amdFreight} onChange={(e) => setAmdFreight(e.target.value)} />
              </div>
              <button
                className="boe-btn-primary"
                onClick={() =>
                  run(
                    () =>
                      boeApi.createAmendment({
                        declaration: amdDeclId,
                        amendment_ref: `AMD-${Date.now().toString().slice(-6)}`,
                        reason: amdReason || 'Freight adjustment',
                        proposed_values: { freight_amount: amdFreight },
                      }),
                    'Amendment request submitted.'
                  )
                }
              >
                Request Amendment
              </button>
            </div>

            <div className="boe-table-wrap">
              <table className="boe-table">
                <thead>
                  <tr>
                    <th>Ref & BOE</th>
                    <th>Type & Reason</th>
                    <th>Original → Proposed</th>
                    <th>Status</th>
                    <th>Maker-Checker Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {amendments.map((a) => (
                    <tr key={a.id}>
                      <td><strong>{a.amendment_ref}</strong><div style={{ fontSize: '11px' }}>{a.boe_number}</div></td>
                      <td>{a.amendment_type}<div style={{ fontSize: '11.5px', opacity: 0.78 }}>{a.reason}</div></td>
                      <td style={{ fontSize: '11.5px' }}>{JSON.stringify(a.original_values)} → {JSON.stringify(a.proposed_values)}</td>
                      <td><BoeStatusBadge status={a.status} /></td>
                      <td>
                        {a.status === 'REQUESTED' && (
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button className="boe-btn-teal" onClick={() => run(() => boeApi.decideAmendment(a.id, 'APPROVED'), 'Amendment approved & new immutable version created.')}>
                              Approve
                            </button>
                            <button className="boe-btn-danger" onClick={() => run(() => boeApi.decideAmendment(a.id, 'REJECTED', 'Insufficient evidence'), 'Amendment rejected.')}>
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="boe-grid-2">
            <div className="boe-card">
              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#12304A', marginBottom: '8px' }}>Refund & Drawback Claims ({refundClaims.length})</h4>
              {refundClaims.map((c) => (
                <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--boe-border)', fontSize: '12.5px' }}>
                  <span><strong>{c.claim_ref}</strong> ({c.boe_number}) — {c.currency_code} {c.claimed_amount}</span>
                  <BoeStatusBadge status={c.status} />
                </div>
              ))}
              {refundClaims.length === 0 && <div style={{ fontSize: '12.5px', opacity: 0.7 }}>No refund/drawback claims filed.</div>}
            </div>

            <div className="boe-card">
              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#12304A', marginBottom: '8px' }}>Post-Clearance Audit Cases ({auditCases.length})</h4>
              {auditCases.map((ac) => (
                <div key={ac.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--boe-border)', fontSize: '12.5px' }}>
                  <span><strong>{ac.case_ref}</strong> ({ac.boe_number}) • Due {ac.evidence_due_date}</span>
                  <BoeStatusBadge status={ac.status} />
                </div>
              ))}
              {auditCases.length === 0 && <div style={{ fontSize: '12.5px', opacity: 0.7 }}>No post-clearance audit cases.</div>}
            </div>
          </div>
        </div>
      )}

      {subTab === 'MASTER' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="boe-card">
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', marginBottom: '10px' }}>Configured Country Jurisdictions & Declaration Forms</h3>
            <div className="boe-table-wrap">
              <table className="boe-table">
                <thead>
                  <tr>
                    <th>Country</th>
                    <th>Declaration Term</th>
                    <th>Form Code</th>
                    <th>Currency & TZ</th>
                    <th>Capabilities</th>
                    <th>Approval</th>
                  </tr>
                </thead>
                <tbody>
                  {jurisdictions.map((j) => (
                    <tr key={j.id}>
                      <td><strong>{j.country_code} — {j.country_name}</strong></td>
                      <td>{j.declaration_term}</td>
                      <td>{j.form_code}</td>
                      <td>{j.currency_code} • {j.timezone}</td>
                      <td style={{ fontSize: '11.5px' }}>
                        Partial: {j.supports_partial_clearance ? 'Yes' : 'No'} | Refunds: {j.supports_refund_claims ? 'Yes' : 'No'}
                      </td>
                      <td><BoeStatusBadge status={j.approval_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="boe-grid-2">
            <div className="boe-card">
              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#12304A', marginBottom: '8px' }}>Effective-Dated HS / Tariff References</h4>
              {tariffs.map((t) => (
                <div key={t.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--boe-border)', fontSize: '12.5px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{t.country_code} • {t.hs_code}</strong>
                    <BoeStatusBadge status={t.approval_status} />
                  </div>
                  <div style={{ opacity: 0.8 }}>{t.description}</div>
                  <div style={{ fontSize: '11px', opacity: 0.7 }}>Source: {t.source_authority} • Effective: {t.effective_from}</div>
                </div>
              ))}
            </div>
            <div className="boe-card">
              <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#12304A', marginBottom: '8px' }}>Customs Exchange Rates</h4>
              {exchangeRates.map((fx) => (
                <div key={fx.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--boe-border)', fontSize: '12.5px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{fx.country_code}: 1 {fx.from_currency} = {fx.rate} {fx.to_currency}</strong>
                    <BoeStatusBadge status={fx.approval_status} />
                  </div>
                  <div style={{ fontSize: '11px', opacity: 0.7 }}>{fx.source_name} ({fx.effective_from})</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'INTEGRATIONS' && (
        <div className="boe-grid-2">
          <div className="boe-card">
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', marginBottom: '10px' }}>Configured Gateway, Broker & OCR Adapters</h3>
            {integrations.map((cfg) => (
              <div key={cfg.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--boe-border)' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '13px' }}>{cfg.provider_name}</div>
                  <div style={{ fontSize: '11.5px', opacity: 0.75 }}>{cfg.provider_type} • {cfg.is_sandbox ? 'Sandbox Adapter' : 'Live'}</div>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <BoeStatusBadge status={cfg.health_status} />
                  <button className="boe-btn-outline" onClick={() => run(() => boeApi.healthCheckIntegration(cfg.id), 'Health check recorded.')}>
                    Ping
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="boe-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileSpreadsheet size={17} color="#167D9A" /> Permission-Scoped Exports
            </h3>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button className="boe-btn-primary" onClick={() => boeApi.downloadRegisterExport('csv')}>Export BOE Register (CSV)</button>
              <button className="boe-btn-teal" onClick={() => boeApi.downloadRegisterExport('xlsx')}>Export BOE Register (XLSX)</button>
              <button className="boe-btn-outline" onClick={() => boeApi.downloadRegisterExport('pdf')}>Export BOE Register (PDF)</button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'RBAC_AUDIT' && (
        <div className="boe-grid-2">
          <div className="boe-card">
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Shield size={16} color="#167D9A" /> My Effective BOE Access & Role Catalogue
            </h3>
            <div style={{ fontSize: '12.5px', marginBottom: '10px' }}>
              <strong>Active Roles:</strong> {(myAccess?.roles || []).join(', ') || 'Inherited Tenant Role'}
            </div>
            <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
              {(rbacCatalogue?.roles || []).map((r: any) => (
                <div key={r.code} style={{ padding: '6px 0', borderBottom: '1px solid var(--boe-border)', fontSize: '12px' }}>
                  <strong>{r.label}</strong> ({r.code}) — {r.permissions?.length || 0} permissions
                </div>
              ))}
            </div>
          </div>
          <div className="boe-card">
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', marginBottom: '8px' }}>Immutable BOE Audit Trail</h3>
            <div className="boe-table-wrap" style={{ maxHeight: '320px', overflowY: 'auto' }}>
              <table className="boe-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Actor</th>
                    <th>UTC Time</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.slice(0, 30).map((log: any) => (
                    <tr key={log.id}>
                      <td><strong>{log.action}</strong></td>
                      <td style={{ fontSize: '11.5px' }}>{log.entity_type} #{log.entity_id}</td>
                      <td style={{ fontSize: '11.5px' }}>{log.actor_email || 'System'}</td>
                      <td style={{ fontSize: '11px' }}>{new Date(log.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

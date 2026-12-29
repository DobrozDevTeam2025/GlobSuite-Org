import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, ClipboardCheck, Send, ShieldAlert } from 'lucide-react';
import { boeApi } from './boe_api';
import {
  BoeCustomsQuery,
  BoeDeclaration,
  BoeDocument,
  BoeExamination,
  BoeFilingEvent,
  BoeParty,
} from './boe_types';
import { BoeStatusBadge } from './BoeStatusBadge';

interface Props {
  declarations: BoeDeclaration[];
  parties: BoeParty[];
  documents: BoeDocument[];
  filingEvents: BoeFilingEvent[];
  queries: BoeCustomsQuery[];
  examinations: BoeExamination[];
  onRefresh: () => void;
  onMessage: (msg: string, isError?: boolean) => void;
}

export const BoeOperationsHubPage: React.FC<Props> = ({
  declarations,
  parties,
  documents,
  filingEvents,
  queries,
  examinations,
  onRefresh,
  onMessage,
}) => {
  const [selectedDeclId, setSelectedDeclId] = useState<number>(declarations[0]?.id || 0);
  const [brokerId, setBrokerId] = useState<number>(parties.find((p) => p.party_type === 'CUSTOMS_BROKER')?.id || 0);
  const [providerCode, setProviderCode] = useState('MOCK_SINGLE_WINDOW');
  const [idemKey, setIdemKey] = useState(`IDEM-${Date.now()}`);
  const [queryOutcome, setQueryOutcome] = useState<Record<number, string>>({});
  const [queryEvidenceDoc, setQueryEvidenceDoc] = useState<Record<number, string>>({});
  const [examFindings, setExamFindings] = useState<Record<number, string>>({});

  const brokers = parties.filter((p) => p.party_type === 'CUSTOMS_BROKER');

  const handleAssignBroker = async () => {
    if (!selectedDeclId || !brokerId) return;
    try {
      await boeApi.assignBroker(selectedDeclId, brokerId, 'Review & file via authorised customs channel');
      onMessage('Broker assigned to declaration.');
      onRefresh();
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'Broker assignment failed.', true);
    }
  };

  const handleSubmitGateway = async () => {
    if (!selectedDeclId) return;
    try {
      const ev = await boeApi.submitToGateway(selectedDeclId, {
        submission_channel: 'CUSTOMS_GATEWAY',
        gateway_provider: providerCode,
        idempotency_key: idemKey,
      });
      onMessage(`Filing event ${ev.status}: Official Ref ${ev.official_declaration_ref || 'Pending'}`);
      setIdemKey(`IDEM-${Date.now()}`);
      onRefresh();
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'Gateway submission blocked or failed.', true);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Broker Workspace & Authorised Gateway Filing */}
      <div className="boe-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#12304A' }}>
          Broker Workspace & Authorised Customs Gateway Filing
        </h2>
        <div className="boe-alert-info">
          Declarations must pass validation & maker-checker approval before transmission. Duplicate submissions are prevented via idempotency keys.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', alignItems: 'end' }}>
          <div>
            <label className="boe-label">Target BOE Declaration</label>
            <select className="boe-select" value={selectedDeclId} onChange={(e) => setSelectedDeclId(Number(e.target.value))}>
              {declarations.map((d) => (
                <option key={d.id} value={d.id}>{d.internal_boe_number} ({d.internal_status})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="boe-label">Licensed Customs Broker</label>
            <select className="boe-select" value={brokerId} onChange={(e) => setBrokerId(Number(e.target.value))}>
              <option value={0}>Select Broker</option>
              {brokers.map((b) => <option key={b.id} value={b.id}>{b.legal_name} ({b.broker_licence_no})</option>)}
            </select>
          </div>
          <div>
            <label className="boe-label">Authorised Channel / Sandbox</label>
            <select className="boe-select" value={providerCode} onChange={(e) => setProviderCode(e.target.value)}>
              <option value="MOCK_SINGLE_WINDOW">Single Window Sandbox Gateway</option>
              <option value="MOCK_BROKER_API">Authorised Broker EDI Channel</option>
            </select>
          </div>
          <div>
            <label className="boe-label">Idempotency Key</label>
            <input className="boe-input" value={idemKey} onChange={(e) => setIdemKey(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="boe-btn-outline" onClick={handleAssignBroker}>Assign Broker</button>
            <button className="boe-btn-primary" onClick={handleSubmitGateway}>
              <Send size={14} /> Transmit Filing
            </button>
          </div>
        </div>

        <div className="boe-table-wrap">
          <table className="boe-table">
            <thead>
              <tr>
                <th>BOE</th>
                <th>Channel / Provider</th>
                <th>Message & Correlation ID</th>
                <th>Official Ref</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filingEvents.map((ev) => (
                <tr key={ev.id}>
                  <td><strong>{ev.boe_number || ev.declaration}</strong></td>
                  <td>{ev.submission_channel} • {ev.gateway_provider}</td>
                  <td style={{ fontSize: '11.5px' }}>{ev.message_id || '-'} / {ev.correlation_id}</td>
                  <td><strong>{ev.official_declaration_ref || '-'}</strong></td>
                  <td><BoeStatusBadge status={ev.status} /></td>
                </tr>
              ))}
              {filingEvents.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '16px', opacity: 0.7 }}>No filing transmissions yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customs Queries & Examinations */}
      <div className="boe-grid-2">
        <div className="boe-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertCircle size={17} color="#E6A23C" /> Customs Queries & Deadlines
          </h3>
          {queries.map((q) => (
            <div key={q.id} className="boe-card" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{q.query_number} ({q.boe_number})</strong>
                <BoeStatusBadge status={q.status} />
              </div>
              <div style={{ fontSize: '12px', opacity: 0.78 }}>
                {q.authority_name} • Due: {new Date(q.response_deadline).toLocaleString()}
              </div>
              <div style={{ fontSize: '12.5px' }}>{q.query_text}</div>
              {q.status !== 'CLOSED' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
                  <input
                    className="boe-input"
                    placeholder="Recorded response / closure outcome..."
                    value={queryOutcome[q.id] || ''}
                    onChange={(e) => setQueryOutcome({ ...queryOutcome, [q.id]: e.target.value })}
                  />
                  <select
                    className="boe-select"
                    value={queryEvidenceDoc[q.id] || ''}
                    onChange={(e) => setQueryEvidenceDoc({ ...queryEvidenceDoc, [q.id]: e.target.value })}
                  >
                    <option value="">Select Evidence Document (Required by Policy)</option>
                    {documents.map((doc) => <option key={doc.id} value={doc.id}>{doc.title} ({doc.document_type})</option>)}
                  </select>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      className="boe-btn-outline"
                      onClick={async () => {
                        try {
                          await boeApi.draftQueryResponse(q.id, queryOutcome[q.id] || 'Evidence submitted');
                          onMessage('Query response drafted.');
                          onRefresh();
                        } catch (err: any) {
                          onMessage(err?.response?.data?.detail || 'Failed to draft.', true);
                        }
                      }}
                    >
                      Draft Reply
                    </button>
                    <button
                      className="boe-btn-teal"
                      onClick={async () => {
                        try {
                          await boeApi.approveQueryResponse(q.id);
                          onMessage('Query response approved (Maker-Checker).');
                          onRefresh();
                        } catch (err: any) {
                          onMessage(err?.response?.data?.detail || 'Approval blocked.', true);
                        }
                      }}
                    >
                      Approve Reply
                    </button>
                    <button
                      className="boe-btn-primary"
                      onClick={async () => {
                        try {
                          await boeApi.closeQuery(
                            q.id,
                            queryOutcome[q.id] || '',
                            queryEvidenceDoc[q.id] ? Number(queryEvidenceDoc[q.id]) : undefined
                          );
                          onMessage('Customs query closed with evidence.');
                          onRefresh();
                        } catch (err: any) {
                          onMessage(err?.response?.data?.detail || 'Closure blocked.', true);
                        }
                      }}
                    >
                      <CheckCircle2 size={13} /> Close Query
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {queries.length === 0 && <div style={{ fontSize: '13px', opacity: 0.7 }}>No customs queries.</div>}
        </div>

        <div className="boe-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ClipboardCheck size={17} color="#167D9A" /> Examinations, Inspections & Holds
          </h3>
          {examinations.map((ex) => (
            <div key={ex.id} className="boe-card" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{ex.examination_order_no} ({ex.boe_number})</strong>
                <BoeStatusBadge status={ex.hold_active ? 'HOLD_PLACED' : ex.status} />
              </div>
              <div style={{ fontSize: '12px', opacity: 0.78 }}>
                {ex.examination_type} • {ex.location}
              </div>
              {ex.hold_active && (
                <div className="boe-alert-warning" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldAlert size={14} /> Active Hold: {ex.hold_reason || 'Pending inspection release'}
                </div>
              )}
              {ex.status !== 'CLOSED' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <input
                    className="boe-input"
                    placeholder="Inspection findings & seal/discrepancy notes..."
                    value={examFindings[ex.id] || ''}
                    onChange={(e) => setExamFindings({ ...examFindings, [ex.id]: e.target.value })}
                  />
                  <button
                    className="boe-btn-primary"
                    onClick={async () => {
                      try {
                        const docId = documents[0]?.id;
                        await boeApi.closeExamination(ex.id, examFindings[ex.id] || 'Inspection completed - No discrepancy', false, docId);
                        onMessage('Examination closed.');
                        onRefresh();
                      } catch (err: any) {
                        onMessage(err?.response?.data?.detail || 'Cannot close examination.', true);
                      }
                    }}
                  >
                    Record Findings & Close Examination
                  </button>
                </div>
              )}
            </div>
          ))}
          {examinations.length === 0 && <div style={{ fontSize: '13px', opacity: 0.7 }}>No active examinations.</div>}
        </div>
      </div>
    </div>
  );
};

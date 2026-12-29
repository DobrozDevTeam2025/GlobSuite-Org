import React, { useState } from 'react';
import { Calculator, CheckCircle2, DollarSign, Lock, PackageCheck, Truck } from 'lucide-react';
import { boeApi } from './boe_api';
import { BoeAssessment, BoeDeclaration, BoeDelivery, BoePayment, BoeReleaseEvent } from './boe_types';
import { BoeStatusBadge } from './BoeStatusBadge';

interface Props {
  declarations: BoeDeclaration[];
  assessments: BoeAssessment[];
  payments: BoePayment[];
  releases: BoeReleaseEvent[];
  deliveries: BoeDelivery[];
  onRefresh: () => void;
  onMessage: (msg: string, isError?: boolean) => void;
}

export const BoeFinanceReleasePage: React.FC<Props> = ({
  declarations,
  assessments,
  payments,
  releases,
  deliveries,
  onRefresh,
  onMessage,
}) => {
  const [selectedDeclId, setSelectedDeclId] = useState<number>(declarations[0]?.id || 0);
  const [payAmount, setPayAmount] = useState('5000.00');
  const [payRef, setPayRef] = useState(`CHLN-${Date.now().toString().slice(-6)}`);
  const [payPartial, setPayPartial] = useState(true);
  const [releaseType, setReleaseType] = useState('CUSTOMS_RELEASE');
  const [releaseRef, setReleaseRef] = useState(`REL-${Date.now().toString().slice(-6)}`);
  const [reconData, setReconData] = useState<any>(null);

  const selectedDecl = declarations.find((d) => d.id === selectedDeclId) || declarations[0];

  const run = async (fn: () => Promise<any>, ok: string) => {
    try {
      await fn();
      onMessage(ok);
      onRefresh();
    } catch (err: any) {
      onMessage(err?.response?.data?.detail || 'Action failed.', true);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Target BOE Selector & Actions */}
      <div className="boe-card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: '12px' }}>
        <div style={{ minWidth: '280px', flex: 1 }}>
          <label className="boe-label">Active Declaration for Assessment, Payment, Release & Closure</label>
          <select className="boe-select" value={selectedDeclId} onChange={(e) => setSelectedDeclId(Number(e.target.value))}>
            {declarations.map((d) => (
              <option key={d.id} value={d.id}>
                {d.internal_boe_number} — {d.internal_status} / Official: {d.official_customs_status}
              </option>
            ))}
          </select>
        </div>
        {selectedDecl && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              className="boe-btn-outline"
              onClick={() => run(() => boeApi.calculateEstimate(selectedDecl.id), 'Internal duty estimate calculated from approved tariff/FX.')}
            >
              <Calculator size={14} /> Calculate Internal Estimate
            </button>
            <button
              className="boe-btn-teal"
              onClick={async () => {
                const res = await boeApi.reconcilePayments(selectedDecl.id);
                setReconData(res);
                onMessage(res.reconciled ? 'Payments fully reconciled!' : `Balance remaining: ${res.balance} ${res.currency_code || ''}`);
                onRefresh();
              }}
            >
              Reconcile Payments
            </button>
            <button
              className="boe-btn-primary"
              onClick={() => run(() => boeApi.closeDeclaration(selectedDecl.id), `BOE ${selectedDecl.internal_boe_number} closed!`)}
            >
              <Lock size={14} /> Close BOE
            </button>
          </div>
        )}
      </div>

      {reconData && (
        <div className={reconData.reconciled ? 'boe-alert-info' : 'boe-alert-warning'}>
          <strong>Payment Reconciliation:</strong> Assessed {reconData.assessed_total} {reconData.currency_code} • Verified Paid{' '}
          {reconData.verified_paid_total} • Balance {reconData.balance} • Financial Hold: {reconData.has_financial_hold ? 'ACTIVE' : 'None'}
        </div>
      )}

      {/* Assessments: Visibly Separate Estimates vs Official Assessments */}
      <div className="boe-card">
        <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', marginBottom: '10px' }}>
          Duty & Tax Assessments (Estimates vs Official Customs Assessments)
        </h3>
        <div className="boe-table-wrap">
          <table className="boe-table">
            <thead>
              <tr>
                <th>BOE</th>
                <th>Classification</th>
                <th>Reference</th>
                <th>Assessed Value</th>
                <th>Total Duty/Tax</th>
                <th>Assumptions / Source</th>
              </tr>
            </thead>
            <tbody>
              {assessments.map((a) => (
                <tr key={a.id}>
                  <td><strong>{a.boe_number || a.declaration}</strong></td>
                  <td>
                    <span className={a.is_official ? 'boe-chip boe-chip-success' : 'boe-chip boe-chip-warning'}>
                      {a.is_official ? 'OFFICIAL CUSTOMS' : 'NON-OFFICIAL ESTIMATE'}
                    </span>
                    <div style={{ fontSize: '11px', marginTop: '3px' }}>{a.assessment_kind}</div>
                  </td>
                  <td>{a.assessment_reference || '-'}</td>
                  <td>{a.currency_code} {Number(a.assessed_customs_value).toLocaleString()}</td>
                  <td><strong>{a.currency_code} {Number(a.total_duty_tax_amount).toLocaleString()}</strong></td>
                  <td style={{ fontSize: '11.5px', opacity: 0.8 }}>
                    {a.calculation_assumptions?.disclaimer || a.calculation_assumptions?.source || 'Effective-dated tariff reference'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payments & Distinct Release Events */}
      <div className="boe-grid-2">
        <div className="boe-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <DollarSign size={17} color="#2E8B57" /> Duty Payments & Reconciliation
          </h3>
          {selectedDecl && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '8px', alignItems: 'end' }}>
              <div>
                <label className="boe-label">Challan / Payment Ref</label>
                <input className="boe-input" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
              </div>
              <div>
                <label className="boe-label">Amount ({selectedDecl.invoice_currency})</label>
                <input className="boe-input" type="number" step="0.01" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
              </div>
              <button
                className="boe-btn-primary"
                onClick={() =>
                  run(
                    () =>
                      boeApi.createPayment({
                        declaration: selectedDecl.id,
                        payment_reference: payRef,
                        payment_provider: 'Authorised Bank Portal',
                        payer_name: selectedDecl.importer_name || 'Importer',
                        currency_code: selectedDecl.invoice_currency,
                        amount: payAmount,
                        is_partial: payPartial,
                      }),
                    'Payment recorded.'
                  )
                }
              >
                Record Payment
              </button>
              <label style={{ gridColumn: '1 / -1', fontSize: '12px', display: 'flex', gap: '6px', alignItems: 'center' }}>
                <input type="checkbox" checked={payPartial} onChange={(e) => setPayPartial(e.target.checked)} />
                Partial payment instalment
              </label>
            </div>
          )}

          <div className="boe-table-wrap">
            <table className="boe-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.payment_reference}</strong>
                      <div style={{ fontSize: '11px', opacity: 0.7 }}>{p.boe_number} • {p.is_partial ? 'Partial' : 'Full'}</div>
                    </td>
                    <td><strong>{p.currency_code} {Number(p.amount).toLocaleString()}</strong></td>
                    <td><BoeStatusBadge status={p.financial_hold_active ? 'HOLD_PLACED' : p.verification_status} /></td>
                    <td>
                      {p.verification_status !== 'VERIFIED' && (
                        <button
                          className="boe-btn-outline"
                          onClick={() => run(() => boeApi.verifyPayment(p.id, `BNK-${Date.now().toString().slice(-5)}`), 'Payment verified.')}
                        >
                          <CheckCircle2 size={13} /> Verify
                        </button>
                      )}
                      {p.financial_hold_active && (
                        <button
                          className="boe-btn-danger"
                          onClick={() => run(() => boeApi.releaseFinancialHold(p.id, 'Cleared by Finance Controller'), 'Financial hold released.')}
                        >
                          Release Hold
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="boe-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <PackageCheck size={17} color="#167D9A" /> Release Milestones & Delivery
          </h3>
          {selectedDecl && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '8px', alignItems: 'end' }}>
              <div>
                <label className="boe-label">Release Milestone (Distinct)</label>
                <select className="boe-select" value={releaseType} onChange={(e) => setReleaseType(e.target.value)}>
                  <option value="CUSTOMS_RELEASE">Customs Release (OOC)</option>
                  <option value="CARRIER_RELEASE">Carrier Release (DO)</option>
                  <option value="TERMINAL_RELEASE">Terminal / Port Release</option>
                  <option value="WAREHOUSE_RELEASE">Warehouse / CFS Release</option>
                  <option value="GATE_OUT">Gate-Out</option>
                </select>
              </div>
              <div>
                <label className="boe-label">Release Reference</label>
                <input className="boe-input" value={releaseRef} onChange={(e) => setReleaseRef(e.target.value)} />
              </div>
              <button
                className="boe-btn-teal"
                onClick={() =>
                  run(
                    () =>
                      boeApi.recordRelease(selectedDecl.id, {
                        release_type: releaseType,
                        release_reference: releaseRef,
                        authority_or_issuer: releaseType === 'CUSTOMS_RELEASE' ? 'Customs Authority' : 'Carrier / Terminal',
                      }),
                    `${releaseType} milestone recorded.`
                  )
                }
              >
                Record Release
              </button>
            </div>
          )}

          <div className="boe-table-wrap">
            <table className="boe-table">
              <thead>
                <tr>
                  <th>BOE & Event</th>
                  <th>Reference</th>
                  <th>Issuer</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {releases.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <BoeStatusBadge status={r.release_type} />
                      <div style={{ fontSize: '11px', marginTop: '3px' }}>{r.boe_number} {r.is_partial_release ? '(Partial)' : ''}</div>
                    </td>
                    <td><strong>{r.release_reference}</strong></td>
                    <td>{r.authority_or_issuer}</td>
                    <td style={{ fontSize: '11.5px' }}>{new Date(r.released_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ borderTop: '1px solid var(--boe-border)', paddingTop: '10px' }}>
            <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Truck size={15} color="#12304A" /> Final Delivery & Empty Return ({deliveries.length})
            </div>
            {deliveries.map((del) => (
              <div key={del.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '4px 0' }}>
                <span>{del.boe_number} • DO: {del.delivery_order_no} • Vehicle: {del.vehicle_no || '-'}</span>
                <BoeStatusBadge status={del.delivery_status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

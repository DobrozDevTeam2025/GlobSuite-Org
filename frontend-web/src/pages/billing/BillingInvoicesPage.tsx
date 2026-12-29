import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  Receipt,
  DollarSign,
  CreditCard,
  CheckCircle2,
  Clock,
  Plus,
  ArrowUpRight
} from 'lucide-react';

export const BillingInvoicesPage: React.FC = () => {
  const { user, portalType } = useAuth();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [commissions, setCommissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const invRes = await apiClient.get('/billing/invoices/');
      setInvoices(invRes.data.results || invRes.data);

      if (portalType !== 'customer') {
        const commRes = await apiClient.get('/billing/commissions/');
        setCommissions(commRes.data.results || commRes.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handlePayInvoice = async (invoiceId: number) => {
    try {
      const res = await apiClient.post('/billing/payments/process/', {
        invoice_id: invoiceId,
        payment_method: 'credit_card',
      });
      alert(res.data.message || 'Payment processed successfully.');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Payment failed');
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading Billing & Payments...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div>
        <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
          Billing, Invoices & Commissions
        </h1>
      </div>

      {/* Invoices Table */}
      <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--gs-border)' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Invoices & Statements</h3>
        </div>

        <table className="gs-table">
          <thead>
            <tr>
              <th>Invoice Number</th>
              <th>Billed Company</th>
              <th>Amount</th>
              <th>Issue Date</th>
              <th>Due Date</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Payment Action</th>
            </tr>
          </thead>
          <tbody>
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: 'var(--gs-text-secondary)' }}>
                  No invoices on record.
                </td>
              </tr>
            ) : (
              invoices.map(inv => (
                <tr key={inv.id}>
                  <td>
                    <div style={{ fontWeight: 700, fontFamily: 'monospace' }}>{inv.invoice_number}</div>
                  </td>
                  <td>{inv.company_name}</td>
                  <td style={{ fontWeight: 700, fontSize: '15px' }}>
                    ${parseFloat(inv.total_amount).toLocaleString()} {inv.currency}
                  </td>
                  <td>{inv.issue_date}</td>
                  <td>{inv.due_date}</td>
                  <td>
                    <span className={`gs-badge ${
                      inv.status === 'paid' ? 'gs-badge-success' :
                      inv.status === 'issued' ? 'gs-badge-warning' : 'gs-badge-error'
                    }`}>
                      {inv.status}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {inv.status !== 'paid' ? (
                      <button
                        onClick={() => handlePayInvoice(inv.id)}
                        className="gs-btn-primary"
                        style={{ padding: '6px 14px', fontSize: '12px', backgroundColor: '#16A34A' }}
                      >
                        <CreditCard size={14} /> Pay Invoice
                      </button>
                    ) : (
                      <span style={{ fontSize: '12px', color: '#16A34A', fontWeight: 600 }}>
                        ✓ Paid {inv.paid_date}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Distributor Commissions Table */}
      {portalType !== 'customer' && (
        <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--gs-border)' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Distributor Commission Earnings & Accruals</h3>
          </div>

          <table className="gs-table">
            <thead>
              <tr>
                <th>Distributor Beneficiary</th>
                <th>Paying Downstream Customer</th>
                <th>Source Invoice</th>
                <th>Earned Margin</th>
                <th>Settlement Status</th>
              </tr>
            </thead>
            <tbody>
              {commissions.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '30px', color: 'var(--gs-text-secondary)' }}>
                    No commission transactions recorded yet.
                  </td>
                </tr>
              ) : (
                commissions.map(c => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.distributor_name}</td>
                    <td>{c.source_company_name}</td>
                    <td><code>{c.invoice_number}</code></td>
                    <td style={{ fontWeight: 700, color: '#0D9488', fontSize: '15px' }}>
                      +${parseFloat(c.amount).toLocaleString()} {c.currency}
                    </td>
                    <td>
                      <span className="gs-badge gs-badge-success">{c.status}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};


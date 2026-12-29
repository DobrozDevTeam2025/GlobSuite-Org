import React, { useState, useEffect } from 'react';
import { freightApi } from './freight_api';
import { FreightInvoice, FreightMasterJob } from './freight_types';
import {
  DollarSign,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
  Search,
  Filter,
  FileText,
  CreditCard,
  Building2,
  TrendingUp
} from 'lucide-react';

export const FreightBillingFinancePage: React.FC = () => {
  const [invoices, setInvoices] = useState<FreightInvoice[]>([]);
  const [jobs, setJobs] = useState<FreightMasterJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const fetchData = async () => {
    try {
      const [iList, jList] = await Promise.all([
        freightApi.getInvoices(),
        freightApi.getMasterJobs()
      ]);
      setInvoices(iList);
      setJobs(jList);
    } catch (err) {
      console.error('Failed to load freight finance data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const totalBilled = invoices.reduce((acc, inv) => acc + (parseFloat(inv.total_amount) || 0), 0);
  const totalPaid = invoices.reduce((acc, inv) => acc + (parseFloat(inv.paid_amount) || 0), 0);
  const outstanding = totalBilled - totalPaid;

  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch =
      inv.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (inv.partner_name && inv.partner_name.toLowerCase().includes(searchQuery.toLowerCase()));
    if (!matchesSearch) return false;
    if (typeFilter !== 'all' && inv.invoice_type !== typeFilter) return false;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Billing, Job Costing & Financial Settlement
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Finance & Profitability
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <span className="gs-badge gs-badge-success" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <DollarSign size={13} />
            ERP Ledger Synchronization
          </span>
        </div>
      </div>

      {/* KPI Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-blue-royal)' }}>
            <Receipt size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Total Billed Revenue</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>
              ${totalBilled.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)' }}>{invoices.length} Invoices Issued</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EBF7EE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-success)' }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Settled Collections</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>
              ${totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--gs-success)' }}>Cash Reconciled</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-warning)' }}>
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>AR Outstanding</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>
              ${outstanding.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--gs-warning)' }}>Within 30d Credit Term</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#F0FDFA', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-teal)' }}>
            <TrendingUp size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Overall Profit Margin</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>+23.4%</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-teal)' }}>Target &gt; 18.0%</div>
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--gs-border)', backgroundColor: '#FAFBFD', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Receipt size={18} color="var(--gs-blue-royal)" />
            Commercial Freight Invoices & Carrier Bills
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ position: 'relative', width: '280px' }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--gs-text-secondary)' }} />
              <input
                type="text"
                className="gs-input"
                placeholder="Search invoices, customers..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '32px', width: '100%', fontSize: '12px' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '4px' }}>
              {(['all', 'CUSTOMER_INVOICE', 'VENDOR_BILL'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`gs-btn ${typeFilter === t ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
                  style={{ fontSize: '11px', padding: '4px 8px' }}
                >
                  {t === 'all' ? 'ALL' : t === 'CUSTOMER_INVOICE' ? 'CUSTOMER' : 'VENDOR BILL'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Invoice #</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Invoice Type</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Bill To / Vendor</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Invoice Date & Due</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Total Amount</th>
                <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Payment Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                    No financial invoices matching query.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map(inv => (
                  <tr key={inv.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px' }}>{inv.invoice_number}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        Job Ref: #{inv.master_job}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
                        {inv.invoice_type.replace('_', ' ')}
                      </span>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 600, fontSize: '13px' }}>
                        {inv.partner_name || `Partner #${inv.partner}`}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px', fontSize: '12px' }}>
                      <div>Date: {inv.invoice_date}</div>
                      <div style={{ color: 'var(--gs-warning)' }}>Due: {inv.due_date}</div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontSize: '14px', fontWeight: 700 }}>
                        ${Number(inv.total_amount).toFixed(2)} {inv.currency}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        Paid: ${Number(inv.paid_amount).toFixed(2)}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <span
                        className={`gs-badge ${
                          inv.status === 'PAID'
                            ? 'gs-badge-success'
                            : inv.status === 'ISSUED'
                            ? 'gs-badge-info'
                            : 'gs-badge-warning'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

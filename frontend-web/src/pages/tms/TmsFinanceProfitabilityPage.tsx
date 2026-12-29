import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DollarSign,
  TrendingUp,
  Receipt,
  FileText,
  PieChart,
  ArrowRight,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { tmsApi } from './tms_api';

export const TmsFinanceProfitabilityPage: React.FC = () => {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [bills, setBills] = useState<any[]>([]);
  const [profitability, setProfitability] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'profitability' | 'invoices' | 'bills'>('profitability');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [inv, b, prof] = await Promise.all([
        tmsApi.getInvoices(),
        tmsApi.getVendorBills(),
        tmsApi.getProfitabilityRecords()
      ]);
      setInvoices(inv);
      setBills(b);
      setProfitability(prof);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalRev = profitability.reduce((sum, p) => sum + parseFloat(p.total_revenue || '0'), 0);
  const totalCost = profitability.reduce((sum, p) => sum + parseFloat(p.total_direct_costs || '0'), 0);
  const netMargin = totalRev - totalCost;
  const marginPct = totalRev > 0 ? (netMargin / totalRev * 100).toFixed(1) : '0';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--gs-text-primary)' }}>
            Financial Settlement & Shipment Profitability
          </h1>
        </div>
        <button onClick={loadData} className="gs-btn-secondary">
          <RefreshCw size={15} />
          <span>Refresh General Ledger</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', borderLeft: '4px solid #2563EB' }}>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>TOTAL REVENUE</div>
          <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#2563EB' }}>
            ${totalRev.toLocaleString()}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>Invoiced to Customers</div>
        </div>

        <div className="gs-card" style={{ padding: '16px', borderLeft: '4px solid #C0392B' }}>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>DIRECT CARRIER & PORT COSTS</div>
          <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#C0392B' }}>
            ${totalCost.toLocaleString()}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>Linehaul & Terminal Charges</div>
        </div>

        <div className="gs-card" style={{ padding: '16px', borderLeft: '4px solid #16803C' }}>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>NET LOGISTICS PROFIT</div>
          <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#16803C' }}>
            ${netMargin.toLocaleString()}
          </div>
          <div style={{ fontSize: '12px', color: '#16803C', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <TrendingUp size={14} />
            <span>Average Margin: {marginPct}%</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--gs-border)', paddingBottom: '8px' }}>
        <button
          onClick={() => setActiveTab('profitability')}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: activeTab === 'profitability' ? 'var(--gs-primary-blue)' : 'transparent',
            color: activeTab === 'profitability' ? '#FFFFFF' : 'var(--gs-text-secondary)'
          }}
        >
          Shipment Profitability ({profitability.length})
        </button>
        <button
          onClick={() => setActiveTab('invoices')}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: activeTab === 'invoices' ? 'var(--gs-primary-blue)' : 'transparent',
            color: activeTab === 'invoices' ? '#FFFFFF' : 'var(--gs-text-secondary)'
          }}
        >
          Customer Invoices ({invoices.length})
        </button>
        <button
          onClick={() => setActiveTab('bills')}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: activeTab === 'bills' ? 'var(--gs-primary-blue)' : 'transparent',
            color: activeTab === 'bills' ? '#FFFFFF' : 'var(--gs-text-secondary)'
          }}
        >
          Carrier Vendor Bills ({bills.length})
        </button>
      </div>

      {/* Tab 1: Profitability */}
      {activeTab === 'profitability' && (
        <div className="gs-card" style={{ padding: '20px' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--gs-border)', textAlign: 'left', color: 'var(--gs-text-secondary)' }}>
                  <th style={{ padding: '10px' }}>SHIPMENT #</th>
                  <th style={{ padding: '10px' }}>REVENUE</th>
                  <th style={{ padding: '10px' }}>CARRIER COST</th>
                  <th style={{ padding: '10px' }}>CUSTOMS / TERMINAL</th>
                  <th style={{ padding: '10px' }}>GROSS PROFIT</th>
                  <th style={{ padding: '10px' }}>MARGIN %</th>
                  <th style={{ padding: '10px' }}>AUDIT STATUS</th>
                </tr>
              </thead>
              <tbody>
                {profitability.map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                    <td style={{ padding: '12px 10px', fontWeight: 700, color: '#2563EB' }}>
                      {p.shipment_number}
                    </td>
                    <td style={{ padding: '12px 10px', fontWeight: 600 }}>
                      ${parseFloat(p.total_revenue).toLocaleString()}
                    </td>
                    <td style={{ padding: '12px 10px', color: '#C0392B' }}>
                      ${parseFloat(p.carrier_direct_cost).toLocaleString()}
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      ${(parseFloat(p.customs_clearance_cost) + parseFloat(p.handling_terminal_cost)).toLocaleString()}
                    </td>
                    <td style={{ padding: '12px 10px', fontWeight: 800, color: '#16803C' }}>
                      ${parseFloat(p.gross_profit).toLocaleString()}
                    </td>
                    <td style={{ padding: '12px 10px', fontWeight: 800, color: '#0F9D8A' }}>
                      {p.gross_margin_percentage}%
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <span style={{
                        padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700,
                        backgroundColor: p.financial_status === 'AUDITED_LOCKED' ? 'rgba(22, 128, 60, 0.1)' : 'rgba(183, 121, 31, 0.1)',
                        color: p.financial_status === 'AUDITED_LOCKED' ? '#16803C' : '#B7791F'
                      }}>
                        {p.financial_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Invoices */}
      {activeTab === 'invoices' && (
        <div className="gs-card" style={{ padding: '20px' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--gs-border)', textAlign: 'left', color: 'var(--gs-text-secondary)' }}>
                  <th style={{ padding: '10px' }}>INVOICE #</th>
                  <th style={{ padding: '10px' }}>CUSTOMER</th>
                  <th style={{ padding: '10px' }}>ISSUE DATE</th>
                  <th style={{ padding: '10px' }}>DUE DATE</th>
                  <th style={{ padding: '10px' }}>GRAND TOTAL</th>
                  <th style={{ padding: '10px' }}>PAYMENT STATUS</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                    <td style={{ padding: '12px 10px', fontWeight: 700, color: '#2563EB' }}>{inv.invoice_number}</td>
                    <td style={{ padding: '12px 10px', fontWeight: 600 }}>{inv.customer_name}</td>
                    <td style={{ padding: '12px 10px' }}>{inv.issue_date}</td>
                    <td style={{ padding: '12px 10px' }}>{inv.due_date}</td>
                    <td style={{ padding: '12px 10px', fontWeight: 700 }}>
                      ${parseFloat(inv.grand_total).toLocaleString()} {inv.currency}
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <span style={{
                        padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700,
                        backgroundColor: inv.payment_status === 'PAID' ? 'rgba(22, 128, 60, 0.1)' : 'rgba(183, 121, 31, 0.1)',
                        color: inv.payment_status === 'PAID' ? '#16803C' : '#B7791F'
                      }}>
                        {inv.payment_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Vendor Bills */}
      {activeTab === 'bills' && (
        <div className="gs-card" style={{ padding: '20px' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--gs-border)', textAlign: 'left', color: 'var(--gs-text-secondary)' }}>
                  <th style={{ padding: '10px' }}>BILL #</th>
                  <th style={{ padding: '10px' }}>CARRIER</th>
                  <th style={{ padding: '10px' }}>BILL DATE</th>
                  <th style={{ padding: '10px' }}>DUE DATE</th>
                  <th style={{ padding: '10px' }}>TOTAL COST</th>
                  <th style={{ padding: '10px' }}>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((bill) => (
                  <tr key={bill.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                    <td style={{ padding: '12px 10px', fontWeight: 700, color: '#C0392B' }}>{bill.bill_number}</td>
                    <td style={{ padding: '12px 10px', fontWeight: 600 }}>{bill.carrier_name}</td>
                    <td style={{ padding: '12px 10px' }}>{bill.bill_date}</td>
                    <td style={{ padding: '12px 10px' }}>{bill.due_date}</td>
                    <td style={{ padding: '12px 10px', fontWeight: 700 }}>
                      ${parseFloat(bill.total_bill_amount).toLocaleString()} {bill.currency}
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <span style={{
                        padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700,
                        backgroundColor: bill.payment_status === 'PAID' ? 'rgba(22, 128, 60, 0.1)' : 'rgba(183, 121, 31, 0.1)',
                        color: bill.payment_status === 'PAID' ? '#16803C' : '#B7791F'
                      }}>
                        {bill.payment_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};


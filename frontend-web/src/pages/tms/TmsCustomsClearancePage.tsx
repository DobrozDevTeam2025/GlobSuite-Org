import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileText,
  DollarSign,
  ArrowRight,
  Clock,
  RefreshCw,
  Search
} from 'lucide-react';
import { tmsApi } from './tms_api';
import { TmsCustomsDeclaration } from './tms_types';

export const TmsCustomsClearancePage: React.FC = () => {
  const navigate = useNavigate();
  const [declarations, setDeclarations] = useState<TmsCustomsDeclaration[]>([]);
  const [loading, setLoading] = useState(true);
  const [officerName, setOfficerName] = useState('Chief Customs Officer Vance');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await tmsApi.getCustomsDeclarations();
      setDeclarations(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleClearCustoms = async (id: number) => {
    try {
      await tmsApi.grantCustomsClearance(id, officerName);
      alert('Customs declaration successfully cleared! Consignment released for delivery.');
      loadData();
    } catch (err) {
      alert('Failed to clear customs');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--gs-text-primary)' }}>
            Customs Clearance & Trade Compliance
          </h1>
        </div>
        <button onClick={loadData} className="gs-btn-secondary">
          <RefreshCw size={15} />
          <span>Refresh Clearance Feed</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', borderLeft: '4px solid #C0392B' }}>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>UNDER INSPECTION</div>
          <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#C0392B' }}>
            {declarations.filter(d => ['EXAMINATION', 'SUBMITTED'].includes(d.status)).length}
          </div>
          <div style={{ fontSize: '12px', color: '#C0392B', marginTop: '4px' }}>Border & Port Holds</div>
        </div>

        <div className="gs-card" style={{ padding: '16px', borderLeft: '4px solid #16803C' }}>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>OFFICIALLY CLEARED</div>
          <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#16803C' }}>
            {declarations.filter(d => d.status === 'CLEARED').length}
          </div>
          <div style={{ fontSize: '12px', color: '#16803C', marginTop: '4px' }}>Released for Linehaul Delivery</div>
        </div>

        <div className="gs-card" style={{ padding: '16px', borderLeft: '4px solid #1D70B8' }}>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>DUTY & TAX DISBURSEMENTS</div>
          <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#1D70B8' }}>
            ${declarations.reduce((acc, d) => acc + parseFloat(d.customs_duty_amount || '0'), 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>Tariffs & Import VAT</div>
        </div>
      </div>

      {/* Declarations Table */}
      <div className="gs-card" style={{ padding: '20px' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--gs-border)', textAlign: 'left', color: 'var(--gs-text-secondary)' }}>
                <th style={{ padding: '10px' }}>DECLARATION #</th>
                <th style={{ padding: '10px' }}>SHIPMENT</th>
                <th style={{ padding: '10px' }}>TYPE</th>
                <th style={{ padding: '10px' }}>CUSTOMS PORT</th>
                <th style={{ padding: '10px' }}>HS CODE</th>
                <th style={{ padding: '10px' }}>ASSESSED DUTY</th>
                <th style={{ padding: '10px' }}>STATUS</th>
                <th style={{ padding: '10px', textAlign: 'right' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {declarations.map((dec) => (
                <tr key={dec.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                  <td style={{ padding: '12px 10px', fontWeight: 700, color: '#C0392B' }}>
                    {dec.declaration_number}
                  </td>
                  <td style={{ padding: '12px 10px', fontWeight: 600 }}>
                    {dec.shipment_number || 'Direct Consignment'}
                  </td>
                  <td style={{ padding: '12px 10px' }}>{dec.declaration_type}</td>
                  <td style={{ padding: '12px 10px' }}>{dec.customs_office}</td>
                  <td style={{ padding: '12px 10px' }}>
                    <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>{dec.hs_code_summary}</span>
                  </td>
                  <td style={{ padding: '12px 10px', fontWeight: 700 }}>
                    ${parseFloat(dec.customs_duty_amount).toLocaleString()} {dec.currency}
                  </td>
                  <td style={{ padding: '12px 10px' }}>
                    <span style={{
                      padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700,
                      backgroundColor: dec.status === 'CLEARED' ? 'rgba(22, 128, 60, 0.1)' : 'rgba(192, 57, 43, 0.1)',
                      color: dec.status === 'CLEARED' ? '#16803C' : '#C0392B'
                    }}>
                      {dec.status}
                    </span>
                  </td>
                  <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                    {dec.status !== 'CLEARED' ? (
                      <button
                        onClick={() => handleClearCustoms(dec.id)}
                        className="gs-btn-primary"
                        style={{ fontSize: '11px', padding: '6px 12px', backgroundColor: '#16803C' }}
                      >
                        Grant Out of Charge (Clear)
                      </button>
                    ) : (
                      <span style={{ fontSize: '12px', color: '#16803C', fontWeight: 600 }}>
                        ✓ Cleared by {dec.cleared_by_officer}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};


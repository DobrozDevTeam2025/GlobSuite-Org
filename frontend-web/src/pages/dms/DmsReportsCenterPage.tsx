import React, { useEffect, useState } from 'react';
import { BarChart3, Download, RefreshCw } from 'lucide-react';
import { dmsApi } from './dms_api';
import { DmsStatusBadge } from './DmsStatusBadge';

const REPORT_TYPES = [
  { id: 'OTD_OTIF', label: 'On-Time Delivery (OTD) & OTIF Performance Matrix' },
  { id: 'FIRST_ATTEMPT_PARETO', label: 'First-Attempt Success & Failed Reason Pareto' },
  { id: 'PLAN_VS_ACTUAL', label: 'Plan vs. Actual Route Variance' },
  { id: 'CARBON_ESG', label: 'Scope 1/2/3 Carbon Emissions & GLEC Ledger' },
  { id: 'COLD_CHAIN_HACCP', label: 'Cold Chain HACCP Temperature Excursion Log' },
  { id: 'HUB_DWELL_SLA', label: 'Hub Dwell, Dock Staging & Gate Turnaround SLA' },
  { id: 'COD_FLOAT_AGING', label: 'COD Collection, Driver Float & Discrepancy Aging' },
  { id: 'PUDO_UTILIZATION', label: 'PUDO & Smart Locker Compartment Utilization' },
  { id: 'DELIVERY_COST_BREAKDOWN', label: 'Delivery Cost Breakdown (Base, Fuel, Accessorials)' },
];

export const DmsReportsCenterPage: React.FC = () => {
  const [selectedReport, setSelectedReport] = useState('OTD_OTIF');
  const [data, setData] = useState<{ report_type: string; headers: string[]; rows: any[][] } | null>(null);
  const [loading, setLoading] = useState(false);

  const loadReport = async (rt: string) => {
    setLoading(true);
    try {
      const res = await dmsApi.getReport(rt);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(selectedReport);
  }, [selectedReport]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="dms-card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}>
            <BarChart3 size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>DMS Executive &amp; Compliance Reports Center</h1>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="dms-btn" onClick={() => loadReport(selectedReport)} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button className="dms-btn dms-btn-teal" onClick={() => dmsApi.downloadReportExport(selectedReport, 'csv')}>
            <Download size={14} /> Export CSV
          </button>
          <button className="dms-btn dms-btn-primary" onClick={() => dmsApi.downloadReportExport(selectedReport, 'pdf')}>
            <Download size={14} /> Export PDF
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '8px' }}>
        {REPORT_TYPES.map((r) => (
          <button
            key={r.id}
            onClick={() => setSelectedReport(r.id)}
            className={`dms-btn ${selectedReport === r.id ? 'dms-btn-primary' : ''}`}
            style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '10px 12px' }}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="dms-table-wrap">
        <table className="dms-table">
          <thead>
            <tr>
              {(data?.headers || ['Loading...']).map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(data?.rows || []).map((row, idx) => (
              <tr key={idx}>
                {row.map((cell, ci) => (
                  <td key={ci}>
                    {['ON_TIME', 'PENDING_OR_LATE', 'EXCURSION', 'OK', 'RECONCILED', 'COLLECTED', 'PENDING', 'DISCREPANCY', 'DELIVERED'].includes(String(cell)) ? (
                      <DmsStatusBadge status={String(cell)} />
                    ) : (
                      String(cell)
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {(!data?.rows || data.rows.length === 0) && (
              <tr>
                <td colSpan={data?.headers?.length || 1} style={{ textAlign: 'center', padding: '24px', color: '#5B6B7A' }}>
                  No records match this report scope yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

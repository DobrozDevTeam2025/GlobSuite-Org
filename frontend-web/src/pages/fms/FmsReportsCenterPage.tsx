import React, { useEffect, useState } from 'react';
import { BarChart3, Download, RefreshCw } from 'lucide-react';
import { fmsApi } from './fms_api';
import { FmsStatusBadge } from './FmsStatusBadge';

const FMS_REPORT_CATALOGUE = [
  { id: 'UTILISATION_DOWNTIME', label: '1. Fleet Utilisation & Downtime Breakdown' },
  { id: 'TCO_COST_PER_KM', label: '2. Total Cost of Ownership (TCO) & Cost/km' },
  { id: 'GLEC_CARBON', label: '3. GLEC / ISO 14083 Scope 1 & 2 Carbon Emissions' },
  { id: 'DASHCAM_SAFETY', label: '4. AI Dashcam Safety & Coaching Ledger' },
  { id: 'CABOTAGE_AUDIT', label: '5. Cabotage Operations & Cross-Border Regulatory Audit' },
  { id: 'REEFER_HACCP', label: '6. Reefer HACCP Cold Chain Excursion Log' },
  { id: 'FUEL_THEFT_AUDIT', label: '7. Fuel Theft, Siphoning & Card Mileage Discrepancy' },
  { id: 'TYRE_CPK_RETREAD', label: '8. Tyre Wear, CPK & Retread Casing Lifecycle' },
  { id: 'EV_CHARGING_DEMAND', label: '9. EV Charging Efficiency & Depot Peak Demand' },
  { id: 'WORKSHOP_PRODUCTIVITY', label: '10. Workshop Productivity, Labour & Parts Wait' },
  { id: 'TOLL_PREPASS_RECON', label: '11. Electronic Toll & PrePass Re-Billing Reconciliation' },
];

export const FmsReportsCenterPage: React.FC = () => {
  const [selectedReport, setSelectedReport] = useState('UTILISATION_DOWNTIME');
  const [data, setData] = useState<{ report_type: string; headers: string[]; rows: any[][]; generated_at_utc?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const loadReport = async (rt: string) => {
    setLoading(true);
    try {
      const res = await fmsApi.getReport(rt);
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
      <div className="fms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}>
            <BarChart3 size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>Fleet Analytics &amp; Reports Center</h1>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => loadReport(selectedReport)} className="fms-btn">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button type="button" onClick={() => fmsApi.downloadReportExport(selectedReport, 'csv')} className="fms-btn fms-btn-teal">
            <Download size={14} /> Export CSV
          </button>
          <button type="button" onClick={() => fmsApi.downloadReportExport(selectedReport, 'pdf')} className="fms-btn fms-btn-primary">
            <Download size={14} /> Export PDF
          </button>
        </div>
      </div>

      <div className="fms-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {FMS_REPORT_CATALOGUE.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setSelectedReport(r.id)}
            className={`fms-btn ${selectedReport === r.id ? 'fms-btn-primary' : ''}`}
            style={{ fontSize: '11.5px', padding: '6px 10px' }}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="fms-table-wrap">
        <table className="fms-table">
          <thead>
            <tr>
              {(data?.headers || []).map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data && data.rows.length > 0 ? (
              data.rows.map((row, idx) => (
                <tr key={idx}>
                  {row.map((cell, ci) => (
                    <td key={ci}>
                      {typeof cell === 'string' && ['OK', 'ALERT', 'VALID', 'ACTIVE', 'YES', 'CLEAN'].includes(cell.toUpperCase())
                        ? <FmsStatusBadge status={cell} />
                        : String(cell)}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={data?.headers.length || 5} style={{ textAlign: 'center', padding: '24px', color: '#5B6B7A' }}>
                  {loading ? 'Loading report dataset...' : 'No records found for this report criteria.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

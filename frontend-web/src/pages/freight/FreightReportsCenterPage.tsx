import React, { useEffect, useState } from 'react';
import { BarChart3, Download, RefreshCw } from 'lucide-react';
import { freightApi } from './freight_api';
import { FreightStatusBadge } from './FreightStatusBadge';

const FREIGHT_REPORT_CATALOGUE = [
  { id: 'CBAM_EMISSIONS', label: '1. EU CBAM Embedded Emissions & Liability' },
  { id: 'EUDR_DEFORESTATION', label: '2. EUDR Due Diligence & Geolocation' },
  { id: 'OSRA_DD_DISPUTES', label: '3. FMC OSRA 2022 D&D Dispute Recovery' },
  { id: 'DUTY_DRAWBACK_REFUND', label: '4. Duty Drawback & Refund Recovery' },
  { id: 'BUYER_CONSOL_PO', label: "5. Buyer's Consol PO Fill Rate & SLA" },
  { id: 'ULD_CONTOUR_LOSS', label: '6. Air Cargo ULD Utilization & Contour Loss' },
  { id: 'GENERAL_AVERAGE_EXPOSURE', label: '7. General Average & Salvage Exposure' },
  { id: 'FX_HEDGING_EXPOSURE', label: '8. FX Exposure & Forward Contract Utilization' },
  { id: 'LANE_PROFITABILITY', label: '9. Trade Lane Profitability & GP Variance' },
  { id: 'REGULATORY_MANIFESTS', label: '10. Regulatory Manifests (AMS/ISF/ICS2/AFR)' },
  { id: 'GLEC_CARBON_SCOPE3', label: '11. GLEC / ISO 14083 Scope 3 Carbon Ledger' },
  { id: 'CARRIER_ROLLOVER_LOSS', label: '12. Carrier Rollover & Blank Sailing Loss' },
  { id: 'IATA_CASS_RECON', label: '13. IATA CASS & Airline Billing Reconciliation' },
  { id: 'AGENT_PROFIT_SHARE', label: '14. Overseas Agent 50/50 Profit-Share & Offset' },
  { id: 'CUSTOMER_SLA_OTIF', label: '15. Customer SLA & OTIF Transit Scorecard' },
];

export const FreightReportsCenterPage: React.FC = () => {
  const [selectedReport, setSelectedReport] = useState('LANE_PROFITABILITY');
  const [data, setData] = useState<{ report_type: string; headers: string[]; rows: any[][]; generated_at_utc?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const loadReport = async (rt: string) => {
    setLoading(true);
    try {
      const res = await freightApi.getReport(rt);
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
      <div className="frt-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}>
            <BarChart3 size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>Executive &amp; Compliance Reports Center</h1>
            <div style={{ fontSize: '12px', color: '#5B6B7A' }}>
              15 Enterprise Forwarding, Customs, Sustainability &amp; Financial Suites (CSV/PDF Export)
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => loadReport(selectedReport)} className="frt-btn">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button type="button" onClick={() => freightApi.downloadReportExport(selectedReport, 'csv')} className="frt-btn frt-btn-teal">
            <Download size={14} /> Export CSV
          </button>
          <button type="button" onClick={() => freightApi.downloadReportExport(selectedReport, 'pdf')} className="frt-btn frt-btn-primary">
            <Download size={14} /> Export PDF
          </button>
        </div>
      </div>

      <div className="frt-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {FREIGHT_REPORT_CATALOGUE.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setSelectedReport(r.id)}
            className={`frt-btn ${selectedReport === r.id ? 'frt-btn-primary' : ''}`}
            style={{ fontSize: '11.5px', padding: '6px 10px' }}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="frt-table-wrap">
        <table className="frt-table">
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
                      {typeof cell === 'string' && ['VERIFIED', 'ISSUED', 'SETTLED', 'APPROVED_FOR_REFUND', 'DISPUTE_FILED', 'ASSESSMENT_COMPLETE', 'ZERO_DEFORESTATION_OK', 'CLEAN_PRESENTATION', 'GUARANTEE_ISSUED', 'OPEN'].includes(cell.toUpperCase())
                        ? <FreightStatusBadge status={cell} />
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

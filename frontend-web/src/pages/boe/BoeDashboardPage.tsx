import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  FileText,
  Scale,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { BoeDashboardMetrics, BoeDeclaration } from './boe_types';
import { BoeStatusBadge } from './BoeStatusBadge';

interface Props {
  metrics: BoeDashboardMetrics | null;
  declarations: BoeDeclaration[];
  onNavigateTab: (tab: string) => void;
  onSelectDeclaration: (decl: BoeDeclaration) => void;
}

export const BoeDashboardPage: React.FC<Props> = ({
  metrics,
  declarations,
  onNavigateTab,
  onSelectDeclaration,
}) => {
  const kpis = [
    {
      label: 'Open BOEs / Declarations',
      value: metrics?.open_boes ?? 0,
      sub: `${metrics?.total_boes ?? 0} total filings`,
      icon: FileText,
      color: '#12304A',
      tab: 'register',
    },
    {
      label: 'Total Declared Value',
      value: `$${Number(metrics?.total_declared_value || 0).toLocaleString()}`,
      sub: `Released: ${metrics?.released_boes ?? 0}`,
      icon: TrendingUp,
      color: '#167D9A',
      tab: 'register',
    },
    {
      label: 'Official Assessment vs Estimate',
      value: Number(metrics?.official_assessment_total || 0).toLocaleString(),
      sub: `Est: ${Number(metrics?.internal_estimate_total || 0).toLocaleString()} (Non-Official)`,
      icon: Scale,
      color: '#3B82B8',
      tab: 'finance',
    },
    {
      label: 'Pending Duty Balance',
      value: Number(metrics?.pending_duty_total || 0).toLocaleString(),
      sub: `Verified Paid: ${Number(metrics?.verified_payments_total || 0).toLocaleString()}`,
      icon: DollarSign,
      color: '#2E8B57',
      tab: 'finance',
    },
    {
      label: 'Open Customs Queries',
      value: metrics?.open_queries ?? 0,
      sub: `${metrics?.overdue_queries ?? 0} overdue deadlines`,
      icon: AlertTriangle,
      color: '#E6A23C',
      tab: 'operations',
    },
    {
      label: 'Examinations & Active Holds',
      value: `${metrics?.active_examinations ?? 0} / ${metrics?.active_holds ?? 0}`,
      sub: 'Inspections / Holds',
      icon: ShieldCheck,
      color: '#D9534F',
      tab: 'operations',
    },
    {
      label: 'Pending Documents',
      value: metrics?.pending_documents ?? 0,
      sub: 'Checklist & uploads due',
      icon: ClipboardList,
      color: '#167D9A',
      tab: 'documents',
    },
    {
      label: 'Post-Clearance Audit Cases',
      value: metrics?.open_audit_cases ?? 0,
      sub: 'Active compliance cases',
      icon: CheckCircle2,
      color: '#12304A',
      tab: 'governance',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="boe-alert-info" role="note">
        <strong>Jurisdictional & Compliance Notice:</strong> GlobSuite BOE Management separates internal preparation status and non-official duty estimates from official customs authority responses and assessments. Electronic submissions require an authorised customs broker or configured gateway channel, and AI/OCR outputs require qualified human review.
      </div>

      {/* KPI Cards */}
      <div className="boe-grid-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              onClick={() => onNavigateTab(kpi.tab)}
              className="boe-card"
              style={{ textAlign: 'left', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}
            >
              <div>
                <div style={{ fontSize: '12px', fontWeight: 600, opacity: 0.78 }}>{kpi.label}</div>
                <div style={{ fontSize: '22px', fontWeight: 700, color: kpi.color, marginTop: '6px' }}>{kpi.value}</div>
                <div style={{ fontSize: '11.5px', opacity: 0.72, marginTop: '4px' }}>{kpi.sub}</div>
              </div>
              <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: `${kpi.color}18`, color: kpi.color }}>
                <Icon size={20} aria-hidden="true" />
              </div>
            </button>
          );
        })}
      </div>

      <div className="boe-grid-2">
        {/* Status Distribution */}
        <div className="boe-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A' }}>Declaration Lifecycle Distribution</h3>
            <button className="boe-btn-outline" onClick={() => onNavigateTab('register')}>Open Register</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(metrics?.status_breakdown || []).length === 0 ? (
              <div style={{ fontSize: '13px', opacity: 0.7 }}>No declarations recorded yet in this tenant scope.</div>
            ) : (
              (metrics?.status_breakdown || []).map((row) => {
                const pct = metrics?.total_boes ? Math.round((row.count / metrics.total_boes) * 100) : 0;
                return (
                  <div key={row.internal_status}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '4px' }}>
                      <BoeStatusBadge status={row.internal_status} />
                      <strong>{row.count} ({pct}%)</strong>
                    </div>
                    <div style={{ height: '7px', backgroundColor: '#EEF2F6', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', backgroundColor: '#167D9A' }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Active Declarations Queue */}
        <div className="boe-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A' }}>Recent Import Declarations</h3>
            <button className="boe-btn-teal" onClick={() => onNavigateTab('import-files')}>New Import File</button>
          </div>
          <div className="boe-table-wrap">
            <table className="boe-table">
              <thead>
                <tr>
                  <th>Internal BOE</th>
                  <th>Importer</th>
                  <th>Internal Status</th>
                  <th>Official Status</th>
                </tr>
              </thead>
              <tbody>
                {declarations.slice(0, 6).map((d) => (
                  <tr
                    key={d.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      onSelectDeclaration(d);
                      onNavigateTab('register');
                    }}
                  >
                    <td>
                      <div style={{ fontWeight: 700, color: '#12304A' }}>{d.internal_boe_number}</div>
                      <div style={{ fontSize: '11px', opacity: 0.7 }}>{d.country_code} • {d.customs_office_code}</div>
                    </td>
                    <td>{d.importer_name || '-'}</td>
                    <td><BoeStatusBadge status={d.internal_status} /></td>
                    <td><BoeStatusBadge status={d.official_customs_status} /></td>
                  </tr>
                ))}
                {declarations.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '20px', opacity: 0.7 }}>
                      No BOE declarations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

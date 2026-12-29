import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Building2,
  GitFork,
  Navigation,
  Truck,
  TrendingUp,
  UserCheck,
  FileText,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { tmsApi } from './tms_api';

export const TmsPersonaDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const personas = [
    { code: 'SUPER_ADMIN', name: 'Platform Super Admin', badge: 'PLATFORM ROOT', icon: ShieldCheck },
    { code: 'COMPANY_ADMIN', name: 'Company Admin', badge: 'ENTERPRISE HQ', icon: Building2 },
    { code: 'BRANCH_MANAGER', name: 'Branch Manager', badge: 'REGIONAL DEPOT', icon: GitFork },
    { code: 'OPERATIONS_MANAGER', name: 'Operations Manager', badge: 'OPERATIONS', icon: Layers },
    { code: 'FREIGHT_MANAGER', name: 'Freight Manager', badge: 'FREIGHT FORWARDING', icon: Truck },
    { code: 'SALES_MANAGER', name: 'Sales Manager', badge: 'SALES PIPELINE', icon: TrendingUp },
    { code: 'SALES_EXECUTIVE', name: 'Sales Executive', badge: 'COMMERCIAL RFQ', icon: FileText },
    { code: 'TRANSPORT_PLANNER', name: 'Transport Planner', badge: 'ROUTE & LOAD', icon: Navigation },
    { code: 'FLEET_MANAGER', name: 'Fleet Manager', badge: 'FLEET TELEMATICS', icon: Truck },
    { code: 'DRIVER', name: 'Commercial Driver', badge: 'MOBILE ePOD', icon: UserCheck },
    { code: 'WAREHOUSE_MANAGER', name: 'Warehouse Manager', badge: 'WMS CROSS-DOCK', icon: Layers },
    { code: 'CUSTOMS_EXECUTIVE', name: 'Customs Executive', badge: 'CUSTOMS & BOE', icon: ShieldCheck },
    { code: 'FINANCE_MANAGER', name: 'Finance Manager', badge: 'FINANCE & AUDIT', icon: DollarSign },
    { code: 'ACCOUNTANT', name: 'Accountant', badge: 'SETTLEMENTS', icon: FileText },
    { code: 'CUSTOMER', name: 'Consignee / Customer', badge: 'SELF-SERVICE PORTAL', icon: CheckCircle2 },
    { code: 'CARRIER_VENDOR', name: 'Carrier / Vendor', badge: 'EXTRANET', icon: Truck },
    { code: 'AUDITOR', name: 'Compliance Auditor', badge: 'IMMUTABLE AUDIT', icon: ShieldCheck },
  ];

  const [selectedPersona, setSelectedPersona] = useState<string>('OPERATIONS_MANAGER');
  const [data, setData] = useState<any>(null);
  const [matrix, setMatrix] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadPersonaData = async (role: string) => {
    setLoading(true);
    try {
      const [res, mat] = await Promise.all([
        tmsApi.getPersonaDashboard(role),
        tmsApi.getPermissionsMatrix().catch(() => null),
      ]);
      setData(res);
      if (mat) setMatrix(mat);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPersonaData(selectedPersona);
  }, [selectedPersona]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{
              backgroundColor: 'rgba(37, 99, 235, 0.1)',
              color: 'var(--gs-primary-blue)',
              padding: '3px 8px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 700
            }}>
              ROLE-BASED GOVERNANCE & ACCESS CONTROL
            </span>
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--gs-text-primary)' }}>
            Persona-Specific Dashboard Engine
          </h1>
        </div>

        <button onClick={() => loadPersonaData(selectedPersona)} className="gs-btn-secondary">
          <RefreshCw size={15} />
          <span>Refresh Live Persona</span>
        </button>
      </div>

      {/* 17 Persona Switcher Horizontal Pill Strip */}
      <div className="gs-card" style={{ padding: '16px' }}>
        <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--gs-text-secondary)', marginBottom: '10px' }}>
          Switch Active Operational Persona (17 Roles):
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {personas.map((p) => {
            const isSelected = selectedPersona === p.code;
            const Icon = p.icon;
            return (
              <button
                key={p.code}
                onClick={() => setSelectedPersona(p.code)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '20px',
                  border: isSelected ? '1px solid var(--gs-primary-blue)' : '1px solid var(--gs-border)',
                  backgroundColor: isSelected ? 'var(--gs-primary-blue)' : 'var(--gs-bg)',
                  color: isSelected ? '#FFFFFF' : 'var(--gs-text-primary)',
                  fontSize: '12px',
                  fontWeight: isSelected ? 700 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <Icon size={14} />
                <span>{p.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Persona Active Profile Header */}
      {data && (
        <div className="gs-card" style={{ padding: '24px', borderLeft: '6px solid var(--gs-primary-blue)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <span style={{
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                color: 'var(--gs-primary-blue)',
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 700
              }}>
                ACTIVE CONTEXT: {data.role_code}
              </span>
              <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--gs-text-primary)', marginTop: '8px' }}>
                {personas.find(p => p.code === data.role_code)?.name} Workspace
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                Signed in as <strong>{data.user_name}</strong> • Tenant: <strong>{data.company_name}</strong>
              </p>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>SERVER TIMESTAMP</div>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>{new Date(data.server_time).toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}

      {/* Persona Tailored KPIs */}
      {data?.kpis && data.kpis.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
          {data.kpis.map((kpi: any, idx: number) => (
            <div key={idx} className="gs-card" style={{ padding: '18px', borderLeft: '4px solid #2563EB' }}>
              <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>
                {kpi.label.toUpperCase()}
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: 'var(--gs-text-primary)' }}>
                {kpi.value}
              </div>
              {kpi.change && (
                <div style={{ fontSize: '12px', color: '#16803C', marginTop: '4px' }}>
                  {kpi.change}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Role-Specific Work Queue */}
      {data?.work_queue && data.work_queue.length > 0 && (
        <div className="gs-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px', color: 'var(--gs-text-primary)' }}>
            Permitted Operational Tasks & Work Queue
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {data.work_queue.map((task: any, idx: number) => (
              <div
                key={idx}
                style={{
                  padding: '14px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--gs-bg)',
                  border: '1px solid var(--gs-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--gs-primary-blue)', fontSize: '14px' }}>
                    {task.shipment_number || task.title || task.declaration_number}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                    {task.route || task.hs_code || `Customer: ${task.customer}`} • Status: <strong>{task.status}</strong>
                  </div>
                </div>

                <button
                  onClick={() => navigate('/tms/shipments')}
                  className="gs-btn-primary"
                  style={{ fontSize: '12px', padding: '6px 14px' }}
                >
                  {task.action || 'Execute Action'} <ArrowRight size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {matrix?.roles && (
        <div className="gs-card" style={{ padding: '20px', overflowX: 'auto' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '10px', color: '#12304A' }}>
            Multimodal TMS RBAC Permission Matrix ({Object.keys(matrix.roles).length} Configured Roles)
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#F5F7FA', borderBottom: '1px solid #DCE3EA', textAlign: 'left' }}>
                <th style={{ padding: '8px' }}>Role Code</th>
                <th style={{ padding: '8px' }}>Permitted Actions</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(matrix.roles).map(([roleCode, actions]: [string, any]) => (
                <tr key={roleCode} style={{ borderBottom: '1px solid #DCE3EA' }}>
                  <td style={{ padding: '7px 8px', fontWeight: 700, color: '#12304A' }}>{roleCode}</td>
                  <td style={{ padding: '7px 8px', color: '#263746' }}>{Array.isArray(actions) ? actions.join(', ') : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};


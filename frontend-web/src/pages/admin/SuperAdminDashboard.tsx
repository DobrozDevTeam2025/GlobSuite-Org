import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import {
  Building2,
  KeyRound,
  DollarSign,
  Clock,
  ArrowUpRight,
  CheckCircle,
  XCircle,
  Radio,
  FileCheck2,
  Users,
  Ship,
  Truck,
  PackageCheck,
  Warehouse
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

export const SuperAdminDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [pendingCompanies, setPendingCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const res = await apiClient.get('/reports/dashboard/super-admin/');
      setData(res.data);

      const compRes = await apiClient.get('/companies/?status=pending');
      setPendingCompanies(compRes.data.results || compRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleApprove = async (id: number) => {
    try {
      await apiClient.post(`/companies/${id}/approve/`);
      fetchDashboardData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Approval failed');
    }
  };

  const handleReject = async (id: number) => {
    try {
      await apiClient.post(`/companies/${id}/reject/`);
      fetchDashboardData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Rejection failed');
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading GlobSuite Master Analytics...</div>;
  }

  const kpis = data?.kpis || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Top Banner */}
      <div>
        <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
          GlobSuite Central Management Authority
        </h1>
      </div>

      {/* KPI Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '18px' }}>
        <div className="gs-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gs-text-secondary)' }}>Total Companies</span>
            <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(37, 99, 235, 0.1)', color: '#2563EB' }}>
              <Building2 size={18} />
            </div>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '12px' }}>{kpis.total_companies || 0}</div>
          <div style={{ fontSize: '12px', color: '#16A34A', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '6px' }}>
            <span>{kpis.active_companies || 0} Active</span> • <span style={{ color: '#D97706' }}>{kpis.pending_registrations || 0} Pending</span>
          </div>
        </div>

        <div className="gs-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gs-text-secondary)' }}>Active Licenses</span>
            <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(22, 163, 74, 0.1)', color: '#16A34A' }}>
              <KeyRound size={18} />
            </div>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '12px' }}>{kpis.active_licenses || 0}</div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '6px' }}>
            <Radio size={12} style={{ display: 'inline', marginRight: '4px', color: '#16A34A' }} />
            {kpis.online_licenses || 0} Online • {kpis.offline_licenses || 0} Air-Gapped
          </div>
        </div>

        <div className="gs-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gs-text-secondary)' }}>Settled Revenue</span>
            <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(13, 148, 136, 0.1)', color: '#0D9488' }}>
              <DollarSign size={18} />
            </div>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '12px' }}>
            ${(kpis.total_revenue || 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '12px', color: '#0D9488', marginTop: '6px' }}>
            Commissions Paid: ${(kpis.pending_commissions || 0).toLocaleString()}
          </div>
        </div>

        <div className="gs-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gs-text-secondary)' }}>Software Products</span>
            <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(217, 119, 6, 0.1)', color: '#D97706' }}>
              <FileCheck2 size={18} />
            </div>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '12px' }}>{kpis.total_products || 5}</div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '6px' }}>
            {kpis.total_allocated_units || 0} Units in Circulation
          </div>
        </div>
      </div>

      {/* Enterprise Suite Launchers */}
      <div className="gs-card" style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>GlobSuite Operational Workspaces</h3>
          <span style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>Direct multi-tenant module launchers</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
          <Link to="/oms" style={{ textDecoration: 'none', color: 'inherit', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--gs-border)', backgroundColor: 'var(--gs-hover-bg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <PackageCheck size={18} color="#2563EB" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '13.5px' }}>Order Management (OMS)</div>
                <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Capture, ATP &amp; Allocation</div>
              </div>
            </div>
            <ArrowUpRight size={15} color="#2563EB" />
          </Link>
          <Link to="/scm" style={{ textDecoration: 'none', color: 'inherit', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--gs-border)', backgroundColor: 'var(--gs-hover-bg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <PackageCheck size={18} color="#0F9D8A" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '13.5px' }}>Supply Chain Management (SCM)</div>
                <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>S&amp;OP, Planning &amp; Procurement</div>
              </div>
            </div>
            <ArrowUpRight size={15} color="#0F9D8A" />
          </Link>
          <Link to="/lms" style={{ textDecoration: 'none', color: 'inherit', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--gs-border)', backgroundColor: 'var(--gs-hover-bg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Ship size={18} color="#123456" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '13.5px' }}>Logistics Management (LMS)</div>
                <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Control Tower &amp; Orchestration</div>
              </div>
            </div>
            <ArrowUpRight size={15} color="#123456" />
          </Link>
          <Link to="/tms" style={{ textDecoration: 'none', color: 'inherit', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--gs-border)', backgroundColor: 'var(--gs-hover-bg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Truck size={18} color="#12304A" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '13.5px' }}>Transport Management (TMS)</div>
                <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Multimodal, Legs &amp; ePOD</div>
              </div>
            </div>
            <ArrowUpRight size={15} color="#12304A" />
          </Link>
          <Link to="/wms" style={{ textDecoration: 'none', color: 'inherit', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--gs-border)', backgroundColor: 'var(--gs-hover-bg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Warehouse size={18} color="#B7791F" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '13.5px' }}>Warehouse Management (WMS)</div>
                <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Inventory, Dock &amp; Yard</div>
              </div>
            </div>
            <ArrowUpRight size={15} color="#B7791F" />
          </Link>
          <Link to="/fms" style={{ textDecoration: 'none', color: 'inherit', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--gs-border)', backgroundColor: 'var(--gs-hover-bg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Truck size={18} color="#0F9D8A" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '13.5px' }}>Fleet Management (FMS)</div>
                <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Vehicles, Drivers &amp; Telematics</div>
              </div>
            </div>
            <ArrowUpRight size={15} color="#0F9D8A" />
          </Link>
          <Link to="/dms" style={{ textDecoration: 'none', color: 'inherit', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--gs-border)', backgroundColor: 'var(--gs-hover-bg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <PackageCheck size={18} color="#2563EB" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '13.5px' }}>Delivery Management (DMS)</div>
                <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Last-Mile Dispatch, Hubs &amp; ePOD</div>
              </div>
            </div>
            <ArrowUpRight size={15} color="#2563EB" />
          </Link>
        </div>
      </div>

      {/* Main Grid: Revenue Trends Chart & Distribution Tier Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        {/* Revenue Trend Chart */}
        <div className="gs-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Monthly License & Revenue Trajectory</h3>
            </div>
          </div>
          <div style={{ height: '260px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.revenue_trends || []}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--gs-border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--gs-text-secondary)" fontSize={12} tickLine={false} />
                <YAxis stroke="var(--gs-text-secondary)" fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--gs-card-bg)', border: '1px solid var(--gs-border)', borderRadius: '8px' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Distribution Tiers Summary */}
        <div className="gs-card">
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Distribution Tiers</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: '8px', backgroundColor: 'var(--gs-hover-bg)' }}>
              <span style={{ fontSize: '13px', fontWeight: 500 }}>Master Distributors</span>
              <span className="gs-badge gs-badge-info">{kpis.total_master_distributors || 1}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: '8px', backgroundColor: 'var(--gs-hover-bg)' }}>
              <span style={{ fontSize: '13px', fontWeight: 500 }}>Regional Distributors</span>
              <span className="gs-badge gs-badge-info">{kpis.total_distributors || 1}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: '8px', backgroundColor: 'var(--gs-hover-bg)' }}>
              <span style={{ fontSize: '13px', fontWeight: 500 }}>Value-Added Resellers</span>
              <span className="gs-badge gs-badge-info">{kpis.total_resellers || 1}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: '8px', backgroundColor: 'var(--gs-hover-bg)' }}>
              <span style={{ fontSize: '13px', fontWeight: 500 }}>End Enterprise Clients</span>
              <span className="gs-badge gs-badge-success">{kpis.total_customers || 2}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pending Approvals Table */}
      <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--gs-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Pending Company Registrations</h3>
          </div>
          <span className="gs-badge gs-badge-warning">{pendingCompanies.length} Action Needed</span>
        </div>

        {pendingCompanies.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--gs-text-secondary)', fontSize: '14px' }}>
            ✓ All registered companies have been reviewed. No pending approvals.
          </div>
        ) : (
          <table className="gs-table">
            <thead>
              <tr>
                <th>Company Name</th>
                <th>Registration ID</th>
                <th>Country</th>
                <th>Type</th>
                <th>Submitted Email</th>
                <th style={{ textAlign: 'right' }}>Review Action</th>
              </tr>
            </thead>
            <tbody>
              {pendingCompanies.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600 }}>{c.name}</td>
                  <td>{c.registration_number}</td>
                  <td>{c.country}</td>
                  <td>
                    <span className="gs-badge gs-badge-info">{c.company_type_details?.name || 'Customer'}</span>
                  </td>
                  <td>{c.business_email}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '8px' }}>
                      <button
                        onClick={() => handleApprove(c.id)}
                        className="gs-btn-primary"
                        style={{ padding: '6px 12px', fontSize: '12px', backgroundColor: '#16A34A' }}
                      >
                        <CheckCircle size={14} /> Approve
                      </button>
                      <button
                        onClick={() => handleReject(c.id)}
                        className="gs-btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '12px', color: '#DC2626' }}
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};


import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Package, GitFork, KeyRound, DollarSign, Users, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const DistributorDashboard: React.FC = () => {
  const { company } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/reports/dashboard/distributor/')
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading Distributor Overview...</div>;
  }

  const kpis = data?.kpis || {};
  const allocations = data?.allocations || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div>
        <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
          Distributor Operations Hub
        </h1>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
        <div className="gs-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gs-text-secondary)' }}>Downstream Nodes</span>
            <GitFork size={18} color="#2563EB" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '12px' }}>
            {(kpis.sub_distributors_count || 0) + (kpis.resellers_count || 0) + (kpis.customers_count || 0)}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>
            {kpis.sub_distributors_count || 0} Sub-Dist • {kpis.customers_count || 0} Customers
          </div>
        </div>

        <div className="gs-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gs-text-secondary)' }}>Active Licenses</span>
            <KeyRound size={18} color="#16A34A" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '12px' }}>{kpis.active_licenses || 0}</div>
          <div style={{ fontSize: '12px', color: '#16A34A', marginTop: '4px' }}>Operational in Market</div>
        </div>

        <div className="gs-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gs-text-secondary)' }}>Commissions Earned</span>
            <DollarSign size={18} color="#0D9488" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '12px' }}>
            ${(kpis.total_commissions_earned || 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '12px', color: '#0D9488', marginTop: '4px' }}>Settled to Account</div>
        </div>
      </div>

      {/* Product Allocations Table */}
      <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--gs-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Allocated Software Product Quotas</h3>
          </div>
          <Link to="/products" className="gs-btn-primary" style={{ fontSize: '13px' }}>
            Redistribute Quota
          </Link>
        </div>

        <table className="gs-table">
          <thead>
            <tr>
              <th>Product Name</th>
              <th>Product Code</th>
              <th>Allocated Quota</th>
              <th>Issued Licenses</th>
              <th>Remaining Available</th>
              <th>Utilization Status</th>
            </tr>
          </thead>
          <tbody>
            {allocations.map((alloc: any, idx: number) => {
              const remaining = alloc.allocated_licenses_quota - alloc.used_licenses_count;
              const percent = Math.round((alloc.used_licenses_count / (alloc.allocated_licenses_quota || 1)) * 100);
              return (
                <tr key={idx}>
                  <td style={{ fontWeight: 600 }}>{alloc.product__name}</td>
                  <td><code>{alloc.product__code}</code></td>
                  <td>{alloc.allocated_licenses_quota} units</td>
                  <td>{alloc.used_licenses_count} units</td>
                  <td style={{ fontWeight: 700, color: remaining > 0 ? '#16A34A' : '#DC2626' }}>
                    {remaining} available
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ flex: 1, height: '8px', borderRadius: '4px', backgroundColor: 'var(--gs-hover-bg)', overflow: 'hidden' }}>
                        <div style={{ width: `${percent}%`, height: '100%', backgroundColor: percent > 80 ? '#D97706' : '#2563EB' }} />
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 600 }}>{percent}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};


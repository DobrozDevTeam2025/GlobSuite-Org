import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import { ShieldCheck, Package, Users, Calendar, KeyRound, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const CustomerDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/reports/dashboard/customer/')
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading Enterprise Tenant Dashboard...</div>;
  }

  const company = data?.company || {};
  const licenses = data?.active_licenses || [];
  const subscription = data?.subscription;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div>
        <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
          Welcome, {company.name}
        </h1>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
        <div className="gs-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gs-text-secondary)' }}>Licensed Products</span>
            <Package size={18} color="#2563EB" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '12px' }}>{licenses.length}</div>
          <div style={{ fontSize: '12px', color: '#16A34A', marginTop: '4px' }}>Fully Activated</div>
        </div>

        <div className="gs-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gs-text-secondary)' }}>Authorized Users</span>
            <Users size={18} color="#0D9488" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '12px' }}>{data?.total_users || 1}</div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>Registered Staff</div>
        </div>

        <div className="gs-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gs-text-secondary)' }}>Subscription Plan</span>
            <Calendar size={18} color="#D97706" />
          </div>
          <div style={{ fontSize: '20px', fontWeight: 800, marginTop: '16px' }}>
            {subscription?.plan_name || 'Enterprise Annual'}
          </div>
          <div style={{ fontSize: '12px', color: '#16A34A', marginTop: '4px' }}>Status: {subscription?.status || 'Active'}</div>
        </div>
      </div>

      {/* Active Software Licenses */}
      <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--gs-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Licensed Software Suites &amp; Active Feature Modules</h3>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Link to="/dms" className="gs-btn-primary" style={{ padding: '6px 12px', fontSize: '12px', textDecoration: 'none' }}>Open Delivery (DMS)</Link>
            <Link to="/fms" className="gs-btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', textDecoration: 'none' }}>Open Fleet (FMS)</Link>
            <Link to="/oms" className="gs-btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', textDecoration: 'none' }}>Open Orders (OMS)</Link>
            <Link to="/scm" className="gs-btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', textDecoration: 'none' }}>Open Supply Chain (SCM)</Link>
            <Link to="/lms" className="gs-btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', textDecoration: 'none' }}>Open Logistics (LMS)</Link>
            <Link to="/tms" className="gs-btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', textDecoration: 'none' }}>Open Transport (TMS)</Link>
            <Link to="/wms" className="gs-btn-secondary" style={{ padding: '6px 12px', fontSize: '12px', textDecoration: 'none' }}>Open Warehouse (WMS)</Link>
          </div>
        </div>

        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {licenses
            .filter((lic: any) => {
              const pname = (lic.product__name || '').toUpperCase();
              return pname.includes('DELIVERY') || pname.includes('DMS') || pname.includes('FLEET') || pname.includes('ORDER MANAGEMENT') || pname.includes('SUPPLY CHAIN') || pname.includes('LOGISTICS MANAGEMENT') || pname.includes('TRANSPORT MANAGEMENT') || pname.includes('WAREHOUSE MANAGEMENT') || pname.includes('FMS') || pname.includes('OMS') || pname.includes('SCM') || pname.includes('LMS') || pname.includes('TMS') || pname.includes('WMS');
            })
            .map((lic: any) => (
            <div
              key={lic.id}
              style={{
                border: '1px solid var(--gs-border)',
                borderRadius: '10px',
                padding: '20px',
                backgroundColor: 'var(--gs-hover-bg)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <div>
                  <h4 style={{ fontSize: '17px', fontWeight: 700 }}>{lic.product__name}</h4>
                  <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                    Key: <code style={{ color: 'var(--gs-primary-blue)', fontWeight: 600 }}>{lic.license_key}</code>
                  </div>
                </div>
                <span className="gs-badge gs-badge-success">Active & Verified ✓</span>
              </div>

              <div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--gs-text-secondary)', marginBottom: '8px' }}>
                  Permitted Modules:
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {(lic.allowed_modules || []).map((m: string) => (
                    <span
                      key={m}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        backgroundColor: 'var(--gs-card-bg)',
                        border: '1px solid var(--gs-border)',
                        fontSize: '12px',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <CheckCircle2 size={13} color="#16A34A" /> {m}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};


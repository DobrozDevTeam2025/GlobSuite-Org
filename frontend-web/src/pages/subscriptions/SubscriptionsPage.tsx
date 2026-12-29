import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import { CreditCard, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';

export const SubscriptionsPage: React.FC = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [activeSubscriptions, setActiveSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiClient.get('/subscriptions/plans/'),
      apiClient.get('/subscriptions/')
    ])
      .then(([planRes, subRes]) => {
        setPlans(planRes.data.results || planRes.data);
        setActiveSubscriptions(subRes.data.results || subRes.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading Subscription Plans...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div>
        <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
          Subscription Plans & Tiering
        </h1>
      </div>

      {/* Plan Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
        {plans.map(plan => (
          <div key={plan.id} className="gs-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span className="gs-badge gs-badge-info" style={{ textTransform: 'capitalize' }}>
                  {plan.billing_cycle}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>{plan.product_name}</span>
              </div>

              <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '8px' }}>{plan.name}</h3>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '16px' }}>
                <span style={{ fontSize: '28px', fontWeight: 800 }}>${parseFloat(plan.base_price).toLocaleString()}</span>
                <span style={{ color: 'var(--gs-text-secondary)', fontSize: '13px' }}>/{plan.billing_cycle}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid var(--gs-border)', paddingTop: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                  <CheckCircle2 size={16} color="#16A34A" /> Up to {plan.user_limit} User Seats
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                  <CheckCircle2 size={16} color="#16A34A" /> Up to {plan.device_limit} Bound Hardware Nodes
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                  <CheckCircle2 size={16} color="#16A34A" /> {plan.storage_limit_gb} GB Enterprise Storage
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                  <CheckCircle2 size={16} color="#16A34A" /> {plan.grace_period_days} Days Grace Period
                </div>
              </div>
            </div>

            <button className="gs-btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '24px' }}>
              Select Plan
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};


import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import { Percent, DollarSign, Tag, ShieldCheck } from 'lucide-react';

export const PricingPage: React.FC = () => {
  const [pricingRules, setPricingRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/billing/pricing-rules/')
      .then(res => setPricingRules(res.data.results || res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading Pricing Policies...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div>
        <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
          Hierarchical Pricing & Margin Schedule
        </h1>
      </div>

      <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="gs-table">
          <thead>
            <tr>
              <th>Software Product</th>
              <th>Wholesale Floor (GlobSuite)</th>
              <th>Master Dist Price</th>
              <th>Regional Dist Price</th>
              <th>Reseller Price</th>
              <th>End Customer MSRP</th>
              <th>Max Discount</th>
            </tr>
          </thead>
          <tbody>
            {pricingRules.map(rule => (
              <tr key={rule.id}>
                <td style={{ fontWeight: 700 }}>{rule.product_name}</td>
                <td style={{ color: '#2563EB', fontWeight: 600 }}>${parseFloat(rule.wholesale_price).toLocaleString()}</td>
                <td>${parseFloat(rule.distributor_price).toLocaleString()}</td>
                <td>${parseFloat(rule.sub_distributor_price).toLocaleString()}</td>
                <td>${parseFloat(rule.reseller_price).toLocaleString()}</td>
                <td style={{ fontWeight: 700, color: '#16A34A' }}>${parseFloat(rule.end_customer_price).toLocaleString()}</td>
                <td>
                  <span className="gs-badge gs-badge-warning">{rule.max_discount_percentage}% Max</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};


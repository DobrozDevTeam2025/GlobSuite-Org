import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { ShieldCheck, Building2, CheckCircle2, AlertCircle } from 'lucide-react';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const [distributors, setDistributors] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    company_name: '',
    registration_number: '',
    website: '',
    country: 'United States',
    state: '',
    city: '',
    address: '',
    industry: 'Logistics & Supply Chain',
    contact_person: '',
    business_email: '',
    mobile_number: '',
    password: '',
    confirm_password: '',
    company_type_code: 'end_customer',
    parent_distributor_id: '',
    requested_products: ['GLOBSUITE_TMS'],
    terms_accepted: false,
  });

  useEffect(() => {
    // Fetch potential parent distributors for selection
    apiClient.get('/companies/types/').catch(() => {});
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleProductToggle = (prodCode: string) => {
    setFormData(prev => {
      const exists = prev.requested_products.includes(prodCode);
      return {
        ...prev,
        requested_products: exists
          ? prev.requested_products.filter(p => p !== prodCode)
          : [...prev.requested_products, prodCode]
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (formData.password !== formData.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    if (!formData.terms_accepted) {
      setError("You must accept the terms and conditions.");
      return;
    }

    setLoading(true);
    try {
      const payload: any = {
        ...formData,
        parent_distributor_id: formData.parent_distributor_id ? parseInt(formData.parent_distributor_id) : null
      };
      await apiClient.post('/companies/signup/', payload);
      setSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.message || err.response?.data?.errors?.detail || 'Failed to submit registration.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', backgroundColor: 'var(--gs-bg)' }}>
        <div className="gs-card" style={{ maxWidth: '520px', textAlign: 'center', padding: '40px' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'rgba(22, 163, 74, 0.1)', color: '#16A34A', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
            <CheckCircle2 size={32} />
          </div>
          <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '8px' }}>Registration Submitted!</h2>
          <p style={{ color: 'var(--gs-text-secondary)', fontSize: '14px', lineHeight: 1.6, marginBottom: '24px' }}>
            Thank you for registering <strong>{formData.company_name}</strong>. Your enterprise application has been queued for review by the GlobSuite licensing authority. You will receive an activation email once approved.
          </p>
          <button onClick={() => navigate('/login')} className="gs-btn-primary" style={{ margin: '0 auto' }}>
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', padding: '40px 20px', backgroundColor: 'var(--gs-bg)', display: 'flex', justifyContent: 'center' }}>
      <div className="gs-card" style={{ width: '100%', maxWidth: '800px', padding: '36px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
          <div style={{
            width: '50px',
            height: '50px',
            borderRadius: '12px',
            backgroundColor: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            padding: '3px',
            border: '1px solid var(--gs-border-color)',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
            flexShrink: 0
          }}>
            <img
              src="/logo-square.jpg"
              alt="Glob-Suite Logo"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 800 }}>Company Onboarding Application</h1>
          </div>
        </div>

        {error && (
          <div style={{ padding: '12px 16px', borderRadius: '8px', backgroundColor: 'rgba(220, 38, 38, 0.1)', color: '#DC2626', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Company Legal Name *</label>
              <input type="text" name="company_name" required value={formData.company_name} onChange={handleChange} className="gs-input" placeholder="Apex Logistics Corp" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Registration / Tax ID *</label>
              <input type="text" name="registration_number" required value={formData.registration_number} onChange={handleChange} className="gs-input" placeholder="REG-2026-US-89" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Account Relationship Type *</label>
              <select name="company_type_code" value={formData.company_type_code} onChange={handleChange} className="gs-input">
                <option value="end_customer">Direct Enterprise Customer (Client)</option>
                <option value="distributor">Regional Distributor (Distribution Rights)</option>
                <option value="reseller">Value-Added Reseller (VAR)</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Industry Sector</label>
              <input type="text" name="industry" value={formData.industry} onChange={handleChange} className="gs-input" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Country *</label>
              <input type="text" name="country" required value={formData.country} onChange={handleChange} className="gs-input" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>State / Province</label>
              <input type="text" name="state" value={formData.state} onChange={handleChange} className="gs-input" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>City</label>
              <input type="text" name="city" value={formData.city} onChange={handleChange} className="gs-input" />
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--gs-border)', paddingTop: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '14px' }}>Primary Administrator Contact</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Contact Person *</label>
                <input type="text" name="contact_person" required value={formData.contact_person} onChange={handleChange} className="gs-input" placeholder="John Doe" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Business Email *</label>
                <input type="email" name="business_email" required value={formData.business_email} onChange={handleChange} className="gs-input" placeholder="admin@company.com" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Mobile Number *</label>
                <input type="text" name="mobile_number" required value={formData.mobile_number} onChange={handleChange} className="gs-input" placeholder="+1-555-019-2834" />
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Admin Account Password *</label>
              <input type="password" name="password" required minLength={8} value={formData.password} onChange={handleChange} className="gs-input" placeholder="At least 8 characters" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Confirm Password *</label>
              <input type="password" name="confirm_password" required minLength={8} value={formData.confirm_password} onChange={handleChange} className="gs-input" />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>Requested Software Products</label>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {[
                { code: 'GLOBSUITE_TMS', label: 'GlobSuite TMS (Transport)' },
                { code: 'GLOBSUITE_WMS', label: 'GlobSuite WMS (Warehouse)' },
                { code: 'GLOBSUITE_DMS', label: 'GlobSuite DMS (Delivery Management)' },
                { code: 'GLOBSUITE_FMS', label: 'GlobSuite FMS (Freight Forwarding)' },
                { code: 'GLOBSUITE_LMS', label: 'GlobSuite LMS (Last-Mile Delivery)' },
                { code: 'GLOBSUITE_SCM', label: 'GlobSuite SCM (Supply Chain)' },
              ].map(p => {
                const active = formData.requested_products.includes(p.code);
                return (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => handleProductToggle(p.code)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      border: `1px solid ${active ? 'var(--gs-primary-blue)' : 'var(--gs-border)'}`,
                      backgroundColor: active ? 'var(--gs-badge-bg)' : 'transparent',
                      color: active ? 'var(--gs-primary-blue)' : 'var(--gs-text-primary)'
                    }}
                  >
                    {active ? '✓ ' : '+ '}{p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', marginTop: '6px' }}>
            <input
              type="checkbox"
              name="terms_accepted"
              id="terms_accepted"
              checked={formData.terms_accepted}
              onChange={handleChange}
              style={{ accentColor: 'var(--gs-primary-blue)' }}
            />
            <label htmlFor="terms_accepted">
              I agree to the GlobSuite Enterprise Master Distribution & Licensing Agreement.
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
            <Link to="/login" style={{ color: 'var(--gs-text-secondary)', fontSize: '14px', textDecoration: 'none' }}>
              ← Back to Sign In
            </Link>
            <button type="submit" disabled={loading} className="gs-btn-primary" style={{ padding: '12px 28px' }}>
              {loading ? 'Submitting Application...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

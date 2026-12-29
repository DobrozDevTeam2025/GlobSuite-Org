import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export const MfaChallengePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const mfaToken = (location.state as any)?.mfa_token || '';

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!mfaToken) {
      setError('MFA challenge session missing. Please sign in again.');
      return;
    }
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter a valid 6-digit authenticator verification code.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.post('/auth/mfa/verify/', {
        mfa_token: mfaToken,
        code: code.trim(),
      });
      if (res.data.status === 'success') {
        login(res.data.access, res.data.refresh, res.data.user, res.data.portal_type);
        navigate(res.data.dashboard_url || '/');
      } else {
        setError(res.data.message || 'MFA verification failed.');
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Invalid or expired MFA verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F5F7FA', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ width: '100%', maxWidth: '400px', background: '#FFFFFF', border: '1px solid #DCE3EA', borderRadius: '12px', padding: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', background: '#167D9A', color: '#FFFFFF' }}><ShieldCheck size={20} /></div>
          <div>
            <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#12304A' }}>Multi-Factor Verification</h1>
            <div style={{ fontSize: '12px', color: '#5B6B7A' }}>Enter 6-digit TOTP authenticator code</div>
          </div>
        </div>
        {error && <div style={{ padding: '10px', background: '#FCEAEA', color: '#D9534F', borderRadius: '7px', fontSize: '12.5px', marginBottom: '10px' }}>{error}</div>}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input
            type="text"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            style={{ padding: '10px', borderRadius: '8px', border: '1px solid #DCE3EA', fontSize: '18px', letterSpacing: '6px', textAlign: 'center', fontFamily: 'monospace' }}
          />
          <button type="submit" disabled={submitting} style={{ background: '#12304A', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '10px', fontWeight: 700, cursor: 'pointer' }}>
            {submitting ? 'Verifying...' : 'Verify & Continue'}
          </button>
        </form>
        <div style={{ marginTop: '14px', fontSize: '12px', textAlign: 'center' }}>
          <Link to="/login" style={{ color: '#167D9A', textDecoration: 'none' }}>Return to Login</Link>
        </div>
      </div>
    </div>
  );
};

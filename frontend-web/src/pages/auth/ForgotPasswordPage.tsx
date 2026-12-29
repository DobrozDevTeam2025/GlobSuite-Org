import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { apiClient } from '../../api/client';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'confirm' | 'done'>('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/password-reset/request/', { email: email.trim() });
      setMessage(res.data?.message || 'Reset instructions queued.');
      setStep('confirm');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to process reset request.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/password-reset/confirm/', {
        email: email.trim(),
        reset_code: resetCode.trim(),
        new_password: newPassword,
      });
      setMessage(res.data?.message || 'Password updated successfully.');
      setStep('done');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Invalid reset code or weak password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F5F7FA', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ width: '100%', maxWidth: '420px', background: '#FFFFFF', border: '1px solid #DCE3EA', borderRadius: '12px', padding: '28px', boxShadow: '0 4px 16px rgba(18, 48, 74, 0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', background: '#12304A', color: '#FFFFFF' }}><KeyRound size={20} /></div>
          <div>
            <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#12304A' }}>Reset GlobSuite Password</h1>
            <div style={{ fontSize: '12px', color: '#5B6B7A' }}>Secure tenant account recovery</div>
          </div>
        </div>

        {error && <div style={{ padding: '10px', background: '#FCEAEA', color: '#D9534F', borderRadius: '7px', fontSize: '12.5px', marginBottom: '10px' }}>{error}</div>}

        {step === 'done' ? (
          <div style={{ padding: '14px', borderRadius: '8px', background: '#E9F5EE', color: '#2E8B57', fontSize: '13px', fontWeight: 600 }}>
            <CheckCircle2 size={16} style={{ display: 'inline', marginRight: '6px' }} />
            {message}
          </div>
        ) : step === 'confirm' ? (
          <form onSubmit={handleConfirm} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ padding: '10px', borderRadius: '8px', background: '#E9F5EE', color: '#2E8B57', fontSize: '12px' }}>{message}</div>
            <input
              type="text"
              required
              placeholder="Reset Verification Token"
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value)}
              style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #DCE3EA', fontSize: '13px' }}
            />
            <input
              type="password"
              required
              minLength={10}
              placeholder="New Strong Password (10+ chars, upper/lower/digit/symbol)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #DCE3EA', fontSize: '13px' }}
            />
            <button type="submit" disabled={loading} style={{ background: '#167D9A', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '10px', fontWeight: 700, cursor: 'pointer' }}>
              {loading ? 'Updating...' : 'Confirm Password Reset'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRequest} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <label style={{ fontSize: '12px', fontWeight: 700, color: '#263746' }}>Work Email Address</label>
            <input
              type="email"
              required
              placeholder="operator@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #DCE3EA', fontSize: '13px' }}
            />
            <button type="submit" disabled={loading} style={{ background: '#12304A', color: '#FFFFFF', border: 'none', borderRadius: '8px', padding: '10px', fontWeight: 700, cursor: 'pointer' }}>
              {loading ? 'Sending...' : 'Request Password Reset'}
            </button>
          </form>
        )}

        <div style={{ marginTop: '16px', fontSize: '12.5px' }}>
          <Link to="/login" style={{ color: '#167D9A', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <ArrowLeft size={14} /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

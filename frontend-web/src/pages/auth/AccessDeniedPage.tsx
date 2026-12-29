import React from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';

export const AccessDeniedPage: React.FC = () => (
  <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: 'Arial, sans-serif' }}>
    <div style={{ maxWidth: '440px', background: '#FFFFFF', border: '1px solid #DCE3EA', borderRadius: '12px', padding: '28px', textAlign: 'center' }}>
      <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#FCEAEA', color: '#D9534F', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
        <Lock size={22} />
      </div>
      <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#12304A' }}>Access Denied (403)</h1>
      <p style={{ fontSize: '13px', color: '#5B6B7A', marginTop: '8px' }}>
        Your assigned role or organization scope does not permit access to this resource. Contact your Tenant Administrator if you require elevated privileges.
      </p>
      <Link to="/" style={{ display: 'inline-block', marginTop: '12px', background: '#12304A', color: '#FFFFFF', padding: '9px 18px', borderRadius: '8px', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}>
        Return to Dashboard
      </Link>
    </div>
  </div>
);

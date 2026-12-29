import React from 'react';
import { BookOpen, ExternalLink, FileCheck2, HelpCircle, LifeBuoy, Mail, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export const SupportHelpPage: React.FC = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="gs-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(22, 125, 154, 0.12)', color: '#167D9A' }}>
            <LifeBuoy size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 700 }}>GlobSuite Help &amp; Support</h1>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <BookOpen size={18} color="#2563EB" /> OpenAPI &amp; Integration Docs
          </div>
          <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
            Inspect `/api/v1/` endpoints, authentication schemas, and customs gateway webhook specifications.
          </p>
          <a
            href="http://127.0.0.1:8000/api/docs/"
            target="_blank"
            rel="noopener noreferrer"
            className="gs-btn-secondary"
            style={{ width: 'fit-content', textDecoration: 'none' }}
          >
            Open Swagger UI <ExternalLink size={14} />
          </a>
        </div>

        <div className="gs-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <FileCheck2 size={18} color="#0F9D8A" /> Customs &amp; BOE Operations
          </div>
          <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
            Access Bill of Entry preparation, broker filing, duty reconciliation, and post-clearance audit workflows.
          </p>
          <Link to="/boe" className="gs-btn-primary" style={{ width: 'fit-content', textDecoration: 'none' }}>
            Open BOE Control Tower
          </Link>
        </div>

        <div className="gs-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <ShieldCheck size={18} color="#16803C" /> Security &amp; Access Control
          </div>
          <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
            Review tenant roles, maker-checker permissions, and immutable security audit logs.
          </p>
          <Link to="/rbac" className="gs-btn-secondary" style={{ width: 'fit-content', textDecoration: 'none' }}>
            Manage RBAC &amp; Roles
          </Link>
        </div>

        <div className="gs-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <HelpCircle size={18} color="#B7791F" /> Enterprise Support Desk
          </div>
          <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
            For tenant elevation requests or urgent clearance gateway incidents, contact your tenant administrator or platform support.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600 }}>
            <Mail size={14} /> support@globsuite.io
          </div>
        </div>
      </div>
    </div>
  );
};

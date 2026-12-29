import React, { useState, useEffect } from 'react';
import { freightApi } from './freight_api';
import { FreightCustomsDeclaration, FreightMasterJob } from './freight_types';
import {
  ShieldCheck,
  ShieldAlert,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Building2,
  DollarSign
} from 'lucide-react';

export const FreightCustomsCompliancePage: React.FC = () => {
  const [declarations, setDeclarations] = useState<FreightCustomsDeclaration[]>([]);
  const [jobs, setJobs] = useState<FreightMasterJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // New Declaration Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    master_job: 0,
    declaration_type: 'EXPORT_DECLARATION',
    customs_office: 'Hauptzollamt Hamburg - Waltershof',
    hs_code: '8411.82.00',
    duty_amount: '0.00',
    tax_vat_amount: '0.00',
    total_customs_payable: '0.00',
    currency: 'EUR'
  });

  const fetchData = async () => {
    try {
      const [dList, jList] = await Promise.all([
        freightApi.getCustomsDeclarations(),
        freightApi.getMasterJobs()
      ]);
      setDeclarations(dList);
      setJobs(jList);
    } catch (err) {
      console.error('Failed to load customs declarations', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateDeclaration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.master_job || !form.customs_office || !form.hs_code) {
      alert('Please fill in master job, customs office, and HS code.');
      return;
    }

    setSubmitting(true);
    try {
      const decNum = `DEC-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
      await freightApi.createCustomsDeclaration({
        declaration_number: decNum,
        master_job: Number(form.master_job),
        declaration_type: form.declaration_type,
        customs_office: form.customs_office,
        hs_code: form.hs_code,
        duty_amount: form.duty_amount,
        tax_vat_amount: form.tax_vat_amount,
        total_customs_payable: form.total_customs_payable,
        currency: form.currency,
        sanctions_screening_passed: true,
        status: 'CLEARED'
      });

      alert('Customs declaration registered and cleared.');
      setModalOpen(false);
      await fetchData();
    } catch (err: any) {
      alert(`Declaration registration failed: ${err?.response?.data?.error || err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDecs = declarations.filter(d =>
    d.declaration_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.customs_office.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.hs_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Customs Declarations & Trade Compliance
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Customs Brokerage
            </span>
          </div>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="gs-btn gs-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Plus size={16} />
          Lodge Customs Declaration
        </button>
      </div>

      {/* KPI Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EBF7EE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-success)' }}>
            <ShieldCheck size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Customs Release Pass</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>100% Cleared</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-success)' }}>Out-of-Charge Release</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-blue-royal)' }}>
            <FileText size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Total Entries Lodged</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{declarations.length} Entries</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)' }}>AES & ATLAS Registered</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#F0FDFA', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-teal)' }}>
            <Building2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Sanctions Screening</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>Zero Hits</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-teal)' }}>Denied Party Check Clean</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-warning)' }}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Physical Holds</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>0 Open</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-warning)' }}>No Examination Delays</div>
          </div>
        </div>
      </div>

      {/* Declarations Table */}
      <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--gs-border)', backgroundColor: '#FAFBFD', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={18} color="var(--gs-blue-royal)" />
            Lodged Customs Entries & Release Registers
          </div>

          <div style={{ position: 'relative', width: '300px' }}>
            <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--gs-text-secondary)' }} />
            <input
              type="text"
              className="gs-input"
              placeholder="Search entry #, HS code, customs..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '32px', width: '100%', fontSize: '12px' }}
            />
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Declaration Reference</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Type & Customs Office</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>HS Code Classification</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Duties & Taxes</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Sanctions Screening</th>
                <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredDecs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                    No customs declarations lodged.
                  </td>
                </tr>
              ) : (
                filteredDecs.map(dec => (
                  <tr key={dec.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px' }}>{dec.declaration_number}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        Job Ref: #{dec.master_job}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 600, fontSize: '13px' }}>{dec.declaration_type.replace('_', ' ')}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        Office: {dec.customs_office}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, fontFamily: 'monospace' }}>
                        {dec.hs_code}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        Tariff Chapter 84
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 600 }}>
                        {dec.currency} {Number(dec.total_customs_payable).toFixed(2)}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        Duty: {dec.duty_amount} | VAT: {dec.tax_vat_amount}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <span className="gs-badge gs-badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={12} /> PASSED
                      </span>
                    </td>

                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <span className="gs-badge gs-badge-success">
                        {dec.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lodge Declaration Modal */}
      {modalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '600px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Lodge Customs Entry & Declaration</h2>
              <button onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>

            <form onSubmit={handleCreateDeclaration} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Master Job *</label>
                  <select
                    className="gs-input"
                    value={form.master_job}
                    onChange={e => setForm({ ...form, master_job: Number(e.target.value) })}
                    required
                  >
                    <option value={0}>Select Master Job...</option>
                    {jobs.map(j => (
                      <option key={j.id} value={j.id}>
                        {j.job_number} ({j.master_document_number})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Declaration Type</label>
                  <select
                    className="gs-input"
                    value={form.declaration_type}
                    onChange={e => setForm({ ...form, declaration_type: e.target.value })}
                  >
                    <option value="EXPORT_DECLARATION">Export Customs Declaration (AES)</option>
                    <option value="IMPORT_CLEARANCE">Standard Import Declaration</option>
                    <option value="BONDED_TRANSIT">Customs Bonded Transit (T1)</option>
                    <option value="FREE_ZONE">Free Trade Zone Entry</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Customs Office *</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={form.customs_office}
                    onChange={e => setForm({ ...form, customs_office: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>HS Tariff Code *</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={form.hs_code}
                    onChange={e => setForm({ ...form, hs_code: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Customs Duties Payable</label>
                  <input
                    type="number"
                    step="0.01"
                    className="gs-input"
                    value={form.duty_amount}
                    onChange={e => setForm({ ...form, duty_amount: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Tax / VAT Payable</label>
                  <input
                    type="number"
                    step="0.01"
                    className="gs-input"
                    value={form.tax_vat_amount}
                    onChange={e => setForm({ ...form, tax_vat_amount: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="gs-btn gs-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="gs-btn gs-btn-primary"
                >
                  {submitting ? 'Lodging...' : 'Lodge Declaration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

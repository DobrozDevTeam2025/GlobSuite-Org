import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  Building2,
  Plus,
  Search,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Play,
  Filter,
  X
} from 'lucide-react';

interface RegStandardSuggestion {
  code: string;
  label: string;
  standard: string;
  example: string;
  buildSample: () => string;
  countries: string[];
}

const COUNTRY_OPTIONS = [
  'Australia',
  'Belgium',
  'Brazil',
  'Canada',
  'China',
  'Denmark',
  'France',
  'Germany',
  'India',
  'Indonesia',
  'Ireland',
  'Italy',
  'Japan',
  'Malaysia',
  'Mexico',
  'Netherlands',
  'New Zealand',
  'Norway',
  'Poland',
  'Saudi Arabia',
  'Singapore',
  'South Africa',
  'South Korea',
  'Spain',
  'Sweden',
  'Switzerland',
  'Thailand',
  'Turkey',
  'United Arab Emirates',
  'United Kingdom',
  'United States',
  'Vietnam',
];

const INTERNATIONAL_REG_STANDARDS: RegStandardSuggestion[] = [
  {
    code: 'LEI',
    label: 'Global LEI (ISO 17442)',
    standard: 'ISO 17442 — 20-char Legal Entity Identifier',
    example: '5493001KJTIIGC8Y1R12',
    buildSample: () => `549300GLOB${String(Math.floor(100000 + Math.random() * 899999))}01`,
    countries: [],
  },
  {
    code: 'EORI',
    label: 'EU EORI / VAT',
    standard: 'EU Customs EORI (ISO-2 + up to 15 digits)',
    example: 'DE812345678901234',
    buildSample: () => `DE${Math.floor(100000000000000 + Math.random() * 899999999999999)}`,
    countries: ['germany', 'france', 'netherlands', 'spain', 'italy', 'belgium', 'eu'],
  },
  {
    code: 'US_EIN',
    label: 'US EIN (IRS)',
    standard: 'US Federal Tax / EIN (XX-XXXXXXX)',
    example: 'US-EIN-84-2930194',
    buildSample: () => `US-EIN-${Math.floor(10 + Math.random() * 89)}-${Math.floor(1000000 + Math.random() * 8999999)}`,
    countries: ['united states', 'usa', 'us'],
  },
  {
    code: 'UK_CRN',
    label: 'UK Companies House',
    standard: 'UK CRN (8 alphanumeric digits)',
    example: 'GB-CRN-08492104',
    buildSample: () => `GB-CRN-${String(Math.floor(10000000 + Math.random() * 89999999))}`,
    countries: ['united kingdom', 'uk', 'great britain'],
  },
  {
    code: 'IN_CIN',
    label: 'India CIN / GSTIN',
    standard: 'India MCA CIN (21-char) / GSTIN',
    example: 'U63090MH2026PTC412890',
    buildSample: () => `U63090MH2026PTC${Math.floor(100000 + Math.random() * 899999)}`,
    countries: ['india', 'in'],
  },
  {
    code: 'SG_UEN',
    label: 'Singapore UEN',
    standard: 'Singapore ACRA UEN (YYYYNNNNNX)',
    example: 'SG-UEN-202612345K',
    buildSample: () => `SG-UEN-2026${Math.floor(10000 + Math.random() * 89999)}K`,
    countries: ['singapore', 'sg'],
  },
  {
    code: 'AE_TRN',
    label: 'UAE Trade / TRN',
    standard: 'UAE Tax Registration / DED Licence',
    example: 'AE-TRN-100234567800003',
    buildSample: () => `AE-TRN-100${Math.floor(100000000000 + Math.random() * 899999999999)}`,
    countries: ['uae', 'united arab emirates', 'dubai'],
  },
];

export const CompanyManagementPage: React.FC = () => {
  const { user } = useAuth();
  const isPlatformSuperAdmin = Boolean(user?.is_platform_admin || user?.platform_role === 'SUPER_ADMIN');
  const [companies, setCompanies] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'downstream' | 'parent_distributor'>('downstream');
  const [showInlineParentAdd, setShowInlineParentAdd] = useState(false);
  const [savingParentDist, setSavingParentDist] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    registration_number: '',
    company_type: '',
    parent_company: '',
    business_email: '',
    phone_number: '',
    country: 'United States',
    state: '',
    city: '',
    industry: 'Logistics & Supply Chain',
    status: 'active',
    max_sub_distributor_limit: 10,
    max_customer_limit: 50,
  });

  const [parentDistDraft, setParentDistDraft] = useState({
    name: '',
    registration_number: '',
    company_type: '',
    business_email: '',
    phone_number: '',
    country: 'United States',
  });

  const fetchCompanies = async () => {
    try {
      const res = await apiClient.get('/companies/');
      setCompanies(res.data.results || res.data);

      const typesRes = await apiClient.get('/companies/types/');
      const typeList = typesRes.data.results || typesRes.data;
      setTypes(typeList);
      if (typeList.length > 0) {
        const distType = typeList.find((t: any) => t.code === 'master_distributor' || t.code === 'distributor') || typeList.find((t: any) => t.can_distribute) || typeList[0];
        setFormData(prev => ({ ...prev, company_type: prev.company_type || typeList[0].id }));
        setParentDistDraft(prev => ({ ...prev, company_type: prev.company_type || distType.id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleApprove = async (id: number) => {
    await apiClient.post(`/companies/${id}/approve/`);
    fetchCompanies();
  };

  const handleSuspend = async (id: number) => {
    if (confirm("Are you sure you want to suspend this company and its downstream nodes?")) {
      await apiClient.post(`/companies/${id}/suspend/`);
      fetchCompanies();
    }
  };

  const handleActivate = async (id: number) => {
    await apiClient.post(`/companies/${id}/activate/`);
    fetchCompanies();
  };

  const openCompanyModal = (mode: 'downstream' | 'parent_distributor') => {
    setModalMode(mode);
    setShowInlineParentAdd(false);
    if (mode === 'parent_distributor') {
      const distType = types.find((t: any) => t.code === 'master_distributor' || t.code === 'distributor') || types.find((t: any) => t.can_distribute);
      setFormData(prev => ({
        ...prev,
        company_type: distType ? distType.id : prev.company_type,
        parent_company: '',
      }));
    }
    setIsModalOpen(true);
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = { ...formData };
      if (!payload.parent_company) delete payload.parent_company;
      await apiClient.post('/companies/', payload);
      setIsModalOpen(false);
      setShowInlineParentAdd(false);
      fetchCompanies();
    } catch (err: any) {
      const errDetail = err.response?.data?.message || (err.response?.data ? JSON.stringify(err.response.data) : 'Failed to create company');
      alert(errDetail);
    }
  };

  const handleQuickAddParentDistributor = async () => {
    if (!parentDistDraft.name.trim() || !parentDistDraft.registration_number.trim() || !parentDistDraft.business_email.trim() || !parentDistDraft.phone_number.trim()) {
      alert('Please fill Parent Distributor Legal Name, Registration ID, Email, and Phone.');
      return;
    }
    setSavingParentDist(true);
    try {
      const fallbackDistType = types.find((t: any) => t.code === 'master_distributor' || t.code === 'distributor') || types.find((t: any) => t.can_distribute);
      const res = await apiClient.post('/companies/', {
        name: parentDistDraft.name.trim(),
        registration_number: parentDistDraft.registration_number.trim(),
        company_type: parentDistDraft.company_type || fallbackDistType?.id,
        business_email: parentDistDraft.business_email.trim(),
        phone_number: parentDistDraft.phone_number.trim(),
        country: parentDistDraft.country || 'United States',
        industry: 'Logistics & Supply Chain',
        status: 'active',
        max_sub_distributor_limit: 25,
        max_customer_limit: 100,
      });
      const createdId = res.data?.id;
      await fetchCompanies();
      if (createdId) {
        setFormData(prev => ({ ...prev, parent_company: String(createdId) }));
      }
      setParentDistDraft({
        name: '',
        registration_number: '',
        company_type: fallbackDistType?.id || '',
        business_email: '',
        phone_number: '',
        country: 'United States',
      });
      setShowInlineParentAdd(false);
    } catch (err: any) {
      const errDetail = err.response?.data?.message || (err.response?.data ? JSON.stringify(err.response.data) : 'Failed to create Parent Distributor');
      alert(errDetail);
    } finally {
      setSavingParentDist(false);
    }
  };

  const filtered = companies.filter(c => {
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchesSearch = searchTerm === '' ||
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.registration_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.country.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
            Company & Partner Registry
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {isPlatformSuperAdmin && (
            <button onClick={() => openCompanyModal('parent_distributor')} className="gs-btn-secondary">
              <Plus size={16} /> Add Parent Distributor
            </button>
          )}
          <button onClick={() => openCompanyModal('downstream')} className="gs-btn-primary">
            <Plus size={16} /> Register New Company
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="gs-card" style={{ padding: '16px 20px', display: 'flex', gap: '16px', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, maxWidth: '420px', position: 'relative' }}>
          <Search size={16} color="var(--gs-text-secondary)" style={{ position: 'absolute', left: '12px' }} />
          <input
            type="text"
            className="gs-input"
            placeholder="Search by company name, reg number, or country..."
            style={{ paddingLeft: '36px' }}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {['all', 'active', 'pending', 'suspended'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className="gs-btn-secondary"
              style={{
                textTransform: 'capitalize',
                fontSize: '13px',
                padding: '6px 14px',
                backgroundColor: statusFilter === st ? 'var(--gs-primary-blue)' : 'transparent',
                color: statusFilter === st ? '#fff' : 'var(--gs-text-primary)',
                borderColor: statusFilter === st ? 'var(--gs-primary-blue)' : 'var(--gs-border)'
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Companies Data Table */}
      <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="gs-table">
          <thead>
            <tr>
              <th>Company Name</th>
              <th>Registration ID</th>
              <th>Type / Tier</th>
              <th>Parent Company</th>
              <th>Country</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => (
              <tr key={c.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{c.name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>{c.business_email}</div>
                </td>
                <td><code>{c.registration_number}</code></td>
                <td>
                  <span className="gs-badge gs-badge-info">
                    {c.company_type_details?.name || 'Customer'} (L{c.distribution_level})
                  </span>
                </td>
                <td>{c.parent_company_name || 'GlobSuite (Master Root)'}</td>
                <td>{c.country}</td>
                <td>
                  <span className={`gs-badge ${
                    c.status === 'active' ? 'gs-badge-success' :
                    c.status === 'pending' ? 'gs-badge-warning' : 'gs-badge-error'
                  }`}>
                    {c.status}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: '6px' }}>
                    {c.status === 'pending' && (
                      <button onClick={() => handleApprove(c.id)} className="gs-btn-primary" style={{ padding: '4px 10px', fontSize: '12px', backgroundColor: '#16A34A' }}>
                        Approve
                      </button>
                    )}
                    {c.status === 'active' && (
                      <button onClick={() => handleSuspend(c.id)} className="gs-btn-secondary" style={{ padding: '4px 10px', fontSize: '12px', color: '#DC2626' }}>
                        Suspend
                      </button>
                    )}
                    {c.status === 'suspended' && (
                      <button onClick={() => handleActivate(c.id)} className="gs-btn-secondary" style={{ padding: '4px 10px', fontSize: '12px', color: '#16A34A' }}>
                        Reactivate
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Company Modal */}
      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>
                {modalMode === 'parent_distributor' ? 'Add Parent Distributor' : 'Register Downstream Company'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gs-text-secondary)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateCompany} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Company Legal Name *</label>
                <input type="text" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="gs-input" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  {(() => {
                    const cLower = (formData.country || '').trim().toLowerCase();
                    const matchedStd =
                      INTERNATIONAL_REG_STANDARDS.find((s) =>
                        s.countries.some((c) => cLower.includes(c))
                      ) || INTERNATIONAL_REG_STANDARDS[0];
                    return (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <label style={{ fontSize: '13px', fontWeight: 600 }}>Registration ID *</label>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, registration_number: matchedStd.buildSample() })}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              fontSize: '11.5px',
                              fontWeight: 700,
                              color: '#2563EB',
                              cursor: 'pointer',
                            }}
                          >
                            Use {matchedStd.code} format
                          </button>
                        </div>
                        <input
                          type="text"
                          required
                          list="intl-reg-id-suggestions"
                          placeholder={`e.g. ${matchedStd.example}`}
                          value={formData.registration_number}
                          onChange={e => setFormData({ ...formData, registration_number: e.target.value })}
                          className="gs-input"
                        />
                        <datalist id="intl-reg-id-suggestions">
                          {INTERNATIONAL_REG_STANDARDS.map((s) => (
                            <option key={s.code} value={s.example}>{`${s.label} — ${s.standard}`}</option>
                          ))}
                        </datalist>
                        <div style={{ marginTop: '6px', fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Recommended for <strong>{formData.country || 'Global'}</strong>: {matchedStd.standard}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                          {INTERNATIONAL_REG_STANDARDS.map((s) => (
                            <button
                              key={s.code}
                              type="button"
                              title={`${s.standard} (e.g. ${s.example})`}
                              onClick={() => setFormData({ ...formData, registration_number: s.buildSample() })}
                              style={{
                                fontSize: '10.5px',
                                fontWeight: 600,
                                padding: '2px 7px',
                                borderRadius: '9999px',
                                border: '1px solid var(--gs-border)',
                                backgroundColor: 'var(--gs-hover-bg)',
                                color: 'var(--gs-text-primary)',
                                cursor: 'pointer',
                              }}
                            >
                              {s.code}
                            </button>
                          ))}
                        </div>
                      </>
                    );
                  })()}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Company Type *</label>
                  <select value={formData.company_type} onChange={e => setFormData({ ...formData, company_type: e.target.value })} className="gs-input">
                    {(modalMode === 'parent_distributor' ? types.filter(t => t.can_distribute) : types).map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Business Email *</label>
                  <input type="email" required value={formData.business_email} onChange={e => setFormData({ ...formData, business_email: e.target.value })} className="gs-input" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Phone Number *</label>
                  <input type="text" required value={formData.phone_number} onChange={e => setFormData({ ...formData, phone_number: e.target.value })} className="gs-input" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Country *</label>
                  <select required value={formData.country} onChange={e => setFormData({ ...formData, country: e.target.value })} className="gs-input">
                    <option value="">Select Country</option>
                    {COUNTRY_OPTIONS.map((country) => (
                      <option key={country} value={country}>{country}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label style={{ fontSize: '13px', fontWeight: 600 }}>Parent Distributor</label>
                    {isPlatformSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => setShowInlineParentAdd(v => !v)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color: '#2563EB',
                          cursor: 'pointer',
                        }}
                      >
                        {showInlineParentAdd ? 'Close Quick Add' : '+ Add Parent Distributor'}
                      </button>
                    )}
                  </div>
                  <select value={formData.parent_company} onChange={e => setFormData({ ...formData, parent_company: e.target.value })} className="gs-input">
                    <option value="">GlobSuite Direct (Root)</option>
                    {companies.filter(c => c.company_type_details?.can_distribute).map(d => (
                      <option key={d.id} value={d.id}>{d.name} ({d.company_type_details?.name})</option>
                    ))}
                  </select>
                </div>
              </div>

              {isPlatformSuperAdmin && showInlineParentAdd && (
                <div style={{ border: '1px solid var(--gs-border)', borderRadius: '10px', padding: '14px', backgroundColor: 'var(--gs-hover-bg)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ fontSize: '12.5px', fontWeight: 700 }}>New Parent Distributor (Platform Super Admin)</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <input
                      type="text"
                      placeholder="Distributor Legal Name *"
                      value={parentDistDraft.name}
                      onChange={e => setParentDistDraft({ ...parentDistDraft, name: e.target.value })}
                      className="gs-input"
                    />
                    <input
                      type="text"
                      placeholder="Registration ID (e.g. LEI / EIN) *"
                      value={parentDistDraft.registration_number}
                      onChange={e => setParentDistDraft({ ...parentDistDraft, registration_number: e.target.value })}
                      className="gs-input"
                    />
                    <select
                      value={parentDistDraft.company_type}
                      onChange={e => setParentDistDraft({ ...parentDistDraft, company_type: e.target.value })}
                      className="gs-input"
                    >
                      {types.filter(t => t.can_distribute).map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                    <select
                      value={parentDistDraft.country}
                      onChange={e => setParentDistDraft({ ...parentDistDraft, country: e.target.value })}
                      className="gs-input"
                    >
                      {COUNTRY_OPTIONS.map((country) => (
                        <option key={country} value={country}>{country}</option>
                      ))}
                    </select>
                    <input
                      type="email"
                      placeholder="Business Email *"
                      value={parentDistDraft.business_email}
                      onChange={e => setParentDistDraft({ ...parentDistDraft, business_email: e.target.value })}
                      className="gs-input"
                    />
                    <input
                      type="text"
                      placeholder="Phone Number *"
                      value={parentDistDraft.phone_number}
                      onChange={e => setParentDistDraft({ ...parentDistDraft, phone_number: e.target.value })}
                      className="gs-input"
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      className="gs-btn-secondary"
                      style={{ fontSize: '11.5px', padding: '5px 10px' }}
                      onClick={() => {
                        const cLower = (parentDistDraft.country || '').toLowerCase();
                        const std = INTERNATIONAL_REG_STANDARDS.find((s) => s.countries.some((c) => cLower.includes(c))) || INTERNATIONAL_REG_STANDARDS[0];
                        setParentDistDraft(prev => ({ ...prev, registration_number: std.buildSample() }));
                      }}
                    >
                      Suggest International Reg ID
                    </button>
                    <button
                      type="button"
                      disabled={savingParentDist}
                      onClick={handleQuickAddParentDistributor}
                      className="gs-btn-primary"
                      style={{ fontSize: '12px', padding: '6px 12px' }}
                    >
                      {savingParentDist ? 'Saving...' : 'Save & Select Parent Distributor'}
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="gs-btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="gs-btn-primary">
                  Create Company
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


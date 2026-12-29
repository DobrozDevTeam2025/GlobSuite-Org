import React, { useState, useEffect } from 'react';
import { fmsApi } from './fms_api';
import { FmsComplianceDoc, FmsIncident, FmsVehicle, FmsDriver } from './fms_types';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Filter,
  FileText,
  DollarSign,
  UserCheck,
  Truck
} from 'lucide-react';

export const FmsComplianceSafetyPage: React.FC = () => {
  const [docs, setDocs] = useState<FmsComplianceDoc[]>([]);
  const [incidents, setIncidents] = useState<FmsIncident[]>([]);
  const [vehicles, setVehicles] = useState<FmsVehicle[]>([]);
  const [drivers, setDrivers] = useState<FmsDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'compliance' | 'incidents'>('compliance');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [submittingDoc, setSubmittingDoc] = useState(false);
  const [docForm, setDocForm] = useState({
    vehicle: 0,
    driver: 0,
    document_type: 'tuv',
    document_number: 'DE-TUV-2026-9901',
    issuing_country: 'Germany',
    issue_date: '2025-01-15',
    expiry_date: '2027-01-14'
  });

  const fetchData = async () => {
    try {
      const [dList, iList, vList, drList] = await Promise.all([
        fmsApi.getComplianceDocs(),
        fmsApi.getIncidents(),
        fmsApi.getVehicles(),
        fmsApi.getDrivers()
      ]);
      setDocs(dList);
      setIncidents(iList);
      setVehicles(vList);
      setDrivers(drList);
    } catch (err) {
      console.error('Error fetching compliance & safety data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm.document_number || !docForm.expiry_date) {
      alert('Please fill in certificate number and expiry date.');
      return;
    }

    setSubmittingDoc(true);
    try {
      await fmsApi.createComplianceDoc({
        vehicle: docForm.vehicle ? Number(docForm.vehicle) : undefined,
        driver: docForm.driver ? Number(docForm.driver) : undefined,
        document_type: docForm.document_type,
        document_number: docForm.document_number,
        issuing_country: docForm.issuing_country,
        issue_date: docForm.issue_date,
        expiry_date: docForm.expiry_date,
        status: 'valid'
      });

      alert('Compliance document registered successfully.');
      setDocModalOpen(false);
      await fetchData();
    } catch (err: any) {
      alert(`Registration failed: ${err?.response?.data?.error || err.message}`);
    } finally {
      setSubmittingDoc(false);
    }
  };

  // Metrics
  const validDocsCount = docs.filter(d => d.status === 'valid').length;
  const expiringDocsCount = docs.filter(d => d.status === 'expiring_soon').length;
  const expiredDocsCount = docs.filter(d => d.status === 'expired').length;
  const totalDamages = incidents.reduce((acc, i) => acc + (parseFloat(i.estimated_damage_cost) || 0), 0);

  const filteredDocs = docs.filter(d => {
    const matchesSearch =
      d.document_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.document_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.fleet_number && d.fleet_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (d.driver_name && d.driver_name.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

  const filteredIncidents = incidents.filter(i => {
    const matchesSearch =
      i.incident_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.incident_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (i.fleet_number && i.fleet_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      i.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Statutory Compliance & Safety Incident Investigation
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Legal & Safety Vault
            </span>
          </div>
        </div>

        <button
          onClick={() => setDocModalOpen(true)}
          className="gs-btn gs-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Plus size={16} />
          Register Compliance Document
        </button>
      </div>

      {/* KPI Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EBF7EE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-success)' }}>
            <ShieldCheck size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Valid Certificates</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{validDocsCount} Valid</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-success)' }}>Statutory Road Legal</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-warning)' }}>
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Expiring Soon (30d)</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{expiringDocsCount} Expiring</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-warning)' }}>Renewal Pipeline</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#FDE8E8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-danger)' }}>
            <ShieldAlert size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Expired / Invalid</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{expiredDocsCount} Expired</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-danger)' }}>Grounding Injunctions</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-blue-royal)' }}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Safety Incidents</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{incidents.length} Logged</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)' }}>€{totalDamages.toLocaleString()} Estimated Impact</div>
          </div>
        </div>
      </div>

      {/* Tabs & Search Bar */}
      <div className="gs-card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setActiveTab('compliance')}
            className={`gs-btn ${activeTab === 'compliance' ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <ShieldCheck size={15} />
            Statutory Documents & Permits ({docs.length})
          </button>
          <button
            onClick={() => setActiveTab('incidents')}
            className={`gs-btn ${activeTab === 'incidents' ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <ShieldAlert size={15} />
            Safety Incidents & Claims ({incidents.length})
          </button>
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--gs-text-secondary)' }} />
          <input
            type="text"
            className="gs-input"
            placeholder="Search certificates, permits, incidents..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '34px', width: '100%' }}
          />
        </div>
      </div>

      {/* Tables Deck */}
      {activeTab === 'compliance' ? (
        <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Document ID</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Type & Certificate #</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Attached Unit / Driver</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Issuing Jurisdiction</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Validity Period</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Compliance Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocs.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                      No compliance documents match current filter.
                    </td>
                  </tr>
                ) : (
                  filteredDocs.map(doc => (
                    <tr key={doc.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{doc.document_code}</div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{doc.document_type.toUpperCase()} Certificate</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Cert #: {doc.document_number}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        {doc.fleet_number ? (
                          <div style={{ fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Truck size={13} color="var(--gs-blue-royal)" />
                            {doc.fleet_number}
                          </div>
                        ) : doc.driver_name ? (
                          <div style={{ fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <UserCheck size={13} color="var(--gs-teal)" />
                            {doc.driver_name}
                          </div>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>Fleet-wide Master</span>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px', fontSize: '13px' }}>
                        {doc.issuing_country}
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '12px' }}>
                          Exp: <span style={{ fontWeight: 600 }}>{doc.expiry_date}</span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Issued: {doc.issue_date}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <span
                          className={`gs-badge ${
                            doc.status === 'valid'
                              ? 'gs-badge-success'
                              : doc.status === 'expiring_soon'
                              ? 'gs-badge-warning'
                              : 'gs-badge-danger'
                          }`}
                        >
                          {doc.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Incident #</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Type & Severity</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Vehicle & Driver</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Location & Summary</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Damage Estimate</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Investigation Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredIncidents.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                      Zero safety incidents logged. Safe operations maintained.
                    </td>
                  </tr>
                ) : (
                  filteredIncidents.map(inc => (
                    <tr key={inc.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{inc.incident_number}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          {inc.incident_date ? new Date(inc.incident_date).toLocaleDateString() : 'Recent'}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{inc.incident_type.replace('_', ' ').toUpperCase()}</div>
                        <span
                          className={`gs-badge ${
                            inc.severity === 'critical'
                              ? 'gs-badge-danger'
                              : inc.severity === 'major'
                              ? 'gs-badge-warning'
                              : 'gs-badge-info'
                          }`}
                          style={{ fontSize: '10px', marginTop: '2px' }}
                        >
                          {inc.severity.toUpperCase()}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{inc.fleet_number || `Unit #${inc.vehicle}`}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Driver: {inc.driver_name || 'Driver'}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px', maxWidth: '280px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 500 }}>{inc.location}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {inc.description}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 700 }}>
                          €{Number(inc.estimated_damage_cost).toLocaleString()}
                        </div>
                        {inc.insurance_claim_number && (
                          <div style={{ fontSize: '10px', color: 'var(--gs-blue-royal)' }}>
                            Claim: {inc.insurance_claim_number}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <span
                          className={`gs-badge ${
                            inc.status === 'closed'
                              ? 'gs-badge-success'
                              : inc.status === 'under_investigation'
                              ? 'gs-badge-warning'
                              : 'gs-badge-danger'
                          }`}
                        >
                          {inc.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Register Doc Modal */}
      {docModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '600px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Register Statutory Compliance Certificate</h2>
              <button onClick={() => setDocModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>

            <form onSubmit={handleCreateDoc} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Target Vehicle</label>
                  <select
                    className="gs-input"
                    value={docForm.vehicle}
                    onChange={e => setDocForm({ ...docForm, vehicle: Number(e.target.value) })}
                  >
                    <option value={0}>None / Driver / Fleet-wide</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.fleet_number} ({v.plate_number})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Target Driver</label>
                  <select
                    className="gs-input"
                    value={docForm.driver}
                    onChange={e => setDocForm({ ...docForm, driver: Number(e.target.value) })}
                  >
                    <option value={0}>None / Vehicle Specific</option>
                    {drivers.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.full_name} ({d.driver_code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Document Type</label>
                  <select
                    className="gs-input"
                    value={docForm.document_type}
                    onChange={e => setDocForm({ ...docForm, document_type: e.target.value })}
                  >
                    <option value="tuv">TÜV / Roadworthiness Certificate</option>
                    <option value="adr">ADR Dangerous Goods Certificate</option>
                    <option value="insurance">Fleet Liability & CMR Insurance</option>
                    <option value="cabotage">EU Cabotage / Bilateral Permit</option>
                    <option value="emissions">Low Emission Zone (LEZ) Sticker</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Certificate / Document # *</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={docForm.document_number}
                    onChange={e => setDocForm({ ...docForm, document_number: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Issuing Jurisdiction</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={docForm.issuing_country}
                    onChange={e => setDocForm({ ...docForm, issuing_country: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Expiry Date *</label>
                  <input
                    type="date"
                    className="gs-input"
                    value={docForm.expiry_date}
                    onChange={e => setDocForm({ ...docForm, expiry_date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setDocModalOpen(false)}
                  className="gs-btn gs-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingDoc}
                  className="gs-btn gs-btn-primary"
                >
                  {submittingDoc ? 'Registering...' : 'Register Certificate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

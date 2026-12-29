import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  KeyRound,
  ShieldCheck,
  Radio,
  FileCode,
  Download,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Ban,
  Plus,
  X
} from 'lucide-react';

export const LicenseManagementPage: React.FC = () => {
  const { user, portalType } = useAuth();
  const [licenses, setLicenses] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [isGenModalOpen, setIsGenModalOpen] = useState(false);
  const [isSignModalOpen, setIsSignModalOpen] = useState(false);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);

  // Generate form
  const [genForm, setGenForm] = useState({
    company_id: '',
    product_id: '',
    license_type: 'online',
    max_users: 25,
    max_devices: 50,
    validity_days: 365,
  });

  // Offline signing tool
  const [signLicenseKey, setSignLicenseKey] = useState('');
  const [signFingerprint, setSignFingerprint] = useState('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  const [signedResult, setSignedResult] = useState<any>(null);

  // Offline verification tool
  const [verifyJson, setVerifyJson] = useState('');
  const [verifyFingerprint, setVerifyFingerprint] = useState('');
  const [verifyResult, setVerifyResult] = useState<any>(null);

  const fetchLicenses = async () => {
    try {
      const res = await apiClient.get('/licenses/');
      setLicenses(res.data.results || res.data);

      const prodRes = await apiClient.get('/products/');
      setProducts(prodRes.data.results || prodRes.data);

      const compRes = await apiClient.get('/companies/');
      setCompanies(compRes.data.results || compRes.data);

      if (compRes.data.length > 0 && prodRes.data.length > 0) {
        setGenForm(prev => ({
          ...prev,
          company_id: compRes.data[0].id,
          product_id: prodRes.data[0].id,
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLicenses();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/licenses/generate/', {
        ...genForm,
        company_id: parseInt(genForm.company_id),
        product_id: parseInt(genForm.product_id),
      });
      alert('License generated successfully!');
      setIsGenModalOpen(false);
      fetchLicenses();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to generate license');
    }
  };

  const handleRenew = async (id: number) => {
    try {
      await apiClient.post(`/licenses/${id}/renew/`, { days: 365 });
      fetchLicenses();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Renewal failed');
    }
  };

  const handleRevoke = async (id: number) => {
    if (confirm("Revoking a license immediately halts all client activations. Proceed?")) {
      try {
        await apiClient.post(`/licenses/${id}/revoke/`);
        fetchLicenses();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Revocation failed');
      }
    }
  };

  const handleSignOffline = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.post('/licenses/offline/sign-request/', {
        request_payload: {
          license_key: signLicenseKey,
          machine_fingerprint: signFingerprint,
        }
      });
      setSignedResult(res.data);
      fetchLicenses();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to sign license request');
    }
  };

  const downloadLicFile = () => {
    if (!signedResult?.license_file_content) return;
    const blob = new Blob([JSON.stringify(signedResult.license_file_content, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${signedResult.license_file_content.payload.license_id}.lic`;
    a.click();
  };

  const handleVerifyOffline = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsedPkg = JSON.parse(verifyJson);
      const res = await apiClient.post('/licenses/offline/verify/', {
        license_package: parsedPkg,
        local_machine_fingerprint: verifyFingerprint || undefined,
      });
      setVerifyResult(res.data);
    } catch (err: any) {
      setVerifyResult({
        is_valid: false,
        error: err.response?.data?.error || err.message || 'Verification failed.'
      });
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading License Authority...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
            Central Licensing Authority
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => setIsVerifyModalOpen(true)} className="gs-btn-secondary">
            <ShieldCheck size={16} /> Signature Verifier
          </button>
          <button onClick={() => setIsSignModalOpen(true)} className="gs-btn-secondary">
            <FileCode size={16} /> Sign Offline .gsreq
          </button>
          {portalType !== 'customer' && (
            <button onClick={() => setIsGenModalOpen(true)} className="gs-btn-primary">
              <Plus size={16} /> Generate License Key
            </button>
          )}
        </div>
      </div>

      {/* Licenses Table */}
      <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="gs-table">
          <thead>
            <tr>
              <th>License Key</th>
              <th>Product</th>
              <th>Licensee Company</th>
              <th>Architecture</th>
              <th>Seat Quota</th>
              <th>Expiration Date</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {licenses.map(lic => (
              <tr key={lic.id}>
                <td>
                  <div style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--gs-primary-blue)' }}>
                    {lic.license_key}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                    Algorithm: {lic.signature_algorithm || 'Ed25519'}
                  </div>
                </td>
                <td style={{ fontWeight: 600 }}>{lic.product_name}</td>
                <td>{lic.company_name}</td>
                <td>
                  <span className="gs-badge" style={{ backgroundColor: lic.license_type === 'online' ? 'rgba(37, 99, 235, 0.1)' : 'rgba(13, 148, 136, 0.1)', color: lic.license_type === 'online' ? '#2563EB' : '#0D9488' }}>
                    {lic.license_type === 'online' ? 'Cloud Online' : 'Air-Gapped Signed'}
                  </span>
                </td>
                <td>
                  {lic.max_users} Users • {lic.max_devices} Devices
                </td>
                <td>
                  {lic.expires_at ? new Date(lic.expires_at).toLocaleDateString() : 'Perpetual'}
                </td>
                <td>
                  <span className={`gs-badge ${
                    lic.status === 'active' ? 'gs-badge-success' :
                    lic.status === 'allocated' ? 'gs-badge-info' :
                    lic.status === 'expired' ? 'gs-badge-error' : 'gs-badge-warning'
                  }`}>
                    {lic.status}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: '6px' }}>
                    <button
                      onClick={() => handleRenew(lic.id)}
                      className="gs-btn-secondary"
                      style={{ padding: '4px 8px', fontSize: '12px' }}
                      title="Extend validity by 1 year"
                    >
                      <RefreshCw size={12} /> Renew
                    </button>
                    {lic.status !== 'revoked' && (
                      <button
                        onClick={() => handleRevoke(lic.id)}
                        className="gs-btn-secondary"
                        style={{ padding: '4px 8px', fontSize: '12px', color: '#DC2626' }}
                        title="Revoke License"
                      >
                        <Ban size={12} /> Revoke
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Generate License Modal */}
      {isGenModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '540px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Generate Customer License</h2>
              <button onClick={() => setIsGenModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gs-text-secondary)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleGenerate} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Target Customer Company *</label>
                <select value={genForm.company_id} onChange={e => setGenForm({ ...genForm, company_id: e.target.value })} className="gs-input" required>
                  {companies.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.company_type_details?.name})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Software Product *</label>
                <select value={genForm.product_id} onChange={e => setGenForm({ ...genForm, product_id: e.target.value })} className="gs-input" required>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>License Type</label>
                  <select value={genForm.license_type} onChange={e => setGenForm({ ...genForm, license_type: e.target.value })} className="gs-input">
                    <option value="online">Online Cloud Validated</option>
                    <option value="offline">Offline Air-Gapped (Digitally Signed)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Validity Term</label>
                  <select value={genForm.validity_days} onChange={e => setGenForm({ ...genForm, validity_days: parseInt(e.target.value) })} className="gs-input">
                    <option value={30}>30 Days (Evaluation)</option>
                    <option value={90}>Quarterly (90 Days)</option>
                    <option value={365}>Annual (1 Year)</option>
                    <option value={3650}>Perpetual (10 Years)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Max User Accounts</label>
                  <input type="number" min={1} value={genForm.max_users} onChange={e => setGenForm({ ...genForm, max_users: parseInt(e.target.value) })} className="gs-input" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Max Bound Devices</label>
                  <input type="number" min={1} value={genForm.max_devices} onChange={e => setGenForm({ ...genForm, max_devices: parseInt(e.target.value) })} className="gs-input" />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                <button type="button" onClick={() => setIsGenModalOpen(false)} className="gs-btn-secondary">Cancel</button>
                <button type="submit" className="gs-btn-primary">Generate Key</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Offline Signer Modal */}
      {isSignModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Sign Offline Activation Request (.gsreq)</h2>
              </div>
              <button onClick={() => setIsSignModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gs-text-secondary)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSignOffline} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Select License to Sign *</label>
                <select value={signLicenseKey} onChange={e => setSignLicenseKey(e.target.value)} className="gs-input" required>
                  <option value="">Select license key...</option>
                  {licenses.map(l => (
                    <option key={l.id} value={l.license_key}>{l.license_key} ({l.company_name} - {l.product_name})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Client Machine Fingerprint (SHA-256) *</label>
                <input
                  type="text"
                  required
                  value={signFingerprint}
                  onChange={e => setSignFingerprint(e.target.value)}
                  className="gs-input"
                  style={{ fontFamily: 'monospace', fontSize: '12px' }}
                />
              </div>

              <button type="submit" className="gs-btn-primary" style={{ justifyContent: 'center' }}>
                <ShieldCheck size={16} /> Compute Digital Signature & Issue .lic File
              </button>
            </form>

            {signedResult && (
              <div style={{ marginTop: '20px', padding: '16px', borderRadius: '8px', backgroundColor: 'var(--gs-hover-bg)', border: '1px solid var(--gs-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#16A34A' }}>✓ Digitally Signed with Ed25519</span>
                  <button onClick={downloadLicFile} className="gs-btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                    <Download size={14} /> Download .lic File
                  </button>
                </div>
                <pre style={{ fontSize: '11px', maxHeight: '180px', overflowY: 'auto', padding: '10px', backgroundColor: 'var(--gs-card-bg)', borderRadius: '6px' }}>
                  {JSON.stringify(signedResult.license_file_content, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Signature Verifier Modal */}
      {isVerifyModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Offline License Package Verifier</h2>
              </div>
              <button onClick={() => setIsVerifyModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gs-text-secondary)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleVerifyOffline} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Paste .lic JSON Content *</label>
                <textarea
                  rows={6}
                  required
                  placeholder='{"version": "1.0", "signature_algorithm": "Ed25519", "payload": { ... }, "signature": "..." }'
                  value={verifyJson}
                  onChange={e => setVerifyJson(e.target.value)}
                  className="gs-input"
                  style={{ fontFamily: 'monospace', fontSize: '11px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Local Machine Hardware Hash (Optional Binding Check)</label>
                <input
                  type="text"
                  placeholder="Optional: Enter machine fingerprint to test hardware binding..."
                  value={verifyFingerprint}
                  onChange={e => setVerifyFingerprint(e.target.value)}
                  className="gs-input"
                  style={{ fontFamily: 'monospace', fontSize: '12px' }}
                />
              </div>

              <button type="submit" className="gs-btn-primary" style={{ justifyContent: 'center' }}>
                Execute Cryptographic Verification
              </button>
            </form>

            {verifyResult && (
              <div style={{ marginTop: '16px', padding: '14px', borderRadius: '8px', backgroundColor: verifyResult.is_valid ? 'rgba(22, 163, 74, 0.1)' : 'rgba(220, 38, 38, 0.1)', border: `1px solid ${verifyResult.is_valid ? '#16A34A' : '#DC2626'}` }}>
                <div style={{ fontWeight: 700, fontSize: '14px', color: verifyResult.is_valid ? '#16A34A' : '#DC2626' }}>
                  {verifyResult.is_valid ? '✓ Signature Verified & Authentic' : '✗ Verification Failed'}
                </div>
                <div style={{ fontSize: '12px', marginTop: '4px' }}>
                  {verifyResult.message || verifyResult.error}
                </div>
                {verifyResult.allowed_modules && (
                  <div style={{ fontSize: '12px', marginTop: '6px' }}>
                    <strong>Unlocked Modules:</strong> {verifyResult.allowed_modules.join(', ')}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};


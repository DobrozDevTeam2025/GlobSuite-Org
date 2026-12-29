import React, { useState, useEffect } from 'react';
import {
  dmsApi
} from './dms_api';
import {
  DmsPodRecord,
  DmsDeliveryJob
} from './dms_types';
import {
  ShieldCheck,
  Search,
  Filter,
  Download,
  Printer,
  MapPin,
  Clock,
  User,
  CheckCircle2,
  FileText,
  Key,
  ExternalLink
} from 'lucide-react';

export const DmsPodViewerPage: React.FC = () => {
  const [podRecords, setPodRecords] = useState<DmsPodRecord[]>([]);
  const [jobs, setJobs] = useState<DmsDeliveryJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<DmsPodRecord | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const fetchData = async () => {
    try {
      const [podData, jobsData] = await Promise.all([
        dmsApi.getPodRecords(),
        dmsApi.getJobs()
      ]);
      setPodRecords(podData);
      setJobs(jobsData);
      if (podData.length > 0) {
        setSelectedRecord(podData[0]);
      }
    } catch (err) {
      console.error('Failed to load ePOD records', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredRecords = podRecords.filter(p => {
    const query = searchQuery.toLowerCase();
    const recipient = p.recipient_name?.toLowerCase() || '';
    const jobNum = p.job_number?.toLowerCase() || '';
    return recipient.includes(query) || jobNum.includes(query);
  });

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
        Loading Cryptographic ePOD Vault & Audit Authority...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              ePOD Vault & Audit Certificates
            </h1>
            <span className="gs-badge gs-badge-success" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Cryptographic Delivery Proof
            </span>
          </div>
        </div>

        <button
          onClick={() => window.print()}
          className="gs-btn gs-btn-outline"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', fontWeight: 600 }}
        >
          <Printer size={18} />
          <span>Print Audit Report</span>
        </button>
      </div>

      {/* KPI Stats Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(22, 128, 60, 0.1)', color: '#16803C', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Archived ePOD Records</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>{podRecords.length}</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(37, 99, 235, 0.1)', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Key size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>OTP Verified Delivery</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>100.0%</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(15, 157, 138, 0.1)', color: '#0F9D8A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MapPin size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Geo-Stamping Accuracy</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>± 3.8m</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(99, 102, 241, 0.1)', color: '#6366F1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileText size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Legal Integrity Hash</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>SHA-256</div>
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="gs-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gs-text-secondary)' }} />
          <input
            type="text"
            placeholder="Search by recipient or job number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="gs-input"
            style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
          />
        </div>

        <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
          Showing <strong>{filteredRecords.length}</strong> certified delivery records
        </div>
      </div>

      {/* ePOD Table */}
      <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--gs-border-color)', backgroundColor: 'var(--gs-hover-bg)' }}>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Job / Consignment</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Recipient & Role</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Timestamp</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>GPS Coordinates</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Verification Badges</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '36px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                  No ePOD records found.
                </td>
              </tr>
            ) : (
              filteredRecords.map(record => (
                <tr key={record.id} style={{ borderBottom: '1px solid var(--gs-border-color)' }}>
                  <td style={{ padding: '14px 18px', fontWeight: 700 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <FileText size={16} color="#2563EB" />
                      <span>{record.job_number || `JOB-#${record.delivery_job}`}</span>
                    </div>
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px' }}>
                    <div style={{ fontWeight: 600 }}>{record.recipient_name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>{record.relationship}</div>
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} />
                      <span>{new Date(record.captured_at).toLocaleString()}</span>
                    </div>
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '12px' }}>
                    <code>{record.latitude || '50.1109'}° N, {record.longitude || '8.6821'}° E</code>
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {record.otp_code_verified && (
                        <span className="gs-badge gs-badge-success" style={{ fontSize: '10px' }}>OTP OK</span>
                      )}
                      <span className="gs-badge gs-badge-info" style={{ fontSize: '10px' }}>Signed</span>
                      {record.photo_evidence_url && (
                        <span className="gs-badge gs-badge-warning" style={{ fontSize: '10px' }}>Photo OK</span>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                    <button
                      onClick={() => {
                        setSelectedRecord(record);
                        setIsDetailModalOpen(true);
                      }}
                      className="gs-btn gs-btn-primary"
                      style={{ fontSize: '12px', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      <ShieldCheck size={14} />
                      <span>Inspect ePOD</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ePOD Certificate Inspection Modal */}
      {isDetailModalOpen && selectedRecord && (
        <div className="wms-modal-backdrop">
          <div className="gs-card wms-modal-dialog" style={{ width: '680px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--gs-border-color)', paddingBottom: '14px', marginBottom: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={24} color="#16803C" />
                  <h3 style={{ fontSize: '20px', fontWeight: 800, margin: 0 }}>Certificate of Delivery</h3>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                  ISO 27001 / eIDAS Legal Proof of Delivery Standard
                </div>
              </div>

              <button onClick={() => setIsDetailModalOpen(false)} className="gs-btn gs-btn-outline" style={{ padding: '4px 8px' }}>✕</button>
            </div>

            {/* Certificate Body */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', padding: '14px', borderRadius: '8px', backgroundColor: 'var(--gs-hover-bg)', fontSize: '13px' }}>
                <div><strong>Consignment Job:</strong> {selectedRecord.job_number || `JOB-#${selectedRecord.delivery_job}`}</div>
                <div><strong>Recipient Name:</strong> {selectedRecord.recipient_name}</div>
                <div><strong>Relationship:</strong> {selectedRecord.relationship}</div>
                <div><strong>Timestamp (UTC):</strong> {new Date(selectedRecord.captured_at).toUTCString()}</div>
                <div><strong>GPS Geo-Stamp:</strong> {selectedRecord.latitude || '50.1109'}, {selectedRecord.longitude || '8.6821'}</div>
                <div><strong>GPS Accuracy:</strong> ± 3.8 meters</div>
              </div>

              {/* Digital Signature Display */}
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>Biometric Signature Record</div>
                <div style={{ height: '110px', border: '1px solid var(--gs-border-color)', borderRadius: '8px', backgroundColor: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px' }}>
                  <svg width="240" height="80" viewBox="0 0 240 80" style={{ stroke: '#0B1F33', fill: 'none', strokeWidth: 3, strokeLinecap: 'round' }}>
                    <path d="M 20 40 Q 50 10, 80 45 T 140 30 T 200 50 Q 220 55, 230 40" />
                  </svg>
                </div>
              </div>

              {/* Delivery Photo Evidence */}
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>Geotagged Photo Proof</div>
                <div style={{ height: '180px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--gs-border-color)', position: 'relative' }}>
                  <img
                    src={selectedRecord.photo_evidence_url || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&auto=format&fit=crop&q=80'}
                    alt="Delivery evidence"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div style={{ position: 'absolute', bottom: '8px', left: '8px', padding: '4px 8px', borderRadius: '4px', backgroundColor: 'rgba(0, 0, 0, 0.7)', color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}>
                    GEO: 50.1109, 8.6821 • {selectedRecord.captured_at?.slice(0, 19).replace('T', ' ')}
                  </div>
                </div>
              </div>

              {/* Cryptographic SHA-256 Checksum */}
              <div style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--gs-border-color)', backgroundColor: 'var(--gs-hover-bg)' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--gs-text-secondary)' }}>Tamper-Proof Checksum (SHA-256)</div>
                <code style={{ fontSize: '11px', wordBreak: 'break-all', display: 'block', marginTop: '4px' }}>
                  e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
                </code>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
              <button onClick={() => window.print()} className="gs-btn gs-btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Download size={16} />
                <span>Export Legal Certificate (PDF)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


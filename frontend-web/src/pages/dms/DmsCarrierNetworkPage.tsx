import React, { useState, useEffect } from 'react';
import {
  dmsApi
} from './dms_api';
import {
  DmsCarrierPartner
} from './dms_types';
import {
  Truck,
  Plus,
  Search,
  CheckCircle2,
  Star,
  ShieldCheck,
  TrendingUp,
  Percent,
  Clock,
  ExternalLink,
  Building
} from 'lucide-react';

export const DmsCarrierNetworkPage: React.FC = () => {
  const [carriers, setCarriers] = useState<DmsCarrierPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [createForm, setCreateForm] = useState({
    code: 'DHL-EXPRESS',
    name: 'DHL Express Europe GmbH',
    integration_type: 'API_EDI',
    contact_email: 'dispatch@dhl.com',
    contact_phone: '+49 228 1820',
    on_time_sla_target_pct: 98.5
  });

  const fetchData = async () => {
    try {
      const data = await dmsApi.getCarriers();
      setCarriers(data);
    } catch (err) {
      console.error('Failed to load carriers', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await dmsApi.createCarrier({
        code: createForm.code,
        name: createForm.name,
        contact_email: createForm.contact_email,
        contact_phone: createForm.contact_phone,
        is_active: true
      });
      alert(`Carrier Partner ${createForm.name} onboarded.`);
      setIsCreateModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Carrier onboarding failed');
    }
  };

  const filteredCarriers = carriers.filter(c => {
    const q = searchQuery.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
  });

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
        Loading 3PL Carrier Network & Scorecards...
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
              3PL Carrier Network & Performance Scorecards
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Multi-Carrier Orchestration
            </span>
          </div>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="gs-btn gs-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', fontWeight: 600 }}
        >
          <Plus size={18} />
          <span>Onboard Carrier Partner</span>
        </button>
      </div>

      {/* KPI Stats Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(37, 99, 235, 0.1)', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Truck size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Active Carrier Partners</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>{carriers.length}</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TrendingUp size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Network On-Time Average</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>98.2%</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Avg Middle-Mile Transit</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>14.2 hrs</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(99, 102, 241, 0.1)', color: '#6366F1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Claims & Incident Rate</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>0.08%</div>
          </div>
        </div>
      </div>

      {/* Carrier Grid Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
        {filteredCarriers.map(carrier => (
          <div
            key={carrier.id}
            className="gs-card"
            style={{
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px'
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    color: '#2563EB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Building size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>{carrier.name}</h3>
                    <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                      <code>{carrier.code}</code>
                    </div>
                  </div>
                </div>

                <span className="gs-badge gs-badge-success" style={{ fontSize: '11px' }}>
                  Active Partner
                </span>
              </div>

              {/* Performance Metrics Box */}
              <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: 'var(--gs-hover-bg)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>On-Time SLA</div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#16803C', marginTop: '2px' }}>98.6%</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>First Attempt Rate</div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#2563EB', marginTop: '2px' }}>97.1%</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Avg Stop Cost</div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#172B4D', marginTop: '2px' }}>€3.40</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>API Latency</div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#0F9D8A', marginTop: '2px' }}>120ms</div>
                </div>
              </div>

              <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div>Email: <strong>{carrier.contact_email || 'dispatch@carrier.com'}</strong></div>
                <div>Phone: <strong>{carrier.contact_phone || '+49 228 1820'}</strong></div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--gs-border-color)', paddingTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: '#0F9D8A', fontWeight: 600 }}>REST API Integrated</span>
              <button className="gs-btn gs-btn-outline" style={{ fontSize: '12px', padding: '6px 12px' }}>
                View Scorecard
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Onboard Carrier Modal */}
      {isCreateModalOpen && (
        <div className="wms-modal-backdrop">
          <div className="gs-card wms-modal-dialog" style={{ width: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Onboard New 3PL Carrier Partner</h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="gs-btn gs-btn-outline" style={{ padding: '4px 8px' }}>✕</button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Carrier Partner Code</label>
                <input
                  type="text"
                  value={createForm.code}
                  onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
                  className="gs-input"
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Commercial Company Name</label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="gs-input"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Contact Email</label>
                  <input
                    type="email"
                    value={createForm.contact_email}
                    onChange={(e) => setCreateForm({ ...createForm, contact_email: e.target.value })}
                    className="gs-input"
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Contact Phone</label>
                  <input
                    type="text"
                    value={createForm.contact_phone}
                    onChange={(e) => setCreateForm({ ...createForm, contact_phone: e.target.value })}
                    className="gs-input"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsCreateModalOpen(false)} className="gs-btn gs-btn-outline">Cancel</button>
                <button type="submit" className="gs-btn gs-btn-primary">Register Partner</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


import React, { useState, useEffect } from 'react';
import { fmsApi } from './fms_api';
import { FmsDriver, FmsDepot } from './fms_types';
import {
  UserCheck,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Phone,
  Mail,
  Award
} from 'lucide-react';

export const FmsDriversPage: React.FC = () => {
  const [drivers, setDrivers] = useState<FmsDriver[]>([]);
  const [depots, setDepots] = useState<FmsDepot[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDutyStatus, setSelectedDutyStatus] = useState<string>('ALL');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [createForm, setCreateForm] = useState({
    driver_code: `DRV-${Math.floor(100 + Math.random() * 900)}`,
    full_name: '',
    phone_number: '+49 ',
    email: '',
    licence_number: `DL-DE-${Math.floor(1000000 + Math.random() * 9000000)}`,
    licence_class: 'CLASS_CE',
    licence_country: 'Germany',
    licence_expiry_date: '2028-06-30',
    home_depot: ''
  });

  const fetchData = async () => {
    try {
      const [d, dp] = await Promise.all([
        fmsApi.getDrivers(),
        fmsApi.getDepots()
      ]);
      setDrivers(d);
      setDepots(dp);
      if (dp.length > 0 && !createForm.home_depot) {
        setCreateForm(prev => ({ ...prev, home_depot: String(dp[0].id) }));
      }
    } catch (err) {
      console.error('Failed to load driver data', err);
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
      await fmsApi.createDriver({
        driver_code: createForm.driver_code,
        full_name: createForm.full_name,
        phone_number: createForm.phone_number,
        email: createForm.email,
        licence_number: createForm.licence_number,
        licence_class: createForm.licence_class,
        licence_country: createForm.licence_country,
        licence_expiry_date: createForm.licence_expiry_date,
        home_depot: parseInt(createForm.home_depot),
        duty_status: 'OFF_DUTY',
        safety_score: '98.5',
        is_active: true
      });
      alert(`Driver ${createForm.full_name} onboarded successfully.`);
      setIsCreateModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Driver onboarding failed');
    }
  };

  const filteredDrivers = drivers.filter(d => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = d.full_name.toLowerCase().includes(q) ||
      d.driver_code.toLowerCase().includes(q) ||
      d.licence_number.toLowerCase().includes(q);
    const matchesStatus = selectedDutyStatus === 'ALL' || d.duty_status === selectedDutyStatus;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
        Loading Commercial Driver Workforce...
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
              Driver Workforce & Qualifications
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              EU Tachograph & ADR Roster
            </span>
          </div>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="gs-btn gs-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', fontWeight: 600 }}
        >
          <Plus size={18} />
          <span>Onboard Driver</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="gs-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '280px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gs-text-secondary)' }} />
            <input
              type="text"
              placeholder="Search driver name, code, licence..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="gs-input"
              style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--gs-text-secondary)' }}>Duty Status:</span>
            <select
              value={selectedDutyStatus}
              onChange={(e) => setSelectedDutyStatus(e.target.value)}
              className="gs-input"
              style={{ height: '38px', fontSize: '13px', width: '180px' }}
            >
              <option value="ALL">All Duty Statuses</option>
              <option value="DRIVING">Driving (Tachograph)</option>
              <option value="ON_DUTY">On Duty (Depot)</option>
              <option value="OFF_DUTY">Off Duty / Rest</option>
              <option value="LEAVE">On Leave</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
        </div>

        <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
          Showing <strong>{filteredDrivers.length}</strong> of <strong>{drivers.length}</strong> commercial drivers
        </div>
      </div>

      {/* Drivers Table */}
      <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--gs-border-color)', backgroundColor: 'var(--gs-hover-bg)' }}>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Driver Code & Name</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Licence Class & Expiry</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Home Depot</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Contact</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Driving Today</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Safety Score</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Duty Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredDrivers.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '36px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                  No drivers match the filter.
                </td>
              </tr>
            ) : (
              filteredDrivers.map(driver => (
                <tr key={driver.id} style={{ borderBottom: '1px solid var(--gs-border-color)' }}>
                  <td style={{ padding: '14px 18px', fontWeight: 700 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <UserCheck size={16} color="#2563EB" />
                      <div>
                        <div>{driver.full_name}</div>
                        <code style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>{driver.driver_code}</code>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px' }}>
                    <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
                      {driver.licence_class}
                    </span>
                    <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                      Expires: {driver.licence_expiry_date}
                    </div>
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px' }}>
                    {driver.home_depot_name || 'Frankfurt Hub'}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                    <div>{driver.phone_number}</div>
                    {driver.email && <div>{driver.email}</div>}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px', fontWeight: 600 }}>
                    {driver.total_driving_hours_today} hrs / 9.0 max
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Award size={14} color="#16803C" />
                      <strong style={{ color: '#16803C', fontSize: '13px' }}>{driver.safety_score}%</strong>
                    </div>
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <span className={`gs-badge ${
                      driver.duty_status === 'DRIVING' ? 'gs-badge-info' :
                      driver.duty_status === 'ON_DUTY' ? 'gs-badge-success' :
                      driver.duty_status === 'SUSPENDED' ? 'gs-badge-danger' : 'gs-badge-warning'
                    }`}>
                      {driver.duty_status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Onboard Driver Modal */}
      {isCreateModalOpen && (
        <div className="wms-modal-backdrop">
          <div className="gs-card wms-modal-dialog" style={{ width: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Onboard Commercial Driver</h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="gs-btn gs-btn-outline" style={{ padding: '4px 8px' }}>✕</button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Driver Code</label>
                  <input
                    type="text"
                    value={createForm.driver_code}
                    onChange={(e) => setCreateForm({ ...createForm, driver_code: e.target.value })}
                    className="gs-input"
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Full Name</label>
                  <input
                    type="text"
                    value={createForm.full_name}
                    onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                    className="gs-input"
                    placeholder="e.g. Klaus Schneider"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Phone Number</label>
                  <input
                    type="text"
                    value={createForm.phone_number}
                    onChange={(e) => setCreateForm({ ...createForm, phone_number: e.target.value })}
                    className="gs-input"
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Business Email</label>
                  <input
                    type="email"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    className="gs-input"
                    placeholder="name@globsuite.io"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Licence Number</label>
                  <input
                    type="text"
                    value={createForm.licence_number}
                    onChange={(e) => setCreateForm({ ...createForm, licence_number: e.target.value })}
                    className="gs-input"
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Licence Class</label>
                  <select
                    value={createForm.licence_class}
                    onChange={(e) => setCreateForm({ ...createForm, licence_class: e.target.value })}
                    className="gs-input"
                  >
                    <option value="CLASS_CE">Class CE (Articulated Heavy + Trailer)</option>
                    <option value="CLASS_C">Class C (Rigid Truck &gt; 3.5t)</option>
                    <option value="CLASS_C1">Class C1 (Medium 3.5t - 7.5t)</option>
                    <option value="CLASS_B">Class B (Van &lt;= 3.5t)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Expiry Date</label>
                  <input
                    type="date"
                    value={createForm.licence_expiry_date}
                    onChange={(e) => setCreateForm({ ...createForm, licence_expiry_date: e.target.value })}
                    className="gs-input"
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Home Depot</label>
                  <select
                    value={createForm.home_depot}
                    onChange={(e) => setCreateForm({ ...createForm, home_depot: e.target.value })}
                    className="gs-input"
                    required
                  >
                    {depots.map(dp => (
                      <option key={dp.id} value={String(dp.id)}>{dp.code} - {dp.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsCreateModalOpen(false)} className="gs-btn gs-btn-outline">Cancel</button>
                <button type="submit" className="gs-btn gs-btn-primary">Register Driver</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

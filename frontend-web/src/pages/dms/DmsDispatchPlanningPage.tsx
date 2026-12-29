import React, { useState, useEffect, useCallback } from 'react';
import { dmsApi } from './dms_api';
import { DmsRouteWave, DmsHub, DmsDriver, DmsDeliveryJob } from './dms_types';
import { DmsStatusBadge } from './DmsStatusBadge';
import {
  Layers,
  Truck,
  Plus,
  Search,
  FileText,
  Send,
  Navigation,
  Shield,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  X,
  Zap,
  UserCheck
} from 'lucide-react';

export const DmsDispatchPlanningPage: React.FC = () => {
  const [waves, setWaves] = useState<DmsRouteWave[]>([]);
  const [hubs, setHubs] = useState<DmsHub[]>([]);
  const [drivers, setDrivers] = useState<DmsDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHub, setSelectedHub] = useState<string>('ALL');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals & Wave Jobs
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedWave, setSelectedWave] = useState<DmsRouteWave | null>(null);
  const [waveJobs, setWaveJobs] = useState<DmsDeliveryJob[]>([]);
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [isManifestModalOpen, setIsManifestModalOpen] = useState(false);

  // Forms matching DmsRouteWave Django model fields
  const todayIso = new Date().toISOString().slice(0, 10);
  const [newWaveForm, setNewWaveForm] = useState({
    hub_id: '',
    wave_number: `WAVE-${todayIso.replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
    wave_date: todayIso,
    shift: 'Morning Express (08:00 - 12:00)',
    driver_id: '',
    planned_distance_km: '42.50',
  });

  const [dispatchForm, setDispatchForm] = useState({
    driver_id: '',
    vehicle_plate: 'HH-DL-9921',
    seal_number: `SEAL-${Math.floor(10000 + Math.random() * 90000)}`,
  });

  const notify = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [wavesData, hubsData, driversData] = await Promise.all([
        dmsApi.getRouteWaves(),
        dmsApi.getHubs(),
        dmsApi.getDrivers(),
      ]);
      setWaves(Array.isArray(wavesData) ? wavesData : []);
      setHubs(Array.isArray(hubsData) ? hubsData : []);
      setDrivers(Array.isArray(driversData) ? driversData : []);
      if (hubsData.length > 0) {
        setNewWaveForm((prev) => ({ ...prev, hub_id: prev.hub_id || String(hubsData[0].id) }));
      }
    } catch (err: any) {
      const msg = err?.response?.data?.detail || 'Failed to load route waves and hubs.';
      notify('error', msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenManifest = async (wave: DmsRouteWave) => {
    setSelectedWave(wave);
    setIsManifestModalOpen(true);
    try {
      const jobs = await dmsApi.getJobs({ route_wave: wave.id });
      setWaveJobs(Array.isArray(jobs) ? jobs : []);
    } catch {
      setWaveJobs([]);
    }
  };

  const handleOpenDispatch = (wave: DmsRouteWave) => {
    setSelectedWave(wave);
    setDispatchForm({
      driver_id: wave.driver ? String(wave.driver) : drivers[0]?.id ? String(drivers[0].id) : '',
      vehicle_plate: wave.manifest?.vehicle_plate || 'HH-DL-9921',
      seal_number: wave.manifest?.security_seal_number || `SEAL-${Math.floor(10000 + Math.random() * 90000)}`,
    });
    setIsDispatchModalOpen(true);
  };

  const handleCreateWave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await dmsApi.createRouteWave({
        hub: parseInt(newWaveForm.hub_id, 10),
        wave_number: newWaveForm.wave_number.trim(),
        wave_date: newWaveForm.wave_date,
        shift: newWaveForm.shift,
        driver: newWaveForm.driver_id ? parseInt(newWaveForm.driver_id, 10) : undefined,
        planned_distance_km: newWaveForm.planned_distance_km as any,
        status: 'PLANNED',
      });
      notify('success', `Route wave ${newWaveForm.wave_number} planned successfully.`);
      setIsCreateModalOpen(false);
      setNewWaveForm((prev) => ({
        ...prev,
        wave_number: `WAVE-${todayIso.replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
      }));
      await fetchData();
    } catch (err: any) {
      const detail =
        err?.response?.data?.detail ||
        err?.response?.data?.wave_number?.[0] ||
        JSON.stringify(err?.response?.data || 'Failed to create route wave');
      notify('error', String(detail));
    }
  };

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWave) return;
    try {
      await dmsApi.dispatchWave(selectedWave.id, {
        driver_id: dispatchForm.driver_id ? parseInt(dispatchForm.driver_id, 10) : undefined,
        vehicle_plate: dispatchForm.vehicle_plate,
        seal_number: dispatchForm.seal_number,
      });
      notify('success', `Wave ${selectedWave.wave_number || selectedWave.wave_code} dispatched with departure manifest.`);
      setIsDispatchModalOpen(false);
      await fetchData();
    } catch (err: any) {
      const detail = err?.response?.data?.detail || err?.response?.data?.message || 'Dispatch failed';
      notify('error', String(detail));
    }
  };

  const filteredWaves = waves.filter((w) => {
    const waveId = (w.wave_number || w.wave_code || '').toLowerCase();
    const shiftStr = (w.shift || '').toLowerCase();
    const driverStr = (w.driver_name || '').toLowerCase();
    const q = searchQuery.toLowerCase();
    const matchesSearch = waveId.includes(q) || shiftStr.includes(q) || driverStr.includes(q);
    const matchesHub = selectedHub === 'ALL' || String(w.hub) === selectedHub;
    return matchesSearch && matchesHub;
  });

  const totalStops = waves.reduce((acc, w) => acc + (w.total_stops || 0), 0);
  const totalPackages = waves.reduce((acc, w) => acc + (w.total_packages || 0), 0);
  const activeDispatched = waves.filter((w) => w.status === 'DISPATCHED').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {notice && (
        <div
          role="alert"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 16px',
            borderRadius: '8px',
            border: `1px solid ${notice.type === 'success' ? '#A7F3D0' : '#FECACA'}`,
            background: notice.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            color: notice.type === 'success' ? '#16803C' : '#C0392B',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {notice.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            {notice.text}
          </span>
          <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="dms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '20px', fontWeight: 800, margin: 0, color: '#172B4D' }}>
              Dispatch Planning &amp; Route Waves
            </h1>
            <span className="dms-badge dms-badge-info">DMS Departure Manifests</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={fetchData} className="dms-btn" title="Refresh waves">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await dmsApi.autoPlanWaves(selectedHub !== 'ALL' ? Number(selectedHub) : undefined);
                notify('success', `Auto-Planned ${res.waves_created} wave(s) covering ${res.jobs_planned} job(s).`);
                await fetchData();
              } catch (err: any) {
                notify('error', err?.response?.data?.detail || 'Auto-plan failed');
              }
            }}
            className="dms-btn dms-btn-teal"
          >
            <Zap size={15} />
            <span>Auto-Plan Waves</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await dmsApi.autoDispatchWaves();
                notify('success', `Auto-Dispatched ${res.dispatched_waves} ready wave(s).`);
                await fetchData();
              } catch (err: any) {
                notify('error', err?.response?.data?.detail || 'Auto-dispatch failed');
              }
            }}
            className="dms-btn"
          >
            <Send size={15} />
            <span>Auto-Dispatch Ready</span>
          </button>
          <button type="button" onClick={() => setIsCreateModalOpen(true)} className="dms-btn dms-btn-primary">
            <Plus size={16} />
            <span>Manual Plan Wave</span>
          </button>
        </div>
      </div>

      {/* KPI Strip (DB-backed) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
        <div className="dms-card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '9px', background: '#E9F3FC', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Layers size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11.5px', color: '#5B6B7A', fontWeight: 600 }}>Total Route Waves</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#172B4D' }}>{waves.length}</div>
          </div>
        </div>

        <div className="dms-card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '9px', background: '#E8F7F4', color: '#0F9D8A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Truck size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11.5px', color: '#5B6B7A', fontWeight: 600 }}>Dispatched on Road</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#172B4D' }}>{activeDispatched}</div>
          </div>
        </div>

        <div className="dms-card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '9px', background: '#FEF6E7', color: '#B7791F', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Navigation size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11.5px', color: '#5B6B7A', fontWeight: 600 }}>Planned Stops</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#172B4D' }}>{totalStops}</div>
          </div>
        </div>

        <div className="dms-card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '9px', background: '#EEF2FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11.5px', color: '#5B6B7A', fontWeight: 600 }}>Staged Parcels</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: '#172B4D' }}>{totalPackages}</div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="dms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '280px' }}>
            <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#5B6B7A' }} />
            <input
              type="text"
              placeholder="Search wave #, shift, driver..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%', padding: '8px 12px 8px 32px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '13px' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#5B6B7A' }}>Hub:</span>
            <select
              value={selectedHub}
              onChange={(e) => setSelectedHub(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '13px', background: '#FFFFFF' }}
            >
              <option value="ALL">All Dispatch Hubs</option>
              {hubs.map((h) => (
                <option key={h.id} value={String(h.id)}>
                  {h.code} - {h.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ fontSize: '12.5px', color: '#5B6B7A' }}>
          Showing <strong>{filteredWaves.length}</strong> route waves
        </div>
      </div>

      {/* Waves Data Table */}
      <div className="dms-table-wrap">
        <table className="dms-table">
          <thead>
            <tr>
              <th>Wave Number</th>
              <th>Hub</th>
              <th>Date &amp; Shift</th>
              <th>Driver / Carrier</th>
              <th>Stops &amp; Parcels</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#5B6B7A' }}>
                  Loading dispatch route waves...
                </td>
              </tr>
            ) : filteredWaves.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#5B6B7A' }}>
                  No route waves match the current filters.
                </td>
              </tr>
            ) : (
              filteredWaves.map((wave) => {
                const displayWaveNum = wave.wave_number || wave.wave_code || `WAVE-${wave.id}`;
                return (
                  <tr key={wave.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#2563EB' }}>
                        <Layers size={15} />
                        <span>{displayWaveNum}</span>
                      </div>
                      <div style={{ fontSize: '10.5px', color: '#5B6B7A', marginTop: '2px' }}>
                        Plan: {wave.planning_mode || 'MANUAL'} • Assign: {wave.assignment_mode || 'MANUAL'}
                      </div>
                    </td>
                    <td>
                      <span className="dms-badge dms-badge-info">
                        {(wave as any).hub_code || wave.hub_name || `Hub #${wave.hub}`}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{wave.shift || 'Standard Shift'}</div>
                      <div style={{ fontSize: '11.5px', color: '#5B6B7A' }}>{wave.wave_date || '-'}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{wave.driver_name || wave.carrier_name || 'Unassigned'}</div>
                      <div style={{ fontSize: '11.5px', color: '#5B6B7A' }}>
                        {(wave as any).planned_distance_km ? `${(wave as any).planned_distance_km} km est.` : ''}
                      </div>
                    </td>
                    <td>
                      <strong>{wave.total_stops || 0}</strong> stops • <strong>{wave.total_packages || 0}</strong> parcels
                    </td>
                    <td>
                      <DmsStatusBadge status={wave.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => handleOpenManifest(wave)} className="dms-btn">
                          <FileText size={14} />
                          <span>Manifest</span>
                        </button>

                        {wave.status === 'PLANNED' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const res = await dmsApi.autoAssignWave(wave.id);
                                notify('success', res.assigned_type === 'NONE' ? res.detail : `Auto-assigned to ${res.driver_name || res.carrier_name}`);
                                await fetchData();
                              } catch (err: any) {
                                notify('error', err?.response?.data?.detail || 'Auto-assign failed');
                              }
                            }}
                            className="dms-btn dms-btn-teal"
                          >
                            <UserCheck size={14} />
                            <span>Auto-Assign</span>
                          </button>
                        )}

                        {wave.status !== 'DISPATCHED' && wave.status !== 'COMPLETED' && (
                          <button type="button" onClick={() => handleOpenDispatch(wave)} className="dms-btn dms-btn-primary">
                            <Send size={14} />
                            <span>Manual Dispatch</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal 1: Plan Route Wave */}
      {isCreateModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 31, 51, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 60,
          }}
        >
          <div className="dms-card" style={{ width: '500px', maxWidth: '100%', padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 800, margin: 0 }}>Plan New Route Wave</h3>
              <button type="button" onClick={() => setIsCreateModalOpen(false)} className="dms-btn" style={{ padding: '4px 8px' }}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleCreateWave} style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12.5px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Dispatch Hub *</label>
                <select
                  value={newWaveForm.hub_id}
                  onChange={(e) => setNewWaveForm({ ...newWaveForm, hub_id: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', background: '#FFFFFF' }}
                  required
                >
                  {hubs.map((h) => (
                    <option key={h.id} value={String(h.id)}>
                      {h.code} - {h.name} ({h.city})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Wave Number *</label>
                  <input
                    type="text"
                    value={newWaveForm.wave_number}
                    onChange={(e) => setNewWaveForm({ ...newWaveForm, wave_number: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Wave Date *</label>
                  <input
                    type="date"
                    value={newWaveForm.wave_date}
                    onChange={(e) => setNewWaveForm({ ...newWaveForm, wave_date: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8' }}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Shift Window</label>
                  <select
                    value={newWaveForm.shift}
                    onChange={(e) => setNewWaveForm({ ...newWaveForm, shift: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', background: '#FFFFFF' }}
                  >
                    <option value="Morning Express (08:00 - 12:00)">Morning Express (08:00 - 12:00)</option>
                    <option value="Afternoon Standard (12:00 - 17:00)">Afternoon Standard (12:00 - 17:00)</option>
                    <option value="Evening Same-Day (17:00 - 21:00)">Evening Same-Day (17:00 - 21:00)</option>
                    <option value="Night Linehaul Trunk">Night Linehaul Trunk</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Planned Distance (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newWaveForm.planned_distance_km}
                    onChange={(e) => setNewWaveForm({ ...newWaveForm, planned_distance_km: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Assign Driver (Optional)</label>
                <select
                  value={newWaveForm.driver_id}
                  onChange={(e) => setNewWaveForm({ ...newWaveForm, driver_id: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', background: '#FFFFFF' }}
                >
                  <option value="">-- Assign at Dispatch Gate --</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.full_name || d.name} ({d.driver_code} • {d.vehicle_type})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" onClick={() => setIsCreateModalOpen(false)} className="dms-btn">
                  Cancel
                </button>
                <button type="submit" className="dms-btn dms-btn-primary">
                  Create Route Wave
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: 1-Click Dispatch Release */}
      {isDispatchModalOpen && selectedWave && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 31, 51, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 60,
          }}
        >
          <div className="dms-card" style={{ width: '460px', maxWidth: '100%', padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 800, margin: 0 }}>Dispatch Wave &amp; Seal Vehicle</h3>
              <button type="button" onClick={() => setIsDispatchModalOpen(false)} className="dms-btn" style={{ padding: '4px 8px' }}>
                <X size={15} />
              </button>
            </div>

            <div style={{ padding: '12px', borderRadius: '8px', background: '#F4F6F8', border: '1px solid #D9E1E8', marginBottom: '14px', fontSize: '12.5px' }}>
              <div>Wave: <strong>{selectedWave.wave_number || selectedWave.wave_code}</strong></div>
              <div>Hub: <strong>{selectedWave.hub_name || `Hub #${selectedWave.hub}`}</strong></div>
              <div>Shift: <strong>{selectedWave.shift} ({selectedWave.wave_date})</strong></div>
            </div>

            <form onSubmit={handleDispatchSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12.5px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Driver Assignment</label>
                <select
                  value={dispatchForm.driver_id}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, driver_id: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', background: '#FFFFFF' }}
                >
                  <option value="">Keep current / Dispatch agent</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.full_name || d.name} ({d.driver_code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Vehicle Plate *</label>
                <input
                  type="text"
                  value={dispatchForm.vehicle_plate}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, vehicle_plate: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8' }}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Security Cargo Seal Number *</label>
                <input
                  type="text"
                  value={dispatchForm.seal_number}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, seal_number: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" onClick={() => setIsDispatchModalOpen(false)} className="dms-btn">
                  Cancel
                </button>
                <button type="submit" className="dms-btn dms-btn-primary">
                  <Send size={14} />
                  <span>Confirm Dispatch Release</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Departure Manifest Inspection */}
      {isManifestModalOpen && selectedWave && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 31, 51, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 60,
          }}
        >
          <div className="dms-card" style={{ width: '640px', maxWidth: '100%', padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={18} color="#2563EB" />
                <h3 style={{ fontSize: '17px', fontWeight: 800, margin: 0 }}>Departure Manifest</h3>
              </div>
              <button type="button" onClick={() => setIsManifestModalOpen(false)} className="dms-btn" style={{ padding: '4px 8px' }}>
                <X size={15} />
              </button>
            </div>

            <div style={{ border: '1px solid #D9E1E8', borderRadius: '8px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12.5px' }}>
                <div><strong>Manifest ID:</strong> {selectedWave.manifest?.manifest_number || `MAN-${selectedWave.wave_number}`}</div>
                <div><strong>Wave Number:</strong> {selectedWave.wave_number}</div>
                <div><strong>Shift:</strong> {selectedWave.shift}</div>
                <div><strong>Date:</strong> {selectedWave.wave_date}</div>
                <div><strong>Vehicle Plate:</strong> {selectedWave.manifest?.vehicle_plate || 'Pending gate assignment'}</div>
                <div><strong>Security Seal:</strong> {selectedWave.manifest?.security_seal_number || 'Unsealed'}</div>
                <div><strong>Driver:</strong> {selectedWave.manifest?.driver_name || selectedWave.driver_name || 'Pending'}</div>
                <div><strong>Status:</strong> <DmsStatusBadge status={selectedWave.status} /></div>
              </div>

              <div>
                <div style={{ fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                  Manifested Consignments ({waveJobs.length})
                </div>
                {waveJobs.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '220px', overflowY: 'auto' }}>
                    {waveJobs.map((j, idx) => (
                      <div key={j.id} style={{ padding: '8px 10px', borderRadius: '6px', background: '#F4F6F8', fontSize: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>
                          <strong>#{idx + 1} • {j.job_number}</strong> — {j.consignee_name} ({j.delivery_address}, {j.city})
                        </span>
                        <DmsStatusBadge status={j.status} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ padding: '10px', fontSize: '12px', color: '#5B6B7A', background: '#F4F6F8', borderRadius: '6px' }}>
                    No individual consignments linked to this wave yet.
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
              {waveJobs.length > 0 && (
                <button
                  type="button"
                  onClick={() => dmsApi.downloadBatchManifestPdf(waveJobs.map((j) => j.id))}
                  className="dms-btn dms-btn-primary"
                >
                  <FileText size={14} />
                  <span>Download Manifest PDF</span>
                </button>
              )}
              <button type="button" onClick={() => window.print()} className="dms-btn">
                <FileText size={14} />
                <span>Print View</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

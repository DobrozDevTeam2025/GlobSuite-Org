import React, { useState, useEffect } from 'react';
import { fmsApi } from './fms_api';
import {
  flushOfflineInspections,
  getQueuedOfflineInspections,
  queueOfflineInspection,
} from './fms_offline_sync';
import { FmsInspection, FmsDefect, FmsVehicle, FmsDriver } from './fms_types';
import {
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Search,
  Filter,
  Truck,
  User,
  ShieldAlert,
  Calendar,
  FileText
} from 'lucide-react';

export const FmsInspectionsPage: React.FC = () => {
  const [inspections, setInspections] = useState<FmsInspection[]>([]);
  const [defects, setDefects] = useState<FmsDefect[]>([]);
  const [vehicles, setVehicles] = useState<FmsVehicle[]>([]);
  const [drivers, setDrivers] = useState<FmsDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'inspections' | 'defects'>('inspections');

  // Submit Inspection Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [offlineCount, setOfflineCount] = useState(0);

  // Form State
  const [selectedVehicleId, setSelectedVehicleId] = useState<number>(0);
  const [selectedDriverId, setSelectedDriverId] = useState<number>(0);
  const [inspectionType, setInspectionType] = useState('pre_trip');
  const [odometerKm, setOdometerKm] = useState('142500');
  const [overallResult, setOverallResult] = useState('pass');
  const [notes, setNotes] = useState('');

  // Checklist items
  const [checklist, setChecklist] = useState({
    brakes_passed: true,
    tires_tread_passed: true,
    lights_signaling_passed: true,
    steering_suspension_passed: true,
    fluids_oil_passed: true,
    cargo_coupling_passed: true,
    safety_gear_passed: true
  });

  // Defect addition inside form
  const [defectTitle, setDefectTitle] = useState('');
  const [defectSeverity, setDefectSeverity] = useState('major');
  const [defectComponent, setDefectComponent] = useState('Brakes');
  const [isGroundedDefect, setIsGroundedDefect] = useState(false);

  const fetchData = async () => {
    try {
      const [iList, dList, vList, drList] = await Promise.all([
        fmsApi.getInspections(),
        fmsApi.getDefects(),
        fmsApi.getVehicles(),
        fmsApi.getDrivers()
      ]);
      setInspections(iList);
      setDefects(dList);
      setVehicles(vList);
      setDrivers(drList);
    } catch (err) {
      console.error('Error fetching inspections:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    getQueuedOfflineInspections().then((q) => setOfflineCount(q.length)).catch(() => {});
  }, []);

  const handleSubmitInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicleId || !selectedDriverId) {
      alert('Please select vehicle and driver.');
      return;
    }

    setSubmitting(true);
    try {
      const defectsPayload = overallResult === 'fail' && defectTitle ? [
        {
          defect_title: defectTitle,
          component_area: defectComponent,
          severity: defectSeverity,
          is_grounded_defect: isGroundedDefect || defectSeverity === 'critical'
        }
      ] : [];

      await fmsApi.submitInspection({
        vehicle_id: selectedVehicleId,
        driver_id: selectedDriverId,
        inspection_type: inspectionType,
        odometer_km: Number(odometerKm) || 0,
        overall_result: overallResult,
        notes: notes || 'Pre-trip driver inspection verified.',
        defects: defectsPayload
      });

      alert(
        overallResult === 'fail' && isGroundedDefect
          ? 'Inspection submitted. Critical defect recorded: Vehicle has been automatically GROUNDED for safety!'
          : 'Inspection report recorded successfully.'
      );

      setModalOpen(false);
      setDefectTitle('');
      setNotes('');
      await fetchData();
    } catch (err: any) {
      if (!err?.response) {
        const clientUuid =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `insp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        await queueOfflineInspection({
          client_event_uuid: clientUuid,
          vehicle_id: selectedVehicleId,
          driver_id: selectedDriverId,
          inspection_type: inspectionType.toUpperCase(),
          overall_result: overallResult === 'fail' ? 'FAILED_GROUNDED' : 'PASSED',
          odometer_km: Number(odometerKm) || 0,
          notes: notes || 'Offline pre-trip inspection captured',
          occurred_at_utc: new Date().toISOString(),
        });
        const q = await getQueuedOfflineInspections();
        setOfflineCount(q.length);
        setModalOpen(false);
        alert('Offline mode detected: Inspection saved to IndexedDB cache and queued for conflict-free sync.');
      } else {
        alert(`Submission failed: ${err?.response?.data?.error || err.message}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filteredInspections = inspections.filter(i => {
    const matchesSearch =
      i.inspection_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (i.fleet_number && i.fleet_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (i.driver_name && i.driver_name.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

  const filteredDefects = defects.filter(d => {
    const matchesSearch =
      d.defect_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.fleet_number && d.fleet_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      d.component_area.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Digital Vehicle Inspections & Defect Grounding
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Safety & Compliance
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {offlineCount > 0 && (
            <button
              type="button"
              onClick={async () => {
                const res = await flushOfflineInspections();
                setOfflineCount(0);
                alert(`Offline cache synced: ${res.synced_count} uploaded, ${res.deduplicated_count} deduplicated.`);
                fetchData();
              }}
              className="fms-btn fms-btn-teal"
            >
              Sync Offline Queue ({offlineCount})
            </button>
          )}
          <button
            onClick={() => setModalOpen(true)}
            className="gs-btn gs-btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <Plus size={16} />
            Submit Digital Inspection
          </button>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-blue-royal)' }}>
            <ClipboardCheck size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Total Completed</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{inspections.length} Logs</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)' }}>Verified Digital Logs</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EBF7EE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-success)' }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Pass Rate</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>
              {inspections.length > 0 ? Math.round((inspections.filter(i => i.overall_result === 'pass').length / inspections.length) * 100) : 100}%
            </div>
            <div style={{ fontSize: '11px', color: 'var(--gs-success)' }}>Roadworthy Clear</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-warning)' }}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Reported Defects</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{defects.length} Defects</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-warning)' }}>Logged By Drivers</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#FDE8E8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-danger)' }}>
            <ShieldAlert size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Grounding Defects</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{defects.filter(d => d.is_grounded_defect && !d.is_resolved).length} Critical</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-danger)' }}>Vehicles Locked from Dispatch</div>
          </div>
        </div>
      </div>

      {/* Tabs & Search Bar */}
      <div className="gs-card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setActiveTab('inspections')}
            className={`gs-btn ${activeTab === 'inspections' ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <ClipboardCheck size={15} />
            Inspection Logs ({inspections.length})
          </button>
          <button
            onClick={() => setActiveTab('defects')}
            className={`gs-btn ${activeTab === 'defects' ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <AlertTriangle size={15} />
            Defect Registry ({defects.length})
          </button>
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--gs-text-secondary)' }} />
          <input
            type="text"
            className="gs-input"
            placeholder="Search logs or defects..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '34px', width: '100%' }}
          />
        </div>
      </div>

      {/* Table Content */}
      {activeTab === 'inspections' ? (
        <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Inspection ID</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Vehicle</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Driver / Inspector</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Type & Odometer</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Result</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Notes & Findings</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {filteredInspections.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                      No inspection logs recorded.
                    </td>
                  </tr>
                ) : (
                  filteredInspections.map(insp => (
                    <tr key={insp.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{insp.inspection_code}</div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{insp.fleet_number || `Unit #${insp.vehicle}`}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>{insp.vehicle_plate || '—'}</div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{insp.driver_name || `Driver #${insp.driver}`}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Sig: {insp.inspector_signature || 'Verified'}</div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 500 }}>{insp.inspection_type.replace('_', ' ').toUpperCase()}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          {Number(insp.odometer_km).toLocaleString()} km
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <span
                          className={`gs-badge ${
                            insp.overall_result === 'pass'
                              ? 'gs-badge-success'
                              : insp.overall_result === 'warning'
                              ? 'gs-badge-warning'
                              : 'gs-badge-danger'
                          }`}
                        >
                          {insp.overall_result.toUpperCase()}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px', maxWidth: '240px' }}>
                        <div style={{ fontSize: '12px', color: 'var(--gs-text-primary)' }}>{insp.notes || 'No defects observed'}</div>
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'right', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                        {insp.inspected_at ? new Date(insp.inspected_at).toLocaleString() : 'Recent'}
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
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Defect Title</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Vehicle Unit</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Component Area</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Severity</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Grounding Status</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Resolution</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Reported</th>
                </tr>
              </thead>
              <tbody>
                {filteredDefects.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                      No defects registered. Fleet in compliant order.
                    </td>
                  </tr>
                ) : (
                  filteredDefects.map(def => (
                    <tr key={def.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{def.defect_title}</div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{def.fleet_number || `Unit #${def.vehicle}`}</div>
                      </td>

                      <td style={{ padding: '14px 16px', fontSize: '12px' }}>
                        {def.component_area}
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <span
                          className={`gs-badge ${
                            def.severity === 'critical'
                              ? 'gs-badge-danger'
                              : def.severity === 'major'
                              ? 'gs-badge-warning'
                              : 'gs-badge-info'
                          }`}
                        >
                          {def.severity.toUpperCase()}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        {def.is_grounded_defect ? (
                          <span className="gs-badge gs-badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <ShieldAlert size={12} /> GROUNDED
                          </span>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>Warning Only</span>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        {def.is_resolved ? (
                          <span className="gs-badge gs-badge-success">RESOLVED</span>
                        ) : (
                          <span className="gs-badge gs-badge-warning">OPEN WORKSHOP</span>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'right', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                        {def.reported_at ? new Date(def.reported_at).toLocaleDateString() : 'Active'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Submit Inspection Modal */}
      {modalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '640px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Digital Pre-Trip Safety Inspection</h2>
              <button onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>

            <form onSubmit={handleSubmitInspection} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Vehicle *</label>
                  <select
                    className="gs-input"
                    value={selectedVehicleId}
                    onChange={e => setSelectedVehicleId(Number(e.target.value))}
                    required
                  >
                    <option value={0}>Select Unit...</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.fleet_number} ({v.plate_number}) - {v.make}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Inspector / Driver *</label>
                  <select
                    className="gs-input"
                    value={selectedDriverId}
                    onChange={e => setSelectedDriverId(Number(e.target.value))}
                    required
                  >
                    <option value={0}>Select Driver...</option>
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
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Inspection Type</label>
                  <select
                    className="gs-input"
                    value={inspectionType}
                    onChange={e => setInspectionType(e.target.value)}
                  >
                    <option value="pre_trip">Pre-Trip Walkaround (Departure)</option>
                    <option value="post_trip">Post-Trip (Handover / Depot Return)</option>
                    <option value="statutory">Statutory / Regulatory Inspection</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Current Odometer (km) *</label>
                  <input
                    type="number"
                    className="gs-input"
                    value={odometerKm}
                    onChange={e => setOdometerKm(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Mandatory Checklist Items */}
              <div style={{ backgroundColor: '#FAFBFD', padding: '14px', borderRadius: '6px', border: '1px solid var(--gs-border)' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '8px' }}>Walkaround Verification Checklist</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checklist.brakes_passed}
                      onChange={e => setChecklist({ ...checklist, brakes_passed: e.target.checked })}
                    />
                    Air Brakes & Pressure Check
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checklist.tires_tread_passed}
                      onChange={e => setChecklist({ ...checklist, tires_tread_passed: e.target.checked })}
                    />
                    Tires & Tread Depth (&gt;1.6mm)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checklist.lights_signaling_passed}
                      onChange={e => setChecklist({ ...checklist, lights_signaling_passed: e.target.checked })}
                    />
                    Headlights, Signals & Hazards
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checklist.fluids_oil_passed}
                      onChange={e => setChecklist({ ...checklist, fluids_oil_passed: e.target.checked })}
                    />
                    Engine Oil & Coolant Levels
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checklist.cargo_coupling_passed}
                      onChange={e => setChecklist({ ...checklist, cargo_coupling_passed: e.target.checked })}
                    />
                    Fifth Wheel / Trailer Pin Lock
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checklist.safety_gear_passed}
                      onChange={e => setChecklist({ ...checklist, safety_gear_passed: e.target.checked })}
                    />
                    ADR / First Aid & Triangles
                  </label>
                </div>
              </div>

              {/* Overall Result */}
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Overall Assessment Result *</label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setOverallResult('pass')}
                    className={`gs-btn ${overallResult === 'pass' ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    <CheckCircle2 size={16} color={overallResult === 'pass' ? '#FFFFFF' : '#16803C'} />
                    PASS (Roadworthy)
                  </button>
                  <button
                    type="button"
                    onClick={() => setOverallResult('warning')}
                    className={`gs-btn ${overallResult === 'warning' ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    <AlertTriangle size={16} color={overallResult === 'warning' ? '#FFFFFF' : '#B7791F'} />
                    MINOR ADVISORY
                  </button>
                  <button
                    type="button"
                    onClick={() => setOverallResult('fail')}
                    className={`gs-btn ${overallResult === 'fail' ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', backgroundColor: overallResult === 'fail' ? '#C0392B' : undefined }}
                  >
                    <XCircle size={16} color={overallResult === 'fail' ? '#FFFFFF' : '#C0392B'} />
                    FAIL (Defects)
                  </button>
                </div>
              </div>

              {/* Defect section if failed */}
              {overallResult === 'fail' && (
                <div style={{ padding: '14px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '6px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#991B1B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <ShieldAlert size={16} />
                    Report Critical Safety Defect
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600 }}>Defect Title</label>
                      <input
                        type="text"
                        className="gs-input"
                        placeholder="e.g. Broken leaf spring / Low brake pad"
                        value={defectTitle}
                        onChange={e => setDefectTitle(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600 }}>Component System</label>
                      <select
                        className="gs-input"
                        value={defectComponent}
                        onChange={e => setDefectComponent(e.target.value)}
                      >
                        <option value="Brakes">Air Brakes & Calipers</option>
                        <option value="Tires">Tires & Axles</option>
                        <option value="Steering">Steering & Suspension</option>
                        <option value="Lighting">Lights & Electrical</option>
                        <option value="Engine">Engine / Powertrain</option>
                      </select>
                    </div>
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#991B1B' }}>
                    <input
                      type="checkbox"
                      checked={isGroundedDefect}
                      onChange={e => setIsGroundedDefect(e.target.checked)}
                    />
                    GROUND VEHICLE IMMEDIATELY (Red Tag - Inhibit TMS Dispatch)
                  </label>
                </div>
              )}

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Inspector Notes</label>
                <textarea
                  className="gs-input"
                  rows={2}
                  placeholder="Notes on vehicle condition, pressure measurements, or visual remarks..."
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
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
                  {submitting ? 'Submitting...' : 'Sign & Submit Inspection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

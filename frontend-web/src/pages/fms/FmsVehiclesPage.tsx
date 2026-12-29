import React, { useState, useEffect, useCallback } from 'react';
import { fmsApi } from './fms_api';
import { FmsVehicle, FmsDriver, FmsDepot, FmsVehicleCategory } from './fms_types';
import { FmsStatusBadge } from './FmsStatusBadge';
import {
  Truck,
  Plus,
  Search,
  UserCheck,
  ShieldAlert,
  RefreshCw,
  Upload,
  Columns,
  ArrowUpDown,
  FileText,
  Archive,
  Edit3,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Wrench,
  Eye,
  MapPin,
  X
} from 'lucide-react';

type ColKey = 'specs' | 'depot' | 'driver' | 'odometer' | 'status';

const COL_LABELS: Record<ColKey, string> = {
  specs: 'Make / Fuel / VIN',
  depot: 'Home Depot',
  driver: 'Assigned Driver',
  odometer: 'Odometer & Feed',
  status: 'Operational Status',
};

export const FmsVehiclesPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<FmsVehicle[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [drivers, setDrivers] = useState<FmsDriver[]>([]);
  const [depots, setDepots] = useState<FmsDepot[]>([]);
  const [categories, setCategories] = useState<FmsVehicleCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Server-side Pagination, Sorting & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [fuelFilter, setFuelFilter] = useState('ALL');
  const [savedView, setSavedView] = useState('ALL_FLEET');
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [ordering, setOrdering] = useState('fleet_number');

  // Entity Detail Drawer (Audit Trail, Maintenance Work Orders & GPS)
  const [detailVehicle, setDetailVehicle] = useState<FmsVehicle | null>(null);
  const [detailWorkOrders, setDetailWorkOrders] = useState<any[]>([]);
  const [detailAuditLogs, setDetailAuditLogs] = useState<any[]>([]);

  // Column visibility & Multi-select batch actions
  const [showColMenu, setShowColMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState<Record<ColKey, boolean>>({
    specs: true, depot: true, driver: true, odometer: true, status: true,
  });
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [batchDepotId, setBatchDepotId] = useState('');
  const [batchReason, setBatchReason] = useState('Regional capacity rebalancing');

  // Slide-over New Vehicle Drawer + Bulk CSV Modal + Edit/Assign/Archive Modals
  const [showCreateDrawer, setShowCreateDrawer] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<FmsVehicle | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignDriverId, setAssignDriverId] = useState('');
  const [assignNotes, setAssignNotes] = useState('Standard shift assignment');

  const [editVehicle, setEditVehicle] = useState<FmsVehicle | null>(null);
  const [editStatus, setEditStatus] = useState('AVAILABLE');
  const [editDepotId, setEditDepotId] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editError, setEditError] = useState('');

  const [archiveTarget, setArchiveTarget] = useState<FmsVehicle | null>(null);
  const [archiveCode, setArchiveCode] = useState('END_OF_LEASE');
  const [archiveNotes, setArchiveNotes] = useState('');
  const [archiveError, setArchiveError] = useState('');

  const [showImportModal, setShowImportModal] = useState(false);
  const [csvText, setCsvText] = useState(
    'fleet_number,vin,plate_number,make,model,fuel_type\nFLT-801,WDB99900011122801,F-GS 801,Mercedes-Benz,eActros 600,ELECTRIC\nFLT-802,WMA99900011122802,F-GS 802,MAN,TGX 18.510,DIESEL'
  );
  const [dryRunResult, setDryRunResult] = useState<any | null>(null);

  const [createForm, setCreateForm] = useState({
    fleet_number: '',
    vin: '',
    plate_number: '',
    make: 'Mercedes-Benz',
    model: 'Actros 1845',
    category: '',
    depot: '',
    fuel_type: 'DIESEL',
    payload_capacity_kg: '26000',
    gvw_kg: '18000',
    current_odometer_km: '45000',
  });

  const notify = (type: 'success' | 'error', msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 5000);
  };

  const loadRefData = useCallback(async () => {
    try {
      const [d, dp, c] = await Promise.all([
        fmsApi.getDrivers(),
        fmsApi.getDepots(),
        fmsApi.getCategories(),
      ]);
      setDrivers(d);
      setDepots(dp);
      setCategories(c);
      if (d[0]?.id) setAssignDriverId((p) => p || String(d[0].id));
      setCreateForm((prev) => ({
        ...prev,
        category: prev.category || (c[0]?.id ? String(c[0].id) : ''),
        depot: prev.depot || (dp[0]?.id ? String(dp[0].id) : ''),
      }));
    } catch (e) {
      console.error('FMS reference load failed', e);
    }
  }, []);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, page_size: pageSize, ordering };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (selectedStatus !== 'ALL') params.status = selectedStatus;
      if (fuelFilter !== 'ALL') params.fuel_type = fuelFilter;
      const data = await fmsApi.getVehiclesPaginated(params);
      if (Array.isArray(data)) {
        setVehicles(data);
        setTotalCount(data.length);
      } else {
        setVehicles(data.results || []);
        setTotalCount(typeof data.count === 'number' ? data.count : (data.results || []).length);
      }
    } catch {
      notify('error', 'Failed to load vehicles.');
    } finally {
      setLoading(false);
    }
  }, [page, ordering, searchQuery, selectedStatus, fuelFilter]);

  const applySavedView = (viewKey: string) => {
    setSavedView(viewKey);
    setPage(1);
    if (viewKey === 'ALL_FLEET') { setSelectedStatus('ALL'); setFuelFilter('ALL'); }
    else if (viewKey === 'EV_BEV') { setSelectedStatus('ALL'); setFuelFilter('ELECTRIC'); }
    else if (viewKey === 'GROUNDED') { setSelectedStatus('GROUNDED'); setFuelFilter('ALL'); }
    else if (viewKey === 'WORKSHOP') { setSelectedStatus('MAINTENANCE'); setFuelFilter('ALL'); }
  };

  const openDetailDrawer = async (v: FmsVehicle) => {
    setDetailVehicle(v);
    try {
      const [wos, logs] = await Promise.all([
        fmsApi.getWorkOrdersForVehicle(v.id),
        fmsApi.getAuditLogsForEntity('FmsVehicle', v.id),
      ]);
      setDetailWorkOrders(Array.isArray(wos) ? wos : []);
      setDetailAuditLogs(Array.isArray(logs) ? logs : []);
    } catch {
      setDetailWorkOrders([]);
      setDetailAuditLogs([]);
    }
  };

  useEffect(() => { loadRefData(); }, [loadRefData]);
  useEffect(() => { loadVehicles(); }, [loadVehicles]);

  const openCreateDrawer = () => {
    const key = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `fms-${Date.now()}`;
    setIdempotencyKey(key);
    const rnd = Math.floor(200 + Math.random() * 799);
    setCreateForm((prev) => ({
      ...prev,
      fleet_number: `FLT-${rnd}`,
      vin: `WDB${Math.floor(10000000000000 + Math.random() * 90000000000000)}`,
      plate_number: `F-GS ${rnd}`,
    }));
    setShowCreateDrawer(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await fmsApi.createVehicle({
        ...createForm,
        idempotency_key: idempotencyKey,
        category: Number(createForm.category),
        depot: Number(createForm.depot),
        status: 'AVAILABLE',
      } as any);
      notify('success', `Vehicle ${created.fleet_number} onboarded (idempotent).`);
      setShowCreateDrawer(false);
      await loadVehicles();
    } catch (err: any) {
      notify('error', JSON.stringify(err?.response?.data || 'Creation failed'));
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editVehicle) return;
    setEditError('');
    try {
      await fmsApi.updateVehicleWithReason(editVehicle.id, {
        status: editStatus,
        depot: editDepotId ? Number(editDepotId) : null,
        reason_for_edit: editReason,
      });
      notify('success', `Updated ${editVehicle.fleet_number} & recorded immutable audit entry.`);
      setEditVehicle(null);
      await loadVehicles();
    } catch (err: any) {
      setEditError(err?.response?.data?.detail || err?.response?.data?.reason_for_edit?.[0] || 'Validation failed.');
    }
  };

  const handleArchiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archiveTarget) return;
    setArchiveError('');
    try {
      await fmsApi.archiveVehicle(archiveTarget.id, archiveCode, archiveNotes);
      notify('success', `Vehicle ${archiveTarget.fleet_number} archived.`);
      setArchiveTarget(null);
      await loadVehicles();
    } catch (err: any) {
      setArchiveError(err?.response?.data?.detail || 'Hard-delete lock active.');
    }
  };

  const parseCsvRows = () => {
    const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];
    const hdr = lines[0].split(',').map((h) => h.trim());
    return lines.slice(1).map((ln) => {
      const cols = ln.split(',').map((c) => c.trim());
      const r: Record<string, any> = {};
      hdr.forEach((h, i) => { r[h] = cols[i] ?? ''; });
      return r;
    });
  };

  const toggleSort = (f: string) => {
    setPage(1);
    setOrdering((p) => (p === f ? `-${f}` : f));
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {notice && (
        <div
          role="alert"
          style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '10px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600,
            background: notice.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            color: notice.type === 'success' ? '#16803C' : '#C0392B',
            border: `1px solid ${notice.type === 'success' ? '#A7F3D0' : '#FECACA'}`,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {notice.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />} {notice.msg}
          </span>
          <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={15} /></button>
        </div>
      )}

      {/* Header */}
      <div className="fms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}>
            <Truck size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 800, margin: 0 }}>Commercial Vehicle &amp; Asset Registry</h1>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => { setDryRunResult(null); setShowImportModal(true); }} className="fms-btn">
            <Upload size={14} /> Bulk CSV Import
          </button>
          <button type="button" onClick={openCreateDrawer} className="fms-btn fms-btn-primary">
            <Plus size={15} /> New Vehicle
          </button>
          <button type="button" onClick={loadVehicles} className="fms-btn" title="Refresh">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Filters & Column Toggle */}
      <div className="fms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '250px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#5B6B7A' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              placeholder="Search fleet #, plate, VIN, make..."
              style={{ width: '100%', padding: '7px 10px 7px 30px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12.5px' }}
            />
          </div>
          {['ALL', 'AVAILABLE', 'ASSIGNED', 'ON_TRIP', 'MAINTENANCE', 'GROUNDED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => { setSelectedStatus(st); setSavedView('CUSTOM'); setPage(1); }}
              className={`fms-btn ${selectedStatus === st ? 'fms-btn-primary' : ''}`}
              style={{ fontSize: '11.5px', padding: '5px 9px' }}
            >
              {st}
            </button>
          ))}
          <select
            value={savedView}
            onChange={(e) => applySavedView(e.target.value)}
            aria-label="Saved Fleet Views"
            style={{ padding: '6px 9px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12px', background: '#F4F6F8', fontWeight: 600 }}
          >
            <option value="ALL_FLEET">Saved View: All Active Fleet</option>
            <option value="EV_BEV">Saved View: 100% Electric (BEV)</option>
            <option value="GROUNDED">Saved View: Safety Grounded Holds</option>
            <option value="WORKSHOP">Saved View: In Workshop Service</option>
          </select>
        </div>

        <div style={{ position: 'relative' }}>
          <button type="button" onClick={() => setShowColMenu((s) => !s)} className="fms-btn">
            <Columns size={14} /> Columns
          </button>
          {showColMenu && (
            <div className="fms-card" style={{ position: 'absolute', right: 0, top: '38px', width: '200px', zIndex: 25, padding: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {(Object.keys(COL_LABELS) as ColKey[]).map((k) => (
                <label key={k} style={{ display: 'flex', gap: '6px', fontSize: '12px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={visibleCols[k]} onChange={() => setVisibleCols((p) => ({ ...p, [k]: !p[k] }))} />
                  {COL_LABELS[k]}
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Multi-Select Batch Toolbar */}
      {selectedIds.length > 0 && (
        <div style={{ background: '#0B1F33', color: '#FFFFFF', padding: '10px 14px', borderRadius: '10px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 700 }}>{selectedIds.length} vehicle(s) selected</span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input value={batchReason} onChange={(e) => setBatchReason(e.target.value)} placeholder="Audit reason..." style={{ padding: '5px 8px', borderRadius: '6px', fontSize: '12px', color: '#172B4D' }} />
            <select value={batchDepotId} onChange={(e) => setBatchDepotId(e.target.value)} style={{ padding: '5px 8px', borderRadius: '6px', fontSize: '12px', color: '#172B4D' }}>
              <option value="">Transfer depot...</option>
              {depots.map((d) => <option key={d.id} value={d.id}>{d.code} ({d.city})</option>)}
            </select>
            <button
              type="button"
              disabled={!batchDepotId}
              className="fms-btn fms-btn-teal"
              onClick={async () => {
                await fmsApi.batchTransferDepot(selectedIds, Number(batchDepotId), batchReason);
                notify('success', `Transferred ${selectedIds.length} vehicles.`);
                setSelectedIds([]);
                loadVehicles();
              }}
            >
              Transfer Depot
            </button>
            <button
              type="button"
              className="fms-btn fms-btn-primary"
              onClick={async () => {
                await fmsApi.batchScheduleMaintenance(selectedIds);
                notify('success', `Scheduled maintenance work orders for ${selectedIds.length} vehicles.`);
                setSelectedIds([]);
              }}
            >
              <Wrench size={13} /> Batch PM Order
            </button>
            <button
              type="button"
              className="fms-btn"
              onClick={() => fmsApi.downloadBatchInspectionPdf(selectedIds)}
            >
              <FileText size={13} /> Inspection PDF
            </button>
          </div>
        </div>
      )}

      {/* Vehicles Grid */}
      <div className="fms-table-wrap">
        <table className="fms-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={vehicles.length > 0 && selectedIds.length === vehicles.length}
                  onChange={() => setSelectedIds(selectedIds.length === vehicles.length ? [] : vehicles.map((v) => v.id))}
                />
              </th>
              <th>
                <button type="button" onClick={() => toggleSort('fleet_number')} style={{ background: 'none', border: 'none', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  Fleet # / Plate <ArrowUpDown size={12} />
                </button>
              </th>
              {visibleCols.specs && <th>Specs &amp; Fuel</th>}
              {visibleCols.depot && <th>Home Depot</th>}
              {visibleCols.driver && <th>Assigned Driver</th>}
              {visibleCols.odometer && (
                <th>
                  <button type="button" onClick={() => toggleSort('current_odometer_km')} style={{ background: 'none', border: 'none', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    Odometer / Telemetry <ArrowUpDown size={12} />
                  </button>
                </th>
              )}
              {visibleCols.status && <th>Status</th>}
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.id}>
                <td>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(v.id)}
                    onChange={() => setSelectedIds((p) => p.includes(v.id) ? p.filter((x) => x !== v.id) : [...p, v.id])}
                  />
                </td>
                <td>
                  <div style={{ fontWeight: 700, color: '#2563EB' }}>{v.fleet_number}</div>
                  <div style={{ fontSize: '11.5px', color: '#5B6B7A' }}>{v.plate_number}</div>
                </td>
                {visibleCols.specs && (
                  <td>
                    <div style={{ fontWeight: 600 }}>{v.make} {v.model}</div>
                    <div style={{ fontSize: '11px', color: '#5B6B7A' }}>{v.fuel_type} • VIN: {v.vin}</div>
                  </td>
                )}
                {visibleCols.depot && <td>{v.depot_name || v.depot_city || '-'}</td>}
                {visibleCols.driver && <td>{v.assigned_driver_name || <span style={{ color: '#5B6B7A' }}>Pool Unassigned</span>}</td>}
                {visibleCols.odometer && (
                  <td>
                    <div>{Number(v.current_odometer_km || 0).toLocaleString()} km</div>
                    {(v as any).is_telematics_stale && <FmsStatusBadge status="STALE" />}
                  </td>
                )}
                {visibleCols.status && (
                  <td><FmsStatusBadge status={v.is_grounded ? 'GROUNDED' : v.status} /></td>
                )}
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'inline-flex', gap: '5px' }}>
                    <button type="button" className="fms-btn" style={{ padding: '4px 8px' }} title="Inspect Full Dossier & Audit Trail" onClick={() => openDetailDrawer(v)}>
                      <Eye size={13} color="#2563EB" />
                    </button>
                    <button type="button" className="fms-btn" style={{ padding: '4px 8px' }} title="Assign Driver" onClick={() => { setSelectedVehicle(v); setIsAssignModalOpen(true); }}>
                      <UserCheck size={13} />
                    </button>
                    <button
                      type="button"
                      className="fms-btn"
                      style={{ padding: '4px 8px' }}
                      title="Edit Status / Depot (Audit Logged)"
                      onClick={() => { setEditVehicle(v); setEditStatus(v.status); setEditDepotId(v.depot ? String(v.depot) : ''); setEditReason(''); setEditError(''); }}
                    >
                      <Edit3 size={13} color="#0F9D8A" />
                    </button>
                    <button
                      type="button"
                      className="fms-btn"
                      style={{ padding: '4px 8px' }}
                      title={v.is_grounded ? 'Release Vehicle' : 'Ground Vehicle'}
                      onClick={async () => {
                        if (v.is_grounded) await fmsApi.releaseVehicle(v.id);
                        else {
                          const r = prompt('Safety grounding reason:', 'Inspection safety defect');
                          if (!r) return;
                          await fmsApi.groundVehicle(v.id, r);
                        }
                        loadVehicles();
                      }}
                    >
                      <ShieldAlert size={13} color={v.is_grounded ? '#16803C' : '#C0392B'} />
                    </button>
                    <button
                      type="button"
                      className="fms-btn"
                      style={{ padding: '4px 8px' }}
                      title="Archive / Decommission"
                      onClick={() => { setArchiveTarget(v); setArchiveError(''); }}
                    >
                      <Archive size={13} color="#C0392B" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#5B6B7A', borderTop: '1px solid #D9E1E8' }}>
          <span>Page {page} of {totalPages} • Total {totalCount} vehicles</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="fms-btn"><ChevronLeft size={13} /> Prev</button>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="fms-btn">Next <ChevronRight size={13} /></button>
          </div>
        </div>
      </div>

      {/* Slide-Over Create Drawer */}
      {showCreateDrawer && (
        <div className="fms-drawer-backdrop">
          <div className="fms-drawer-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #D9E1E8', paddingBottom: '12px', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>Onboard Commercial Vehicle</h3>
                <div style={{ fontSize: '11px', color: '#5B6B7A', fontFamily: 'monospace' }}>Idempotency Key: {idempotencyKey}</div>
              </div>
              <button type="button" className="fms-btn" onClick={() => setShowCreateDrawer(false)}><X size={14} /></button>
            </div>
            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
              <input required placeholder="Fleet #" value={createForm.fleet_number} onChange={(e) => setCreateForm({ ...createForm, fleet_number: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
              <input required placeholder="VIN" value={createForm.vin} onChange={(e) => setCreateForm({ ...createForm, vin: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
              <input required placeholder="Plate #" value={createForm.plate_number} onChange={(e) => setCreateForm({ ...createForm, plate_number: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
              <input required placeholder="Make" value={createForm.make} onChange={(e) => setCreateForm({ ...createForm, make: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
              <input required placeholder="Model" value={createForm.model} onChange={(e) => setCreateForm({ ...createForm, model: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
              <select value={createForm.depot} onChange={(e) => setCreateForm({ ...createForm, depot: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }}>
                {depots.map((d) => <option key={d.id} value={d.id}>{d.code} - {d.name}</option>)}
              </select>
              <select value={createForm.category} onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={createForm.fuel_type} onChange={(e) => setCreateForm({ ...createForm, fuel_type: e.target.value })} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }}>
                <option value="DIESEL">DIESEL</option>
                <option value="ELECTRIC">ELECTRIC (BEV)</option>
                <option value="HYBRID">HYBRID</option>
              </select>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" className="fms-btn" onClick={() => setShowCreateDrawer(false)}>Cancel</button>
                <button type="submit" className="fms-btn fms-btn-primary">Create Vehicle</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Driver Modal */}
      {isAssignModalOpen && selectedVehicle && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,31,51,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <form
            className="fms-card"
            style={{ width: '420px', display: 'flex', flexDirection: 'column', gap: '12px' }}
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await fmsApi.assignDriver(selectedVehicle.id, Number(assignDriverId), assignNotes);
                notify('success', `Assigned driver to ${selectedVehicle.fleet_number}.`);
                setIsAssignModalOpen(false);
                loadVehicles();
              } catch (err: any) {
                notify('error', err?.response?.data?.[0] || err?.response?.data?.detail || 'Assignment blocked.');
              }
            }}
          >
            <h3 style={{ margin: 0 }}>Assign Driver — {selectedVehicle.fleet_number}</h3>
            <select value={assignDriverId} onChange={(e) => setAssignDriverId(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }}>
              {drivers.map((d) => <option key={d.id} value={d.id}>{d.full_name} ({d.driver_code})</option>)}
            </select>
            <input value={assignNotes} onChange={(e) => setAssignNotes(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="fms-btn" onClick={() => setIsAssignModalOpen(false)}>Cancel</button>
              <button type="submit" className="fms-btn fms-btn-primary">Confirm Assignment</button>
            </div>
          </form>
        </div>
      )}

      {/* Audit-Logged Edit Modal */}
      {editVehicle && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,31,51,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <form onSubmit={handleEditSubmit} className="fms-card" style={{ width: '440px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
            <h3 style={{ margin: 0 }}>Edit Vehicle {editVehicle.fleet_number}</h3>
            {editError && <div style={{ color: '#C0392B', background: '#FEF2F2', padding: '8px', borderRadius: '6px', fontWeight: 600 }}>{editError}</div>}
            <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }}>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
              <option value="ASSIGNED">ASSIGNED</option>
            </select>
            <select value={editDepotId} onChange={(e) => setEditDepotId(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }}>
              {depots.map((d) => <option key={d.id} value={d.id}>{d.code} - {d.name}</option>)}
            </select>
            <input placeholder="Mandatory Reason for Edit *" value={editReason} onChange={(e) => setEditReason(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="fms-btn" onClick={() => setEditVehicle(null)}>Cancel</button>
              <button type="submit" className="fms-btn fms-btn-teal">Save &amp; Log Audit</button>
            </div>
          </form>
        </div>
      )}

      {/* Archive Modal */}
      {archiveTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,31,51,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <form onSubmit={handleArchiveSubmit} className="fms-card" style={{ width: '440px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
            <h3 style={{ margin: 0 }}>Archive / Decommission {archiveTarget.fleet_number}</h3>
            {archiveError && <div style={{ color: '#C0392B', background: '#FEF2F2', padding: '8px', borderRadius: '6px', fontWeight: 600 }}>{archiveError}</div>}
            <select value={archiveCode} onChange={(e) => setArchiveCode(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }}>
              <option value="END_OF_LEASE">End of Lease Return</option>
              <option value="SOLD_AUCTION">Asset Sold / Dispatched to Auction</option>
              <option value="TOTAL_LOSS_SCRAP">Insurance Total Loss / Scrap</option>
            </select>
            <textarea rows={2} placeholder="Decommission notes..." value={archiveNotes} onChange={(e) => setArchiveNotes(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="fms-btn" onClick={() => setArchiveTarget(null)}>Cancel</button>
              <button type="submit" className="fms-btn fms-btn-danger">Confirm Archive</button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {showImportModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,31,51,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <div className="fms-card" style={{ width: '560px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
            <h3 style={{ margin: 0 }}>Bulk CSV Fleet Onboarding (Dry-Run Validation)</h3>
            <textarea rows={5} value={csvText} onChange={(e) => setCsvText(e.target.value)} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px', fontFamily: 'monospace' }} />
            {dryRunResult && (
              <div style={{ padding: '8px', background: '#E9F3FC', borderRadius: '6px' }}>
                Valid: {dryRunResult.valid_rows} • Errors: {dryRunResult.error_rows}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="fms-btn" onClick={() => setShowImportModal(false)}>Close</button>
              <button type="button" className="fms-btn fms-btn-primary" onClick={async () => setDryRunResult(await fmsApi.bulkImportVehicles(parseCsvRows(), true))}>Validate Dry-Run</button>
              <button
                type="button"
                disabled={!dryRunResult || !dryRunResult.valid_rows}
                className="fms-btn fms-btn-teal"
                onClick={async () => {
                  const res = await fmsApi.bulkImportVehicles(parseCsvRows(), false);
                  notify('success', `Imported ${(res.created_vehicle_ids || []).length} vehicles.`);
                  setShowImportModal(false);
                  loadVehicles();
                }}
              >
                Commit Import
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Detail Drawer (GPS, Depot Timezone, Work Orders & Immutable Audit Log) */}
      {detailVehicle && (
        <div className="fms-drawer-backdrop">
          <div className="fms-drawer-panel" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #D9E1E8', paddingBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>
                  {detailVehicle.fleet_number} — {detailVehicle.make} {detailVehicle.model}
                </h3>
                <div style={{ fontSize: '12px', color: '#5B6B7A' }}>VIN: {detailVehicle.vin} • Plate: {detailVehicle.plate_number}</div>
              </div>
              <button type="button" className="fms-btn" onClick={() => setDetailVehicle(null)}><X size={14} /></button>
            </div>

            <div className="fms-card" style={{ background: '#F4F6F8', padding: '12px', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', color: '#123456' }}>
                <MapPin size={14} /> Live Telematics &amp; Localized Depot Time ({(detailVehicle as any).depot_timezone || 'Europe/Berlin'})
              </div>
              <div>GPS Position: <strong>{detailVehicle.current_lat}, {detailVehicle.current_lng}</strong></div>
              <div>
                Last Ping (Depot Local):{' '}
                <strong>
                  {new Intl.DateTimeFormat('en-GB', {
                    dateStyle: 'medium',
                    timeStyle: 'medium',
                    timeZone: (detailVehicle as any).depot_timezone || 'Europe/Berlin',
                  }).format(new Date(detailVehicle.last_telematics_update || Date.now()))}
                </strong>
              </div>
              <div>Odometer: <strong>{Number(detailVehicle.current_odometer_km || 0).toLocaleString()} km</strong></div>
            </div>

            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: '#172B4D' }}>
                Linked Workshop Maintenance Orders ({detailWorkOrders.length})
              </div>
              {detailWorkOrders.length === 0 ? (
                <div style={{ fontSize: '12px', color: '#5B6B7A' }}>No workshop work orders on record.</div>
              ) : (
                detailWorkOrders.map((w) => (
                  <div key={w.id} style={{ padding: '8px', border: '1px solid #D9E1E8', borderRadius: '6px', fontSize: '12px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between' }}>
                    <span><strong>{w.order_number}</strong> — {w.description}</span>
                    <FmsStatusBadge status={w.status} />
                  </div>
                ))
              )}
            </div>

            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: '#172B4D' }}>
                Immutable Compliance Audit Trail ({detailAuditLogs.length})
              </div>
              {detailAuditLogs.map((a) => (
                <div key={a.id} style={{ padding: '8px', borderBottom: '1px solid #D9E1E8', fontSize: '11.5px' }}>
                  <div><strong>{a.action}</strong> by {a.actor_username || 'System'} • {new Date(a.created_at).toLocaleString()}</div>
                  {a.reason_for_edit && <div style={{ color: '#0F9D8A' }}>Reason: {a.reason_for_edit}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

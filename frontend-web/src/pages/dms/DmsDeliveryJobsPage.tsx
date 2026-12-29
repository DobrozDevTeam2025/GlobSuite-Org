import React, { useEffect, useState, useCallback } from 'react';
import {
  Package,
  Search,
  CheckCircle2,
  RefreshCw,
  Plus,
  Eye,
  X,
  Upload,
  Columns,
  ArrowUpDown,
  FileText,
  Archive,
  Link2,
  Edit3,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check
} from 'lucide-react';
import { dmsApi } from './dms_api';
import { DmsDeliveryJob, DmsDeliverySlot, DmsDriver, DmsHub, DmsServiceCatalogue } from './dms_types';
import { DmsStatusBadge } from './DmsStatusBadge';

type ColumnKey = 'service' | 'window' | 'driver' | 'carbon' | 'status';

const COLUMN_LABELS: Record<ColumnKey, string> = {
  service: 'Service & Value',
  window: 'Promised Window',
  driver: 'Assigned Driver',
  carbon: 'CO2e Footprint',
  status: 'Status',
};

const ARCHIVE_REASON_CODES = [
  { value: 'CANCELLED_BY_SHIPPER', label: 'Cancelled by Shipper / Customer' },
  { value: 'DUPLICATE_INGESTION', label: 'Duplicate Ingestion / EDI Retry' },
  { value: 'ADDRESS_UNSERVICEABLE', label: 'Unserviceable Delivery Address' },
  { value: 'DATA_CLEANUP', label: 'Administrative Data Cleanup' },
];

export const DmsDeliveryJobsPage: React.FC = () => {
  const [jobs, setJobs] = useState<DmsDeliveryJob[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [hubs, setHubs] = useState<DmsHub[]>([]);
  const [drivers, setDrivers] = useState<DmsDriver[]>([]);
  const [services, setServices] = useState<DmsServiceCatalogue[]>([]);
  const [slots, setSlots] = useState<DmsDeliverySlot[]>([]);
  const [manualSlotId, setManualSlotId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Server-side Pagination, Sorting & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [ordering, setOrdering] = useState('-created_at');

  // Column Visibility Toggle
  const [showColMenu, setShowColMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState<Record<ColumnKey, boolean>>({
    service: true,
    window: true,
    driver: true,
    carbon: true,
    status: true,
  });

  // Multi-select & Batch Actions
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [batchDriverId, setBatchDriverId] = useState<string>('');
  const [batchStatusVal, setBatchStatusVal] = useState<string>('');
  const [batchReason, setBatchReason] = useState<string>('Dispatch wave rebalance');

  // Detail & Inline Edit Modal
  const [selectedJob, setSelectedJob] = useState<DmsDeliveryJob | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editDriverId, setEditDriverId] = useState<string>('');
  const [editPriority, setEditPriority] = useState<string>('STANDARD');
  const [editReason, setEditReason] = useState<string>('');
  const [editError, setEditError] = useState<string>('');

  // Slide-over New Consignment Drawer
  const [showCreateDrawer, setShowCreateDrawer] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [createForm, setCreateForm] = useState({
    order_reference: '',
    customer_name: 'Global Retail Corp',
    consignee_name: '',
    recipient_phone: '+1-555-0199',
    delivery_address: '',
    city: 'Chicago',
    postal_code: '60601',
    country: 'US',
    hub: '',
    service: '',
    declared_value: '250.00',
    is_cod: false,
    cod_amount: '0.00',
    priority: 'STANDARD',
    solution_vertical: 'PARCEL',
    special_instructions: '',
  });
  const [createBusy, setCreateBusy] = useState(false);

  // Archive Modal
  const [archiveTarget, setArchiveTarget] = useState<DmsDeliveryJob | null>(null);
  const [archiveCode, setArchiveCode] = useState('CANCELLED_BY_SHIPPER');
  const [archiveNotes, setArchiveNotes] = useState('');
  const [archiveError, setArchiveError] = useState('');

  // Bulk CSV Import Modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvText, setCsvText] = useState(
    'order_reference,consignee_name,delivery_address,city,postal_code,priority\nORD-9901,Acme Warehouse,450 West Loop,Chicago,60607,HIGH\nORD-9902,Beacon Clinic,120 Oak St,Evanston,60201,STANDARD'
  );
  const [dryRunResult, setDryRunResult] = useState<any | null>(null);
  const [importBusy, setImportBusy] = useState(false);

  // Public Tracking Link Display
  const [trackingLinkInfo, setTrackingLinkInfo] = useState<{ jobNumber: string; url: string; copied?: boolean } | null>(null);

  const notify = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 5000);
  };

  const loadReferenceData = useCallback(async () => {
    try {
      const [hubList, driverList, serviceList, slotList] = await Promise.all([
        dmsApi.getHubs(),
        dmsApi.getDrivers(),
        dmsApi.getServices(),
        dmsApi.getSlots(),
      ]);
      setHubs(hubList);
      setDrivers(driverList);
      setServices(serviceList);
      setSlots(slotList || []);
      if (slotList?.[0]?.id) setManualSlotId((p) => p || String(slotList[0].id));
      setCreateForm(prev => ({
        ...prev,
        hub: prev.hub || (hubList[0]?.id ? String(hubList[0].id) : ''),
        service: prev.service || (serviceList[0]?.id ? String(serviceList[0].id) : ''),
      }));
    } catch (err) {
      console.error('Failed to load DMS reference data', err);
    }
  }, []);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {
        page,
        page_size: pageSize,
        ordering,
      };
      if (searchTerm.trim()) params.search = searchTerm.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;

      const data = await dmsApi.getJobsPaginated(params);
      if (Array.isArray(data)) {
        setJobs(data);
        setTotalCount(data.length);
      } else {
        setJobs(data.results || []);
        setTotalCount(typeof data.count === 'number' ? data.count : (data.results || []).length);
      }
    } catch (err) {
      console.error('Failed to load delivery jobs', err);
      notify('error', 'Failed to load consignments.');
    } finally {
      setLoading(false);
    }
  }, [page, ordering, searchTerm, statusFilter]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const toggleSort = (field: string) => {
    setPage(1);
    setOrdering(prev => (prev === field ? `-${field}` : field));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === jobs.length && jobs.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(jobs.map(j => j.id));
    }
  };

  const toggleSelectRow = (id: number) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const openCreateDrawer = () => {
    const newKey =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `dms-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    setIdempotencyKey(newKey);
    setCreateForm(prev => ({
      ...prev,
      order_reference: `ORD-${Math.floor(10000 + Math.random() * 90000)}`,
      consignee_name: '',
      delivery_address: '',
      special_instructions: '',
    }));
    setShowCreateDrawer(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateBusy(true);
    try {
      const now = new Date();
      const start = new Date(now.getTime() + 2 * 3600 * 1000).toISOString();
      const end = new Date(now.getTime() + 6 * 3600 * 1000).toISOString();
      const payload: any = {
        ...createForm,
        idempotency_key: idempotencyKey,
        hub: createForm.hub ? Number(createForm.hub) : undefined,
        service: createForm.service ? Number(createForm.service) : undefined,
        promised_window_start: start,
        promised_window_end: end,
        latitude: '41.8781',
        longitude: '-87.6298',
      };
      const created = await dmsApi.createJob(payload);
      notify('success', `Consignment ${created.job_number} created (idempotency verified).`);
      setShowCreateDrawer(false);
      await loadJobs();
    } catch (err: any) {
      const detail = err?.response?.data?.detail || err?.response?.data?.error || JSON.stringify(err?.response?.data || 'Creation failed');
      notify('error', `Create failed: ${detail}`);
    } finally {
      setCreateBusy(false);
    }
  };

  const handleOpenDetail = (job: DmsDeliveryJob, startInEdit = false) => {
    setSelectedJob(job);
    setEditMode(startInEdit);
    setEditDriverId(job.assigned_driver ? String(job.assigned_driver) : '');
    setEditPriority(job.priority || 'STANDARD');
    setEditReason('');
    setEditError('');
    setShowDetailModal(true);
  };

  const handleSaveInlineEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    setEditError('');
    try {
      const updated = await dmsApi.updateJobWithReason(selectedJob.id, {
        assigned_driver: editDriverId ? Number(editDriverId) : null,
        priority: editPriority,
        reason_for_change: editReason.trim(),
      });
      setSelectedJob(updated);
      setEditMode(false);
      notify('success', `Updated ${updated.job_number} with audit log.`);
      await loadJobs();
    } catch (err: any) {
      const msg =
        err?.response?.data?.reason_for_change?.[0] ||
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        'Update rejected by server validation.';
      setEditError(String(msg));
    }
  };

  const handleArchiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archiveTarget) return;
    setArchiveError('');
    try {
      await dmsApi.archiveJob(archiveTarget.id, archiveCode, archiveNotes);
      notify('success', `Consignment ${archiveTarget.job_number} archived (${archiveCode}).`);
      setArchiveTarget(null);
      setArchiveNotes('');
      await loadJobs();
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        'Hard-delete lock active or archive validation failed.';
      setArchiveError(String(msg));
    }
  };

  const handleIssuePublicTrack = async (job: DmsDeliveryJob) => {
    try {
      const res = await dmsApi.issueTrackingToken(job.id);
      const url = `${window.location.origin}/track/${res.token}`;
      setTrackingLinkInfo({ jobNumber: job.job_number, url, copied: false });
    } catch (err: any) {
      notify('error', err?.response?.data?.detail || 'Failed to generate tracking token.');
    }
  };

  const parseCsvRows = (raw: string) => {
    const lines = raw.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.trim());
    return lines.slice(1).map(line => {
      const cols = line.split(',').map(c => c.trim());
      const row: Record<string, any> = {};
      headers.forEach((h, idx) => {
        row[h] = cols[idx] ?? '';
      });
      if (hubs[0]?.id && !row.hub_id) row.hub_id = hubs[0].id;
      if (services[0]?.id && !row.service_id) row.service_id = services[0].id;
      return row;
    });
  };

  const handleCsvPreview = async (dryRun: boolean) => {
    setImportBusy(true);
    try {
      const rows = parseCsvRows(csvText);
      if (rows.length === 0) {
        notify('error', 'Provide at least a CSV header and 1 data row.');
        return;
      }
      const res = await dmsApi.bulkImportJobs(rows, dryRun);
      setDryRunResult(res);
      if (!dryRun) {
        notify('success', `Imported ${(res.created_job_ids || []).length} consignments.`);
        setShowImportModal(false);
        setDryRunResult(null);
        await loadJobs();
      }
    } catch (err: any) {
      notify('error', err?.response?.data?.detail || 'Bulk CSV import failed.');
    } finally {
      setImportBusy(false);
    }
  };

  const handleBatchStatus = async () => {
    if (!batchStatusVal || selectedIds.length === 0) return;
    try {
      await dmsApi.batchUpdateStatus(selectedIds, batchStatusVal, batchReason || 'Batch operational update');
      notify('success', `Updated ${selectedIds.length} consignments to ${batchStatusVal}.`);
      setSelectedIds([]);
      setBatchStatusVal('');
      await loadJobs();
    } catch (err: any) {
      notify('error', err?.response?.data?.detail || 'Batch status update failed.');
    }
  };

  const handleBatchAssign = async () => {
    if (!batchDriverId || selectedIds.length === 0) return;
    try {
      await dmsApi.batchAssignDriver(selectedIds, Number(batchDriverId), batchReason || 'Batch driver dispatch');
      notify('success', `Assigned ${selectedIds.length} consignments to driver.`);
      setSelectedIds([]);
      setBatchDriverId('');
      await loadJobs();
    } catch (err: any) {
      notify('error', err?.response?.data?.detail || 'Batch driver assign failed.');
    }
  };

  const handleBatchManifestPdf = async () => {
    if (selectedIds.length === 0) return;
    try {
      await dmsApi.downloadBatchManifestPdf(selectedIds);
      notify('success', `Downloaded manifest PDF for ${selectedIds.length} consignments.`);
    } catch {
      notify('error', 'Failed to export batch PDF manifest.');
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="space-y-6">
      {toast && (
        <div
          role="alert"
          className={`flex items-center justify-between px-4 py-3 rounded-lg border text-sm font-medium shadow-sm ${
            toast.type === 'success'
              ? 'bg-emerald-50 text-[#16803C] border-emerald-200'
              : 'bg-red-50 text-[#C0392B] border-red-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {toast.msg}
          </span>
          <button onClick={() => setToast(null)} aria-label="Dismiss notification">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-6 rounded-xl border border-[#D9E1E8] shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#2563EB] flex items-center justify-center text-white font-bold">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#172B4D]">Delivery Jobs & Consignments</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={async () => {
              const res = await dmsApi.runAutomation('VALIDATE', false);
              notify('success', `Auto-validated ${res.result?.validated_count ?? 0} pending address(es).`);
              await loadJobs();
            }}
            className="flex items-center gap-1.5 px-3 py-2 border border-[#D9E1E8] bg-white text-[#172B4D] rounded-lg hover:bg-slate-50 text-xs font-semibold"
          >
            Auto-Validate Pending
          </button>
          <button
            onClick={async () => {
              const res = await dmsApi.autoPlanWaves();
              notify('success', `Auto-planned ${res.waves_created} wave(s) for ${res.jobs_planned} job(s).`);
              await loadJobs();
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#0F9D8A] text-white rounded-lg hover:bg-teal-700 text-xs font-semibold"
          >
            Auto-Plan Unassigned
          </button>
          <button
            onClick={() => {
              setDryRunResult(null);
              setShowImportModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 border border-[#D9E1E8] bg-white text-[#172B4D] rounded-lg hover:bg-slate-50 text-xs font-semibold"
          >
            <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
            Bulk CSV Import
          </button>
          <button
            onClick={openCreateDrawer}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#2563EB] text-white rounded-lg hover:bg-blue-700 text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New Consignment
          </button>
          <button
            onClick={loadJobs}
            className="p-2 text-[#5B6B7A] hover:text-[#172B4D] border border-[#D9E1E8] rounded-lg hover:bg-slate-50 transition-colors"
            title="Refresh Consignments"
            aria-label="Refresh Consignments"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Total Matching Queue</span>
          <div className="mt-2 text-2xl font-bold text-[#172B4D]">{totalCount}</div>
          <div className="mt-1 text-xs text-[#2563EB]">Tenant-isolated & ABAC scoped</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Out for Delivery (Page)</span>
          <div className="mt-2 text-2xl font-bold text-[#2563EB]">
            {jobs.filter(j => j.status === 'OUT_FOR_DELIVERY' || j.status === 'ARRIVED_AT_STOP').length}
          </div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Live telemetry active</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Delivered & Closed (Page)</span>
          <div className="mt-2 text-2xl font-bold text-[#16803C]">
            {jobs.filter(j => j.status === 'DELIVERED').length}
          </div>
          <div className="mt-1 text-xs text-[#16803C]">ePOD signatures stored</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm">
          <span className="text-xs font-semibold text-[#5B6B7A] uppercase">Delivery Exceptions (Page)</span>
          <div className="mt-2 text-2xl font-bold text-[#C0392B]">
            {jobs.filter(j => j.status === 'FAILED_ATTEMPT').length}
          </div>
          <div className="mt-1 text-xs text-[#5B6B7A]">Reattempt workflow ready</div>
        </div>
      </div>

      {/* Search, Filters & Column Toggle Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#D9E1E8] shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-3 text-[#5B6B7A]" />
          <input
            type="text"
            placeholder="Server search: Job #, Order ref, Consignee, City..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 border border-[#D9E1E8] rounded-lg text-sm text-[#172B4D] focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'RECEIVED', 'PLANNED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED_ATTEMPT'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                statusFilter === st
                  ? 'bg-[#123456] text-white'
                  : 'bg-[#F4F6F8] text-[#5B6B7A] hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColMenu(prev => !prev)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#D9E1E8] bg-white text-[#172B4D] hover:bg-slate-50"
            >
              <Columns className="w-3.5 h-3.5" />
              Columns
            </button>
            {showColMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-[#D9E1E8] rounded-xl shadow-lg p-3 z-20 space-y-2">
                {(Object.keys(COLUMN_LABELS) as ColumnKey[]).map((key) => (
                  <label key={key} className="flex items-center gap-2 text-xs text-[#172B4D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibleCols[key]}
                      onChange={() => setVisibleCols(prev => ({ ...prev, [key]: !prev[key] }))}
                    />
                    {COLUMN_LABELS[key]}
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Multi-Select Batch Action Toolbar */}
      {selectedIds.length > 0 && (
        <div className="bg-[#0B1F33] text-white p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="text-xs font-semibold">
            {selectedIds.length} consignment{selectedIds.length > 1 ? 's' : ''} selected
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={batchReason}
              onChange={(e) => setBatchReason(e.target.value)}
              placeholder="Audit reason..."
              className="px-2.5 py-1.5 rounded text-xs text-[#172B4D] bg-white w-44"
            />
            <select
              value={batchStatusVal}
              onChange={(e) => setBatchStatusVal(e.target.value)}
              className="px-2.5 py-1.5 rounded text-xs text-[#172B4D] bg-white"
            >
              <option value="">Set status...</option>
              <option value="PLANNED">PLANNED</option>
              <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
              <option value="DELIVERED">DELIVERED</option>
            </select>
            <button
              type="button"
              onClick={handleBatchStatus}
              disabled={!batchStatusVal}
              className="px-3 py-1.5 rounded bg-[#2563EB] hover:bg-blue-600 disabled:opacity-40 text-xs font-semibold"
            >
              Apply Status
            </button>
            <select
              value={batchDriverId}
              onChange={(e) => setBatchDriverId(e.target.value)}
              className="px-2.5 py-1.5 rounded text-xs text-[#172B4D] bg-white"
            >
              <option value="">Assign driver...</option>
              {drivers.map(d => (
                <option key={d.id} value={d.id}>{d.full_name || d.name} ({d.driver_code})</option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleBatchAssign}
              disabled={!batchDriverId}
              className="px-3 py-1.5 rounded bg-[#0F9D8A] hover:opacity-90 disabled:opacity-40 text-xs font-semibold"
            >
              Assign Driver
            </button>
            <button
              type="button"
              onClick={handleBatchManifestPdf}
              className="flex items-center gap-1 px-3 py-1.5 rounded bg-white text-[#123456] hover:bg-slate-100 text-xs font-semibold"
            >
              <FileText className="w-3.5 h-3.5" />
              Batch Manifest PDF
            </button>
          </div>
        </div>
      )}

      {/* Jobs Table */}
      <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#D9E1E8] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#172B4D]">Active Delivery Consignments Queue</h2>
          <span className="text-xs text-[#5B6B7A]">
            Page {page} of {totalPages} • Total {totalCount} records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6F8] text-[#5B6B7A] text-xs font-semibold border-b border-[#D9E1E8]">
              <tr>
                <th className="py-3 px-4 w-8">
                  <input
                    type="checkbox"
                    checked={jobs.length > 0 && selectedIds.length === jobs.length}
                    onChange={toggleSelectAll}
                    aria-label="Select all consignments on page"
                  />
                </th>
                <th className="py-3 px-4">
                  <button type="button" onClick={() => toggleSort('job_number')} className="inline-flex items-center gap-1 font-semibold hover:text-[#172B4D]">
                    Job # / Order Ref <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button type="button" onClick={() => toggleSort('consignee_name')} className="inline-flex items-center gap-1 font-semibold hover:text-[#172B4D]">
                    Consignee & Destination <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                {visibleCols.service && <th className="py-3 px-4">Service & Value</th>}
                {visibleCols.window && (
                  <th className="py-3 px-4">
                    <button type="button" onClick={() => toggleSort('promised_window_end')} className="inline-flex items-center gap-1 font-semibold hover:text-[#172B4D]">
                      Promised Window <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                )}
                {visibleCols.driver && <th className="py-3 px-4">Assigned Driver / Van</th>}
                {visibleCols.carbon && <th className="py-3 px-4">CO2e</th>}
                {visibleCols.status && (
                  <th className="py-3 px-4">
                    <button type="button" onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 font-semibold hover:text-[#172B4D]">
                      Status <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                )}
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1E8]">
              {jobs.length > 0 ? (
                jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleSelectRow(job.id)}
                        aria-label={`Select ${job.job_number}`}
                      />
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-[#2563EB]">{job.job_number}</div>
                      <div className="text-xs text-[#5B6B7A]">Ref: {job.order_reference}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#172B4D]">
                      <div className="font-bold">{job.consignee_name}</div>
                      <div className="text-[#5B6B7A] truncate max-w-xs">{job.delivery_address}, {job.postal_code} {job.city}</div>
                    </td>
                    {visibleCols.service && (
                      <td className="py-3 px-4 text-xs">
                        <div className="font-semibold text-[#123456]">{job.service_name || 'Standard Next-Day'}</div>
                        <div className="text-[#5B6B7A]">Val: €{Number(job.declared_value || 0).toFixed(2)}</div>
                        {job.is_cod && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-amber-50 text-[#B7791F] font-bold text-[10px] rounded border border-amber-200">
                            COD €{Number(job.cod_amount || 0).toFixed(2)}
                          </span>
                        )}
                      </td>
                    )}
                    {visibleCols.window && (
                      <td className="py-3 px-4 text-xs text-[#172B4D]">
                        <div>
                          {new Date(job.promised_window_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                          {new Date(job.promised_window_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="text-[#5B6B7A] text-[11px]">{new Date(job.promised_window_end).toLocaleDateString()}</div>
                      </td>
                    )}
                    {visibleCols.driver && (
                      <td className="py-3 px-4 text-xs text-[#172B4D]">
                        <div className="font-medium">{job.driver_name || 'Dispatch Queue'}</div>
                      </td>
                    )}
                    {visibleCols.carbon && (
                      <td className="py-3 px-4 text-xs font-mono text-[#0F9D8A]">
                        {Number((job as any).carbon_kg_co2e || 0).toFixed(2)} kg
                      </td>
                    )}
                    {visibleCols.status && (
                      <td className="py-3 px-4">
                        <DmsStatusBadge status={job.status} />
                      </td>
                    )}
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => handleOpenDetail(job, false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#F4F6F8] hover:bg-slate-200 text-[#172B4D] rounded-lg text-xs font-semibold border border-[#D9E1E8]"
                        title="Inspect Consignment"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#2563EB]" />
                        Inspect
                      </button>
                      <button
                        onClick={() => handleOpenDetail(job, true)}
                        className="inline-flex items-center gap-1 px-2 py-1.5 bg-white hover:bg-slate-50 text-[#172B4D] rounded-lg text-xs font-semibold border border-[#D9E1E8]"
                        title="Amend Consignment (Audit Logged)"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#0F9D8A]" />
                      </button>
                      <button
                        onClick={() => handleIssuePublicTrack(job)}
                        className="inline-flex items-center gap-1 px-2 py-1.5 bg-white hover:bg-slate-50 text-[#172B4D] rounded-lg text-xs font-semibold border border-[#D9E1E8]"
                        title="Generate Public Tracking Link"
                      >
                        <Link2 className="w-3.5 h-3.5 text-[#2563EB]" />
                      </button>
                      <button
                        onClick={() => {
                          setArchiveTarget(job);
                          setArchiveError('');
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1.5 bg-white hover:bg-red-50 text-[#C0392B] rounded-lg text-xs font-semibold border border-[#D9E1E8]"
                        title="Archive Consignment"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[#5B6B7A] text-sm">
                    No delivery jobs matching current server filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Server-Side Pagination Footer */}
        <div className="p-4 border-t border-[#D9E1E8] flex items-center justify-between text-xs text-[#5B6B7A]">
          <div>
            Showing {(page - 1) * pageSize + (jobs.length ? 1 : 0)} - {(page - 1) * pageSize + jobs.length} of {totalCount}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="flex items-center gap-1 px-2.5 py-1.5 border border-[#D9E1E8] rounded-lg bg-white text-[#172B4D] disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 px-2.5 py-1.5 border border-[#D9E1E8] rounded-lg bg-white text-[#172B4D] disabled:opacity-40"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Public Tracking Link Banner Modal */}
      {trackingLinkInfo && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#172B4D]">Sanitized Public Tracking Link — {trackingLinkInfo.jobNumber}</h3>
              <button onClick={() => setTrackingLinkInfo(null)}><X className="w-4 h-4 text-[#5B6B7A]" /></button>
            </div>
            <p className="text-xs text-[#5B6B7A]">
              Tokenized external URL hides internal shipper billing, pricing, and driver PII:
            </p>
            <div className="flex items-center gap-2 bg-[#F4F6F8] p-2.5 rounded-lg border border-[#D9E1E8]">
              <input type="text" readOnly value={trackingLinkInfo.url} className="flex-1 bg-transparent text-xs font-mono text-[#172B4D]" />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(trackingLinkInfo.url);
                  setTrackingLinkInfo(prev => prev ? { ...prev, copied: true } : null);
                }}
                className="flex items-center gap-1 px-2.5 py-1 bg-[#2563EB] text-white rounded text-xs font-semibold"
              >
                {trackingLinkInfo.copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {trackingLinkInfo.copied ? 'Copied' : 'Copy'}
              </button>
              <a
                href={trackingLinkInfo.url}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 bg-[#123456] text-white rounded text-xs font-semibold"
              >
                Open
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Job Details + Audit-Logged Inline Edit Modal */}
      {showDetailModal && selectedJob && (
        <div className="wms-modal-backdrop fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="wms-modal-dialog bg-white rounded-xl border border-[#D9E1E8] shadow-2xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9E1E8]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-100 text-[#2563EB] font-bold">
                    {selectedJob.job_number}
                  </span>
                  <h3 className="text-lg font-bold text-[#172B4D]">Consignment Details</h3>
                  <DmsStatusBadge status={selectedJob.status} />
                </div>
                <p className="text-xs text-[#5B6B7A] mt-1">
                  Order Ref: {selectedJob.order_reference} • Shipper: {selectedJob.customer_name}
                </p>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-1 rounded-lg text-[#5B6B7A] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editMode ? (
              <form onSubmit={handleSaveInlineEdit} className="p-4 bg-[#F4F6F8] rounded-xl border border-[#D9E1E8] space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#123456]">
                  Edit Consignment Assignment & Priority (Reason Required Post-Dispatch)
                </div>
                {editError && (
                  <div className="p-2.5 rounded bg-red-50 border border-red-200 text-xs text-[#C0392B] font-semibold">
                    {editError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#5B6B7A] mb-1">Assigned Driver</label>
                    <select
                      value={editDriverId}
                      onChange={(e) => setEditDriverId(e.target.value)}
                      className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-xs bg-white"
                    >
                      <option value="">-- Unassigned / Dispatch Queue --</option>
                      {drivers.map(d => (
                        <option key={d.id} value={d.id}>{d.full_name || d.name} ({d.driver_code})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5B6B7A] mb-1">Priority</label>
                    <select
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value)}
                      className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-xs bg-white"
                    >
                      <option value="STANDARD">STANDARD</option>
                      <option value="HIGH">HIGH</option>
                      <option value="CRITICAL">CRITICAL</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B6B7A] mb-1">
                    Reason for Change <span className="text-[#C0392B]">(Mandatory after dispatch)</span>
                  </label>
                  <input
                    type="text"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder="e.g., Customer escalated SLA window; reassigned closer van"
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-xs bg-white"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditMode(false)}
                    className="px-3 py-1.5 border border-[#D9E1E8] bg-white rounded-lg text-xs font-semibold text-[#5B6B7A]"
                  >
                    Cancel Edit
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-[#0F9D8A] text-white rounded-lg text-xs font-semibold"
                  >
                    Save & Log Audit Entry
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-4 bg-[#F4F6F8] rounded-xl border border-[#D9E1E8] space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#123456]">Consignee Destination</div>
                  <button
                    type="button"
                    onClick={() => setEditMode(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Driver / Priority
                  </button>
                </div>
                <div className="font-bold text-sm text-[#172B4D]">{selectedJob.consignee_name}</div>
                <div className="text-xs text-[#5B6B7A]">
                  {selectedJob.delivery_address}, {selectedJob.postal_code} {selectedJob.city}, {selectedJob.country}
                </div>
                <div className="text-xs text-[#5B6B7A]">
                  Contact: {selectedJob.recipient_phone} ({selectedJob.recipient_email || 'N/A'})
                </div>
                {selectedJob.special_instructions && (
                  <div className="pt-2 text-xs font-medium text-amber-800 bg-amber-50 p-2 rounded border border-amber-200">
                    <strong>Instructions:</strong> {selectedJob.special_instructions}
                  </div>
                )}
              </div>
            )}

            {/* Packages List */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#5B6B7A] mb-2">
                Package Items ({selectedJob.packages?.length || 1})
              </div>
              <div className="overflow-x-auto border border-[#D9E1E8] rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F4F6F8] text-[#5B6B7A] font-semibold border-b border-[#D9E1E8]">
                    <tr>
                      <th className="py-2 px-3">Barcode / SSCC</th>
                      <th className="py-2 px-3">Type</th>
                      <th className="py-2 px-3 text-right">Weight (kg)</th>
                      <th className="py-2 px-3">Dimensions</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9E1E8]">
                    {(selectedJob.packages && selectedJob.packages.length > 0
                      ? selectedJob.packages
                      : [
                          {
                            id: 1,
                            package_barcode: 'PKG-DEMO-001',
                            package_type: 'CARTON',
                            weight_kg: '4.50',
                            dimensions_cm: '30x20x15',
                            is_damaged: false,
                            status: selectedJob.status,
                          },
                        ]
                    ).map((pkg, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3 font-mono font-bold text-[#2563EB]">{pkg.package_barcode}</td>
                        <td className="py-2 px-3">{pkg.package_type}</td>
                        <td className="py-2 px-3 text-right">{pkg.weight_kg} kg</td>
                        <td className="py-2 px-3">{pkg.dimensions_cm}</td>
                        <td className="py-2 px-3">
                          <DmsStatusBadge status={pkg.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedJob.pod_record && (
              <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs space-y-1">
                <div className="font-bold text-[#16803C] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Verified Proof of Delivery (ePOD)
                </div>
                <div className="text-[#172B4D]">
                  Signed by: <strong>{selectedJob.pod_record.recipient_name}</strong> ({selectedJob.pod_record.relationship})
                </div>
                <div className="text-[#5B6B7A]">
                  Captured at: {new Date(selectedJob.pod_record.captured_at).toLocaleString()} • GPS:{' '}
                  {selectedJob.pod_record.gps_latitude}, {selectedJob.pod_record.gps_longitude} (±
                  {selectedJob.pod_record.gps_accuracy_meters}m)
                </div>
              </div>
            )}

            {/* Dual-Mode Manual & Automated Workflow Actions */}
            <div className="p-4 bg-[#F4F6F8] rounded-xl border border-[#D9E1E8] space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-[#172B4D]">Validation, Serviceability, Slot &amp; Tariff Controls</div>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-white border border-[#D9E1E8]">Mode: <strong>{selectedJob.execution_mode || 'MANUAL'}</strong></span>
                  <span className="px-2 py-0.5 rounded bg-white border border-[#D9E1E8]">Addr: <strong>{selectedJob.address_validation_status || 'PENDING'}</strong></span>
                  <span className="px-2 py-0.5 rounded bg-white border border-[#D9E1E8]">Serviceable: <strong>{selectedJob.serviceability_status || 'PENDING'}</strong></span>
                  <span className="px-2 py-0.5 rounded bg-white border border-[#D9E1E8]">Slot: <strong>{selectedJob.slot_name || 'Unassigned'}</strong></span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const r = await dmsApi.validateJobAddress(selectedJob.id, { mode: 'AUTOMATED' });
                    setSelectedJob(r.job);
                    notify('success', `Auto address validation: ${r.result.status}`);
                    loadJobs();
                  }}
                  className="px-2.5 py-1.5 bg-[#2563EB] text-white rounded-lg font-semibold"
                >
                  Auto-Validate Address
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await dmsApi.validateJobAddress(selectedJob.id, { mode: 'MANUAL' });
                    setSelectedJob(r.job);
                    notify('success', `Manual address override applied (${r.result.status}).`);
                    loadJobs();
                  }}
                  className="px-2.5 py-1.5 bg-white border border-[#D9E1E8] text-[#172B4D] rounded-lg font-semibold"
                >
                  Manual Address Override
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await dmsApi.checkJobServiceability(selectedJob.id, { mode: 'AUTOMATED' });
                    setSelectedJob(r.job);
                    notify('success', `Serviceability: ${r.result.status}`);
                    loadJobs();
                  }}
                  className="px-2.5 py-1.5 bg-[#0F9D8A] text-white rounded-lg font-semibold"
                >
                  Auto-Check Serviceability
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await dmsApi.allocateJobSlot(selectedJob.id, { mode: 'AUTOMATED' });
                    setSelectedJob(r.job);
                    notify('success', r.result.allocated ? `Auto-assigned slot: ${r.result.slot_name}` : r.result.reason);
                    loadJobs();
                  }}
                  className="px-2.5 py-1.5 bg-[#123456] text-white rounded-lg font-semibold"
                >
                  Auto-Assign Slot
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ch = await dmsApi.calculateJobCharge(selectedJob.id, { mode: 'AUTOMATED' });
                    notify('success', `Calculated charge ${ch.charge_number}: €${ch.total_amount}`);
                  }}
                  className="px-2.5 py-1.5 bg-white border border-[#D9E1E8] text-[#172B4D] rounded-lg font-semibold"
                >
                  Auto-Calculate Charge
                </button>
              </div>

              {slots.length > 0 && (
                <div className="flex items-center gap-2 pt-1">
                  <select
                    value={manualSlotId}
                    onChange={(e) => setManualSlotId(e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-[#D9E1E8] rounded-lg"
                  >
                    {slots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.slot_name} ({s.booked_stops ?? 0}/{s.max_stops})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!manualSlotId) return;
                      const r = await dmsApi.allocateJobSlot(selectedJob.id, { mode: 'MANUAL', slot_id: Number(manualSlotId) });
                      setSelectedJob(r.job);
                      notify('success', `Manually assigned slot: ${r.result.slot_name}`);
                      loadJobs();
                    }}
                    className="px-2.5 py-1.5 bg-white border border-[#D9E1E8] text-[#172B4D] rounded-lg font-semibold"
                  >
                    Manual Assign Slot
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D9E1E8]">
              <button
                type="button"
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 border border-[#D9E1E8] text-[#5B6B7A] rounded-lg text-sm font-medium hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over New Consignment Drawer */}
      {showCreateDrawer && (
        <div className="dms-drawer-backdrop">
          <div className="dms-drawer-panel p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9E1E8]">
              <div>
                <h3 className="text-lg font-bold text-[#172B4D]">New Consignment</h3>
                <p className="text-xs text-[#5B6B7A] font-mono">Idempotency Key: {idempotencyKey}</p>
              </div>
              <button onClick={() => setShowCreateDrawer(false)} className="p-1 text-[#5B6B7A]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5B6B7A] mb-1">Order Reference *</label>
                  <input
                    required
                    value={createForm.order_reference}
                    onChange={(e) => setCreateForm(f => ({ ...f, order_reference: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5B6B7A] mb-1">Shipper / Account *</label>
                  <input
                    required
                    value={createForm.customer_name}
                    onChange={(e) => setCreateForm(f => ({ ...f, customer_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5B6B7A] mb-1">Consignee Name *</label>
                  <input
                    required
                    value={createForm.consignee_name}
                    onChange={(e) => setCreateForm(f => ({ ...f, consignee_name: e.target.value }))}
                    placeholder="Johnathan Mercer"
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5B6B7A] mb-1">Recipient Phone *</label>
                  <input
                    required
                    value={createForm.recipient_phone}
                    onChange={(e) => setCreateForm(f => ({ ...f, recipient_phone: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#5B6B7A] mb-1">Delivery Street Address *</label>
                <input
                  required
                  value={createForm.delivery_address}
                  onChange={(e) => setCreateForm(f => ({ ...f, delivery_address: e.target.value }))}
                  placeholder="233 S Wacker Dr, Suite 2100"
                  className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#5B6B7A] mb-1">City *</label>
                  <input
                    required
                    value={createForm.city}
                    onChange={(e) => setCreateForm(f => ({ ...f, city: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5B6B7A] mb-1">Postal Code *</label>
                  <input
                    required
                    value={createForm.postal_code}
                    onChange={(e) => setCreateForm(f => ({ ...f, postal_code: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#5B6B7A] mb-1">Priority</label>
                  <select
                    value={createForm.priority}
                    onChange={(e) => setCreateForm(f => ({ ...f, priority: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg bg-white"
                  >
                    <option value="STANDARD">STANDARD</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5B6B7A] mb-1">Origin Hub *</label>
                  <select
                    required
                    value={createForm.hub}
                    onChange={(e) => setCreateForm(f => ({ ...f, hub: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg bg-white"
                  >
                    {hubs.map(h => (
                      <option key={h.id} value={h.id}>{h.code} - {h.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#5B6B7A] mb-1">Service Catalogue *</label>
                  <select
                    required
                    value={createForm.service}
                    onChange={(e) => setCreateForm(f => ({ ...f, service: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg bg-white"
                  >
                    {services.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5B6B7A] mb-1">Solution Vertical</label>
                  <select
                    value={createForm.solution_vertical}
                    onChange={(e) => setCreateForm(f => ({ ...f, solution_vertical: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg bg-white"
                  >
                    <option value="PARCEL">Parcel & Package Delivery</option>
                    <option value="DRAYAGE">Multi-Modal Port Drayage</option>
                    <option value="CROSS_BORDER">Cross-Border Clearance (DDP/DDU)</option>
                    <option value="WHITE_GLOVE">Heavy & White-Glove</option>
                    <option value="COLD_CHAIN">Cold Chain IoT</option>
                    <option value="HAZMAT">HAZMAT Dangerous Goods</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#5B6B7A] mb-1">Declared Value (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={createForm.declared_value}
                    onChange={(e) => setCreateForm(f => ({ ...f, declared_value: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#5B6B7A] mb-1">Special Delivery Instructions</label>
                <textarea
                  rows={2}
                  value={createForm.special_instructions}
                  onChange={(e) => setCreateForm(f => ({ ...f, special_instructions: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E1E8]">
                <button
                  type="button"
                  onClick={() => setShowCreateDrawer(false)}
                  className="px-4 py-2 border border-[#D9E1E8] rounded-lg font-semibold text-[#5B6B7A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createBusy}
                  className="px-4 py-2 bg-[#2563EB] text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  {createBusy ? 'Saving...' : 'Create Consignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Archive Consignment Modal */}
      {archiveTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleArchiveSubmit} className="bg-white rounded-xl border border-[#D9E1E8] shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#172B4D]">Archive Consignment {archiveTarget.job_number}</h3>
              <button type="button" onClick={() => setArchiveTarget(null)}><X className="w-4 h-4 text-[#5B6B7A]" /></button>
            </div>
            <p className="text-xs text-[#5B6B7A]">
              Soft-archive records a permanent compliance audit log. Active dispatches, delivered ePODs, bonded cargo, and reconciled COD jobs are hard-locked against archiving.
            </p>
            {archiveError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-[#C0392B]">
                {archiveError}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#5B6B7A] mb-1">Reason Code *</label>
              <select
                value={archiveCode}
                onChange={(e) => setArchiveCode(e.target.value)}
                className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-xs bg-white"
              >
                {ARCHIVE_REASON_CODES.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B6B7A] mb-1">Compliance Notes</label>
              <textarea
                rows={2}
                value={archiveNotes}
                onChange={(e) => setArchiveNotes(e.target.value)}
                className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setArchiveTarget(null)} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-[#C0392B] text-white rounded-lg text-xs font-semibold">
                Confirm Archive
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk CSV Import with Dry-Run Preview Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#D9E1E8] shadow-xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#172B4D]">Bulk CSV Consignment Import (Dry-Run Validation)</h3>
              <button onClick={() => setShowImportModal(false)}><X className="w-4 h-4 text-[#5B6B7A]" /></button>
            </div>
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full px-3 py-2 border border-[#D9E1E8] rounded-lg text-xs font-mono"
            />
            {dryRunResult && (
              <div className="p-3 bg-[#F4F6F8] border border-[#D9E1E8] rounded-lg text-xs space-y-1">
                <div className="font-bold text-[#123456]">
                  Dry-Run Preview: Valid Rows = {dryRunResult.valid_rows ?? 0} • Errors = {dryRunResult.error_rows ?? 0}
                </div>
                {(dryRunResult.preview || []).filter((r: any) => !r.valid).map((r: any, i: number) => (
                  <div key={i} className="text-[#C0392B]">Row {r.row}: {(r.errors || []).join(', ')}</div>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowImportModal(false)} className="px-3 py-2 border border-[#D9E1E8] rounded-lg text-xs font-semibold">
                Close
              </button>
              <button
                type="button"
                disabled={importBusy}
                onClick={() => handleCsvPreview(true)}
                className="px-4 py-2 bg-[#123456] text-white rounded-lg text-xs font-semibold"
              >
                Validate Dry-Run
              </button>
              <button
                type="button"
                disabled={importBusy || !dryRunResult || (dryRunResult.valid_rows || 0) === 0}
                onClick={() => handleCsvPreview(false)}
                className="px-4 py-2 bg-[#16803C] text-white rounded-lg text-xs font-semibold disabled:opacity-40"
              >
                Commit Import ({dryRunResult?.valid_rows || 0})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

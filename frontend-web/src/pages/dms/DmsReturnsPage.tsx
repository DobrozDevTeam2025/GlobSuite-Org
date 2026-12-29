import React, { useState, useEffect } from 'react';
import {
  dmsApi
} from './dms_api';
import {
  DmsReturn,
  DmsDeliveryJob
} from './dms_types';
import {
  RotateCcw,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  PackageCheck,
  Trash2,
  Truck,
  ArrowRight,
  Zap
} from 'lucide-react';

export const DmsReturnsPage: React.FC = () => {
  const [returns, setReturns] = useState<DmsReturn[]>([]);
  const [jobs, setJobs] = useState<DmsDeliveryJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState<DmsReturn | null>(null);
  const [isDispositionModalOpen, setIsDispositionModalOpen] = useState(false);

  const [createForm, setCreateForm] = useState({
    job_id: '',
    return_code: `RMA-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`,
    reason: 'DEFECTIVE_PRODUCT',
    notes: 'Customer reported electronic malfunction upon unboxing.'
  });

  const [dispositionForm, setDispositionForm] = useState({
    disposition: 'RESTOCKED',
    inspection_notes: 'Item verified in mint condition; resealed with security tape and returned to inventory bin.'
  });

  const fetchData = async () => {
    try {
      const [returnData, jobsData] = await Promise.all([
        dmsApi.getReturns(),
        dmsApi.getJobs()
      ]);
      setReturns(returnData);
      setJobs(jobsData);
      if (jobsData.length > 0 && !createForm.job_id) {
        setCreateForm(prev => ({ ...prev, job_id: String(jobsData[0].id) }));
      }
    } catch (err) {
      console.error('Failed to load returns', err);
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
      await dmsApi.createReturn({
        original_job: parseInt(createForm.job_id),
        return_code: createForm.return_code,
        reason: createForm.reason,
        status: 'REQUESTED'
      });
      alert(`RMA Return ${createForm.return_code} registered.`);
      setIsCreateModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create RMA return');
    }
  };

  const handleDispositionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReturn) return;
    try {
      await dmsApi.updateReturn(selectedReturn.id, {
        status: 'COMPLETED'
      });
      alert(`Disposition recorded: ${dispositionForm.disposition}`);
      setIsDispositionModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Disposition failed');
    }
  };

  const filteredReturns = returns.filter(r => {
    const q = searchQuery.toLowerCase();
    const code = r.return_code?.toLowerCase() || '';
    const jobNum = r.job_number?.toLowerCase() || '';
    return code.includes(q) || jobNum.includes(q);
  });

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
        Loading Reverse Logistics & RMA Controller...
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
              Reverse Logistics & Customer Returns (RMA)
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              RMA Hub Disposition
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={async () => {
              const res = await dmsApi.runAutomation('RETURNS', false);
              alert(`Auto-progressed ${res.result?.updated_returns ?? 0} return pickup(s).`);
              fetchData();
            }}
            className="gs-btn"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', fontWeight: 600 }}
          >
            <Zap size={16} />
            <span>Auto-Process Pickups</span>
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="gs-btn gs-btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', fontWeight: 600 }}
          >
            <Plus size={18} />
            <span>Manual New Return</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(37, 99, 235, 0.1)', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <RotateCcw size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Total RMA Cases</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>{returns.length}</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Awaiting Pickup</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>
              {returns.filter(r => r.status === 'REQUESTED' || r.status === 'SCHEDULED').length}
            </div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <PackageCheck size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Inspected & Restocked</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>
              {returns.filter(r => r.status === 'COMPLETED').length}
            </div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Trash2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Scrapped / Damaged</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>0</div>
          </div>
        </div>
      </div>

      {/* Search and Table */}
      <div className="gs-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gs-text-secondary)' }} />
          <input
            type="text"
            placeholder="Search RMA code or job number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="gs-input"
            style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
          />
        </div>

        <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
          Showing <strong>{filteredReturns.length}</strong> return authorisations
        </div>
      </div>

      <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--gs-border-color)', backgroundColor: 'var(--gs-hover-bg)' }}>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>RMA Code</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Original Consignment</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Return Reason</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Created At</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Status</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredReturns.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '36px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                  No reverse return cases registered.
                </td>
              </tr>
            ) : (
              filteredReturns.map(ret => (
                <tr key={ret.id} style={{ borderBottom: '1px solid var(--gs-border-color)' }}>
                  <td style={{ padding: '14px 18px', fontWeight: 700 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <RotateCcw size={16} color="#2563EB" />
                      <span>{ret.return_code}</span>
                    </div>
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px' }}>
                    <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
                      {ret.job_number || `JOB-#${ret.original_job}`}
                    </span>
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px' }}>
                    {ret.reason}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                    {new Date(ret.created_at).toLocaleString()}
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <span className={`gs-badge ${
                      ret.status === 'COMPLETED' ? 'gs-badge-success' : 'gs-badge-warning'
                    }`}>
                      {ret.status}
                    </span>
                  </td>
                  <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                    <button
                      onClick={() => {
                        setSelectedReturn(ret);
                        setIsDispositionModalOpen(true);
                      }}
                      className="gs-btn gs-btn-primary"
                      style={{ fontSize: '12px', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      <PackageCheck size={14} />
                      <span>Inspect Disposition</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Return Modal */}
      {isCreateModalOpen && (
        <div className="wms-modal-backdrop">
          <div className="gs-card wms-modal-dialog" style={{ width: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Authorize Return Merchandise (RMA)</h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="gs-btn gs-btn-outline" style={{ padding: '4px 8px' }}>✕</button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Original Consignment</label>
                <select
                  value={createForm.job_id}
                  onChange={(e) => setCreateForm({ ...createForm, job_id: e.target.value })}
                  className="gs-input"
                  required
                >
                  {jobs.map(j => (
                    <option key={j.id} value={String(j.id)}>
                      {j.job_number} - {j.consignee_name} ({j.delivery_city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>RMA Code</label>
                <input
                  type="text"
                  value={createForm.return_code}
                  onChange={(e) => setCreateForm({ ...createForm, return_code: e.target.value })}
                  className="gs-input"
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Return Reason</label>
                <select
                  value={createForm.reason}
                  onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })}
                  className="gs-input"
                >
                  <option value="DEFECTIVE_PRODUCT">Defective Product / Hardware Fault</option>
                  <option value="DAMAGED_IN_SHIPPING">Damaged During Delivery</option>
                  <option value="INCORRECT_ITEM_SENT">Incorrect Item Sent</option>
                  <option value="BUYER_REMORSE">Customer Cancellation / Remorse</option>
                  <option value="REFUSED_AT_DOOR">Customer Refused at Doorstep</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsCreateModalOpen(false)} className="gs-btn gs-btn-outline">Cancel</button>
                <button type="submit" className="gs-btn gs-btn-primary">Generate Return RMA</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Disposition Modal */}
      {isDispositionModalOpen && selectedReturn && (
        <div className="wms-modal-backdrop">
          <div className="gs-card wms-modal-dialog" style={{ width: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Hub Inspection & Disposition</h3>
              <button onClick={() => setIsDispositionModalOpen(false)} className="gs-btn gs-btn-outline" style={{ padding: '4px 8px' }}>✕</button>
            </div>

            <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: 'var(--gs-hover-bg)', marginBottom: '16px', fontSize: '13px' }}>
              <div>RMA: <strong>{selectedReturn.return_code}</strong></div>
              <div>Consignment: <strong>{selectedReturn.job_number || selectedReturn.original_job}</strong></div>
              <div>Reported Reason: <strong>{selectedReturn.reason}</strong></div>
            </div>

            <form onSubmit={handleDispositionSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Quality Disposition</label>
                <select
                  value={dispositionForm.disposition}
                  onChange={(e) => setDispositionForm({ ...dispositionForm, disposition: e.target.value })}
                  className="gs-input"
                >
                  <option value="RESTOCKED">Restock into Inventory (Grade A)</option>
                  <option value="REFURBISH">Refurbishment & Re-packaging</option>
                  <option value="RETURN_TO_VENDOR">Return to Vendor (RTV)</option>
                  <option value="SCRAP_RECYCLE">Scrap & Environmentally Recycle</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Inspector Notes</label>
                <textarea
                  value={dispositionForm.inspection_notes}
                  onChange={(e) => setDispositionForm({ ...dispositionForm, inspection_notes: e.target.value })}
                  className="gs-input"
                  rows={3}
                  style={{ fontSize: '13px' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsDispositionModalOpen(false)} className="gs-btn gs-btn-outline">Cancel</button>
                <button type="submit" className="gs-btn gs-btn-primary">Confirm Disposition</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


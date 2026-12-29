import React, { useState, useEffect } from 'react';
import { fmsApi } from './fms_api';
import { FmsWorkOrder, FmsVehicle, FmsDepot } from './fms_types';
import {
  Wrench,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Search,
  Filter,
  DollarSign,
  UserCheck,
  Building2,
  Calendar,
  ShieldCheck
} from 'lucide-react';

export const FmsMaintenancePage: React.FC = () => {
  const [workOrders, setWorkOrders] = useState<FmsWorkOrder[]>([]);
  const [vehicles, setVehicles] = useState<FmsVehicle[]>([]);
  const [depots, setDepots] = useState<FmsDepot[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [releasingId, setReleasingId] = useState<number | null>(null);

  // New Work Order Form
  const [formData, setFormData] = useState({
    vehicle: 0,
    depot: 0,
    work_type: 'preventive',
    priority: 'medium',
    technician_name: '',
    description: '',
    estimated_downtime_hours: '4.00',
    estimated_cost: '450.00'
  });

  const fetchData = async () => {
    try {
      const [woList, vList, dList] = await Promise.all([
        fmsApi.getWorkOrders(),
        fmsApi.getVehicles(),
        fmsApi.getDepots()
      ]);
      setWorkOrders(woList);
      setVehicles(vList);
      setDepots(dList);
    } catch (err) {
      console.error('Error fetching maintenance work orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleReleaseToService = async (workOrderId: number) => {
    const approverName = window.prompt('Enter Workshop Master / QC Approver Name for Release-to-Service:', 'Chief Inspector QC');
    if (!approverName) return;

    setReleasingId(workOrderId);
    try {
      await fmsApi.releaseToService(workOrderId, approverName);
      await fetchData();
      alert('Vehicle successfully released back to active operational service!');
    } catch (err: any) {
      alert(`Release failed: ${err?.response?.data?.error || err.message}`);
    } finally {
      setReleasingId(null);
    }
  };

  const handleCreateWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.vehicle || !formData.description) {
      alert('Please select vehicle and specify work description.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Partial<FmsWorkOrder> = {
        vehicle: Number(formData.vehicle),
        depot: formData.depot ? Number(formData.depot) : undefined,
        work_type: formData.work_type,
        priority: formData.priority,
        technician_name: formData.technician_name || 'Workshop Master Tech',
        description: formData.description,
        estimated_downtime_hours: formData.estimated_downtime_hours,
        estimated_cost: formData.estimated_cost,
        status: 'open'
      };

      await fmsApi.createWorkOrder(payload);
      setCreateModalOpen(false);
      setFormData({
        vehicle: 0,
        depot: 0,
        work_type: 'preventive',
        priority: 'medium',
        technician_name: '',
        description: '',
        estimated_downtime_hours: '4.00',
        estimated_cost: '450.00'
      });
      await fetchData();
    } catch (err: any) {
      alert(`Failed to create work order: ${err?.response?.data?.error || err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredOrders = workOrders.filter(wo => {
    const matchesSearch =
      wo.order_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (wo.fleet_number && wo.fleet_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (wo.technician_name && wo.technician_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (wo.description && wo.description.toLowerCase().includes(searchQuery.toLowerCase()));
    if (!matchesSearch) return false;
    if (statusFilter !== 'all' && wo.status !== statusFilter) return false;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Maintenance Workshop & Work Orders
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Fleet Maintenance
            </span>
          </div>
        </div>

        <button
          onClick={() => setCreateModalOpen(true)}
          className="gs-btn gs-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Plus size={16} />
          Create Work Order
        </button>
      </div>

      {/* KPI Stats Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-blue-royal)' }}>
            <Wrench size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Open Work Orders</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{workOrders.filter(w => w.status === 'open' || w.status === 'in_progress').length} Orders</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)' }}>In Bay / Staged</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-warning)' }}>
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Estimated Downtime</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>
              {workOrders.filter(w => w.status !== 'released').reduce((acc, w) => acc + (parseFloat(w.estimated_downtime_hours) || 0), 0).toFixed(1)} hrs
            </div>
            <div style={{ fontSize: '11px', color: 'var(--gs-warning)' }}>Cumulative Workshop Time</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#F0FDFA', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-teal)' }}>
            <DollarSign size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Maintenance Budget</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>
              €{workOrders.reduce((acc, w) => acc + (parseFloat(w.estimated_cost) || 0), 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--gs-teal)' }}>Allocated Workshop Cost</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EBF7EE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-success)' }}>
            <ShieldCheck size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Released to Road</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{workOrders.filter(w => w.status === 'released').length} Released</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-success)' }}>QC Sign-off Complete</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="gs-card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '280px' }}>
          <div style={{ position: 'relative', width: '100%', maxWidth: '380px' }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--gs-text-secondary)' }} />
            <input
              type="text"
              className="gs-input"
              placeholder="Search by order #, vehicle, technician, task..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '34px', width: '100%' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {(['all', 'open', 'in_progress', 'completed', 'released'] as const).map(st => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`gs-btn ${statusFilter === st ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                {st.replace('_', ' ').toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Work Orders Table */}
      <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Order #</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Vehicle</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Type & Priority</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Description & Bay</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Downtime & Cost</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Status</th>
                <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                    No work orders found matching current filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map(order => (
                  <tr key={order.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px' }}>{order.order_number}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'Active'}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 600, fontSize: '13px' }}>{order.fleet_number || `Unit #${order.vehicle}`}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        {order.vehicle_plate || '—'}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
                          {order.work_type.toUpperCase()}
                        </span>
                        <span
                          className={`gs-badge ${
                            order.priority === 'critical'
                              ? 'gs-badge-danger'
                              : order.priority === 'high'
                              ? 'gs-badge-warning'
                              : 'gs-badge-info'
                          }`}
                          style={{ fontSize: '10px' }}
                        >
                          {order.priority.toUpperCase()}
                        </span>
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>
                        Tech: {order.technician_name}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px', maxWidth: '280px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {order.description}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        Depot: {order.depot_name || 'Central Workshop'}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 600 }}>€{Number(order.estimated_cost).toFixed(2)}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        Est: {order.estimated_downtime_hours}h
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <span
                        className={`gs-badge ${
                          order.status === 'released'
                            ? 'gs-badge-success'
                            : order.status === 'in_progress'
                            ? 'gs-badge-warning'
                            : order.status === 'completed'
                            ? 'gs-badge-teal'
                            : 'gs-badge-info'
                        }`}
                      >
                        {order.status.replace('_', ' ').toUpperCase()}
                      </span>
                      {order.release_approved_by && (
                        <div style={{ fontSize: '10px', color: 'var(--gs-success)', marginTop: '2px' }}>
                          By: {order.release_approved_by}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      {order.status !== 'released' ? (
                        <button
                          disabled={releasingId === order.id}
                          onClick={() => handleReleaseToService(order.id)}
                          className="gs-btn gs-btn-primary"
                          style={{ fontSize: '12px', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        >
                          <ShieldCheck size={13} />
                          {releasingId === order.id ? 'Releasing...' : 'QC Release'}
                        </button>
                      ) : (
                        <span style={{ fontSize: '12px', color: 'var(--gs-success)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <CheckCircle2 size={13} /> Released
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Work Order Modal */}
      {createModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '600px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Create Maintenance Work Order</h2>
              <button onClick={() => setCreateModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>

            <form onSubmit={handleCreateWorkOrder} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Vehicle *</label>
                  <select
                    className="gs-input"
                    value={formData.vehicle}
                    onChange={e => setFormData({ ...formData, vehicle: Number(e.target.value) })}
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
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Workshop Depot</label>
                  <select
                    className="gs-input"
                    value={formData.depot}
                    onChange={e => setFormData({ ...formData, depot: Number(e.target.value) })}
                  >
                    <option value={0}>Select Depot Workshop...</option>
                    {depots.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.city})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Work Order Type</label>
                  <select
                    className="gs-input"
                    value={formData.work_type}
                    onChange={e => setFormData({ ...formData, work_type: e.target.value })}
                  >
                    <option value="preventive">Preventive Maintenance (PM)</option>
                    <option value="corrective">Corrective Repair</option>
                    <option value="inspection">Statutory Inspection (TÜV/MOT)</option>
                    <option value="tire">Tire Replacement & Balancing</option>
                    <option value="emergency">Roadside Breakdown</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Priority Level</label>
                  <select
                    className="gs-input"
                    value={formData.priority}
                    onChange={e => setFormData({ ...formData, priority: e.target.value })}
                  >
                    <option value="low">Low (Routine)</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical (Safety Grounding)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Assigned Technician / Specialist</label>
                <input
                  type="text"
                  className="gs-input"
                  placeholder="e.g. Klaus Weber (Master Tech)"
                  value={formData.technician_name}
                  onChange={e => setFormData({ ...formData, technician_name: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Estimated Downtime (hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    className="gs-input"
                    value={formData.estimated_downtime_hours}
                    onChange={e => setFormData({ ...formData, estimated_downtime_hours: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Estimated Cost (€)</label>
                  <input
                    type="number"
                    step="1"
                    className="gs-input"
                    value={formData.estimated_cost}
                    onChange={e => setFormData({ ...formData, estimated_cost: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Task Scope & Checklist Notes *</label>
                <textarea
                  className="gs-input"
                  rows={3}
                  placeholder="e.g. 50,000km scheduled service: engine oil & filter replacement, air brake pressure test, disc rotor inspection."
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="gs-btn gs-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="gs-btn gs-btn-primary"
                >
                  {submitting ? 'Creating Work Order...' : 'Create Work Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

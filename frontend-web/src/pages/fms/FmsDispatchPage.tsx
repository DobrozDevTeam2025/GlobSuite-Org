import React, { useState, useEffect } from 'react';
import { fmsApi } from './fms_api';
import { FmsTrip, FmsVehicle, FmsDriver, FmsTrailer } from './fms_types';
import {
  Send,
  Truck,
  UserCheck,
  MapPin,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  ArrowRight,
  Filter,
  Layers,
  FileText
} from 'lucide-react';

export const FmsDispatchPage: React.FC = () => {
  const [trips, setTrips] = useState<FmsTrip[]>([]);
  const [vehicles, setVehicles] = useState<FmsVehicle[]>([]);
  const [drivers, setDrivers] = useState<FmsDriver[]>([]);
  const [trailers, setTrailers] = useState<FmsTrailer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [dispatchingId, setDispatchingId] = useState<number | null>(null);

  // New Trip Form
  const [formData, setFormData] = useState({
    vehicle: 0,
    driver: 0,
    trailer: 0,
    route_name: '',
    tms_reference: '',
    origin_city: '',
    destination_city: '',
    planned_departure: '',
    planned_arrival: '',
    total_distance_km: '',
    cargo_description: '',
    cargo_weight_kg: ''
  });

  const fetchData = async () => {
    try {
      const [tList, vList, dList, trList] = await Promise.all([
        fmsApi.getTrips(),
        fmsApi.getVehicles(),
        fmsApi.getDrivers(),
        fmsApi.getTrailers()
      ]);
      setTrips(tList);
      setVehicles(vList);
      setDrivers(dList);
      setTrailers(trList);
    } catch (err) {
      console.error('Error loading trips data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDispatchTrip = async (tripId: number) => {
    if (!window.confirm('Confirm release and dispatch of this linehaul transport trip?')) return;
    setDispatchingId(tripId);
    try {
      await fmsApi.dispatchTrip(tripId);
      await fetchData();
      alert('Trip successfully dispatched! Vehicle status updated to ON ROAD.');
    } catch (err: any) {
      alert(`Dispatch failed: ${err?.response?.data?.error || err.message}`);
    } finally {
      setDispatchingId(null);
    }
  };

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.vehicle || !formData.driver || !formData.origin_city || !formData.destination_city) {
      alert('Please fill in vehicle, driver, origin, and destination.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Partial<FmsTrip> = {
        vehicle: Number(formData.vehicle),
        driver: Number(formData.driver),
        trailer: formData.trailer ? Number(formData.trailer) : undefined,
        route_name: formData.route_name || `${formData.origin_city} to ${formData.destination_city}`,
        tms_reference: formData.tms_reference,
        origin_city: formData.origin_city,
        destination_city: formData.destination_city,
        planned_departure: formData.planned_departure || new Date().toISOString(),
        planned_arrival: formData.planned_arrival || new Date(Date.now() + 86400000).toISOString(),
        total_distance_km: formData.total_distance_km || '550.00',
        cargo_description: formData.cargo_description || 'General Palletized Freight',
        cargo_weight_kg: formData.cargo_weight_kg || '18500.00',
        status: 'planned'
      };

      await fmsApi.createTrip(payload);
      setCreateModalOpen(false);
      setFormData({
        vehicle: 0,
        driver: 0,
        trailer: 0,
        route_name: '',
        tms_reference: '',
        origin_city: '',
        destination_city: '',
        planned_departure: '',
        planned_arrival: '',
        total_distance_km: '',
        cargo_description: '',
        cargo_weight_kg: ''
      });
      await fetchData();
    } catch (err: any) {
      alert(`Failed to create trip: ${err?.response?.data?.error || err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTrips = trips.filter(t => {
    const matchesSearch =
      t.trip_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.route_name && t.route_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.fleet_number && t.fleet_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.driver_name && t.driver_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.tms_reference && t.tms_reference.toLowerCase().includes(searchQuery.toLowerCase()));
    if (!matchesSearch) return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Transport Trips & Linehaul Dispatch Board
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              TMS Coordination
            </span>
          </div>
        </div>

        <button
          onClick={() => setCreateModalOpen(true)}
          className="gs-btn gs-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Plus size={16} />
          Create Transport Trip
        </button>
      </div>

      {/* KPI Stats Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-blue-royal)' }}>
            <Calendar size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Total Planned</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{trips.filter(t => t.status === 'planned').length} Trips</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)' }}>Awaiting Departure</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EBF7EE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-success)' }}>
            <Send size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Active In-Transit</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{trips.filter(t => t.status === 'dispatched' || t.status === 'in_transit').length} Trips</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-teal)' }}>Live GPS Monitored</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#F0FDFA', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-teal)' }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Completed Trips</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{trips.filter(t => t.status === 'completed').length} Trips</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-success)' }}>ePOD Reconciled</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-warning)' }}>
            <Truck size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Fleet Readied</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{vehicles.filter(v => v.status === 'available' && !v.is_grounded).length} Ready</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Available For Pairing</div>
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
              placeholder="Search by trip #, TMS ref, route, vehicle, driver..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '34px', width: '100%' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {(['all', 'planned', 'dispatched', 'in_transit', 'completed'] as const).map(st => (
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

      {/* Trips Table */}
      <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Trip Reference</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Route & Corridor</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Vehicle & Trailer</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Driver Assigned</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Cargo & Weight</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Status</th>
                <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTrips.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                    No transport trips match current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTrips.map(trip => (
                  <tr key={trip.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px' }}>{trip.trip_number}</div>
                      {trip.tms_reference && (
                        <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <FileText size={11} /> {trip.tms_reference}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '13px' }}>
                        <span>{trip.origin_city}</span>
                        <ArrowRight size={13} color="var(--gs-text-secondary)" />
                        <span>{trip.destination_city}</span>
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        {trip.total_distance_km} km • {trip.route_name}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 600, fontSize: '13px' }}>{trip.fleet_number || `Vehicle #${trip.vehicle}`}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        {trip.vehicle_plate || '—'} {trip.trailer_number ? `| Tr: ${trip.trailer_number}` : ''}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 600, fontSize: '13px' }}>{trip.driver_name || `Driver #${trip.driver}`}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Class CE Qualified</div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontSize: '12px' }}>{trip.cargo_description || 'General Cargo'}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        {Number(trip.cargo_weight_kg).toLocaleString()} kg
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <span
                        className={`gs-badge ${
                          trip.status === 'completed'
                            ? 'gs-badge-success'
                            : trip.status === 'in_transit' || trip.status === 'dispatched'
                            ? 'gs-badge-info'
                            : trip.status === 'cancelled'
                            ? 'gs-badge-danger'
                            : 'gs-badge-warning'
                        }`}
                      >
                        {trip.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>

                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      {trip.status === 'planned' ? (
                        <button
                          disabled={dispatchingId === trip.id}
                          onClick={() => handleDispatchTrip(trip.id)}
                          className="gs-btn gs-btn-primary"
                          style={{ fontSize: '12px', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        >
                          <Send size={13} />
                          {dispatchingId === trip.id ? 'Dispatching...' : 'Dispatch'}
                        </button>
                      ) : (
                        <span style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                          {trip.status === 'completed' ? 'Reconciled' : 'Active On Road'}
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

      {/* Create Trip Modal */}
      {createModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '640px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Create New Transport Trip</h2>
              <button onClick={() => setCreateModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>

            <form onSubmit={handleCreateTrip} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Vehicle *</label>
                  <select
                    className="gs-input"
                    value={formData.vehicle}
                    onChange={e => setFormData({ ...formData, vehicle: Number(e.target.value) })}
                    required
                  >
                    <option value={0}>Select Available Vehicle...</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id} disabled={v.is_grounded}>
                        {v.fleet_number} - {v.plate_number} ({v.make}) {v.is_grounded ? '[GROUNDED]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Assigned Driver *</label>
                  <select
                    className="gs-input"
                    value={formData.driver}
                    onChange={e => setFormData({ ...formData, driver: Number(e.target.value) })}
                    required
                  >
                    <option value={0}>Select Driver...</option>
                    {drivers.map(d => (
                      <option key={d.id} value={d.id} disabled={d.is_blocked}>
                        {d.full_name} ({d.driver_code}) - {d.licence_class} {d.is_blocked ? '[BLOCKED]' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Trailer (Optional)</label>
                  <select
                    className="gs-input"
                    value={formData.trailer}
                    onChange={e => setFormData({ ...formData, trailer: Number(e.target.value) })}
                  >
                    <option value={0}>No Trailer / Rigid Vehicle</option>
                    {trailers.map(tr => (
                      <option key={tr.id} value={tr.id}>
                        {tr.trailer_number} ({tr.trailer_type}) - {tr.plate_number}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>TMS Reference Code</label>
                  <input
                    type="text"
                    className="gs-input"
                    placeholder="e.g. TMS-EU-9821"
                    value={formData.tms_reference}
                    onChange={e => setFormData({ ...formData, tms_reference: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Origin Hub / City *</label>
                  <input
                    type="text"
                    className="gs-input"
                    placeholder="e.g. Frankfurt Depot"
                    value={formData.origin_city}
                    onChange={e => setFormData({ ...formData, origin_city: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Destination Hub / City *</label>
                  <input
                    type="text"
                    className="gs-input"
                    placeholder="e.g. Rotterdam Hub"
                    value={formData.destination_city}
                    onChange={e => setFormData({ ...formData, destination_city: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Estimated Distance (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="gs-input"
                    placeholder="e.g. 450"
                    value={formData.total_distance_km}
                    onChange={e => setFormData({ ...formData, total_distance_km: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Cargo Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="gs-input"
                    placeholder="e.g. 18500"
                    value={formData.cargo_weight_kg}
                    onChange={e => setFormData({ ...formData, cargo_weight_kg: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Cargo Description</label>
                <input
                  type="text"
                  className="gs-input"
                  placeholder="e.g. Automotive components on Euro pallets"
                  value={formData.cargo_description}
                  onChange={e => setFormData({ ...formData, cargo_description: e.target.value })}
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
                  {submitting ? 'Creating Trip...' : 'Create Trip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

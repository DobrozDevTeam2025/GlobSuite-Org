import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Navigation,
  Truck,
  UserCheck,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  Layers,
  Calendar,
  MapPin,
  RefreshCw
} from 'lucide-react';
import { tmsApi } from './tms_api';
import { TmsShipmentListItem, TmsCarrier, TmsVehicle, TmsDriver } from './tms_types';

export const TmsPlanningBoardPage: React.FC = () => {
  const navigate = useNavigate();
  const [unplannedShipments, setUnplannedShipments] = useState<TmsShipmentListItem[]>([]);
  const [carriers, setCarriers] = useState<TmsCarrier[]>([]);
  const [vehicles, setVehicles] = useState<TmsVehicle[]>([]);
  const [drivers, setDrivers] = useState<TmsDriver[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected for quick allocation
  const [selectedShipmentId, setSelectedShipmentId] = useState<number | null>(null);
  const [targetCarrierId, setTargetCarrierId] = useState<string>('');
  const [targetVehicleId, setTargetVehicleId] = useState<string>('');
  const [targetDriverId, setTargetDriverId] = useState<string>('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [shps, c, v, d] = await Promise.all([
        tmsApi.getShipments({ status: 'SHIPMENT_CREATED' }),
        tmsApi.getCarriers(),
        tmsApi.getVehicles(),
        tmsApi.getDrivers()
      ]);
      setUnplannedShipments(shps);
      setCarriers(c);
      setVehicles(v);
      setDrivers(d);
      if (c.length > 0) setTargetCarrierId(c[0].id.toString());
      if (v.length > 0) setTargetVehicleId(v[0].id.toString());
      if (d.length > 0) setTargetDriverId(d[0].id.toString());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAllocate = async (shpId: number) => {
    if (!targetCarrierId) {
      alert('Please select a carrier first');
      return;
    }
    try {
      await tmsApi.allocateTransport(shpId, {
        carrier_id: parseInt(targetCarrierId),
        vehicle_id: targetVehicleId ? parseInt(targetVehicleId) : undefined,
        driver_id: targetDriverId ? parseInt(targetDriverId) : undefined
      });
      alert('Transport planned & carrier allocated successfully!');
      loadData();
    } catch (err) {
      alert('Failed to allocate transport');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--gs-text-primary)' }}>
            Transport & Route Planning Board
          </h1>
        </div>
        <button onClick={loadData} className="gs-btn-secondary">
          <RefreshCw size={15} />
          <span>Refresh Asset Status</span>
        </button>
      </div>

      {/* Asset Status Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', borderLeft: '4px solid #2563EB' }}>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>UNALLOCATED LOADS</div>
          <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#2563EB' }}>
            {unplannedShipments.length}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>Awaiting Carrier & Route Match</div>
        </div>

        <div className="gs-card" style={{ padding: '16px', borderLeft: '4px solid #0F9D8A' }}>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>ACTIVE CARRIERS</div>
          <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#0F9D8A' }}>
            {carriers.length}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>Road, Maritime & Air Hauliers</div>
        </div>

        <div className="gs-card" style={{ padding: '16px', borderLeft: '4px solid #16803C' }}>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>AVAILABLE VEHICLES</div>
          <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#16803C' }}>
            {vehicles.filter(v => v.status === 'AVAILABLE').length} / {vehicles.length}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>Ready for Dispatch</div>
        </div>

        <div className="gs-card" style={{ padding: '16px', borderLeft: '4px solid #1D70B8' }}>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>DRIVERS ON DUTY</div>
          <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px', color: '#1D70B8' }}>
            {drivers.filter(d => d.status === 'AVAILABLE').length} / {drivers.length}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>Certified Commercial CE Drivers</div>
        </div>
      </div>

      {/* Main Planning Split View */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' }}>
        {/* Left Column: Unplanned Jobs */}
        <div className="gs-card" style={{ padding: '20px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={18} color="#2563EB" />
            Unassigned Freight Demands ({unplannedShipments.length})
          </h2>

          {unplannedShipments.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)', fontSize: '13px' }}>
              All shipments are planned and dispatched! Create a new booking to schedule more transport.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {unplannedShipments.map((shp) => (
                <div
                  key={shp.id}
                  style={{
                    padding: '14px',
                    borderRadius: '8px',
                    border: '1px solid var(--gs-border)',
                    backgroundColor: 'var(--gs-bg)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 800, color: '#2563EB' }}>{shp.shipment_number}</span>
                    <span style={{
                      padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700,
                      backgroundColor: 'rgba(37, 99, 235, 0.1)', color: '#2563EB'
                    }}>
                      {shp.transport_mode}
                    </span>
                  </div>

                  <div style={{ fontSize: '13px', fontWeight: 600 }}>
                    {shp.origin_hub} → {shp.destination_hub}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                    Customer: {shp.customer_name} • {shp.gross_weight_kg} kg • {shp.package_count} pkgs
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
                    <button
                      onClick={() => handleAllocate(shp.id)}
                      className="gs-btn-primary"
                      style={{ fontSize: '12px', padding: '6px 12px' }}
                    >
                      Assign Selected Carrier & Dispatch <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Active Fleet & Resource Selector */}
        <div className="gs-card" style={{ padding: '20px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Truck size={18} color="#0F9D8A" />
            Active Asset Allocation Controls
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                1. Target Haulage / Shipping Carrier
              </label>
              <select
                className="gs-input"
                value={targetCarrierId}
                onChange={(e) => setTargetCarrierId(e.target.value)}
              >
                {carriers.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.carrier_type}) - Rating: {c.rating}★</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                2. Allocated Fleet Vehicle
              </label>
              <select
                className="gs-input"
                value={targetVehicleId}
                onChange={(e) => setTargetVehicleId(e.target.value)}
              >
                <option value="">-- No Vehicle (Third-party Linehaul) --</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.plate_number} • {v.vehicle_type} • Status: {v.status} ({v.current_location})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                3. Assigned Certified Driver
              </label>
              <select
                className="gs-input"
                value={targetDriverId}
                onChange={(e) => setTargetDriverId(e.target.value)}
              >
                <option value="">-- No Driver (Carrier Managed) --</option>
                {drivers.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.full_name} ({d.driver_code}) • Status: {d.status} • Lic: {d.license_number}
                  </option>
                ))}
              </select>
            </div>

            <div style={{
              padding: '16px',
              borderRadius: '8px',
              backgroundColor: 'rgba(37, 99, 235, 0.05)',
              border: '1px solid rgba(37, 99, 235, 0.15)',
              fontSize: '13px',
              color: 'var(--gs-text-primary)'
            }}>
              <strong>Automated Multi-Leg Dispatch Engine:</strong>
              <p style={{ marginTop: '4px', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                Upon allocation, GlobSuite automatically calculates the First-Mile Pickup Haul, Linehaul Carriage and Final-Mile Delivery legs, creating real-time tracking checkpoints.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


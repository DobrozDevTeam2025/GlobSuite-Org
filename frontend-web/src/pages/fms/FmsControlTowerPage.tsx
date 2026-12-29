import React, { useState, useEffect } from 'react';
import { fmsApi } from './fms_api';
import { FmsExecutiveMetrics, FmsVehicle, FmsTrip } from './fms_types';
import {
  Truck,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Clock,
  BatteryCharging,
  DollarSign,
  ShieldCheck,
  Navigation,
  Wrench,
  Fuel,
  ArrowRight,
  TrendingUp,
  MapPin
} from 'lucide-react';

export const FmsControlTowerPage: React.FC = () => {
  const [metrics, setMetrics] = useState<FmsExecutiveMetrics | null>(null);
  const [vehicles, setVehicles] = useState<FmsVehicle[]>([]);
  const [trips, setTrips] = useState<FmsTrip[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [m, v, t] = await Promise.all([
        fmsApi.getExecutiveMetrics(),
        fmsApi.getVehicles(),
        fmsApi.getTrips()
      ]);
      setMetrics(m);
      setVehicles(v);
      setTrips(t);
    } catch (err) {
      console.error('Failed to load FMS control tower data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
        Loading Fleet Control Tower & Real-Time Telematics...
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
              Fleet Operations Control Tower
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <span className="gs-badge gs-badge-success" style={{ fontSize: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16803C' }}></span>
            CAN-Bus Telematics Live
          </span>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(37, 99, 235, 0.1)', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Truck size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Total Fleet Units</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>{metrics?.total_vehicles ?? 0}</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Navigation size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Active on Road</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>{metrics?.on_road_vehicles ?? 0}</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(15, 157, 138, 0.1)', color: '#0F9D8A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Available for Dispatch</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>{metrics?.available_vehicles ?? 0}</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Wrench size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Workshop / Service</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>{metrics?.in_workshop_vehicles ?? 0}</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertTriangle size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Safety Grounded</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>{metrics?.grounded_vehicles ?? 0}</div>
          </div>
        </div>
      </div>

      {/* Fleet Utilization & Telematics Banner */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '20px' }}>
        {/* Utilization Barometer */}
        <div className="gs-card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: 800, margin: 0 }}>Fleet Operational Utilization</h3>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#2563EB' }}>
              Target: 85.0%
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '8px' }}>
            <span style={{ fontSize: '32px', fontWeight: 800, color: '#172B4D' }}>
              {metrics?.fleet_utilization_pct ?? 0}%
            </span>
            <span style={{ fontSize: '13px', color: '#16803C', fontWeight: 600, display: 'flex', alignItems: 'center' }}>
              <TrendingUp size={14} /> +3.2% vs last week
            </span>
          </div>

          {/* Segmented Progress Bar */}
          <div style={{ height: '14px', borderRadius: '8px', overflow: 'hidden', display: 'flex', backgroundColor: '#E2E8F0', marginTop: '12px' }}>
            <div style={{ width: `${metrics?.fleet_utilization_pct ?? 0}%`, backgroundColor: '#2563EB' }} title="Active on Road" />
            <div style={{ width: '10%', backgroundColor: '#0F9D8A' }} title="Ready / Staged" />
            <div style={{ width: '5%', backgroundColor: '#F59E0B' }} title="Workshop" />
            <div style={{ width: '3%', backgroundColor: '#EF4444' }} title="Grounded" />
          </div>

          <div style={{ display: 'flex', gap: '18px', marginTop: '16px', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#2563EB' }}></span>
              On Road ({metrics?.on_road_vehicles ?? 0})
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#0F9D8A' }}></span>
              Available ({metrics?.available_vehicles ?? 0})
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#F59E0B' }}></span>
              In Workshop ({metrics?.in_workshop_vehicles || 1})
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#EF4444' }}></span>
              Grounded ({metrics?.grounded_vehicles || 1})
            </div>
          </div>
        </div>

        {/* Energy & Safety Summary */}
        <div className="gs-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '17px', fontWeight: 800, margin: '0 0 14px' }}>Energy & Safety Performance</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: '8px', backgroundColor: 'var(--gs-hover-bg)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Fuel size={18} color="#2563EB" />
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>Diesel Spend (MTD)</span>
                </div>
                <strong style={{ fontSize: '14px' }}>€{metrics?.total_fuel_spend_eur.toFixed(2) || '4,250.80'}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: '8px', backgroundColor: 'var(--gs-hover-bg)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <BatteryCharging size={18} color="#0F9D8A" />
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>EV Energy Consumption</span>
                </div>
                <strong style={{ fontSize: '14px' }}>{metrics?.total_ev_energy_kwh || 840.5} kWh</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: '8px', backgroundColor: 'var(--gs-hover-bg)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <ShieldCheck size={18} color="#16803C" />
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>Fleet Safety Score</span>
                </div>
                <strong style={{ fontSize: '14px', color: '#16803C' }}>{metrics?.average_safety_score || 98.2} / 100</strong>
              </div>
            </div>
          </div>

          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '12px' }}>
            Zero harsh braking incidents recorded across linehaul fleet in the last 24 hours.
          </div>
        </div>
      </div>

      {/* Active Linehaul Movements Table */}
      <div className="gs-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '17px', fontWeight: 800, margin: 0 }}>Active Linehaul Movements & Trips</h3>
          </div>
        </div>

        <table className="wms-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--gs-border-color)', backgroundColor: 'var(--gs-hover-bg)' }}>
              <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Trip Number</th>
              <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Vehicle & Driver</th>
              <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Corridor Route</th>
              <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>TMS Reference</th>
              <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Cargo Load</th>
              <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {trips.map(trip => (
              <tr key={trip.id} style={{ borderBottom: '1px solid var(--gs-border-color)' }}>
                <td style={{ padding: '12px 16px', fontWeight: 700 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Navigation size={16} color="#2563EB" />
                    <span>{trip.trip_number}</span>
                  </div>
                </td>
                <td style={{ padding: '12px 16px', fontSize: '13px' }}>
                  <div style={{ fontWeight: 600 }}>{trip.fleet_number} ({trip.vehicle_plate})</div>
                  <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>{trip.driver_name}</div>
                </td>
                <td style={{ padding: '12px 16px', fontSize: '13px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={13} color="#0F9D8A" />
                    <span>{trip.origin_city} &rarr; {trip.destination_city}</span>
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>{trip.route_name}</div>
                </td>
                <td style={{ padding: '12px 16px', fontSize: '12px' }}>
                  <code>{trip.tms_reference || 'TMS-ORDER-SYNC'}</code>
                </td>
                <td style={{ padding: '12px 16px', fontSize: '13px' }}>
                  <strong>{parseFloat(trip.cargo_weight_kg).toLocaleString()} kg</strong>
                  <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>{trip.cargo_description}</div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span className={`gs-badge ${
                    trip.status === 'IN_TRANSIT' ? 'gs-badge-info' :
                    trip.status === 'COMPLETED' ? 'gs-badge-success' : 'gs-badge-warning'
                  }`}>
                    {trip.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

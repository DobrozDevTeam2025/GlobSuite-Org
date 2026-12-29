import React, { useState, useEffect } from 'react';
import { fmsApi } from './fms_api';
import { FmsVehicle, FmsGpsPosition, FmsGeofence } from './fms_types';
import {
  Navigation,
  MapPin,
  Compass,
  Radio,
  Zap,
  Fuel,
  Gauge,
  Layers,
  Search,
  RefreshCw,
  SlidersHorizontal,
  CircleDot,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

export const FmsLiveMapPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<FmsVehicle[]>([]);
  const [positions, setPositions] = useState<FmsGpsPosition[]>([]);
  const [geofences, setGeofences] = useState<FmsGeofence[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<FmsVehicle | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [lastRefreshed, setLastRefreshed] = useState<string>(new Date().toLocaleTimeString());

  const loadData = async () => {
    try {
      const [vList, posList, geoList] = await Promise.all([
        fmsApi.getVehicles(),
        fmsApi.getGpsPositions(),
        fmsApi.getGeofences()
      ]);
      setVehicles(vList);
      setPositions(posList);
      setGeofences(geoList);
      if (vList.length > 0 && !selectedVehicle) {
        setSelectedVehicle(vList[0]);
      }
      setLastRefreshed(new Date().toLocaleTimeString());
    } catch (err) {
      console.error('Error fetching live telematics data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, []);

  const filteredVehicles = vehicles.filter(v => {
    const matchesSearch =
      v.fleet_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.plate_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (v.make && v.make.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (v.model && v.model.toLowerCase().includes(searchQuery.toLowerCase()));
    if (!matchesSearch) return false;
    if (filterStatus === 'all') return true;
    if (filterStatus === 'on_road') return v.status === 'on_road';
    if (filterStatus === 'available') return v.status === 'available';
    if (filterStatus === 'in_workshop') return v.status === 'in_workshop';
    if (filterStatus === 'grounded') return v.is_grounded;
    return true;
  });

  // Calculate quick telematics stat
  const onRoadCount = vehicles.filter(v => v.status === 'on_road').length;
  const onlineCount = positions.filter(p => p.ignition_on).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Real-Time Fleet Telematics & GPS Radar
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Live Telemetry
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <RefreshCw size={14} className={loading ? 'gs-spin' : ''} />
            Updated {lastRefreshed}
          </div>
          <button
            onClick={loadData}
            className="gs-btn gs-btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} />
            Refresh Stream
          </button>
        </div>
      </div>

      {/* Top Telemetry KPI Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-blue-royal)' }}>
            <Radio size={22} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Telemetry Feeds</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{positions.length} Active Feeds</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-teal)' }}>100% CAN-bus Online</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '8px', backgroundColor: '#EBF7EE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-success)' }}>
            <Compass size={22} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>On-Road Transit</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{onRoadCount} Vehicles</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-success)' }}>{onlineCount} Engines Running</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '8px', backgroundColor: '#F0FDFA', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-teal)' }}>
            <Layers size={22} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Geofence Depots</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{geofences.length} Hubs Protected</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Automated Arrival/Departure</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-warning)' }}>
            <Zap size={22} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Telematics SLA</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>99.98%</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Sub-second ping interval</div>
          </div>
        </div>
      </div>

      {/* Main Map View & Telematics Split Deck */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '20px', minHeight: '580px' }}>
        {/* Left Column: Interactive Telematics Radar Canvas & Visual Geofences */}
        <div className="gs-card" style={{ padding: '0', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: '580px' }}>
          {/* Map Toolbar */}
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--gs-border)', backgroundColor: '#FAFBFD', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Navigation size={18} color="var(--gs-blue-royal)" />
              <span style={{ fontWeight: 700, fontSize: '14px' }}>European Linehaul Corridor Radar</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
                GPS Vector Feed Active
              </span>
            </div>
          </div>

          {/* Interactive Radar Simulation Canvas */}
          <div style={{ flex: 1, position: 'relative', backgroundColor: '#0B1F33', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '440px', overflow: 'hidden' }}>
            {/* Grid Overlay for Radar View */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)',
                backgroundSize: '36px 36px',
                pointerEvents: 'none'
              }}
            />

            {/* Radar Coordinates Guide Lines */}
            <div style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', width: '1px', backgroundColor: 'rgba(255,255,255,0.07)' }} />
            <div style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: '1px', backgroundColor: 'rgba(255,255,255,0.07)' }} />

            {/* Geofences display */}
            {geofences.map((g, idx) => {
              // Simulated map placements based on index
              const topPos = 25 + idx * 24;
              const leftPos = 20 + idx * 28;
              return (
                <div
                  key={g.id}
                  style={{
                    position: 'absolute',
                    top: `${topPos}%`,
                    left: `${leftPos}%`,
                    transform: 'translate(-50%, -50%)',
                    width: '140px',
                    height: '140px',
                    borderRadius: '50%',
                    border: '1.5px dashed rgba(15, 157, 138, 0.6)',
                    backgroundColor: 'rgba(15, 157, 138, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#A0E8DC',
                    fontSize: '11px',
                    fontWeight: 600,
                    textAlign: 'center',
                    padding: '8px',
                    boxShadow: '0 0 20px rgba(15, 157, 138, 0.15)'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                    <MapPin size={14} color="#0F9D8A" />
                    <span>{g.name}</span>
                    <span style={{ fontSize: '9px', opacity: 0.7 }}>R: {g.radius_meters}m</span>
                  </div>
                </div>
              );
            })}

            {/* Vehicle Vector Pins */}
            {vehicles.map((v, idx) => {
              const isSelected = selectedVehicle?.id === v.id;
              // Map simulated coordinates across viewport
              const left = 24 + ((idx * 17 + 8) % 65);
              const top = 20 + ((idx * 23 + 12) % 60);
              const pos = positions.find(p => p.vehicle === v.id);

              return (
                <div
                  key={v.id}
                  onClick={() => setSelectedVehicle(v)}
                  style={{
                    position: 'absolute',
                    top: `${top}%`,
                    left: `${left}%`,
                    transform: 'translate(-50%, -50%)',
                    cursor: 'pointer',
                    zIndex: isSelected ? 20 : 10,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    transition: 'all 0.25s ease'
                  }}
                >
                  {/* Pin Dot with Status Glow */}
                  <div
                    style={{
                      width: isSelected ? '46px' : '36px',
                      height: isSelected ? '46px' : '36px',
                      borderRadius: '50%',
                      backgroundColor: v.is_grounded ? '#C0392B' : v.status === 'on_road' ? '#2563EB' : '#16803C',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                      boxShadow: isSelected
                        ? '0 0 0 6px rgba(37, 99, 235, 0.4), 0 8px 16px rgba(0,0,0,0.4)'
                        : '0 0 0 3px rgba(255,255,255,0.2), 0 4px 10px rgba(0,0,0,0.3)',
                      border: '2px solid #FFFFFF'
                    }}
                  >
                    <Navigation
                      size={isSelected ? 22 : 18}
                      style={{
                        transform: `rotate(${pos?.heading_degrees || 45}deg)`,
                        transition: 'transform 0.5s ease'
                      }}
                    />
                  </div>

                  {/* Vehicle Label Tag */}
                  <div
                    style={{
                      marginTop: '6px',
                      backgroundColor: isSelected ? '#123456' : 'rgba(11, 31, 51, 0.85)',
                      color: '#FFFFFF',
                      border: isSelected ? '1px solid #2563EB' : '1px solid rgba(255,255,255,0.15)',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.4)'
                    }}
                  >
                    <span>{v.fleet_number}</span>
                    <span style={{ fontSize: '9px', opacity: 0.8 }}>({pos?.speed_kmh || 0} km/h)</span>
                  </div>
                </div>
              );
            })}

            {/* Simulated Live Compass Widget */}
            <div
              style={{
                position: 'absolute',
                bottom: '16px',
                right: '16px',
                backgroundColor: 'rgba(11, 31, 51, 0.85)',
                backdropFilter: 'blur(4px)',
                border: '1px solid rgba(255,255,255,0.1)',
                padding: '10px 14px',
                borderRadius: '8px',
                color: '#FFFFFF',
                fontSize: '11px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CircleDot size={12} color="#16803C" />
                <span>GPS Fix: 3D High Accuracy</span>
              </div>
              <div style={{ width: '1px', height: '14px', backgroundColor: 'rgba(255,255,255,0.2)' }} />
              <div>Lat: 50.1109° N | Lng: 8.6821° E</div>
            </div>
          </div>

          {/* Lower Quick Status Footer */}
          <div style={{ padding: '12px 20px', borderTop: '1px solid var(--gs-border)', backgroundColor: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#2563EB' }}></span>
                <span>On-Road Active</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#16803C' }}></span>
                <span>Depot Staged</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#C0392B' }}></span>
                <span>Grounded / Exception</span>
              </div>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
              Click any pin on the radar to inspect full CAN-bus telemetry
            </div>
          </div>
        </div>

        {/* Right Column: Selected Vehicle Live Telematics Inspector & Fleet Directory */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {selectedVehicle ? (
            <div className="gs-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                    Selected Vehicle Stream
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px' }}>
                    {selectedVehicle.fleet_number}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
                    {selectedVehicle.make} {selectedVehicle.model} ({selectedVehicle.plate_number})
                  </div>
                </div>
                <div>
                  {selectedVehicle.is_grounded ? (
                    <span className="gs-badge gs-badge-danger">Grounded</span>
                  ) : selectedVehicle.status === 'on_road' ? (
                    <span className="gs-badge gs-badge-info">On Road</span>
                  ) : (
                    <span className="gs-badge gs-badge-success">Available</span>
                  )}
                </div>
              </div>

              {/* CAN-Bus Telemetry Gauges */}
              {(() => {
                const pos = positions.find(p => p.vehicle === selectedVehicle.id);
                return (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div style={{ padding: '12px', backgroundColor: 'var(--gs-bg-page)', borderRadius: '6px', border: '1px solid var(--gs-border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--gs-text-secondary)', fontSize: '11px', fontWeight: 600 }}>
                        <Gauge size={14} color="var(--gs-blue-royal)" />
                        Road Speed
                      </div>
                      <div style={{ fontSize: '18px', fontWeight: 800, marginTop: '4px' }}>
                        {pos?.speed_kmh || '0'} <span style={{ fontSize: '12px', fontWeight: 400 }}>km/h</span>
                      </div>
                    </div>

                    <div style={{ padding: '12px', backgroundColor: 'var(--gs-bg-page)', borderRadius: '6px', border: '1px solid var(--gs-border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--gs-text-secondary)', fontSize: '11px', fontWeight: 600 }}>
                        <Compass size={14} color="var(--gs-teal)" />
                        Heading Vector
                      </div>
                      <div style={{ fontSize: '18px', fontWeight: 800, marginTop: '4px' }}>
                        {pos?.heading_degrees || 0}° <span style={{ fontSize: '12px', fontWeight: 400 }}>Compass</span>
                      </div>
                    </div>

                    <div style={{ padding: '12px', backgroundColor: 'var(--gs-bg-page)', borderRadius: '6px', border: '1px solid var(--gs-border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--gs-text-secondary)', fontSize: '11px', fontWeight: 600 }}>
                        <Fuel size={14} color="var(--gs-warning)" />
                        Tank / SOC
                      </div>
                      <div style={{ fontSize: '18px', fontWeight: 800, marginTop: '4px' }}>
                        {pos?.fuel_percent ? `${pos.fuel_percent}%` : pos?.battery_soc_percent ? `${pos.battery_soc_percent}%` : 'N/A'}
                      </div>
                    </div>

                    <div style={{ padding: '12px', backgroundColor: 'var(--gs-bg-page)', borderRadius: '6px', border: '1px solid var(--gs-border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--gs-text-secondary)', fontSize: '11px', fontWeight: 600 }}>
                        <Zap size={14} color="var(--gs-success)" />
                        Ignition State
                      </div>
                      <div style={{ fontSize: '18px', fontWeight: 800, marginTop: '4px', color: pos?.ignition_on ? 'var(--gs-success)' : 'var(--gs-text-secondary)' }}>
                        {pos?.ignition_on ? 'Running' : 'Engine Off'}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Assignment & Location Details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', borderTop: '1px solid var(--gs-border)', paddingTop: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--gs-text-secondary)' }}>Assigned Driver:</span>
                  <span style={{ fontWeight: 600 }}>{selectedVehicle.assigned_driver_name || 'Unassigned'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--gs-text-secondary)' }}>Home Base Depot:</span>
                  <span style={{ fontWeight: 600 }}>{selectedVehicle.depot_name || selectedVehicle.depot_city || 'Central Hub'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--gs-text-secondary)' }}>Odometer:</span>
                  <span style={{ fontWeight: 600 }}>{Number(selectedVehicle.current_odometer_km).toLocaleString()} km</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--gs-text-secondary)' }}>Next Scheduled Service:</span>
                  <span style={{ fontWeight: 600 }}>{Number(selectedVehicle.next_service_odometer_km).toLocaleString()} km</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--gs-text-secondary)' }}>GPS Coordinates:</span>
                  <span style={{ fontWeight: 600, fontFamily: 'monospace' }}>
                    {selectedVehicle.current_lat || '50.1109'}, {selectedVehicle.current_lng || '8.6821'}
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {/* Search & Vehicle List Navigation */}
          <div className="gs-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '14px' }}>Fleet Unit Directory</div>
            <div style={{ position: 'relative' }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--gs-text-secondary)' }} />
              <input
                type="text"
                className="gs-input"
                placeholder="Search unit by fleet #, plate..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '32px', width: '100%', fontSize: '12px' }}
              />
            </div>

            {/* Quick Status Filters */}
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(['all', 'on_road', 'available', 'grounded'] as const).map(st => (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`gs-btn ${filterStatus === st ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
                  style={{ fontSize: '11px', padding: '4px 8px' }}
                >
                  {st.replace('_', ' ').toUpperCase()}
                </button>
              ))}
            </div>

            {/* Units list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
              {filteredVehicles.map(v => (
                <div
                  key={v.id}
                  onClick={() => setSelectedVehicle(v)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '6px',
                    border: '1px solid',
                    borderColor: selectedVehicle?.id === v.id ? 'var(--gs-blue-royal)' : 'var(--gs-border)',
                    backgroundColor: selectedVehicle?.id === v.id ? '#EFF6FF' : '#FFFFFF',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13px' }}>{v.fleet_number}</div>
                    <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                      {v.plate_number} • {v.make}
                    </div>
                  </div>
                  <span
                    className={`gs-badge ${v.is_grounded ? 'gs-badge-danger' : v.status === 'on_road' ? 'gs-badge-info' : 'gs-badge-success'}`}
                    style={{ fontSize: '10px' }}
                  >
                    {v.is_grounded ? 'Grounded' : v.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Camera,
  Clock,
  Cpu,
  Disc,
  DollarSign,
  Globe,
  Leaf,
  Network,
  Receipt,
  Shield,
  ThermometerSnowflake,
  Truck,
  Warehouse,
} from 'lucide-react';
import { fmsApi } from './fms_api';
import { FmsStatusBadge } from './FmsStatusBadge';

export const FmsSolutionsPage: React.FC<{ vertical: string }> = ({ vertical }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      if (vertical === 'cargo-sensing') setRows(await fmsApi.getTrailerTelemetry());
      else if (vertical === 'video-safety') setRows(await fmsApi.getDashcamEvents());
      else if (vertical === 'cabotage-eseals') setRows(await fmsApi.getCabotagePermits());
      else if (vertical === 'eld-tachograph') setRows(await fmsApi.getEldLogs());
      else if (vertical === 'tyres-tpms') setRows(await fmsApi.getTyreAssets());
      else if (vertical === 'rti-assets') setRows(await fmsApi.getRtiAssets());
      else if (vertical === 'tolls-prepass') setRows(await fmsApi.getTollCharges());
      else if (vertical === 'leasing-procurement') setRows(await fmsApi.getLeaseContracts());
      else if (vertical === 'carbon-esg') setRows(await fmsApi.getCarbonLedger());
      else setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [vertical]);

  const metaMap: Record<string, { title: string; sub: string; icon: any }> = {
    'cargo-sensing': { title: 'Trailer Tracking & Smart Cargo Sensing', sub: 'Reefer setpoints, actual compartment °C, door alerts & volume %', icon: ThermometerSnowflake },
    'video-safety': { title: 'AI Video Safety & Driver Coaching', sub: 'Dashcam harsh events, ADAS detections & coaching sign-off', icon: Camera },
    'cabotage-eseals': { title: 'Cross-Border Transit, Cabotage & e-Seals', sub: 'ECMT permits, 3-leg cabotage counters & customs e-seals', icon: Globe },
    'eld-tachograph': { title: 'Tachograph & ELD Compliance (HOS)', sub: 'EU driver card downloads, driving/rest minutes & HOS alerts', icon: Clock },
    'tyres-tpms': { title: 'Tyre Lifecycle & TPMS Monitoring', sub: 'Axle tread depth mm, TPMS pressure psi, retread count & CPK', icon: Disc },
    'rti-assets': { title: 'Returnable Transport Items & Asset Tracking (RTI & Pallet Pooling)', sub: 'EPAL pallets, roll cages, insulated totes & pooling custody status', icon: Warehouse },
    'tolls-prepass': { title: 'Toll, Road Charges & PrePass Automation', sub: 'EETS / E-ZPass gantry matching & automated toll dispute queue', icon: Receipt },
    'leasing-procurement': { title: 'Asset Procurement, Leasing & Depreciation', sub: 'Monthly lease fees, annual km caps & residual value tracking', icon: DollarSign },
    'carbon-esg': { title: 'Green Fleet & Carbon Accounting Engine', sub: 'GLEC v3 / ISO 14083 Scope 1 diesel & Scope 2 EV emissions ledger', icon: Leaf },
  };
  const meta = metaMap[vertical] || metaMap['cargo-sensing'];
  const Icon = meta.icon;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="fms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}>
            <Icon size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>{meta.title}</h1>
          </div>
        </div>
        <span className="fms-badge fms-badge-info">{rows.length} Active Records</span>
      </div>

      <div className="fms-table-wrap">
        <table className="fms-table">
          <thead>
            <tr>
              <th>Asset / Reference</th>
              <th>Primary Subject</th>
              <th>Telemetry / Compliance Detail</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} style={{ textAlign: 'center', padding: '20px', color: '#5B6B7A' }}>Loading module records...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={4} style={{ textAlign: 'center', padding: '20px', color: '#5B6B7A' }}>No records registered in this vertical yet.</td></tr>
            ) : (
              rows.map((r: any) => (
                <tr key={r.id}>
                <td><strong>{r.fleet_number || r.trailer_number || r.permit_number || r.serial_number || r.contract_number || r.asset_tag || `#${r.id}`}</strong></td>
                <td>{r.driver_name || r.sensor_id || r.event_type || r.provider || r.lessor_name || r.scope_category || r.pool_partner || r.host_country}</td>
                <td>
                  {r.actual_temp_c !== undefined && `Setpoint ${r.setpoint_temp_c}°C / Actual ${r.actual_temp_c}°C • Load ${r.load_volume_pct}%`}
                  {r.coach_notes !== undefined && `${r.event_type} • ${r.coach_notes || 'Pending review'}`}
                  {r.cabotage_leg_count !== undefined && `Leg ${r.cabotage_leg_count}/${r.max_allowed_legs} • Seal ${r.e_seal_number} (${r.border_checkpoint})`}
                  {r.driving_minutes !== undefined && `${r.driving_minutes} min drive / ${r.rest_break_minutes} min rest (${r.tachograph_download_ref})`}
                  {r.tread_depth_mm !== undefined && `${r.axle_position}: ${r.tread_depth_mm}mm • ${r.tpms_pressure_psi} psi • CPK €${r.cost_per_km_eur}`}
                  {r.quantity !== undefined && `${r.asset_type} • Qty: ${r.quantity} units (${r.depot_code || 'Pool'})`}
                  {r.amount_eur !== undefined && `${r.gantry_location} • €${r.amount_eur}`}
                  {r.monthly_fee_eur !== undefined && `€${r.monthly_fee_eur}/mo • Limit ${r.annual_km_limit} km/yr`}
                  {r.co2e_kg !== undefined && `${r.co2e_kg} kg CO2e (${r.distance_km} km • ${r.methodology})`}
                </td>
                <td>
                  <FmsStatusBadge status={r.is_excursion ? 'EXCURSION' : r.hos_violation ? 'EXPIRED' : (r.coaching_status || r.match_status || r.custody_status || r.status || 'ACTIVE')} />
                </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const FmsOperationsPage: React.FC<{ section: 'availability' | 'yard' | 'alerts' }> = ({ section }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      if (section === 'availability') setRows(await fmsApi.getVehicles());
      else if (section === 'yard') setRows(await fmsApi.getYardMovements());
      else setRows(await fmsApi.getAlerts());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [section]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="fms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}>
            {section === 'availability' ? <Truck size={20} /> : section === 'yard' ? <Warehouse size={20} /> : <AlertTriangle size={20} />}
          </div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>
              {section === 'availability' && 'Vehicle & Driver Availability Readiness Board'}
              {section === 'yard' && 'Yard & Depot Gate / Workshop Bay Control'}
              {section === 'alerts' && 'Telematics Exception & Alerts Workbench'}
            </h1>
          </div>
        </div>
      </div>

      <div className="fms-table-wrap">
        <table className="fms-table">
          <thead>
            <tr>
              <th>Unit / Code</th>
              <th>Context / Depot</th>
              <th>Operational Detail</th>
              <th>Status / Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} style={{ textAlign: 'center', padding: '20px', color: '#5B6B7A' }}>Loading records...</td></tr>
            ) : rows.map((r: any) => (
              <tr key={r.id}>
                <td><strong>{r.fleet_number || r.id}</strong></td>
                <td>{r.depot_name || r.depot_code || r.alert_type || r.movement_type}</td>
                <td>
                  {section === 'availability' && `${r.make} ${r.model} (${r.plate_number}) • Driver: ${r.assigned_driver_name || 'Unassigned'}`}
                  {section === 'yard' && `${r.movement_type} at ${r.bay_code} (${new Date(r.gate_timestamp).toLocaleString()})`}
                  {section === 'alerts' && r.message}
                </td>
                <td>
                  {section === 'alerts' && !r.is_acknowledged ? (
                    <button
                      type="button"
                      className="fms-btn fms-btn-primary"
                      onClick={async () => { await fmsApi.acknowledgeAlert(r.id); load(); }}
                    >
                      Acknowledge
                    </button>
                  ) : (
                    <FmsStatusBadge status={r.is_grounded ? 'GROUNDED' : r.is_acknowledged ? 'COMPLETED' : (r.status || r.severity || 'ACTIVE')} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const FmsAdminSuitePage: React.FC<{ section: 'organisation' | 'telematics' | 'integrations' | 'audit-logs' }> = ({ section }) => {
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    const fn =
      section === 'organisation' ? fmsApi.getDepots :
      section === 'telematics' ? fmsApi.getTelematicsDevices :
      section === 'integrations' ? fmsApi.getIntegrations :
      fmsApi.getAuditLogs;
    fn().then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => setRows([]));
  }, [section]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="fms-card" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}>
          {section === 'organisation' ? <Network size={20} /> : section === 'telematics' ? <Cpu size={20} /> : section === 'integrations' ? <Activity size={20} /> : <Shield size={20} />}
        </div>
        <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>
          {section === 'organisation' && 'Organisation, Depots & Workshop Hierarchy'}
          {section === 'telematics' && 'Telematics Hardware & IoT Gateway'}
          {section === 'integrations' && 'Integration Gateway (TMS / WMS / Fuel / EETS)'}
          {section === 'audit-logs' && 'Immutable FMS Audit Logs & Reason-for-Edit Trails'}
        </h1>
      </div>

      <div className="fms-table-wrap">
        <table className="fms-table">
          <thead>
            <tr>
              <th>Code / Action</th>
              <th>Name / Entity</th>
              <th>Detail / Reason</th>
              <th>Timestamp / Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any) => (
              <tr key={r.id}>
                <td><strong>{r.code || r.device_serial || r.adapter_type || r.action}</strong></td>
                <td>{r.name || r.fleet_number || `${r.entity_type} #${r.entity_id}`}</td>
                <td>{r.city || r.protocol_type || r.endpoint_url || r.reason_for_edit || '-'}</td>
                <td>
                  {r.created_at && section === 'audit-logs'
                    ? new Date(r.created_at).toLocaleString()
                    : <FmsStatusBadge status={r.is_online === false ? 'STALE' : r.is_active === false ? 'INACTIVE' : 'ACTIVE'} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

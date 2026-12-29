import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Activity,
  Box,
  Boxes,
  Clock,
  FileWarning,
  Globe,
  Leaf,
  MapPin,
  Network,
  PackageCheck,
  Shield,
  Sliders,
  ThermometerSnowflake,
  Upload,
} from 'lucide-react';
import { dmsApi } from './dms_api';
import { DmsStatusBadge } from './DmsStatusBadge';

export const DmsLiveMapPage: React.FC = () => {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([dmsApi.getDrivers(), dmsApi.getJobs()]).then(([d, j]) => {
      setDrivers(d || []);
      setJobs(j || []);
    }).catch(console.error);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="dms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>Live Fleet &amp; Stop Execution Map</h1>
        </div>
        <span className="dms-badge dms-badge-success"><MapPin size={12} /> {drivers.length} Active Units</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <div className="dms-card">
          <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px' }}>Active Driver Telematics</h3>
          {drivers.map((d) => (
            <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #D9E1E8' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '13px' }}>{d.name} ({d.driver_code})</div>
                <div style={{ fontSize: '11.5px', color: '#5B6B7A' }}>{d.vehicle_type} • GPS: {d.current_lat}, {d.current_lng}</div>
              </div>
              <DmsStatusBadge status={d.status} />
            </div>
          ))}
        </div>

        <div className="dms-card">
          <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px' }}>Stop Geofence &amp; Execution Trail</h3>
          {jobs.slice(0, 8).map((j) => (
            <div key={j.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #D9E1E8' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '13px' }}>{j.job_number} — {j.consignee_name}</div>
                <div style={{ fontSize: '11.5px', color: '#5B6B7A' }}>{j.city} • {j.latitude}, {j.longitude}</div>
              </div>
              <DmsStatusBadge status={j.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const DmsSolutionsPage: React.FC<{ vertical: string }> = ({ vertical }) => {
  const [items, setItems] = useState<any[]>([]);
  const [tempVal, setTempVal] = useState('9.40');
  const [jobs, setJobs] = useState<any[]>([]);

  const load = async () => {
    try {
      if (vertical === 'cold-chain') setItems(await dmsApi.getIotTelemetry());
      else if (vertical === 'pudo-lockers') setItems(await dmsApi.getPudoLockers());
      else if (vertical === 'rti-assets') setItems(await dmsApi.getRtiAssets());
      else if (vertical === 'hazmat') setItems(await dmsApi.getHazmatDeclarations());
      else if (vertical === 'eld-compliance') setItems(await dmsApi.getEldLogs());
      else if (vertical === 'carbon-esg') setItems(await dmsApi.getCarbonLedger());
      else setItems(await dmsApi.getJobs());
      setJobs(await dmsApi.getJobs());
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { load(); }, [vertical]);

  const titles: Record<string, { title: string; sub: string; icon: any }> = {
    'drayage': { title: 'Multi-Modal Freight & Port Drayage Hand-off', sub: 'Container port gate-out, rail ramp hand-off, and last-mile drayage', icon: Activity },
    'cross-border': { title: 'Cross-Border Clearance & Doorstep DDP/DDU Collections', sub: 'Bonded clearance milestones and doorstep duty/tax collection', icon: Globe },
    'white-glove': { title: 'Heavy, Bulky & White-Glove Logistics', sub: 'Two-person room-of-choice installation, assembly, and packaging removal', icon: Box },
    'cold-chain': { title: 'Cold Chain & Temperature-Monitored Delivery (IoT)', sub: 'Continuous HACCP sensor logs and automated excursion alerting', icon: ThermometerSnowflake },
    'hazmat': { title: 'HAZMAT & Dangerous Goods Handling', sub: 'UN number, DG class, packing group, and ADR vehicle verification', icon: FileWarning },
    'pudo-lockers': { title: 'PUDO, Retail Hubs & Smart Locker Network', sub: 'Compartment occupancy, parcel drop-off PINs, and retail counter capacity', icon: Boxes },
    'rti-assets': { title: 'Returnable Transport Items & Asset Tracking (RTI)', sub: 'Euro pallets, insulated cold totes, and roll cage custody tracking', icon: PackageCheck },
    'eld-compliance': { title: 'Fleet Working Hours, Tachograph & ELD Compliance', sub: 'HOS driving/rest limits, EU tachograph refs, and violation monitoring', icon: Clock },
    'carbon-esg': { title: 'Green Logistics & Carbon Footprint Engine (GLEC / ISO 14083)', sub: 'Scope 1/2/3 emissions calculation per consignment and route wave', icon: Leaf },
  };
  const meta = titles[vertical] || titles['drayage'];
  const Icon = meta.icon;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="dms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}>
            <Icon size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>{meta.title}</h1>
          </div>
        </div>
        {vertical === 'cold-chain' && jobs[0] && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input value={tempVal} onChange={(e) => setTempVal(e.target.value)} style={{ padding: '6px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', width: '90px' }} />
            <button
              className="dms-btn dms-btn-primary"
              onClick={async () => {
                await dmsApi.createIotReading({ job: jobs[0].id, sensor_id: 'IOT-HACCP-09', temperature_c: tempVal });
                load();
              }}
            >
              Log Sensor Ping
            </button>
          </div>
        )}
      </div>

      <div className="dms-table-wrap">
        <table className="dms-table">
          <thead>
            <tr>
              <th>Reference / ID</th>
              <th>Details</th>
              <th>Metrics / Compliance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it: any) => (
              <tr key={it.id}>
                <td><strong>{it.locker_code || it.asset_tag || it.sensor_id || it.un_number || it.tachograph_ref || it.job_number || `#${it.id}`}</strong></td>
                <td>{it.name || it.proper_shipping_name || it.scope_category || it.consignee_name || it.asset_type || `Driver #${it.driver_name || it.driver}`}</td>
                <td>
                  {it.temperature_c !== undefined && `${it.temperature_c}°C (Threshold ${it.min_threshold_c}..${it.max_threshold_c}°C)`}
                  {it.co2e_kg !== undefined && `${it.co2e_kg} kg CO2e • ${it.distance_km} km`}
                  {it.total_compartments !== undefined && `${it.occupied_compartments} / ${it.total_compartments} compartments`}
                  {it.driving_minutes !== undefined && `${it.driving_minutes} min driving • ${it.rest_break_minutes} min rest`}
                  {it.dg_class && `Class ${it.dg_class} PG ${it.packing_group}`}
                  {it.solution_vertical && `${it.solution_vertical} • ${it.city}`}
                </td>
                <td>
                  <DmsStatusBadge status={it.is_excursion ? 'EXCURSION' : it.hos_violation ? 'ERROR' : (it.status || 'OK')} />
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={4} style={{ textAlign: 'center', padding: '20px', color: '#5B6B7A' }}>No records in this module yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const DmsOperationsPage: React.FC<{ section: 'intake' | 'hub-sortation' | 'loading-manifests' | 'claims' }> = ({ section }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [dryResult, setDryResult] = useState<any>(null);
  const [opMsg, setOpMsg] = useState<string>('');
  const [csvText, setCsvText] = useState('ORD-BULK-101,Elena Fischer,Hauptstrasse 12,Frankfurt\nORD-BULK-102,Marco Rossi,Via Roma 8,Milan');
  const [manualIntake, setManualIntake] = useState({
    source_channel: 'OMS',
    external_order_ref: `ORD-MAN-${Math.floor(1000 + Math.random() * 9000)}`,
    consignee_name: '',
    delivery_address: '',
    city: 'Frankfurt',
    postal_code: '60311',
  });
  const [hubs, setHubs] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [manualScan, setManualScan] = useState({
    hub: '',
    package: '',
    scan_stage: 'INBOUND_DOCK',
    dock_door: 'DOOR-A1',
    staging_lane: 'LANE-01',
  });

  const load = async () => {
    if (section === 'intake') setRows(await dmsApi.getIntakeItems());
    else if (section === 'hub-sortation') {
      const [scans, hubList, pkgList] = await Promise.all([
        dmsApi.getHubScans(),
        dmsApi.getHubs(),
        dmsApi.getPackages(),
      ]);
      setRows(scans);
      setHubs(hubList || []);
      setPackages(pkgList || []);
      setManualScan((prev) => ({
        ...prev,
        hub: prev.hub || (hubList?.[0]?.id ? String(hubList[0].id) : ''),
        package: prev.package || (pkgList?.[0]?.id ? String(pkgList[0].id) : ''),
      }));
    } else if (section === 'loading-manifests') setRows(await dmsApi.getRouteWaves());
    else setRows(await dmsApi.getClaims());
  };

  useEffect(() => { load(); }, [section]);

  const parseCsvRows = () =>
    csvText.split('\n').filter(Boolean).map((line) => {
      const [order_reference, consignee_name, delivery_address, city] = line.split(',').map((s) => (s || '').trim());
      return { order_reference, consignee_name, delivery_address, city };
    });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="dms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>
            {section === 'intake' && 'Intake & Ingestion Queue (OMS / WMS / EDI / CSV)'}
            {section === 'hub-sortation' && 'Hub Inbound, Sortation, Staging & Cross-Dock'}
            {section === 'loading-manifests' && 'Loading Verification, Manifests & Gate-Out'}
            {section === 'claims' && 'Claims, Cargo Incidents & Investigations'}
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {section === 'intake' && (
            <button
              className="dms-btn dms-btn-primary"
              onClick={async () => {
                const res = await dmsApi.runAutomation('INTAKE', false);
                setOpMsg(`Auto-processed intake queue: ${JSON.stringify(res.result)}`);
                load();
              }}
            >
              Auto-Convert Valid Queue
            </button>
          )}
          {section === 'hub-sortation' && (
            <button
              className="dms-btn dms-btn-primary"
              onClick={async () => {
                const res = await dmsApi.autoAdvanceHubScans();
                setOpMsg(`Auto-advanced ${res.scanned_packages} package scan(s).`);
                load();
              }}
            >
              Auto-Advance Hub Scans
            </button>
          )}
          {section === 'loading-manifests' && (
            <>
              <button
                className="dms-btn dms-btn-teal"
                onClick={async () => {
                  const res = await dmsApi.autoDispatchWaves();
                  setOpMsg(`Auto-dispatched ${res.dispatched_waves} ready wave(s).`);
                  load();
                }}
              >
                Auto-Dispatch Ready Waves
              </button>
              <button className="dms-btn dms-btn-primary" onClick={() => dmsApi.downloadBatchManifestPdf([])}>
                Download Batch Manifest PDF
              </button>
            </>
          )}
        </div>
      </div>

      {opMsg && (
        <div className="dms-card" style={{ background: '#ECFDF5', borderColor: '#A7F3D0', color: '#16803C', fontSize: '12.5px', fontWeight: 600 }}>
          {opMsg}
        </div>
      )}

      {section === 'intake' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
          <form
            className="dms-card"
            style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
            onSubmit={async (e) => {
              e.preventDefault();
              await dmsApi.createIntakeItem({
                source_channel: manualIntake.source_channel,
                external_order_ref: manualIntake.external_order_ref,
                payload_json: manualIntake,
                validation_status: 'PENDING',
              });
              setOpMsg(`Manual intake item ${manualIntake.external_order_ref} queued.`);
              setManualIntake((p) => ({ ...p, external_order_ref: `ORD-MAN-${Math.floor(1000 + Math.random() * 9000)}`, consignee_name: '', delivery_address: '' }));
              load();
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '13.5px' }}>Manual Order Intake Entry</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <select
                value={manualIntake.source_channel}
                onChange={(e) => setManualIntake({ ...manualIntake, source_channel: e.target.value })}
                style={{ padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              >
                <option value="OMS">OMS</option>
                <option value="WMS">WMS</option>
                <option value="EDI_204">EDI 204</option>
                <option value="REST_API">REST API</option>
              </select>
              <input
                required
                placeholder="Order Ref"
                value={manualIntake.external_order_ref}
                onChange={(e) => setManualIntake({ ...manualIntake, external_order_ref: e.target.value })}
                style={{ padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
              <input
                required
                placeholder="Consignee Name"
                value={manualIntake.consignee_name}
                onChange={(e) => setManualIntake({ ...manualIntake, consignee_name: e.target.value })}
                style={{ padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
              <input
                required
                placeholder="Delivery Address"
                value={manualIntake.delivery_address}
                onChange={(e) => setManualIntake({ ...manualIntake, delivery_address: e.target.value })}
                style={{ padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
              <input
                required
                placeholder="City"
                value={manualIntake.city}
                onChange={(e) => setManualIntake({ ...manualIntake, city: e.target.value })}
                style={{ padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
              <input
                required
                placeholder="Postal Code"
                value={manualIntake.postal_code}
                onChange={(e) => setManualIntake({ ...manualIntake, postal_code: e.target.value })}
                style={{ padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
            </div>
            <button type="submit" className="dms-btn dms-btn-primary">Queue Manual Intake Item</button>
          </form>

          <div className="dms-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ fontWeight: 700, fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Upload size={15} /> Bulk CSV Import Wizard (order_reference, consignee_name, delivery_address, city)
            </div>
            <textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={3}
              style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #D9E1E8', fontFamily: 'monospace', fontSize: '12px' }}
            />
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="dms-btn" onClick={async () => setDryResult(await dmsApi.bulkImportJobs(parseCsvRows(), true))}>
                Dry-Run Syntax Preview
              </button>
              <button className="dms-btn dms-btn-primary" onClick={async () => { setDryResult(await dmsApi.bulkImportJobs(parseCsvRows(), false)); load(); }}>
                Commit Valid Rows
              </button>
            </div>
            {dryResult && (
              <div style={{ fontSize: '12px', padding: '10px', borderRadius: '8px', background: '#E9F3FC', border: '1px solid #B5D5F2' }}>
                {dryResult.dry_run ? 'Dry-Run Preview' : 'Imported'}: {dryResult.valid_rows} valid / {dryResult.error_rows} errors
                {dryResult.created_job_ids?.length > 0 && ` • Created Job IDs: ${dryResult.created_job_ids.join(', ')}`}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'hub-sortation' && (
        <form
          className="dms-card"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px', alignItems: 'end' }}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!manualScan.hub || !manualScan.package) return;
            await dmsApi.createHubScan({
              hub: Number(manualScan.hub),
              package: Number(manualScan.package),
              scan_stage: manualScan.scan_stage,
              dock_door: manualScan.dock_door,
              staging_lane: manualScan.staging_lane,
              operator_name: 'Manual Hub Operator',
            });
            setOpMsg(`Manual hub scan (${manualScan.scan_stage}) recorded.`);
            load();
          }}
        >
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 600 }}>Hub</label>
            <select value={manualScan.hub} onChange={(e) => setManualScan({ ...manualScan, hub: e.target.value })} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}>
              {hubs.map((h) => <option key={h.id} value={h.id}>{h.code}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 600 }}>Package</label>
            <select value={manualScan.package} onChange={(e) => setManualScan({ ...manualScan, package: e.target.value })} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}>
              {packages.map((p) => <option key={p.id} value={p.id}>{p.package_barcode}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 600 }}>Stage</label>
            <select value={manualScan.scan_stage} onChange={(e) => setManualScan({ ...manualScan, scan_stage: e.target.value })} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }}>
              <option value="INBOUND_DOCK">Inbound Dock</option>
              <option value="SORTATION">Sortation Belt</option>
              <option value="STAGING_LANE">Staging Lane</option>
              <option value="CROSS_DOCK">Cross-Dock</option>
              <option value="GATE_OUT">Gate-Out</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 600 }}>Dock / Lane</label>
            <input value={manualScan.dock_door} onChange={(e) => setManualScan({ ...manualScan, dock_door: e.target.value })} style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #D9E1E8' }} />
          </div>
          <button type="submit" className="dms-btn dms-btn-primary">Record Manual Scan</button>
        </form>
      )}

      <div className="dms-table-wrap">
        <table className="dms-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Context</th>
              <th>Detail</th>
              <th>Status</th>
              {section === 'intake' && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any) => (
              <tr key={r.id}>
                <td><strong>{r.external_order_ref || r.package_barcode || r.wave_number || r.claim_number}</strong></td>
                <td>{r.source_channel || r.hub_code || r.shift || r.claim_type}</td>
                <td>{r.dock_door || r.driver_name || r.description || r.vehicle_plate || '-'}</td>
                <td><DmsStatusBadge status={r.validation_status || r.scan_stage || r.status} /></td>
                {section === 'intake' && (
                  <td>
                    {r.validation_status !== 'CONVERTED' ? (
                      <button
                        className="dms-btn"
                        style={{ padding: '4px 8px', fontSize: '11.5px' }}
                        onClick={async () => {
                          await dmsApi.convertIntakeItem(r.id, 'MANUAL');
                          setOpMsg(`Manually converted intake item ${r.external_order_ref}.`);
                          load();
                        }}
                      >
                        Manual Convert
                      </button>
                    ) : (
                      <span style={{ fontSize: '11.5px', color: '#16803C', fontWeight: 600 }}>Job #{r.converted_job}</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={section === 'intake' ? 5 : 4} style={{ textAlign: 'center', padding: '20px', color: '#5B6B7A' }}>No active queue records.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const DmsAdminSuitePage: React.FC<{ section: 'network' | 'services' | 'integrations' | 'audit-logs' }> = ({ section }) => {
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    const fn =
      section === 'network' ? dmsApi.getHubs :
      section === 'services' ? dmsApi.getServices :
      section === 'integrations' ? dmsApi.getIntegrations :
      dmsApi.getAuditLogs;
    fn().then((d) => setRows(d || [])).catch(console.error);
  }, [section]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="dms-card" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ padding: '10px', borderRadius: '9px', background: '#123456', color: '#FFFFFF' }}>
          {section === 'network' ? <Network size={20} /> : section === 'services' ? <Sliders size={20} /> : section === 'integrations' ? <Globe size={20} /> : <Shield size={20} />}
        </div>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>
            {section === 'network' && 'Network Hierarchy (Hubs, Depots, Zones & Lockers)'}
            {section === 'services' && 'Service Catalogue & SLA Rules'}
            {section === 'integrations' && 'Integration Gateway (Webhooks, EDI 204/214/310/315)'}
            {section === 'audit-logs' && 'Immutable DMS Audit Logs & Reason-for-Change Trails'}
          </h1>
        </div>
      </div>

      <div className="dms-table-wrap">
        <table className="dms-table">
          <thead>
            <tr>
              <th>Code / Action</th>
              <th>Name / Entity</th>
              <th>Details / Reason</th>
              <th>UTC Timestamp / Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any) => (
              <tr key={r.id}>
                <td><strong>{r.code || r.protocol || r.action}</strong></td>
                <td>{r.name || `${r.entity_type} #${r.entity_id}`}</td>
                <td>{r.city || r.endpoint_url || r.reason_for_change || (r.sla_target_hours ? `SLA ${r.sla_target_hours}h` : '-')}</td>
                <td>{r.created_at ? new Date(r.created_at).toLocaleString() : <DmsStatusBadge status={r.is_active ? 'OK' : 'PENDING'} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const DmsPublicTrackPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [tracking, setTracking] = useState<any>(null);
  const [error, setError] = useState<string>('');
  const [instructions, setInstructions] = useState('');
  const [channel, setChannel] = useState('EMAIL');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!token) return;
    dmsApi
      .getPublicTracking(token)
      .then((res) => setTracking(res))
      .catch((err) => setError(err?.response?.data?.detail || 'Tracking link is invalid or expired.'));
  }, [token]);

  const handleSelfService = async (rescheduleAuto: boolean) => {
    if (!token) return;
    try {
      const updated = await dmsApi.submitPublicSelfService(token, {
        special_instructions: instructions || undefined,
        reschedule_auto: rescheduleAuto,
        preferred_channel: channel,
      });
      setTracking(updated);
      setSavedMsg(rescheduleAuto ? 'Delivery rescheduled to next available slot.' : 'Delivery instructions & notification preferences saved.');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Could not update delivery preferences.');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F4F6F8', padding: '40px 16px' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ background: '#123456', color: '#FFFFFF', padding: '20px 24px', borderRadius: '12px' }}>
          <div style={{ fontSize: '18px', fontWeight: 800 }}>GlobSuite DMS • Live Shipment Tracking</div>
        </div>

        {error && (
          <div className="dms-card" style={{ borderColor: '#C0392B', color: '#C0392B', fontWeight: 600 }}>
            {error}
          </div>
        )}
        {savedMsg && (
          <div className="dms-card" style={{ borderColor: '#A7F3D0', background: '#ECFDF5', color: '#16803C', fontWeight: 600 }}>
            {savedMsg}
          </div>
        )}

        {tracking && (
          <>
            <div className="dms-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#5B6B7A' }}>Consignment Reference</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#172B4D' }}>{tracking.job_number}</div>
                </div>
                <DmsStatusBadge status={tracking.status} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', padding: '12px', background: '#F4F6F8', borderRadius: '8px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: '#5B6B7A' }}>Destination City</div>
                  <div style={{ fontSize: '13px', fontWeight: 700 }}>{tracking.destination_city}, {tracking.country}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#5B6B7A' }}>Estimated Window (UTC)</div>
                  <div style={{ fontSize: '13px', fontWeight: 700 }}>
                    {new Date(tracking.promised_window_start_utc).toLocaleString()}
                  </div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px', color: '#172B4D' }}>Sanitized Transit Milestones</div>
                {(tracking.milestones || []).map((m: any, idx: number) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #D9E1E8', fontSize: '12.5px' }}>
                    <div>
                      <strong>{m.event_type}</strong> — <span style={{ color: '#5B6B7A' }}>{m.city_hub}</span>
                    </div>
                    <div style={{ color: '#5B6B7A', fontFamily: 'monospace' }}>{new Date(m.timestamp_utc).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="dms-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#172B4D' }}>Customer Self-Service Preferences</div>
              <input
                placeholder="Gate code, safe drop location, or courier instructions..."
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '13px' }}
              />
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <select value={channel} onChange={(e) => setChannel(e.target.value)} style={{ padding: '7px', borderRadius: '7px', border: '1px solid #D9E1E8', fontSize: '12.5px' }}>
                  <option value="EMAIL">Notify via Email</option>
                  <option value="SMS">Notify via SMS</option>
                  <option value="WHATSAPP">Notify via WhatsApp</option>
                </select>
                <button type="button" className="dms-btn" onClick={() => handleSelfService(false)}>
                  Save Instructions
                </button>
                <button type="button" className="dms-btn dms-btn-primary" onClick={() => handleSelfService(true)}>
                  Auto-Reschedule Next Slot
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

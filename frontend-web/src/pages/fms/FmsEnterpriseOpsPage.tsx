import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  MapPin,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { fmsApi } from './fms_api';
import {
  fmsEnterpriseApi,
  FmsGeofenceEventItem,
  FmsInsuranceClaimItem,
  FmsTripReferenceItem,
  FmsVendorContractItem,
} from './fms_enterprise_api';

interface FmsEnterpriseOpsProps {
  section: 'tms-bridge' | 'claims-vendors';
}

export const FmsEnterpriseOpsPage: React.FC<FmsEnterpriseOpsProps> = ({ section }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [trips, setTrips] = useState<FmsTripReferenceItem[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [claims, setClaims] = useState<FmsInsuranceClaimItem[]>([]);
  const [contracts, setContracts] = useState<FmsVendorContractItem[]>([]);
  const [geoEvents, setGeoEvents] = useState<FmsGeofenceEventItem[]>([]);

  const [assignForm, setAssignForm] = useState({
    vehicle: '',
    driver: '',
    origin_name: 'Rotterdam Europort Depot',
    destination_name: 'Antwerp Intermodal Gate B',
  });

  const [claimForm, setClaimForm] = useState({
    incident: '',
    claimed_amount: '1500.00',
    insurer_name: 'Global Freight Indemnity',
    policy_number: 'POL-EU-8841',
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (section === 'tms-bridge') {
        const [t, v, d] = await Promise.all([
          fmsEnterpriseApi.getTripReferences(),
          fmsApi.getVehicles(),
          fmsApi.getDrivers(),
        ]);
        setTrips(t);
        setVehicles(Array.isArray(v) ? v : []);
        setDrivers(Array.isArray(d) ? d : []);
      } else if (section === 'claims-vendors') {
        const [cl, co, ge, inc] = await Promise.all([
          fmsEnterpriseApi.getInsuranceClaims(),
          fmsEnterpriseApi.getVendorContracts(),
          fmsEnterpriseApi.getGeofenceEvents(),
          fmsApi.getIncidents(),
        ]);
        setClaims(cl);
        setContracts(co);
        setGeoEvents(ge);
        setIncidents(Array.isArray(inc) ? inc : []);
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Unable to load FMS enterprise operations data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    setNotice(null);
  }, [section]);

  const handleAssignTmsTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      const res = await fmsEnterpriseApi.assignTmsTrip({
        vehicle: Number(assignForm.vehicle),
        driver: Number(assignForm.driver),
        origin_name: assignForm.origin_name,
        destination_name: assignForm.destination_name,
      });
      setNotice(`Dispatched TMS Trip Reference ${res.trip_reference?.trip_code} (Assignment #${res.assignment_id}).`);
      await loadData();
    } catch (err: any) {
      const detail = err?.response?.data?.detail || 'Eligibility/compliance or overlap rule rejected assignment.';
      setError(String(detail));
    }
  };

  const handleEscalateClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      const res = await fmsEnterpriseApi.escalateIncidentToClaim({
        incident: Number(claimForm.incident),
        claimed_amount: claimForm.claimed_amount,
        insurer_name: claimForm.insurer_name,
        policy_number: claimForm.policy_number,
      });
      setNotice(`Escalated incident to Claim ${res.claim_number} (${res.status}).`);
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Could not create insurance claim.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="fms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#123456' }}>
            {section === 'tms-bridge' && 'TMS Trip Coordination & Readiness Gate'}
            {section === 'claims-vendors' && 'Insurance Claims, Vendor SLAs & Geofence Events'}
          </h2>
        </div>
        <button type="button" className="fms-btn" onClick={loadData}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error && (
        <div className="fms-card" style={{ borderColor: '#F2B5B0', background: '#FDECEB', color: '#A62B20', display: 'flex', gap: '8px', alignItems: 'center' }} role="alert">
          <AlertTriangle size={16} />
          <span style={{ fontSize: '13px', fontWeight: 600 }}>{error}</span>
        </div>
      )}

      {notice && (
        <div className="fms-card" style={{ borderColor: '#B7DEC3', background: '#E8F5EC', color: '#16803C', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <CheckCircle2 size={16} />
          <span style={{ fontSize: '13px', fontWeight: 600 }}>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="fms-card" style={{ color: '#5B6B7A', fontSize: '13px' }}>Loading GlobSuite FMS enterprise module...</div>
      ) : section === 'tms-bridge' ? (
        <>
          <form onSubmit={handleAssignTmsTrip} className="fms-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Eligible Vehicle</label>
              <select
                required
                value={assignForm.vehicle}
                onChange={(e) => setAssignForm((f) => ({ ...f, vehicle: e.target.value }))}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              >
                <option value="">Select vehicle...</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registration_number} ({v.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Qualified Driver</label>
              <select
                required
                value={assignForm.driver}
                onChange={(e) => setAssignForm((f) => ({ ...f, driver: e.target.value }))}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              >
                <option value="">Select driver...</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.full_name} ({d.duty_status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Origin Corridor</label>
              <input
                type="text"
                value={assignForm.origin_name}
                onChange={(e) => setAssignForm((f) => ({ ...f, origin_name: e.target.value }))}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Destination Corridor</label>
              <input
                type="text"
                value={assignForm.destination_name}
                onChange={(e) => setAssignForm((f) => ({ ...f, destination_name: e.target.value }))}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
            </div>
            <div>
              <button type="submit" className="fms-btn fms-btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                <Truck size={14} /> Validate &amp; Dispatch Trip
              </button>
            </div>
          </form>

          <div className="fms-table-wrap">
            <table className="fms-table">
              <thead>
                <tr>
                  <th>Trip Code</th>
                  <th>Authoritative TMS Ref</th>
                  <th>Origin -&gt; Destination</th>
                  <th>Vehicle</th>
                  <th>Driver</th>
                  <th>Readiness</th>
                  <th>Telemetry Source</th>
                </tr>
              </thead>
              <tbody>
                {trips.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: '#5B6B7A' }}>No TMS trip references synced yet.</td>
                  </tr>
                ) : trips.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 700 }}>{t.trip_code}</td>
                    <td>{t.tms_shipment_number || t.external_trip_reference}</td>
                    <td>{t.origin_name} -&gt; {t.destination_name}</td>
                    <td>{t.vehicle_registration || 'Unassigned'}</td>
                    <td>{t.driver_name || 'Unassigned'}</td>
                    <td>
                      <span className={`fms-badge ${t.readiness_status === 'DISPATCHED' ? 'fms-badge-success' : 'fms-badge-info'}`}>
                        {t.readiness_status}
                      </span>
                    </td>
                    <td>
                      <span className={`fms-badge ${t.is_simulated ? 'fms-badge-warning' : 'fms-badge-success'}`}>
                        {t.is_simulated ? 'SIMULATED' : 'LIVE TMS'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <form onSubmit={handleEscalateClaim} className="fms-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Safety Incident</label>
              <select
                required
                value={claimForm.incident}
                onChange={(e) => setClaimForm((f) => ({ ...f, incident: e.target.value }))}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              >
                <option value="">Select incident...</option>
                {incidents.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.incident_number} — {inc.title || inc.incident_type}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Insurer</label>
              <input
                type="text"
                value={claimForm.insurer_name}
                onChange={(e) => setClaimForm((f) => ({ ...f, insurer_name: e.target.value }))}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Policy Number</label>
              <input
                type="text"
                value={claimForm.policy_number}
                onChange={(e) => setClaimForm((f) => ({ ...f, policy_number: e.target.value }))}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Claimed Amount (USD)</label>
              <input
                type="number"
                step="0.01"
                value={claimForm.claimed_amount}
                onChange={(e) => setClaimForm((f) => ({ ...f, claimed_amount: e.target.value }))}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }}
              />
            </div>
            <button type="submit" className="fms-btn fms-btn-danger" style={{ justifyContent: 'center' }}>
              <FileWarning size={14} /> Escalate to Claim
            </button>
          </form>

          <div className="fms-table-wrap">
            <table className="fms-table">
              <thead>
                <tr>
                  <th>Claim #</th>
                  <th>Incident</th>
                  <th>Vehicle</th>
                  <th>Insurer / Policy</th>
                  <th>Claimed</th>
                  <th>Recovered</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 700 }}>{c.claim_number}</td>
                    <td>{c.incident_number || '-'}</td>
                    <td>{c.vehicle_registration || '-'}</td>
                    <td>{c.insurer_name} ({c.policy_number})</td>
                    <td>{c.settlement_currency} {c.claimed_amount}</td>
                    <td>{c.settlement_currency} {c.recovered_amount}</td>
                    <td><span className="fms-badge fms-badge-warning">{c.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
            <div className="fms-table-wrap">
              <div style={{ padding: '12px 14px', fontWeight: 700, borderBottom: '1px solid #D9E1E8', color: '#123456' }}>
                Vendor SLA &amp; Partner Contracts ({contracts.length})
              </div>
              <table className="fms-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Vendor</th>
                    <th>Type</th>
                    <th>SLA</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {contracts.map((co) => (
                    <tr key={co.id}>
                      <td style={{ fontWeight: 700 }}>{co.contract_code}</td>
                      <td>{co.vendor_name}</td>
                      <td>{co.vendor_type}</td>
                      <td>{co.sla_response_hours}h</td>
                      <td>{co.contract_currency} {co.annual_value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="fms-table-wrap">
              <div style={{ padding: '12px 14px', fontWeight: 700, borderBottom: '1px solid #D9E1E8', color: '#123456', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={14} /> Geofence Boundary Events ({geoEvents.length})
              </div>
              <table className="fms-table">
                <thead>
                  <tr>
                    <th>Geofence</th>
                    <th>Vehicle</th>
                    <th>Event</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {geoEvents.map((g) => (
                    <tr key={g.id}>
                      <td>{g.geofence_name}</td>
                      <td>{g.vehicle_registration}</td>
                      <td><span className="fms-badge fms-badge-info">{g.event_type}</span></td>
                      <td><span className="fms-badge fms-badge-warning">{g.is_simulated ? 'SIMULATED' : 'LIVE GPS'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

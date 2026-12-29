import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Coins, Globe, RefreshCw, Shield, Truck } from 'lucide-react';
import { dmsApi } from './dms_api';
import {
  DmsCapacityCalendarItem,
  DmsCarrierSettlementItem,
  DmsDriverPayoutItem,
  dmsEnterpriseApi,
  DmsIntegrationMessageItem,
  DmsRbacMatrix,
  DmsRoutePlanRefItem,
} from './dms_enterprise_api';

export const DmsEnterpriseConsolePage: React.FC = () => {
  const [tab, setTab] = useState<'capacity' | 'payouts' | 'outbox' | 'rbac'>('capacity');
  const [calendars, setCalendars] = useState<DmsCapacityCalendarItem[]>([]);
  const [payouts, setPayouts] = useState<DmsDriverPayoutItem[]>([]);
  const [settlements, setSettlements] = useState<DmsCarrierSettlementItem[]>([]);
  const [routeRefs, setRouteRefs] = useState<DmsRoutePlanRefItem[]>([]);
  const [outbox, setOutbox] = useState<DmsIntegrationMessageItem[]>([]);
  const [rbac, setRbac] = useState<DmsRbacMatrix | null>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);

  const [rescheduleJobId, setRescheduleJobId] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState(new Date().toISOString().slice(0, 10));
  const [payoutDriverId, setPayoutDriverId] = useState('');
  const [waitingMins, setWaitingMins] = useState('15');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, p, s, r, o, rb, j, d] = await Promise.all([
        dmsEnterpriseApi.getCapacityCalendars(),
        dmsEnterpriseApi.getDriverPayouts(),
        dmsEnterpriseApi.getCarrierSettlements(),
        dmsEnterpriseApi.getRoutePlanRefs(),
        dmsEnterpriseApi.getIntegrationMessages(),
        dmsEnterpriseApi.getRbacMatrix(),
        dmsApi.getJobs(),
        dmsApi.getDrivers(),
      ]);
      setCalendars(c);
      setPayouts(p);
      setSettlements(s);
      setRouteRefs(r);
      setOutbox(o);
      setRbac(rb);
      setJobs(Array.isArray(j) ? j : []);
      setDrivers(Array.isArray(d) ? d : []);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to load DMS enterprise console.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      const res = await dmsEnterpriseApi.rescheduleJob({
        job: Number(rescheduleJobId),
        requested_date: rescheduleDate,
        reason_code: 'CUSTOMER_RESCHEDULE',
      });
      setNotice(`Reschedule validated (${res.validation_status}) for ${rescheduleDate}.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Reschedule rejected by capacity/blackout rules.');
    }
  };

  const handleCalculatePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      const res = await dmsEnterpriseApi.calculateDriverPayout({
        driver: Number(payoutDriverId),
        waiting_minutes: Number(waitingMins || 0),
      });
      setNotice(`Calculated explainable payout ${res.payout_number}: €${res.total_amount}`);
      await loadAll();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Could not calculate payout.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="dms-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#123456' }}>
            GlobSuite DMS Enterprise Governance, Capacity, Payouts &amp; Outbox
          </h2>
        </div>
        <button type="button" className="dms-btn" onClick={loadAll}><RefreshCw size={14} /> Refresh</button>
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { key: 'capacity', label: 'Capacity & TMS/FMS Bridge', icon: Calendar },
          { key: 'payouts', label: 'Driver Payouts & 3PL Settlements', icon: Coins },
          { key: 'outbox', label: 'Integration Outbox (DLQ)', icon: Globe },
          { key: 'rbac', label: 'RBAC + ABAC Matrix', icon: Shield },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as any)}
              className={`dms-btn ${tab === item.key ? 'dms-btn-primary' : ''}`}
            >
              <Icon size={14} /> {item.label}
            </button>
          );
        })}
      </div>

      {error && <div className="dms-card" style={{ background: '#FDECEB', color: '#A62B20', fontWeight: 600 }}>{error}</div>}
      {notice && <div className="dms-card" style={{ background: '#E8F5EC', color: '#16803C', fontWeight: 600 }}><CheckCircle2 size={15} /> {notice}</div>}

      {loading ? (
        <div className="dms-card">Loading enterprise data...</div>
      ) : tab === 'capacity' ? (
        <>
          <form onSubmit={handleReschedule} className="dms-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Job to Reschedule</label>
              <select required value={rescheduleJobId} onChange={(e) => setRescheduleJobId(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }}>
                <option value="">Select delivery job...</option>
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.job_number} — {j.consignee_name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Target Service Date</label>
              <input type="date" required value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }} />
            </div>
            <button type="submit" className="dms-btn dms-btn-primary">Validate Capacity &amp; Reschedule</button>
          </form>

          <div className="dms-table-wrap">
            <table className="dms-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F4F6F8', borderBottom: '1px solid #D9E1E8' }}>
                  <th style={{ padding: '10px' }}>Hub</th>
                  <th>Zone</th>
                  <th>Service Date</th>
                  <th>Booked / Max</th>
                  <th>Cut-off</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {calendars.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid #D9E1E8' }}>
                    <td style={{ padding: '10px', fontWeight: 700 }}>{c.hub_code}</td>
                    <td>{c.zone_code || 'ALL ZONES'}</td>
                    <td>{c.service_date}</td>
                    <td>{c.booked_jobs} / {c.max_jobs}</td>
                    <td>{c.cutoff_time}</td>
                    <td><span className={`dms-badge ${c.is_blackout ? 'dms-badge-danger' : 'dms-badge-success'}`}>{c.is_blackout ? 'BLACKOUT' : 'OPEN'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="dms-card">
            <div style={{ fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Truck size={15} /> Authoritative TMS Linehaul &amp; FMS Vehicle Bridges ({routeRefs.length})
            </div>
            {routeRefs.map((r) => (
              <div key={r.id} style={{ padding: '8px 0', borderTop: '1px solid #D9E1E8', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '12.5px' }}>
                <span><strong>{r.wave_number}</strong> • TMS: {r.tms_shipment_number || 'Unlinked'} • FMS Vehicle: {r.fms_vehicle_registration || 'Unlinked'}</span>
                <span className={`dms-badge ${r.is_simulated ? 'dms-badge-warning' : 'dms-badge-success'}`}>GPS: {r.gps_freshness_status} • ETA: {r.eta_source_type}</span>
              </div>
            ))}
          </div>
        </>
      ) : tab === 'payouts' ? (
        <>
          <form onSubmit={handleCalculatePayout} className="dms-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Driver / Contractor Rider</label>
              <select required value={payoutDriverId} onChange={(e) => setPayoutDriverId(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }}>
                <option value="">Select driver...</option>
                {drivers.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.driver_code})</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '4px' }}>Waiting Minutes</label>
              <input type="number" value={waitingMins} onChange={(e) => setWaitingMins(e.target.value)} style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #D9E1E8' }} />
            </div>
            <button type="submit" className="dms-btn dms-btn-teal">Calculate Explainable Payout</button>
          </form>

          <div className="dms-table-wrap">
            <table className="dms-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F4F6F8', borderBottom: '1px solid #D9E1E8' }}>
                  <th style={{ padding: '10px' }}>Payout #</th>
                  <th>Driver</th>
                  <th>Stops / KM</th>
                  <th>Breakdown</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #D9E1E8' }}>
                    <td style={{ padding: '10px', fontWeight: 700 }}>{p.payout_number}</td>
                    <td>{p.driver_name}</td>
                    <td>{p.delivered_stops_count} stops • {p.distance_km} km</td>
                    <td style={{ fontSize: '11.5px', color: '#5B6B7A', maxWidth: '340px' }}>{p.explanation_notes}</td>
                    <td style={{ fontWeight: 700 }}>{p.currency} {p.total_amount}</td>
                    <td><span className={`dms-badge ${p.status === 'APPROVED' ? 'dms-badge-success' : 'dms-badge-info'}`}>{p.status}</span></td>
                    <td>
                      {p.status === 'DRAFT' && (
                        <button type="button" className="dms-btn dms-btn-primary" onClick={async () => { await dmsEnterpriseApi.approveDriverPayout(p.id); await loadAll(); }}>
                          Approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="dms-card">
            <div style={{ fontWeight: 700, marginBottom: '8px' }}>3PL Carrier Settlements ({settlements.length})</div>
            {settlements.map((s) => (
              <div key={s.id} style={{ padding: '6px 0', borderTop: '1px solid #D9E1E8', display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
                <span><strong>{s.batch_number}</strong> • {s.carrier_name} ({s.period_start} to {s.period_end})</span>
                <span>Net: <strong>{s.currency} {s.net_payable}</strong> ({s.status})</span>
              </div>
            ))}
          </div>
        </>
      ) : tab === 'outbox' ? (
        <div className="dms-table-wrap">
          <table className="dms-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F4F6F8', borderBottom: '1px solid #D9E1E8' }}>
                <th style={{ padding: '10px' }}>Correlation ID</th>
                <th>Target</th>
                <th>Event</th>
                <th>Status</th>
                <th>Mode</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {outbox.map((m) => (
                <tr key={m.id} style={{ borderBottom: '1px solid #D9E1E8' }}>
                  <td style={{ padding: '10px', fontFamily: 'monospace', fontSize: '11.5px' }}>{m.correlation_id}</td>
                  <td>{m.target_system}</td>
                  <td>{m.event_type}</td>
                  <td><span className={`dms-badge ${m.status === 'PROCESSED' ? 'dms-badge-success' : 'dms-badge-danger'}`}>{m.status}</span></td>
                  <td><span className="dms-badge dms-badge-warning">{m.is_simulated ? 'SIMULATED' : 'LIVE'}</span></td>
                  <td style={{ display: 'flex', gap: '6px', padding: '8px' }}>
                    <button type="button" className="dms-btn dms-btn-teal" onClick={async () => { await dmsEnterpriseApi.replayMessage(m.id); await loadAll(); }}>Replay</button>
                    {m.status !== 'DLQ' && (
                      <button type="button" className="dms-btn" onClick={async () => { await dmsEnterpriseApi.simulateMessageFailure(m.id); await loadAll(); }}>Sim Failure</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : rbac && (
        <div className="dms-card">
          <div style={{ fontWeight: 700, marginBottom: '10px' }}>
            {rbac.total_roles} DMS Roles • ABAC Scopes: {rbac.abac_scopes.join(', ')}
          </div>
          {Object.entries(rbac.roles).map(([role, perms]) => (
            <div key={role} style={{ padding: '8px 0', borderTop: '1px solid #D9E1E8', fontSize: '12px' }}>
              <strong>{role}:</strong> <span style={{ color: '#5B6B7A' }}>{perms.join(' • ')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

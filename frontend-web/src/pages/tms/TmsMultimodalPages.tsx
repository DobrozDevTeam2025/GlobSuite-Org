import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  CheckCircle2,
  Compass,
  FileText,
  Globe,
  Layers,
  MapPin,
  Plane,
  Plus,
  RefreshCw,
  Shield,
  Ship,
  Train,
  Truck,
  Zap,
} from 'lucide-react';
import { tmsApi } from './tms_api';

const cardStyle: React.CSSProperties = {
  background: '#FFFFFF',
  border: '1px solid #DCE3EA',
  borderRadius: '10px',
  padding: '16px',
  boxShadow: '0 1px 3px rgba(18, 48, 74, 0.05)',
};

const btnPrimary: React.CSSProperties = {
  background: '#12304A',
  color: '#FFFFFF',
  border: 'none',
  borderRadius: '7px',
  padding: '8px 14px',
  fontSize: '12.5px',
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
};

const btnTeal: React.CSSProperties = {
  ...btnPrimary,
  background: '#167D9A',
};

const btnOutline: React.CSSProperties = {
  background: '#FFFFFF',
  color: '#263746',
  border: '1px solid #DCE3EA',
  borderRadius: '7px',
  padding: '7px 12px',
  fontSize: '12.5px',
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '7px 10px',
  borderRadius: '7px',
  border: '1px solid #DCE3EA',
  fontSize: '12.5px',
  color: '#263746',
  background: '#FFFFFF',
};

const Badge: React.FC<{ label: string; tone?: 'success' | 'warning' | 'danger' | 'info' | 'navy' }> = ({ label, tone = 'info' }) => {
  const palette: Record<string, { bg: string; fg: string }> = {
    success: { bg: '#E9F5EE', fg: '#2E8B57' },
    warning: { bg: '#FDF5E6', fg: '#B7791F' },
    danger: { bg: '#FCEAEA', fg: '#D9534F' },
    info: { bg: '#EBF4FA', fg: '#3B82B8' },
    navy: { bg: '#E8EEF4', fg: '#12304A' },
  };
  const c = palette[tone] || palette.info;
  return (
    <span style={{ background: c.bg, color: c.fg, padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 700 }}>
      {label}
    </span>
  );
};

// ============================================================================
// 1. MULTIMODAL ROUTE PLANNER & MODE COMPARISON
// ============================================================================
export const TmsRoutePlannerPage: React.FC = () => {
  const [shipments, setShipments] = useState<any[]>([]);
  const [selectedShipmentId, setSelectedShipmentId] = useState<string>('');
  const [origin, setOrigin] = useState('CNSHA');
  const [destination, setDestination] = useState('NLRTM');
  const [weightKg, setWeightKg] = useState('12000');
  const [distanceKm, setDistanceKm] = useState('18500');
  const [comparison, setComparison] = useState<any[]>([]);
  const [legs, setLegs] = useState<any[]>([
    { leg_sequence: 1, leg_type: 'PICKUP_HAUL', transport_mode: 'ROAD', origin_location: 'Suzhou Factory', destination_location: 'CNSHA', buy_cost: '280.00', sell_rate: '420.00' },
    { leg_sequence: 2, leg_type: 'MAIN_LINEHAUL', transport_mode: 'OCEAN', origin_location: 'CNSHA', destination_location: 'NLRTM', buy_cost: '2150.00', sell_rate: '2980.00' },
    { leg_sequence: 3, leg_type: 'LAST_MILE', transport_mode: 'RAIL', origin_location: 'NLRTM', destination_location: 'DEDUI Duisburg', buy_cost: '450.00', sell_rate: '690.00' },
  ]);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    tmsApi.getShipments().then((s) => {
      setShipments(s || []);
      if (s?.[0]?.id) setSelectedShipmentId(String(s[0].id));
    }).catch(console.error);
  }, []);

  const runComparison = async () => {
    try {
      const res = await tmsApi.compareModes({
        origin,
        destination,
        weight_kg: Number(weightKg) || 1000,
        distance_km: Number(distanceKm) || 1200,
      });
      setComparison(res.options || []);
    } catch (e: any) {
      setMsg({ type: 'err', text: e?.response?.data?.detail || 'Mode comparison failed' });
    }
  };

  useEffect(() => { runComparison(); }, []);

  const savePlan = async () => {
    if (!selectedShipmentId) return;
    try {
      const res = await tmsApi.planMultimodalLegs(Number(selectedShipmentId), legs);
      setMsg({ type: 'ok', text: `Planned ${res.planned_legs} ordered multimodal leg(s) onto shipment #${selectedShipmentId}.` });
    } catch (e: any) {
      setMsg({ type: 'err', text: e?.response?.data?.detail || 'Failed to validate/save leg sequence.' });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#12304A' }}>Multimodal Route Planner &amp; Mode Comparison</h1>
          </div>
          <button style={btnTeal} onClick={runComparison}><Compass size={14} /> Compare Modes</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', marginTop: '14px' }}>
          <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Origin Hub</label><input style={inputStyle} value={origin} onChange={(e) => setOrigin(e.target.value)} /></div>
          <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Destination Hub</label><input style={inputStyle} value={destination} onChange={(e) => setDestination(e.target.value)} /></div>
          <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Weight (kg)</label><input type="number" style={inputStyle} value={weightKg} onChange={(e) => setWeightKg(e.target.value)} /></div>
          <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Distance (km)</label><input type="number" style={inputStyle} value={distanceKm} onChange={(e) => setDistanceKm(e.target.value)} /></div>
        </div>
      </div>

      {msg && (
        <div style={{ ...cardStyle, borderColor: msg.type === 'ok' ? '#2E8B57' : '#D9534F', color: msg.type === 'ok' ? '#2E8B57' : '#D9534F', fontWeight: 600, fontSize: '12.5px' }}>
          {msg.text}
        </div>
      )}

      {/* Mode Comparison Table */}
      <div style={{ ...cardStyle, overflowX: 'auto' }}>
        <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', marginTop: 0 }}>Mode Comparison Matrix</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
          <thead>
            <tr style={{ background: '#F5F7FA', borderBottom: '1px solid #DCE3EA', textAlign: 'left' }}>
              <th style={{ padding: '8px' }}>Mode</th>
              <th style={{ padding: '8px' }}>Transit</th>
              <th style={{ padding: '8px' }}>Buy / Sell (USD)</th>
              <th style={{ padding: '8px' }}>Margin</th>
              <th style={{ padding: '8px' }}>Reliability</th>
              <th style={{ padding: '8px' }}>Capacity</th>
              <th style={{ padding: '8px' }}>Carbon (CO2e)</th>
              <th style={{ padding: '8px' }}>Source</th>
            </tr>
          </thead>
          <tbody>
            {comparison.map((o) => (
              <tr key={o.mode} style={{ borderBottom: '1px solid #DCE3EA' }}>
                <td style={{ padding: '8px', fontWeight: 700, color: '#12304A' }}>{o.mode}</td>
                <td style={{ padding: '8px' }}>{o.transit_days} days</td>
                <td style={{ padding: '8px' }}>${o.buy_cost_usd.toLocaleString()} / <strong>${o.sell_rate_usd.toLocaleString()}</strong></td>
                <td style={{ padding: '8px', color: '#2E8B57', fontWeight: 700 }}>${o.margin_usd.toLocaleString()}</td>
                <td style={{ padding: '8px' }}>{o.reliability_pct}%</td>
                <td style={{ padding: '8px' }}>{o.capacity_profile}</td>
                <td style={{ padding: '8px' }}>{o.carbon_kg_co2e} kg</td>
                <td style={{ padding: '8px' }}><Badge label={o.rate_source} tone={o.rate_source === 'BENCHMARK_ESTIMATE' ? 'warning' : 'success'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Ordered Leg Builder */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#12304A', margin: 0 }}>Ordered Multimodal Leg Builder</h2>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <select style={{ ...inputStyle, width: '240px' }} value={selectedShipmentId} onChange={(e) => setSelectedShipmentId(e.target.value)}>
              {shipments.map((s) => <option key={s.id} value={s.id}>{s.shipment_number} ({s.origin_hub} → {s.destination_hub})</option>)}
            </select>
            <button style={btnOutline} onClick={() => setLegs([...legs, { leg_sequence: legs.length + 1, leg_type: 'LAST_MILE', transport_mode: 'ROAD', origin_location: '', destination_location: '', buy_cost: '200.00', sell_rate: '320.00' }])}>
              <Plus size={14} /> Add Leg
            </button>
            <button style={btnPrimary} onClick={savePlan}><CheckCircle2 size={14} /> Validate &amp; Save Ordered Legs</button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {legs.map((lg, idx) => (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '60px 130px 110px 1fr 1fr 90px 90px', gap: '8px', alignItems: 'center', padding: '8px', background: '#F5F7FA', borderRadius: '8px', border: '1px solid #DCE3EA' }}>
              <input type="number" style={inputStyle} value={lg.leg_sequence} onChange={(e) => { const n = [...legs]; n[idx].leg_sequence = Number(e.target.value); setLegs(n); }} />
              <select style={inputStyle} value={lg.leg_type} onChange={(e) => { const n = [...legs]; n[idx].leg_type = e.target.value; setLegs(n); }}>
                <option value="PICKUP_HAUL">Pickup</option>
                <option value="PORT_DRAYAGE">Drayage</option>
                <option value="MAIN_LINEHAUL">Main Linehaul</option>
                <option value="CUSTOMS_BORDER">Customs/Border</option>
                <option value="LAST_MILE">Last Mile</option>
              </select>
              <select style={inputStyle} value={lg.transport_mode} onChange={(e) => { const n = [...legs]; n[idx].transport_mode = e.target.value; setLegs(n); }}>
                <option value="OCEAN">OCEAN</option>
                <option value="AIR">AIR</option>
                <option value="ROAD">ROAD</option>
                <option value="RAIL">RAIL</option>
                <option value="BARGE">BARGE</option>
                <option value="COURIER">COURIER</option>
              </select>
              <input placeholder="Origin" style={inputStyle} value={lg.origin_location} onChange={(e) => { const n = [...legs]; n[idx].origin_location = e.target.value; setLegs(n); }} />
              <input placeholder="Destination" style={inputStyle} value={lg.destination_location} onChange={(e) => { const n = [...legs]; n[idx].destination_location = e.target.value; setLegs(n); }} />
              <input placeholder="Buy" style={inputStyle} value={lg.buy_cost} onChange={(e) => { const n = [...legs]; n[idx].buy_cost = e.target.value; setLegs(n); }} />
              <input placeholder="Sell" style={inputStyle} value={lg.sell_rate} onChange={(e) => { const n = [...legs]; n[idx].sell_rate = e.target.value; setLegs(n); }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. MODE OPERATIONS & CAPACITY (OCEAN, AIR, ROAD, RAIL, BARGE, COURIER)
// ============================================================================
export const TmsModeOperationsPage: React.FC = () => {
  const [legs, setLegs] = useState<any[]>([]);
  const [modeTab, setModeTab] = useState<'ALL' | 'OCEAN' | 'AIR' | 'ROAD' | 'RAIL' | 'BARGE' | 'COURIER'>('ALL');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLegs((await tmsApi.getLegs()) || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = legs.filter((l) => modeTab === 'ALL' || String(l.transport_mode || '').toUpperCase().includes(modeTab));

  const modeButtons = [
    { id: 'ALL', label: 'All Modes', icon: Globe },
    { id: 'OCEAN', label: 'Ocean Booking', icon: Ship },
    { id: 'AIR', label: 'Air Booking', icon: Plane },
    { id: 'ROAD', label: 'Road Booking', icon: Truck },
    { id: 'RAIL', label: 'Rail Booking', icon: Train },
    { id: 'BARGE', label: 'Barge Booking', icon: Anchor },
    { id: 'COURIER', label: 'Courier Express', icon: Zap },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#12304A' }}>Mode Operations, Provider Bookings &amp; Capacity</h1>
          </div>
          <button style={btnOutline} onClick={load}><RefreshCw size={14} /> Refresh</button>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '12px' }}>
          {modeButtons.map((m) => {
            const Icon = m.icon;
            const active = modeTab === m.id;
            return (
              <button key={m.id} onClick={() => setModeTab(m.id as any)} style={active ? btnPrimary : btnOutline}>
                <Icon size={14} /> {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {notice && <div style={{ ...cardStyle, borderColor: '#2E8B57', color: '#2E8B57', fontWeight: 600, fontSize: '12.5px' }}>{notice}</div>}

      <div style={{ ...cardStyle, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
          <thead>
            <tr style={{ background: '#F5F7FA', borderBottom: '1px solid #DCE3EA', textAlign: 'left' }}>
              <th style={{ padding: '8px' }}>Leg #</th>
              <th style={{ padding: '8px' }}>Mode / Service</th>
              <th style={{ padding: '8px' }}>Route</th>
              <th style={{ padding: '8px' }}>Provider Booking Ref</th>
              <th style={{ padding: '8px' }}>Capacity</th>
              <th style={{ padding: '8px' }}>Status</th>
              <th style={{ padding: '8px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((l) => (
              <tr key={l.id} style={{ borderBottom: '1px solid #DCE3EA' }}>
                <td style={{ padding: '8px', fontWeight: 700 }}>Leg {l.leg_sequence} (Shp #{l.shipment})</td>
                <td style={{ padding: '8px' }}><Badge label={`${l.transport_mode} • ${l.service_level || 'STD'}`} tone="navy" /></td>
                <td style={{ padding: '8px' }}>{l.origin_location} → {l.destination_location}</td>
                <td style={{ padding: '8px', fontFamily: 'monospace' }}>{l.provider_booking_ref || 'Unbooked'}</td>
                <td style={{ padding: '8px' }}><Badge label={l.capacity_status || 'REQUESTED'} tone={l.capacity_status === 'CONFIRMED' ? 'success' : l.capacity_status === 'CANCELLED' ? 'danger' : 'warning'} /></td>
                <td style={{ padding: '8px' }}>{l.status}</td>
                <td style={{ padding: '8px', textAlign: 'right', display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                  <button style={btnTeal} onClick={async () => { const u = await tmsApi.bookLegCapacity(l.id, { capacity_status: 'CONFIRMED' }); setNotice(`Confirmed booking ${u.provider_booking_ref}`); load(); }}>Confirm</button>
                  <button style={btnOutline} onClick={async () => { await tmsApi.amendLegBooking(l.id, { mode_details: { amended_at: new Date().toISOString() } }); setNotice(`Amended Leg #${l.id}`); load(); }}>Amend</button>
                  <button style={btnOutline} onClick={async () => { await tmsApi.cancelLegBooking(l.id); setNotice(`Cancelled Leg #${l.id}`); load(); }}>Cancel</button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={7} style={{ padding: '20px', textAlign: 'center', color: '#5B6B7A' }}>No legs found for this mode.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================================================
// 3. TRANSPORT DOCUMENTS, VERSIONING & HOLDS
// ============================================================================
export const TmsDocumentsCompliancePage: React.FC = () => {
  const [docs, setDocs] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [form, setForm] = useState({ shipment: '', doc_type: 'HBL', document_number: `DOC-${Math.floor(10000 + Math.random() * 90000)}`, hold_reason: 'NONE' });
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [d, s] = await Promise.all([tmsApi.getDocuments(), tmsApi.getShipments()]);
    setDocs(d || []);
    setShipments(s || []);
    if (s?.[0]?.id) setForm((p) => ({ ...p, shipment: p.shipment || String(s[0].id) }));
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={cardStyle}>
        <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#12304A' }}>Transport Documents, Holds &amp; Version Control</h1>
      </div>

      {msg && <div style={{ ...cardStyle, borderColor: msg.type === 'ok' ? '#2E8B57' : '#D9534F', color: msg.type === 'ok' ? '#2E8B57' : '#D9534F', fontWeight: 600, fontSize: '12.5px' }}>{msg.text}</div>}

      <form
        style={{ ...cardStyle, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px', alignItems: 'end' }}
        onSubmit={async (e) => {
          e.preventDefault();
          await tmsApi.createDocument({ ...form, shipment: Number(form.shipment) });
          setMsg({ type: 'ok', text: `Created document ${form.document_number}` });
          setForm((p) => ({ ...p, document_number: `DOC-${Math.floor(10000 + Math.random() * 90000)}` }));
          load();
        }}
      >
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Shipment</label><select style={inputStyle} value={form.shipment} onChange={(e) => setForm({ ...form, shipment: e.target.value })}>{shipments.map((s) => <option key={s.id} value={s.id}>{s.shipment_number}</option>)}</select></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Document Type</label><select style={inputStyle} value={form.doc_type} onChange={(e) => setForm({ ...form, doc_type: e.target.value })}><option value="HBL">HBL</option><option value="MBL">MBL</option><option value="SEA_WAYBILL">Sea Waybill</option><option value="MAWB">MAWB</option><option value="HAWB">HAWB</option><option value="CMR">CMR</option><option value="RAIL_CIM">Rail CIM</option><option value="COURIER_LABEL">Courier Label</option><option value="MULTIMODAL_MTD">Multimodal MTD</option></select></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Document #</label><input required style={inputStyle} value={form.document_number} onChange={(e) => setForm({ ...form, document_number: e.target.value })} /></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Initial Hold</label><select style={inputStyle} value={form.hold_reason} onChange={(e) => setForm({ ...form, hold_reason: e.target.value })}><option value="NONE">No Hold</option><option value="CUSTOMS_HOLD">Customs Hold</option><option value="DOC_HOLD">Doc Hold</option><option value="PAYMENT_HOLD">Payment Hold</option></select></div>
        <button type="submit" style={btnPrimary}><Plus size={14} /> Issue Draft Doc</button>
      </form>

      <div style={{ ...cardStyle, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
          <thead><tr style={{ background: '#F5F7FA', borderBottom: '1px solid #DCE3EA', textAlign: 'left' }}><th style={{ padding: '8px' }}>Document #</th><th style={{ padding: '8px' }}>Shipment</th><th style={{ padding: '8px' }}>Type / Ver</th><th style={{ padding: '8px' }}>Hold</th><th style={{ padding: '8px' }}>Release Status</th><th style={{ padding: '8px', textAlign: 'right' }}>Actions</th></tr></thead>
          <tbody>
            {docs.map((d) => (
              <tr key={d.id} style={{ borderBottom: '1px solid #DCE3EA' }}>
                <td style={{ padding: '8px', fontWeight: 700 }}><FileText size={13} style={{ display: 'inline', marginRight: '5px' }} />{d.document_number}</td>
                <td style={{ padding: '8px' }}>{d.shipment_number}</td>
                <td style={{ padding: '8px' }}>{d.doc_type} (v{d.version})</td>
                <td style={{ padding: '8px' }}><Badge label={d.hold_reason} tone={d.hold_reason === 'NONE' ? 'success' : 'danger'} /></td>
                <td style={{ padding: '8px' }}><Badge label={d.is_released ? 'RELEASED (LOCKED)' : 'DRAFT'} tone={d.is_released ? 'success' : 'warning'} /></td>
                <td style={{ padding: '8px', textAlign: 'right', display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                  {d.hold_reason !== 'NONE' && <button style={btnOutline} onClick={async () => { await tmsApi.releaseDocumentHold(d.id); load(); }}>Clear Hold</button>}
                  {!d.is_released && <button style={btnTeal} onClick={async () => { try { await tmsApi.releaseDocument(d.id); setMsg({ type: 'ok', text: `Released ${d.document_number}` }); load(); } catch (e: any) { setMsg({ type: 'err', text: e?.response?.data?.detail || 'Release blocked' }); } }}>Release</button>}
                  <button style={btnOutline} onClick={async () => { const v = await tmsApi.amendDocumentVersion(d.id, 'Controlled revision'); setMsg({ type: 'ok', text: `Created ${v.document_number} v${v.version}` }); load(); }}>Amend (New Ver)</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================================================
// 4. WAREHOUSE / CFS / TERMINAL HANDOVER & CUSTODY
// ============================================================================
export const TmsHandoverCustodyPage: React.FC = () => {
  const [handovers, setHandovers] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [form, setForm] = useState({ shipment: '', handover_type: 'CFS_GATE_IN', location_name: 'Rotterdam CFS Terminal 2', from_party: 'Road Carrier', to_party: 'CFS Operator', tally_packages: 10, seal_number: 'SEAL-7781', condition_status: 'INTACT' });
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const [h, s] = await Promise.all([tmsApi.getHandovers(), tmsApi.getShipments()]);
    setHandovers(h || []);
    setShipments(s || []);
    if (s?.[0]?.id) setForm((p) => ({ ...p, shipment: p.shipment || String(s[0].id) }));
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={cardStyle}>
        <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#12304A' }}>Cargo Handover, CFS / Terminal Gate &amp; Custody Chain</h1>
      </div>
      {msg && <div style={{ ...cardStyle, borderColor: '#2E8B57', color: '#2E8B57', fontWeight: 600 }}>{msg}</div>}
      <form
        style={{ ...cardStyle, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px', alignItems: 'end' }}
        onSubmit={async (e) => {
          e.preventDefault();
          await tmsApi.recordHandover(Number(form.shipment), form);
          setMsg('Custody handover recorded & tracking updated.');
          load();
        }}
      >
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Shipment</label><select style={inputStyle} value={form.shipment} onChange={(e) => setForm({ ...form, shipment: e.target.value })}>{shipments.map((s) => <option key={s.id} value={s.id}>{s.shipment_number}</option>)}</select></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Event</label><select style={inputStyle} value={form.handover_type} onChange={(e) => setForm({ ...form, handover_type: e.target.value })}><option value="PICKUP_RECEIPT">Pickup</option><option value="CFS_GATE_IN">CFS Gate-In</option><option value="TERMINAL_LOAD">Terminal Load</option><option value="TRANSSHIPMENT">Transshipment</option><option value="TERMINAL_DISCHARGE">Discharge</option><option value="FINAL_DELIVERY">Final Handover</option></select></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Location</label><input style={inputStyle} value={form.location_name} onChange={(e) => setForm({ ...form, location_name: e.target.value })} /></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>From Party</label><input style={inputStyle} value={form.from_party} onChange={(e) => setForm({ ...form, from_party: e.target.value })} /></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>To Party</label><input style={inputStyle} value={form.to_party} onChange={(e) => setForm({ ...form, to_party: e.target.value })} /></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Tally Pkgs</label><input type="number" style={inputStyle} value={form.tally_packages} onChange={(e) => setForm({ ...form, tally_packages: Number(e.target.value) })} /></div>
        <button type="submit" style={btnPrimary}><Layers size={14} /> Confirm Custody</button>
      </form>

      <div style={{ ...cardStyle, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
          <thead><tr style={{ background: '#F5F7FA', borderBottom: '1px solid #DCE3EA', textAlign: 'left' }}><th style={{ padding: '8px' }}>Shipment</th><th style={{ padding: '8px' }}>Handover</th><th style={{ padding: '8px' }}>Location</th><th style={{ padding: '8px' }}>From → To</th><th style={{ padding: '8px' }}>Tally / Seal</th><th style={{ padding: '8px' }}>Condition</th></tr></thead>
          <tbody>
            {handovers.map((h) => (
              <tr key={h.id} style={{ borderBottom: '1px solid #DCE3EA' }}>
                <td style={{ padding: '8px', fontWeight: 700 }}>{h.shipment_number}</td>
                <td style={{ padding: '8px' }}>{h.handover_type}</td>
                <td style={{ padding: '8px' }}>{h.location_name}</td>
                <td style={{ padding: '8px' }}>{h.from_party} → <strong>{h.to_party}</strong></td>
                <td style={{ padding: '8px' }}>{h.tally_packages} pkg • {h.seal_number || '-'}</td>
                <td style={{ padding: '8px' }}><Badge label={h.condition_status} tone={h.condition_status === 'INTACT' ? 'success' : 'danger'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================================================
// 5. NETWORK MASTERS & MULTI-MODE RATE AGREEMENTS
// ============================================================================
export const TmsRatesMastersPage: React.FC = () => {
  const [locations, setLocations] = useState<any[]>([]);
  const [rates, setRates] = useState<any[]>([]);
  const [locForm, setLocForm] = useState({ code: '', name: '', location_type: 'PORT', country: '', city: '' });

  const load = useCallback(async () => {
    const [l, r] = await Promise.all([tmsApi.getLocations(), tmsApi.getRateAgreements()]);
    setLocations(l || []);
    setRates(r || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={cardStyle}>
        <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#12304A' }}>Multimodal Network Masters &amp; Rate Agreements</h1>
      </div>

      <form
        style={{ ...cardStyle, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px', alignItems: 'end' }}
        onSubmit={async (e) => {
          e.preventDefault();
          await tmsApi.createLocation(locForm);
          setLocForm({ code: '', name: '', location_type: 'PORT', country: '', city: '' });
          load();
        }}
      >
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>UN/LOCODE</label><input required style={inputStyle} value={locForm.code} onChange={(e) => setLocForm({ ...locForm, code: e.target.value })} placeholder="DEHAM" /></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Name</label><input required style={inputStyle} value={locForm.name} onChange={(e) => setLocForm({ ...locForm, name: e.target.value })} placeholder="Hamburg Terminal" /></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Type</label><select style={inputStyle} value={locForm.location_type} onChange={(e) => setLocForm({ ...locForm, location_type: e.target.value })}><option value="PORT">Port</option><option value="AIRPORT">Airport</option><option value="RAIL_TERMINAL">Rail Terminal</option><option value="BARGE_TERMINAL">Barge Terminal</option><option value="WAREHOUSE_CFS">Warehouse / CFS</option><option value="DEPOT">Depot</option></select></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>City</label><input required style={inputStyle} value={locForm.city} onChange={(e) => setLocForm({ ...locForm, city: e.target.value })} /></div>
        <div><label style={{ fontSize: '11px', fontWeight: 700 }}>Country</label><input required style={inputStyle} value={locForm.country} onChange={(e) => setLocForm({ ...locForm, country: e.target.value })} /></div>
        <button type="submit" style={btnPrimary}><MapPin size={14} /> Add Location</button>
      </form>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0, fontSize: '14.5px', color: '#12304A' }}>Ports, Airports, Rail &amp; Barge Terminals ({locations.length})</h3>
          {locations.map((l) => (
            <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #DCE3EA', fontSize: '12.5px' }}>
              <div><strong>{l.code}</strong> — {l.name} ({l.city}, {l.country})</div>
              <Badge label={l.location_type} tone="navy" />
            </div>
          ))}
        </div>

        <div style={cardStyle}>
          <h3 style={{ marginTop: 0, fontSize: '14.5px', color: '#12304A' }}>Buy / Sell Rate Agreements ({rates.length})</h3>
          {rates.map((r) => (
            <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #DCE3EA', fontSize: '12.5px' }}>
              <div><strong>{r.agreement_code}</strong> ({r.transport_mode}): {r.origin_code} → {r.destination_code}</div>
              <div>Buy ${r.buy_rate} / <strong>Sell ${r.sell_rate}</strong></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. CONTROL TOWER: EXCEPTIONS & INTEGRATION MONITOR
// ============================================================================
export const TmsControlTowerPage: React.FC = () => {
  const [exceptions, setExceptions] = useState<any[]>([]);
  const [integrations, setIntegrations] = useState<any[]>([]);

  const load = useCallback(async () => {
    const [ex, ig] = await Promise.all([tmsApi.getExceptions(), tmsApi.getIntegrations()]);
    setExceptions(ex || []);
    setIntegrations(ig || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={cardStyle}>
        <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#12304A' }}>Control Tower: Exceptions, Escalation &amp; Integration Monitor</h1>
      </div>

      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, fontSize: '14.5px', color: '#12304A' }}>Active Exceptions ({exceptions.length})</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
          <thead><tr style={{ background: '#F5F7FA', borderBottom: '1px solid #DCE3EA', textAlign: 'left' }}><th style={{ padding: '8px' }}>Shipment</th><th style={{ padding: '8px' }}>Exception</th><th style={{ padding: '8px' }}>Severity</th><th style={{ padding: '8px' }}>Status</th><th style={{ padding: '8px', textAlign: 'right' }}>Actions</th></tr></thead>
          <tbody>
            {exceptions.map((e) => (
              <tr key={e.id} style={{ borderBottom: '1px solid #DCE3EA' }}>
                <td style={{ padding: '8px', fontWeight: 700 }}>{e.shipment_number}</td>
                <td style={{ padding: '8px' }}>{e.exception_code}: {e.title}</td>
                <td style={{ padding: '8px' }}><Badge label={e.severity} tone={e.severity === 'CRITICAL' || e.severity === 'HIGH' ? 'danger' : 'warning'} /></td>
                <td style={{ padding: '8px' }}>{e.status}</td>
                <td style={{ padding: '8px', textAlign: 'right', display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                  {e.status !== 'RESOLVED' && (
                    <>
                      <button style={btnOutline} onClick={async () => { await tmsApi.escalateException(e.id, 'CRITICAL'); load(); }}>Escalate</button>
                      <button style={btnTeal} onClick={async () => { await tmsApi.resolveException(e.id, 'Resolved via Control Tower'); load(); }}>Resolve</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, fontSize: '14.5px', color: '#12304A' }}>Provider Integration Adapter Outbox ({integrations.length})</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
          <thead><tr style={{ background: '#F5F7FA', borderBottom: '1px solid #DCE3EA', textAlign: 'left' }}><th style={{ padding: '8px' }}>Adapter</th><th style={{ padding: '8px' }}>External Ref</th><th style={{ padding: '8px' }}>Mode</th><th style={{ padding: '8px' }}>Status</th><th style={{ padding: '8px', textAlign: 'right' }}>Action</th></tr></thead>
          <tbody>
            {integrations.map((ig) => (
              <tr key={ig.id} style={{ borderBottom: '1px solid #DCE3EA' }}>
                <td style={{ padding: '8px', fontWeight: 700 }}>{ig.adapter_type} ({ig.direction})</td>
                <td style={{ padding: '8px', fontFamily: 'monospace' }}>{ig.external_ref}</td>
                <td style={{ padding: '8px' }}><Badge label={ig.is_simulated ? 'SIMULATED ADAPTER' : 'LIVE'} tone={ig.is_simulated ? 'warning' : 'success'} /></td>
                <td style={{ padding: '8px' }}>{ig.status} (retries: {ig.retry_count})</td>
                <td style={{ padding: '8px', textAlign: 'right' }}><button style={btnOutline} onClick={async () => { await tmsApi.retryIntegration(ig.id); load(); }}>Retry</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================================================
// 7. CUSTOMER, AGENT & CARRIER PORTALS
// ============================================================================
export const TmsPortalsPage: React.FC = () => {
  const [portal, setPortal] = useState<'CUSTOMER' | 'AGENT' | 'CARRIER'>('CUSTOMER');
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    tmsApi.getPortalView(portal).then(setData).catch(console.error);
  }, [portal]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#12304A' }}>Partner &amp; Customer Portals (Organization-Isolated)</h1>
          <div style={{ fontSize: '12.5px', color: '#5B6B7A' }}>Tenant Scope: {data?.company_name || 'Loading...'}</div>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          {(['CUSTOMER', 'AGENT', 'CARRIER'] as const).map((p) => (
            <button key={p} onClick={() => setPortal(p)} style={portal === p ? btnPrimary : btnOutline}>
              {p === 'CUSTOMER' ? 'Customer / Shipper Portal' : p === 'AGENT' ? 'Overseas Agent Portal' : 'Carrier / Provider Portal'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0, fontSize: '14.5px', color: '#12304A' }}>Scoped Shipments ({data?.shipments?.length || 0})</h3>
          {(data?.shipments || []).map((s: any) => (
            <div key={s.id} style={{ padding: '7px 0', borderBottom: '1px solid #DCE3EA', fontSize: '12.5px', display: 'flex', justifyContent: 'space-between' }}>
              <span><strong>{s.shipment_number}</strong> • {s.origin_hub} → {s.destination_hub}</span>
              <Badge label={s.status} tone="info" />
            </div>
          ))}
        </div>

        <div style={cardStyle}>
          <h3 style={{ marginTop: 0, fontSize: '14.5px', color: '#12304A' }}>
            {portal === 'CARRIER' ? `Assigned Legs (${data?.legs?.length || 0})` : `Documents (${data?.documents?.length || 0})`}
          </h3>
          {portal === 'CARRIER' ? (data?.legs || []).map((l: any) => (
            <div key={l.id} style={{ padding: '7px 0', borderBottom: '1px solid #DCE3EA', fontSize: '12.5px', display: 'flex', justifyContent: 'space-between' }}>
              <span>Leg {l.leg_sequence} ({l.transport_mode}): {l.origin_location} → {l.destination_location}</span>
              <Badge label={l.capacity_status || l.status} tone="navy" />
            </div>
          )) : (data?.documents || []).map((d: any) => (
            <div key={d.id} style={{ padding: '7px 0', borderBottom: '1px solid #DCE3EA', fontSize: '12.5px', display: 'flex', justifyContent: 'space-between' }}>
              <span><strong>{d.document_number}</strong> ({d.doc_type} v{d.version})</span>
              <Badge label={d.is_released ? 'Released' : d.hold_reason} tone={d.is_released ? 'success' : 'warning'} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

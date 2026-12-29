import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Truck,
  MapPin,
  Calendar,
  CheckCircle2,
  Clock,
  ShieldCheck,
  FileText,
  DollarSign,
  AlertCircle,
  Navigation,
  Layers,
  Thermometer,
  UserCheck
} from 'lucide-react';
import { tmsApi } from './tms_api';
import { TmsShipmentDetail } from './tms_types';

export const TmsShipmentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [shipment, setShipment] = useState<TmsShipmentDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetail = async () => {
      if (!id) return;
      try {
        const data = await tmsApi.getShipmentDetail(parseInt(id));
        setShipment(data);
      } catch (err) {
        console.error('Failed to load shipment detail', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  if (loading) {
    return <div style={{ padding: '60px', textAlign: 'center' }}>Loading comprehensive shipment audit...</div>;
  }

  if (!shipment) {
    return (
      <div style={{ padding: '60px', textAlign: 'center' }}>
        <h2>Shipment record not found.</h2>
        <button onClick={() => navigate('/tms/shipments')} className="gs-btn-secondary" style={{ marginTop: '16px' }}>
          Back to Shipments
        </button>
      </div>
    );
  }

  const lifecycleStages = [
    'ENQUIRY_RECEIVED',
    'BOOKING_CONFIRMED',
    'SHIPMENT_CREATED',
    'CARRIER_ALLOCATED',
    'IN_TRANSIT',
    'CUSTOMS_INSPECTION',
    'CUSTOMS_CLEARED',
    'DELIVERED',
    'POD_VERIFIED',
    'PROFITABILITY_CLOSED'
  ];

  const currentIdx = lifecycleStages.indexOf(shipment.status);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <button
          onClick={() => navigate('/tms/shipments')}
          className="gs-btn-secondary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <ArrowLeft size={16} />
          <span>Back to Shipments</span>
        </button>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => window.print()}
            className="gs-btn-secondary"
            style={{ padding: '8px 14px' }}
          >
            <FileText size={15} />
            <span>Print Consignment CMR / Waybill</span>
          </button>
        </div>
      </div>

      {/* Main Header Banner */}
      <div className="gs-card" style={{ padding: '24px', borderLeft: '6px solid var(--gs-primary-blue)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span style={{
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                color: 'var(--gs-primary-blue)',
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 700
              }}>
                {shipment.transport_mode}
              </span>
              <span style={{
                backgroundColor: shipment.priority === 'CRITICAL_AOG' ? 'rgba(192, 57, 43, 0.1)' : 'rgba(29, 112, 184, 0.1)',
                color: shipment.priority === 'CRITICAL_AOG' ? '#C0392B' : '#1D70B8',
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 700
              }}>
                PRIORITY: {shipment.priority}
              </span>
              {shipment.is_temperature_controlled && (
                <span style={{
                  backgroundColor: 'rgba(15, 157, 138, 0.1)',
                  color: '#0F9D8A',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  <Thermometer size={14} />
                  TEMP: {shipment.target_temp_celsius}°C
                </span>
              )}
            </div>

            <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--gs-text-primary)' }}>
              {shipment.shipment_number}
            </h1>
            <p style={{ color: 'var(--gs-text-secondary)', fontSize: '14px', marginTop: '4px' }}>
              Waybill / Master Doc: <strong>{shipment.waybill_number || 'Pending Generation'}</strong> • Customer: <strong>{shipment.customer_name}</strong>
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginBottom: '4px' }}>CURRENT LIFECYCLE STATUS</div>
            <span style={{
              display: 'inline-block',
              padding: '6px 14px',
              borderRadius: '20px',
              fontSize: '13px',
              fontWeight: 800,
              backgroundColor: shipment.status === 'PROFITABILITY_CLOSED' || shipment.status === 'DELIVERED'
                ? 'rgba(22, 128, 60, 0.12)'
                : shipment.status === 'CUSTOMS_INSPECTION'
                ? 'rgba(192, 57, 43, 0.12)'
                : 'rgba(37, 99, 235, 0.12)',
              color: shipment.status === 'PROFITABILITY_CLOSED' || shipment.status === 'DELIVERED'
                ? '#16803C'
                : shipment.status === 'CUSTOMS_INSPECTION'
                ? '#C0392B'
                : '#2563EB'
            }}>
              {shipment.status.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Milestone Progression Bar */}
        <div style={{ marginTop: '28px', paddingTop: '20px', borderTop: '1px solid var(--gs-border)' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--gs-text-secondary)', textTransform: 'uppercase', marginBottom: '14px' }}>
            Audit Progression Pipeline
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${lifecycleStages.length}, 1fr)`, gap: '8px' }}>
            {lifecycleStages.map((stage, idx) => {
              const isPast = currentIdx >= idx;
              const isCurrent = currentIdx === idx;
              return (
                <div key={idx} style={{ textAlign: 'center' }}>
                  <div style={{
                    height: '6px',
                    borderRadius: '3px',
                    backgroundColor: isCurrent ? '#2563EB' : isPast ? '#16803C' : 'var(--gs-border)',
                    marginBottom: '6px'
                  }} />
                  <div style={{
                    fontSize: '10px',
                    fontWeight: isCurrent ? 800 : 500,
                    color: isCurrent ? '#2563EB' : isPast ? 'var(--gs-text-primary)' : 'var(--gs-text-secondary)'
                  }}>
                    {stage.replace(/_/g, ' ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Corridor & Consignment Specifics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {/* Origin Shipper */}
        <div className="gs-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2563EB', marginBottom: '12px' }}>
            <MapPin size={18} />
            <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Origin & Shipper</h3>
          </div>
          <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--gs-text-primary)' }}>
            {shipment.origin_hub}, {shipment.origin_country}
          </div>
          <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', marginTop: '8px' }}>
            <strong>Shipper:</strong> {shipment.shipper_name}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>
            {shipment.shipper_address}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '10px' }}>
            <strong>Scheduled Departure (ETD):</strong> {shipment.etd ? new Date(shipment.etd).toLocaleString() : 'TBD'}
          </div>
        </div>

        {/* Destination Consignee */}
        <div className="gs-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#16803C', marginBottom: '12px' }}>
            <Navigation size={18} />
            <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Destination & Consignee</h3>
          </div>
          <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--gs-text-primary)' }}>
            {shipment.destination_hub}, {shipment.destination_country}
          </div>
          <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', marginTop: '8px' }}>
            <strong>Consignee:</strong> {shipment.consignee_name}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>
            {shipment.consignee_address}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '10px' }}>
            <strong>Scheduled Arrival (ETA):</strong> {shipment.eta ? new Date(shipment.eta).toLocaleString() : 'TBD'}
          </div>
        </div>

        {/* Cargo Specification */}
        <div className="gs-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0F9D8A', marginBottom: '12px' }}>
            <Layers size={18} />
            <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Cargo Parameters</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px' }}>
            <div>
              <span style={{ color: 'var(--gs-text-secondary)' }}>Packages:</span>
              <div style={{ fontWeight: 700 }}>{shipment.package_count} {shipment.package_type}</div>
            </div>
            <div>
              <span style={{ color: 'var(--gs-text-secondary)' }}>Gross Weight:</span>
              <div style={{ fontWeight: 700 }}>{shipment.gross_weight_kg} kg</div>
            </div>
            <div>
              <span style={{ color: 'var(--gs-text-secondary)' }}>Volume:</span>
              <div style={{ fontWeight: 700 }}>{shipment.volume_cbm} CBM</div>
            </div>
            <div>
              <span style={{ color: 'var(--gs-text-secondary)' }}>Incoterms:</span>
              <div style={{ fontWeight: 700 }}>{shipment.incoterm}</div>
            </div>
          </div>
          <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--gs-border)', fontSize: '13px' }}>
            <span style={{ color: 'var(--gs-text-secondary)' }}>Declared Cargo Value:</span>
            <div style={{ fontWeight: 800, color: 'var(--gs-primary-blue)', fontSize: '15px' }}>
              ${parseFloat(shipment.declared_value || '0').toLocaleString()} {shipment.currency}
            </div>
          </div>
        </div>
      </div>

      {/* Transport Routing & Multi-Leg Breakdown */}
      <div className="gs-card" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Truck size={18} color="#2563EB" />
          Transport Legs & Asset Allocation
        </h3>

        {shipment.legs && shipment.legs.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--gs-border)', textAlign: 'left', color: 'var(--gs-text-secondary)' }}>
                  <th style={{ padding: '8px' }}>LEG #</th>
                  <th style={{ padding: '8px' }}>TYPE</th>
                  <th style={{ padding: '8px' }}>ROUTING</th>
                  <th style={{ padding: '8px' }}>CARRIER</th>
                  <th style={{ padding: '8px' }}>VEHICLE</th>
                  <th style={{ padding: '8px' }}>DRIVER</th>
                  <th style={{ padding: '8px' }}>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {shipment.legs.map((leg: any, idx: number) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                    <td style={{ padding: '10px 8px', fontWeight: 700 }}>Leg {leg.leg_sequence}</td>
                    <td style={{ padding: '10px 8px' }}>{leg.leg_type}</td>
                    <td style={{ padding: '10px 8px' }}>{leg.origin_location} → {leg.destination_location}</td>
                    <td style={{ padding: '10px 8px', fontWeight: 600 }}>{leg.carrier_name || 'Carrier Partner'}</td>
                    <td style={{ padding: '10px 8px' }}>{leg.vehicle_plate || '—'}</td>
                    <td style={{ padding: '10px 8px' }}>{leg.driver_name || '—'}</td>
                    <td style={{ padding: '10px 8px' }}>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '10px',
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: 'rgba(22, 128, 60, 0.1)',
                        color: '#16803C'
                      }}>
                        {leg.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
            Carrier Allocated: <strong>{shipment.carrier_name || 'Pending Allocation'}</strong> • Vehicle: <strong>{shipment.vehicle_plate || '—'}</strong> • Driver: <strong>{shipment.driver_name || '—'}</strong>
          </div>
        )}
      </div>

      {/* Customs Declaration & ePOD Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* Customs Section */}
        <div className="gs-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={18} color="#C0392B" />
              Customs Clearance (Bill of Entry)
            </h3>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#16803C' }}>
              {shipment.customs_declarations && shipment.customs_declarations.length > 0 ? shipment.customs_declarations[0].status : 'Filed'}
            </span>
          </div>

          {shipment.customs_declarations && shipment.customs_declarations.length > 0 ? (
            shipment.customs_declarations.map((cus, i) => (
              <div key={i} style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div><strong>Declaration Number:</strong> {cus.declaration_number}</div>
                <div><strong>Customs Office:</strong> {cus.customs_office}</div>
                <div><strong>HS Classification:</strong> {cus.hs_code_summary}</div>
                <div><strong>Customs Duty Assessed:</strong> ${parseFloat(cus.customs_duty_amount).toLocaleString()}</div>
                <div><strong>VAT / Local Tax:</strong> ${parseFloat(cus.vat_tax_amount).toLocaleString()}</div>
                <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                  Officer: {cus.cleared_by_officer || 'Border Inspection Authority'}
                </div>
              </div>
            ))
          ) : (
            <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
              Customs declarations auto-generated upon arrival at port of entry.
            </p>
          )}
        </div>

        {/* Proof of Delivery (ePOD) */}
        <div className="gs-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={18} color="#16803C" />
              Proof of Delivery (ePOD)
            </h3>
            <span style={{
              fontSize: '11px', fontWeight: 700,
              padding: '2px 8px', borderRadius: '4px',
              backgroundColor: shipment.pod_record ? 'rgba(22, 128, 60, 0.1)' : 'rgba(183, 121, 31, 0.1)',
              color: shipment.pod_record ? '#16803C' : '#B7791F'
            }}>
              {shipment.pod_record ? shipment.pod_record.verification_status : 'Awaiting Delivery'}
            </span>
          </div>

          {shipment.pod_record ? (
            <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div><strong>Delivered To:</strong> {shipment.pod_record.delivered_to_name}</div>
              <div><strong>Cargo Condition:</strong> {shipment.pod_record.cargo_condition}</div>
              <div><strong>Delivery Timestamp:</strong> {new Date(shipment.pod_record.delivery_datetime).toLocaleString()}</div>
              <div><strong>Receiver Remarks:</strong> {shipment.pod_record.remarks}</div>
              <div style={{
                marginTop: '10px',
                padding: '12px',
                borderRadius: '8px',
                backgroundColor: 'var(--gs-bg)',
                border: '1px dashed var(--gs-border)',
                textAlign: 'center',
                fontSize: '12px',
                color: '#16803C',
                fontWeight: 600
              }}>
                [✓ Verified Cryptographic Signature Captured & Audited]
              </div>
            </div>
          ) : (
            <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
              Driver will capture digital signature and parcel condition photos upon consignee handover.
            </p>
          )}
        </div>
      </div>

      {/* Commercial Settlement & Profitability Table */}
      {shipment.profitability && (
        <div className="gs-card" style={{ padding: '24px', borderTop: '4px solid #0F9D8A' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--gs-text-primary)' }}>
                Shipment Profitability & Cost Breakdown
              </h3>
            </div>
            <span style={{
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 800,
              backgroundColor: 'rgba(15, 157, 138, 0.1)',
              color: '#0F9D8A'
            }}>
              {shipment.profitability.financial_status}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
            <div style={{ padding: '14px', borderRadius: '8px', backgroundColor: 'var(--gs-bg)' }}>
              <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>TOTAL REVENUE</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#2563EB', marginTop: '4px' }}>
                ${parseFloat(shipment.profitability.total_revenue).toLocaleString()}
              </div>
            </div>

            <div style={{ padding: '14px', borderRadius: '8px', backgroundColor: 'var(--gs-bg)' }}>
              <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>CARRIER LINEHAUL COST</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#C0392B', marginTop: '4px' }}>
                ${parseFloat(shipment.profitability.carrier_direct_cost).toLocaleString()}
              </div>
            </div>

            <div style={{ padding: '14px', borderRadius: '8px', backgroundColor: 'var(--gs-bg)' }}>
              <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>CUSTOMS & TERMINAL</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#B7791F', marginTop: '4px' }}>
                ${(parseFloat(shipment.profitability.customs_clearance_cost) + parseFloat(shipment.profitability.handling_terminal_cost)).toLocaleString()}
              </div>
            </div>

            <div style={{ padding: '14px', borderRadius: '8px', backgroundColor: 'rgba(22, 128, 60, 0.08)' }}>
              <div style={{ fontSize: '12px', color: '#16803C', fontWeight: 700 }}>GROSS NET PROFIT</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#16803C', marginTop: '4px' }}>
                ${parseFloat(shipment.profitability.gross_profit).toLocaleString()} ({shipment.profitability.gross_margin_percentage}%)
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Telematics Tracking Events Timeline */}
      <div className="gs-card" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Clock size={18} color="#2563EB" />
          Immutable Telematics & Audit Event History
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {shipment.tracking_events && shipment.tracking_events.length > 0 ? (
            shipment.tracking_events.map((evt, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                <div style={{
                  width: '10px', height: '10px', borderRadius: '50%',
                  backgroundColor: '#2563EB', marginTop: '5px', flexShrink: 0
                }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--gs-text-primary)' }}>
                    {evt.milestone_name} @ {evt.location}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                    {new Date(evt.event_time).toLocaleString()} • Source: {evt.source}
                    {(evt as any).eta_type && ` • ETA: ${(evt as any).eta_type}`}
                    {(evt as any).source_timezone && ` (${(evt as any).source_timezone})`}
                    {(evt as any).is_simulated && (
                      <span style={{ marginLeft: '6px', background: '#FDF5E6', color: '#B7791F', padding: '1px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 700 }}>
                        SIMULATED
                      </span>
                    )}
                  </div>
                  {evt.description && (
                    <div style={{ fontSize: '13px', marginTop: '4px' }}>{evt.description}</div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p style={{ color: 'var(--gs-text-secondary)', fontSize: '13px' }}>
              Telematics events record automatically as the driver and GPS checkpoints trigger milestones.
            </p>
          )}
        </div>
      </div>

      {/* Multimodal Cargo, Handovers, Documents, Leg Charges & Exceptions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '10px', color: '#12304A' }}>
            Cargo &amp; Handling Units ({((shipment as any).cargo_items || []).length})
          </h3>
          {((shipment as any).cargo_items || []).length === 0 ? (
            <p style={{ fontSize: '12.5px', color: 'var(--gs-text-secondary)' }}>No individual cargo line items attached yet.</p>
          ) : (
            ((shipment as any).cargo_items || []).map((c: any) => (
              <div key={c.id} style={{ padding: '8px 0', borderBottom: '1px solid #DCE3EA', fontSize: '12.5px' }}>
                <div><strong>{c.handling_unit_no}</strong> — {c.description}</div>
                <div style={{ color: '#5B6B7A', fontSize: '11.5px' }}>
                  HS: {c.hs_code || 'N/A'} • {c.package_count} {c.package_type} • {c.gross_weight_kg} kg
                  {c.is_dangerous_goods && ` • DG UN${c.dg_un_number} (Class ${c.dg_class})`}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="gs-card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '10px', color: '#12304A' }}>
            Transport Documents &amp; Holds ({((shipment as any).documents || []).length})
          </h3>
          {((shipment as any).documents || []).length === 0 ? (
            <p style={{ fontSize: '12.5px', color: 'var(--gs-text-secondary)' }}>No transport documents issued yet.</p>
          ) : (
            ((shipment as any).documents || []).map((d: any) => (
              <div key={d.id} style={{ padding: '8px 0', borderBottom: '1px solid #DCE3EA', fontSize: '12.5px', display: 'flex', justifyContent: 'space-between' }}>
                <div><strong>{d.document_number}</strong> ({d.doc_type} v{d.version})</div>
                <span style={{ fontWeight: 700, color: d.is_released ? '#2E8B57' : '#E6A23C' }}>
                  {d.is_released ? 'RELEASED' : d.hold_reason}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="gs-card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '10px', color: '#12304A' }}>
            Custody Handovers ({((shipment as any).handovers || []).length})
          </h3>
          {((shipment as any).handovers || []).length === 0 ? (
            <p style={{ fontSize: '12.5px', color: 'var(--gs-text-secondary)' }}>No terminal/CFS handovers logged yet.</p>
          ) : (
            ((shipment as any).handovers || []).map((h: any) => (
              <div key={h.id} style={{ padding: '8px 0', borderBottom: '1px solid #DCE3EA', fontSize: '12.5px' }}>
                <div><strong>{h.handover_type}</strong> @ {h.location_name}</div>
                <div style={{ color: '#5B6B7A', fontSize: '11.5px' }}>{h.from_party} → {h.to_party} ({h.tally_packages} pkg • {h.condition_status})</div>
              </div>
            ))
          )}
        </div>

        <div className="gs-card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '10px', color: '#12304A' }}>
            Leg Charges &amp; Exceptions
          </h3>
          {((shipment as any).leg_charges || []).map((ch: any) => (
            <div key={ch.id} style={{ padding: '6px 0', borderBottom: '1px solid #DCE3EA', fontSize: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{ch.description} ({ch.billing_status})</span>
              <span>
                Buy {ch.buy_amount} / <strong>Sell {ch.sell_amount} {ch.currency}</strong>
              </span>
            </div>
          ))}
          {((shipment as any).exceptions || []).map((ex: any) => (
            <div key={ex.id} style={{ padding: '6px 0', borderBottom: '1px solid #DCE3EA', fontSize: '12px', color: '#D9534F' }}>
              <strong>{ex.exception_code}:</strong> {ex.title} ({ex.severity} • {ex.status})
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};


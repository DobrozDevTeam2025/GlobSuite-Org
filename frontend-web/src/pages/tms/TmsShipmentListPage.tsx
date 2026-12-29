import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck,
  Search,
  Filter,
  Plus,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  FileText,
  DollarSign,
  ChevronRight,
  X
} from 'lucide-react';
import { tmsApi } from './tms_api';
import { TmsShipmentListItem, TmsCarrier, TmsVehicle, TmsDriver } from './tms_types';

export const TmsShipmentListPage: React.FC = () => {
  const navigate = useNavigate();
  const [shipments, setShipments] = useState<TmsShipmentListItem[]>([]);
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals state
  const [activeModal, setActiveModal] = useState<'allocate' | 'milestone' | 'pod' | null>(null);
  const [selectedShipment, setSelectedShipment] = useState<TmsShipmentListItem | null>(null);

  // Allocation form state
  const [carriers, setCarriers] = useState<TmsCarrier[]>([]);
  const [vehicles, setVehicles] = useState<TmsVehicle[]>([]);
  const [drivers, setDrivers] = useState<TmsDriver[]>([]);
  const [selectedCarrier, setSelectedCarrier] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [selectedDriver, setSelectedDriver] = useState('');

  // Milestone form state
  const [milestoneCode, setMilestoneCode] = useState('IN_TRANSIT');
  const [milestoneName, setMilestoneName] = useState('Linehaul In-Transit');
  const [milestoneLocation, setMilestoneLocation] = useState('');
  const [milestoneDesc, setMilestoneDesc] = useState('');

  // POD form state
  const [podReceiver, setPodReceiver] = useState('');
  const [podCondition, setPodCondition] = useState('INTACT');
  const [podRemarks, setPodRemarks] = useState('');

  const loadShipments = async () => {
    setLoading(true);
    try {
      const data = await tmsApi.getShipments({
        search: search || undefined,
        transport_mode: modeFilter || undefined,
        status: statusFilter || undefined,
      });
      setShipments(data);
    } catch (err) {
      console.error('Failed to load shipments', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShipments();
  }, [modeFilter, statusFilter]);

  const openAllocateModal = async (shp: TmsShipmentListItem) => {
    setSelectedShipment(shp);
    setActiveModal('allocate');
    try {
      const [c, v, d] = await Promise.all([
        tmsApi.getCarriers(),
        tmsApi.getVehicles(),
        tmsApi.getDrivers()
      ]);
      setCarriers(c);
      setVehicles(v);
      setDrivers(d);
      if (c.length > 0) setSelectedCarrier(c[0].id.toString());
      if (v.length > 0) setSelectedVehicle(v[0].id.toString());
      if (d.length > 0) setSelectedDriver(d[0].id.toString());
    } catch (err) {
      console.error(err);
    }
  };

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShipment) return;
    try {
      await tmsApi.allocateTransport(selectedShipment.id, {
        carrier_id: parseInt(selectedCarrier),
        vehicle_id: selectedVehicle ? parseInt(selectedVehicle) : undefined,
        driver_id: selectedDriver ? parseInt(selectedDriver) : undefined
      });
      setActiveModal(null);
      loadShipments();
    } catch (err) {
      alert('Failed to allocate transport');
    }
  };

  const openMilestoneModal = (shp: TmsShipmentListItem) => {
    setSelectedShipment(shp);
    setMilestoneLocation(shp.destination_hub);
    setMilestoneDesc(`Consignment telematics update at ${shp.origin_hub} corridor.`);
    setActiveModal('milestone');
  };

  const handleMilestoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShipment) return;
    try {
      await tmsApi.postMilestone(selectedShipment.id, {
        milestone_code: milestoneCode,
        milestone_name: milestoneName,
        location: milestoneLocation,
        description: milestoneDesc
      });
      setActiveModal(null);
      loadShipments();
    } catch (err) {
      alert('Failed to post milestone');
    }
  };

  const openPodModal = (shp: TmsShipmentListItem) => {
    setSelectedShipment(shp);
    setPodReceiver('Receiving Dock Supervisor');
    setPodRemarks('Consignment inspected, intact and signed electronically.');
    setActiveModal('pod');
  };

  const handlePodSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShipment) return;
    try {
      await tmsApi.verifyPod(selectedShipment.id, {
        delivered_to_name: podReceiver,
        cargo_condition: podCondition,
        remarks: podRemarks
      });
      setActiveModal(null);
      loadShipments();
    } catch (err) {
      alert('Failed to record POD');
    }
  };

  const handleCommercialClosure = async (id: number) => {
    if (!confirm('Execute commercial settlement, generate invoice, vendor bill and lock profitability?')) return;
    try {
      await tmsApi.generateCommercialClosure(id);
      loadShipments();
    } catch (err) {
      alert('Failed to execute commercial closure');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--gs-text-primary)' }}>
            Consignments & Master Shipments
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => navigate('/tms/commercial')} className="gs-btn-primary" style={{ padding: '8px 16px' }}>
            <Plus size={16} />
            <span>Create Enquiry / Booking</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="gs-card" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--gs-text-secondary)' }} />
            <input
              type="text"
              className="gs-input"
              style={{ paddingLeft: '36px' }}
              placeholder="Search shipment number, waybill, customer or corridor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadShipments()}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <select
              className="gs-input"
              style={{ width: '180px' }}
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
            >
              <option value="">All Transport Modes</option>
              <option value="ROAD_FTL">Road Freight (FTL)</option>
              <option value="ROAD_LTL">Road Freight (LTL)</option>
              <option value="OCEAN_FCL">Ocean Freight (FCL)</option>
              <option value="OCEAN_LCL">Ocean Freight (LCL)</option>
              <option value="AIR_FREIGHT">Air Cargo Freight</option>
              <option value="MULTIMODAL">Multimodal Freight</option>
            </select>

            <select
              className="gs-input"
              style={{ width: '190px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Lifecycle Statuses</option>
              <option value="SHIPMENT_CREATED">Shipment Created</option>
              <option value="CARRIER_ALLOCATED">Carrier Allocated</option>
              <option value="IN_TRANSIT">In Transit</option>
              <option value="CUSTOMS_INSPECTION">Customs Inspection</option>
              <option value="DELIVERED">Delivered</option>
              <option value="POD_VERIFIED">POD Verified</option>
              <option value="PROFITABILITY_CLOSED">Profitability Closed</option>
            </select>

            <button onClick={loadShipments} className="gs-btn-secondary" style={{ padding: '8px 16px' }}>
              Filter
            </button>
          </div>
        </div>
      </div>

      {/* Main Shipments Data Table */}
      <div className="gs-card" style={{ padding: '20px' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--gs-border)', textAlign: 'left', color: 'var(--gs-text-secondary)' }}>
                <th style={{ padding: '12px 10px' }}>SHIPMENT #</th>
                <th style={{ padding: '12px 10px' }}>CUSTOMER / SHIPPER</th>
                <th style={{ padding: '12px 10px' }}>CORRIDOR</th>
                <th style={{ padding: '12px 10px' }}>MODE</th>
                <th style={{ padding: '12px 10px' }}>STATUS</th>
                <th style={{ padding: '12px 10px' }}>ALLOCATED ASSET</th>
                <th style={{ padding: '12px 10px' }}>MARGIN</th>
                <th style={{ padding: '12px 10px', textAlign: 'right' }}>LIFECYCLE ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: 'var(--gs-text-secondary)' }}>
                    Loading consignments from GlobSuite database...
                  </td>
                </tr>
              ) : shipments.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: 'var(--gs-text-secondary)' }}>
                    No shipments matching your filter criteria.
                  </td>
                </tr>
              ) : (
                shipments.map((shp) => (
                  <tr
                    key={shp.id}
                    onClick={() => navigate(`/tms/shipments/${shp.id}`)}
                    style={{ borderBottom: '1px solid var(--gs-border)', cursor: 'pointer' }}
                    className="hover:bg-slate-50"
                  >
                    <td style={{ padding: '12px 10px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--gs-primary-blue)' }}>{shp.shipment_number}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>{shp.waybill_number || 'No Waybill'}</div>
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <div style={{ fontWeight: 600 }}>{shp.customer_name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>{shp.shipper_name}</div>
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <div style={{ fontWeight: 600 }}>{shp.origin_hub} → {shp.destination_hub}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        {shp.gross_weight_kg} kg • {shp.package_count} pkgs
                      </div>
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '3px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 600,
                        backgroundColor: 'var(--gs-bg)',
                        border: '1px solid var(--gs-border)'
                      }}>
                        {shp.transport_mode}
                      </span>
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: shp.status === 'PROFITABILITY_CLOSED' || shp.status === 'DELIVERED'
                          ? 'rgba(22, 128, 60, 0.1)'
                          : shp.status === 'CUSTOMS_INSPECTION'
                          ? 'rgba(192, 57, 43, 0.1)'
                          : 'rgba(37, 99, 235, 0.1)',
                        color: shp.status === 'PROFITABILITY_CLOSED' || shp.status === 'DELIVERED'
                          ? '#16803C'
                          : shp.status === 'CUSTOMS_INSPECTION'
                          ? '#C0392B'
                          : '#2563EB'
                      }}>
                        {shp.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <div style={{ fontWeight: 600 }}>{shp.carrier_name || 'Unassigned'}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        {shp.driver_name ? `Driver: ${shp.driver_name}` : (shp.vehicle_plate || 'No Asset')}
                      </div>
                    </td>
                    <td style={{ padding: '12px 10px', fontWeight: 700, color: '#0F9D8A' }}>
                      {shp.profit_margin !== null ? `${shp.profit_margin}%` : 'Pending'}
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        {shp.status === 'SHIPMENT_CREATED' && (
                          <button
                            onClick={() => openAllocateModal(shp)}
                            className="gs-btn-primary"
                            style={{ fontSize: '11px', padding: '4px 8px' }}
                          >
                            Allocate
                          </button>
                        )}

                        {['CARRIER_ALLOCATED', 'PICKED_UP', 'IN_TRANSIT'].includes(shp.status) && (
                          <button
                            onClick={() => openMilestoneModal(shp)}
                            className="gs-btn-secondary"
                            style={{ fontSize: '11px', padding: '4px 8px' }}
                          >
                            Milestone
                          </button>
                        )}

                        {['IN_TRANSIT', 'CUSTOMS_CLEARED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(shp.status) && !shp.has_pod && (
                          <button
                            onClick={() => openPodModal(shp)}
                            className="gs-btn-primary"
                            style={{ fontSize: '11px', padding: '4px 8px', backgroundColor: '#16803C' }}
                          >
                            Verify ePOD
                          </button>
                        )}

                        {shp.status === 'POD_VERIFIED' && (
                          <button
                            onClick={() => handleCommercialClosure(shp.id)}
                            className="gs-btn-primary"
                            style={{ fontSize: '11px', padding: '4px 8px', backgroundColor: '#0F9D8A' }}
                          >
                            Close & Bill
                          </button>
                        )}

                        <button
                          onClick={() => navigate(`/tms/shipments/${shp.id}`)}
                          className="gs-btn-secondary"
                          style={{ fontSize: '11px', padding: '4px 8px' }}
                        >
                          Audit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ALLOCATE TRANSPORT MODAL */}
      {activeModal === 'allocate' && selectedShipment && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '520px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
                Allocate Carrier & Vehicle Asset
              </h2>
              <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', marginBottom: '16px' }}>
              Shipment: <strong>{selectedShipment.shipment_number}</strong> ({selectedShipment.origin_hub} → {selectedShipment.destination_hub})
            </p>

            <form onSubmit={handleAllocateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  Select Contract Carrier
                </label>
                <select
                  className="gs-input"
                  value={selectedCarrier}
                  onChange={(e) => setSelectedCarrier(e.target.value)}
                  required
                >
                  {carriers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.carrier_type}) - Rating: {c.rating}★</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  Assign Fleet Vehicle
                </label>
                <select
                  className="gs-input"
                  value={selectedVehicle}
                  onChange={(e) => setSelectedVehicle(e.target.value)}
                >
                  <option value="">-- No vehicle (Handed to carrier linehaul) --</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.plate_number} - {v.vehicle_type} ({v.current_location})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  Assign Commercial Driver
                </label>
                <select
                  className="gs-input"
                  value={selectedDriver}
                  onChange={(e) => setSelectedDriver(e.target.value)}
                >
                  <option value="">-- No driver (Third party managed) --</option>
                  {drivers.map(d => (
                    <option key={d.id} value={d.id}>{d.full_name} ({d.driver_code}) - Lic: {d.license_number}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" onClick={() => setActiveModal(null)} className="gs-btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="gs-btn-primary">
                  Confirm Allocation & Generate Legs
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD TELEMATICS MILESTONE MODAL */}
      {activeModal === 'milestone' && selectedShipment && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '500px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Record Telematics Milestone</h2>
              <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleMilestoneSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  Milestone Code
                </label>
                <select
                  className="gs-input"
                  value={milestoneCode}
                  onChange={(e) => {
                    setMilestoneCode(e.target.value);
                    if (e.target.value === 'PICKED_UP') setMilestoneName('Cargo Picked Up');
                    if (e.target.value === 'IN_TRANSIT') setMilestoneName('Linehaul In-Transit');
                    if (e.target.value === 'CUSTOMS_BORDER') setMilestoneName('Customs Border Checkpoint');
                    if (e.target.value === 'OUT_FOR_DELIVERY') setMilestoneName('Out for Final Delivery');
                    if (e.target.value === 'DELIVERED') setMilestoneName('Arrived at Consignee');
                  }}
                >
                  <option value="PICKED_UP">PICKED_UP - Cargo Collected</option>
                  <option value="IN_TRANSIT">IN_TRANSIT - In Active Transit</option>
                  <option value="CUSTOMS_BORDER">CUSTOMS_BORDER - Border / Customs</option>
                  <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY - Last Mile Delivery</option>
                  <option value="DELIVERED">DELIVERED - Consignee Delivery</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  Current Location / Geofence
                </label>
                <input
                  type="text"
                  className="gs-input"
                  value={milestoneLocation}
                  onChange={(e) => setMilestoneLocation(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  Event Remarks & Telematics
                </label>
                <textarea
                  className="gs-input"
                  rows={3}
                  value={milestoneDesc}
                  onChange={(e) => setMilestoneDesc(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" onClick={() => setActiveModal(null)} className="gs-btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="gs-btn-primary">
                  Publish Milestone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VERIFY EPOD MODAL */}
      {activeModal === 'pod' && selectedShipment && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '500px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Electronic Proof of Delivery (ePOD)</h2>
              <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePodSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  Recipient Full Name & ID
                </label>
                <input
                  type="text"
                  className="gs-input"
                  value={podReceiver}
                  onChange={(e) => setPodReceiver(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  Cargo Arrival Condition
                </label>
                <select
                  className="gs-input"
                  value={podCondition}
                  onChange={(e) => setPodCondition(e.target.value)}
                >
                  <option value="INTACT">INTACT - Seals unbroken & good condition</option>
                  <option value="PARTIAL_DAMAGE">PARTIAL_DAMAGE - Outer packaging scuffed</option>
                  <option value="SHORTAGE">SHORTAGE - Package count variance</option>
                  <option value="REJECTED">REJECTED - Cargo refused by consignee</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  Verification Notes
                </label>
                <textarea
                  className="gs-input"
                  rows={3}
                  value={podRemarks}
                  onChange={(e) => setPodRemarks(e.target.value)}
                />
              </div>

              <div style={{
                padding: '12px',
                borderRadius: '8px',
                backgroundColor: 'var(--gs-bg)',
                border: '1px dashed var(--gs-border)',
                textAlign: 'center',
                color: 'var(--gs-text-secondary)',
                fontSize: '12px'
              }}>
                [✓ Digital Touch Signature Captured: Verified Authenticated Key]
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" onClick={() => setActiveModal(null)} className="gs-btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="gs-btn-primary" style={{ backgroundColor: '#16803C' }}>
                  Approve & Sign POD
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


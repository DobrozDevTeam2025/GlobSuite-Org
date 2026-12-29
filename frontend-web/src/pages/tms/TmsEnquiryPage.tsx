import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  CheckCircle,
  ArrowRight,
  TrendingUp,
  DollarSign,
  Calendar,
  Layers,
  X
} from 'lucide-react';
import { tmsApi } from './tms_api';

export const TmsEnquiryQuotationPage: React.FC = () => {
  const navigate = useNavigate();
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [quotations, setQuotations] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'enquiries' | 'quotations' | 'bookings'>('enquiries');
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);

  // Form state
  const [shipper, setShipper] = useState('');
  const [consignee, setConsignee] = useState('');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [mode, setMode] = useState('ROAD_FTL');
  const [cargoDesc, setCargoDesc] = useState('');
  const [weight, setWeight] = useState('12500');
  const [volume, setVolume] = useState('42');

  const loadData = async () => {
    try {
      const [e, q, b] = await Promise.all([
        tmsApi.getEnquiries(),
        tmsApi.getQuotations(),
        tmsApi.getBookings()
      ]);
      setEnquiries(e);
      setQuotations(q);
      setBookings(b);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await tmsApi.createEnquiry({
        enquiry_number: `ENQ-2026-${Date.now().toString().slice(-4)}`,
        shipper_name: shipper,
        consignee_name: consignee,
        origin_city: origin,
        origin_country: 'Germany',
        destination_city: destination,
        destination_country: 'United Kingdom',
        transport_mode: mode,
        cargo_description: cargoDesc,
        package_count: 10,
        package_type: 'Euro Pallets',
        gross_weight_kg: weight,
        volume_cbm: volume,
        status: 'SUBMITTED'
      });
      setShowEnquiryModal(false);
      loadData();
    } catch (err) {
      alert('Failed to create enquiry');
    }
  };

  const handleApproveQuotation = async (id: number) => {
    try {
      await tmsApi.approveQuotation(id);
      loadData();
    } catch (err) {
      alert('Failed to approve quotation');
    }
  };

  const handleConvertToBooking = async (id: number) => {
    try {
      await tmsApi.convertToBooking(id);
      loadData();
    } catch (err) {
      alert('Failed to convert quote to booking');
    }
  };

  const handleConvertBookingToShipment = async (id: number) => {
    try {
      const shp = await tmsApi.convertBookingToShipment(id);
      alert(`Master shipment created: ${shp.shipment_number}`);
      navigate(`/tms/shipments/${shp.id}`);
    } catch (err) {
      alert('Failed to convert booking to shipment');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--gs-text-primary)' }}>
            Commercial Desk: RFQ, Quotations & Bookings
          </h1>
        </div>
        <button onClick={() => setShowEnquiryModal(true)} className="gs-btn-primary">
          <Plus size={16} />
          <span>New Customer Enquiry</span>
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--gs-border)', paddingBottom: '8px' }}>
        <button
          onClick={() => setActiveTab('enquiries')}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: activeTab === 'enquiries' ? 'var(--gs-primary-blue)' : 'transparent',
            color: activeTab === 'enquiries' ? '#FFFFFF' : 'var(--gs-text-secondary)'
          }}
        >
          Customer Enquiries ({enquiries.length})
        </button>
        <button
          onClick={() => setActiveTab('quotations')}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: activeTab === 'quotations' ? 'var(--gs-primary-blue)' : 'transparent',
            color: activeTab === 'quotations' ? '#FFFFFF' : 'var(--gs-text-secondary)'
          }}
        >
          Rate Quotations ({quotations.length})
        </button>
        <button
          onClick={() => setActiveTab('bookings')}
          style={{
            padding: '8px 16px',
            borderRadius: '6px',
            border: 'none',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: activeTab === 'bookings' ? 'var(--gs-primary-blue)' : 'transparent',
            color: activeTab === 'bookings' ? '#FFFFFF' : 'var(--gs-text-secondary)'
          }}
        >
          Confirmed Bookings ({bookings.length})
        </button>
      </div>

      {/* Tab 1: Enquiries */}
      {activeTab === 'enquiries' && (
        <div className="gs-card" style={{ padding: '20px' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--gs-border)', textAlign: 'left', color: 'var(--gs-text-secondary)' }}>
                  <th style={{ padding: '10px' }}>ENQUIRY #</th>
                  <th style={{ padding: '10px' }}>CUSTOMER / SHIPPER</th>
                  <th style={{ padding: '10px' }}>ROUTE</th>
                  <th style={{ padding: '10px' }}>MODE</th>
                  <th style={{ padding: '10px' }}>CARGO DETAILS</th>
                  <th style={{ padding: '10px' }}>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {enquiries.map((enq) => (
                  <tr key={enq.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                    <td style={{ padding: '12px 10px', fontWeight: 700, color: '#2563EB' }}>{enq.enquiry_number}</td>
                    <td style={{ padding: '12px 10px' }}>
                      <div style={{ fontWeight: 600 }}>{enq.shipper_name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Consignee: {enq.consignee_name}</div>
                    </td>
                    <td style={{ padding: '12px 10px' }}>{enq.origin_city} → {enq.destination_city}</td>
                    <td style={{ padding: '12px 10px' }}>{enq.transport_mode}</td>
                    <td style={{ padding: '12px 10px' }}>{enq.cargo_description} ({enq.gross_weight_kg} kg)</td>
                    <td style={{ padding: '12px 10px' }}>
                      <span style={{
                        padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700,
                        backgroundColor: 'rgba(37, 99, 235, 0.1)', color: '#2563EB'
                      }}>
                        {enq.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Quotations */}
      {activeTab === 'quotations' && (
        <div className="gs-card" style={{ padding: '20px' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--gs-border)', textAlign: 'left', color: 'var(--gs-text-secondary)' }}>
                  <th style={{ padding: '10px' }}>QUOTE #</th>
                  <th style={{ padding: '10px' }}>CUSTOMER</th>
                  <th style={{ padding: '10px' }}>TRANSIT TIME</th>
                  <th style={{ padding: '10px' }}>SUBTOTAL</th>
                  <th style={{ padding: '10px' }}>TOTAL QUOTE</th>
                  <th style={{ padding: '10px' }}>STATUS</th>
                  <th style={{ padding: '10px', textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {quotations.map((qtn) => (
                  <tr key={qtn.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                    <td style={{ padding: '12px 10px', fontWeight: 700, color: '#2563EB' }}>{qtn.quotation_number}</td>
                    <td style={{ padding: '12px 10px', fontWeight: 600 }}>{qtn.customer_name}</td>
                    <td style={{ padding: '12px 10px' }}>{qtn.estimated_transit_days} Days</td>
                    <td style={{ padding: '12px 10px' }}>${parseFloat(qtn.subtotal).toLocaleString()}</td>
                    <td style={{ padding: '12px 10px', fontWeight: 700, color: '#16803C' }}>
                      ${parseFloat(qtn.total_amount).toLocaleString()} {qtn.currency}
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <span style={{
                        padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700,
                        backgroundColor: qtn.status === 'ACCEPTED' ? 'rgba(22, 128, 60, 0.1)' : 'rgba(37, 99, 235, 0.1)',
                        color: qtn.status === 'ACCEPTED' ? '#16803C' : '#2563EB'
                      }}>
                        {qtn.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                      {qtn.status !== 'ACCEPTED' && (
                        <button
                          onClick={() => handleApproveQuotation(qtn.id)}
                          className="gs-btn-primary"
                          style={{ fontSize: '11px', padding: '4px 10px', marginRight: '6px' }}
                        >
                          Approve Quote
                        </button>
                      )}
                      {qtn.status === 'ACCEPTED' && (
                        <button
                          onClick={() => handleConvertToBooking(qtn.id)}
                          className="gs-btn-primary"
                          style={{ fontSize: '11px', padding: '4px 10px', backgroundColor: '#0F9D8A' }}
                        >
                          Convert to Booking
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Bookings */}
      {activeTab === 'bookings' && (
        <div className="gs-card" style={{ padding: '20px' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--gs-border)', textAlign: 'left', color: 'var(--gs-text-secondary)' }}>
                  <th style={{ padding: '10px' }}>BOOKING #</th>
                  <th style={{ padding: '10px' }}>CUSTOMER</th>
                  <th style={{ padding: '10px' }}>CARGO READINESS</th>
                  <th style={{ padding: '10px' }}>SERVICE TYPE</th>
                  <th style={{ padding: '10px' }}>STATUS</th>
                  <th style={{ padding: '10px', textAlign: 'right' }}>LIFECYCLE TRANSITION</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((bkg) => (
                  <tr key={bkg.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                    <td style={{ padding: '12px 10px', fontWeight: 700, color: '#2563EB' }}>{bkg.booking_number}</td>
                    <td style={{ padding: '12px 10px', fontWeight: 600 }}>{bkg.customer_name}</td>
                    <td style={{ padding: '12px 10px' }}>{bkg.cargo_readiness_date}</td>
                    <td style={{ padding: '12px 10px' }}>{bkg.service_type}</td>
                    <td style={{ padding: '12px 10px' }}>
                      <span style={{
                        padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700,
                        backgroundColor: 'rgba(22, 128, 60, 0.1)', color: '#16803C'
                      }}>
                        {bkg.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                      {bkg.status !== 'SHIPMENT_CREATED' ? (
                        <button
                          onClick={() => handleConvertBookingToShipment(bkg.id)}
                          className="gs-btn-primary"
                          style={{ fontSize: '11px', padding: '6px 12px' }}
                        >
                          Instantiate Master Shipment <ArrowRight size={14} />
                        </button>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#16803C', fontWeight: 600 }}>
                          ✓ Shipment Live
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: New Enquiry */}
      {showEnquiryModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '540px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Submit New Customer Enquiry</h2>
              <button onClick={() => setShowEnquiryModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateEnquiry} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Shipper Org</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={shipper}
                    onChange={(e) => setShipper(e.target.value)}
                    placeholder="e.g. Bosch Powertrain GmbH"
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Consignee Org</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={consignee}
                    onChange={(e) => setConsignee(e.target.value)}
                    placeholder="e.g. Aston Martin Lagonda"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Origin City</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="e.g. Stuttgart"
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Destination City</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. Gaydon"
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Transport Mode</label>
                <select className="gs-input" value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="ROAD_FTL">Road Freight (Full Truck Load)</option>
                  <option value="ROAD_LTL">Road Freight (Less than Truck)</option>
                  <option value="OCEAN_FCL">Ocean Freight (Container FCL)</option>
                  <option value="AIR_FREIGHT">Air Cargo Express</option>
                  <option value="MULTIMODAL">Multimodal Freight</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Cargo Description</label>
                <textarea
                  className="gs-input"
                  rows={2}
                  value={cargoDesc}
                  onChange={(e) => setCargoDesc(e.target.value)}
                  placeholder="e.g. High-performance aluminum powertrain assemblies"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Weight (kg)</label>
                  <input
                    type="number"
                    className="gs-input"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Volume (CBM)</label>
                  <input
                    type="number"
                    className="gs-input"
                    value={volume}
                    onChange={(e) => setVolume(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button type="button" onClick={() => setShowEnquiryModal(false)} className="gs-btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="gs-btn-primary">
                  Save Customer Enquiry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


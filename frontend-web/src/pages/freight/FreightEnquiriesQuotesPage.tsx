import React, { useState, useEffect } from 'react';
import { freightApi } from './freight_api';
import { FreightEnquiry, FreightQuotation, FreightPartner } from './freight_types';
import {
  FileText,
  DollarSign,
  Plus,
  Search,
  CheckCircle2,
  ArrowRight,
  Clock,
  Layers,
  Send,
  Ship,
  Plane,
  Truck,
  Filter
} from 'lucide-react';

export const FreightEnquiriesQuotesPage: React.FC = () => {
  const [enquiries, setEnquiries] = useState<FreightEnquiry[]>([]);
  const [quotations, setQuotations] = useState<FreightQuotation[]>([]);
  const [partners, setPartners] = useState<FreightPartner[]>([]);
  const [activeTab, setActiveTab] = useState<'enquiries' | 'quotations'>('enquiries');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [generatingQuoteId, setGeneratingQuoteId] = useState<number | null>(null);
  const [convertingQuoteId, setConvertingQuoteId] = useState<number | null>(null);

  // New Enquiry Form
  const [enqForm, setEnqForm] = useState({
    customer: 0,
    mode: 'OCEAN',
    origin_country: 'Germany',
    origin_port: 'DEHAM (Hamburg)',
    destination_country: 'United States',
    destination_port: 'USNYC (New York)',
    cargo_ready_date: new Date().toISOString().split('T')[0],
    incoterms: 'FOB',
    commodity_description: 'Precision Industrial Spares',
    gross_weight_kg: '18500.00',
    volume_cbm: '42.500',
    total_packages: 12
  });

  const fetchData = async () => {
    try {
      const [eList, qList, pList] = await Promise.all([
        freightApi.getEnquiries(),
        freightApi.getQuotations(),
        freightApi.getPartners()
      ]);
      setEnquiries(eList);
      setQuotations(qList);
      setPartners(pList);
    } catch (err) {
      console.error('Failed to load enquiries/quotes', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enqForm.customer || !enqForm.commodity_description) {
      alert('Please select customer and enter commodity description.');
      return;
    }

    setSubmittingEnquiry(true);
    try {
      const num = `ENQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      await freightApi.createEnquiry({
        enquiry_number: num,
        customer: Number(enqForm.customer),
        mode: enqForm.mode,
        origin_country: enqForm.origin_country,
        origin_port: enqForm.origin_port,
        destination_country: enqForm.destination_country,
        destination_port: enqForm.destination_port,
        cargo_ready_date: enqForm.cargo_ready_date,
        incoterms: enqForm.incoterms,
        commodity_description: enqForm.commodity_description,
        gross_weight_kg: enqForm.gross_weight_kg,
        volume_cbm: enqForm.volume_cbm,
        total_packages: Number(enqForm.total_packages),
        status: 'NEW'
      });

      alert('Enquiry captured successfully.');
      setEnquiryModalOpen(false);
      await fetchData();
    } catch (err: any) {
      alert(`Failed to create enquiry: ${err?.response?.data?.error || err.message}`);
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  const handleGenerateQuotation = async (enquiryId: number) => {
    if (!window.confirm('Generate official commercial quotation for this enquiry?')) return;
    setGeneratingQuoteId(enquiryId);
    try {
      await freightApi.generateQuotation(enquiryId);
      alert('Quotation generated successfully with itemized freight and surcharges.');
      await fetchData();
      setActiveTab('quotations');
    } catch (err: any) {
      alert(`Quotation generation failed: ${err?.response?.data?.error || err.message}`);
    } finally {
      setGeneratingQuoteId(null);
    }
  };

  const handleConvertToBooking = async (quoteId: number) => {
    if (!window.confirm('Confirm customer acceptance and convert quotation into confirmed carrier booking?')) return;
    setConvertingQuoteId(quoteId);
    try {
      await freightApi.convertToBooking(quoteId);
      alert('Quotation accepted and converted into carrier booking!');
      await fetchData();
    } catch (err: any) {
      alert(`Booking conversion failed: ${err?.response?.data?.error || err.message}`);
    } finally {
      setConvertingQuoteId(null);
    }
  };

  const filteredEnquiries = enquiries.filter(enq =>
    enq.enquiry_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    enq.origin_port.toLowerCase().includes(searchQuery.toLowerCase()) ||
    enq.destination_port.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (enq.customer_name && enq.customer_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredQuotes = quotations.filter(q =>
    q.quote_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (q.customer_name && q.customer_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Enquiries, RFQs & Quotation Management
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Commercial Pipeline
            </span>
          </div>
        </div>

        <button
          onClick={() => setEnquiryModalOpen(true)}
          className="gs-btn gs-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Plus size={16} />
          Create New Enquiry (RFQ)
        </button>
      </div>

      {/* Tabs & Search Header */}
      <div className="gs-card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setActiveTab('enquiries')}
            className={`gs-btn ${activeTab === 'enquiries' ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <FileText size={15} />
            Customer Enquiries ({enquiries.length})
          </button>
          <button
            onClick={() => setActiveTab('quotations')}
            className={`gs-btn ${activeTab === 'quotations' ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <DollarSign size={15} />
            Issued Quotations ({quotations.length})
          </button>
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--gs-text-secondary)' }} />
          <input
            type="text"
            className="gs-input"
            placeholder="Search enquiries, quotes, ports..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '34px', width: '100%' }}
          />
        </div>
      </div>

      {/* Content Decks */}
      {activeTab === 'enquiries' ? (
        <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Enquiry #</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Customer</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Mode & Corridor</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Cargo Description</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Weight & CBM</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Status</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredEnquiries.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                      No commercial enquiries found.
                    </td>
                  </tr>
                ) : (
                  filteredEnquiries.map(enq => (
                    <tr key={enq.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{enq.enquiry_number}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Ready: {enq.cargo_ready_date}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{enq.customer_name || `Customer #${enq.customer}`}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Incoterm: {enq.incoterms}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '13px' }}>
                          <span>{enq.origin_port}</span>
                          <ArrowRight size={12} color="var(--gs-text-secondary)" />
                          <span>{enq.destination_port}</span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)' }}>
                          {enq.mode}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px', maxWidth: '240px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 500 }}>{enq.commodity_description}</div>
                        {enq.hs_code && (
                          <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                            HS: {enq.hs_code}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>
                          {Number(enq.gross_weight_kg).toLocaleString()} kg
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          {enq.volume_cbm} CBM • {enq.total_packages} pkgs
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <span
                          className={`gs-badge ${
                            enq.status === 'ACCEPTED'
                              ? 'gs-badge-success'
                              : enq.status === 'QUOTED'
                              ? 'gs-badge-info'
                              : 'gs-badge-warning'
                          }`}
                        >
                          {enq.status}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        {enq.status !== 'QUOTED' && enq.status !== 'ACCEPTED' ? (
                          <button
                            disabled={generatingQuoteId === enq.id}
                            onClick={() => handleGenerateQuotation(enq.id)}
                            className="gs-btn gs-btn-primary"
                            style={{ fontSize: '12px', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                          >
                            <DollarSign size={13} />
                            {generatingQuoteId === enq.id ? 'Calculating...' : 'Generate Quote'}
                          </button>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--gs-success)', fontWeight: 600 }}>
                            Quotation Active
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Quote Reference</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Customer</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Validity Period</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Buy vs Sell Price</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Target Margin</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Status</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuotes.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                      No quotations issued yet.
                    </td>
                  </tr>
                ) : (
                  filteredQuotes.map(q => (
                    <tr key={q.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{q.quote_number}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Transit: ~{q.estimated_transit_days} days
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{q.customer_name || 'Shipper'}</div>
                      </td>

                      <td style={{ padding: '14px 16px', fontSize: '12px' }}>
                        <div>From: {q.validity_start}</div>
                        <div style={{ color: 'var(--gs-warning)' }}>Until: {q.validity_end}</div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--gs-blue-royal)' }}>
                          Sell: ${Number(q.total_sell_amount).toFixed(2)} {q.currency}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Buy: ${Number(q.total_buy_amount).toFixed(2)}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--gs-success)' }}>
                          +{q.margin_percent}%
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Profit: ${Number(q.margin_amount).toFixed(2)}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <span
                          className={`gs-badge ${
                            q.status === 'ACCEPTED'
                              ? 'gs-badge-success'
                              : q.status === 'ISSUED'
                              ? 'gs-badge-info'
                              : 'gs-badge-warning'
                          }`}
                        >
                          {q.status}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        {q.status !== 'ACCEPTED' ? (
                          <button
                            disabled={convertingQuoteId === q.id}
                            onClick={() => handleConvertToBooking(q.id)}
                            className="gs-btn gs-btn-primary"
                            style={{ fontSize: '12px', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                          >
                            <Send size={13} />
                            {convertingQuoteId === q.id ? 'Converting...' : 'Convert to Booking'}
                          </button>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--gs-success)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <CheckCircle2 size={13} /> Converted
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Enquiry Modal */}
      {enquiryModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '640px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Capture Customer Freight Enquiry (RFQ)</h2>
              <button onClick={() => setEnquiryModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>

            <form onSubmit={handleCreateEnquiry} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Customer / Shipper *</label>
                  <select
                    className="gs-input"
                    value={enqForm.customer}
                    onChange={e => setEnqForm({ ...enqForm, customer: Number(e.target.value) })}
                    required
                  >
                    <option value={0}>Select Customer...</option>
                    {partners.filter(p => p.partner_type === 'CUSTOMER').map(p => (
                      <option key={p.id} value={p.id}>
                        {p.company_name} ({p.city})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Freight Mode</label>
                  <select
                    className="gs-input"
                    value={enqForm.mode}
                    onChange={e => setEnqForm({ ...enqForm, mode: e.target.value })}
                  >
                    <option value="OCEAN">Ocean Freight (FCL/LCL)</option>
                    <option value="AIR">Air Freight (Direct/Consol)</option>
                    <option value="ROAD">Road Freight (FTL/LTL)</option>
                    <option value="RAIL">Rail Freight</option>
                    <option value="MULTIMODAL">Multimodal Intermodal</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Origin Port / Terminal *</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={enqForm.origin_port}
                    onChange={e => setEnqForm({ ...enqForm, origin_port: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Destination Port / Terminal *</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={enqForm.destination_port}
                    onChange={e => setEnqForm({ ...enqForm, destination_port: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Cargo Ready Date</label>
                  <input
                    type="date"
                    className="gs-input"
                    value={enqForm.cargo_ready_date}
                    onChange={e => setEnqForm({ ...enqForm, cargo_ready_date: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Incoterms 2020</label>
                  <select
                    className="gs-input"
                    value={enqForm.incoterms}
                    onChange={e => setEnqForm({ ...enqForm, incoterms: e.target.value })}
                  >
                    <option value="FOB">FOB - Free on Board</option>
                    <option value="CIF">CIF - Cost, Insurance & Freight</option>
                    <option value="EXW">EXW - Ex Works</option>
                    <option value="DDP">DDP - Delivered Duty Paid</option>
                    <option value="FCA">FCA - Free Carrier</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Gross Weight (kg)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="gs-input"
                    value={enqForm.gross_weight_kg}
                    onChange={e => setEnqForm({ ...enqForm, gross_weight_kg: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Volume (CBM)</label>
                  <input
                    type="number"
                    step="0.001"
                    className="gs-input"
                    value={enqForm.volume_cbm}
                    onChange={e => setEnqForm({ ...enqForm, volume_cbm: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Packages Count</label>
                  <input
                    type="number"
                    className="gs-input"
                    value={enqForm.total_packages}
                    onChange={e => setEnqForm({ ...enqForm, total_packages: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Commodity Description *</label>
                <input
                  type="text"
                  className="gs-input"
                  placeholder="e.g. Crated industrial equipment and parts"
                  value={enqForm.commodity_description}
                  onChange={e => setEnqForm({ ...enqForm, commodity_description: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setEnquiryModalOpen(false)}
                  className="gs-btn gs-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEnquiry}
                  className="gs-btn gs-btn-primary"
                >
                  {submittingEnquiry ? 'Saving...' : 'Save Enquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

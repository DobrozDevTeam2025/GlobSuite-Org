import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { freightApi } from './freight_api';
import { FreightExecutiveMetrics, FreightMasterJob, FreightEnquiry } from './freight_types';
import {
  Ship,
  Plane,
  Truck,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  TrendingUp,
  FileText,
  ArrowRight,
  RefreshCw,
  Compass,
  Boxes,
  ShieldCheck,
  Leaf,
  Anchor,
  FolderGit2,
  MapPin
} from 'lucide-react';

export const FreightControlTowerPage: React.FC = () => {
  const [metrics, setMetrics] = useState<FreightExecutiveMetrics | null>(null);
  const [jobs, setJobs] = useState<FreightMasterJob[]>([]);
  const [enquiries, setEnquiries] = useState<FreightEnquiry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [m, jList, eList] = await Promise.all([
        freightApi.getExecutiveMetrics(),
        freightApi.getMasterJobs(),
        freightApi.getEnquiries()
      ]);
      setMetrics(m);
      setJobs(jList);
      setEnquiries(eList);
    } catch (err) {
      console.error('Failed to load freight executive metrics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
        Loading Freight Management Control Tower & Global Corridors...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Freight Operations Control Tower
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Global Multimodal Suite
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={fetchData}
            className="gs-btn gs-btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} />
            Refresh Control Tower
          </button>
        </div>
      </div>

      {/* Top Executive KPI Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB' }}>
            <Ship size={24} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Active Shipments</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>
              {metrics?.total_jobs ?? 0} Jobs
            </div>
            <div style={{ fontSize: '11px', color: '#0F9D8A', fontWeight: 600 }}>
              {metrics?.open_jobs ?? 0} Open / In Transit
            </div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '8px', backgroundColor: '#EBF7EE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16803C' }}>
            <DollarSign size={24} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Total Revenue (USD)</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>
              ${(metrics?.total_revenue_usd ?? 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </div>
            <div style={{ fontSize: '11px', color: '#16803C', fontWeight: 600 }}>
              Avg. Margin: {metrics?.average_margin_pct ?? 0}%
            </div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '8px', backgroundColor: '#F0FDFA', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0F9D8A' }}>
            <Boxes size={24} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Ocean TEU Volume</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>
              {metrics?.active_ocean_teu ?? 0} TEU
            </div>
            <div style={{ fontSize: '11px', color: '#2563EB', fontWeight: 600 }}>
              FCL &amp; LCL Ocean Corridors
            </div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#B7791F' }}>
            <Plane size={24} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Air Cargo Uplift</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>
              {metrics?.active_air_tonnage ?? 0} Tons
            </div>
            <div style={{ fontSize: '11px', color: '#B7791F', fontWeight: 600 }}>
              IATA 1:6000 Direct &amp; Consol
            </div>
          </div>
        </div>
      </div>

      {/* Mode Mix & Corridors Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '20px' }}>
        {/* Left Column: Active Master Freight Jobs */}
        <div className="gs-card" style={{ padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--gs-border)', backgroundColor: '#FAFBFD', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Compass size={18} color="var(--gs-blue-royal)" />
              Active International Linehaul Movements
            </div>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
              Live Forwarding Jobs
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Job & Master Doc</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Mode & Corridor</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Carrier & Vessel/Flight</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Cargo Volume</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Status</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {jobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                      No active master freight jobs recorded.
                    </td>
                  </tr>
                ) : (
                  jobs.map(job => (
                    <tr key={job.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{job.job_number}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)', fontFamily: 'monospace' }}>
                          {job.master_document_number}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '13px' }}>
                          <span>{job.origin_port}</span>
                          <ArrowRight size={13} color="var(--gs-text-secondary)" />
                          <span>{job.destination_port}</span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          {job.direction} • {job.mode}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{job.carrier_name || 'Carrier'}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          {job.ocean_details ? `${job.ocean_details.vessel_name} V.${job.ocean_details.voyage_number}` : job.air_details ? `Flight ${job.air_details.flight_number}` : 'Linehaul'}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 500 }}>
                          {job.mode === 'OCEAN' ? `${job.total_teu} TEU / ${job.total_volume_cbm} CBM` : `${job.total_chargeable_weight_kg} kg chg.`}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          {job.total_packages_count} pkgs • {Number(job.total_gross_weight_kg).toLocaleString()} kg
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <span
                          className={`gs-badge ${
                            job.status === 'DELIVERED' || job.status === 'FINANCIALLY_CLOSED'
                              ? 'gs-badge-success'
                              : job.status === 'IN_TRANSIT' || job.status === 'DEPARTED'
                              ? 'gs-badge-info'
                              : 'gs-badge-warning'
                          }`}
                        >
                          {job.status.replace('_', ' ')}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: 700, fontSize: '13px' }}>
                        ${Number(job.total_actual_revenue).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Commercial Inquiries & Quick Stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Quick Enquiries Card */}
          <div className="gs-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FileText size={16} color="var(--gs-teal)" />
                Recent RFQ / Enquiries
              </div>
              <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
                Pipeline
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {enquiries.map(enq => (
                <div
                  key={enq.id}
                  style={{
                    padding: '12px',
                    borderRadius: '6px',
                    backgroundColor: 'var(--frt-bg, #F4F6F8)',
                    border: '1px solid var(--gs-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '12px' }}>{enq.enquiry_number}</span>
                    <span className="gs-badge gs-badge-success" style={{ fontSize: '10px' }}>{enq.status}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--gs-text-primary)' }}>
                    {enq.origin_port} → {enq.destination_port} ({enq.mode})
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                    Customer: {enq.customer_name || 'Shipper'} • Incoterm: {enq.incoterms}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Operational Quality Assurance Badge */}
          <div className="gs-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldCheck size={16} color="#16803C" />
              Trade Compliance &amp; Security
            </div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', lineHeight: '1.5' }}>
              All active consignments verified with denied-party sanctions screening, automated Verified Gross Mass (VGM), and AES/ICS2 advance manifests.
            </div>
          </div>
        </div>
      </div>

      {/* Standard 8-Stage Freight Milestone Lifecycle */}
      <div className="gs-card" style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={16} color="#2563EB" />
            End-to-End Global Multimodal Milestone Pipeline
          </div>
          <Link to="/freight/live-map" style={{ fontSize: '12px', fontWeight: 600, color: '#2563EB', textDecoration: 'none' }}>
            Open Live AIS / Radar Map →
          </Link>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: '8px' }}>
          {['Cargo Ready', 'Gate-In', 'Export Cleared', 'Departed', 'Transshipment', 'Arrived', 'Import Cleared', 'POD'].map((stage, idx) => (
            <div key={stage} style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--gs-border)', backgroundColor: idx < 5 ? '#EFF6FF' : '#F4F6F8', fontSize: '12px', fontWeight: 600, color: '#172B4D', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '18px', height: '18px', borderRadius: '50%', backgroundColor: idx < 4 ? '#16803C' : '#2563EB', color: '#FFFFFF', fontSize: '10px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{idx + 1}</span>
              <span>{stage}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 10-Domain Global Freight Capabilities Hub */}
      <div className="gs-card" style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>Global Freight Management Modules &amp; Functions Matrix</h3>
          </div>
          <Link to="/freight/reports" className="gs-btn gs-btn-primary" style={{ padding: '7px 14px', fontSize: '12px', textDecoration: 'none' }}>
            15 BI Reports Center
          </Link>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '12px' }}>
          {[
            { title: 'Commercial, CRM & Tariffs', desc: 'KYC, credit, BAF/PSS/THC surcharges & margin approvals', to: '/freight/enquiries-quotes', icon: FileText, color: '#2563EB' },
            { title: "Buyer's Consol & PO Mgmt", desc: 'Multi-vendor CFS cargo intake, SKU/PO compliance & stuffing', to: '/freight/solutions/buyer-consol', icon: Boxes, color: '#0F9D8A' },
            { title: 'Ocean FCL/LCL & SOLAS VGM', desc: 'MBL/HBL/e-BL, SOC/COC containers, VGM & transshipment', to: '/freight/ocean', icon: Ship, color: '#1D70B8' },
            { title: 'Air MAWB, ULD & IATA CASS', desc: '1:6000 chargeable weight, ULD contours & CASS audits', to: '/freight/air', icon: Plane, color: '#B7791F' },
            { title: 'Road, Rail & Intermodal', desc: 'Drayage, e-CMR cross-border cabotage, rail ramps & ePoD', to: '/freight/solutions/road-rail', icon: Truck, color: '#16803C' },
            { title: 'Security Filings & Customs', desc: 'AMS/ISF/ICS2/AFR, HS duty, Drawback, Carnet & DG/MDGF', to: '/freight/customs', icon: ShieldCheck, color: '#C0392B' },
            { title: 'ESG, CBAM & EUDR Carbon', desc: 'GLEC / ISO 14083 WTW emissions, CBAM & farm polygons', to: '/freight/solutions/carbon-esg', icon: Leaf, color: '#16803C' },
            { title: 'Port D&D, OSRA & PCS Gate', desc: 'Detention/demurrage timers, OSRA disputes & pre-gate PINs', to: '/freight/solutions/osra-disputes', icon: Anchor, color: '#123456' },
            { title: 'Docs, L/C (UCP 600) & GA', desc: 'SHA-256 vault, L/C discrepancy audit & General Average bonds', to: '/freight/ops/documents', icon: FolderGit2, color: '#2563EB' },
            { title: 'Costing, 50/50 Split & FX', desc: 'WIP accruals, agent SOA net offsets & forward FX contracts', to: '/freight/billing', icon: DollarSign, color: '#0F9D8A' },
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.title}
                to={mod.to}
                style={{ textDecoration: 'none', color: 'inherit', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--gs-border)', backgroundColor: '#FAFBFD', display: 'flex', flexDirection: 'column', gap: '4px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '13px', color: mod.color }}>
                  <Icon size={15} />
                  <span>{mod.title}</span>
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--gs-text-secondary)', lineHeight: 1.4 }}>{mod.desc}</div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};

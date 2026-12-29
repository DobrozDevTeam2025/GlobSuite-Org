import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Truck,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  PieChart,
  ArrowRight,
  ShieldCheck,
  FileText,
  Navigation,
  Clock,
  RefreshCw,
  Layers
} from 'lucide-react';
import { tmsApi } from './tms_api';
import { TmsExecutiveMetrics, TmsShipmentListItem } from './tms_types';

export const TmsLifecycleDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<TmsExecutiveMetrics | null>(null);
  const [recentShipments, setRecentShipments] = useState<TmsShipmentListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [met, shps] = await Promise.all([
        tmsApi.getExecutiveMetrics(),
        tmsApi.getShipments({ limit: 6 })
      ]);
      setMetrics(met);
      setRecentShipments(shps);
    } catch (err) {
      console.error('Failed to load TMS dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{
              backgroundColor: 'rgba(37, 99, 235, 0.1)',
              color: 'var(--gs-primary-blue)',
              padding: '3px 8px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.5px'
            }}>
              TMS CORE SUITE
            </span>
          </div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--gs-text-primary)' }}>
            Transport Management System
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={loadData} className="gs-btn-secondary" style={{ padding: '8px 14px' }}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span>Refresh Telematics</span>
          </button>
          <button onClick={() => navigate('/tms/shipments')} className="gs-btn-primary" style={{ padding: '8px 16px' }}>
            <Truck size={15} />
            <span>View All Shipments</span>
          </button>
        </div>
      </div>

      {/* High-Level Executive KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '20px', borderLeft: '4px solid #2563EB' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--gs-text-secondary)', fontSize: '12px', fontWeight: 600 }}>
            <span>ACTIVE FREIGHT JOBS</span>
            <Layers size={16} color="#2563EB" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '8px', color: 'var(--gs-text-primary)' }}>
            {metrics?.total_shipments || 4}
          </div>
          <div style={{ fontSize: '12px', color: '#16803C', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <TrendingUp size={14} />
            <span>+18.4% vs last week</span>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '20px', borderLeft: '4px solid #1D70B8' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--gs-text-secondary)', fontSize: '12px', fontWeight: 600 }}>
            <span>IN-TRANSIT CONSIGNMENTS</span>
            <Navigation size={16} color="#1D70B8" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '8px', color: 'var(--gs-text-primary)' }}>
            {metrics?.in_transit_count || 2}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>
            Linehaul & Cross-Border Freight
          </div>
        </div>

        <div className="gs-card" style={{ padding: '20px', borderLeft: '4px solid #C0392B' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--gs-text-secondary)', fontSize: '12px', fontWeight: 600 }}>
            <span>CUSTOMS & EXCEPTIONS</span>
            <AlertTriangle size={16} color="#C0392B" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '8px', color: '#C0392B' }}>
            {metrics?.exceptions_count || 1}
          </div>
          <div style={{ fontSize: '12px', color: '#C0392B', marginTop: '4px' }}>
            1 Hold: Port of Paris CDG Inspection
          </div>
        </div>

        <div className="gs-card" style={{ padding: '20px', borderLeft: '4px solid #16803C' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--gs-text-secondary)', fontSize: '12px', fontWeight: 600 }}>
            <span>DELIVERED & VERIFIED POD</span>
            <CheckCircle2 size={16} color="#16803C" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '8px', color: '#16803C' }}>
            {metrics?.delivered_count || 1}
          </div>
          <div style={{ fontSize: '12px', color: '#16803C', marginTop: '4px' }}>
            96.8% On-Time Delivery SLA
          </div>
        </div>

        <div className="gs-card" style={{ padding: '20px', borderLeft: '4px solid #0F9D8A' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--gs-text-secondary)', fontSize: '12px', fontWeight: 600 }}>
            <span>GROSS LOGISTICS MARGIN</span>
            <PieChart size={16} color="#0F9D8A" />
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, marginTop: '8px', color: '#0F9D8A' }}>
            {metrics?.avg_margin_pct ? `${metrics.avg_margin_pct}%` : '32.26%'}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>
            Total Rev: ${metrics?.total_revenue_usd ? metrics.total_revenue_usd.toLocaleString() : '13,020'}
          </div>
        </div>
      </div>

      {/* Navigation Quick Access Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
        <div
          className="gs-card"
          onClick={() => navigate('/tms/commercial')}
          style={{ padding: '20px', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: '14px' }}
        >
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(37, 99, 235, 0.1)', color: '#2563EB' }}>
            <FileText size={22} />
          </div>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--gs-text-primary)' }}>1. Enquiry & Quotations</h3>
          </div>
        </div>

        <div
          className="gs-card"
          onClick={() => navigate('/tms/planning')}
          style={{ padding: '20px', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: '14px' }}
        >
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(15, 157, 138, 0.1)', color: '#0F9D8A' }}>
            <Navigation size={22} />
          </div>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--gs-text-primary)' }}>2. Transport & Carrier Planning</h3>
          </div>
        </div>

        <div
          className="gs-card"
          onClick={() => navigate('/tms/customs')}
          style={{ padding: '20px', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: '14px' }}
        >
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(192, 57, 43, 0.1)', color: '#C0392B' }}>
            <ShieldCheck size={22} />
          </div>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--gs-text-primary)' }}>3. Customs Clearance & BOE</h3>
          </div>
        </div>

        <div
          className="gs-card"
          onClick={() => navigate('/tms/pod')}
          style={{ padding: '20px', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: '14px' }}
        >
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(22, 128, 60, 0.1)', color: '#16803C' }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--gs-text-primary)' }}>4. Proof of Delivery (ePOD)</h3>
          </div>
        </div>

        <div
          className="gs-card"
          onClick={() => navigate('/tms/finance')}
          style={{ padding: '20px', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: '14px' }}
        >
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(29, 112, 184, 0.1)', color: '#1D70B8' }}>
            <DollarSign size={22} />
          </div>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--gs-text-primary)' }}>5. Invoicing & Profitability</h3>
          </div>
        </div>

        <div
          className="gs-card"
          onClick={() => navigate('/tms/personas')}
          style={{ padding: '20px', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: '14px', border: '1px dashed #2563EB' }}
        >
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: '#123456', color: '#FFFFFF' }}>
            <Layers size={22} />
          </div>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#123456' }}>6. Role Portal (17 Personas)</h3>
          </div>
        </div>
      </div>

      {/* Active High-Priority Shipments Table */}
      <div className="gs-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--gs-text-primary)' }}>
              Live Consignments & Telematics Milestones
            </h2>
          </div>
          <button onClick={() => navigate('/tms/shipments')} className="gs-btn-secondary" style={{ fontSize: '13px' }}>
            View Full Pipeline <ArrowRight size={14} />
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--gs-border)', textAlign: 'left', color: 'var(--gs-text-secondary)' }}>
                <th style={{ padding: '10px' }}>SHIPMENT #</th>
                <th style={{ padding: '10px' }}>CUSTOMER</th>
                <th style={{ padding: '10px' }}>CORRIDOR</th>
                <th style={{ padding: '10px' }}>MODE</th>
                <th style={{ padding: '10px' }}>STATUS</th>
                <th style={{ padding: '10px' }}>CARRIER / DRIVER</th>
                <th style={{ padding: '10px' }}>PROFIT MARGIN</th>
                <th style={{ padding: '10px', textAlign: 'right' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {recentShipments.map((shp) => (
                <tr
                  key={shp.id}
                  onClick={() => navigate(`/tms/shipments/${shp.id}`)}
                  style={{ borderBottom: '1px solid var(--gs-border)', cursor: 'pointer', transition: 'background-color 0.15s' }}
                  className="hover:bg-slate-50"
                >
                  <td style={{ padding: '12px 10px', fontWeight: 700, color: 'var(--gs-primary-blue)' }}>
                    {shp.shipment_number}
                    {shp.waybill_number && (
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', fontWeight: 400 }}>
                        {shp.waybill_number}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '12px 10px' }}>
                    <div style={{ fontWeight: 600 }}>{shp.customer_name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>{shp.package_count} {shp.package_type}</div>
                  </td>
                  <td style={{ padding: '12px 10px' }}>
                    <div style={{ fontWeight: 600 }}>{shp.origin_hub} → {shp.destination_hub}</div>
                    <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>{shp.origin_country} to {shp.destination_country}</div>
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
                      {shp.driver_name ? `Driver: ${shp.driver_name}` : (shp.vehicle_plate || '—')}
                    </div>
                  </td>
                  <td style={{ padding: '12px 10px', fontWeight: 700, color: '#0F9D8A' }}>
                    {shp.profit_margin !== null ? `${shp.profit_margin}%` : 'Pending'}
                  </td>
                  <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/tms/shipments/${shp.id}`);
                      }}
                      className="gs-btn-secondary"
                      style={{ fontSize: '12px', padding: '4px 10px' }}
                    >
                      Audit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};


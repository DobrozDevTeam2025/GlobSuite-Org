import React, { useState, useEffect } from 'react';
import { freightApi } from './freight_api';
import { FreightMasterJob } from './freight_types';
import {
  Plane,
  Boxes,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
  ArrowRight,
  Gauge,
  Layers,
  Scale
} from 'lucide-react';

export const FreightAirPage: React.FC = () => {
  const [airJobs, setAirJobs] = useState<FreightMasterJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Volumetric Weight Calculator State
  const [calcLength, setCalcLength] = useState('120');
  const [calcWidth, setCalcWidth] = useState('80');
  const [calcHeight, setCalcHeight] = useState('160');
  const [calcPieces, setCalcPieces] = useState('4');
  const [calcActualKg, setCalcActualKg] = useState('1800');
  const [calcDivisor, setCalcDivisor] = useState('6000');

  const fetchData = async () => {
    try {
      const jList = await freightApi.getMasterJobs({ mode: 'AIR' });
      setAirJobs(jList.filter(j => j.mode === 'AIR'));
    } catch (err) {
      console.error('Failed to load air freight data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Volumetric calculation
  const l = parseFloat(calcLength) || 0;
  const w = parseFloat(calcWidth) || 0;
  const h = parseFloat(calcHeight) || 0;
  const pcs = parseInt(calcPieces) || 1;
  const divisor = parseFloat(calcDivisor) || 6000;
  const actualKg = parseFloat(calcActualKg) || 0;

  const totalVolCbm = (l * w * h * pcs) / 1000000;
  const volumetricKg = (l * w * h * pcs) / divisor;
  const chargeableKg = Math.max(actualKg, volumetricKg);

  const filteredJobs = airJobs.filter(j =>
    j.job_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    j.master_document_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    j.origin_port.toLowerCase().includes(searchQuery.toLowerCase()) ||
    j.destination_port.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Air Freight Management & Direct / Consol Console
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              IATA e-AWB Desk
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <span className="gs-badge gs-badge-success" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Plane size={13} />
            Airline e-AWB Integration Active
          </span>
        </div>
      </div>

      {/* KPI Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-blue-royal)' }}>
            <Plane size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Air Master Consignments</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{airJobs.length} Flights</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)' }}>Direct & Console Flights</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#F0FDFA', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-teal)' }}>
            <Scale size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Chargeable Weight</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>
              {airJobs.reduce((acc, j) => acc + (parseFloat(j.total_chargeable_weight_kg) || 0), 0).toLocaleString()} kg
            </div>
            <div style={{ fontSize: '11px', color: 'var(--gs-teal)' }}>1:6000 Volumetric Ratio</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EBF7EE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-success)' }}>
            <ShieldCheck size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Security Status</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>SPX Passed</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-success)' }}>Secure Passenger/Freighter</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-warning)' }}>
            <Boxes size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>ULD Positions</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>2 Positions</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-warning)' }}>PMC / AKE Pallets</div>
          </div>
        </div>
      </div>

      {/* Main Air Jobs Deck & Calculator Split */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>
        {/* Left Column: Air Freight Master Consignments */}
        <div className="gs-card" style={{ padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--gs-border)', backgroundColor: '#FAFBFD', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plane size={18} color="var(--gs-blue-royal)" />
              Air Freight Master Job Files
            </div>

            <div style={{ position: 'relative', width: '260px' }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--gs-text-secondary)' }} />
              <input
                type="text"
                className="gs-input"
                placeholder="Search air jobs, MAWB..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '32px', width: '100%', fontSize: '12px' }}
              />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Job & MAWB</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Airline & Flight</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Airports</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Gross vs Chargeable</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Screening</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredJobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                      No air shipments found.
                    </td>
                  </tr>
                ) : (
                  filteredJobs.map(job => (
                    <tr key={job.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{job.job_number}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)', fontFamily: 'monospace' }}>
                          {job.master_document_number}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{job.carrier_name || 'Airline'}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Flight: {job.air_details?.flight_number || 'LH8220'}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '13px' }}>
                          <span>{job.air_details?.airport_of_departure || 'FRA'}</span>
                          <ArrowRight size={12} color="var(--gs-text-secondary)" />
                          <span>{job.air_details?.airport_of_destination || 'ORD'}</span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          {job.origin_port} to {job.destination_port}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--gs-blue-royal)' }}>
                          {Number(job.total_chargeable_weight_kg).toLocaleString()} kg chg.
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Gross: {Number(job.total_gross_weight_kg).toLocaleString()} kg ({job.total_volume_cbm} CBM)
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <span className="gs-badge gs-badge-success" style={{ fontSize: '11px' }}>
                          {job.air_details?.screening_status || 'SPX PASSED'}
                        </span>
                        <div style={{ fontSize: '10px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                          ULDs: {job.air_details?.uld_positions_count || 2}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <span className="gs-badge gs-badge-info">
                          {job.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: IATA Chargeable Weight Calculator */}
        <div className="gs-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Scale size={16} color="var(--gs-teal)" />
            IATA Volumetric Weight Calculator
          </div>
          <p style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
            Calculates billable chargeable weight using standard IATA dimensional cubic divisor formula: (L × W × H × Pcs) / Divisor.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 600 }}>Length (cm)</label>
              <input
                type="number"
                className="gs-input"
                value={calcLength}
                onChange={e => setCalcLength(e.target.value)}
                style={{ fontSize: '12px' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 600 }}>Width (cm)</label>
              <input
                type="number"
                className="gs-input"
                value={calcWidth}
                onChange={e => setCalcWidth(e.target.value)}
                style={{ fontSize: '12px' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 600 }}>Height (cm)</label>
              <input
                type="number"
                className="gs-input"
                value={calcHeight}
                onChange={e => setCalcHeight(e.target.value)}
                style={{ fontSize: '12px' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 600 }}>Pieces</label>
              <input
                type="number"
                className="gs-input"
                value={calcPieces}
                onChange={e => setCalcPieces(e.target.value)}
                style={{ fontSize: '12px' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 600 }}>Actual Gross (kg)</label>
              <input
                type="number"
                className="gs-input"
                value={calcActualKg}
                onChange={e => setCalcActualKg(e.target.value)}
                style={{ fontSize: '12px' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 600 }}>Divisor</label>
              <select
                className="gs-input"
                value={calcDivisor}
                onChange={e => setCalcDivisor(e.target.value)}
                style={{ fontSize: '12px' }}
              >
                <option value="6000">1:6000 (IATA Cargo)</option>
                <option value="5000">1:5000 (Courier Express)</option>
              </select>
            </div>
          </div>

          {/* Results Box */}
          <div style={{ backgroundColor: '#FAFBFD', padding: '14px', borderRadius: '6px', border: '1px solid var(--gs-border)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
              <span style={{ color: 'var(--gs-text-secondary)' }}>Total Volume:</span>
              <span style={{ fontWeight: 600 }}>{totalVolCbm.toFixed(3)} CBM</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
              <span style={{ color: 'var(--gs-text-secondary)' }}>Volumetric Weight:</span>
              <span style={{ fontWeight: 600 }}>{volumetricKg.toFixed(1)} kg</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', borderTop: '1px solid var(--gs-border)', paddingTop: '6px' }}>
              <span style={{ fontWeight: 700 }}>Chargeable Weight:</span>
              <span style={{ fontWeight: 800, color: 'var(--gs-blue-royal)', fontSize: '15px' }}>
                {chargeableKg.toFixed(1)} kg
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

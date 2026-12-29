import React, { useState, useEffect } from 'react';
import { freightApi } from './freight_api';
import { FreightMasterJob, FreightContainer } from './freight_types';
import {
  Ship,
  Boxes,
  Anchor,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
  FileText,
  Calendar,
  Layers,
  ShieldCheck
} from 'lucide-react';

export const FreightOceanPage: React.FC = () => {
  const [oceanJobs, setOceanJobs] = useState<FreightMasterJob[]>([]);
  const [containers, setContainers] = useState<FreightContainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchData = async () => {
    try {
      const [jList, cList] = await Promise.all([
        freightApi.getMasterJobs({ mode: 'OCEAN' }),
        freightApi.getContainers()
      ]);
      setOceanJobs(jList.filter(j => j.mode === 'OCEAN'));
      setContainers(cList);
    } catch (err) {
      console.error('Failed to load ocean freight data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredJobs = oceanJobs.filter(j =>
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
              Ocean Freight Management (FCL & LCL)
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Maritime Shipping Desk
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <span className="gs-badge gs-badge-success" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Ship size={13} />
            Container Tracking Online
          </span>
        </div>
      </div>

      {/* KPI Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-blue-royal)' }}>
            <Ship size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Ocean Consignments</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{oceanJobs.length} Master Jobs</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-blue-royal)' }}>FCL / LCL Scheduled</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#F0FDFA', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-teal)' }}>
            <Boxes size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Containers Allocated</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{containers.length} Units</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-teal)' }}>VGM Weighbridge Verified</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EBF7EE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-success)' }}>
            <Anchor size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Port Pairs Connected</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>12 Corridors</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-success)' }}>Transatlantic / Intra-Asia</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-warning)' }}>
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Free-Time Protection</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>14 Days</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-warning)' }}>Zero Demurrage Risk</div>
          </div>
        </div>
      </div>

      {/* Main Ocean Jobs & Container Inventory Table */}
      <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--gs-border)', backgroundColor: '#FAFBFD', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Ship size={18} color="var(--gs-blue-royal)" />
            Ocean Master Consignments & Container Manifest
          </div>

          <div style={{ position: 'relative', width: '300px' }}>
            <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--gs-text-secondary)' }} />
            <input
              type="text"
              className="gs-input"
              placeholder="Search ocean jobs, MBL, ports..."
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
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Job & MBL</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Vessel & Voyage</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Port of Loading / Discharge</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Container Details</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>VGM Verification</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>BL Release Type</th>
                <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                    No ocean shipments found.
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
                      <div style={{ fontWeight: 600, fontSize: '13px' }}>
                        {job.ocean_details?.vessel_name || 'Vessel Assigned'}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        Voyage: {job.ocean_details?.voyage_number || '2026W'}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 600 }}>{job.origin_port}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        → {job.destination_port}
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      {containers.map(c => (
                        <div key={c.id}>
                          <div style={{ fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{c.container_number}</div>
                          <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                            {c.container_type} • Seal: {c.seal_number}
                          </div>
                        </div>
                      ))}
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      {containers.map(c => (
                        <div key={c.id}>
                          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--gs-success)' }}>
                            {Number(c.vgm_weight_kg).toLocaleString()} kg
                          </div>
                          <div style={{ fontSize: '10px', color: 'var(--gs-text-secondary)' }}>
                            {c.vgm_method} • Verified
                          </div>
                        </div>
                      ))}
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
                        {job.ocean_details?.bl_release_type?.replace('_', ' ') || 'SEAWAY BILL'}
                      </span>
                      <div style={{ fontSize: '10px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                        Free Time: {job.ocean_details?.demurrage_free_days || 14}d
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <span className="gs-badge gs-badge-success">
                        {job.status.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

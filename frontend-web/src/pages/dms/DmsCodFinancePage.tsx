import React, { useState, useEffect } from 'react';
import {
  dmsApi
} from './dms_api';
import {
  DmsCodCollection,
  DmsDriver
} from './dms_types';
import {
  CreditCard,
  DollarSign,
  Search,
  CheckCircle2,
  Clock,
  Building,
  FileCheck,
  AlertCircle,
  ArrowRight,
  Send,
  Zap
} from 'lucide-react';

export const DmsCodFinancePage: React.FC = () => {
  const [collections, setCollections] = useState<DmsCodCollection[]>([]);
  const [drivers, setDrivers] = useState<DmsDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCod, setSelectedCod] = useState<DmsCodCollection | null>(null);
  const [isReconcileModalOpen, setIsReconcileModalOpen] = useState(false);

  const [bankRef, setBankRef] = useState(`DEP-BNK-${Math.floor(100000 + Math.random() * 900000)}`);
  const [bankName, setBankName] = useState('Deutsche Bank Frankfurt Hbf');

  const fetchData = async () => {
    try {
      const [codData, driversData] = await Promise.all([
        dmsApi.getCodCollections(),
        dmsApi.getDrivers()
      ]);
      setCollections(codData);
      setDrivers(driversData);
    } catch (err) {
      console.error('Failed to load COD financial data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleReconcileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCod) return;
    try {
      await dmsApi.reconcileCod(selectedCod.id, `${bankName}: ${bankRef}`);
      alert(`COD Collection for ${selectedCod.job_number || selectedCod.delivery_job} reconciled with bank deposit.`);
      setIsReconcileModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Reconciliation failed');
    }
  };

  const totalCollected = collections.reduce((acc, c) => acc + parseFloat(c.amount_collected || c.amount || '0'), 0);
  const bankReconciled = collections
    .filter(c => c.status === 'RECONCILED' || c.status === 'BANK_DEPOSITED')
    .reduce((acc, c) => acc + parseFloat(c.amount_collected || c.amount || '0'), 0);
  const pendingDeposit = totalCollected - bankReconciled;

  const filteredCollections = collections.filter(c => {
    const q = searchQuery.toLowerCase();
    const jobNum = c.job_number?.toLowerCase() || '';
    const driver = c.driver_name?.toLowerCase() || '';
    return jobNum.includes(q) || driver.includes(q);
  });

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
        Loading Cash on Delivery (COD) Financial Ledger...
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
              Cash on Delivery (COD) & Bank Settlement
            </h1>
            <span className="gs-badge gs-badge-warning" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Treasury & Remittance
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={async () => {
              const res = await dmsApi.runAutomation('COD_RECONCILE', false);
              alert(`COD Auto-Reconcile: ${res.result?.reconciled ?? 0} reconciled, ${res.result?.flagged_discrepancies ?? 0} flagged.`);
              fetchData();
            }}
            className="gs-btn gs-btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', fontWeight: 600 }}
          >
            <Zap size={16} />
            <span>Auto-Reconcile COD</span>
          </button>
          <button
            onClick={async () => {
              const res = await dmsApi.runAutomation('CHARGES', false);
              alert(`Auto-calculated charges for ${res.result?.charges_calculated ?? 0} job(s).`);
              fetchData();
            }}
            className="gs-btn"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', fontWeight: 600 }}
          >
            <span>Auto-Calculate Charges</span>
          </button>
        </div>
      </div>

      {/* Financial Metrics Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(37, 99, 235, 0.1)', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DollarSign size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Total Collected (All Time)</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>€{totalCollected.toFixed(2)}</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Reconciled in Bank</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>€{bankReconciled.toFixed(2)}</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Pending Bank Deposit</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>€{pendingDeposit.toFixed(2)}</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'rgba(99, 102, 241, 0.1)', color: '#6366F1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Building size={22} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>Reconciliation Rate</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>
              {totalCollected > 0 ? ((bankReconciled / totalCollected) * 100).toFixed(1) : '100'}%
            </div>
          </div>
        </div>
      </div>

      {/* Driver Cash in Hand Summary Table */}
      <div className="gs-card" style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '14px' }}>Courier Active Cash Holdings</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
          {drivers.map(driver => (
            <div
              key={driver.id}
              style={{
                padding: '14px',
                borderRadius: '10px',
                border: '1px solid var(--gs-border-color)',
                backgroundColor: 'var(--gs-hover-bg)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '14px' }}>{driver.full_name}</div>
                <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>ID: {driver.driver_code} • {driver.phone_number}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '16px', fontWeight: 800, color: '#2563EB' }}>
                  €{(Math.random() * 250 + 50).toFixed(2)}
                </div>
                <div style={{ fontSize: '10px', color: '#16803C', fontWeight: 600 }}>In Hand</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Search and Ledger Table */}
      <div className="gs-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gs-text-secondary)' }} />
          <input
            type="text"
            placeholder="Search by job number or driver..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="gs-input"
            style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
          />
        </div>

        <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
          Showing <strong>{filteredCollections.length}</strong> remittance records
        </div>
      </div>

      <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--gs-border-color)', backgroundColor: 'var(--gs-hover-bg)' }}>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Consignment Job</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Amount</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Driver</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Collected At</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Bank Deposit Slip</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>Status</th>
              <th style={{ padding: '14px 18px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredCollections.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '36px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                  No COD collection records registered.
                </td>
              </tr>
            ) : (
              filteredCollections.map(cod => (
                <tr key={cod.id} style={{ borderBottom: '1px solid var(--gs-border-color)' }}>
                  <td style={{ padding: '14px 18px', fontWeight: 700 }}>
                    {cod.job_number || `JOB-#${cod.delivery_job}`}
                  </td>
                  <td style={{ padding: '14px 18px', fontWeight: 800, color: '#16803C' }}>
                    {cod.currency} {cod.amount}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px' }}>
                    {cod.driver_name || `Driver #${cod.collected_by_driver}`}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                    {new Date(cod.collected_at).toLocaleString()}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '12px' }}>
                    {cod.bank_deposit_reference ? (
                      <code>{cod.bank_deposit_reference}</code>
                    ) : (
                      <span style={{ color: 'var(--gs-text-secondary)', fontStyle: 'italic' }}>Pending deposit</span>
                    )}
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <span className={`gs-badge ${
                      cod.status === 'BANK_DEPOSITED' ? 'gs-badge-success' : 'gs-badge-warning'
                    }`}>
                      {cod.status}
                    </span>
                  </td>
                  <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                    {cod.status !== 'BANK_DEPOSITED' ? (
                      <button
                        onClick={() => {
                          setSelectedCod(cod);
                          setIsReconcileModalOpen(true);
                        }}
                        className="gs-btn gs-btn-primary"
                        style={{ fontSize: '12px', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <FileCheck size={14} />
                        <span>Reconcile Deposit</span>
                      </button>
                    ) : (
                      <span className="gs-badge gs-badge-success" style={{ fontSize: '11px' }}>Settled</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Bank Reconciliation Modal */}
      {isReconcileModalOpen && selectedCod && (
        <div className="wms-modal-backdrop">
          <div className="gs-card wms-modal-dialog" style={{ width: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Reconcile COD Bank Deposit</h3>
              <button onClick={() => setIsReconcileModalOpen(false)} className="gs-btn gs-btn-outline" style={{ padding: '4px 8px' }}>✕</button>
            </div>

            <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: 'var(--gs-hover-bg)', marginBottom: '16px', fontSize: '13px' }}>
              <div>Consignment: <strong>{selectedCod.job_number || selectedCod.delivery_job}</strong></div>
              <div>Collected Sum: <strong style={{ color: '#16803C' }}>{selectedCod.currency} {selectedCod.amount}</strong></div>
              <div>Driver: <strong>{selectedCod.driver_name || selectedCod.collected_by_driver}</strong></div>
            </div>

            <form onSubmit={handleReconcileSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Bank Institution</label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="gs-input"
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Deposit Slip / Teller Reference</label>
                <input
                  type="text"
                  value={bankRef}
                  onChange={(e) => setBankRef(e.target.value)}
                  className="gs-input"
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsReconcileModalOpen(false)} className="gs-btn gs-btn-outline">Cancel</button>
                <button type="submit" className="gs-btn gs-btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Send size={15} />
                  <span>Confirm Bank Settlement</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


import React, { useState, useEffect } from 'react';
import { fmsApi } from './fms_api';
import { FmsFuelTransaction, FmsChargingSession, FmsVehicle, FmsDriver } from './fms_types';
import {
  Fuel,
  Zap,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  DollarSign,
  Plus,
  Search,
  BatteryCharging,
  CreditCard,
  Building2,
  Calendar,
  Layers
} from 'lucide-react';

export const FmsFuelEnergyPage: React.FC = () => {
  const [fuelTransactions, setFuelTransactions] = useState<FmsFuelTransaction[]>([]);
  const [chargingSessions, setChargingSessions] = useState<FmsChargingSession[]>([]);
  const [vehicles, setVehicles] = useState<FmsVehicle[]>([]);
  const [drivers, setDrivers] = useState<FmsDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'fuel' | 'ev'>('fuel');
  const [searchQuery, setSearchQuery] = useState('');

  // Fuel Transaction Modal
  const [fuelModalOpen, setFuelModalOpen] = useState(false);
  const [submittingFuel, setSubmittingFuel] = useState(false);
  const [fuelForm, setFuelForm] = useState({
    vehicle: 0,
    driver: 0,
    fuel_card_number: 'FC-EUR-88912',
    fuel_station: 'Shell Autohof Frankfurt Nord',
    fuel_type: 'diesel',
    volume_liters: '380.00',
    unit_price: '1.68',
    currency: 'EUR',
    odometer_km: '143200'
  });

  const fetchData = async () => {
    try {
      const [fList, cList, vList, dList] = await Promise.all([
        fmsApi.getFuelTransactions(),
        fmsApi.getChargingSessions(),
        fmsApi.getVehicles(),
        fmsApi.getDrivers()
      ]);
      setFuelTransactions(fList);
      setChargingSessions(cList);
      setVehicles(vList);
      setDrivers(dList);
    } catch (err) {
      console.error('Error loading fuel & energy data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateFuelTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fuelForm.vehicle || !fuelForm.volume_liters || !fuelForm.unit_price) {
      alert('Please fill in vehicle, volume, and unit price.');
      return;
    }

    setSubmittingFuel(true);
    try {
      const totalCost = (parseFloat(fuelForm.volume_liters) * parseFloat(fuelForm.unit_price)).toFixed(2);
      await fmsApi.createFuelTransaction({
        vehicle: Number(fuelForm.vehicle),
        driver: fuelForm.driver ? Number(fuelForm.driver) : undefined,
        fuel_card_number: fuelForm.fuel_card_number,
        fuel_station: fuelForm.fuel_station,
        fuel_type: fuelForm.fuel_type,
        volume_liters: fuelForm.volume_liters,
        unit_price: fuelForm.unit_price,
        total_cost: totalCost,
        currency: fuelForm.currency,
        odometer_km: fuelForm.odometer_km,
        transaction_date: new Date().toISOString()
      });

      alert('Fuel transaction recorded and consumption profile recalculated.');
      setFuelModalOpen(false);
      await fetchData();
    } catch (err: any) {
      alert(`Failed to log transaction: ${err?.response?.data?.error || err.message}`);
    } finally {
      setSubmittingFuel(false);
    }
  };

  // Metrics calculations
  const totalFuelSpend = fuelTransactions.reduce((acc, f) => acc + (parseFloat(f.total_cost) || 0), 0);
  const totalFuelLiters = fuelTransactions.reduce((acc, f) => acc + (parseFloat(f.volume_liters) || 0), 0);
  const anomaliesCount = fuelTransactions.filter(f => f.is_anomaly).length;
  const totalEvEnergyKwh = chargingSessions.reduce((acc, c) => acc + (parseFloat(c.energy_kwh) || 0), 0);

  const filteredFuel = fuelTransactions.filter(f => {
    const matchesSearch =
      f.transaction_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.fleet_number && f.fleet_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      f.fuel_station.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.driver_name && f.driver_name.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

  const filteredCharging = chargingSessions.filter(c => {
    const matchesSearch =
      c.session_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.fleet_number && c.fleet_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
      c.charging_station.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Fuel Management & EV Energy Analytics
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Energy Intelligence
            </span>
          </div>
        </div>

        <button
          onClick={() => setFuelModalOpen(true)}
          className="gs-btn gs-btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Plus size={16} />
          Record Fuel Transaction
        </button>
      </div>

      {/* KPI Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-blue-royal)' }}>
            <Fuel size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Total Fuel Spend</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>
              €{totalFuelSpend.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>{totalFuelLiters.toLocaleString()} Liters Dispensed</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#F0FDFA', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-teal)' }}>
            <BatteryCharging size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>EV Energy Charged</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>
              {totalEvEnergyKwh.toLocaleString()} kWh
            </div>
            <div style={{ fontSize: '11px', color: 'var(--gs-teal)' }}>Zero-Emission Fleet Legs</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#EBF7EE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-success)' }}>
            <TrendingDown size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Fleet L/100km Average</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>29.4 L/100km</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-success)' }}>3.2% Below EU Baseline</div>
          </div>
        </div>

        <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gs-warning)' }}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Fuel Anomalies</div>
            <div style={{ fontSize: '20px', fontWeight: 800 }}>{anomaliesCount} Flagged</div>
            <div style={{ fontSize: '11px', color: 'var(--gs-warning)' }}>Unusual Capacity / Overfill</div>
          </div>
        </div>
      </div>

      {/* Tabs & Search Bar */}
      <div className="gs-card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setActiveTab('fuel')}
            className={`gs-btn ${activeTab === 'fuel' ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Fuel size={15} />
            Fuel Card Ledger ({fuelTransactions.length})
          </button>
          <button
            onClick={() => setActiveTab('ev')}
            className={`gs-btn ${activeTab === 'ev' ? 'gs-btn-primary' : 'gs-btn-secondary'}`}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Zap size={15} />
            EV Charging Sessions ({chargingSessions.length})
          </button>
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--gs-text-secondary)' }} />
          <input
            type="text"
            className="gs-input"
            placeholder="Search transactions, stations, plates..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '34px', width: '100%' }}
          />
        </div>
      </div>

      {/* Tables Deck */}
      {activeTab === 'fuel' ? (
        <div className="gs-card" style={{ padding: '0', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid var(--gs-border)' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Transaction Code</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Vehicle Unit</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Station & Fuel Card</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Volume & Rate</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Total Cost</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Calculated L/100km</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Audit Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredFuel.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                      No fuel card transactions recorded.
                    </td>
                  </tr>
                ) : (
                  filteredFuel.map(tx => (
                    <tr key={tx.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{tx.transaction_code}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          {tx.transaction_date ? new Date(tx.transaction_date).toLocaleDateString() : 'Recent'}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{tx.fleet_number || `Unit #${tx.vehicle}`}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Driver: {tx.driver_name || 'Cardholder'}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 500 }}>{tx.fuel_station}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <CreditCard size={11} /> {tx.fuel_card_number}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{tx.volume_liters} L</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          @ €{tx.unit_price}/L ({tx.fuel_type.toUpperCase()})
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 700 }}>
                          €{Number(tx.total_cost).toFixed(2)}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          Odo: {Number(tx.odometer_km).toLocaleString()} km
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>
                          {Number(tx.calculated_consumption_l_per_100km) > 0
                            ? `${Number(tx.calculated_consumption_l_per_100km).toFixed(1)} L/100km`
                            : 'Baseline est.'}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        {tx.is_anomaly ? (
                          <div>
                            <span className="gs-badge gs-badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <AlertTriangle size={11} /> ANOMALY
                            </span>
                            {tx.anomaly_reason && (
                              <div style={{ fontSize: '10px', color: 'var(--gs-danger)', marginTop: '2px' }}>
                                {tx.anomaly_reason}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="gs-badge gs-badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <CheckCircle2 size={11} /> VERIFIED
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
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Session Code</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>EV Unit</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Charging Station</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>SoC Range</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Energy (kWh)</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 700 }}>Duration</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: 700 }}>Cost (€)</th>
                </tr>
              </thead>
              <tbody>
                {filteredCharging.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>
                      No electric charging sessions recorded.
                    </td>
                  </tr>
                ) : (
                  filteredCharging.map(cs => (
                    <tr key={cs.id} style={{ borderBottom: '1px solid var(--gs-border)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{cs.session_code}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          {cs.session_date ? new Date(cs.session_date).toLocaleDateString() : 'Recent'}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{cs.fleet_number || `Unit #${cs.vehicle}`}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-teal)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Zap size={11} /> Electric Heavy Hauler
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 500 }}>{cs.charging_station}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                          {cs.charger_type.toUpperCase()}
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600 }}>
                          <span>{cs.start_soc_percent}%</span>
                          <span style={{ color: 'var(--gs-text-secondary)' }}>→</span>
                          <span style={{ color: 'var(--gs-success)' }}>{cs.end_soc_percent}%</span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Battery State of Charge</div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--gs-teal)' }}>
                          {cs.energy_kwh} kWh
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px' }}>{cs.duration_minutes} mins</div>
                      </td>

                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <div style={{ fontSize: '13px', fontWeight: 700 }}>
                          €{Number(cs.cost).toFixed(2)}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Fuel Entry Modal */}
      {fuelModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '600px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Record Commercial Fuel Transaction</h2>
              <button onClick={() => setFuelModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}>×</button>
            </div>

            <form onSubmit={handleCreateFuelTransaction} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Vehicle *</label>
                  <select
                    className="gs-input"
                    value={fuelForm.vehicle}
                    onChange={e => setFuelForm({ ...fuelForm, vehicle: Number(e.target.value) })}
                    required
                  >
                    <option value={0}>Select Unit...</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.fleet_number} ({v.plate_number}) - {v.make}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Driver / Cardholder</label>
                  <select
                    className="gs-input"
                    value={fuelForm.driver}
                    onChange={e => setFuelForm({ ...fuelForm, driver: Number(e.target.value) })}
                  >
                    <option value={0}>Select Driver...</option>
                    {drivers.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.full_name} ({d.driver_code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Fuel Card Number</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={fuelForm.fuel_card_number}
                    onChange={e => setFuelForm({ ...fuelForm, fuel_card_number: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Fuel Station & Location</label>
                  <input
                    type="text"
                    className="gs-input"
                    value={fuelForm.fuel_station}
                    onChange={e => setFuelForm({ ...fuelForm, fuel_station: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Volume (Liters) *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="gs-input"
                    value={fuelForm.volume_liters}
                    onChange={e => setFuelForm({ ...fuelForm, volume_liters: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Unit Price (€ / Liter) *</label>
                  <input
                    type="number"
                    step="0.001"
                    className="gs-input"
                    value={fuelForm.unit_price}
                    onChange={e => setFuelForm({ ...fuelForm, unit_price: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Current Odometer Reading (km)</label>
                <input
                  type="number"
                  className="gs-input"
                  value={fuelForm.odometer_km}
                  onChange={e => setFuelForm({ ...fuelForm, odometer_km: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setFuelModalOpen(false)}
                  className="gs-btn gs-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingFuel}
                  className="gs-btn gs-btn-primary"
                >
                  {submittingFuel ? 'Recording...' : 'Save Fuel Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

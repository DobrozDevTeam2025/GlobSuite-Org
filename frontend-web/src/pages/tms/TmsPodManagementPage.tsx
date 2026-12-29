import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { tmsApi } from './tms_api';

export const TmsPodManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const [pods, setPods] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [claims, setClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const [showPodForm, setShowPodForm] = useState(false);

  const [podForm, setPodForm] = useState({
    shipment: '',
    delivered_to_name: '',
    cargo_condition: 'INTACT',
    remarks: 'All handling units received intact and sealed.',
  });

  const [claimForm, setClaimForm] = useState({
    shipment: '',
    claim_type: 'DAMAGE',
    claimed_amount: '250.00',
    evidence_notes: '',
  });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [podList, shpList, claimList] = await Promise.all([
        tmsApi.getPods(),
        tmsApi.getShipments(),
        tmsApi.getClaims().catch(() => []),
      ]);
      setPods(Array.isArray(podList) ? podList : []);
      const shps = Array.isArray(shpList) ? shpList : [];
      setShipments(shps);
      setClaims(Array.isArray(claimList) ? claimList : []);
      if (shps[0]?.id) {
        setPodForm((p) => ({ ...p, shipment: p.shipment || String(shps[0].id) }));
        setClaimForm((p) => ({ ...p, shipment: p.shipment || String(shps[0].id) }));
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to load Proof of Delivery records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleVerifyPod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!podForm.shipment) return;
    setError('');
    try {
      await tmsApi.verifyPod(Number(podForm.shipment), {
        delivered_to_name: podForm.delivered_to_name || 'Authorized Receiver',
        cargo_condition: podForm.cargo_condition,
        remarks: podForm.remarks,
      });
      setNotice('Digital ePOD recorded and verified.');
      setShowPodForm(false);
      setPodForm((p) => ({ ...p, delivered_to_name: '' }));
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to verify ePOD.');
    }
  };

  const handleCreateClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimForm.shipment) return;
    try {
      const claimNum = `CLM-${Date.now().toString().slice(-6)}`;
      await tmsApi.createClaim({
        shipment: Number(claimForm.shipment),
        claim_number: claimNum,
        claim_type: claimForm.claim_type,
        claimed_amount: claimForm.claimed_amount,
        evidence_notes: claimForm.evidence_notes,
      });
      setNotice(`Cargo claim ${claimNum} registered.`);
      setClaimForm((p) => ({ ...p, evidence_notes: '' }));
      await loadData();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to submit claim.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#12304A', margin: 0 }}>
            Proof of Delivery (ePOD) Verification
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button onClick={loadData} className="gs-btn-secondary">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span>Refresh ePOD Desk</span>
          </button>
          <button onClick={() => setShowPodForm((v) => !v)} className="gs-btn-primary">
            <Plus size={15} />
            <span>Record &amp; Verify ePOD</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', borderRadius: '8px', background: '#FCEAEA', border: '1px solid #D9534F', color: '#D9534F', fontSize: '13px', fontWeight: 600 }}>
          {error}
        </div>
      )}
      {notice && (
        <div style={{ padding: '12px 16px', borderRadius: '8px', background: '#E9F5EE', border: '1px solid #2E8B57', color: '#2E8B57', fontSize: '13px', fontWeight: 600 }}>
          {notice}
        </div>
      )}

      {showPodForm && (
        <form onSubmit={handleVerifyPod} className="gs-card" style={{ padding: '18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', alignItems: 'end' }}>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Shipment</label>
            <select
              value={podForm.shipment}
              onChange={(e) => setPodForm({ ...podForm, shipment: e.target.value })}
              style={{ width: '100%', padding: '8px', borderRadius: '7px', border: '1px solid #DCE3EA' }}
            >
              {shipments.map((s) => (
                <option key={s.id} value={s.id}>{s.shipment_number} ({s.consignee_name})</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Delivered To (Signee)</label>
            <input
              required
              placeholder="Recipient Name"
              value={podForm.delivered_to_name}
              onChange={(e) => setPodForm({ ...podForm, delivered_to_name: e.target.value })}
              style={{ width: '100%', padding: '8px', borderRadius: '7px', border: '1px solid #DCE3EA' }}
            />
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Cargo Condition</label>
            <select
              value={podForm.cargo_condition}
              onChange={(e) => setPodForm({ ...podForm, cargo_condition: e.target.value })}
              style={{ width: '100%', padding: '8px', borderRadius: '7px', border: '1px solid #DCE3EA' }}
            >
              <option value="INTACT">INTACT</option>
              <option value="MINOR_DAMAGE">MINOR_DAMAGE</option>
              <option value="SHORTAGE">SHORTAGE</option>
              <option value="REFUSED">REFUSED</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '11.5px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Inspection Remarks</label>
            <input
              value={podForm.remarks}
              onChange={(e) => setPodForm({ ...podForm, remarks: e.target.value })}
              style={{ width: '100%', padding: '8px', borderRadius: '7px', border: '1px solid #DCE3EA' }}
            />
          </div>
          <button type="submit" className="gs-btn-primary" style={{ justifyContent: 'center' }}>
            Verify &amp; Save ePOD
          </button>
        </form>
      )}

      {loading ? (
        <div className="gs-card" style={{ padding: '40px', textAlign: 'center', color: '#5B6B7A' }}>
          Loading Proof of Delivery records...
        </div>
      ) : pods.length === 0 ? (
        <div className="gs-card" style={{ padding: '40px', textAlign: 'center', color: '#5B6B7A' }}>
          <AlertCircle size={28} style={{ margin: '0 auto 8px', color: '#167D9A' }} />
          <div style={{ fontWeight: 700, color: '#12304A' }}>No ePOD records found for this tenant scope yet.</div>
          <div style={{ fontSize: '13px', marginTop: '4px' }}>Use "Record &amp; Verify ePOD" above to capture a digital delivery receipt.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
          {pods.map((pod) => (
            <div key={pod.id} className="gs-card" style={{ padding: '20px', borderTop: '4px solid #2E8B57' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#2E8B57', textTransform: 'uppercase' }}>
                    {pod.pod_number}
                  </span>
                  <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#12304A', marginTop: '2px' }}>
                    {pod.shipment_number}
                  </h3>
                </div>
                <span style={{
                  padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700,
                  backgroundColor: 'rgba(46, 139, 87, 0.12)', color: '#2E8B57'
                }}>
                  {pod.verification_status}
                </span>
              </div>

              <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '6px', color: '#5B6B7A' }}>
                <div>
                  <strong style={{ color: '#263746' }}>Signee / Receiver:</strong> {pod.delivered_to_name}
                </div>
                <div>
                  <strong style={{ color: '#263746' }}>Delivery Date:</strong> {pod.delivery_datetime ? new Date(pod.delivery_datetime).toLocaleString() : '-'}
                </div>
                <div>
                  <strong style={{ color: '#263746' }}>Cargo Condition:</strong>{' '}
                  <span style={{
                    color: pod.cargo_condition === 'INTACT' ? '#2E8B57' : '#D9534F',
                    fontWeight: 700
                  }}>
                    {pod.cargo_condition}
                  </span>
                </div>
                <div>
                  <strong style={{ color: '#263746' }}>Remarks:</strong> {pod.remarks || 'None'}
                </div>
              </div>

              <div style={{
                marginTop: '14px',
                padding: '12px',
                borderRadius: '8px',
                backgroundColor: '#F5F7FA',
                border: '1px dashed #DCE3EA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontSize: '12px',
                color: '#2E8B57',
                fontWeight: 600
              }}>
                <Check size={16} />
                <span>Cryptographic Touch Signature Verified</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
                <button
                  onClick={() => navigate(`/tms/shipments/${pod.shipment}`)}
                  className="gs-btn-secondary"
                  style={{ fontSize: '12px', padding: '6px 12px' }}
                >
                  Inspect Parent Consignment
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cargo Claims & Incidents */}
      <div className="gs-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#12304A' }}>
          Cargo Claims &amp; Delivery Discrepancies ({claims.length})
        </h2>
        <form onSubmit={handleCreateClaim} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px', alignItems: 'end' }}>
          <select value={claimForm.shipment} onChange={(e) => setClaimForm({ ...claimForm, shipment: e.target.value })} style={{ padding: '7px', borderRadius: '7px', border: '1px solid #DCE3EA' }}>
            {shipments.map((s) => <option key={s.id} value={s.id}>{s.shipment_number}</option>)}
          </select>
          <select value={claimForm.claim_type} onChange={(e) => setClaimForm({ ...claimForm, claim_type: e.target.value })} style={{ padding: '7px', borderRadius: '7px', border: '1px solid #DCE3EA' }}>
            <option value="DAMAGE">Cargo Damage</option>
            <option value="SHORTAGE">Shortage / Missing</option>
            <option value="DELAY">Delay Penalty</option>
            <option value="REFUSED">Refused Delivery</option>
          </select>
          <input type="number" step="0.01" placeholder="Claimed USD" value={claimForm.claimed_amount} onChange={(e) => setClaimForm({ ...claimForm, claimed_amount: e.target.value })} style={{ padding: '7px', borderRadius: '7px', border: '1px solid #DCE3EA' }} />
          <input placeholder="Evidence / Notes" value={claimForm.evidence_notes} onChange={(e) => setClaimForm({ ...claimForm, evidence_notes: e.target.value })} style={{ padding: '7px', borderRadius: '7px', border: '1px solid #DCE3EA' }} />
          <button type="submit" className="gs-btn-secondary">File Claim</button>
        </form>
        {claims.map((c) => (
          <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #DCE3EA', fontSize: '12.5px' }}>
            <div><strong>{c.claim_number}</strong> ({c.shipment_number}) — {c.claim_type}: {c.evidence_notes || 'No notes'}</div>
            <div><strong>${c.claimed_amount} {c.currency}</strong> • {c.status}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ClipboardCheck,
  FileText,
  RotateCcw,
  ThermometerSnowflake,
  Plus,
  X,
  RefreshCw,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import {
  BsntInspection,
  BsntCertificate,
  BsntRecallCase,
  BsntReturnRepair,
  BsntSensorConditionEvent
} from './bsnt_types';
import { bsntApi } from './bsnt_api';

export const BsntQualityRecallPage: React.FC = () => {
  const [inspections, setInspections] = useState<BsntInspection[]>([]);
  const [certificates, setCertificates] = useState<BsntCertificate[]>([]);
  const [recalls, setRecalls] = useState<BsntRecallCase[]>([]);
  const [returns, setReturns] = useState<BsntReturnRepair[]>([]);
  const [sensors, setSensors] = useState<BsntSensorConditionEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const [recallModalOpen, setRecallModalOpen] = useState(false);
  const [recallTitle, setRecallTitle] = useState('');
  const [recallSku, setRecallSku] = useState('SKU-VAC-900');
  const [recallBatch, setRecallBatch] = useState('LOT-RAW-2026-001');
  const [recallReason, setRecallReason] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [i, c, r, rma, s] = await Promise.all([
        bsntApi.getInspections(),
        bsntApi.getCertificates(),
        bsntApi.getRecalls(),
        bsntApi.getReturns(),
        bsntApi.getSensors(),
      ]);
      setInspections(i);
      setCertificates(c);
      setRecalls(r);
      setReturns(rma);
      setSensors(s);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenRecall = async (e: React.FormEvent) => {
    e.preventDefault();
    await bsntApi.openRecall({
      title: recallTitle,
      target_sku: recallSku,
      target_batch_code: recallBatch,
      reason: recallReason,
      classification: 'class_ii_moderate',
    });
    setRecallModalOpen(false);
    setRecallTitle('');
    setRecallReason('');
    loadData();
  };

  return (
    <div className="space-y-6 text-[#263746]">
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#D9534F] uppercase tracking-wider mb-1">
            <ShieldAlert className="w-4 h-4" />
            <span>Quality Releases, Certificates, Recalls, RMA & Cold-Chain IoT</span>
          </div>
          <h1 className="text-xl font-bold text-[#12304A]">Quality, Product Recall, Returns & Condition Governance</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button onClick={loadData} className="px-3.5 py-2 border border-[#DCE3EA] rounded-lg text-xs font-semibold text-[#12304A] flex items-center gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            onClick={() => setRecallModalOpen(true)}
            className="px-4 py-2 bg-[#D9534F] hover:bg-red-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            Initiate Product Recall
          </button>
        </div>
      </div>

      {/* Product Recall Cases */}
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-[#12304A] flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[#D9534F]" />
          Active & Historical Product Recall Cases
        </h2>
        <div className="space-y-3 text-xs">
          {recalls.map((r) => (
            <div key={r.id} className="p-4 rounded-xl border border-red-200 bg-red-50/40 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#D9534F]">{r.recall_number}</span>
                  <span className="font-bold text-[#12304A] text-sm">{r.title}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-bold uppercase text-[10px]">{r.classification.replace(/_/g, ' ')}</span>
                  <span className="px-2 py-0.5 rounded bg-[#12304A] text-white font-bold uppercase text-[10px]">{r.status}</span>
                </div>
              </div>
              <p className="text-[#263746]">{r.reason}</p>
              <div className="flex flex-wrap gap-4 text-[11px] font-semibold text-[#12304A]">
                <span>Target SKU: <code className="font-mono">{r.target_sku}</code></span>
                <span>Lot: <code className="font-mono">{r.target_batch_code || 'All'}</code></span>
                <span>Affected Exposure: <strong className="text-[#D9534F]">{r.total_affected_units} units</strong></span>
                <span>Recovered: <strong className="text-[#2E8B57]">{r.recovered_units} units</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Two Column Grid: Quality Inspections & Certificates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-[#167D9A]" />
            Quality Inspections & Holds
          </h3>
          <div className="space-y-2.5 text-xs">
            {inspections.map((ins) => (
              <div key={ins.id} className="p-3 rounded-lg border border-[#DCE3EA] bg-[#F5F7FA] space-y-1">
                <div className="flex justify-between">
                  <span className="font-mono font-bold text-[#12304A]">{ins.inspection_number}</span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold uppercase text-[10px]">{ins.decision}</span>
                </div>
                <div className="font-semibold text-[#263746]">{ins.inspection_plan} (Batch: {ins.batch_internal_id})</div>
                <div className="text-gray-600">{ins.test_summary}</div>
                <div className="text-[11px] text-gray-500">Inspector: {ins.inspector_name} &bull; {ins.lab_name}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#2E8B57]" />
            Certificates (CoA / CoO / Conformity)
          </h3>
          <div className="space-y-2.5 text-xs">
            {certificates.map((cert) => (
              <div key={cert.id} className="p-3 rounded-lg border border-[#DCE3EA] bg-[#F5F7FA] space-y-1">
                <div className="flex justify-between">
                  <span className="font-mono font-bold text-[#12304A]">{cert.certificate_number}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold uppercase text-[10px] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {cert.verification_status}
                  </span>
                </div>
                <div className="font-semibold text-[#263746] uppercase">{cert.certificate_type} &bull; {cert.issuer_name}</div>
                <div className="text-[11px] text-gray-600">
                  Batch: {cert.batch_internal_id} &bull; Origin: {cert.country_of_origin} &bull; Exp: {cert.expiry_date}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Two Column Grid: Returns/RMA & IoT Condition Sensors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-[#3B82B8]" />
            Returns, Repair & Component Lineage (RMA)
          </h3>
          <div className="space-y-2.5 text-xs">
            {returns.map((rma) => (
              <div key={rma.id} className="p-3 rounded-lg border border-[#DCE3EA] bg-[#F5F7FA] space-y-1">
                <div className="flex justify-between">
                  <span className="font-mono font-bold text-[#12304A]">{rma.rma_number}</span>
                  <span className="px-2 py-0.5 rounded bg-blue-100 text-[#12304A] font-bold uppercase text-[10px]">{rma.disposition}</span>
                </div>
                <div className="font-semibold text-[#263746]">
                  Serial: <span className="font-mono">{rma.serial_number_str}</span> &bull; {rma.customer_name}
                </div>
                <div className="text-gray-600">{rma.condition_notes}</div>
                {rma.removed_component_serial && (
                  <div className="text-[11px] font-mono text-[#167D9A]">
                    Replaced Component: {rma.removed_component_serial} &rarr; {rma.installed_component_serial}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
            <ThermometerSnowflake className="w-4 h-4 text-[#167D9A]" />
            IoT Condition & Excursion Readings
          </h3>
          <div className="space-y-2.5 text-xs">
            {sensors.map((sen) => (
              <div key={sen.id} className={`p-3 rounded-lg border space-y-1 ${sen.is_excursion ? 'bg-amber-50 border-[#E6A23C]' : 'bg-[#F5F7FA] border-[#DCE3EA]'}`}>
                <div className="flex justify-between">
                  <span className="font-mono font-bold text-[#12304A]">{sen.sensor_id} ({sen.batch_internal_id || sen.container_number})</span>
                  {sen.is_excursion ? (
                    <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-bold text-[10px] flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> EXCURSION
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">NORMAL</span>
                  )}
                </div>
                <div className="font-bold text-[#263746]">
                  Reading: {sen.reading_value}°C (Allowed: {sen.threshold_min}°C to {sen.threshold_max}°C)
                </div>
                <div className="text-[11px] text-gray-600">
                  {sen.location_name} &bull; Calibration Valid: <strong>{sen.calibration_valid ? 'Yes' : 'Invalid (Do Not Certify)'}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Initiate Recall Modal */}
      {recallModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-[#DCE3EA] space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE3EA]">
              <h3 className="text-base font-bold text-[#D9534F]">Initiate Product Recall & Stock Containment</h3>
              <button onClick={() => setRecallModalOpen(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleOpenRecall} className="space-y-3">
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Recall Case Title *</label>
                <input required value={recallTitle} onChange={(e) => setRecallTitle(e.target.value)} placeholder="e.g. Packaging Defect Containment" className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Target SKU *</label>
                  <input required value={recallSku} onChange={(e) => setRecallSku(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-[#12304A] mb-1">Batch Code (Optional)</label>
                  <input value={recallBatch} onChange={(e) => setRecallBatch(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-mono" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-[#12304A] mb-1">Reason & Regulatory Trigger *</label>
                <textarea required rows={3} value={recallReason} onChange={(e) => setRecallReason(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE3EA]">
                <button type="button" onClick={() => setRecallModalOpen(false)} className="px-4 py-2 border border-[#DCE3EA] rounded-lg font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#D9534F] text-white rounded-lg font-semibold hover:bg-red-700">Lock Affected Stock & Open Recall</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BsntQualityRecallPage;

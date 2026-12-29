import React, { useState, useEffect } from 'react';
import {
  ScanLine,
  Ship,
  CheckCircle2,
  AlertTriangle,
  Warehouse,
  RefreshCw,
  ShieldAlert
} from 'lucide-react';
import { BsntTraceabilityEvent, BsntSerialNumber } from './bsnt_types';
import { bsntApi } from './bsnt_api';

export const BsntOperationsPage: React.FC = () => {
  const [scannedValue, setScannedValue] = useState('');
  const [eventType, setEventType] = useState('put_away');
  const [facility, setFacility] = useState('Frankfurt Pharma Cold Hub');
  const [locationBin, setLocationBin] = useState('COLD-ZONE-A1');
  const [containerNum, setContainerNum] = useState('MSKU-894102-45G1');
  const [shipmentRef, setShipmentRef] = useState('SHP-2026-9910');
  const [sourceDoc, setSourceDoc] = useState('GRN-2026-0881');

  const [scanResult, setScanResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [events, setEvents] = useState<BsntTraceabilityEvent[]>([]);
  const [serials, setSerials] = useState<BsntSerialNumber[]>([]);

  const loadData = async () => {
    const [evs, sers] = await Promise.all([bsntApi.getEvents(), bsntApi.getSerials()]);
    setEvents(evs);
    setSerials(sers);
  };

  useEffect(() => {
    loadData();
  }, []);

  const executeScan = async (val: string) => {
    if (!val.trim()) return;
    setScanResult(null);
    try {
      const res = await bsntApi.processScan({
        scanned_value: val.trim(),
        event_type: eventType,
        facility_name: facility,
        location_bin: locationBin,
        container_number: containerNum,
        shipment_ref: shipmentRef,
        source_document: sourceDoc,
        idempotency_key: `web-${val.trim()}-${eventType}-${Date.now()}`,
      });
      setScanResult({ ok: true, msg: res.message || 'Scan verified & logged to immutable history.' });
      setScannedValue('');
      loadData();
    } catch (err: any) {
      setScanResult({ ok: false, msg: err.message || 'Scan blocked by compliance or validation rule.' });
    }
  };

  return (
    <div className="space-y-6 text-[#263746]">
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#167D9A] uppercase tracking-wider mb-1">
            <ScanLine className="w-4 h-4" />
            <span>Receiving, Movement, Pick/Pack/Dispatch & Container Reconciliation</span>
          </div>
          <h1 className="text-xl font-bold text-[#12304A]">Warehouse Operations & International Shipment Traceability</h1>
        </div>
        <button onClick={loadData} className="px-3.5 py-2 border border-[#DCE3EA] rounded-lg text-xs font-semibold text-[#12304A] flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Scan & Dispatch Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#12304A] flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-[#167D9A]" />
            Operational Scan Gate
          </h2>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-[#12304A] mb-1">Workflow Checkpoint</label>
              <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-semibold">
                <option value="received">Inbound Receiving (GRN / ASN)</option>
                <option value="put_away">Warehouse Put-Away to Bin</option>
                <option value="picked">Wave Picking Verification</option>
                <option value="packed">Packing & Container Stuffing</option>
                <option value="dispatched">Gate Dispatch (Marks In-Transit, NOT Delivered)</option>
                <option value="delivered_epod">Authorised Delivery Confirmation (ePOD)</option>
                <option value="quarantined">Quarantine Hold Lock</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-[#12304A] mb-1">Warehouse / Port Facility</label>
              <input value={facility} onChange={(e) => setFacility(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A]" />
            </div>
            <div>
              <label className="block font-bold text-[#12304A] mb-1">Target Bin / Lane</label>
              <input value={locationBin} onChange={(e) => setLocationBin(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-mono" />
            </div>
            <div>
              <label className="block font-bold text-[#12304A] mb-1">Container / Seal / Shipment</label>
              <input value={containerNum} onChange={(e) => setContainerNum(e.target.value)} className="w-full px-3 py-2 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-[#12304A] font-mono" />
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeScan(scannedValue);
            }}
            className="space-y-2.5"
          >
            <label className="block text-xs font-bold text-[#12304A]">Scan Batch ID or Serial Number</label>
            <div className="flex gap-2">
              <input
                value={scannedValue}
                onChange={(e) => setScannedValue(e.target.value)}
                placeholder="Scan or enter e.g. VAC-100201 or LOT-CHM-2026-009"
                className="flex-1 px-3 py-2.5 bg-[#F5F7FA] border-2 border-[#167D9A] rounded-lg font-mono text-sm font-bold text-[#12304A]"
              />
              <button type="submit" className="px-5 py-2.5 bg-[#12304A] hover:bg-[#167D9A] text-white rounded-lg text-xs font-bold">
                Verify & Post
              </button>
            </div>
          </form>

          {/* Quick Scenario Triggers */}
          <div className="flex flex-wrap gap-2 text-[11px] pt-1">
            <span className="text-gray-500 font-semibold">Quick Test:</span>
            <button type="button" onClick={() => executeScan('VAC-100201')} className="px-2 py-1 bg-[#F5F7FA] border border-[#DCE3EA] rounded font-mono font-semibold text-[#12304A] hover:bg-blue-50">
              Valid: VAC-100201
            </button>
            <button type="button" onClick={() => { setEventType('dispatched'); executeScan('LOT-CHM-2026-009'); }} className="px-2 py-1 bg-red-50 border border-red-200 rounded font-mono font-semibold text-red-800 hover:bg-red-100">
              Test Dispatch Block (Quarantined Lot)
            </button>
            <button type="button" onClick={() => executeScan('UNKNOWN-ID-999')} className="px-2 py-1 bg-amber-50 border border-amber-200 rounded font-mono font-semibold text-amber-900 hover:bg-amber-100">
              Test Unknown Identifier
            </button>
          </div>

          {scanResult && (
            <div className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              scanResult.ok ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-red-50 border-red-300 text-red-900'
            }`}>
              {scanResult.ok ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" /> : <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />}
              <span>{scanResult.msg}</span>
            </div>
          )}
        </div>

        {/* Container & Customs Manifest Reconciliation */}
        <div className="lg:col-span-6 bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#12304A] flex items-center gap-2">
              <Ship className="w-5 h-5 text-[#167D9A]" />
              International Container & Customs Reconciliation
            </h2>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Manifest Linked</span>
          </div>

          <div className="p-3.5 bg-[#F5F7FA] border border-[#DCE3EA] rounded-lg text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-gray-600">Container / Equipment:</span>
              <span className="font-mono font-bold text-[#12304A]">{containerNum}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Shipment / BL Reference:</span>
              <span className="font-mono font-bold text-[#12304A]">{shipmentRef} &bull; {sourceDoc}</span>
            </div>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {serials.map((s) => (
              <div key={s.id} className="p-3 rounded-lg border border-[#DCE3EA] bg-white text-xs flex items-center justify-between">
                <div>
                  <div className="font-mono font-bold text-[#12304A]">{s.serial_number} ({s.sku_code})</div>
                  <div className="text-[11px] text-gray-600">
                    Origin: {s.country_of_origin} &bull; Customs: <strong className="text-[#167D9A]">{s.customs_status}</strong>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-100 text-[#12304A]">
                  {s.lifecycle_status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Immutable Movements */}
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-5 shadow-sm">
        <h3 className="text-sm font-bold text-[#12304A] mb-3">Movement & Custody Chain History</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#DCE3EA] text-xs">
            <thead className="bg-[#F5F7FA]">
              <tr>
                <th className="px-3 py-2 text-left font-bold text-[#12304A]">Event ID</th>
                <th className="px-3 py-2 text-left font-bold text-[#12304A]">Action</th>
                <th className="px-3 py-2 text-left font-bold text-[#12304A]">Identity</th>
                <th className="px-3 py-2 text-left font-bold text-[#12304A]">Location / Container</th>
                <th className="px-3 py-2 text-left font-bold text-[#12304A]">Actor & Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3EA]">
              {events.slice(0, 8).map((ev) => (
                <tr key={ev.id} className="hover:bg-[#F5F7FA]">
                  <td className="px-3 py-2 font-mono font-bold text-[#12304A]">{ev.event_id}</td>
                  <td className="px-3 py-2 uppercase font-semibold text-[#167D9A]">{ev.event_type.replace(/_/g, ' ')}</td>
                  <td className="px-3 py-2 font-mono">{ev.serial_number_str || ev.batch_internal_id || '-'}</td>
                  <td className="px-3 py-2">{ev.warehouse_name} {ev.to_location ? `(${ev.to_location})` : ''} {ev.container_number ? `• ${ev.container_number}` : ''}</td>
                  <td className="px-3 py-2 text-gray-600">{ev.actor_name} &bull; {new Date(ev.server_timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BsntOperationsPage;

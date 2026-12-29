import React, { useEffect, useState } from 'react';
import { Boxes, Truck } from 'lucide-react';
import { omsApi } from './oms_api';

export const OmsAllocationPage: React.FC = () => {
  const [allocs, setAllocs] = useState<any[]>([]);
  const [backorders, setBackorders] = useState<any[]>([]);
  useEffect(() => {
    Promise.all([omsApi.getAllocations(), omsApi.getBackorders()]).then(([a, b]) => { setAllocs(a); setBackorders(b); });
  }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#0F9D8A] text-white"><Boxes className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">ATP Reservations, FEFO Allocations &amp; Backorder Splits</h1>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">Active Inventory Reservations</div>
          {allocs.map((a) => (
            <div key={a.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{a.order_number}</strong> • {a.sku_code} ({a.allocation_mode})</div>
              <span className="font-bold text-[#16803C]">{a.allocated_qty} units @ {a.warehouse_code || 'WMS'}</span>
            </div>
          ))}
          {allocs.length === 0 && <div className="text-xs text-[#5B6B7A] py-4">Allocate an accepted order to create WMS ATP reservations.</div>}
        </div>
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#B7791F]">Backorder Supply Queue</div>
          {backorders.map((b) => (
            <div key={b.id} className="p-3 rounded bg-amber-50 text-xs flex justify-between">
              <div><strong>{b.order_number}</strong> • {b.sku_code}</div>
              <span className="font-bold text-[#B7791F]">{b.shortfall_qty} units shortfall</span>
            </div>
          ))}
          {backorders.length === 0 && <div className="text-xs text-[#5B6B7A] py-4">No pending backorders.</div>}
        </div>
      </div>
    </div>
  );
};

export const OmsFulfilmentPage: React.FC = () => {
  const [fulfils, setFulfils] = useState<any[]>([]);
  const [freights, setFreights] = useState<any[]>([]);
  useEffect(() => {
    Promise.all([omsApi.getFulfilmentRequests(), omsApi.getFreightRequests()]).then(([w, f]) => { setFulfils(w); setFreights(f); });
  }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#123456] text-white"><Truck className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">WMS Fulfilment &amp; FMS / TMS Transport Handoffs</h1>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">WMS Fulfilment Requests</div>
          {fulfils.map((f) => (
            <div key={f.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{f.request_number}</strong> ({f.order_number})</div>
              <span className="font-semibold text-[#0F9D8A]">{f.wms_order_number || 'Linked'} • {f.status}</span>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456]">FMS / TMS Transport Bookings</div>
          {freights.map((fr) => (
            <div key={fr.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{fr.request_number}</strong> • {fr.carrier_name} ({fr.tracking_ref})</div>
              <span className="font-semibold text-[#2563EB]">{fr.status} • POD {fr.pod_verified ? 'Verified' : 'Pending'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

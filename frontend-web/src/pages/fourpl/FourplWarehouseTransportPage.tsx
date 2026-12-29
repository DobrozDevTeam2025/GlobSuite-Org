import React, { useState, useEffect } from 'react';
import {
  Warehouse,
  Truck,
  Box,
  Layers,
  Search,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  Phone,
  UserCheck
} from 'lucide-react';
import { fourplApi } from './fourpl_api';
import {
  FourplWarehouseOrder,
  FourplInventorySnapshot,
  FourplTransportOrder,
} from './fourpl_types';

export const FourplWarehouseTransportPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'WAREHOUSE' | 'INVENTORY' | 'TRANSPORT'>('WAREHOUSE');
  const [warehouseOrders, setWarehouseOrders] = useState<FourplWarehouseOrder[]>([]);
  const [inventory, setInventory] = useState<FourplInventorySnapshot[]>([]);
  const [transportOrders, setTransportOrders] = useState<FourplTransportOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [w, i, t] = await Promise.all([
        fourplApi.getWarehouseOrders(),
        fourplApi.getInventorySnapshots(),
        fourplApi.getTransportOrders(),
      ]);
      setWarehouseOrders(w);
      setInventory(i);
      setTransportOrders(t);
    } catch (err) {
      console.error('Failed to load warehouse & transport data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="p-6 bg-[#F4F6F8] min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-[#D9E1E8] mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-white bg-[#123456] rounded">
              3PL / 4PL Logistics Management Platform
            </span>
            <span className="text-xs text-gray-500 font-medium">Distributed Physical Operations</span>
          </div>
          <h1 className="text-2xl font-bold text-[#123456] mt-1.5 flex items-center gap-2">
            <Warehouse className="w-7 h-7 text-[#2563EB]" />
            Distributed 3PL Warehousing & Haulage Dispatch
          </h1>
        </div>
        <div className="flex items-center gap-3 mt-4 md:mt-0">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-gray-700 bg-white border border-[#D9E1E8] rounded shadow-sm hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Facilities
          </button>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-[#D9E1E8] mb-6">
        <button
          onClick={() => setActiveTab('WAREHOUSE')}
          className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'WAREHOUSE'
              ? 'border-[#2563EB] text-[#2563EB]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Warehouse className="w-4 h-4" />
          3PL Contract Warehouse Orders ({warehouseOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('INVENTORY')}
          className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'INVENTORY'
              ? 'border-[#2563EB] text-[#2563EB]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Box className="w-4 h-4" />
          Multi-Owner Inventory Snapshots ({inventory.length})
        </button>
        <button
          onClick={() => setActiveTab('TRANSPORT')}
          className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'TRANSPORT'
              ? 'border-[#2563EB] text-[#2563EB]'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Truck className="w-4 h-4" />
          Haulier Fleet Dispatch Orders ({transportOrders.length})
        </button>
      </div>

      {/* TAB 1: Warehouse Orders */}
      {activeTab === 'WAREHOUSE' && (
        <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4F6F8] text-[#123456] uppercase font-semibold border-b border-[#D9E1E8]">
                <tr>
                  <th className="p-3.5">Order Ref</th>
                  <th className="p-3.5">Warehouse Provider</th>
                  <th className="p-3.5">Order Type</th>
                  <th className="p-3.5">Lines / Total Units</th>
                  <th className="p-3.5">Scheduled Dock Date</th>
                  <th className="p-3.5">Execution Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9E1E8]">
                {warehouseOrders.map((wo) => (
                  <tr key={wo.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="p-3.5 font-bold text-[#2563EB]">{wo.order_number}</td>
                    <td className="p-3.5 font-medium text-gray-900">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-gray-400" />
                        {wo.warehouse_partner_name}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-blue-100 text-[#123456]">
                        {wo.order_type.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-3.5 font-semibold text-gray-800">
                      {wo.sku_lines_count} SKUs &bull; {wo.total_units_count} units
                    </td>
                    <td className="p-3.5 text-gray-700">{wo.scheduled_date}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {wo.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Multi-Owner Inventory Snapshots */}
      {activeTab === 'INVENTORY' && (
        <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4F6F8] text-[#123456] uppercase font-semibold border-b border-[#D9E1E8]">
                <tr>
                  <th className="p-3.5">SKU Code</th>
                  <th className="p-3.5">Description</th>
                  <th className="p-3.5">Owner Client</th>
                  <th className="p-3.5">Warehouse Location</th>
                  <th className="p-3.5">Lot / Batch</th>
                  <th className="p-3.5">On Hand</th>
                  <th className="p-3.5">Allocated</th>
                  <th className="p-3.5">Bin Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9E1E8]">
                {inventory.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="p-3.5 font-bold text-[#123456]">{inv.sku_code}</td>
                    <td className="p-3.5 font-medium text-gray-800">{inv.sku_name}</td>
                    <td className="p-3.5 text-gray-700">{inv.owner_client_name}</td>
                    <td className="p-3.5 text-gray-700 font-medium">{inv.warehouse_partner_name}</td>
                    <td className="p-3.5 text-gray-500 font-mono text-[11px]">{inv.lot_batch_number ?? 'N/A'}</td>
                    <td className="p-3.5 font-bold text-emerald-700">{inv.quantity_on_hand} units</td>
                    <td className="p-3.5 font-semibold text-amber-700">{inv.quantity_allocated} units</td>
                    <td className="p-3.5 font-mono text-[11px] text-gray-600">{inv.bin_location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Haulier Transport Orders */}
      {activeTab === 'TRANSPORT' && (
        <div className="bg-white rounded-lg border border-[#D9E1E8] shadow-sm p-6 text-center text-xs text-gray-500">
          <Truck className="w-10 h-10 text-gray-400 mx-auto mb-2" />
          <p className="font-semibold text-gray-700">Road Haulage Dispatch Active</p>
          <p className="text-gray-500 mt-1">
            Dedicated haulier trips and ePOD driver mobile apps are synchronized in real-time.
          </p>
        </div>
      )}
    </div>
  );
};

export default FourplWarehouseTransportPage;

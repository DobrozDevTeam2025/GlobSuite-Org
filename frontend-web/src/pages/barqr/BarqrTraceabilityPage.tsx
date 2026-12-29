import React, { useState, useEffect } from 'react';
import {
  Layers,
  Box,
  Truck,
  Package,
  Plus,
  Unlink,
  CheckCircle2,
  RefreshCw,
  Search,
  ChevronRight,
  ChevronDown,
  Barcode,
  QrCode,
  ArrowRight,
  X
} from 'lucide-react';
import { BarqrHandlingUnitRelation, BarqrIdentifier } from './barqr_types';
import { barqrApi } from './barqr_api';

export const BarqrTraceabilityPage: React.FC = () => {
  const [relations, setRelations] = useState<BarqrHandlingUnitRelation[]>([]);
  const [identifiers, setIdentifiers] = useState<BarqrIdentifier[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Pack Aggregation Modal
  const [isPackModalOpen, setIsPackModalOpen] = useState(false);
  const [selectedParentId, setSelectedParentId] = useState('');
  const [selectedChildId, setSelectedChildId] = useState('');
  const [packQuantity, setPackQuantity] = useState(1);
  const [packType, setPackType] = useState('carton_on_pallet');
  const [isPacking, setIsPacking] = useState(false);

  // Expanded Tree Node state
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    'MSKU-894102-45G1': true,
    '0008941020000100458 (PLT-EU-8921)': true,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [hu, ids] = await Promise.all([
        barqrApi.getHandlingUnits(),
        barqrApi.getIdentifiers(),
      ]);
      setRelations(hu);
      setIdentifiers(ids);
      if (ids.length >= 2) {
        setSelectedParentId(ids[0].id);
        setSelectedChildId(ids[1].id);
      }
    } catch (err) {
      console.error('Failed to load handling units', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleNode = (nodeKey: string) => {
    setExpandedNodes((prev) => ({
      ...prev,
      [nodeKey]: !prev[nodeKey],
    }));
  };

  const handleDeaggregate = async (relationId: string) => {
    if (!confirm('Are you sure you want to de-aggregate and unpack this handling unit?')) return;
    try {
      await barqrApi.deaggregateHandlingUnit(relationId);
      loadData();
    } catch (err) {
      console.error('Failed to de-aggregate', err);
    }
  };

  const handlePackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParentId || !selectedChildId) return;
    setIsPacking(true);
    try {
      await barqrApi.aggregateHandlingUnit({
        parent_identifier: selectedParentId,
        child_identifier: selectedChildId,
        relation_type: packType,
        quantity: packQuantity,
      });
      setIsPackModalOpen(false);
      loadData();
    } catch (err) {
      console.error('Failed to aggregate handling unit', err);
    } finally {
      setIsPacking(false);
    }
  };

  return (
    <div className="space-y-6 text-gray-900">
      {/* Top Header */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <Layers className="w-4 h-4 text-blue-600" />
            <span>Multi-Tier Handling Unit Traceability</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Handling Unit Aggregation & Genealogy</h1>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center px-3.5 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 mr-2 text-gray-600 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setIsPackModalOpen(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition shadow-sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Scan-to-Pack Aggregation
          </button>
        </div>
      </div>

      {/* Main Containerization Tree & Relations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Visual Interactive Hierarchy Tree */}
        <div className="lg:col-span-6 bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-200">
            <div>
              <h2 className="text-base font-bold text-gray-900">Containerization Tree Explorer</h2>
            </div>
            <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Active Manifest
            </span>
          </div>

          {/* Root Level: Ocean Container */}
          <div className="space-y-3 text-xs">
            {/* Level 1: Container MSKU-894102-45G1 */}
            <div className="border border-gray-200 rounded-lg p-3 bg-gray-50/80">
              <div
                onClick={() => toggleNode('MSKU-894102-45G1')}
                className="flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center space-x-2">
                  {expandedNodes['MSKU-894102-45G1'] ? (
                    <ChevronDown className="w-4 h-4 text-gray-600" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-gray-600" />
                  )}
                  <Truck className="w-4 h-4 text-blue-600" />
                  <span className="font-bold text-gray-900">Container: MSKU-894102-45G1</span>
                  <span className="text-[11px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-mono">
                    40HC Intermodal
                  </span>
                </div>
                <span className="text-xs font-semibold text-gray-700">2 Master Pallets</span>
              </div>

              {/* Level 2: Pallets inside Container */}
              {expandedNodes['MSKU-894102-45G1'] && (
                <div className="mt-3 ml-5 pl-4 border-l-2 border-blue-300 space-y-2">
                  {/* Pallet 1 */}
                  <div className="border border-gray-200 rounded-lg p-2.5 bg-white">
                    <div
                      onClick={() => toggleNode('0008941020000100458 (PLT-EU-8921)')}
                      className="flex items-center justify-between cursor-pointer select-none"
                    >
                      <div className="flex items-center space-x-2">
                        {expandedNodes['0008941020000100458 (PLT-EU-8921)'] ? (
                          <ChevronDown className="w-3.5 h-3.5 text-gray-600" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                        )}
                        <Layers className="w-4 h-4 text-emerald-600" />
                        <span className="font-bold text-gray-900 font-mono">
                          0008941020000100458
                        </span>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1 rounded font-semibold">
                          PLT-EU-8921
                        </span>
                      </div>
                      <span className="text-[11px] text-gray-600 font-medium">50 Outer Cartons</span>
                    </div>

                    {/* Level 3: Outer Cartons inside Pallet 1 */}
                    {expandedNodes['0008941020000100458 (PLT-EU-8921)'] && (
                      <div className="mt-2.5 ml-4 pl-3 border-l-2 border-emerald-300 space-y-1.5">
                        <div className="p-2 rounded bg-gray-50 border border-gray-200 flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <Package className="w-3.5 h-3.5 text-indigo-600" />
                            <div>
                              <div className="font-mono font-bold text-gray-900">
                                0100894102084920211009841
                              </div>
                              <span className="text-[10px] text-gray-500">
                                CTN-2026-4410 &bull; 50 SMT Assembly Units
                              </span>
                            </div>
                          </div>
                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            Aggregated
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Pallet 2 */}
                  <div className="border border-gray-200 rounded-lg p-2.5 bg-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                        <Layers className="w-4 h-4 text-emerald-600" />
                        <span className="font-bold text-gray-900 font-mono">
                          0008941020000100465
                        </span>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1 rounded font-semibold">
                          PLT-EU-8922
                        </span>
                      </div>
                      <span className="text-[11px] text-gray-600 font-medium">40 Master Cases</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Active Aggregation Links & De-aggregation Actions */}
        <div className="lg:col-span-6 bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-200">
            <div>
              <h2 className="text-base font-bold text-gray-900">Active Aggregation Relations</h2>
            </div>
            <span className="text-xs font-semibold text-gray-700">{relations.length} Active Records</span>
          </div>

          <div className="space-y-3">
            {relations.map((rel) => (
              <div
                key={rel.id}
                className="p-3 rounded-lg border border-gray-200 bg-gray-50/60 hover:bg-white transition text-xs space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2 font-mono font-bold text-gray-900">
                      <span className="text-blue-700">{rel.parent_value}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
                      <span className="text-emerald-700">{rel.child_value}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-[11px] text-gray-600">
                      <span className="capitalize font-semibold text-gray-800">
                        {rel.relation_type.replace(/_/g, ' ')}
                      </span>
                      <span>&bull;</span>
                      <span>Qty: {rel.quantity}</span>
                      <span>&bull;</span>
                      <span>Operator: {rel.operator_name || 'System Auto'}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeaggregate(rel.id)}
                    title="De-aggregate / Unpack Relation"
                    className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded border border-rose-200 transition flex items-center text-[11px] font-semibold"
                  >
                    <Unlink className="w-3.5 h-3.5 mr-1" />
                    Unpack
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Scan-to-Pack Modal */}
      {isPackModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4 border border-gray-300 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <Layers className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-gray-900">Scan-to-Pack Aggregation</h3>
              </div>
              <button
                onClick={() => setIsPackModalOpen(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePackSubmit} className="space-y-4">
              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Parent Handling Unit (License Plate / Container)
                </label>
                <select
                  value={selectedParentId}
                  onChange={(e) => setSelectedParentId(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500 font-mono"
                >
                  {identifiers
                    .filter((i) => ['pallet', 'container'].includes(i.object_type))
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        [{item.object_type.toUpperCase()}] {item.identifier_value} - {item.reference_title}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Child Unit to Aggregate Inside Parent
                </label>
                <select
                  value={selectedChildId}
                  onChange={(e) => setSelectedChildId(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500 font-mono"
                >
                  {identifiers
                    .filter((i) => ['outer_carton', 'pallet', 'item_sku'].includes(i.object_type))
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        [{item.object_type.toUpperCase()}] {item.identifier_value} - {item.reference_title}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-800 mb-1">
                    Aggregation Relationship
                  </label>
                  <select
                    value={packType}
                    onChange={(e) => setPackType(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="carton_on_pallet">Outer Carton &rarr; Master Pallet</option>
                    <option value="pallet_in_container">Master Pallet &rarr; Ocean Container</option>
                    <option value="item_in_carton">Item SKU &rarr; Outer Carton</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-800 mb-1">
                    Package Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={packQuantity}
                    onChange={(e) => setPackQuantity(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-900">
                <strong>Genealogy Notice:</strong> When child cartons are aggregated into an SSCC-18 pallet, scanning the pallet barcode automatically validates and releases all child contents during shipping gate outbound.
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setIsPackModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPacking}
                  className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 flex items-center shadow-sm disabled:opacity-50"
                >
                  {isPacking ? 'Aggregating...' : 'Confirm Aggregation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BarqrTraceabilityPage;

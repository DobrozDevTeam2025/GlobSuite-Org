import React, { useState, useEffect } from 'react';
import {
  Barcode,
  QrCode,
  Search,
  Filter,
  Plus,
  Printer,
  Eye,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Copy,
  Download,
  X,
  FileCode,
  Layers,
  ArrowUpDown
} from 'lucide-react';
import { BarqrIdentifier, BarcodeSymbologyCode, IdentifierObjectType } from './barqr_types';
import { barqrApi } from './barqr_api';

interface BarqrIdentifierRegistryProps {
  onNavigate?: (tab: string) => void;
}

export const BarqrIdentifierRegistryPage: React.FC<BarqrIdentifierRegistryProps> = ({ onNavigate }) => {
  const [identifiers, setIdentifiers] = useState<BarqrIdentifier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [objectTypeFilter, setObjectTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [previewIdentifier, setPreviewIdentifier] = useState<BarqrIdentifier | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Form State for Generator
  const [genSymbology, setGenSymbology] = useState<BarcodeSymbologyCode>('sscc18');
  const [genObjectType, setGenObjectType] = useState<IdentifierObjectType>('pallet');
  const [genRefId, setGenRefId] = useState('');
  const [genRefTitle, setGenRefTitle] = useState('');
  const [genBatchCount, setGenBatchCount] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await barqrApi.getIdentifiers({
        search: search || undefined,
        object_type: objectTypeFilter,
        status: statusFilter,
      });
      setIdentifiers(data);
    } catch (err) {
      console.error('Failed to load identifiers', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [objectTypeFilter, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleGenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await barqrApi.createIdentifier({
        symbology_code: genSymbology,
        object_type: genObjectType,
        reference_id: genRefId,
        reference_title: genRefTitle,
        batch_count: genBatchCount,
      });
      setIsGenerateModalOpen(false);
      setGenRefId('');
      setGenRefTitle('');
      await loadData();
    } catch (err) {
      console.error('Failed to generate identifier', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDirectPrint = async (item: BarqrIdentifier) => {
    try {
      await barqrApi.createPrintJob({
        template_id: item.object_type === 'pallet' ? 'tpl-01' : 'tpl-02',
        identifier_id: item.id,
        target_printer: 'Zebra ZT411 - Shipping Bay 4',
        copies: 1,
      });
      alert(`Print job spooled for ${item.identifier_value} to Zebra ZT411`);
      loadData();
    } catch (err) {
      console.error('Failed to print', err);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">Active</span>;
      case 'quarantined':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">Quarantined</span>;
      case 'printed':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">Printed</span>;
      case 'retired':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">Retired</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">{status}</span>;
    }
  };

  return (
    <div className="space-y-6 text-gray-900">
      {/* Top Header */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <Barcode className="w-4 h-4 text-blue-600" />
            <span>Master Serialization Registry</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Barcode & QR Identifier Register</h1>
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
            onClick={() => setIsGenerateModalOpen(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition shadow-sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Generate New Identifier
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by SSCC, GTIN-14, QR URL, reference PO, or title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-gray-900 font-medium"
            />
          </div>

          <div className="flex items-center space-x-3 w-full md:w-auto">
            <select
              value={objectTypeFilter}
              onChange={(e) => setObjectTypeFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 font-medium"
            >
              <option value="all">All Object Types</option>
              <option value="pallet">Pallet (SSCC)</option>
              <option value="outer_carton">Outer Carton</option>
              <option value="container">Ocean / Air Container</option>
              <option value="location_bin">Location Bin / Rack</option>
              <option value="shipment_waybill">Shipment Waybill</option>
              <option value="item_sku">Item SKU</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="printed">Printed</option>
              <option value="quarantined">Quarantined</option>
              <option value="retired">Retired</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-gray-800 hover:bg-gray-900 rounded-lg transition"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {/* Main Identifiers Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Identifier Value / Encoded
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Symbology & AI
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Object Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Reference Cargo / Entity
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Prints & Scans
                </th>
                <th className="px-4 py-3 text-right text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
                    Loading identifier database...
                  </td>
                </tr>
              ) : identifiers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-500">
                    No identifiers found matching the selected filters.
                  </td>
                </tr>
              ) : (
                identifiers.map((item) => (
                  <tr key={item.id} className="hover:bg-blue-50/30 transition">
                    <td className="px-4 py-3 font-mono font-bold text-gray-900 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <span>{item.identifier_value}</span>
                        <button
                          onClick={() => handleCopy(item.identifier_value)}
                          title="Copy value"
                          className="text-gray-400 hover:text-gray-700 p-1"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {copiedId === item.identifier_value && (
                          <span className="text-[10px] text-emerald-600 font-bold">Copied!</span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-500 font-normal">
                        {item.encoded_data}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center space-x-1.5">
                        {item.symbology_code === 'qr_code' ? (
                          <QrCode className="w-4 h-4 text-blue-600" />
                        ) : (
                          <Barcode className="w-4 h-4 text-slate-700" />
                        )}
                        <span className="font-semibold text-gray-800 uppercase">
                          {item.symbology_code || 'CODE128'}
                        </span>
                      </div>
                      {item.check_digit && (
                        <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                          GS1 Mod-10: [{item.check_digit}] Valid
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-800 capitalize border border-slate-200">
                        {item.object_type.replace(/_/g, ' ')}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-900">
                        {item.reference_title || 'Unassigned Reference'}
                      </div>
                      <div className="text-[11px] text-gray-500 font-mono">
                        {item.reference_id || 'N/A'}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      {getStatusBadge(item.status)}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                      <div>Printed: <span className="font-semibold text-gray-900">{item.print_count}x</span></div>
                      <div className="text-[11px] text-gray-500">
                        {item.last_scanned_at ? `Scanned: ${new Date(item.last_scanned_at).toLocaleTimeString()}` : 'Never scanned'}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap text-right space-x-2">
                      <button
                        onClick={() => setPreviewIdentifier(item)}
                        title="View Barcode / QR Label Preview"
                        className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDirectPrint(item)}
                        title="Spool to Industrial Thermal Printer"
                        className="p-1.5 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 rounded transition"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Barcode / QR Visual Preview Modal */}
      {previewIdentifier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-gray-300">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <Barcode className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-gray-900">Symbology Rendering Preview</h3>
              </div>
              <button
                onClick={() => setPreviewIdentifier(null)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Simulated Industrial Label Preview Box */}
            <div className="bg-white border-2 border-dashed border-gray-300 rounded-lg p-5 flex flex-col items-center justify-center space-y-4 shadow-inner">
              <div className="w-full text-center">
                <span className="text-[11px] uppercase tracking-wider font-extrabold text-gray-700 block">
                  GlobSuite Logistics Certified Label
                </span>
                <span className="text-xs font-semibold text-gray-800">
                  {previewIdentifier.reference_title}
                </span>
              </div>

              {previewIdentifier.symbology_code === 'qr_code' ? (
                // 2D QR Code Representation
                <div className="w-40 h-40 bg-white p-2 border-2 border-gray-900 rounded-lg flex flex-col items-center justify-center relative">
                  <div className="grid grid-cols-6 gap-1 w-full h-full p-2">
                    {Array.from({ length: 36 }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xs ${
                          (idx % 2 === 0 && idx % 3 === 0) || idx < 6 || idx % 6 === 0
                            ? 'bg-black'
                            : 'bg-transparent'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <QrCode className="w-16 h-16 text-black opacity-90" />
                  </div>
                </div>
              ) : (
                // 1D Barcode Line Simulation
                <div className="w-full bg-white px-4 py-3 border border-gray-200 flex flex-col items-center justify-center">
                  <div className="flex items-stretch justify-center h-20 w-full space-x-[2px] bg-white">
                    {Array.from({ length: 48 }).map((_, idx) => {
                      const isThick = idx % 3 === 0 || idx % 7 === 0;
                      const isHidden = idx % 5 === 0 && idx % 2 !== 0;
                      return (
                        <div
                          key={idx}
                          className={`bg-black h-full ${
                            isHidden ? 'opacity-0' : isThick ? 'w-[3px]' : 'w-[1.5px]'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <div className="text-center font-mono text-xs font-extrabold tracking-widest text-gray-900 mt-2">
                    {previewIdentifier.encoded_data}
                  </div>
                </div>
              )}

              <div className="w-full text-left bg-gray-50 p-2.5 rounded border border-gray-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-500">Symbology:</span>
                  <span className="font-bold text-gray-900 uppercase">{previewIdentifier.symbology_code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Target Type:</span>
                  <span className="font-bold text-gray-900 capitalize">{previewIdentifier.object_type.replace(/_/g, ' ')}</span>
                </div>
                {previewIdentifier.check_digit && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">GS1 Mod-10 Check:</span>
                    <span className="font-bold text-emerald-700">Valid ({previewIdentifier.check_digit})</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={() => setPreviewIdentifier(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleDirectPrint(previewIdentifier);
                  setPreviewIdentifier(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 flex items-center shadow-sm"
              >
                <Printer className="w-3.5 h-3.5 mr-1.5" />
                Spool to Thermal Printer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generator Modal */}
      {isGenerateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4 border border-gray-300">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <Plus className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-gray-900">Generate New Logistics Identifier</h3>
              </div>
              <button
                onClick={() => setIsGenerateModalOpen(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Symbology Format standard
                </label>
                <select
                  value={genSymbology}
                  onChange={(e) => setGenSymbology(e.target.value as BarcodeSymbologyCode)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                >
                  <option value="sscc18">SSCC-18 (Serial Shipping Container Code - GS1 Mod 10)</option>
                  <option value="gs1_128">GS1-128 (Application Identifier Standard)</option>
                  <option value="qr_code">GS1 Digital Link 2D QR Code</option>
                  <option value="code128">Standard Code 128 (Locations & Totes)</option>
                  <option value="datamatrix">GS1 Data Matrix 2D</option>
                  <option value="ean13">EAN-13 Consumer Unit</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-800 mb-1">
                    Object Assignment
                  </label>
                  <select
                    value={genObjectType}
                    onChange={(e) => setGenObjectType(e.target.value as IdentifierObjectType)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="pallet">Pallet (Master License Plate)</option>
                    <option value="outer_carton">Outer Shipping Carton</option>
                    <option value="container">Ocean / Air Container</option>
                    <option value="location_bin">Warehouse Bin / Shelf</option>
                    <option value="shipment_waybill">Shipment Waybill</option>
                    <option value="item_sku">Individual Item SKU</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-800 mb-1">
                    Batch Generation Count
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={genBatchCount}
                    onChange={(e) => setGenBatchCount(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Reference Identifier (PO / Consignment #)
                </label>
                <input
                  type="text"
                  placeholder="e.g. PO-8841-ROT or PLT-FRA-01"
                  value={genRefId}
                  onChange={(e) => setGenRefId(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Reference Description / Cargo Details
                </label>
                <input
                  type="text"
                  placeholder="e.g. High-density telematics electronics (50 master cartons)"
                  value={genRefTitle}
                  onChange={(e) => setGenRefTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-900 text-xs">
                <strong>GS1 Algorithm Engine:</strong> For SSCC-18, the system automatically applies company prefix <code className="font-mono bg-blue-100 px-1 rounded">000894102</code> and calculates the Modulo-10 check digit with weights alternating [3, 1].
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setIsGenerateModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 flex items-center shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'Generating...' : 'Generate & Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BarqrIdentifierRegistryPage;

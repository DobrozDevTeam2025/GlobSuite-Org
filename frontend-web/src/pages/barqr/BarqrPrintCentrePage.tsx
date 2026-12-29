import React, { useState, useEffect } from 'react';
import {
  Printer,
  FileCode,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RefreshCw,
  Plus,
  RotateCcw,
  Sliders,
  Send,
  X,
  Layers,
  Search
} from 'lucide-react';
import { BarqrPrintJob, BarqrLabelTemplate, BarqrIdentifier } from './barqr_types';
import { barqrApi } from './barqr_api';

export const BarqrPrintCentrePage: React.FC = () => {
  const [printJobs, setPrintJobs] = useState<BarqrPrintJob[]>([]);
  const [templates, setTemplates] = useState<BarqrLabelTemplate[]>([]);
  const [identifiers, setIdentifiers] = useState<BarqrIdentifier[]>([]);
  const [loading, setLoading] = useState(true);

  // New Print Spool Modal
  const [isNewPrintModalOpen, setIsNewPrintModalOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('tpl-01');
  const [selectedIdentifierId, setSelectedIdentifierId] = useState('');
  const [selectedPrinter, setSelectedPrinter] = useState('Zebra ZT411 - Shipping Bay 4');
  const [copies, setCopies] = useState(1);
  const [isSpooling, setIsSpooling] = useState(false);

  // Audited Reprint Modal
  const [reprintJob, setReprintJob] = useState<BarqrPrintJob | null>(null);
  const [reprintReason, setReprintReason] = useState('Torn label during conveyor transfer');
  const [isReprinting, setIsReprinting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [jobs, tpls, ids] = await Promise.all([
        barqrApi.getPrintJobs(),
        barqrApi.getTemplates(),
        barqrApi.getIdentifiers(),
      ]);
      setPrintJobs(jobs);
      setTemplates(tpls);
      setIdentifiers(ids);
      if (ids.length > 0) setSelectedIdentifierId(ids[0].id);
    } catch (err) {
      console.error('Failed to load print center data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreatePrintJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSpooling(true);
    try {
      await barqrApi.createPrintJob({
        template_id: selectedTemplateId,
        identifier_id: selectedIdentifierId,
        target_printer: selectedPrinter,
        copies,
      });
      setIsNewPrintModalOpen(false);
      await loadData();
    } catch (err) {
      console.error('Failed to spool print job', err);
    } finally {
      setIsSpooling(false);
    }
  };

  const handleReprintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reprintJob) return;
    setIsReprinting(true);
    try {
      await barqrApi.createPrintJob({
        template_id: reprintJob.template,
        identifier_id: reprintJob.identifier,
        target_printer: reprintJob.target_printer,
        copies: 1,
        is_reprint: true,
        reprint_reason: reprintReason,
      });
      setReprintJob(null);
      await loadData();
    } catch (err) {
      console.error('Failed to execute reprint', err);
    } finally {
      setIsReprinting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200"><CheckCircle2 className="w-3 h-3 mr-1" /> Printed</span>;
      case 'printing':
      case 'spooling':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200"><Clock className="w-3 h-3 mr-1" /> Spooling</span>;
      case 'queued':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">Queued</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-100 text-red-800 border border-red-200"><AlertTriangle className="w-3 h-3 mr-1" /> Failed</span>;
    }
  };

  return (
    <div className="space-y-6 text-gray-900">
      {/* Top Header */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <Printer className="w-4 h-4 text-blue-600" />
            <span>Industrial Print Queue & Template Spooler</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Print Spooler Centre</h1>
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
            onClick={() => setIsNewPrintModalOpen(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition shadow-sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Print Job
          </button>
        </div>
      </div>

      {/* Industrial Printer Fleet Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Zebra ZT411</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
              Online Ready
            </span>
          </div>
          <div className="mt-2 text-sm font-extrabold text-gray-900">Bay 4 Thermal Station</div>
          <p className="text-[11px] text-gray-500 font-mono">192.168.10.42 &bull; 300 DPI</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Honeywell PM43</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
              Printing
            </span>
          </div>
          <div className="mt-2 text-sm font-extrabold text-gray-900">Packing Line 1 High-Speed</div>
          <p className="text-[11px] text-gray-500 font-mono">192.168.10.88 &bull; 203 DPI</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">TSC DA210</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
              Idle
            </span>
          </div>
          <div className="mt-2 text-sm font-extrabold text-gray-900">Mobile Forklift Cart 3</div>
          <p className="text-[11px] text-gray-500 font-mono">192.168.10.95 &bull; 203 DPI</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">SATO CL4NX Plus</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
              Online Ready
            </span>
          </div>
          <div className="mt-2 text-sm font-extrabold text-gray-900">Cross-Dock RFID/QR Gate</div>
          <p className="text-[11px] text-gray-500 font-mono">192.168.10.112 &bull; 300 DPI</p>
        </div>
      </div>

      {/* Main Print Jobs Queue Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <div>
            <h2 className="text-base font-bold text-gray-900">Active Spooler Queue</h2>
          </div>
          <span className="text-xs font-semibold text-gray-700">{printJobs.length} Jobs in Queue</span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Job Number
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Template & Specs
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Identifier / Label Payload
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Destination Printer
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Copies & Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200 text-xs">
              {printJobs.map((job) => (
                <tr key={job.id} className="hover:bg-blue-50/30 transition">
                  <td className="px-4 py-3 font-mono font-bold text-blue-700 whitespace-nowrap">
                    {job.job_number}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-semibold text-gray-900">{job.template_name}</div>
                    <span className="text-[11px] text-gray-500">ZPL II Standard Format</span>
                  </td>

                  <td className="px-4 py-3 font-mono font-semibold text-gray-900 whitespace-nowrap">
                    {job.identifier_value}
                  </td>

                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                    <div>{job.target_printer}</div>
                    <span className="text-[11px] text-gray-500 font-mono">{job.printer_ip || 'Internal IP'}</span>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="font-bold text-gray-900">{job.copies} copies</span>
                    {job.is_reprint && (
                      <div className="text-[11px] text-rose-700 font-semibold" title={job.reprint_reason}>
                        Reprint: {job.reprint_reason || 'Damaged'}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    {getStatusBadge(job.status)}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <button
                      onClick={() => setReprintJob(job)}
                      className="px-2.5 py-1 text-xs font-semibold text-gray-700 hover:text-blue-700 hover:bg-gray-100 rounded border border-gray-300 transition inline-flex items-center"
                    >
                      <RotateCcw className="w-3.5 h-3.5 mr-1" />
                      Reprint
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audited Reprint Reason Modal */}
      {reprintJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-gray-300 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <RotateCcw className="w-5 h-5 text-rose-600" />
                <h3 className="text-base font-bold text-gray-900">Audited Reprint Authorization</h3>
              </div>
              <button
                onClick={() => setReprintJob(null)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReprintSubmit} className="space-y-4">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900">
                <strong>Anti-Fraud Compliance Rule:</strong> All label reprints are permanently logged with operator ID and mandatory justification to prevent duplicate physical labels or unauthorized stock duplication.
              </div>

              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Reprinting Target Identifier
                </label>
                <div className="p-2 bg-gray-100 rounded font-mono font-bold text-gray-900">
                  {reprintJob.identifier_value}
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Mandatory Justification / Reason Code
                </label>
                <select
                  value={reprintReason}
                  onChange={(e) => setReprintReason(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Torn label during conveyor transfer">Torn or ripped barcode label during mechanical conveyor transit</option>
                  <option value="Thermal printer paper jam / ink ribbon smudge">Thermal printer paper jam / ink ribbon smudge</option>
                  <option value="Moisture / water exposure during ocean transit">Moisture / water exposure during ocean transit</option>
                  <option value="Customs inspection cut packaging">Customs physical inspection cut packaging</option>
                  <option value="Supervisor override after audit">Supervisor authorised replacement</option>
                </select>
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setReprintJob(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isReprinting}
                  className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 flex items-center shadow-sm disabled:opacity-50"
                >
                  {isReprinting ? 'Spooling Reprint...' : 'Authorize & Reprint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Print Job Modal */}
      {isNewPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4 border border-gray-300 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <Printer className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-gray-900">Dispatch Label Print Job</h3>
              </div>
              <button
                onClick={() => setIsNewPrintModalOpen(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePrintJob} className="space-y-4">
              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Label Template Selection
                </label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.width_mm}x{t.height_mm}mm - {t.printer_language.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Target Identifier to Print
                </label>
                <select
                  value={selectedIdentifierId}
                  onChange={(e) => setSelectedIdentifierId(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500 font-mono"
                >
                  {identifiers.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.identifier_value} - {item.reference_title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-800 mb-1">
                    Target Thermal Printer
                  </label>
                  <select
                    value={selectedPrinter}
                    onChange={(e) => setSelectedPrinter(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Zebra ZT411 - Shipping Bay 4">Zebra ZT411 - Shipping Bay 4</option>
                    <option value="Honeywell PM43 - Packing Line 1">Honeywell PM43 - Packing Line 1</option>
                    <option value="TSC DA210 - Mobile Cart 3">TSC DA210 - Mobile Cart 3</option>
                    <option value="SATO CL4NX - Cross-Dock Gate">SATO CL4NX - Cross-Dock Gate</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-800 mb-1">
                    Number of Copies
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={copies}
                    onChange={(e) => setCopies(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setIsNewPrintModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSpooling}
                  className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 flex items-center shadow-sm disabled:opacity-50"
                >
                  {isSpooling ? 'Sending to Spooler...' : 'Send to Printer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BarqrPrintCentrePage;

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Filter,
  CheckSquare,
  XCircle,
  X,
  FileText,
  MapPin,
  Lock
} from 'lucide-react';
import { BarqrExceptionCase, ExceptionResolution } from './barqr_types';
import { barqrApi } from './barqr_api';

export const BarqrExceptionsPage: React.FC = () => {
  const [exceptions, setExceptions] = useState<BarqrExceptionCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Resolution Modal
  const [activeCase, setActiveCase] = useState<BarqrExceptionCase | null>(null);
  const [resolutionStatus, setResolutionStatus] = useState<ExceptionResolution>('overridden_authorised');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await barqrApi.getExceptions();
      setExceptions(data);
    } catch (err) {
      console.error('Failed to load exceptions', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase) return;
    setIsSubmitting(true);
    try {
      await barqrApi.resolveException(activeCase.id, resolutionStatus, resolutionNotes);
      setActiveCase(null);
      setResolutionNotes('');
      await loadData();
    } catch (err) {
      console.error('Failed to resolve exception', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">Critical</span>;
      case 'high':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-orange-100 text-orange-800 border border-orange-300">High</span>;
      case 'medium':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">Medium</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">Low</span>;
    }
  };

  const getResolutionBadge = (status: string) => {
    switch (status) {
      case 'overridden_authorised':
      case 'relabelled':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200"><CheckCircle2 className="w-3 h-3 mr-1" /> Resolved</span>;
      case 'investigating':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200"><Clock className="w-3 h-3 mr-1" /> Investigating</span>;
      case 'rejected':
      case 'voided':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-100 text-red-800 border border-red-200"><XCircle className="w-3 h-3 mr-1" /> Voided</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200"><AlertTriangle className="w-3 h-3 mr-1" /> Pending</span>;
    }
  };

  const filtered = exceptions.filter((ex) => {
    if (filterSeverity !== 'all' && ex.severity !== filterSeverity) return false;
    if (filterStatus !== 'all' && ex.resolution_status !== filterStatus) return false;
    return true;
  });

  return (
    <div className="space-y-6 text-gray-900">
      {/* Top Header */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-rose-700 uppercase tracking-wider mb-1">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>Operational Quality & Quarantine Control</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Scan Exception & Quarantine Desk</h1>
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
        </div>
      </div>

      {/* Filter and Triage Bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
            className="px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-semibold focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-semibold focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="investigating">Investigating</option>
            <option value="overridden_authorised">Overridden Authorised</option>
            <option value="relabelled">Relabelled</option>
          </select>
        </div>

        <div className="text-xs font-semibold text-gray-600">
          Showing {filtered.length} of {exceptions.length} exceptions
        </div>
      </div>

      {/* Main Exceptions Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Case Number
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Scanned Value & Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Severity
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Facility & Quarantine Bin
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Investigator Notes
                </th>
                <th className="px-4 py-3 text-right text-xs font-bold text-gray-800 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200 text-xs">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-rose-50/20 transition">
                  <td className="px-4 py-3 font-mono font-bold text-rose-700 whitespace-nowrap">
                    {item.case_number}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-mono font-bold text-gray-900">{item.scanned_value}</div>
                    <span className="text-[11px] text-gray-600 capitalize">
                      {item.category.replace(/_/g, ' ')}
                    </span>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    {getSeverityBadge(item.severity)}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{item.facility_name}</div>
                    {item.quarantine_bin && (
                      <span className="inline-flex items-center text-[10px] font-bold text-rose-800 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                        <Lock className="w-3 h-3 mr-1" />
                        {item.quarantine_bin}
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    {getResolutionBadge(item.resolution_status)}
                  </td>

                  <td className="px-4 py-3 max-w-xs truncate text-gray-700" title={item.resolution_notes}>
                    {item.resolution_notes || 'Awaiting investigation notes...'}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <button
                      onClick={() => {
                        setActiveCase(item);
                        setResolutionNotes(item.resolution_notes || '');
                      }}
                      className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold shadow-sm transition"
                    >
                      Resolve
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Resolution Investigation Modal */}
      {activeCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4 border border-gray-300 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <CheckSquare className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-gray-900">
                  Resolve Exception: {activeCase.case_number}
                </h3>
              </div>
              <button
                onClick={() => setActiveCase(null)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResolveSubmit} className="space-y-4">
              <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-500">Scanned Identifier:</span>
                  <span className="font-mono font-bold text-gray-900">{activeCase.scanned_value}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Exception Category:</span>
                  <span className="font-bold text-rose-700 capitalize">
                    {activeCase.category.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Facility Location:</span>
                  <span className="font-medium text-gray-800">{activeCase.facility_name}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Resolution Decision Action
                </label>
                <select
                  value={resolutionStatus}
                  onChange={(e) => setResolutionStatus(e.target.value as ExceptionResolution)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                >
                  <option value="overridden_authorised">Supervisor Authorized Override (Verified Safe)</option>
                  <option value="relabelled">Relabelled with Fresh Certified SSCC Barcode</option>
                  <option value="investigating">Keep in Investigation Hold (Lab/QA Test)</option>
                  <option value="voided">Void Identifier & Reject Consignment</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Audited Investigation Notes & Root Cause
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Document inspection findings, supplier barcode cross-reference, and QA release sign-off..."
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 font-medium focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setActiveCase(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 flex items-center shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving Resolution...' : 'Commit Resolution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BarqrExceptionsPage;

import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Barcode,
  ScanLine,
  Layers,
  Printer,
  AlertTriangle
} from 'lucide-react';
import BarqrDashboardPage from './BarqrDashboardPage';
import BarqrIdentifierRegistryPage from './BarqrIdentifierRegistryPage';
import BarqrScanConsolePage from './BarqrScanConsolePage';
import BarqrTraceabilityPage from './BarqrTraceabilityPage';
import BarqrPrintCentrePage from './BarqrPrintCentrePage';
import BarqrExceptionsPage from './BarqrExceptionsPage';

export const BarqrMainPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'dashboard';

  const setTab = (tab: string) => {
    setSearchParams({ tab });
  };

  const tabs = [
    { id: 'dashboard', label: 'Control Tower', icon: LayoutDashboard },
    { id: 'identifiers', label: 'Identifier Register', icon: Barcode },
    { id: 'scanner', label: 'Scanner Station', icon: ScanLine },
    { id: 'traceability', label: 'Handling Units & Tree', icon: Layers },
    { id: 'print-centre', label: 'Print Spooler', icon: Printer },
    { id: 'exceptions', label: 'Exception Desk', icon: AlertTriangle },
  ];

  return (
    <div className="space-y-6">
      {/* Top Module Sub-Navigation Tabs */}
      <div className="bg-white border border-gray-200 rounded-xl p-2 shadow-sm flex flex-wrap items-center gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setTab(tab.id)}
              className={`flex items-center px-4 py-2 rounded-lg text-xs font-semibold transition ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Icon className={`w-4 h-4 mr-2 ${isActive ? 'text-white' : 'text-gray-500'}`} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab View Container */}
      <div>
        {currentTab === 'dashboard' && <BarqrDashboardPage onNavigate={setTab} />}
        {currentTab === 'identifiers' && <BarqrIdentifierRegistryPage onNavigate={setTab} />}
        {currentTab === 'scanner' && <BarqrScanConsolePage onNavigate={setTab} />}
        {currentTab === 'traceability' && <BarqrTraceabilityPage />}
        {currentTab === 'print-centre' && <BarqrPrintCentrePage />}
        {currentTab === 'exceptions' && <BarqrExceptionsPage />}
      </div>
    </div>
  );
};

export default BarqrMainPage;

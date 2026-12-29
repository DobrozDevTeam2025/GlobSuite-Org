import React from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  FileCheck2,
  Boxes,
  Fingerprint,
  ScanLine,
  ShieldAlert,
  FileSpreadsheet
} from 'lucide-react';
import BsntDashboardPage from './BsntDashboardPage';
import BsntPoliciesPage from './BsntPoliciesPage';
import BsntBatchRegistryPage from './BsntBatchRegistryPage';
import BsntSerialRegistryPage from './BsntSerialRegistryPage';
import BsntOperationsPage from './BsntOperationsPage';
import BsntQualityRecallPage from './BsntQualityRecallPage';
import BsntReportsAuditPage from './BsntReportsAuditPage';

export const BsntMainPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'dashboard';

  const setTab = (tab: string) => {
    setSearchParams({ tab });
  };

  const tabs = [
    { id: 'dashboard', label: 'Control Tower', icon: LayoutDashboard },
    { id: 'policies', label: 'Tracking Policies', icon: FileCheck2 },
    { id: 'batches', label: 'Batch & Genealogy', icon: Boxes },
    { id: 'serials', label: 'Serials & Approvals', icon: Fingerprint },
    { id: 'operations', label: 'Receiving & Dispatch', icon: ScanLine },
    { id: 'quality-recall', label: 'Quality, Recall & RMA', icon: ShieldAlert },
    { id: 'reports', label: 'Reports & Audit', icon: FileSpreadsheet },
  ];

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar adhering strictly to #12304A & white high-contrast tokens */}
      <div className="bg-white border border-[#DCE3EA] rounded-xl p-2 shadow-sm flex flex-wrap items-center gap-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setTab(tab.id)}
              className={`flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                active
                  ? 'bg-[#12304A] text-white shadow-sm'
                  : 'text-[#263746] hover:text-[#12304A] hover:bg-[#F5F7FA]'
              }`}
            >
              <Icon className={`w-4 h-4 mr-1.5 ${active ? 'text-white' : 'text-[#167D9A]'}`} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div>
        {currentTab === 'dashboard' && <BsntDashboardPage onNavigate={setTab} />}
        {currentTab === 'policies' && <BsntPoliciesPage />}
        {currentTab === 'batches' && <BsntBatchRegistryPage />}
        {currentTab === 'serials' && <BsntSerialRegistryPage />}
        {currentTab === 'operations' && <BsntOperationsPage />}
        {currentTab === 'quality-recall' && <BsntQualityRecallPage />}
        {currentTab === 'reports' && <BsntReportsAuditPage />}
      </div>
    </div>
  );
};

export default BsntMainPage;

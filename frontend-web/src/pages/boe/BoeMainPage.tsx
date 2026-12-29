import React, { useEffect, useState } from 'react';
import {
  ClipboardList,
  DollarSign,
  FileCheck2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  RefreshCw,
  Scale,
  Send,
} from 'lucide-react';
import './boe_theme.css';
import { boeApi } from './boe_api';
import {
  BoeAmendment,
  BoeAssessment,
  BoeAuditCase,
  BoeCustomsQuery,
  BoeDashboardMetrics,
  BoeDeclaration,
  BoeDelivery,
  BoeDocument,
  BoeExamination,
  BoeExchangeRate,
  BoeFilingEvent,
  BoeImportFile,
  BoeJurisdiction,
  BoeParty,
  BoePayment,
  BoeRefundClaim,
  BoeReleaseEvent,
  BoeTariffReference,
} from './boe_types';
import { BoeDashboardPage } from './BoeDashboardPage';
import { BoeImportFilesPage } from './BoeImportFilesPage';
import { BoeRegisterPrepPage } from './BoeRegisterPrepPage';
import { BoeDocumentsPage } from './BoeDocumentsPage';
import { BoeOperationsHubPage } from './BoeOperationsHubPage';
import { BoeFinanceReleasePage } from './BoeFinanceReleasePage';
import { BoeGovernanceReportsPage } from './BoeGovernanceReportsPage';

interface Props {
  initialTab?: string;
}

export const BoeMainPage: React.FC<Props> = ({ initialTab = 'dashboard' }) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ text: string; isError: boolean } | null>(null);

  const [metrics, setMetrics] = useState<BoeDashboardMetrics | null>(null);
  const [jurisdictions, setJurisdictions] = useState<BoeJurisdiction[]>([]);
  const [parties, setParties] = useState<BoeParty[]>([]);
  const [tariffs, setTariffs] = useState<BoeTariffReference[]>([]);
  const [exchangeRates, setExchangeRates] = useState<BoeExchangeRate[]>([]);
  const [importFiles, setImportFiles] = useState<BoeImportFile[]>([]);
  const [declarations, setDeclarations] = useState<BoeDeclaration[]>([]);
  const [selectedDecl, setSelectedDecl] = useState<BoeDeclaration | null>(null);
  const [documents, setDocuments] = useState<BoeDocument[]>([]);
  const [filingEvents, setFilingEvents] = useState<BoeFilingEvent[]>([]);
  const [queries, setQueries] = useState<BoeCustomsQuery[]>([]);
  const [examinations, setExaminations] = useState<BoeExamination[]>([]);
  const [assessments, setAssessments] = useState<BoeAssessment[]>([]);
  const [payments, setPayments] = useState<BoePayment[]>([]);
  const [releases, setReleases] = useState<BoeReleaseEvent[]>([]);
  const [deliveries, setDeliveries] = useState<BoeDelivery[]>([]);
  const [amendments, setAmendments] = useState<BoeAmendment[]>([]);
  const [refundClaims, setRefundClaims] = useState<BoeRefundClaim[]>([]);
  const [auditCases, setAuditCases] = useState<BoeAuditCase[]>([]);
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [rbacCatalogue, setRbacCatalogue] = useState<any>(null);
  const [myAccess, setMyAccess] = useState<any>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const showMessage = (text: string, isError = false) => {
    setBanner({ text, isError });
    setTimeout(() => setBanner(null), 6000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        boeApi.getDashboardMetrics(),
        boeApi.getJurisdictions(),
        boeApi.getParties(),
        boeApi.getTariffs(),
        boeApi.getExchangeRates(),
        boeApi.getImportFiles(),
        boeApi.getDeclarations(),
        boeApi.getDocuments(),
        boeApi.getFilingEvents(),
        boeApi.getQueries(),
        boeApi.getExaminations(),
        boeApi.getAssessments(),
        boeApi.getPayments(),
        boeApi.getReleaseEvents(),
        boeApi.getDeliveries(),
        boeApi.getAmendments(),
        boeApi.getRefundClaims(),
        boeApi.getAuditCases(),
        boeApi.getIntegrations(),
        boeApi.getAuditLogs(),
        boeApi.getRbacCatalogue(),
        boeApi.getMyAccess(),
      ]);

      const val = <T,>(idx: number, fallback: T): T =>
        results[idx].status === 'fulfilled' ? (results[idx] as PromiseFulfilledResult<T>).value : fallback;

      setMetrics(val(0, null));
      setJurisdictions(val(1, []));
      setParties(val(2, []));
      setTariffs(val(3, []));
      setExchangeRates(val(4, []));
      setImportFiles(val(5, []));
      const declList = val<BoeDeclaration[]>(6, []);
      setDeclarations(declList);
      if (declList.length > 0 && !selectedDecl) {
        setSelectedDecl(declList[0]);
      }
      setDocuments(val(7, []));
      setFilingEvents(val(8, []));
      setQueries(val(9, []));
      setExaminations(val(10, []));
      setAssessments(val(11, []));
      setPayments(val(12, []));
      setReleases(val(13, []));
      setDeliveries(val(14, []));
      setAmendments(val(15, []));
      setRefundClaims(val(16, []));
      setAuditCases(val(17, []));
      setIntegrations(val(18, []));
      setAuditLogs(val(19, []));
      setRbacCatalogue(val(20, null));
      setMyAccess(val(21, null));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'import-files', label: 'Import Files', icon: FolderOpen },
    { id: 'register', label: 'BOE Register & Prep', icon: FileText },
    { id: 'documents', label: 'Documents & OCR', icon: ClipboardList },
    { id: 'operations', label: 'Broker, Queries & Exam', icon: Send },
    { id: 'finance', label: 'Duty, Payments & Release', icon: DollarSign },
    { id: 'governance', label: 'Amendments, Master & Audit', icon: Scale },
  ];

  return (
    <div className="boe-root" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Brand Header */}
      <div className="boe-header-banner" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.14)' }}>
            <FileCheck2 size={24} color="#FFFFFF" />
          </div>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
              GlobSuite Bill of Entry (BOE) Management
            </h1>
            <div style={{ fontSize: '12.5px', color: '#E0F2FE', marginTop: '2px' }}>
              Multi-Jurisdiction Import Customs Declarations, Filing, Assessment, Payment Reconciliation & Release
            </div>
          </div>
        </div>
        <button className="boe-btn-outline" onClick={loadAll} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {loading ? 'Syncing...' : 'Refresh'}
        </button>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          role="status"
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 600,
            backgroundColor: banner.isError ? '#FBEAEA' : '#E7F5EE',
            border: `1px solid ${banner.isError ? '#D9534F' : '#2E8B57'}`,
            color: banner.isError ? '#A62F2B' : '#1E6B40',
          }}
        >
          {banner.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <nav className="boe-tabs" aria-label="BOE Workspace Sections">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`boe-tab-btn ${activeTab === t.id ? 'active' : ''}`}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active View */}
      {activeTab === 'dashboard' && (
        <BoeDashboardPage
          metrics={metrics}
          declarations={declarations}
          onNavigateTab={setActiveTab}
          onSelectDeclaration={setSelectedDecl}
        />
      )}
      {activeTab === 'import-files' && (
        <BoeImportFilesPage
          importFiles={importFiles}
          jurisdictions={jurisdictions}
          parties={parties}
          onRefresh={loadAll}
          onMessage={showMessage}
        />
      )}
      {activeTab === 'register' && (
        <BoeRegisterPrepPage
          declarations={declarations}
          importFiles={importFiles}
          jurisdictions={jurisdictions}
          parties={parties}
          selectedDeclaration={selectedDecl}
          onSelectDeclaration={setSelectedDecl}
          onRefresh={loadAll}
          onMessage={showMessage}
        />
      )}
      {activeTab === 'documents' && (
        <BoeDocumentsPage
          documents={documents}
          declarations={declarations}
          onRefresh={loadAll}
          onMessage={showMessage}
        />
      )}
      {activeTab === 'operations' && (
        <BoeOperationsHubPage
          declarations={declarations}
          parties={parties}
          documents={documents}
          filingEvents={filingEvents}
          queries={queries}
          examinations={examinations}
          onRefresh={loadAll}
          onMessage={showMessage}
        />
      )}
      {activeTab === 'finance' && (
        <BoeFinanceReleasePage
          declarations={declarations}
          assessments={assessments}
          payments={payments}
          releases={releases}
          deliveries={deliveries}
          onRefresh={loadAll}
          onMessage={showMessage}
        />
      )}
      {activeTab === 'governance' && (
        <BoeGovernanceReportsPage
          declarations={declarations}
          amendments={amendments}
          refundClaims={refundClaims}
          auditCases={auditCases}
          jurisdictions={jurisdictions}
          tariffs={tariffs}
          exchangeRates={exchangeRates}
          integrations={integrations}
          auditLogs={auditLogs}
          rbacCatalogue={rbacCatalogue}
          myAccess={myAccess}
          onRefresh={loadAll}
          onMessage={showMessage}
        />
      )}
    </div>
  );
};

export default BoeMainPage;

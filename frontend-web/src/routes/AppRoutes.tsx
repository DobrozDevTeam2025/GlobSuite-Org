import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FmsEnterpriseOpsPage } from '../pages/fms/FmsEnterpriseOpsPage';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { LoginPage } from '../pages/auth/LoginPage';
import { SignupPage } from '../pages/auth/SignupPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { MfaChallengePage } from '../pages/auth/MfaChallengePage';
import { AccessDeniedPage } from '../pages/auth/AccessDeniedPage';
import { SuperAdminDashboard } from '../pages/admin/SuperAdminDashboard';
import { DistributorDashboard } from '../pages/distributor/DistributorDashboard';
import { CustomerDashboard } from '../pages/customer/CustomerDashboard';
import { CompanyManagementPage } from '../pages/companies/CompanyManagementPage';
import { DistributionTreePage } from '../pages/distribution/DistributionTreePage';
import { ProductCatalogPage } from '../pages/products/ProductCatalogPage';
import { LicenseManagementPage } from '../pages/licenses/LicenseManagementPage';
import { SubscriptionsPage } from '../pages/subscriptions/SubscriptionsPage';
import { PricingPage } from '../pages/pricing/PricingPage';
import { OrganizationPage } from '../pages/organization/OrganizationPage';
import { BillingInvoicesPage } from '../pages/billing/BillingInvoicesPage';
import { AuditLogsPage } from '../pages/audit_logs/AuditLogsPage';
import { RbacManagementPage } from '../pages/rbac/RbacManagementPage';
import { SecurityAdminPage } from '../pages/security/SecurityAdminPage';

// Product Management Suite (Standardized Hierarchy & Grid)
import { ProdmgmtCatalogPage } from '../pages/prodmgmt/ProdmgmtCatalogPage';

// TMS Lifecycle
import { TmsLifecycleDashboard } from '../pages/tms/TmsLifecycleDashboard';
import { TmsShipmentListPage } from '../pages/tms/TmsShipmentListPage';
import { TmsShipmentDetailPage } from '../pages/tms/TmsShipmentDetailPage';
import { TmsEnquiryQuotationPage } from '../pages/tms/TmsEnquiryPage';
import { TmsPlanningBoardPage } from '../pages/tms/TmsPlanningBoardPage';
import { TmsCustomsClearancePage } from '../pages/tms/TmsCustomsClearancePage';
import { TmsPodManagementPage } from '../pages/tms/TmsPodManagementPage';
import { TmsFinanceProfitabilityPage } from '../pages/tms/TmsFinanceProfitabilityPage';
import { TmsPersonaDashboardPage } from '../pages/tms/TmsPersonaDashboardPage';
import { TmsShellLayout } from '../pages/tms/TmsShellLayout';
import {
  TmsRoutePlannerPage,
  TmsModeOperationsPage,
  TmsDocumentsCompliancePage,
  TmsHandoverCustodyPage,
  TmsRatesMastersPage,
  TmsControlTowerPage,
  TmsPortalsPage,
} from '../pages/tms/TmsMultimodalPages';

// WMS Operations
import { WmsShellLayout } from '../pages/wms/WmsShellLayout';
import { LmsShellLayout } from '../pages/lms/LmsShellLayout';
import { LmsDashboardPage } from '../pages/lms/LmsDashboardPage';
import { LmsCrmPage, LmsOrdersPage, LmsPlanningPage } from '../pages/lms/LmsOrdersPlanningPage';
import { LmsFreightAdapterPage, LmsTransportAdapterPage, LmsWarehouseAdapterPage, LmsCustomsPage } from '../pages/lms/LmsOrchestrationPage';
import { LmsTrackingPage, LmsExceptionsPage, LmsDocumentsPage } from '../pages/lms/LmsControlTowerPage';
import { LmsFinancePage, LmsClaimsPage, LmsSustainabilityPage } from '../pages/lms/LmsFinanceSustainabilityPage';
import { LmsPartnersPage, LmsIntegrationsPage } from '../pages/lms/LmsPartnersAdminPage';
import { ScmShellLayout } from '../pages/scm/ScmShellLayout';
import { ScmDashboardPage } from '../pages/scm/ScmDashboardPage';
import { ScmDemandPage, ScmSopPage, ScmSupplyPage } from '../pages/scm/ScmPlanningSopPage';
import { ScmProcurementPage, ScmSuppliersRiskPage, ScmContractsPage } from '../pages/scm/ScmProcurementSourcingPage';
import { ScmCustomerOrdersPage, ScmInventoryPage, ScmReturnsPage } from '../pages/scm/ScmInventoryOrdersPage';
import { ScmManufacturingPage, ScmLogisticsPage, ScmCompliancePage, ScmQualityPage } from '../pages/scm/ScmManufacturingLogisticsPage';
import { ScmFinancePage, ScmSustainabilityPage, ScmReportsPage, ScmIntegrationsPage } from '../pages/scm/ScmFinanceRiskAdminPage';
import { OmsShellLayout } from '../pages/oms/OmsShellLayout';
import { OmsDashboardPage } from '../pages/oms/OmsDashboardPage';
import { OmsOrderCapturePage, OmsApprovalsPage } from '../pages/oms/OmsOrderCapturePage';
import { OmsAllocationPage, OmsFulfilmentPage } from '../pages/oms/OmsAllocationFulfilmentPage';
import { OmsComplianceDocsPage } from '../pages/oms/OmsComplianceDocsPage';
import { OmsReturnsExceptionsPage, OmsFinancePage } from '../pages/oms/OmsReturnsFinancePage';
import { WmsDashboardPage } from '../pages/wms/WmsDashboardPage';
import { WmsInboundPage } from '../pages/wms/WmsInboundPage';
import { WmsInventoryPage } from '../pages/wms/WmsInventoryPage';
import { WmsWarehouseTasksPage } from '../pages/wms/WmsWarehouseTasksPage';
import { WmsOutboundPage } from '../pages/wms/WmsOutboundPage';
import { WmsYardDockPage } from '../pages/wms/WmsYardDockPage';
import { WmsQualityPage } from '../pages/wms/WmsQualityPage';
import { WmsBillingPage } from '../pages/wms/WmsBillingPage';
import { WmsPersonasPage } from '../pages/wms/WmsPersonasPage';
import {
  WmsReturnsPage, WmsLabourEquipmentPage, WmsClientPortalPage,
  WmsReportsPage, WmsIntegrationsPage,
} from '../pages/wms/WmsEnterpriseModules';

// DMS Delivery Operations & Last-Mile Suite
import { DmsShellLayout } from '../pages/dms/DmsShellLayout';
import { DmsControlTowerPage } from '../pages/dms/DmsControlTowerPage';
import { DmsDeliveryJobsPage } from '../pages/dms/DmsDeliveryJobsPage';
import { DmsDispatchPlanningPage } from '../pages/dms/DmsDispatchPlanningPage';
import { DmsPodViewerPage } from '../pages/dms/DmsPodViewerPage';
import { DmsExceptionsPage } from '../pages/dms/DmsExceptionsPage';
import { DmsCodFinancePage } from '../pages/dms/DmsCodFinancePage';
import { DmsReturnsPage } from '../pages/dms/DmsReturnsPage';
import { DmsCarrierNetworkPage } from '../pages/dms/DmsCarrierNetworkPage';
import { DmsPersonasPage } from '../pages/dms/DmsPersonasPage';
import { DmsReportsCenterPage } from '../pages/dms/DmsReportsCenterPage';
import { DmsAutomationCenterPage } from '../pages/dms/DmsAutomationCenterPage';
import { DmsDriverMobilePage } from '../pages/dms/DmsDriverMobilePage';
import { DmsEnterpriseConsolePage } from '../pages/dms/DmsEnterpriseConsolePage';
import {
  DmsLiveMapPage,
  DmsSolutionsPage,
  DmsOperationsPage,
  DmsAdminSuitePage,
  DmsPublicTrackPage,
} from '../pages/dms/DmsEnterpriseHubPages';

// FMS Fleet Management & Asset Operations Suite
import { FmsShellLayout } from '../pages/fms/FmsShellLayout';
import { FmsControlTowerPage } from '../pages/fms/FmsControlTowerPage';
import { FmsVehiclesPage } from '../pages/fms/FmsVehiclesPage';
import { FmsDriversPage } from '../pages/fms/FmsDriversPage';
import { FmsLiveMapPage } from '../pages/fms/FmsLiveMapPage';
import { FmsDispatchPage } from '../pages/fms/FmsDispatchPage';
import { FmsMaintenancePage } from '../pages/fms/FmsMaintenancePage';
import { FmsInspectionsPage } from '../pages/fms/FmsInspectionsPage';
import { FmsFuelEnergyPage } from '../pages/fms/FmsFuelEnergyPage';
import { FmsComplianceSafetyPage } from '../pages/fms/FmsComplianceSafetyPage';
import { FmsPersonasPage } from '../pages/fms/FmsPersonasPage';
import { FmsReportsCenterPage } from '../pages/fms/FmsReportsCenterPage';
import {
  FmsSolutionsPage,
  FmsOperationsPage,
  FmsAdminSuitePage,
} from '../pages/fms/FmsEnterpriseHubPages';

// Freight Management System (Forwarding & Multimodal Logistics)
import { FreightShellLayout } from '../pages/freight/FreightShellLayout';
import { FreightControlTowerPage } from '../pages/freight/FreightControlTowerPage';
import { FreightEnquiriesQuotesPage } from '../pages/freight/FreightEnquiriesQuotesPage';
import { FreightShipmentsPage } from '../pages/freight/FreightShipmentsPage';
import { FreightOceanPage } from '../pages/freight/FreightOceanPage';
import { FreightAirPage } from '../pages/freight/FreightAirPage';
import { FreightCustomsCompliancePage } from '../pages/freight/FreightCustomsCompliancePage';
import { FreightBillingFinancePage } from '../pages/freight/FreightBillingFinancePage';
import { FreightPersonasPage } from '../pages/freight/FreightPersonasPage';
import { FreightReportsCenterPage } from '../pages/freight/FreightReportsCenterPage';
import {
  FreightLiveMapPage,
  FreightSolutionsPage,
  FreightOpsPage,
  FreightAdminSuitePage,
} from '../pages/freight/FreightEnterpriseHubPages';

// 3PL / 4PL Logistics Management Platform
import { FourplControlTowerPage } from '../pages/fourpl/FourplControlTowerPage';
import { FourplProviderOrchestrationPage } from '../pages/fourpl/FourplProviderOrchestrationPage';
import { FourplShipmentsPage } from '../pages/fourpl/FourplShipmentsPage';
import { FourplScorecardsPage } from '../pages/fourpl/FourplScorecardsPage';
import { FourplProcurementPage } from '../pages/fourpl/FourplProcurementPage';
import { FourplWarehouseTransportPage } from '../pages/fourpl/FourplWarehouseTransportPage';
import { FourplBillingFinancePage } from '../pages/fourpl/FourplBillingFinancePage';
import { FourplPersonasPage } from '../pages/fourpl/FourplPersonasPage';

// Air Cargo Management Platform
import { AircargoControlTowerPage } from '../pages/aircargo/AircargoControlTowerPage';
import { AircargoBookingsPage } from '../pages/aircargo/AircargoBookingsPage';
import { AircargoMawbHawbPage } from '../pages/aircargo/AircargoMawbHawbPage';
import { AircargoFlightSchedulesPage } from '../pages/aircargo/AircargoFlightSchedulesPage';
import { AircargoAcceptanceScreeningPage } from '../pages/aircargo/AircargoAcceptanceScreeningPage';
import { AircargoUldManifestPage } from '../pages/aircargo/AircargoUldManifestPage';
import { AircargoImportBreakdownPage } from '../pages/aircargo/AircargoImportBreakdownPage';
import { AircargoFinanceClaimsPage } from '../pages/aircargo/AircargoFinanceClaimsPage';
import { AircargoPersonasPage } from '../pages/aircargo/AircargoPersonasPage';

// Cargo Booking Management (CBM) Platform
import { CbmDashboardPage } from '../pages/cbm/CbmDashboardPage';
import { CbmBookingListPage } from '../pages/cbm/CbmBookingListPage';

// Barcode & QR Code Management System (barqr)
import { BarqrMainPage } from '../pages/barqr/BarqrMainPage';
import { BarqrDashboardPage } from '../pages/barqr/BarqrDashboardPage';
import { BarqrIdentifierRegistryPage } from '../pages/barqr/BarqrIdentifierRegistryPage';
import { BarqrScanConsolePage } from '../pages/barqr/BarqrScanConsolePage';
import { BarqrTraceabilityPage } from '../pages/barqr/BarqrTraceabilityPage';
import { BarqrPrintCentrePage } from '../pages/barqr/BarqrPrintCentrePage';
import { BarqrExceptionsPage } from '../pages/barqr/BarqrExceptionsPage';

// Batch & Serial Number Tracking System (bsnt)
import { BsntMainPage } from '../pages/bsnt/BsntMainPage';
import { BsntDashboardPage } from '../pages/bsnt/BsntDashboardPage';
import { BsntPoliciesPage } from '../pages/bsnt/BsntPoliciesPage';
import { BsntBatchRegistryPage } from '../pages/bsnt/BsntBatchRegistryPage';
import { BsntSerialRegistryPage } from '../pages/bsnt/BsntSerialRegistryPage';
import { BsntOperationsPage } from '../pages/bsnt/BsntOperationsPage';
import { BsntQualityRecallPage } from '../pages/bsnt/BsntQualityRecallPage';
import { BsntReportsAuditPage } from '../pages/bsnt/BsntReportsAuditPage';

// Bill of Entry (BOE) Management System (boe)
import { BoeMainPage } from '../pages/boe/BoeMainPage';
import { SupportHelpPage } from '../pages/support/SupportHelpPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div style={{ padding: '60px', textAlign: 'center' }}>Authenticating session...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: '60px', textAlign: 'center' }}>Verifying privileges...</div>;
  if (!user || (!user.is_platform_admin && !user.is_company_admin)) {
    return <Navigate to="/access-denied" replace />;
  }
  return <>{children}</>;
};

const RoleRootRedirect: React.FC = () => {
  const { portalType } = useAuth();
  if (portalType === 'super_admin') return <Navigate to="/admin/dashboard" replace />;
  if (portalType === 'distributor') return <Navigate to="/distributor/dashboard" replace />;
  return <Navigate to="/portal/dashboard" replace />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/mfa" element={<MfaChallengePage />} />
      <Route path="/track/:token" element={<DmsPublicTrackPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<RoleRootRedirect />} />
        <Route path="admin/dashboard" element={<SuperAdminDashboard />} />
        <Route path="distributor/dashboard" element={<DistributorDashboard />} />
        <Route path="portal/dashboard" element={<CustomerDashboard />} />
        <Route path="companies" element={<CompanyManagementPage />} />
        <Route path="distribution/tree" element={<DistributionTreePage />} />
        <Route path="products" element={<ProdmgmtCatalogPage />} />
        <Route path="prodmgmt" element={<ProdmgmtCatalogPage />} />
        <Route path="licenses" element={<LicenseManagementPage />} />
        <Route path="subscriptions" element={<SubscriptionsPage />} />
        <Route path="pricing" element={<PricingPage />} />
        <Route path="organization" element={<OrganizationPage />} />
        <Route path="billing" element={<BillingInvoicesPage />} />
        <Route path="audit-logs" element={<AdminRoute><AuditLogsPage /></AdminRoute>} />
        <Route path="rbac" element={<AdminRoute><RbacManagementPage /></AdminRoute>} />
        <Route path="security-admin" element={<AdminRoute><SecurityAdminPage /></AdminRoute>} />
        <Route path="access-denied" element={<AccessDeniedPage />} />

        {/* TMS Multimodal Transport Management Lifecycle & Operations */}
        <Route path="tms" element={<TmsShellLayout />}>
          <Route index element={<TmsLifecycleDashboard />} />
          <Route path="shipments" element={<TmsShipmentListPage />} />
          <Route path="shipments/:id" element={<TmsShipmentDetailPage />} />
          <Route path="commercial" element={<TmsEnquiryQuotationPage />} />
          <Route path="planning" element={<TmsPlanningBoardPage />} />
          <Route path="route-planner" element={<TmsRoutePlannerPage />} />
          <Route path="mode-operations" element={<TmsModeOperationsPage />} />
          <Route path="rates-masters" element={<TmsRatesMastersPage />} />
          <Route path="documents" element={<TmsDocumentsCompliancePage />} />
          <Route path="customs" element={<TmsCustomsClearancePage />} />
          <Route path="handovers" element={<TmsHandoverCustodyPage />} />
          <Route path="control-tower" element={<TmsControlTowerPage />} />
          <Route path="pod" element={<TmsPodManagementPage />} />
          <Route path="finance" element={<TmsFinanceProfitabilityPage />} />
          <Route path="portals" element={<TmsPortalsPage />} />
          <Route path="personas" element={<TmsPersonaDashboardPage />} />
        </Route>

        {/* GlobSuite OMS Enterprise Order Management */}
        <Route path="oms" element={<OmsShellLayout />}>
          <Route index element={<OmsDashboardPage />} />
          <Route path="orders" element={<OmsOrderCapturePage />} />
          <Route path="approvals" element={<OmsApprovalsPage />} />
          <Route path="allocation" element={<OmsAllocationPage />} />
          <Route path="fulfilment" element={<OmsFulfilmentPage />} />
          <Route path="compliance" element={<OmsComplianceDocsPage />} />
          <Route path="returns" element={<OmsReturnsExceptionsPage />} />
          <Route path="finance" element={<OmsFinancePage />} />
        </Route>

        {/* GlobSuite SCM Enterprise Supply Chain Management */}
        <Route path="scm" element={<ScmShellLayout />}>
          <Route index element={<ScmDashboardPage />} />
          <Route path="demand" element={<ScmDemandPage />} />
          <Route path="sop" element={<ScmSopPage />} />
          <Route path="supply" element={<ScmSupplyPage />} />
          <Route path="procurement" element={<ScmProcurementPage />} />
          <Route path="suppliers" element={<ScmSuppliersRiskPage />} />
          <Route path="contracts" element={<ScmContractsPage />} />
          <Route path="orders" element={<ScmCustomerOrdersPage />} />
          <Route path="inventory" element={<ScmInventoryPage />} />
          <Route path="manufacturing" element={<ScmManufacturingPage />} />
          <Route path="logistics" element={<ScmLogisticsPage />} />
          <Route path="compliance" element={<ScmCompliancePage />} />
          <Route path="quality" element={<ScmQualityPage />} />
          <Route path="returns" element={<ScmReturnsPage />} />
          <Route path="finance" element={<ScmFinancePage />} />
          <Route path="sustainability" element={<ScmSustainabilityPage />} />
          <Route path="reports" element={<ScmReportsPage />} />
          <Route path="integrations" element={<ScmIntegrationsPage />} />
        </Route>

        {/* GlobSuite LMS Enterprise Logistics Orchestration */}
        <Route path="lms" element={<LmsShellLayout />}>
          <Route index element={<LmsDashboardPage />} />
          <Route path="crm" element={<LmsCrmPage />} />
          <Route path="orders" element={<LmsOrdersPage />} />
          <Route path="planning" element={<LmsPlanningPage />} />
          <Route path="freight" element={<LmsFreightAdapterPage />} />
          <Route path="transport" element={<LmsTransportAdapterPage />} />
          <Route path="warehouse" element={<LmsWarehouseAdapterPage />} />
          <Route path="customs" element={<LmsCustomsPage />} />
          <Route path="tracking" element={<LmsTrackingPage />} />
          <Route path="exceptions" element={<LmsExceptionsPage />} />
          <Route path="documents" element={<LmsDocumentsPage />} />
          <Route path="partners" element={<LmsPartnersPage />} />
          <Route path="finance" element={<LmsFinancePage />} />
          <Route path="claims" element={<LmsClaimsPage />} />
          <Route path="sustainability" element={<LmsSustainabilityPage />} />
          <Route path="integrations" element={<LmsIntegrationsPage />} />
        </Route>

        {/* GlobSuite WMS Enterprise Warehouse Operations */}
        <Route path="wms" element={<WmsShellLayout />}>
          <Route index element={<WmsDashboardPage />} />
          <Route path="inbound" element={<WmsInboundPage />} />
          <Route path="inventory" element={<WmsInventoryPage />} />
          <Route path="tasks" element={<WmsWarehouseTasksPage />} />
          <Route path="outbound" element={<WmsOutboundPage />} />
          <Route path="returns" element={<WmsReturnsPage />} />
          <Route path="yard-dock" element={<WmsYardDockPage />} />
          <Route path="labour-equipment" element={<WmsLabourEquipmentPage />} />
          <Route path="quality" element={<WmsQualityPage />} />
          <Route path="billing" element={<WmsBillingPage />} />
          <Route path="client-portal" element={<WmsClientPortalPage />} />
          <Route path="reports" element={<WmsReportsPage />} />
          <Route path="integrations" element={<WmsIntegrationsPage />} />
          <Route path="personas" element={<WmsPersonasPage />} />
        </Route>

        {/* DMS Delivery Management & Last-Mile Operations */}
        <Route path="dms" element={<DmsShellLayout />}>
          <Route index element={<DmsControlTowerPage />} />
          <Route path="live-map" element={<DmsLiveMapPage />} />

          {/* Products & Solutions Accordion Verticals */}
          <Route path="solutions/drayage" element={<DmsSolutionsPage vertical="drayage" />} />
          <Route path="solutions/cross-border" element={<DmsSolutionsPage vertical="cross-border" />} />
          <Route path="solutions/white-glove" element={<DmsSolutionsPage vertical="white-glove" />} />
          <Route path="solutions/cold-chain" element={<DmsSolutionsPage vertical="cold-chain" />} />
          <Route path="solutions/hazmat" element={<DmsSolutionsPage vertical="hazmat" />} />
          <Route path="solutions/pudo-lockers" element={<DmsSolutionsPage vertical="pudo-lockers" />} />
          <Route path="solutions/rti-assets" element={<DmsSolutionsPage vertical="rti-assets" />} />
          <Route path="solutions/eld-compliance" element={<DmsSolutionsPage vertical="eld-compliance" />} />
          <Route path="solutions/carbon-esg" element={<DmsSolutionsPage vertical="carbon-esg" />} />

          {/* Core & Operations */}
          <Route path="driver-mobile" element={<DmsDriverMobilePage />} />
          <Route path="enterprise-ops" element={<DmsEnterpriseConsolePage />} />
          <Route path="jobs" element={<DmsDeliveryJobsPage />} />
          <Route path="intake" element={<DmsOperationsPage section="intake" />} />
          <Route path="dispatch" element={<DmsDispatchPlanningPage />} />
          <Route path="hub-sortation" element={<DmsOperationsPage section="hub-sortation" />} />
          <Route path="loading-manifests" element={<DmsOperationsPage section="loading-manifests" />} />
          <Route path="pod-viewer" element={<DmsPodViewerPage />} />
          <Route path="exceptions" element={<DmsExceptionsPage />} />
          <Route path="cod-finance" element={<DmsCodFinancePage />} />
          <Route path="claims" element={<DmsOperationsPage section="claims" />} />
          <Route path="returns" element={<DmsReturnsPage />} />
          <Route path="carrier-network" element={<DmsCarrierNetworkPage />} />

          {/* Reports & Administration */}
          <Route path="reports" element={<DmsReportsCenterPage />} />
          <Route path="personas" element={<DmsPersonasPage />} />
          <Route path="admin/network" element={<DmsAdminSuitePage section="network" />} />
          <Route path="admin/services" element={<DmsAdminSuitePage section="services" />} />
          <Route path="admin/integrations" element={<DmsAdminSuitePage section="integrations" />} />
          <Route path="admin/audit-logs" element={<DmsAdminSuitePage section="audit-logs" />} />
          <Route path="admin/automation" element={<DmsAutomationCenterPage />} />
        </Route>

        {/* FMS Fleet Management & Asset Operations Suite */}
        <Route path="fms" element={<FmsShellLayout />}>
          <Route index element={<FmsControlTowerPage />} />
          <Route path="live-map" element={<FmsLiveMapPage />} />

          {/* Products & Solutions Verticals */}
          <Route path="vehicles" element={<FmsVehiclesPage />} />
          <Route path="drivers" element={<FmsDriversPage />} />
          <Route path="maintenance" element={<FmsMaintenancePage />} />
          <Route path="inspections" element={<FmsInspectionsPage />} />
          <Route path="fuel-energy" element={<FmsFuelEnergyPage />} />
          <Route path="compliance-safety" element={<FmsComplianceSafetyPage />} />
          <Route path="solutions/cargo-sensing" element={<FmsSolutionsPage vertical="cargo-sensing" />} />
          <Route path="solutions/video-safety" element={<FmsSolutionsPage vertical="video-safety" />} />
          <Route path="solutions/cabotage-eseals" element={<FmsSolutionsPage vertical="cabotage-eseals" />} />
          <Route path="solutions/eld-tachograph" element={<FmsSolutionsPage vertical="eld-tachograph" />} />
          <Route path="solutions/tyres-tpms" element={<FmsSolutionsPage vertical="tyres-tpms" />} />
          <Route path="solutions/rti-assets" element={<FmsSolutionsPage vertical="rti-assets" />} />
          <Route path="solutions/tolls-prepass" element={<FmsSolutionsPage vertical="tolls-prepass" />} />
          <Route path="solutions/leasing-procurement" element={<FmsSolutionsPage vertical="leasing-procurement" />} />
          <Route path="solutions/carbon-esg" element={<FmsSolutionsPage vertical="carbon-esg" />} />

          {/* Operations & Dispatch */}
          <Route path="operations/availability" element={<FmsOperationsPage section="availability" />} />
          <Route path="dispatch" element={<FmsDispatchPage />} />
          <Route path="operations/tms-bridge" element={<FmsEnterpriseOpsPage section="tms-bridge" />} />
          <Route path="operations/claims-vendors" element={<FmsEnterpriseOpsPage section="claims-vendors" />} />
          <Route path="operations/yard" element={<FmsOperationsPage section="yard" />} />
          <Route path="operations/alerts" element={<FmsOperationsPage section="alerts" />} />

          {/* Reports & Administration */}
          <Route path="reports" element={<FmsReportsCenterPage />} />
          <Route path="personas" element={<FmsPersonasPage />} />
          <Route path="admin/organisation" element={<FmsAdminSuitePage section="organisation" />} />
          <Route path="admin/telematics" element={<FmsAdminSuitePage section="telematics" />} />
          <Route path="admin/integrations" element={<FmsAdminSuitePage section="integrations" />} />
          <Route path="admin/audit-logs" element={<FmsAdminSuitePage section="audit-logs" />} />
        </Route>

        {/* Freight Management System (Forwarding & Multimodal) */}
        <Route path="freight" element={<FreightShellLayout />}>
          <Route index element={<FreightControlTowerPage />} />
          <Route path="live-map" element={<FreightLiveMapPage />} />

          {/* Products & Solutions Accordion Verticals */}
          <Route path="ocean" element={<FreightOceanPage />} />
          <Route path="air" element={<FreightAirPage />} />
          <Route path="customs" element={<FreightCustomsCompliancePage />} />
          <Route path="solutions/road-rail" element={<FreightSolutionsPage vertical="road-rail" />} />
          <Route path="solutions/buyer-consol" element={<FreightSolutionsPage vertical="buyer-consol" />} />
          <Route path="solutions/uld-planning" element={<FreightSolutionsPage vertical="uld-planning" />} />
          <Route path="solutions/cass-reconciliation" element={<FreightSolutionsPage vertical="cass-reconciliation" />} />
          <Route path="solutions/pcs-gate" element={<FreightSolutionsPage vertical="pcs-gate" />} />
          <Route path="solutions/regulatory-manifests" element={<FreightSolutionsPage vertical="regulatory-manifests" />} />
          <Route path="solutions/cbam-eudr" element={<FreightSolutionsPage vertical="cbam-eudr" />} />
          <Route path="solutions/osra-disputes" element={<FreightSolutionsPage vertical="osra-disputes" />} />
          <Route path="solutions/duty-drawback" element={<FreightSolutionsPage vertical="duty-drawback" />} />
          <Route path="solutions/ata-carnet" element={<FreightSolutionsPage vertical="ata-carnet" />} />
          <Route path="solutions/dangerous-goods" element={<FreightSolutionsPage vertical="dangerous-goods" />} />
          <Route path="solutions/solas-vgm" element={<FreightSolutionsPage vertical="solas-vgm" />} />
          <Route path="solutions/lc-compliance" element={<FreightSolutionsPage vertical="lc-compliance" />} />
          <Route path="solutions/general-average" element={<FreightSolutionsPage vertical="general-average" />} />
          <Route path="solutions/carbon-esg" element={<FreightSolutionsPage vertical="carbon-esg" />} />
          <Route path="solutions/agent-accounting" element={<FreightSolutionsPage vertical="agent-accounting" />} />
          <Route path="solutions/fx-hedging" element={<FreightSolutionsPage vertical="fx-hedging" />} />

          {/* Operations & Commercial */}
          <Route path="ops/crm" element={<FreightOpsPage section="crm" />} />
          <Route path="enquiries-quotes" element={<FreightEnquiriesQuotesPage />} />
          <Route path="ops/tariffs" element={<FreightOpsPage section="tariffs" />} />
          <Route path="ops/quotations" element={<FreightOpsPage section="quotations" />} />
          <Route path="shipments" element={<FreightShipmentsPage />} />
          <Route path="ops/documents" element={<FreightOpsPage section="documents" />} />
          <Route path="ops/exceptions" element={<FreightOpsPage section="exceptions" />} />

          {/* Finance, Reporting & Administration */}
          <Route path="billing" element={<FreightBillingFinancePage />} />
          <Route path="reports" element={<FreightReportsCenterPage />} />
          <Route path="personas" element={<FreightPersonasPage />} />
          <Route path="admin/network" element={<FreightAdminSuitePage section="network" />} />
          <Route path="admin/integrations" element={<FreightAdminSuitePage section="integrations" />} />
          <Route path="admin/audit-logs" element={<FreightAdminSuitePage section="audit-logs" />} />
        </Route>

        {/* 3PL / 4PL Logistics Management Platform */}
        <Route path="fourpl" element={<FourplControlTowerPage />} />
        <Route path="fourpl/orchestration" element={<FourplProviderOrchestrationPage />} />
        <Route path="fourpl/shipments" element={<FourplShipmentsPage />} />
        <Route path="fourpl/scorecards" element={<FourplScorecardsPage />} />
        <Route path="fourpl/procurement" element={<FourplProcurementPage />} />
        <Route path="fourpl/warehousing-transport" element={<FourplWarehouseTransportPage />} />
        <Route path="fourpl/billing-gainshare" element={<FourplBillingFinancePage />} />
        <Route path="fourpl/personas" element={<FourplPersonasPage />} />

        {/* Air Cargo Management Platform */}
        <Route path="aircargo" element={<AircargoControlTowerPage />} />
        <Route path="aircargo/bookings" element={<AircargoBookingsPage />} />
        <Route path="aircargo/mawb-hawb" element={<AircargoMawbHawbPage />} />
        <Route path="aircargo/schedules" element={<AircargoFlightSchedulesPage />} />
        <Route path="aircargo/screening" element={<AircargoAcceptanceScreeningPage />} />
        <Route path="aircargo/uld-manifest" element={<AircargoUldManifestPage />} />
        <Route path="aircargo/import-breakdown" element={<AircargoImportBreakdownPage />} />
        <Route path="aircargo/finance-claims" element={<AircargoFinanceClaimsPage />} />
        <Route path="aircargo/personas" element={<AircargoPersonasPage />} />

        {/* Cargo Booking Management (CBM) */}
        <Route path="cbm" element={<CbmDashboardPage />} />
        <Route path="cbm/dashboard" element={<CbmDashboardPage />} />
        <Route path="cbm/bookings" element={<CbmBookingListPage />} />

        {/* Barcode & QR Code Management System (barqr) */}
        <Route path="barqr" element={<BarqrMainPage />} />
        <Route path="barqr/dashboard" element={<BarqrDashboardPage />} />
        <Route path="barqr/identifiers" element={<BarqrIdentifierRegistryPage />} />
        <Route path="barqr/scanner" element={<BarqrScanConsolePage />} />
        <Route path="barqr/traceability" element={<BarqrTraceabilityPage />} />
        <Route path="barqr/print-centre" element={<BarqrPrintCentrePage />} />
        <Route path="barqr/exceptions" element={<BarqrExceptionsPage />} />

        {/* Batch & Serial Number Tracking System (bsnt) */}
        <Route path="bsnt" element={<BsntMainPage />} />
        <Route path="bsnt/dashboard" element={<BsntDashboardPage />} />
        <Route path="bsnt/policies" element={<BsntPoliciesPage />} />
        <Route path="bsnt/batches" element={<BsntBatchRegistryPage />} />
        <Route path="bsnt/serials" element={<BsntSerialRegistryPage />} />
        <Route path="bsnt/operations" element={<BsntOperationsPage />} />
        <Route path="bsnt/quality-recall" element={<BsntQualityRecallPage />} />
        <Route path="bsnt/reports" element={<BsntReportsAuditPage />} />

        {/* Bill of Entry (BOE) Management System (boe) */}
        <Route path="boe" element={<BoeMainPage initialTab="dashboard" />} />
        <Route path="boe/import-files" element={<BoeMainPage initialTab="import-files" />} />
        <Route path="boe/register" element={<BoeMainPage initialTab="register" />} />
        <Route path="boe/documents" element={<BoeMainPage initialTab="documents" />} />
        <Route path="boe/operations" element={<BoeMainPage initialTab="operations" />} />
        <Route path="boe/finance" element={<BoeMainPage initialTab="finance" />} />
        <Route path="boe/governance" element={<BoeMainPage initialTab="governance" />} />
        <Route path="support" element={<SupportHelpPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

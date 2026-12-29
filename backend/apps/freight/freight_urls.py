from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .freight_views import (
    FreightAgentSettlementViewSet, FreightAirShipmentViewSet,
    FreightAtaCarnetViewSet, FreightAuditLogViewSet, FreightBookingViewSet,
    FreightBranchViewSet, FreightBuyerPoViewSet, FreightCarbonLedgerViewSet,
    FreightCargoLineViewSet, FreightCassReconciliationViewSet,
    FreightCbamEudrRecordViewSet, FreightChargeCodeViewSet,
    FreightClaimViewSet, FreightContainerViewSet,
    FreightCustomsDeclarationViewSet, FreightDgDeclarationViewSet,
    FreightDocumentViewSet, FreightDutyDrawbackViewSet, FreightEnquiryViewSet,
    FreightExceptionViewSet, FreightExecutiveMetricsView,
    FreightFxContractViewSet, FreightGeneralAverageViewSet,
    FreightHouseShipmentViewSet, FreightIntegrationEndpointViewSet,
    FreightInvoiceViewSet, FreightJobCostViewSet, FreightLcAuditViewSet,
    FreightMasterJobViewSet, FreightMilestoneViewSet,
    FreightOceanShipmentViewSet, FreightOsraDisputeViewSet,
    FreightPartnerViewSet, FreightPcsGateTokenViewSet,
    FreightQuotationViewSet, FreightRateCardViewSet,
    FreightRegulatoryManifestViewSet, FreightReportsView,
    FreightRoadRailShipmentViewSet, FreightRoleScopeViewSet,
    FreightTelemetryInboxViewSet, FreightTransportLegViewSet,
    FreightUldPlanViewSet, FreightVgmSubmissionViewSet,
)

router = DefaultRouter()
router.register('partners', FreightPartnerViewSet, basename='freight-partner')
router.register('enquiries', FreightEnquiryViewSet, basename='freight-enquiry')
router.register('quotations', FreightQuotationViewSet, basename='freight-quotation')
router.register('rate-cards', FreightRateCardViewSet, basename='freight-rate-card')
router.register('bookings', FreightBookingViewSet, basename='freight-booking')
router.register('master-jobs', FreightMasterJobViewSet, basename='freight-master-job')
router.register('house-shipments', FreightHouseShipmentViewSet, basename='freight-house-shipment')
router.register('cargo-lines', FreightCargoLineViewSet, basename='freight-cargo-line')
router.register('containers', FreightContainerViewSet, basename='freight-container')
router.register('legs', FreightTransportLegViewSet, basename='freight-transport-leg')
router.register('ocean-shipments', FreightOceanShipmentViewSet, basename='freight-ocean-shipment')
router.register('air-shipments', FreightAirShipmentViewSet, basename='freight-air-shipment')
router.register('road-rail-shipments', FreightRoadRailShipmentViewSet, basename='freight-road-rail-shipment')
router.register('customs', FreightCustomsDeclarationViewSet, basename='freight-customs')
router.register('documents', FreightDocumentViewSet, basename='freight-document')
router.register('milestones', FreightMilestoneViewSet, basename='freight-milestone')
router.register('exceptions', FreightExceptionViewSet, basename='freight-exception')
router.register('charge-codes', FreightChargeCodeViewSet, basename='freight-charge-code')
router.register('job-costs', FreightJobCostViewSet, basename='freight-job-cost')
router.register('invoices', FreightInvoiceViewSet, basename='freight-invoice')
router.register('claims', FreightClaimViewSet, basename='freight-claim')

# Enterprise Trade Compliance, Vertical & Admin Endpoints
router.register('branches', FreightBranchViewSet, basename='freight-branch')
router.register('buyer-pos', FreightBuyerPoViewSet, basename='freight-buyer-po')
router.register('uld-plans', FreightUldPlanViewSet, basename='freight-uld-plan')
router.register('pcs-tokens', FreightPcsGateTokenViewSet, basename='freight-pcs-token')
router.register('regulatory-manifests', FreightRegulatoryManifestViewSet, basename='freight-regulatory-manifest')
router.register('cbam-eudr', FreightCbamEudrRecordViewSet, basename='freight-cbam-eudr')
router.register('osra-disputes', FreightOsraDisputeViewSet, basename='freight-osra-dispute')
router.register('duty-drawbacks', FreightDutyDrawbackViewSet, basename='freight-duty-drawback')
router.register('ata-carnets', FreightAtaCarnetViewSet, basename='freight-ata-carnet')
router.register('dg-declarations', FreightDgDeclarationViewSet, basename='freight-dg-declaration')
router.register('vgm-submissions', FreightVgmSubmissionViewSet, basename='freight-vgm-submission')
router.register('lc-audits', FreightLcAuditViewSet, basename='freight-lc-audit')
router.register('general-average', FreightGeneralAverageViewSet, basename='freight-general-average')
router.register('carbon-ledger', FreightCarbonLedgerViewSet, basename='freight-carbon-ledger')
router.register('agent-settlements', FreightAgentSettlementViewSet, basename='freight-agent-settlement')
router.register('fx-contracts', FreightFxContractViewSet, basename='freight-fx-contract')
router.register('cass-reconciliations', FreightCassReconciliationViewSet, basename='freight-cass-reconciliation')
router.register('role-scopes', FreightRoleScopeViewSet, basename='freight-role-scope')
router.register('integrations', FreightIntegrationEndpointViewSet, basename='freight-integration')
router.register('audit-logs', FreightAuditLogViewSet, basename='freight-audit-log')
router.register('telemetry-inbox', FreightTelemetryInboxViewSet, basename='freight-telemetry-inbox')

urlpatterns = [
    path('executive-metrics/', FreightExecutiveMetricsView.as_view(), name='freight-executive-metrics'),
    path('reports/', FreightReportsView.as_view(), name='freight-reports'),
    path('', include(router.urls)),
]

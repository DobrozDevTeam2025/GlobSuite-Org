"""
GlobSuite Bill of Entry (BOE) Management System
URL Routing (/api/v1/boe/)
"""
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.boe.boe_views import (
    BoeAmendmentViewSet,
    BoeApprovalViewSet,
    BoeAssessmentViewSet,
    BoeAuditCaseViewSet,
    BoeAuditLogViewSet,
    BoeBrokerAssignmentViewSet,
    BoeChecklistItemViewSet,
    BoeChecklistTemplateViewSet,
    BoeCommentViewSet,
    BoeContainerViewSet,
    BoeCustomsQueryViewSet,
    BoeDeclarationViewSet,
    BoeDeliveryViewSet,
    BoeDocumentViewSet,
    BoeExaminationViewSet,
    BoeExchangeRateViewSet,
    BoeFilingEventViewSet,
    BoeImportFileViewSet,
    BoeIntegrationConfigViewSet,
    BoeIntegrationEventViewSet,
    BoeItemLineViewSet,
    BoeJurisdictionViewSet,
    BoePartyViewSet,
    BoePaymentViewSet,
    BoeRefundClaimViewSet,
    BoeReleaseEventViewSet,
    BoeReportJobViewSet,
    BoeRoleScopeViewSet,
    BoeShipmentViewSet,
    BoeSupportElevationViewSet,
    BoeTariffReferenceViewSet,
    BoeTaskViewSet,
    BoeWorkflowDefinitionViewSet,
)

router = DefaultRouter()
router.register(r'jurisdictions', BoeJurisdictionViewSet, basename='boe-jurisdictions')
router.register(r'parties', BoePartyViewSet, basename='boe-parties')
router.register(r'tariffs', BoeTariffReferenceViewSet, basename='boe-tariffs')
router.register(r'exchange-rates', BoeExchangeRateViewSet, basename='boe-exchange-rates')
router.register(r'checklist-templates', BoeChecklistTemplateViewSet, basename='boe-checklist-templates')
router.register(r'workflow-definitions', BoeWorkflowDefinitionViewSet, basename='boe-workflow-definitions')
router.register(r'role-scopes', BoeRoleScopeViewSet, basename='boe-role-scopes')
router.register(r'support-elevations', BoeSupportElevationViewSet, basename='boe-support-elevations')
router.register(r'import-files', BoeImportFileViewSet, basename='boe-import-files')
router.register(r'shipments', BoeShipmentViewSet, basename='boe-shipments')
router.register(r'containers', BoeContainerViewSet, basename='boe-containers')
router.register(r'declarations', BoeDeclarationViewSet, basename='boe-declarations')
router.register(r'item-lines', BoeItemLineViewSet, basename='boe-item-lines')
router.register(r'documents', BoeDocumentViewSet, basename='boe-documents')
router.register(r'checklist-items', BoeChecklistItemViewSet, basename='boe-checklist-items')
router.register(r'broker-assignments', BoeBrokerAssignmentViewSet, basename='boe-broker-assignments')
router.register(r'filing-events', BoeFilingEventViewSet, basename='boe-filing-events')
router.register(r'queries', BoeCustomsQueryViewSet, basename='boe-queries')
router.register(r'examinations', BoeExaminationViewSet, basename='boe-examinations')
router.register(r'assessments', BoeAssessmentViewSet, basename='boe-assessments')
router.register(r'payments', BoePaymentViewSet, basename='boe-payments')
router.register(r'release-events', BoeReleaseEventViewSet, basename='boe-release-events')
router.register(r'deliveries', BoeDeliveryViewSet, basename='boe-deliveries')
router.register(r'amendments', BoeAmendmentViewSet, basename='boe-amendments')
router.register(r'refund-claims', BoeRefundClaimViewSet, basename='boe-refund-claims')
router.register(r'audit-cases', BoeAuditCaseViewSet, basename='boe-audit-cases')
router.register(r'approvals', BoeApprovalViewSet, basename='boe-approvals')
router.register(r'tasks', BoeTaskViewSet, basename='boe-tasks')
router.register(r'comments', BoeCommentViewSet, basename='boe-comments')
router.register(r'integrations', BoeIntegrationConfigViewSet, basename='boe-integrations')
router.register(r'integration-events', BoeIntegrationEventViewSet, basename='boe-integration-events')
router.register(r'reports', BoeReportJobViewSet, basename='boe-reports')
router.register(r'audit-logs', BoeAuditLogViewSet, basename='boe-audit-logs')

urlpatterns = [
    path('', include(router.urls)),
]

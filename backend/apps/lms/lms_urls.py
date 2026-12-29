from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .lms_views import (
    LmsBranchViewSet, LmsLocationViewSet, LmsServiceViewSet, LmsLaneViewSet,
    LmsFxRateViewSet, LmsCustomerViewSet, LmsPartnerViewSet, LmsOrderViewSet,
    LmsPlanViewSet, LmsFreightJobRefViewSet, LmsTmsTripRefViewSet, LmsWmsActivityRefViewSet,
    LmsCustomsReferenceViewSet, LmsTrackingEventViewSet, LmsDocumentViewSet,
    LmsExceptionViewSet, LmsCostAccrualViewSet, LmsInvoiceReferenceViewSet,
    LmsClaimViewSet, LmsSustainabilityRecordViewSet, LmsIntegrationEventViewSet,
    LmsAuditLogViewSet, LmsDashboardSummaryView, LmsRbacMatrixView,
)

router = DefaultRouter()
router.register(r'branches', LmsBranchViewSet, basename='lms-branches')
router.register(r'locations', LmsLocationViewSet, basename='lms-locations')
router.register(r'services', LmsServiceViewSet, basename='lms-services')
router.register(r'lanes', LmsLaneViewSet, basename='lms-lanes')
router.register(r'fx-rates', LmsFxRateViewSet, basename='lms-fx-rates')
router.register(r'customers', LmsCustomerViewSet, basename='lms-customers')
router.register(r'partners', LmsPartnerViewSet, basename='lms-partners')
router.register(r'orders', LmsOrderViewSet, basename='lms-orders')
router.register(r'plans', LmsPlanViewSet, basename='lms-plans')
router.register(r'freight-refs', LmsFreightJobRefViewSet, basename='lms-freight-refs')
router.register(r'tms-refs', LmsTmsTripRefViewSet, basename='lms-tms-refs')
router.register(r'wms-refs', LmsWmsActivityRefViewSet, basename='lms-wms-refs')
router.register(r'customs-refs', LmsCustomsReferenceViewSet, basename='lms-customs-refs')
router.register(r'tracking-events', LmsTrackingEventViewSet, basename='lms-tracking-events')
router.register(r'documents', LmsDocumentViewSet, basename='lms-documents')
router.register(r'exceptions', LmsExceptionViewSet, basename='lms-exceptions')
router.register(r'cost-accruals', LmsCostAccrualViewSet, basename='lms-cost-accruals')
router.register(r'invoice-refs', LmsInvoiceReferenceViewSet, basename='lms-invoice-refs')
router.register(r'claims', LmsClaimViewSet, basename='lms-claims')
router.register(r'sustainability', LmsSustainabilityRecordViewSet, basename='lms-sustainability')
router.register(r'integration-events', LmsIntegrationEventViewSet, basename='lms-integration-events')
router.register(r'audit-logs', LmsAuditLogViewSet, basename='lms-audit-logs')

urlpatterns = [
    path('dashboard-summary/', LmsDashboardSummaryView.as_view(), name='lms-dashboard-summary'),
    path('rbac/matrix/', LmsRbacMatrixView.as_view(), name='lms-rbac-matrix'),
    path('', include(router.urls)),
]

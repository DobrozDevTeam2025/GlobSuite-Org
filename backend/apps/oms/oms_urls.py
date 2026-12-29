from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .oms_views import (
    OmsLegalEntityViewSet, OmsBranchViewSet, OmsCustomerViewSet, OmsSupplierViewSet,
    OmsProductViewSet, OmsFxRateViewSet, OmsSalesOrderViewSet, OmsOrderApprovalViewSet,
    OmsAtpResultViewSet, OmsAllocationViewSet, OmsBackorderViewSet,
    OmsFulfilmentRequestViewSet, OmsFreightRequestViewSet, OmsTrackingEventViewSet,
    OmsComplianceHoldViewSet, OmsTradeDocumentViewSet, OmsReturnAuthorisationViewSet,
    OmsExceptionCaseViewSet, OmsInvoiceRequestViewSet, OmsIntegrationMessageViewSet,
    OmsAuditEventViewSet, OmsDashboardSummaryView, OmsRbacMatrixView,
)

router = DefaultRouter()
router.register(r'legal-entities', OmsLegalEntityViewSet, basename='oms-legal-entities')
router.register(r'branches', OmsBranchViewSet, basename='oms-branches')
router.register(r'customers', OmsCustomerViewSet, basename='oms-customers')
router.register(r'suppliers', OmsSupplierViewSet, basename='oms-suppliers')
router.register(r'products', OmsProductViewSet, basename='oms-products')
router.register(r'fx-rates', OmsFxRateViewSet, basename='oms-fx-rates')
router.register(r'orders', OmsSalesOrderViewSet, basename='oms-orders')
router.register(r'approvals', OmsOrderApprovalViewSet, basename='oms-approvals')
router.register(r'atp-results', OmsAtpResultViewSet, basename='oms-atp-results')
router.register(r'allocations', OmsAllocationViewSet, basename='oms-allocations')
router.register(r'backorders', OmsBackorderViewSet, basename='oms-backorders')
router.register(r'fulfilment-requests', OmsFulfilmentRequestViewSet, basename='oms-fulfilment-requests')
router.register(r'freight-requests', OmsFreightRequestViewSet, basename='oms-freight-requests')
router.register(r'tracking-events', OmsTrackingEventViewSet, basename='oms-tracking-events')
router.register(r'compliance-holds', OmsComplianceHoldViewSet, basename='oms-compliance-holds')
router.register(r'documents', OmsTradeDocumentViewSet, basename='oms-documents')
router.register(r'rmas', OmsReturnAuthorisationViewSet, basename='oms-rmas')
router.register(r'exceptions', OmsExceptionCaseViewSet, basename='oms-exceptions')
router.register(r'invoice-requests', OmsInvoiceRequestViewSet, basename='oms-invoice-requests')
router.register(r'integration-messages', OmsIntegrationMessageViewSet, basename='oms-integration-messages')
router.register(r'audit-events', OmsAuditEventViewSet, basename='oms-audit-events')

urlpatterns = [
    path('dashboard-summary/', OmsDashboardSummaryView.as_view(), name='oms-dashboard-summary'),
    path('rbac/matrix/', OmsRbacMatrixView.as_view(), name='oms-rbac-matrix'),
    path('', include(router.urls)),
]

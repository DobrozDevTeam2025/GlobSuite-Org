from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .scm_views import (
    ScmBusinessUnitViewSet, ScmPlantViewSet, ScmSupplierViewSet, ScmCustomerViewSet,
    ScmProductSkuViewSet, ScmSopCycleViewSet, ScmForecastViewSet, ScmScenarioViewSet,
    ScmSupplyPlanViewSet, ScmRequisitionViewSet, ScmRfqViewSet, ScmContractViewSet,
    ScmPurchaseOrderViewSet, ScmSupplierScorecardViewSet, ScmRiskAssessmentViewSet,
    ScmInventoryPolicyViewSet, ScmReplenishmentViewSet, ScmProductionRefViewSet,
    ScmCustomerOrderViewSet, ScmShipmentRefViewSet, ScmQualityResultViewSet,
    ScmTradeComplianceRefViewSet, ScmLandedCostViewSet, ScmInvoiceReferenceViewSet,
    ScmEmissionsRecordViewSet, ScmIntegrationEventViewSet, ScmAuditLogViewSet,
    ScmDashboardSummaryView, ScmRbacMatrixView,
)

router = DefaultRouter()
router.register(r'business-units', ScmBusinessUnitViewSet, basename='scm-business-units')
router.register(r'plants', ScmPlantViewSet, basename='scm-plants')
router.register(r'suppliers', ScmSupplierViewSet, basename='scm-suppliers')
router.register(r'customers', ScmCustomerViewSet, basename='scm-customers')
router.register(r'products', ScmProductSkuViewSet, basename='scm-products')
router.register(r'sop-cycles', ScmSopCycleViewSet, basename='scm-sop-cycles')
router.register(r'forecasts', ScmForecastViewSet, basename='scm-forecasts')
router.register(r'scenarios', ScmScenarioViewSet, basename='scm-scenarios')
router.register(r'supply-plans', ScmSupplyPlanViewSet, basename='scm-supply-plans')
router.register(r'requisitions', ScmRequisitionViewSet, basename='scm-requisitions')
router.register(r'rfqs', ScmRfqViewSet, basename='scm-rfqs')
router.register(r'contracts', ScmContractViewSet, basename='scm-contracts')
router.register(r'purchase-orders', ScmPurchaseOrderViewSet, basename='scm-purchase-orders')
router.register(r'scorecards', ScmSupplierScorecardViewSet, basename='scm-scorecards')
router.register(r'risks', ScmRiskAssessmentViewSet, basename='scm-risks')
router.register(r'inventory-policies', ScmInventoryPolicyViewSet, basename='scm-inventory-policies')
router.register(r'replenishments', ScmReplenishmentViewSet, basename='scm-replenishments')
router.register(r'production-refs', ScmProductionRefViewSet, basename='scm-production-refs')
router.register(r'customer-orders', ScmCustomerOrderViewSet, basename='scm-customer-orders')
router.register(r'shipment-refs', ScmShipmentRefViewSet, basename='scm-shipment-refs')
router.register(r'quality-results', ScmQualityResultViewSet, basename='scm-quality-results')
router.register(r'trade-compliance', ScmTradeComplianceRefViewSet, basename='scm-trade-compliance')
router.register(r'landed-costs', ScmLandedCostViewSet, basename='scm-landed-costs')
router.register(r'invoice-refs', ScmInvoiceReferenceViewSet, basename='scm-invoice-refs')
router.register(r'emissions', ScmEmissionsRecordViewSet, basename='scm-emissions')
router.register(r'integration-events', ScmIntegrationEventViewSet, basename='scm-integration-events')
router.register(r'audit-logs', ScmAuditLogViewSet, basename='scm-audit-logs')

urlpatterns = [
    path('dashboard-summary/', ScmDashboardSummaryView.as_view(), name='scm-dashboard-summary'),
    path('rbac/matrix/', ScmRbacMatrixView.as_view(), name='scm-rbac-matrix'),
    path('', include(router.urls)),
]

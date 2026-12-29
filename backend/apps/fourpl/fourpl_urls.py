from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .fourpl_views import (
    FourplPartnerViewSet,
    FourplShipmentViewSet,
    FourplCargoItemViewSet,
    FourplOrchestrationPlanViewSet,
    FourplShipmentLegViewSet,
    FourplProviderAllocationViewSet,
    FourplControlTowerEventViewSet,
    FourplProviderScorecardViewSet,
    FourplProcurementRfqViewSet,
    FourplProcurementBidViewSet,
    FourplMilestoneViewSet,
    FourplExceptionViewSet,
    FourplCustomsCaseViewSet,
    FourplDocumentViewSet,
    FourplWarehouseOrderViewSet,
    FourplInventorySnapshotViewSet,
    FourplTransportOrderViewSet,
    FourplDeliveryPodViewSet,
    FourplInvoiceViewSet,
    FourplCostSettlementViewSet,
    FourplClaimViewSet,
    FourplServiceTicketViewSet,
    FourplExecutiveMetricsView,
)

router = DefaultRouter()
router.register(r'partners', FourplPartnerViewSet, basename='fourpl-partner')
router.register(r'shipments', FourplShipmentViewSet, basename='fourpl-shipment')
router.register(r'cargo-items', FourplCargoItemViewSet, basename='fourpl-cargo-item')
router.register(r'orchestration-plans', FourplOrchestrationPlanViewSet, basename='fourpl-orchestration-plan')
router.register(r'legs', FourplShipmentLegViewSet, basename='fourpl-leg')
router.register(r'allocations', FourplProviderAllocationViewSet, basename='fourpl-allocation')
router.register(r'control-tower-events', FourplControlTowerEventViewSet, basename='fourpl-control-tower-event')
router.register(r'scorecards', FourplProviderScorecardViewSet, basename='fourpl-scorecard')
router.register(r'procurement-rfqs', FourplProcurementRfqViewSet, basename='fourpl-procurement-rfq')
router.register(r'procurement-bids', FourplProcurementBidViewSet, basename='fourpl-procurement-bid')
router.register(r'milestones', FourplMilestoneViewSet, basename='fourpl-milestone')
router.register(r'exceptions', FourplExceptionViewSet, basename='fourpl-exception')
router.register(r'customs-cases', FourplCustomsCaseViewSet, basename='fourpl-customs-case')
router.register(r'documents', FourplDocumentViewSet, basename='fourpl-document')
router.register(r'warehouse-orders', FourplWarehouseOrderViewSet, basename='fourpl-warehouse-order')
router.register(r'inventory-snapshots', FourplInventorySnapshotViewSet, basename='fourpl-inventory-snapshot')
router.register(r'transport-orders', FourplTransportOrderViewSet, basename='fourpl-transport-order')
router.register(r'delivery-pods', FourplDeliveryPodViewSet, basename='fourpl-delivery-pod')
router.register(r'invoices', FourplInvoiceViewSet, basename='fourpl-invoice')
router.register(r'cost-settlements', FourplCostSettlementViewSet, basename='fourpl-cost-settlement')
router.register(r'claims', FourplClaimViewSet, basename='fourpl-claim')
router.register(r'service-tickets', FourplServiceTicketViewSet, basename='fourpl-service-ticket')

urlpatterns = [
    path('metrics/executive/', FourplExecutiveMetricsView.as_view(), name='fourpl-executive-metrics'),
    path('', include(router.urls)),
]

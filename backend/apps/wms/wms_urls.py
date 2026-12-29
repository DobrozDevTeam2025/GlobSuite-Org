from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .wms_views import (
    WmsWarehouseViewSet, WmsZoneViewSet, WmsBinViewSet, WmsItemViewSet, WmsLpnViewSet,
    WmsInventoryBalanceViewSet, WmsInventoryLedgerViewSet, WmsDockViewSet,
    WmsAsnViewSet, WmsReceiptViewSet, WmsOrderViewSet, WmsWaveViewSet,
    WmsTaskViewSet, WmsCountPlanViewSet, WmsInventoryHoldViewSet,
    WmsRmaViewSet, WmsGateVisitViewSet, WmsBillingActivityViewSet,
    WmsClientPartnerViewSet, WmsEquipmentViewSet, WmsLabourShiftViewSet,
    WmsRateCardViewSet, WmsTransferOrderViewSet, WmsStockAdjustmentViewSet,
    WmsQualityInspectionViewSet, WmsDocumentRecordViewSet, WmsNotificationViewSet,
    WmsIntegrationEventViewSet, WmsAuditLogViewSet,
    WmsExecutiveMetricsView, WmsPersonaDashboardView,
    WmsReportsSummaryView, WmsClientPortalView, WmsRbacMatrixView,
)

router = DefaultRouter()
router.register(r'warehouses', WmsWarehouseViewSet, basename='wms-warehouses')
router.register(r'zones', WmsZoneViewSet, basename='wms-zones')
router.register(r'bins', WmsBinViewSet, basename='wms-bins')
router.register(r'items', WmsItemViewSet, basename='wms-items')
router.register(r'lpns', WmsLpnViewSet, basename='wms-lpns')
router.register(r'inventory-balances', WmsInventoryBalanceViewSet, basename='wms-inventory-balances')
router.register(r'inventory-ledger', WmsInventoryLedgerViewSet, basename='wms-inventory-ledger')
router.register(r'docks', WmsDockViewSet, basename='wms-docks')
router.register(r'asns', WmsAsnViewSet, basename='wms-asns')
router.register(r'receipts', WmsReceiptViewSet, basename='wms-receipts')
router.register(r'orders', WmsOrderViewSet, basename='wms-orders')
router.register(r'waves', WmsWaveViewSet, basename='wms-waves')
router.register(r'tasks', WmsTaskViewSet, basename='wms-tasks')
router.register(r'count-plans', WmsCountPlanViewSet, basename='wms-count-plans')
router.register(r'inventory-holds', WmsInventoryHoldViewSet, basename='wms-inventory-holds')
router.register(r'rmas', WmsRmaViewSet, basename='wms-rmas')
router.register(r'gate-visits', WmsGateVisitViewSet, basename='wms-gate-visits')
router.register(r'billing-activities', WmsBillingActivityViewSet, basename='wms-billing-activities')
router.register(r'partners', WmsClientPartnerViewSet, basename='wms-partners')
router.register(r'equipment', WmsEquipmentViewSet, basename='wms-equipment')
router.register(r'labour-shifts', WmsLabourShiftViewSet, basename='wms-labour-shifts')
router.register(r'rate-cards', WmsRateCardViewSet, basename='wms-rate-cards')
router.register(r'transfers', WmsTransferOrderViewSet, basename='wms-transfers')
router.register(r'adjustments', WmsStockAdjustmentViewSet, basename='wms-adjustments')
router.register(r'inspections', WmsQualityInspectionViewSet, basename='wms-inspections')
router.register(r'documents', WmsDocumentRecordViewSet, basename='wms-documents')
router.register(r'notifications', WmsNotificationViewSet, basename='wms-notifications')
router.register(r'integration-events', WmsIntegrationEventViewSet, basename='wms-integration-events')
router.register(r'audit-logs', WmsAuditLogViewSet, basename='wms-audit-logs')

urlpatterns = [
    path('executive-metrics/', WmsExecutiveMetricsView.as_view(), name='wms-executive-metrics'),
    path('persona-dashboard/', WmsPersonaDashboardView.as_view(), name='wms-persona-dashboard'),
    path('reports/summary/', WmsReportsSummaryView.as_view(), name='wms-reports-summary'),
    path('client-portal/overview/', WmsClientPortalView.as_view(), name='wms-client-portal'),
    path('rbac/matrix/', WmsRbacMatrixView.as_view(), name='wms-rbac-matrix'),
    path('', include(router.urls)),
]

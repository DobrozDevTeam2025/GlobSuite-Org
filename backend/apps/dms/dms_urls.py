from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.dms.dms_views import (
    DmsAuditLogViewSet,
    DmsAutomationPolicyView,
    DmsAutomationRunLogViewSet,
    DmsAutomationRunView,
    DmsCarbonLedgerViewSet,
    DmsCarrierPartnerViewSet,
    DmsChargeViewSet,
    DmsClaimViewSet,
    DmsCodCollectionViewSet,
    DmsDeliveryJobViewSet,
    DmsDeliveryPackageViewSet,
    DmsDeliverySlotViewSet,
    DmsDeliveryStopViewSet,
    DmsDeliveryZoneViewSet,
    DmsDriverViewSet,
    DmsEldLogViewSet,
    DmsExceptionCaseViewSet,
    DmsExecutiveMetricsView,
    DmsHazmatDeclarationViewSet,
    DmsHubScanEventViewSet,
    DmsHubViewSet,
    DmsIntakeItemViewSet,
    DmsIntegrationEndpointViewSet,
    DmsIotTelemetryViewSet,
    DmsMarketplaceBidViewSet,
    DmsNotificationEventViewSet,
    DmsOfflineSyncView,
    DmsPodRecordViewSet,
    DmsPublicTrackView,
    DmsPudoLockerViewSet,
    DmsReportsView,
    DmsReturnViewSet,
    DmsRoleDashboardSummaryView,
    DmsRoleScopeViewSet,
    DmsRouteWaveViewSet,
    DmsRtiAssetViewSet,
    DmsServiceCatalogueViewSet,
)
from apps.dms.dms_enterprise_views import (
    DmsCapacityCalendarViewSet,
    DmsCarrierSettlementViewSet,
    DmsDriverPayoutViewSet,
    DmsIntegrationMessageViewSet,
    DmsPolicyExecutionView,
    DmsRbacMatrixView,
    DmsRescheduleRequestViewSet,
    DmsRiderProfileViewSet,
    DmsRoutePlanRefViewSet,
    DmsSlaClockViewSet,
)

router = DefaultRouter()
router.register(r'hubs', DmsHubViewSet, basename='dms-hubs')
router.register(r'zones', DmsDeliveryZoneViewSet, basename='dms-zones')
router.register(r'services', DmsServiceCatalogueViewSet, basename='dms-services')
router.register(r'slots', DmsDeliverySlotViewSet, basename='dms-slots')
router.register(r'drivers', DmsDriverViewSet, basename='dms-drivers')
router.register(r'carriers', DmsCarrierPartnerViewSet, basename='dms-carriers')
router.register(r'route-waves', DmsRouteWaveViewSet, basename='dms-waves')
router.register(r'jobs', DmsDeliveryJobViewSet, basename='dms-jobs')
router.register(r'stops', DmsDeliveryStopViewSet, basename='dms-stops')
router.register(r'packages', DmsDeliveryPackageViewSet, basename='dms-packages')
router.register(r'pod-records', DmsPodRecordViewSet, basename='dms-pods')
router.register(r'exceptions', DmsExceptionCaseViewSet, basename='dms-exceptions')
router.register(r'returns', DmsReturnViewSet, basename='dms-returns')
router.register(r'cod-collections', DmsCodCollectionViewSet, basename='dms-cod')
router.register(r'charges', DmsChargeViewSet, basename='dms-charges')
router.register(r'pudo-lockers', DmsPudoLockerViewSet, basename='dms-pudo-lockers')
router.register(r'rti-assets', DmsRtiAssetViewSet, basename='dms-rti-assets')
router.register(r'iot-telemetry', DmsIotTelemetryViewSet, basename='dms-iot-telemetry')
router.register(r'hazmat', DmsHazmatDeclarationViewSet, basename='dms-hazmat')
router.register(r'eld-logs', DmsEldLogViewSet, basename='dms-eld-logs')
router.register(r'carbon-ledger', DmsCarbonLedgerViewSet, basename='dms-carbon-ledger')
router.register(r'intake-items', DmsIntakeItemViewSet, basename='dms-intake-items')
router.register(r'hub-scans', DmsHubScanEventViewSet, basename='dms-hub-scans')
router.register(r'claims', DmsClaimViewSet, basename='dms-claims')
router.register(r'marketplace-bids', DmsMarketplaceBidViewSet, basename='dms-marketplace-bids')
router.register(r'role-scopes', DmsRoleScopeViewSet, basename='dms-role-scopes')
router.register(r'integrations', DmsIntegrationEndpointViewSet, basename='dms-integrations')
router.register(r'audit-logs', DmsAuditLogViewSet, basename='dms-audit-logs')
router.register(r'automation-runs', DmsAutomationRunLogViewSet, basename='dms-automation-runs')
router.register(r'notifications', DmsNotificationEventViewSet, basename='dms-notifications')
router.register(r'capacity-calendars', DmsCapacityCalendarViewSet, basename='dms-capacity-calendars')
router.register(r'reschedule-requests', DmsRescheduleRequestViewSet, basename='dms-reschedule-requests')
router.register(r'route-plan-refs', DmsRoutePlanRefViewSet, basename='dms-route-plan-refs')
router.register(r'sla-clocks', DmsSlaClockViewSet, basename='dms-sla-clocks')
router.register(r'rider-profiles', DmsRiderProfileViewSet, basename='dms-rider-profiles')
router.register(r'driver-payouts', DmsDriverPayoutViewSet, basename='dms-driver-payouts')
router.register(r'carrier-settlements', DmsCarrierSettlementViewSet, basename='dms-carrier-settlements')
router.register(r'integration-messages', DmsIntegrationMessageViewSet, basename='dms-integration-messages')

urlpatterns = [
    path('executive-metrics/', DmsExecutiveMetricsView.as_view(), name='dms-executive-metrics'),
    path('dashboard-summary/', DmsRoleDashboardSummaryView.as_view(), name='dms-dashboard-summary'),
    path('automation-policy/', DmsAutomationPolicyView.as_view(), name='dms-automation-policy'),
    path('automation/run/', DmsAutomationRunView.as_view(), name='dms-automation-run'),
    path('offline-sync/', DmsOfflineSyncView.as_view(), name='dms-offline-sync'),
    path('policy-execution/', DmsPolicyExecutionView.as_view(), name='dms-policy-execution'),
    path('rbac/matrix/', DmsRbacMatrixView.as_view(), name='dms-rbac-matrix'),
    path('reports/', DmsReportsView.as_view(), name='dms-reports'),
    path('public-track/<str:token>/', DmsPublicTrackView.as_view(), name='dms-public-track'),
    path('', include(router.urls)),
]

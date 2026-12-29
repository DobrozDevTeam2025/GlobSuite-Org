from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .fms_views import (
    FmsAuditLogViewSet, FmsCabotagePermitViewSet, FmsCarbonLedgerViewSet,
    FmsChargingSessionViewSet, FmsComplianceDocViewSet, FmsDashcamEventViewSet,
    FmsDefectViewSet, FmsDepotViewSet, FmsDriverViewSet, FmsEldLogViewSet,
    FmsExecutiveMetricsView, FmsFleetAlertViewSet, FmsFleetCostViewSet,
    FmsFuelTransactionViewSet, FmsGeofenceViewSet, FmsGpsPositionViewSet,
    FmsIncidentViewSet, FmsInspectionViewSet, FmsIntegrationEndpointViewSet,
    FmsLeaseContractViewSet, FmsOfflineInspectionSyncView, FmsReportsView,
    FmsRoleScopeViewSet, FmsTelematicsDeviceViewSet, FmsTollChargeViewSet,
    FmsTrailerTelemetryViewSet, FmsTrailerViewSet, FmsTripViewSet,
    FmsTyreAssetViewSet, FmsVehicleCategoryViewSet, FmsVehicleViewSet,
    FmsWorkOrderViewSet, FmsYardMovementViewSet, FmsRtiAssetViewSet,
    FmsTripReferenceViewSet, FmsVendorContractViewSet, FmsInsuranceClaimViewSet,
    FmsGeofenceEventViewSet, FmsIntegrationMessageViewSet, FmsRbacMatrixView,
)

router = DefaultRouter()
router.register('depots', FmsDepotViewSet, basename='fms-depot')
router.register('categories', FmsVehicleCategoryViewSet, basename='fms-category')
router.register('vehicles', FmsVehicleViewSet, basename='fms-vehicle')
router.register('trailers', FmsTrailerViewSet, basename='fms-trailer')
router.register('drivers', FmsDriverViewSet, basename='fms-driver')
router.register('trips', FmsTripViewSet, basename='fms-trip')
router.register('work-orders', FmsWorkOrderViewSet, basename='fms-work-order')
router.register('inspections', FmsInspectionViewSet, basename='fms-inspection')
router.register('defects', FmsDefectViewSet, basename='fms-defect')
router.register('fuel-transactions', FmsFuelTransactionViewSet, basename='fms-fuel')
router.register('charging-sessions', FmsChargingSessionViewSet, basename='fms-charge')
router.register('compliance-docs', FmsComplianceDocViewSet, basename='fms-compliance')
router.register('incidents', FmsIncidentViewSet, basename='fms-incident')
router.register('gps-positions', FmsGpsPositionViewSet, basename='fms-gps')
router.register('geofences', FmsGeofenceViewSet, basename='fms-geofence')
router.register('costs', FmsFleetCostViewSet, basename='fms-cost')

# Enterprise FMS Verticals & Administration Endpoints
router.register('telematics-devices', FmsTelematicsDeviceViewSet, basename='fms-telematics-device')
router.register('trailer-telemetry', FmsTrailerTelemetryViewSet, basename='fms-trailer-telemetry')
router.register('dashcam-events', FmsDashcamEventViewSet, basename='fms-dashcam-event')
router.register('cabotage-permits', FmsCabotagePermitViewSet, basename='fms-cabotage-permit')
router.register('eld-logs', FmsEldLogViewSet, basename='fms-eld-log')
router.register('tyre-assets', FmsTyreAssetViewSet, basename='fms-tyre-asset')
router.register('toll-charges', FmsTollChargeViewSet, basename='fms-toll-charge')
router.register('lease-contracts', FmsLeaseContractViewSet, basename='fms-lease-contract')
router.register('carbon-ledger', FmsCarbonLedgerViewSet, basename='fms-carbon-ledger')
router.register('yard-movements', FmsYardMovementViewSet, basename='fms-yard-movement')
router.register('role-scopes', FmsRoleScopeViewSet, basename='fms-role-scope')
router.register('integrations', FmsIntegrationEndpointViewSet, basename='fms-integration')
router.register('audit-logs', FmsAuditLogViewSet, basename='fms-audit-log')
router.register('alerts', FmsFleetAlertViewSet, basename='fms-alert')
router.register('rti-assets', FmsRtiAssetViewSet, basename='fms-rti-asset')
router.register('trip-references', FmsTripReferenceViewSet, basename='fms-trip-reference')
router.register('vendor-contracts', FmsVendorContractViewSet, basename='fms-vendor-contract')
router.register('insurance-claims', FmsInsuranceClaimViewSet, basename='fms-insurance-claim')
router.register('geofence-events', FmsGeofenceEventViewSet, basename='fms-geofence-event')
router.register('integration-messages', FmsIntegrationMessageViewSet, basename='fms-integration-message')

urlpatterns = [
    path('executive-metrics/', FmsExecutiveMetricsView.as_view(), name='fms-executive-metrics'),
    path('offline-inspections/sync/', FmsOfflineInspectionSyncView.as_view(), name='fms-offline-sync'),
    path('reports/', FmsReportsView.as_view(), name='fms-reports'),
    path('rbac/matrix/', FmsRbacMatrixView.as_view(), name='fms-rbac-matrix'),
    path('', include(router.urls)),
]

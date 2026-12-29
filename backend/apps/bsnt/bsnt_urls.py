"""
GlobSuite Batch & Serial Number Tracking System (bsnt)
URL Routing
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.bsnt.bsnt_views import (
    BsntProductTrackingPolicyViewSet,
    BsntBatchViewSet,
    BsntSerialNumberViewSet,
    BsntTraceabilityEventViewSet,
    BsntReservationAllocationViewSet,
    BsntInspectionViewSet,
    BsntCertificateViewSet,
    BsntRecallCaseViewSet,
    BsntReturnRepairViewSet,
    BsntApprovalRequestViewSet,
    BsntSensorConditionEventViewSet,
    BsntIdentifierExceptionViewSet,
    BsntReportViewSet,
)

router = DefaultRouter()
router.register(r'policies', BsntProductTrackingPolicyViewSet, basename='bsnt-policies')
router.register(r'batches', BsntBatchViewSet, basename='bsnt-batches')
router.register(r'serials', BsntSerialNumberViewSet, basename='bsnt-serials')
router.register(r'events', BsntTraceabilityEventViewSet, basename='bsnt-events')
router.register(r'allocations', BsntReservationAllocationViewSet, basename='bsnt-allocations')
router.register(r'inspections', BsntInspectionViewSet, basename='bsnt-inspections')
router.register(r'certificates', BsntCertificateViewSet, basename='bsnt-certificates')
router.register(r'recalls', BsntRecallCaseViewSet, basename='bsnt-recalls')
router.register(r'returns', BsntReturnRepairViewSet, basename='bsnt-returns')
router.register(r'approvals', BsntApprovalRequestViewSet, basename='bsnt-approvals')
router.register(r'sensors', BsntSensorConditionEventViewSet, basename='bsnt-sensors')
router.register(r'exceptions', BsntIdentifierExceptionViewSet, basename='bsnt-exceptions')
router.register(r'reports', BsntReportViewSet, basename='bsnt-reports')

urlpatterns = [
    path('', include(router.urls)),
]

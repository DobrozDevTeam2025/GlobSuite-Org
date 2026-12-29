from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.barqr.barqr_views import (
    BarqrSchemeViewSet,
    BarqrNumberingProfileViewSet,
    BarqrIdentifierViewSet,
    BarqrScanEventViewSet,
    BarqrLabelTemplateViewSet,
    BarqrPrintJobViewSet,
    BarqrHandlingUnitViewSet,
    BarqrExceptionCaseViewSet,
    BarqrDeviceViewSet,
    BarqrPublicVerificationViewSet
)

router = DefaultRouter()
router.register(r'schemes', BarqrSchemeViewSet, basename='barqr-scheme')
router.register(r'profiles', BarqrNumberingProfileViewSet, basename='barqr-profile')
router.register(r'identifiers', BarqrIdentifierViewSet, basename='barqr-identifier')
router.register(r'scans', BarqrScanEventViewSet, basename='barqr-scan')
router.register(r'templates', BarqrLabelTemplateViewSet, basename='barqr-template')
router.register(r'print-jobs', BarqrPrintJobViewSet, basename='barqr-print-job')
router.register(r'handling-units', BarqrHandlingUnitViewSet, basename='barqr-handling-unit')
router.register(r'exceptions', BarqrExceptionCaseViewSet, basename='barqr-exception')
router.register(r'devices', BarqrDeviceViewSet, basename='barqr-device')
router.register(r'verify', BarqrPublicVerificationViewSet, basename='barqr-verify')

urlpatterns = [
    path('', include(router.urls)),
]

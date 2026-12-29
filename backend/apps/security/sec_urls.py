from django.urls import include, path
from rest_framework.routers import DefaultRouter
from apps.security.sec_views import (
    SecApiActivityViewSet,
    SecBackupRecordViewSet,
    SecLoginHistoryViewSet,
    SecManagedFileViewSet,
    SecMfaManageView,
    SecOverviewView,
    SecPolicyConfigView,
    SecSignedFileDownloadView,
    SecUserAccessScopeViewSet,
    SecUserSessionViewSet,
    SecUserUnlockView,
)

router = DefaultRouter()
router.register(r'login-history', SecLoginHistoryViewSet, basename='sec-login-history')
router.register(r'sessions', SecUserSessionViewSet, basename='sec-sessions')
router.register(r'scopes', SecUserAccessScopeViewSet, basename='sec-scopes')
router.register(r'files', SecManagedFileViewSet, basename='sec-files')
router.register(r'backups', SecBackupRecordViewSet, basename='sec-backups')
router.register(r'api-activity', SecApiActivityViewSet, basename='sec-api-activity')

urlpatterns = [
    path('overview/', SecOverviewView.as_view(), name='sec-overview'),
    path('mfa/', SecMfaManageView.as_view(), name='sec-mfa'),
    path('config/', SecPolicyConfigView.as_view(), name='sec-config'),
    path('users/<int:user_id>/lock-state/', SecUserUnlockView.as_view(), name='sec-user-lock'),
    path('files/download/', SecSignedFileDownloadView.as_view(), name='sec-file-download'),
    path('', include(router.urls)),
]

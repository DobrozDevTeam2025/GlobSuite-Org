from django.urls import path
from .views import (
    LicenseListView, LicenseDetailView, LicenseGenerateView,
    LicenseRenewView, LicenseRevokeView, OnlineActivationView,
    OnlineValidationView, OnlineHeartbeatView, OfflineSignRequestView,
    OfflineVerifyView
)

urlpatterns = [
    path('', LicenseListView.as_view(), name='license_list'),
    path('<int:id>/', LicenseDetailView.as_view(), name='license_detail'),
    path('generate/', LicenseGenerateView.as_view(), name='license_generate'),
    path('<int:id>/renew/', LicenseRenewView.as_view(), name='license_renew'),
    path('<int:id>/revoke/', LicenseRevokeView.as_view(), name='license_revoke'),
    # Online Validation API
    path('validation/activate/', OnlineActivationView.as_view(), name='license_online_activate'),
    path('validation/validate/', OnlineValidationView.as_view(), name='license_online_validate'),
    path('validation/heartbeat/', OnlineHeartbeatView.as_view(), name='license_online_heartbeat'),
    # Offline Air-gapped API
    path('offline/sign-request/', OfflineSignRequestView.as_view(), name='license_offline_sign'),
    path('offline/verify/', OfflineVerifyView.as_view(), name='license_offline_verify'),
]


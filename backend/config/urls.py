from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import (
    SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
)

urlpatterns = [
    path('admin/', admin.site.urls),

    # OpenAPI Schema & Interactive Docs
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    # API v1 Namespaces
    path('api/v1/auth/', include('apps.accounts.urls')),
    path('api/v1/companies/', include('apps.companies.urls')),
    path('api/v1/distribution/', include('apps.companies.urls')),
    path('api/v1/products/', include('apps.products.urls')),
    path('api/v1/licenses/', include('apps.licenses.urls')),
    path('api/v1/license-validation/', include('apps.licenses.urls')),
    path('api/v1/subscriptions/', include('apps.subscriptions.urls')),
    path('api/v1/billing/', include('apps.billing.urls')),
    path('api/v1/pricing/', include('apps.billing.urls')),
    path('api/v1/commissions/', include('apps.billing.urls')),
    path('api/v1/organization/', include('apps.organization.urls')),
    path('api/v1/users/', include('apps.accounts.urls')),
    path('api/v1/roles/', include('apps.roles.urls')),
    path('api/v1/permissions/', include('apps.roles.urls')),
    path('api/v1/notifications/', include('apps.notifications.urls')),
    path('api/v1/audit-logs/', include('apps.audit_logs.urls')),
    path('api/v1/reports/', include('apps.reports.urls')),
    path('api/v1/tms/', include('apps.tms.tms_urls')),
    path('api/v1/lms/', include('apps.lms.lms_urls')),
    path('api/v1/scm/', include('apps.scm.scm_urls')),
    path('api/v1/oms/', include('apps.oms.oms_urls')),
    path('api/v1/wms/', include('apps.wms.wms_urls')),
    path('api/v1/dms/', include('apps.dms.dms_urls')),
    path('api/v1/fms/', include('apps.fms.fms_urls')),
    path('api/v1/freight/', include('apps.freight.freight_urls')),
    path('api/v1/fourpl/', include('apps.fourpl.fourpl_urls')),
    path('api/v1/aircargo/', include('apps.aircargo.aircargo_urls')),
    path('api/v1/prodmgmt/', include('apps.prodmgmt.prodmgmt_urls')),
    path('api/v1/cbm/', include('apps.cbm.cbm_urls')),
    path('api/v1/barqr/', include('apps.barqr.barqr_urls')),
    path('api/v1/bsnt/', include('apps.bsnt.bsnt_urls')),
    path('api/v1/boe/', include('apps.boe.boe_urls')),
    path('api/v1/security/', include('apps.security.sec_urls')),
]


from django.urls import path
from .views import (
    SuperAdminDashboardView, DistributorDashboardView, CustomerDashboardView
)

urlpatterns = [
    path('dashboard/super-admin/', SuperAdminDashboardView.as_view(), name='dashboard_super_admin'),
    path('dashboard/distributor/', DistributorDashboardView.as_view(), name='dashboard_distributor'),
    path('dashboard/customer/', CustomerDashboardView.as_view(), name='dashboard_customer'),
]


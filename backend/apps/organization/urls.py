from django.urls import path
from .views import (
    OrganizationLevelListCreateView, OrganizationUnitListCreateView,
    OrganizationHierarchyView, EmployeeListCreateView, EmployeeDetailView
)

urlpatterns = [
    path('levels/', OrganizationLevelListCreateView.as_view(), name='org_levels'),
    path('units/', OrganizationUnitListCreateView.as_view(), name='org_units'),
    path('hierarchy/', OrganizationHierarchyView.as_view(), name='org_hierarchy'),
    path('employees/', EmployeeListCreateView.as_view(), name='employee_list_create'),
    path('employees/<int:id>/', EmployeeDetailView.as_view(), name='employee_detail'),
]


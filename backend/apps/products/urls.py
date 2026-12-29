from django.urls import path
from .views import (
    ProductListView, ProductDetailView, ProductModuleListCreateView,
    ProductAllocationListView, ProductAllocateCreateView,
    AllProductModulesListView
)

urlpatterns = [
    path('', ProductListView.as_view(), name='product_list_create'),
    path('all-modules/', AllProductModulesListView.as_view(), name='all_modules_list'),
    path('<int:id>/', ProductDetailView.as_view(), name='product_detail'),
    path('<int:product_id>/modules/', ProductModuleListCreateView.as_view(), name='product_modules'),
    path('allocations/', ProductAllocationListView.as_view(), name='product_allocations_list'),
    path('allocate/', ProductAllocateCreateView.as_view(), name='product_allocate_create'),
]


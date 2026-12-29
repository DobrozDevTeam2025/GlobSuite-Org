from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .prodmgmt_views import (
    ProdmgmtCategoryViewSet,
    ProdmgmtLogicalGroupViewSet,
    ProdmgmtProductViewSet,
    ProdmgmtModuleViewSet,
    ProdmgmtAllocationViewSet,
)

router = DefaultRouter()
router.register(r'categories', ProdmgmtCategoryViewSet, basename='prodmgmt-category')
router.register(r'groups', ProdmgmtLogicalGroupViewSet, basename='prodmgmt-group')
router.register(r'products', ProdmgmtProductViewSet, basename='prodmgmt-product')
router.register(r'modules', ProdmgmtModuleViewSet, basename='prodmgmt-module')
router.register(r'allocations', ProdmgmtAllocationViewSet, basename='prodmgmt-allocation')

urlpatterns = [
    path('', include(router.urls)),
]

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.cbm.cbm_views import (
    CbmEnquiryViewSet,
    CbmQuotationViewSet,
    CbmBookingViewSet,
    CbmCargoLineViewSet,
    CbmCapacityHoldViewSet,
    CbmDocumentViewSet
)

router = DefaultRouter()
router.register(r'enquiries', CbmEnquiryViewSet, basename='cbm-enquiry')
router.register(r'quotations', CbmQuotationViewSet, basename='cbm-quotation')
router.register(r'bookings', CbmBookingViewSet, basename='cbm-booking')
router.register(r'cargo-lines', CbmCargoLineViewSet, basename='cbm-cargo-line')
router.register(r'capacity-holds', CbmCapacityHoldViewSet, basename='cbm-capacity-hold')
router.register(r'documents', CbmDocumentViewSet, basename='cbm-document')

urlpatterns = [
    path('', include(router.urls)),
]

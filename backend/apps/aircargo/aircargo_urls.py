from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .aircargo_views import (
    AircargoStationViewSet,
    AircargoPartnerViewSet,
    AircargoEnquiryViewSet,
    AircargoQuotationViewSet,
    AircargoBookingViewSet,
    AircargoCargoLineViewSet,
    AircargoFlightScheduleViewSet,
    AircargoCapacityAllotmentViewSet,
    AircargoMawbViewSet,
    AircargoHawbViewSet,
    AircargoWarehouseReceiptViewSet,
    AircargoScreeningViewSet,
    AircargoDangerousGoodsViewSet,
    AircargoUldViewSet,
    AircargoManifestViewSet,
    AircargoFlightEventViewSet,
    AircargoCustomsDeclarationViewSet,
    AircargoDeliveryPodViewSet,
    AircargoIrregularityViewSet,
    AircargoChargeLineViewSet,
    AircargoDocumentViewSet,
    AircargoExecutiveMetricsView,
)

router = DefaultRouter()
router.register(r'stations', AircargoStationViewSet, basename='aircargo-station')
router.register(r'partners', AircargoPartnerViewSet, basename='aircargo-partner')
router.register(r'enquiries', AircargoEnquiryViewSet, basename='aircargo-enquiry')
router.register(r'quotations', AircargoQuotationViewSet, basename='aircargo-quotation')
router.register(r'bookings', AircargoBookingViewSet, basename='aircargo-booking')
router.register(r'cargo-lines', AircargoCargoLineViewSet, basename='aircargo-cargo-line')
router.register(r'flight-schedules', AircargoFlightScheduleViewSet, basename='aircargo-flight-schedule')
router.register(r'capacity-allotments', AircargoCapacityAllotmentViewSet, basename='aircargo-capacity-allotment')
router.register(r'mawbs', AircargoMawbViewSet, basename='aircargo-mawb')
router.register(r'hawbs', AircargoHawbViewSet, basename='aircargo-hawb')
router.register(r'warehouse-receipts', AircargoWarehouseReceiptViewSet, basename='aircargo-warehouse-receipt')
router.register(r'screenings', AircargoScreeningViewSet, basename='aircargo-screening')
router.register(r'dangerous-goods', AircargoDangerousGoodsViewSet, basename='aircargo-dangerous-goods')
router.register(r'ulds', AircargoUldViewSet, basename='aircargo-uld')
router.register(r'manifests', AircargoManifestViewSet, basename='aircargo-manifest')
router.register(r'flight-events', AircargoFlightEventViewSet, basename='aircargo-flight-event')
router.register(r'customs-declarations', AircargoCustomsDeclarationViewSet, basename='aircargo-customs-declaration')
router.register(r'delivery-pods', AircargoDeliveryPodViewSet, basename='aircargo-delivery-pod')
router.register(r'irregularities', AircargoIrregularityViewSet, basename='aircargo-irregularity')
router.register(r'charge-lines', AircargoChargeLineViewSet, basename='aircargo-charge-line')
router.register(r'documents', AircargoDocumentViewSet, basename='aircargo-document')

urlpatterns = [
    path('metrics/executive/', AircargoExecutiveMetricsView.as_view(), name='aircargo-executive-metrics'),
    path('executive-metrics/', AircargoExecutiveMetricsView.as_view(), name='aircargo-executive-metrics-alias'),
    path('', include(router.urls)),
]

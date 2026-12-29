from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .tms_views import (
    TmsCustomerViewSet, TmsEnquiryViewSet, TmsQuotationViewSet,
    TmsBookingViewSet, TmsCarrierViewSet, TmsVehicleViewSet,
    TmsDriverViewSet, TmsShipmentViewSet, TmsCustomsDeclarationViewSet,
    TmsPodRecordViewSet, TmsCustomerInvoiceViewSet, TmsVendorBillViewSet,
    TmsShipmentProfitabilityViewSet, TmsPersonaDashboardView,
    TmsLocationViewSet, TmsRateAgreementViewSet, TmsCargoItemViewSet,
    TmsShipmentLegViewSet, TmsTransportDocumentViewSet, TmsHandoverEventViewSet,
    TmsExceptionViewSet, TmsLegChargeViewSet, TmsClaimViewSet,
    TmsIntegrationEventViewSet, TmsPortalView, TmsPermissionsMatrixView
)

router = DefaultRouter()
router.register(r'locations', TmsLocationViewSet, basename='tms-locations')
router.register(r'rate-agreements', TmsRateAgreementViewSet, basename='tms-rate-agreements')
router.register(r'customers', TmsCustomerViewSet, basename='tms-customers')
router.register(r'enquiries', TmsEnquiryViewSet, basename='tms-enquiries')
router.register(r'quotations', TmsQuotationViewSet, basename='tms-quotations')
router.register(r'bookings', TmsBookingViewSet, basename='tms-bookings')
router.register(r'carriers', TmsCarrierViewSet, basename='tms-carriers')
router.register(r'vehicles', TmsVehicleViewSet, basename='tms-vehicles')
router.register(r'drivers', TmsDriverViewSet, basename='tms-drivers')
router.register(r'shipments', TmsShipmentViewSet, basename='tms-shipments')
router.register(r'legs', TmsShipmentLegViewSet, basename='tms-legs')
router.register(r'cargo-items', TmsCargoItemViewSet, basename='tms-cargo-items')
router.register(r'documents', TmsTransportDocumentViewSet, basename='tms-documents')
router.register(r'handovers', TmsHandoverEventViewSet, basename='tms-handovers')
router.register(r'exceptions', TmsExceptionViewSet, basename='tms-exceptions')
router.register(r'leg-charges', TmsLegChargeViewSet, basename='tms-leg-charges')
router.register(r'claims', TmsClaimViewSet, basename='tms-claims')
router.register(r'integrations', TmsIntegrationEventViewSet, basename='tms-integrations')
router.register(r'customs', TmsCustomsDeclarationViewSet, basename='tms-customs')
router.register(r'pod', TmsPodRecordViewSet, basename='tms-pod')
router.register(r'invoices', TmsCustomerInvoiceViewSet, basename='tms-invoices')
router.register(r'vendor-bills', TmsVendorBillViewSet, basename='tms-vendor-bills')
router.register(r'profitability', TmsShipmentProfitabilityViewSet, basename='tms-profitability')

urlpatterns = [
    path('persona-dashboard/', TmsPersonaDashboardView.as_view(), name='tms-persona-dashboard'),
    path('portal-view/', TmsPortalView.as_view(), name='tms-portal-view'),
    path('permissions-matrix/', TmsPermissionsMatrixView.as_view(), name='tms-permissions-matrix'),
    path('', include(router.urls)),
]


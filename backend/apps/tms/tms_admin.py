from django.contrib import admin
from .tms_models import (
    TmsCustomer, TmsEnquiry, TmsQuotation, TmsQuotationItem, TmsBooking,
    TmsCarrier, TmsVehicle, TmsDriver, TmsShipment, TmsShipmentLeg,
    TmsTrip, TmsTrackingEvent, TmsStatusHistory, TmsCustomsDeclaration,
    TmsPodRecord, TmsCustomerInvoice, TmsVendorBill, TmsShipmentProfitability
)


@admin.register(TmsCustomer)
class TmsCustomerAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'contact_person', 'email', 'phone', 'is_active')
    search_fields = ('code', 'name')


@admin.register(TmsShipment)
class TmsShipmentAdmin(admin.ModelAdmin):
    list_display = ('shipment_number', 'customer', 'transport_mode', 'status', 'origin_hub', 'destination_hub', 'created_at')
    list_filter = ('status', 'transport_mode', 'priority')
    search_fields = ('shipment_number', 'waybill_number', 'customer__name')


admin.site.register(TmsEnquiry)
admin.site.register(TmsQuotation)
admin.site.register(TmsBooking)
admin.site.register(TmsCarrier)
admin.site.register(TmsVehicle)
admin.site.register(TmsDriver)
admin.site.register(TmsShipmentLeg)
admin.site.register(TmsTrip)
admin.site.register(TmsTrackingEvent)
admin.site.register(TmsStatusHistory)
admin.site.register(TmsCustomsDeclaration)
admin.site.register(TmsPodRecord)
admin.site.register(TmsCustomerInvoice)
admin.site.register(TmsVendorBill)
admin.site.register(TmsShipmentProfitability)


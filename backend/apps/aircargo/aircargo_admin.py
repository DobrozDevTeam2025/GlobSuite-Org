from django.contrib import admin
from .aircargo_models import (
    AircargoStation,
    AircargoPartner,
    AircargoEnquiry,
    AircargoQuotation,
    AircargoBooking,
    AircargoCargoLine,
    AircargoFlightSchedule,
    AircargoCapacityAllotment,
    AircargoMawb,
    AircargoHawb,
    AircargoWarehouseReceipt,
    AircargoScreening,
    AircargoDangerousGoods,
    AircargoUld,
    AircargoManifest,
    AircargoFlightEvent,
    AircargoCustomsDeclaration,
    AircargoDeliveryPod,
    AircargoIrregularity,
    AircargoChargeLine,
    AircargoDocument,
)

@admin.register(AircargoStation)
class AircargoStationAdmin(admin.ModelAdmin):
    list_display = ('iata_code', 'icao_code', 'name', 'city', 'country', 'is_hub', 'is_active')
    search_fields = ('iata_code', 'icao_code', 'name', 'city')
    list_filter = ('is_hub', 'is_active', 'country')

@admin.register(AircargoPartner)
class AircargoPartnerAdmin(admin.ModelAdmin):
    list_display = ('partner_code', 'company_name', 'partner_type', 'iata_airline_code', 'city', 'country', 'is_active')
    search_fields = ('partner_code', 'company_name', 'iata_airline_code')
    list_filter = ('partner_type', 'is_active', 'country')

@admin.register(AircargoBooking)
class AircargoBookingAdmin(admin.ModelAdmin):
    list_display = ('booking_reference', 'customer', 'airline', 'origin_station', 'destination_station', 'status', 'total_pieces', 'chargeable_weight_kg')
    search_fields = ('booking_reference', 'commodity_summary')
    list_filter = ('status', 'booking_type', 'service_level')

@admin.register(AircargoMawb)
class AircargoMawbAdmin(admin.ModelAdmin):
    list_display = ('mawb_number', 'airline', 'origin_station', 'destination_station', 'flight_number', 'pieces', 'chargeable_weight_kg', 'document_status')
    search_fields = ('mawb_number', 'flight_number')
    list_filter = ('document_status',)

@admin.register(AircargoUld)
class AircargoUldAdmin(admin.ModelAdmin):
    list_display = ('uld_number', 'uld_type', 'airline', 'station', 'build_up_status', 'current_gross_weight_kg')
    search_fields = ('uld_number',)
    list_filter = ('build_up_status', 'uld_type')

@admin.register(AircargoScreening)
class AircargoScreeningAdmin(admin.ModelAdmin):
    list_display = ('screening_reference', 'booking', 'screening_station', 'screening_method', 'screening_result', 'screened_at')
    list_filter = ('screening_result', 'screening_method')

@admin.register(AircargoDangerousGoods)
class AircargoDangerousGoodsAdmin(admin.ModelAdmin):
    list_display = ('declaration_reference', 'booking', 'un_number', 'proper_shipping_name', 'dg_class_division', 'review_status')
    list_filter = ('review_status', 'dg_class_division')

admin.site.register(AircargoEnquiry)
admin.site.register(AircargoQuotation)
admin.site.register(AircargoCargoLine)
admin.site.register(AircargoFlightSchedule)
admin.site.register(AircargoCapacityAllotment)
admin.site.register(AircargoHawb)
admin.site.register(AircargoWarehouseReceipt)
admin.site.register(AircargoManifest)
admin.site.register(AircargoFlightEvent)
admin.site.register(AircargoCustomsDeclaration)
admin.site.register(AircargoDeliveryPod)
admin.site.register(AircargoIrregularity)
admin.site.register(AircargoChargeLine)
admin.site.register(AircargoDocument)

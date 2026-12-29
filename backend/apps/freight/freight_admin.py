from django.contrib import admin
from .freight_models import (
    FreightPartner, FreightEnquiry, FreightQuotation, FreightQuotationLine,
    FreightRateCard, FreightTariffRate, FreightBooking, FreightMasterJob,
    FreightHouseShipment, FreightCargoLine, FreightContainer, FreightTransportLeg,
    FreightOceanShipment, FreightAirShipment, FreightRoadRailShipment,
    FreightCustomsDeclaration, FreightDocument, FreightMilestone,
    FreightException, FreightChargeCode, FreightJobCost, FreightInvoice, FreightClaim
)


@admin.register(FreightPartner)
class FreightPartnerAdmin(admin.ModelAdmin):
    list_display = ('partner_code', 'company_name', 'partner_type', 'country', 'city', 'is_active')
    search_fields = ('partner_code', 'company_name', 'country')
    list_filter = ('partner_type', 'country', 'is_active')


@admin.register(FreightMasterJob)
class FreightMasterJobAdmin(admin.ModelAdmin):
    list_display = ('job_number', 'master_document_number', 'mode', 'direction', 'origin_port', 'destination_port', 'status', 'total_actual_revenue')
    search_fields = ('job_number', 'master_document_number', 'origin_port', 'destination_port')
    list_filter = ('mode', 'direction', 'status')


@admin.register(FreightEnquiry)
class FreightEnquiryAdmin(admin.ModelAdmin):
    list_display = ('enquiry_number', 'customer', 'mode', 'origin_port', 'destination_port', 'status')
    list_filter = ('mode', 'status')


@admin.register(FreightQuotation)
class FreightQuotationAdmin(admin.ModelAdmin):
    list_display = ('quote_number', 'customer', 'total_buy_amount', 'total_sell_amount', 'margin_percent', 'status')
    list_filter = ('status', 'currency')


@admin.register(FreightBooking)
class FreightBookingAdmin(admin.ModelAdmin):
    list_display = ('booking_number', 'customer', 'carrier', 'carrier_booking_reference', 'status')
    list_filter = ('status', 'mode')


@admin.register(FreightHouseShipment)
class FreightHouseShipmentAdmin(admin.ModelAdmin):
    list_display = ('house_number', 'house_document_number', 'shipper', 'consignee', 'status')


@admin.register(FreightContainer)
class FreightContainerAdmin(admin.ModelAdmin):
    list_display = ('container_number', 'container_type', 'seal_number', 'vgm_weight_kg', 'status')


@admin.register(FreightCustomsDeclaration)
class FreightCustomsDeclarationAdmin(admin.ModelAdmin):
    list_display = ('declaration_number', 'declaration_type', 'customs_office', 'hs_code', 'status')


@admin.register(FreightDocument)
class FreightDocumentAdmin(admin.ModelAdmin):
    list_display = ('document_code', 'document_type', 'document_title', 'status', 'is_e_signed')


@admin.register(FreightMilestone)
class FreightMilestoneAdmin(admin.ModelAdmin):
    list_display = ('milestone_code', 'milestone_name', 'location_name', 'is_completed', 'planned_at')


@admin.register(FreightInvoice)
class FreightInvoiceAdmin(admin.ModelAdmin):
    list_display = ('invoice_number', 'partner', 'invoice_type', 'total_amount', 'currency', 'status')

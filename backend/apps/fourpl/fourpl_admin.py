from django.contrib import admin
from .fourpl_models import (
    FourplPartner,
    FourplShipment,
    FourplCargoItem,
    FourplOrchestrationPlan,
    FourplShipmentLeg,
    FourplProviderAllocation,
    FourplControlTowerEvent,
    FourplProviderScorecard,
    FourplProcurementRfq,
    FourplProcurementBid,
    FourplMilestone,
    FourplException,
    FourplCustomsCase,
    FourplDocument,
    FourplWarehouseOrder,
    FourplInventorySnapshot,
    FourplTransportOrder,
    FourplDeliveryPod,
    FourplInvoice,
    FourplCostSettlement,
    FourplClaim,
    FourplServiceTicket,
)

@admin.register(FourplPartner)
class FourplPartnerAdmin(admin.ModelAdmin):
    list_display = ('partner_code', 'company_name', 'partner_type', 'country', 'city', 'is_active')
    search_fields = ('partner_code', 'company_name')
    list_filter = ('partner_type', 'is_active', 'country')

@admin.register(FourplShipment)
class FourplShipmentAdmin(admin.ModelAdmin):
    list_display = ('shipment_number', 'service_type', 'customer', 'mode', 'status', 'is_at_risk')
    search_fields = ('shipment_number', 'origin_location', 'destination_location')
    list_filter = ('service_type', 'status', 'mode', 'is_at_risk')

@admin.register(FourplProviderScorecard)
class FourplProviderScorecardAdmin(admin.ModelAdmin):
    list_display = ('provider', 'sla_compliance_score', 'overall_grade', 'on_time_pickup_pct', 'carbon_rating')

@admin.register(FourplControlTowerEvent)
class FourplControlTowerEventAdmin(admin.ModelAdmin):
    list_display = ('shipment', 'event_type', 'severity', 'location', 'recorded_at')
    list_filter = ('severity', 'event_type')

admin.site.register(FourplCargoItem)
admin.site.register(FourplOrchestrationPlan)
admin.site.register(FourplShipmentLeg)
admin.site.register(FourplProviderAllocation)
admin.site.register(FourplProcurementRfq)
admin.site.register(FourplProcurementBid)
admin.site.register(FourplMilestone)
admin.site.register(FourplException)
admin.site.register(FourplCustomsCase)
admin.site.register(FourplDocument)
admin.site.register(FourplWarehouseOrder)
admin.site.register(FourplInventorySnapshot)
admin.site.register(FourplTransportOrder)
admin.site.register(FourplDeliveryPod)
admin.site.register(FourplInvoice)
admin.site.register(FourplCostSettlement)
admin.site.register(FourplClaim)
admin.site.register(FourplServiceTicket)

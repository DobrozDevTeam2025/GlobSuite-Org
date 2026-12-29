from django.contrib import admin
from .fms_models import (
    FmsDepot, FmsVehicleCategory, FmsVehicle, FmsTrailer,
    FmsDriver, FmsDriverQualification, FmsVehicleAssignment,
    FmsTrip, FmsTelematicsDevice, FmsGpsPosition, FmsGeofence,
    FmsMaintenancePlan, FmsWorkOrder, FmsInspection, FmsDefect,
    FmsFuelTransaction, FmsChargingSession, FmsComplianceDoc,
    FmsIncident, FmsFleetCost
)

@admin.register(FmsVehicle)
class FmsVehicleAdmin(admin.ModelAdmin):
    list_display = ('fleet_number', 'plate_number', 'make', 'model', 'status', 'is_grounded', 'current_odometer_km')
    search_fields = ('fleet_number', 'plate_number', 'vin')
    list_filter = ('status', 'is_grounded', 'fuel_type', 'depot')

@admin.register(FmsDriver)
class FmsDriverAdmin(admin.ModelAdmin):
    list_display = ('driver_code', 'full_name', 'licence_class', 'duty_status', 'licence_expiry_date', 'safety_score')
    search_fields = ('driver_code', 'full_name', 'licence_number')
    list_filter = ('duty_status', 'licence_class', 'is_blocked')

@admin.register(FmsTrip)
class FmsTripAdmin(admin.ModelAdmin):
    list_display = ('trip_number', 'vehicle', 'driver', 'origin_city', 'destination_city', 'status')
    list_filter = ('status',)

admin.site.register(FmsDepot)
admin.site.register(FmsVehicleCategory)
admin.site.register(FmsTrailer)
admin.site.register(FmsDriverQualification)
admin.site.register(FmsVehicleAssignment)
admin.site.register(FmsTelematicsDevice)
admin.site.register(FmsGpsPosition)
admin.site.register(FmsGeofence)
admin.site.register(FmsMaintenancePlan)
admin.site.register(FmsWorkOrder)
admin.site.register(FmsInspection)
admin.site.register(FmsDefect)
admin.site.register(FmsFuelTransaction)
admin.site.register(FmsChargingSession)
admin.site.register(FmsComplianceDoc)
admin.site.register(FmsIncident)
admin.site.register(FmsFleetCost)

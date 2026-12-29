from django.contrib import admin
from apps.dms.dms_models import (
    DmsHub, DmsDeliveryZone, DmsServiceCatalogue, DmsDeliverySlot,
    DmsDriver, DmsCarrierPartner, DmsRouteWave, DmsDeliveryJob,
    DmsDeliveryStop, DmsDeliveryPackage, DmsManifest, DmsTrackingEvent,
    DmsPodRecord, DmsDeliveryAttempt, DmsExceptionCase, DmsReturn,
    DmsCodCollection, DmsCharge
)

@admin.register(DmsHub)
class DmsHubAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'hub_type', 'city', 'country', 'is_active')
    search_fields = ('code', 'name', 'city')

@admin.register(DmsDeliveryJob)
class DmsDeliveryJobAdmin(admin.ModelAdmin):
    list_display = ('job_number', 'order_reference', 'consignee_name', 'city', 'service', 'status', 'promised_window_end')
    list_filter = ('status', 'priority', 'is_cod')
    search_fields = ('job_number', 'order_reference', 'consignee_name', 'postal_code')

@admin.register(DmsDriver)
class DmsDriverAdmin(admin.ModelAdmin):
    list_display = ('driver_code', 'name', 'phone', 'vehicle_type', 'status', 'is_active')
    list_filter = ('status', 'vehicle_type')

@admin.register(DmsPodRecord)
class DmsPodRecordAdmin(admin.ModelAdmin):
    list_display = ('pod_number', 'job', 'recipient_name', 'relationship', 'verification_status', 'captured_at')
    list_filter = ('verification_status', 'relationship')

@admin.register(DmsExceptionCase)
class DmsExceptionCaseAdmin(admin.ModelAdmin):
    list_display = ('case_number', 'job', 'exception_type', 'severity', 'status', 'assigned_owner')
    list_filter = ('severity', 'status', 'exception_type')

@admin.register(DmsCodCollection)
class DmsCodCollectionAdmin(admin.ModelAdmin):
    list_display = ('collection_number', 'job', 'driver', 'amount_due', 'amount_collected', 'status')
    list_filter = ('status', 'payment_method')

@admin.register(DmsRouteWave)
class DmsRouteWaveAdmin(admin.ModelAdmin):
    list_display = ('wave_number', 'hub', 'wave_date', 'driver', 'total_stops', 'total_packages', 'status')
    list_filter = ('status', 'shift')


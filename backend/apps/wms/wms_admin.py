from django.contrib import admin
from .wms_models import (
    WmsWarehouse, WmsZone, WmsBin, WmsItem, WmsLpn,
    WmsInventoryBalance, WmsInventoryLedger, WmsDock,
    WmsAsn, WmsAsnLine, WmsReceipt, WmsReceiptLine,
    WmsOrder, WmsOrderLine, WmsWave, WmsTask,
    WmsCountPlan, WmsCountLine, WmsInventoryHold,
    WmsRma, WmsGateVisit, WmsBillingActivity
)

@admin.register(WmsWarehouse)
class WmsWarehouseAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'warehouse_type', 'city', 'country', 'is_bonded', 'is_active')
    search_fields = ('code', 'name')

@admin.register(WmsItem)
class WmsItemAdmin(admin.ModelAdmin):
    list_display = ('sku_code', 'name', 'barcode_gtin', 'category', 'uom', 'storage_class')
    search_fields = ('sku_code', 'name', 'barcode_gtin')

@admin.register(WmsInventoryBalance)
class WmsInventoryBalanceAdmin(admin.ModelAdmin):
    list_display = ('warehouse', 'item', 'bin', 'quantity_on_hand', 'quantity_available', 'stock_status')
    list_filter = ('stock_status', 'warehouse')

admin.site.register(WmsZone)
admin.site.register(WmsBin)
admin.site.register(WmsLpn)
admin.site.register(WmsInventoryLedger)
admin.site.register(WmsDock)
admin.site.register(WmsAsn)
admin.site.register(WmsAsnLine)
admin.site.register(WmsReceipt)
admin.site.register(WmsReceiptLine)
admin.site.register(WmsOrder)
admin.site.register(WmsOrderLine)
admin.site.register(WmsWave)
admin.site.register(WmsTask)
admin.site.register(WmsCountPlan)
admin.site.register(WmsCountLine)
admin.site.register(WmsInventoryHold)
admin.site.register(WmsRma)
admin.site.register(WmsGateVisit)
admin.site.register(WmsBillingActivity)


from rest_framework import serializers
from .wms_models import (
    WmsWarehouse, WmsZone, WmsBin, WmsItem, WmsLpn,
    WmsInventoryBalance, WmsInventoryLedger, WmsDock,
    WmsAsn, WmsAsnLine, WmsReceipt, WmsReceiptLine,
    WmsOrder, WmsOrderLine, WmsWave, WmsTask,
    WmsCountPlan, WmsCountLine, WmsInventoryHold,
    WmsRma, WmsGateVisit, WmsBillingActivity,
    WmsClientPartner, WmsEquipment, WmsLabourShift, WmsRateCard,
    WmsTransferOrder, WmsStockAdjustment, WmsQualityInspection,
    WmsDocumentRecord, WmsNotification, WmsIntegrationEvent, WmsAuditLog,
)


class WmsWarehouseSerializer(serializers.ModelSerializer):
    class Meta:
        model = WmsWarehouse
        fields = '__all__'


class WmsZoneSerializer(serializers.ModelSerializer):
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)

    class Meta:
        model = WmsZone
        fields = '__all__'


class WmsBinSerializer(serializers.ModelSerializer):
    zone_code = serializers.CharField(source='zone.code', read_only=True)
    warehouse_code = serializers.CharField(source='warehouse.code', read_only=True)

    class Meta:
        model = WmsBin
        fields = '__all__'


class WmsItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = WmsItem
        fields = '__all__'


class WmsLpnSerializer(serializers.ModelSerializer):
    bin_code = serializers.CharField(source='current_bin.bin_code', read_only=True)

    class Meta:
        model = WmsLpn
        fields = '__all__'


class WmsInventoryBalanceSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    item_name = serializers.CharField(source='item.name', read_only=True)
    bin_code = serializers.CharField(source='bin.bin_code', read_only=True)
    zone_code = serializers.CharField(source='zone.code', read_only=True)
    lpn_code = serializers.CharField(source='lpn.lpn_code', read_only=True)

    class Meta:
        model = WmsInventoryBalance
        fields = '__all__'


class WmsInventoryLedgerSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    source_bin_code = serializers.CharField(source='bin_source.bin_code', read_only=True)
    dest_bin_code = serializers.CharField(source='bin_destination.bin_code', read_only=True)
    operator_name = serializers.CharField(source='operator.get_full_name', read_only=True)

    class Meta:
        model = WmsInventoryLedger
        fields = '__all__'


class WmsDockSerializer(serializers.ModelSerializer):
    warehouse_code = serializers.CharField(source='warehouse.code', read_only=True)

    class Meta:
        model = WmsDock
        fields = '__all__'


class WmsAsnLineSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    item_name = serializers.CharField(source='item.name', read_only=True)

    class Meta:
        model = WmsAsnLine
        fields = '__all__'


class WmsAsnSerializer(serializers.ModelSerializer):
    lines = WmsAsnLineSerializer(many=True, read_only=True)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    dock_number = serializers.CharField(source='assigned_dock.dock_number', read_only=True)

    class Meta:
        model = WmsAsn
        fields = '__all__'


class WmsReceiptLineSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    item_name = serializers.CharField(source='item.name', read_only=True)
    destination_bin_code = serializers.CharField(source='destination_bin.bin_code', read_only=True)

    class Meta:
        model = WmsReceiptLine
        fields = '__all__'


class WmsReceiptSerializer(serializers.ModelSerializer):
    lines = WmsReceiptLineSerializer(many=True, read_only=True)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    dock_number = serializers.CharField(source='dock.dock_number', read_only=True)
    received_by_name = serializers.CharField(source='received_by.get_full_name', read_only=True)

    class Meta:
        model = WmsReceipt
        fields = '__all__'


class WmsOrderLineSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    item_name = serializers.CharField(source='item.name', read_only=True)

    class Meta:
        model = WmsOrderLine
        fields = '__all__'


class WmsOrderSerializer(serializers.ModelSerializer):
    lines = WmsOrderLineSerializer(many=True, read_only=True)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)

    class Meta:
        model = WmsOrder
        fields = '__all__'


class WmsWaveSerializer(serializers.ModelSerializer):
    warehouse_code = serializers.CharField(source='warehouse.code', read_only=True)

    class Meta:
        model = WmsWave
        fields = '__all__'


class WmsTaskSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    item_name = serializers.CharField(source='item.name', read_only=True)
    source_bin_code = serializers.CharField(source='source_bin.bin_code', read_only=True)
    dest_bin_code = serializers.CharField(source='dest_bin.bin_code', read_only=True)
    assigned_username = serializers.CharField(source='assigned_user.get_full_name', read_only=True)

    class Meta:
        model = WmsTask
        fields = '__all__'


class WmsCountLineSerializer(serializers.ModelSerializer):
    bin_code = serializers.CharField(source='bin.bin_code', read_only=True)
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    item_name = serializers.CharField(source='item.name', read_only=True)

    class Meta:
        model = WmsCountLine
        fields = '__all__'


class WmsCountPlanSerializer(serializers.ModelSerializer):
    lines = WmsCountLineSerializer(many=True, read_only=True)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    assigned_to = serializers.CharField(source='assigned_user.get_full_name', read_only=True)

    class Meta:
        model = WmsCountPlan
        fields = '__all__'


class WmsInventoryHoldSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    bin_code = serializers.CharField(source='bin.bin_code', read_only=True)

    class Meta:
        model = WmsInventoryHold
        fields = '__all__'


class WmsRmaSerializer(serializers.ModelSerializer):
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    item_name = serializers.CharField(source='item.name', read_only=True)

    class Meta:
        model = WmsRma
        fields = '__all__'


class WmsGateVisitSerializer(serializers.ModelSerializer):
    dock_number = serializers.CharField(source='dock.dock_number', read_only=True)

    class Meta:
        model = WmsGateVisit
        fields = '__all__'


class WmsBillingActivitySerializer(serializers.ModelSerializer):
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)

    class Meta:
        model = WmsBillingActivity
        fields = '__all__'


class WmsClientPartnerSerializer(serializers.ModelSerializer):
    class Meta:
        model = WmsClientPartner
        fields = '__all__'


class WmsEquipmentSerializer(serializers.ModelSerializer):
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)
    operator_name = serializers.CharField(source='assigned_operator.get_full_name', read_only=True)

    class Meta:
        model = WmsEquipment
        fields = '__all__'


class WmsLabourShiftSerializer(serializers.ModelSerializer):
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)

    class Meta:
        model = WmsLabourShift
        fields = '__all__'


class WmsRateCardSerializer(serializers.ModelSerializer):
    class Meta:
        model = WmsRateCard
        fields = '__all__'


class WmsTransferOrderSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    from_bin_code = serializers.CharField(source='from_bin.bin_code', read_only=True)
    to_bin_code = serializers.CharField(source='to_bin.bin_code', read_only=True)

    class Meta:
        model = WmsTransferOrder
        fields = '__all__'


class WmsStockAdjustmentSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    bin_code = serializers.CharField(source='bin.bin_code', read_only=True)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)

    class Meta:
        model = WmsStockAdjustment
        fields = '__all__'


class WmsQualityInspectionSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='item.sku_code', read_only=True)
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)

    class Meta:
        model = WmsQualityInspection
        fields = '__all__'


class WmsDocumentRecordSerializer(serializers.ModelSerializer):
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)

    class Meta:
        model = WmsDocumentRecord
        fields = '__all__'


class WmsNotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = WmsNotification
        fields = '__all__'


class WmsIntegrationEventSerializer(serializers.ModelSerializer):
    warehouse_name = serializers.CharField(source='warehouse.name', read_only=True)

    class Meta:
        model = WmsIntegrationEvent
        fields = '__all__'


class WmsAuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.CharField(source='actor.email', read_only=True)

    class Meta:
        model = WmsAuditLog
        fields = '__all__'


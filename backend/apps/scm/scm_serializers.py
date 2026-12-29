from rest_framework import serializers
from .scm_models import (
    ScmBusinessUnit, ScmPlant, ScmSupplier, ScmSupplierSite, ScmCustomer, ScmProductSku,
    ScmSopCycle, ScmForecast, ScmForecastVersion, ScmDemandPlan, ScmSupplyPlan, ScmScenario,
    ScmRequisition, ScmRfq, ScmBid, ScmSourcingAward, ScmContract, ScmPurchaseOrder, ScmPoLine,
    ScmSupplierScorecard, ScmRiskAssessment, ScmInventoryPolicy, ScmReplenishment,
    ScmProductionRef, ScmCustomerOrder, ScmAtpResult, ScmShipmentRef,
    ScmQualityResult, ScmTradeComplianceRef, ScmLandedCost, ScmInvoiceReference,
    ScmEmissionsRecord, ScmIntegrationEvent, ScmAuditLog,
)


class ScmBusinessUnitSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScmBusinessUnit
        fields = '__all__'


class ScmPlantSerializer(serializers.ModelSerializer):
    warehouse_code = serializers.CharField(source='linked_wms_warehouse.code', read_only=True)

    class Meta:
        model = ScmPlant
        fields = '__all__'


class ScmSupplierSiteSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScmSupplierSite
        fields = '__all__'


class ScmSupplierSerializer(serializers.ModelSerializer):
    sites = ScmSupplierSiteSerializer(many=True, read_only=True)

    class Meta:
        model = ScmSupplier
        fields = '__all__'


class ScmCustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScmCustomer
        fields = '__all__'


class ScmProductSkuSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='preferred_supplier.name', read_only=True)

    class Meta:
        model = ScmProductSku
        fields = '__all__'


class ScmForecastVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScmForecastVersion
        fields = '__all__'


class ScmForecastSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='sku.sku_code', read_only=True)
    sku_name = serializers.CharField(source='sku.name', read_only=True)
    versions = ScmForecastVersionSerializer(many=True, read_only=True)

    class Meta:
        model = ScmForecast
        fields = '__all__'


class ScmSopCycleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScmSopCycle
        fields = '__all__'


class ScmScenarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScmScenario
        fields = '__all__'


class ScmSupplyPlanSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='sku.sku_code', read_only=True)
    plant_code = serializers.CharField(source='plant.code', read_only=True)

    class Meta:
        model = ScmSupplyPlan
        fields = '__all__'


class ScmRequisitionSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='sku.sku_code', read_only=True)
    plant_code = serializers.CharField(source='plant.code', read_only=True)

    class Meta:
        model = ScmRequisition
        fields = '__all__'


class ScmBidSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)

    class Meta:
        model = ScmBid
        fields = '__all__'


class ScmRfqSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='sku.sku_code', read_only=True)
    bids = ScmBidSerializer(many=True, read_only=True)

    class Meta:
        model = ScmRfq
        fields = '__all__'


class ScmSourcingAwardSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)
    rfq_number = serializers.CharField(source='rfq.rfq_number', read_only=True)

    class Meta:
        model = ScmSourcingAward
        fields = '__all__'


class ScmContractSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)

    class Meta:
        model = ScmContract
        fields = '__all__'


class ScmPoLineSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='sku.sku_code', read_only=True)

    class Meta:
        model = ScmPoLine
        fields = '__all__'


class ScmPurchaseOrderSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)
    plant_code = serializers.CharField(source='plant.code', read_only=True)
    lines = ScmPoLineSerializer(many=True, read_only=True)

    class Meta:
        model = ScmPurchaseOrder
        fields = '__all__'


class ScmSupplierScorecardSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)

    class Meta:
        model = ScmSupplierScorecard
        fields = '__all__'


class ScmRiskAssessmentSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)

    class Meta:
        model = ScmRiskAssessment
        fields = '__all__'


class ScmInventoryPolicySerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='sku.sku_code', read_only=True)
    plant_code = serializers.CharField(source='plant.code', read_only=True)

    class Meta:
        model = ScmInventoryPolicy
        fields = '__all__'


class ScmReplenishmentSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='sku.sku_code', read_only=True)
    plant_code = serializers.CharField(source='plant.code', read_only=True)

    class Meta:
        model = ScmReplenishment
        fields = '__all__'


class ScmProductionRefSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='sku.sku_code', read_only=True)
    plant_code = serializers.CharField(source='plant.code', read_only=True)

    class Meta:
        model = ScmProductionRef
        fields = '__all__'


class ScmCustomerOrderSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.name', read_only=True)
    sku_code = serializers.CharField(source='sku.sku_code', read_only=True)
    plant_code = serializers.CharField(source='plant.code', read_only=True)

    class Meta:
        model = ScmCustomerOrder
        fields = '__all__'


class ScmAtpResultSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='customer_order.order_number', read_only=True)

    class Meta:
        model = ScmAtpResult
        fields = '__all__'


class ScmShipmentRefSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScmShipmentRef
        fields = '__all__'


class ScmQualityResultSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='sku.sku_code', read_only=True)
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)

    class Meta:
        model = ScmQualityResult
        fields = '__all__'


class ScmTradeComplianceRefSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScmTradeComplianceRef
        fields = '__all__'


class ScmLandedCostSerializer(serializers.ModelSerializer):
    po_number = serializers.CharField(source='purchase_order.po_number', read_only=True)

    class Meta:
        model = ScmLandedCost
        fields = '__all__'


class ScmInvoiceReferenceSerializer(serializers.ModelSerializer):
    po_number = serializers.CharField(source='purchase_order.po_number', read_only=True)

    class Meta:
        model = ScmInvoiceReference
        fields = '__all__'


class ScmEmissionsRecordSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)

    class Meta:
        model = ScmEmissionsRecord
        fields = '__all__'


class ScmIntegrationEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScmIntegrationEvent
        fields = '__all__'


class ScmAuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.CharField(source='actor.email', read_only=True)

    class Meta:
        model = ScmAuditLog
        fields = '__all__'

from rest_framework import serializers
from .oms_models import (
    OmsLegalEntity, OmsBranch, OmsCustomer, OmsAddress, OmsSupplier,
    OmsProduct, OmsFxRate, OmsSalesOrder, OmsSalesOrderLine,
    OmsOrderRevision, OmsOrderStatusHistory, OmsOrderApproval,
    OmsAtpResult, OmsAllocation, OmsBackorder, OmsFulfilmentRequest,
    OmsFreightRequest, OmsTrackingEvent, OmsComplianceHold, OmsTradeDocument,
    OmsReturnAuthorisation, OmsExceptionCase, OmsInvoiceRequest,
    OmsIntegrationMessage, OmsAuditEvent,
)


class OmsLegalEntitySerializer(serializers.ModelSerializer):
    class Meta:
        model = OmsLegalEntity
        fields = '__all__'


class OmsBranchSerializer(serializers.ModelSerializer):
    warehouse_code = serializers.CharField(source='default_warehouse.code', read_only=True)

    class Meta:
        model = OmsBranch
        fields = '__all__'


class OmsAddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = OmsAddress
        fields = '__all__'


class OmsCustomerSerializer(serializers.ModelSerializer):
    addresses = OmsAddressSerializer(many=True, read_only=True)

    class Meta:
        model = OmsCustomer
        fields = '__all__'


class OmsSupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = OmsSupplier
        fields = '__all__'


class OmsProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = OmsProduct
        fields = '__all__'


class OmsFxRateSerializer(serializers.ModelSerializer):
    class Meta:
        model = OmsFxRate
        fields = '__all__'


class OmsSalesOrderLineSerializer(serializers.ModelSerializer):
    sku_code = serializers.CharField(source='product.sku_code', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = OmsSalesOrderLine
        fields = '__all__'


class OmsOrderRevisionSerializer(serializers.ModelSerializer):
    class Meta:
        model = OmsOrderRevision
        fields = '__all__'


class OmsOrderStatusHistorySerializer(serializers.ModelSerializer):
    actor_email = serializers.CharField(source='actor.email', read_only=True)

    class Meta:
        model = OmsOrderStatusHistory
        fields = '__all__'


class OmsOrderApprovalSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = OmsOrderApproval
        fields = '__all__'


class OmsSalesOrderSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.name', read_only=True)
    legal_entity_code = serializers.CharField(source='legal_entity.code', read_only=True)
    branch_code = serializers.CharField(source='branch.code', read_only=True)
    lines = OmsSalesOrderLineSerializer(many=True, read_only=True)
    revisions = OmsOrderRevisionSerializer(many=True, read_only=True)
    status_history = OmsOrderStatusHistorySerializer(many=True, read_only=True)
    approvals = OmsOrderApprovalSerializer(many=True, read_only=True)

    class Meta:
        model = OmsSalesOrder
        fields = '__all__'


class OmsAtpResultSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = OmsAtpResult
        fields = '__all__'


class OmsAllocationSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    sku_code = serializers.CharField(source='line.product.sku_code', read_only=True)
    warehouse_code = serializers.CharField(source='wms_warehouse.code', read_only=True)

    class Meta:
        model = OmsAllocation
        fields = '__all__'


class OmsBackorderSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    sku_code = serializers.CharField(source='line.product.sku_code', read_only=True)

    class Meta:
        model = OmsBackorder
        fields = '__all__'


class OmsFulfilmentRequestSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    wms_order_number = serializers.CharField(source='wms_order.order_number', read_only=True)

    class Meta:
        model = OmsFulfilmentRequest
        fields = '__all__'


class OmsFreightRequestSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = OmsFreightRequest
        fields = '__all__'


class OmsTrackingEventSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = OmsTrackingEvent
        fields = '__all__'


class OmsComplianceHoldSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = OmsComplianceHold
        fields = '__all__'


class OmsTradeDocumentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = OmsTradeDocument
        fields = '__all__'


class OmsReturnAuthorisationSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = OmsReturnAuthorisation
        fields = '__all__'


class OmsExceptionCaseSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = OmsExceptionCase
        fields = '__all__'


class OmsInvoiceRequestSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = OmsInvoiceRequest
        fields = '__all__'


class OmsIntegrationMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = OmsIntegrationMessage
        fields = '__all__'


class OmsAuditEventSerializer(serializers.ModelSerializer):
    actor_email = serializers.CharField(source='actor.email', read_only=True)

    class Meta:
        model = OmsAuditEvent
        fields = '__all__'

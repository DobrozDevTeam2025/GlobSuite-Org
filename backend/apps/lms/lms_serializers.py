from rest_framework import serializers
from .lms_models import (
    LmsBranch, LmsLocation, LmsService, LmsLane, LmsFxRate,
    LmsCustomer, LmsPartner, LmsOrder, LmsOrderLine, LmsOrderParty, LmsCargoItem,
    LmsPlan, LmsRouteOption, LmsTransportLeg, LmsCapacityRequest,
    LmsFreightJobRef, LmsTmsTripRef, LmsWmsActivityRef,
    LmsCustomsReference, LmsMilestone, LmsTrackingEvent, LmsStatusHistory,
    LmsDocument, LmsException, LmsCostAccrual, LmsInvoiceReference,
    LmsClaim, LmsSustainabilityRecord, LmsIntegrationEvent, LmsAuditLog,
)


class LmsBranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = LmsBranch
        fields = '__all__'


class LmsLocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = LmsLocation
        fields = '__all__'


class LmsServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = LmsService
        fields = '__all__'


class LmsLaneSerializer(serializers.ModelSerializer):
    origin_code = serializers.CharField(source='origin_location.unlocode', read_only=True)
    destination_code = serializers.CharField(source='destination_location.unlocode', read_only=True)

    class Meta:
        model = LmsLane
        fields = '__all__'


class LmsFxRateSerializer(serializers.ModelSerializer):
    class Meta:
        model = LmsFxRate
        fields = '__all__'


class LmsCustomerSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source='branch.name', read_only=True)

    class Meta:
        model = LmsCustomer
        fields = '__all__'


class LmsPartnerSerializer(serializers.ModelSerializer):
    class Meta:
        model = LmsPartner
        fields = '__all__'


class LmsOrderLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = LmsOrderLine
        fields = '__all__'


class LmsCargoItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = LmsCargoItem
        fields = '__all__'


class LmsTransportLegSerializer(serializers.ModelSerializer):
    origin_code = serializers.CharField(source='origin_location.unlocode', read_only=True)
    destination_code = serializers.CharField(source='destination_location.unlocode', read_only=True)
    carrier_name = serializers.CharField(source='carrier.name', read_only=True)

    class Meta:
        model = LmsTransportLeg
        fields = '__all__'


class LmsPlanSerializer(serializers.ModelSerializer):
    legs = LmsTransportLegSerializer(many=True, read_only=True)

    class Meta:
        model = LmsPlan
        fields = '__all__'


class LmsMilestoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = LmsMilestone
        fields = '__all__'


class LmsStatusHistorySerializer(serializers.ModelSerializer):
    actor_email = serializers.CharField(source='actor.email', read_only=True)

    class Meta:
        model = LmsStatusHistory
        fields = '__all__'


class LmsOrderSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.name', read_only=True)
    origin_code = serializers.CharField(source='origin_location.unlocode', read_only=True)
    destination_code = serializers.CharField(source='destination_location.unlocode', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    lines = LmsOrderLineSerializer(many=True, read_only=True)
    cargo_items = LmsCargoItemSerializer(many=True, read_only=True)
    plans = LmsPlanSerializer(many=True, read_only=True)
    milestones = LmsMilestoneSerializer(many=True, read_only=True)
    status_history = LmsStatusHistorySerializer(many=True, read_only=True)

    class Meta:
        model = LmsOrder
        fields = '__all__'


class LmsFreightJobRefSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = LmsFreightJobRef
        fields = '__all__'


class LmsTmsTripRefSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = LmsTmsTripRef
        fields = '__all__'


class LmsWmsActivityRefSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = LmsWmsActivityRef
        fields = '__all__'


class LmsCustomsReferenceSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = LmsCustomsReference
        fields = '__all__'


class LmsTrackingEventSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = LmsTrackingEvent
        fields = '__all__'


class LmsDocumentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = LmsDocument
        fields = '__all__'


class LmsExceptionSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = LmsException
        fields = '__all__'


class LmsCostAccrualSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = LmsCostAccrual
        fields = '__all__'


class LmsInvoiceReferenceSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = LmsInvoiceReference
        fields = '__all__'


class LmsClaimSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = LmsClaim
        fields = '__all__'


class LmsSustainabilityRecordSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = LmsSustainabilityRecord
        fields = '__all__'


class LmsIntegrationEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = LmsIntegrationEvent
        fields = '__all__'


class LmsAuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.CharField(source='actor.email', read_only=True)

    class Meta:
        model = LmsAuditLog
        fields = '__all__'

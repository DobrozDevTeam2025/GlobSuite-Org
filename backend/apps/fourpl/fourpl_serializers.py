from rest_framework import serializers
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

class FourplPartnerSerializer(serializers.ModelSerializer):
    class Meta:
        model = FourplPartner
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplCargoItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FourplCargoItem
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplShipmentLegSerializer(serializers.ModelSerializer):
    provider_name = serializers.ReadOnlyField(source='assigned_provider.company_name')

    class Meta:
        model = FourplShipmentLeg
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplMilestoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = FourplMilestone
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplControlTowerEventSerializer(serializers.ModelSerializer):
    shipment_number = serializers.ReadOnlyField(source='shipment.shipment_number')

    class Meta:
        model = FourplControlTowerEvent
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'recorded_at']


class FourplExceptionSerializer(serializers.ModelSerializer):
    shipment_number = serializers.ReadOnlyField(source='shipment.shipment_number')

    class Meta:
        model = FourplException
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplShipmentSerializer(serializers.ModelSerializer):
    customer_name = serializers.ReadOnlyField(source='customer.company_name')
    consignee_name = serializers.ReadOnlyField(source='consignee.company_name')
    cargo_items = FourplCargoItemSerializer(many=True, read_only=True)
    legs = FourplShipmentLegSerializer(many=True, read_only=True)
    milestones = FourplMilestoneSerializer(many=True, read_only=True)
    control_tower_events = FourplControlTowerEventSerializer(many=True, read_only=True)
    exceptions = FourplExceptionSerializer(many=True, read_only=True)

    class Meta:
        model = FourplShipment
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplOrchestrationPlanSerializer(serializers.ModelSerializer):
    shipment_number = serializers.ReadOnlyField(source='shipment.shipment_number')

    class Meta:
        model = FourplOrchestrationPlan
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplProviderAllocationSerializer(serializers.ModelSerializer):
    candidate_provider_name = serializers.ReadOnlyField(source='candidate_provider.company_name')

    class Meta:
        model = FourplProviderAllocation
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplProviderScorecardSerializer(serializers.ModelSerializer):
    provider_name = serializers.ReadOnlyField(source='provider.company_name')
    partner_type = serializers.ReadOnlyField(source='provider.partner_type')

    class Meta:
        model = FourplProviderScorecard
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplProcurementBidSerializer(serializers.ModelSerializer):
    provider_name = serializers.ReadOnlyField(source='provider.company_name')

    class Meta:
        model = FourplProcurementBid
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplProcurementRfqSerializer(serializers.ModelSerializer):
    bids = FourplProcurementBidSerializer(many=True, read_only=True)

    class Meta:
        model = FourplProcurementRfq
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplCustomsCaseSerializer(serializers.ModelSerializer):
    shipment_number = serializers.ReadOnlyField(source='shipment.shipment_number')
    broker_name = serializers.ReadOnlyField(source='broker.company_name')

    class Meta:
        model = FourplCustomsCase
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplDocumentSerializer(serializers.ModelSerializer):
    shipment_number = serializers.ReadOnlyField(source='shipment.shipment_number')

    class Meta:
        model = FourplDocument
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplWarehouseOrderSerializer(serializers.ModelSerializer):
    shipment_number = serializers.ReadOnlyField(source='shipment.shipment_number')
    warehouse_partner_name = serializers.ReadOnlyField(source='warehouse_partner.company_name')

    class Meta:
        model = FourplWarehouseOrder
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplInventorySnapshotSerializer(serializers.ModelSerializer):
    warehouse_partner_name = serializers.ReadOnlyField(source='warehouse_partner.company_name')
    owner_client_name = serializers.ReadOnlyField(source='owner_client.company_name')

    class Meta:
        model = FourplInventorySnapshot
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplTransportOrderSerializer(serializers.ModelSerializer):
    transporter_name = serializers.ReadOnlyField(source='transporter.company_name')

    class Meta:
        model = FourplTransportOrder
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplDeliveryPodSerializer(serializers.ModelSerializer):
    shipment_number = serializers.ReadOnlyField(source='shipment.shipment_number')

    class Meta:
        model = FourplDeliveryPod
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at', 'delivered_at']


class FourplInvoiceSerializer(serializers.ModelSerializer):
    shipment_number = serializers.ReadOnlyField(source='shipment.shipment_number')
    partner_name = serializers.ReadOnlyField(source='partner.company_name')

    class Meta:
        model = FourplInvoice
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplCostSettlementSerializer(serializers.ModelSerializer):
    shipment_number = serializers.ReadOnlyField(source='shipment.shipment_number')

    class Meta:
        model = FourplCostSettlement
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplClaimSerializer(serializers.ModelSerializer):
    shipment_number = serializers.ReadOnlyField(source='shipment.shipment_number')
    claimant_name = serializers.ReadOnlyField(source='claimant.company_name')
    responsible_provider_name = serializers.ReadOnlyField(source='responsible_provider.company_name')

    class Meta:
        model = FourplClaim
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class FourplServiceTicketSerializer(serializers.ModelSerializer):
    customer_name = serializers.ReadOnlyField(source='customer.company_name')
    shipment_number = serializers.ReadOnlyField(source='shipment.shipment_number')

    class Meta:
        model = FourplServiceTicket
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']

from rest_framework import serializers
from .tms_models import (
    TmsCustomer, TmsEnquiry, TmsQuotation, TmsQuotationItem, TmsBooking,
    TmsCarrier, TmsVehicle, TmsDriver, TmsShipment, TmsShipmentLeg,
    TmsTrip, TmsTrackingEvent, TmsStatusHistory, TmsCustomsDeclaration,
    TmsPodRecord, TmsCustomerInvoice, TmsVendorBill, TmsShipmentProfitability,
    TmsLocation, TmsRateAgreement, TmsCargoItem, TmsTransportDocument,
    TmsHandoverEvent, TmsException, TmsLegCharge, TmsClaim, TmsIntegrationEvent
)


class TmsCustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = TmsCustomer
        fields = '__all__'


class TmsQuotationItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = TmsQuotationItem
        fields = '__all__'


class TmsQuotationSerializer(serializers.ModelSerializer):
    items = TmsQuotationItemSerializer(many=True, read_only=True)
    customer_name = serializers.CharField(source='customer.name', read_only=True)

    class Meta:
        model = TmsQuotation
        fields = '__all__'


class TmsEnquirySerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.name', read_only=True)
    quotations = TmsQuotationSerializer(many=True, read_only=True)

    class Meta:
        model = TmsEnquiry
        fields = '__all__'


class TmsBookingSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.name', read_only=True)

    class Meta:
        model = TmsBooking
        fields = '__all__'


class TmsCarrierSerializer(serializers.ModelSerializer):
    class Meta:
        model = TmsCarrier
        fields = '__all__'


class TmsVehicleSerializer(serializers.ModelSerializer):
    carrier_name = serializers.CharField(source='carrier.name', read_only=True)

    class Meta:
        model = TmsVehicle
        fields = '__all__'


class TmsDriverSerializer(serializers.ModelSerializer):
    carrier_name = serializers.CharField(source='carrier.name', read_only=True)

    class Meta:
        model = TmsDriver
        fields = '__all__'


class TmsShipmentLegSerializer(serializers.ModelSerializer):
    carrier_name = serializers.CharField(source='carrier.name', read_only=True)
    vehicle_plate = serializers.CharField(source='vehicle.plate_number', read_only=True)
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)

    class Meta:
        model = TmsShipmentLeg
        fields = '__all__'


class TmsTripSerializer(serializers.ModelSerializer):
    carrier_name = serializers.CharField(source='carrier.name', read_only=True)
    vehicle_plate = serializers.CharField(source='vehicle.plate_number', read_only=True)
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)

    class Meta:
        model = TmsTrip
        fields = '__all__'


class TmsTrackingEventSerializer(serializers.ModelSerializer):
    operator_name = serializers.CharField(source='created_by.get_full_name', read_only=True)

    class Meta:
        model = TmsTrackingEvent
        fields = '__all__'


class TmsStatusHistorySerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='changed_by.get_full_name', read_only=True)

    class Meta:
        model = TmsStatusHistory
        fields = '__all__'


class TmsCustomsDeclarationSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)

    class Meta:
        model = TmsCustomsDeclaration
        fields = '__all__'


class TmsPodRecordSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)
    verified_by_name = serializers.CharField(source='verified_by.get_full_name', read_only=True)

    class Meta:
        model = TmsPodRecord
        fields = '__all__'


class TmsCustomerInvoiceSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.name', read_only=True)
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)

    class Meta:
        model = TmsCustomerInvoice
        fields = '__all__'


class TmsVendorBillSerializer(serializers.ModelSerializer):
    carrier_name = serializers.CharField(source='carrier.name', read_only=True)
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)

    class Meta:
        model = TmsVendorBill
        fields = '__all__'


class TmsShipmentProfitabilitySerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)

    class Meta:
        model = TmsShipmentProfitability
        fields = '__all__'


class TmsLocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = TmsLocation
        fields = '__all__'
        read_only_fields = ('company',)


class TmsRateAgreementSerializer(serializers.ModelSerializer):
    carrier_name = serializers.CharField(source='carrier.name', read_only=True)

    class Meta:
        model = TmsRateAgreement
        fields = '__all__'
        read_only_fields = ('company',)


class TmsCargoItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = TmsCargoItem
        fields = '__all__'


class TmsTransportDocumentSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)
    released_by_email = serializers.CharField(source='released_by.email', read_only=True)

    class Meta:
        model = TmsTransportDocument
        fields = '__all__'
        read_only_fields = ('company', 'is_released', 'released_by', 'released_at')


class TmsHandoverEventSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)

    class Meta:
        model = TmsHandoverEvent
        fields = '__all__'
        read_only_fields = ('company',)


class TmsExceptionSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)

    class Meta:
        model = TmsException
        fields = '__all__'
        read_only_fields = ('company',)


class TmsLegChargeSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)

    class Meta:
        model = TmsLegCharge
        fields = '__all__'
        read_only_fields = ('company',)


class TmsClaimSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)

    class Meta:
        model = TmsClaim
        fields = '__all__'
        read_only_fields = ('company',)


class TmsIntegrationEventSerializer(serializers.ModelSerializer):
    shipment_number = serializers.CharField(source='shipment.shipment_number', read_only=True)

    class Meta:
        model = TmsIntegrationEvent
        fields = '__all__'
        read_only_fields = ('company',)


class TmsShipmentListSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.name', read_only=True)
    carrier_name = serializers.CharField(source='assigned_carrier.name', read_only=True)
    vehicle_plate = serializers.CharField(source='assigned_vehicle.plate_number', read_only=True)
    driver_name = serializers.CharField(source='assigned_driver.full_name', read_only=True)
    has_pod = serializers.SerializerMethodField()
    profit_margin = serializers.SerializerMethodField()

    class Meta:
        model = TmsShipment
        fields = [
            'id', 'uuid', 'shipment_number', 'waybill_number', 'transport_mode',
            'status', 'priority', 'customer', 'customer_name',
            'shipper_name', 'consignee_name', 'origin_hub', 'origin_country',
            'destination_hub', 'destination_country', 'package_count', 'package_type',
            'gross_weight_kg', 'volume_cbm', 'currency', 'incoterm', 'etd', 'eta',
            'assigned_carrier', 'carrier_name', 'assigned_vehicle', 'vehicle_plate',
            'assigned_driver', 'driver_name', 'has_pod', 'profit_margin', 'created_at'
        ]

    def get_has_pod(self, obj):
        return hasattr(obj, 'pod_record') and obj.pod_record is not None

    def get_profit_margin(self, obj):
        if hasattr(obj, 'profitability') and obj.profitability:
            return float(obj.profitability.gross_margin_percentage)
        return None


class TmsShipmentDetailSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='customer.name', read_only=True)
    carrier_name = serializers.CharField(source='assigned_carrier.name', read_only=True)
    vehicle_plate = serializers.CharField(source='assigned_vehicle.plate_number', read_only=True)
    driver_name = serializers.CharField(source='assigned_driver.full_name', read_only=True)
    legs = TmsShipmentLegSerializer(many=True, read_only=True)
    tracking_events = TmsTrackingEventSerializer(many=True, read_only=True)
    status_history = TmsStatusHistorySerializer(many=True, read_only=True)
    customs_declarations = TmsCustomsDeclarationSerializer(many=True, read_only=True)
    pod_record = TmsPodRecordSerializer(read_only=True)
    invoices = TmsCustomerInvoiceSerializer(many=True, read_only=True)
    vendor_bills = TmsVendorBillSerializer(many=True, read_only=True)
    profitability = TmsShipmentProfitabilitySerializer(read_only=True)
    cargo_items = TmsCargoItemSerializer(many=True, read_only=True)
    documents = TmsTransportDocumentSerializer(many=True, read_only=True)
    handovers = TmsHandoverEventSerializer(many=True, read_only=True)
    exceptions = TmsExceptionSerializer(many=True, read_only=True)
    leg_charges = TmsLegChargeSerializer(many=True, read_only=True)
    claims = TmsClaimSerializer(many=True, read_only=True)

    class Meta:
        model = TmsShipment
        fields = '__all__'
        read_only_fields = ('company',)


from rest_framework import serializers
from .aircargo_models import (
    AircargoStation,
    AircargoPartner,
    AircargoEnquiry,
    AircargoQuotation,
    AircargoBooking,
    AircargoCargoLine,
    AircargoFlightSchedule,
    AircargoCapacityAllotment,
    AircargoMawb,
    AircargoHawb,
    AircargoWarehouseReceipt,
    AircargoScreening,
    AircargoDangerousGoods,
    AircargoUld,
    AircargoManifest,
    AircargoFlightEvent,
    AircargoCustomsDeclaration,
    AircargoDeliveryPod,
    AircargoIrregularity,
    AircargoChargeLine,
    AircargoDocument,
)


class AircargoStationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AircargoStation
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoPartnerSerializer(serializers.ModelSerializer):
    class Meta:
        model = AircargoPartner
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoCargoLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = AircargoCargoLine
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoQuotationSerializer(serializers.ModelSerializer):
    airline_name = serializers.ReadOnlyField(source='airline.company_name')

    class Meta:
        model = AircargoQuotation
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoEnquirySerializer(serializers.ModelSerializer):
    customer_name = serializers.ReadOnlyField(source='customer.company_name')
    origin_iata = serializers.ReadOnlyField(source='origin_station.iata_code')
    destination_iata = serializers.ReadOnlyField(source='destination_station.iata_code')
    quotations = AircargoQuotationSerializer(many=True, read_only=True)

    class Meta:
        model = AircargoEnquiry
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoFlightScheduleSerializer(serializers.ModelSerializer):
    airline_name = serializers.ReadOnlyField(source='airline.company_name')
    origin_iata = serializers.ReadOnlyField(source='origin_station.iata_code')
    destination_iata = serializers.ReadOnlyField(source='destination_station.iata_code')

    class Meta:
        model = AircargoFlightSchedule
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoCapacityAllotmentSerializer(serializers.ModelSerializer):
    airline_name = serializers.ReadOnlyField(source='airline.company_name')
    station_iata = serializers.ReadOnlyField(source='station.iata_code')

    class Meta:
        model = AircargoCapacityAllotment
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoHawbSerializer(serializers.ModelSerializer):
    shipper_name = serializers.ReadOnlyField(source='shipper.company_name')
    consignee_name = serializers.ReadOnlyField(source='consignee.company_name')
    origin_iata = serializers.ReadOnlyField(source='origin_station.iata_code')
    destination_iata = serializers.ReadOnlyField(source='destination_station.iata_code')

    class Meta:
        model = AircargoHawb
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoMawbSerializer(serializers.ModelSerializer):
    airline_name = serializers.ReadOnlyField(source='airline.company_name')
    shipper_name = serializers.ReadOnlyField(source='shipper.company_name')
    consignee_name = serializers.ReadOnlyField(source='consignee.company_name')
    origin_iata = serializers.ReadOnlyField(source='origin_station.iata_code')
    destination_iata = serializers.ReadOnlyField(source='destination_station.iata_code')
    hawbs = AircargoHawbSerializer(many=True, read_only=True)

    class Meta:
        model = AircargoMawb
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoWarehouseReceiptSerializer(serializers.ModelSerializer):
    station_iata = serializers.ReadOnlyField(source='receiving_station.iata_code')

    class Meta:
        model = AircargoWarehouseReceipt
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at', 'received_at']


class AircargoScreeningSerializer(serializers.ModelSerializer):
    station_iata = serializers.ReadOnlyField(source='screening_station.iata_code')

    class Meta:
        model = AircargoScreening
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at', 'screened_at']


class AircargoDangerousGoodsSerializer(serializers.ModelSerializer):
    class Meta:
        model = AircargoDangerousGoods
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoUldSerializer(serializers.ModelSerializer):
    airline_name = serializers.ReadOnlyField(source='airline.company_name')
    station_iata = serializers.ReadOnlyField(source='station.iata_code')

    class Meta:
        model = AircargoUld
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoManifestSerializer(serializers.ModelSerializer):
    flight_number = serializers.ReadOnlyField(source='flight_schedule.flight_number')
    departure_iata = serializers.ReadOnlyField(source='departure_station.iata_code')
    arrival_iata = serializers.ReadOnlyField(source='arrival_station.iata_code')

    class Meta:
        model = AircargoManifest
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at', 'manifested_at']


class AircargoFlightEventSerializer(serializers.ModelSerializer):
    flight_number = serializers.ReadOnlyField(source='flight_schedule.flight_number')
    station_iata = serializers.ReadOnlyField(source='location_station.iata_code')

    class Meta:
        model = AircargoFlightEvent
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'event_timestamp']


class AircargoCustomsDeclarationSerializer(serializers.ModelSerializer):
    broker_name = serializers.ReadOnlyField(source='customs_broker.company_name')
    station_iata = serializers.ReadOnlyField(source='station.iata_code')

    class Meta:
        model = AircargoCustomsDeclaration
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoDeliveryPodSerializer(serializers.ModelSerializer):
    station_iata = serializers.ReadOnlyField(source='delivery_station.iata_code')

    class Meta:
        model = AircargoDeliveryPod
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'delivered_at']


class AircargoIrregularitySerializer(serializers.ModelSerializer):
    class Meta:
        model = AircargoIrregularity
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoChargeLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = AircargoChargeLine
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class AircargoDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = AircargoDocument
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'uploaded_at']


class AircargoBookingSerializer(serializers.ModelSerializer):
    customer_name = serializers.ReadOnlyField(source='customer.company_name')
    shipper_name = serializers.ReadOnlyField(source='shipper.company_name')
    consignee_name = serializers.ReadOnlyField(source='consignee.company_name')
    airline_name = serializers.ReadOnlyField(source='airline.company_name')
    origin_iata = serializers.ReadOnlyField(source='origin_station.iata_code')
    destination_iata = serializers.ReadOnlyField(source='destination_station.iata_code')
    cargo_lines = AircargoCargoLineSerializer(many=True, read_only=True)
    warehouse_receipts = AircargoWarehouseReceiptSerializer(many=True, read_only=True)
    screenings = AircargoScreeningSerializer(many=True, read_only=True)
    dg_declarations = AircargoDangerousGoodsSerializer(many=True, read_only=True)
    charge_lines = AircargoChargeLineSerializer(many=True, read_only=True)
    documents = AircargoDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = AircargoBooking
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']

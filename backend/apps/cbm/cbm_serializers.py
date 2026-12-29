from rest_framework import serializers
from apps.cbm.cbm_models import (
    CbmEnquiry,
    CbmQuotation,
    CbmBooking,
    CbmCargoLine,
    CbmCapacityHold,
    CbmCarrierSubmission,
    CbmCutoffSchedule,
    CbmDocument,
    CbmAmendment,
    CbmHandover
)
from apps.cbm.cbm_services import CbmCalculationService


class CbmCargoLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = CbmCargoLine
        fields = '__all__'

    def create(self, validated_data):
        # Calculate CBM and weights automatically if missing
        metrics = CbmCalculationService.calculate_line_metrics(
            validated_data.get('length_cm', 0),
            validated_data.get('width_cm', 0),
            validated_data.get('height_cm', 0),
            validated_data.get('quantity_pieces', 1),
            validated_data.get('gross_weight_kg', 0),
            mode=validated_data.get('booking').transport_mode if validated_data.get('booking') else 'ocean_fcl'
        )
        validated_data['calculated_cbm'] = metrics['calculated_cbm']
        validated_data['volumetric_weight_kg'] = metrics['volumetric_weight_kg']
        validated_data['chargeable_weight_kg'] = metrics['chargeable_weight_kg']
        instance = super().create(validated_data)
        CbmCalculationService.recompute_booking_totals(instance.booking)
        return instance


class CbmCapacityHoldSerializer(serializers.ModelSerializer):
    class Meta:
        model = CbmCapacityHold
        fields = '__all__'


class CbmCarrierSubmissionSerializer(serializers.ModelSerializer):
    verified_by_name = serializers.ReadOnlyField(source='verified_by_user.get_full_name')

    class Meta:
        model = CbmCarrierSubmission
        fields = '__all__'


class CbmCutoffScheduleSerializer(serializers.ModelSerializer):
    class Meta:
        model = CbmCutoffSchedule
        fields = '__all__'


class CbmDocumentSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.ReadOnlyField(source='uploaded_by.get_full_name')

    class Meta:
        model = CbmDocument
        fields = '__all__'


class CbmAmendmentSerializer(serializers.ModelSerializer):
    approved_by_name = serializers.ReadOnlyField(source='approved_by.get_full_name')

    class Meta:
        model = CbmAmendment
        fields = '__all__'


class CbmHandoverSerializer(serializers.ModelSerializer):
    operator_name = serializers.ReadOnlyField(source='handover_operator.get_full_name')

    class Meta:
        model = CbmHandover
        fields = '__all__'


class CbmQuotationSerializer(serializers.ModelSerializer):
    class Meta:
        model = CbmQuotation
        fields = '__all__'


class CbmEnquirySerializer(serializers.ModelSerializer):
    quotation_count = serializers.SerializerMethodField()
    assigned_to_name = serializers.ReadOnlyField(source='assigned_to.get_full_name')

    class Meta:
        model = CbmEnquiry
        fields = '__all__'

    def get_quotation_count(self, obj):
        return obj.quotations.count()


class CbmBookingListSerializer(serializers.ModelSerializer):
    cargo_lines_count = serializers.SerializerMethodField()
    has_active_hold = serializers.SerializerMethodField()

    class Meta:
        model = CbmBooking
        fields = [
            'id', 'uuid', 'booking_number', 'customer_name', 'customer_reference_po',
            'carrier_name', 'carrier_booking_number', 'transport_mode', 'service_level',
            'origin_location', 'origin_port_code', 'destination_location', 'destination_port_code',
            'cargo_ready_date', 'requested_departure_date', 'confirmed_departure_date',
            'estimated_arrival_date', 'shipper_name', 'consignee_name', 'payment_term',
            'total_pieces', 'total_gross_weight_kg', 'total_volume_cbm', 'chargeable_weight_kg',
            'lifecycle_status', 'capacity_status', 'readiness_status', 'cutoff_risk',
            'handover_status', 'client_price_usd', 'estimated_margin_usd', 'cargo_lines_count',
            'has_active_hold', 'vessel_name', 'voyage_number', 'flight_number', 'mawb_number',
            'created_at', 'updated_at'
        ]

    def get_cargo_lines_count(self, obj):
        return obj.cargo_lines.count()

    def get_has_active_hold(self, obj):
        return obj.capacity_holds.filter(status='active').exists()


class CbmBookingDetailSerializer(serializers.ModelSerializer):
    cargo_lines = CbmCargoLineSerializer(many=True, read_only=True)
    capacity_holds = CbmCapacityHoldSerializer(many=True, read_only=True)
    carrier_submissions = CbmCarrierSubmissionSerializer(many=True, read_only=True)
    cutoff_schedule = CbmCutoffScheduleSerializer(read_only=True)
    documents = CbmDocumentSerializer(many=True, read_only=True)
    amendments = CbmAmendmentSerializer(many=True, read_only=True)
    handover = CbmHandoverSerializer(read_only=True)
    created_by_name = serializers.ReadOnlyField(source='created_by.get_full_name')
    approved_by_name = serializers.ReadOnlyField(source='approved_by.get_full_name')
    carrier_confirmed_by_name = serializers.ReadOnlyField(source='carrier_confirmed_by.get_full_name')

    class Meta:
        model = CbmBooking
        fields = '__all__'

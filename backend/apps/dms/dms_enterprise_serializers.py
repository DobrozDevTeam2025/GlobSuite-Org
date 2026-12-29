from rest_framework import serializers
from apps.dms.dms_enterprise_models import (
    DmsCapacityCalendar,
    DmsCarrierSettlement,
    DmsDriverPayout,
    DmsIntegrationMessage,
    DmsOtpVerification,
    DmsRescheduleRequest,
    DmsRiderProfile,
    DmsRoutePlanRef,
    DmsSlaClock,
)


class DmsCapacityCalendarSerializer(serializers.ModelSerializer):
    hub_code = serializers.CharField(source='hub.code', read_only=True)
    zone_code = serializers.CharField(source='zone.zone_code', read_only=True, allow_null=True)

    class Meta:
        model = DmsCapacityCalendar
        fields = '__all__'
        read_only_fields = ['company', 'version', 'updated_at']


class DmsRescheduleRequestSerializer(serializers.ModelSerializer):
    job_number = serializers.CharField(source='job.job_number', read_only=True)

    class Meta:
        model = DmsRescheduleRequest
        fields = '__all__'
        read_only_fields = ['company', 'created_at']


class DmsRoutePlanRefSerializer(serializers.ModelSerializer):
    wave_number = serializers.CharField(source='wave.wave_number', read_only=True)
    tms_shipment_number = serializers.CharField(source='tms_shipment.shipment_number', read_only=True, allow_null=True)
    fms_vehicle_registration = serializers.CharField(source='fms_vehicle.registration_number', read_only=True, allow_null=True)

    class Meta:
        model = DmsRoutePlanRef
        fields = '__all__'
        read_only_fields = ['company', 'updated_at']


class DmsSlaClockSerializer(serializers.ModelSerializer):
    job_number = serializers.CharField(source='job.job_number', read_only=True)

    class Meta:
        model = DmsSlaClock
        fields = '__all__'
        read_only_fields = ['company', 'updated_at']


class DmsRiderProfileSerializer(serializers.ModelSerializer):
    driver_name = serializers.CharField(source='driver.name', read_only=True)
    driver_code = serializers.CharField(source='driver.driver_code', read_only=True)

    class Meta:
        model = DmsRiderProfile
        fields = '__all__'
        read_only_fields = ['company']


class DmsDriverPayoutSerializer(serializers.ModelSerializer):
    driver_name = serializers.CharField(source='driver.name', read_only=True)
    driver_code = serializers.CharField(source='driver.driver_code', read_only=True)

    class Meta:
        model = DmsDriverPayout
        fields = '__all__'
        read_only_fields = ['company', 'created_at']


class DmsCarrierSettlementSerializer(serializers.ModelSerializer):
    carrier_name = serializers.CharField(source='carrier.name', read_only=True)

    class Meta:
        model = DmsCarrierSettlement
        fields = '__all__'
        read_only_fields = ['company', 'created_at']


class DmsIntegrationMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsIntegrationMessage
        fields = '__all__'
        read_only_fields = ['company', 'created_at']

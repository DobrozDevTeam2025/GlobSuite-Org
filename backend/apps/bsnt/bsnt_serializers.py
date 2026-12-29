"""
GlobSuite Batch & Serial Number Tracking System (bsnt)
DRF Serializers
"""
from rest_framework import serializers
from apps.bsnt.bsnt_models import (
    BsntProductTrackingPolicy,
    BsntBatch,
    BsntBatchGenealogy,
    BsntSerialNumber,
    BsntTraceabilityEvent,
    BsntReservationAllocation,
    BsntInspection,
    BsntCertificate,
    BsntRecallCase,
    BsntRecallAffectedUnit,
    BsntReturnRepair,
    BsntApprovalRequest,
    BsntSensorConditionEvent,
    BsntIdentifierException,
)


class BsntProductTrackingPolicySerializer(serializers.ModelSerializer):
    class Meta:
        model = BsntProductTrackingPolicy
        fields = '__all__'


class BsntBatchSerializer(serializers.ModelSerializer):
    available_quantity = serializers.DecimalField(max_digits=14, decimal_places=3, read_only=True)
    policy_name = serializers.CharField(source='policy.product_name', read_only=True)

    class Meta:
        model = BsntBatch
        fields = '__all__'


class BsntBatchGenealogySerializer(serializers.ModelSerializer):
    parent_internal_id = serializers.CharField(source='parent_batch.internal_batch_id', read_only=True)
    child_internal_id = serializers.CharField(source='child_batch.internal_batch_id', read_only=True)

    class Meta:
        model = BsntBatchGenealogy
        fields = '__all__'


class BsntSerialNumberSerializer(serializers.ModelSerializer):
    batch_internal_id = serializers.CharField(source='batch.internal_batch_id', read_only=True)
    manufacturer_batch_code = serializers.CharField(source='batch.manufacturer_batch_code', read_only=True)

    class Meta:
        model = BsntSerialNumber
        fields = '__all__'


class BsntTraceabilityEventSerializer(serializers.ModelSerializer):
    batch_internal_id = serializers.CharField(source='batch.internal_batch_id', read_only=True)
    serial_number_str = serializers.CharField(source='serial.serial_number', read_only=True)

    class Meta:
        model = BsntTraceabilityEvent
        fields = '__all__'


class BsntReservationAllocationSerializer(serializers.ModelSerializer):
    batch_internal_id = serializers.CharField(source='batch.internal_batch_id', read_only=True)
    serial_number_str = serializers.CharField(source='serial.serial_number', read_only=True)

    class Meta:
        model = BsntReservationAllocation
        fields = '__all__'


class BsntInspectionSerializer(serializers.ModelSerializer):
    batch_internal_id = serializers.CharField(source='batch.internal_batch_id', read_only=True)
    serial_number_str = serializers.CharField(source='serial.serial_number', read_only=True)

    class Meta:
        model = BsntInspection
        fields = '__all__'


class BsntCertificateSerializer(serializers.ModelSerializer):
    batch_internal_id = serializers.CharField(source='batch.internal_batch_id', read_only=True)
    serial_number_str = serializers.CharField(source='serial.serial_number', read_only=True)

    class Meta:
        model = BsntCertificate
        fields = '__all__'


class BsntRecallAffectedUnitSerializer(serializers.ModelSerializer):
    batch_internal_id = serializers.CharField(source='batch.internal_batch_id', read_only=True)
    serial_number_str = serializers.CharField(source='serial.serial_number', read_only=True)

    class Meta:
        model = BsntRecallAffectedUnit
        fields = '__all__'


class BsntRecallCaseSerializer(serializers.ModelSerializer):
    affected_units = BsntRecallAffectedUnitSerializer(many=True, read_only=True)
    initiated_by_name = serializers.CharField(source='initiated_by.username', read_only=True)
    closure_approved_by_name = serializers.CharField(source='closure_approved_by.username', read_only=True)

    class Meta:
        model = BsntRecallCase
        fields = '__all__'


class BsntReturnRepairSerializer(serializers.ModelSerializer):
    batch_internal_id = serializers.CharField(source='batch.internal_batch_id', read_only=True)
    serial_number_str = serializers.CharField(source='serial.serial_number', read_only=True)
    replacement_serial_str = serializers.CharField(source='replacement_serial.serial_number', read_only=True)

    class Meta:
        model = BsntReturnRepair
        fields = '__all__'


class BsntApprovalRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = BsntApprovalRequest
        fields = '__all__'


class BsntSensorConditionEventSerializer(serializers.ModelSerializer):
    batch_internal_id = serializers.CharField(source='batch.internal_batch_id', read_only=True)
    serial_number_str = serializers.CharField(source='serial.serial_number', read_only=True)

    class Meta:
        model = BsntSensorConditionEvent
        fields = '__all__'


class BsntIdentifierExceptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = BsntIdentifierException
        fields = '__all__'

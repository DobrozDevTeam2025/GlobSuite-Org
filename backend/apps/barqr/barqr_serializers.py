from rest_framework import serializers
from apps.barqr.barqr_models import (
    BarqrScheme,
    BarqrNumberingProfile,
    BarqrIdentifier,
    BarqrLabelTemplate,
    BarqrPrintJob,
    BarqrScanEvent,
    BarqrHandlingUnitRelation,
    BarqrExceptionCase,
    BarqrDevice,
    BarqrPublicVerification
)


class BarqrSchemeSerializer(serializers.ModelSerializer):
    class Meta:
        model = BarqrScheme
        fields = '__all__'


class BarqrNumberingProfileSerializer(serializers.ModelSerializer):
    scheme_name = serializers.ReadOnlyField(source='scheme.name')
    scheme_code = serializers.ReadOnlyField(source='scheme.code')

    class Meta:
        model = BarqrNumberingProfile
        fields = '__all__'


class BarqrIdentifierSerializer(serializers.ModelSerializer):
    scheme_code = serializers.ReadOnlyField(source='scheme.code')
    scheme_name = serializers.ReadOnlyField(source='scheme.name')

    class Meta:
        model = BarqrIdentifier
        fields = '__all__'


class BarqrLabelTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = BarqrLabelTemplate
        fields = '__all__'


class BarqrPrintJobSerializer(serializers.ModelSerializer):
    template_name = serializers.ReadOnlyField(source='template.name')
    identifier_code = serializers.ReadOnlyField(source='identifier.identifier_value')
    operator_name = serializers.ReadOnlyField(source='operator.get_full_name')

    class Meta:
        model = BarqrPrintJob
        fields = '__all__'


class BarqrScanEventSerializer(serializers.ModelSerializer):
    operator_name = serializers.ReadOnlyField(source='operator.get_full_name')
    device_name = serializers.ReadOnlyField(source='device.device_name')

    class Meta:
        model = BarqrScanEvent
        fields = '__all__'


class BarqrHandlingUnitRelationSerializer(serializers.ModelSerializer):
    parent_value = serializers.ReadOnlyField(source='parent_identifier.identifier_value')
    parent_type = serializers.ReadOnlyField(source='parent_identifier.object_type')
    child_value = serializers.ReadOnlyField(source='child_identifier.identifier_value')
    child_type = serializers.ReadOnlyField(source='child_identifier.object_type')
    child_name = serializers.ReadOnlyField(source='child_identifier.linked_object_name')

    class Meta:
        model = BarqrHandlingUnitRelation
        fields = '__all__'


class BarqrExceptionCaseSerializer(serializers.ModelSerializer):
    assigned_name = serializers.ReadOnlyField(source='assigned_to.get_full_name')

    class Meta:
        model = BarqrExceptionCase
        fields = '__all__'


class BarqrDeviceSerializer(serializers.ModelSerializer):
    class Meta:
        model = BarqrDevice
        fields = '__all__'


class BarqrPublicVerificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = BarqrPublicVerification
        fields = '__all__'

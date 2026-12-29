from rest_framework import serializers
from .models import License, LicenseActivation, LicenseValidationLog, LicenseTransaction


class LicenseSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_code = serializers.CharField(source='product.code', read_only=True)
    is_valid = serializers.BooleanField(source='is_active_and_valid', read_only=True)

    class Meta:
        model = License
        fields = (
            'id', 'uuid', 'license_key', 'license_type', 'company', 'company_name',
            'product', 'product_name', 'product_code', 'subscription',
            'parent_distributor', 'direct_distributor', 'max_users', 'max_devices',
            'allowed_modules', 'installation_id', 'machine_fingerprint_hash',
            'signature_algorithm', 'digital_signature', 'issued_at', 'expires_at',
            'grace_period_days', 'status', 'is_valid', 'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'uuid', 'issued_at', 'created_at', 'updated_at')


class LicenseActivationSerializer(serializers.ModelSerializer):
    class Meta:
        model = LicenseActivation
        fields = '__all__'


class LicenseValidationLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = LicenseValidationLog
        fields = '__all__'


class LicenseTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = LicenseTransaction
        fields = '__all__'


class LicenseGenerateSerializer(serializers.Serializer):
    company_id = serializers.IntegerField(required=True)
    product_id = serializers.IntegerField(required=True)
    license_type = serializers.ChoiceField(choices=['online', 'offline'], default='online')
    max_users = serializers.IntegerField(default=10)
    max_devices = serializers.IntegerField(default=25)
    validity_days = serializers.IntegerField(default=365)
    allowed_modules = serializers.ListField(child=serializers.CharField(), required=False, default=list)


class OnlineActivationSerializer(serializers.Serializer):
    license_key = serializers.CharField(required=True)
    installation_id = serializers.CharField(required=True)
    machine_fingerprint = serializers.CharField(required=True)
    hardware_specs = serializers.DictField(required=False, default=dict)
    os_info = serializers.CharField(required=False, default='')


class OfflineSignRequestSerializer(serializers.Serializer):
    request_payload = serializers.DictField(required=True)


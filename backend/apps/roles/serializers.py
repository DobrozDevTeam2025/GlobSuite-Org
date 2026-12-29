from rest_framework import serializers
from .models import TenantRole, TenantPermission


class TenantPermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = TenantPermission
        fields = '__all__'


class TenantRoleSerializer(serializers.ModelSerializer):
    permissions = TenantPermissionSerializer(many=True, read_only=True)
    permission_ids = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=TenantPermission.objects.all(),
        write_only=True,
        source='permissions',
        required=False
    )
    company_name = serializers.CharField(source='company.name', read_only=True)

    class Meta:
        model = TenantRole
        fields = (
            'id', 'uuid', 'company', 'company_name', 'name', 'code',
            'description', 'is_system', 'permissions', 'permission_ids', 'created_at'
        )
        read_only_fields = ('id', 'uuid', 'is_system', 'created_at')


from rest_framework import serializers
from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    company_name = serializers.CharField(source='company.name', read_only=True)

    class Meta:
        model = AuditLog
        fields = (
            'id', 'user', 'username', 'company', 'company_name',
            'action', 'resource_type', 'resource_id', 'ip_address',
            'user_agent', 'changes_snapshot', 'timestamp'
        )


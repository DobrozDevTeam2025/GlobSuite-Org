from rest_framework import serializers
from apps.security.models import (
    SecApiActivityLog,
    SecBackupRecord,
    SecFileAccessLog,
    SecLoginEvent,
    SecManagedFile,
    SecSecurityPolicy,
    SecUserAccessScope,
    SecUserSession,
)


class SecSecurityPolicySerializer(serializers.ModelSerializer):
    class Meta:
        model = SecSecurityPolicy
        fields = '__all__'
        read_only_fields = ['company', 'updated_at']


class SecLoginEventSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True, allow_null=True)
    company_name = serializers.CharField(source='company.name', read_only=True, allow_null=True)

    class Meta:
        model = SecLoginEvent
        fields = '__all__'


class SecUserSessionSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = SecUserSession
        fields = '__all__'


class SecUserAccessScopeSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = SecUserAccessScope
        fields = '__all__'
        read_only_fields = ['company', 'updated_at']


class SecManagedFileSerializer(serializers.ModelSerializer):
    uploaded_by_email = serializers.CharField(source='uploaded_by.email', read_only=True, allow_null=True)

    class Meta:
        model = SecManagedFile
        fields = [
            'id', 'file_uuid', 'company', 'uploaded_by', 'uploaded_by_email',
            'original_filename', 'content_type', 'size_bytes', 'sha256_checksum',
            'module_name', 'av_scan_status', 'is_private', 'created_at',
        ]
        read_only_fields = fields


class SecFileAccessLogSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True, allow_null=True)
    filename = serializers.CharField(source='managed_file.original_filename', read_only=True)

    class Meta:
        model = SecFileAccessLog
        fields = '__all__'


class SecBackupRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = SecBackupRecord
        fields = '__all__'


class SecApiActivityLogSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True, allow_null=True)

    class Meta:
        model = SecApiActivityLog
        fields = '__all__'

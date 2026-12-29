from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import PlatformUser


class PlatformUserSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    company_type_code = serializers.CharField(source='company.company_type.code', read_only=True)
    effective_modules = serializers.SerializerMethodField()
    assigned_roles_details = serializers.SerializerMethodField()

    class Meta:
        model = PlatformUser
        fields = (
            'id', 'uuid', 'email', 'username', 'first_name', 'last_name',
            'phone_number', 'company', 'company_name', 'company_type_code',
            'is_platform_admin', 'is_company_admin', 'platform_role',
            'company_role', 'is_active', 'is_verified', 'mfa_enabled',
            'allowed_modules', 'effective_modules', 'assigned_roles_details',
            'last_login_at', 'created_at'
        )
        read_only_fields = ('id', 'uuid', 'created_at', 'last_login_at', 'effective_modules', 'assigned_roles_details')

    def get_effective_modules(self, obj):
        return obj.get_effective_modules()

    def get_assigned_roles_details(self, obj):
        return [
            {
                'id': ur.role.id,
                'name': ur.role.name,
                'code': ur.role.code,
                'permissions_count': ur.role.permissions.count()
            }
            for ur in obj.assigned_roles.select_related('role').all()
        ]


class PlatformUserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, min_length=10)

    class Meta:
        model = PlatformUser
        fields = (
            'email', 'username', 'password', 'first_name', 'last_name',
            'phone_number', 'company', 'is_company_admin', 'company_role',
            'is_platform_admin', 'platform_role', 'allowed_modules', 'is_active',
        )

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        pwd = validated_data.pop('password')
        return PlatformUser.objects.create_user(password=pwd, **validated_data)


class LoginSerializer(serializers.Serializer):
    username_or_email = serializers.CharField(required=False, allow_blank=True)
    email = serializers.CharField(required=False, allow_blank=True)
    username = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(required=True, write_only=True)
    remember_me = serializers.BooleanField(default=False)

    def validate(self, attrs):
        raw_identifier = attrs.get('username_or_email') or attrs.get('email') or attrs.get('username')
        if not raw_identifier:
            raise serializers.ValidationError({'username_or_email': 'Username or email is required.'})
        attrs['username_or_email'] = str(raw_identifier).strip()
        return attrs


class MFASerializer(serializers.Serializer):
    mfa_token = serializers.CharField(required=True)
    code = serializers.CharField(required=True, max_length=8)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)


class PasswordResetConfirmSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    reset_code = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, min_length=10, write_only=True)


class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField(required=True, write_only=True)
    new_password = serializers.CharField(required=True, min_length=10, write_only=True)

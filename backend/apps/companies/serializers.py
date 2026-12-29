from rest_framework import serializers
from .models import Company, CompanyType, CompanyRegistration, DistributionTerritory


class CompanyTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanyType
        fields = '__all__'


class CompanySerializer(serializers.ModelSerializer):
    company_type_details = CompanyTypeSerializer(source='company_type', read_only=True)
    parent_company_name = serializers.CharField(source='parent_company.name', read_only=True)
    child_count = serializers.SerializerMethodField()

    class Meta:
        model = Company
        fields = (
            'id', 'uuid', 'name', 'registration_number', 'tax_id', 'website',
            'business_email', 'phone_number', 'country', 'state', 'city',
            'address', 'postal_code', 'industry', 'status', 'distribution_level',
            'company_type', 'company_type_details', 'parent_company', 'parent_company_name',
            'max_sub_distributor_limit', 'max_customer_limit', 'discount_limit_percentage',
            'hierarchy_path', 'child_count', 'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'uuid', 'distribution_level', 'hierarchy_path', 'created_at', 'updated_at')

    def get_child_count(self, obj):
        return obj.child_companies.filter(is_deleted=False).count()


class CompanyRegistrationSerializer(serializers.ModelSerializer):
    company_type_name = serializers.CharField(source='company_type.name', read_only=True)
    parent_distributor_name = serializers.CharField(source='parent_distributor.name', read_only=True)

    class Meta:
        model = CompanyRegistration
        fields = (
            'id', 'uuid', 'company_name', 'registration_number', 'website',
            'country', 'state', 'city', 'address', 'industry',
            'contact_person', 'business_email', 'mobile_number',
            'company_type', 'company_type_name', 'parent_distributor', 'parent_distributor_name',
            'requested_products', 'terms_accepted', 'status', 'review_notes', 'created_at'
        )
        read_only_fields = ('id', 'uuid', 'status', 'review_notes', 'created_at')


class PublicSignupSerializer(serializers.Serializer):
    company_name = serializers.CharField(max_length=255)
    registration_number = serializers.CharField(max_length=100)
    website = serializers.URLField(required=False, allow_blank=True)
    country = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100, required=False, allow_blank=True)
    city = serializers.CharField(max_length=100, required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    industry = serializers.CharField(max_length=100, default='Logistics')

    contact_person = serializers.CharField(max_length=150)
    business_email = serializers.EmailField()
    mobile_number = serializers.CharField(max_length=50)
    password = serializers.CharField(min_length=8, write_only=True)
    confirm_password = serializers.CharField(min_length=8, write_only=True)

    company_type_code = serializers.CharField(default='end_customer')
    parent_distributor_id = serializers.IntegerField(required=False, allow_null=True)
    requested_products = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    terms_accepted = serializers.BooleanField()

    def validate(self, attrs):
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError({"password": "Passwords do not match."})
        if not attrs.get('terms_accepted'):
            raise serializers.ValidationError({"terms_accepted": "You must accept the terms and conditions."})
        return attrs


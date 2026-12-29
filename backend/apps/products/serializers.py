from rest_framework import serializers
from .models import Product, ProductModule, ProductAllocation


class ProductModuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductModule
        fields = ('id', 'uuid', 'product', 'code', 'name', 'description', 'is_core', 'is_active', 'created_at')
        read_only_fields = ('id', 'uuid', 'created_at')


class ProductSerializer(serializers.ModelSerializer):
    modules = ProductModuleSerializer(many=True, read_only=True)
    module_count = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            'id', 'uuid', 'code', 'name', 'category', 'description',
            'version', 'icon_name', 'status', 'modules', 'module_count',
            'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'uuid', 'created_at', 'updated_at')

    def get_module_count(self, obj):
        return obj.modules.filter(is_active=True).count()


class ProductAllocationSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_code = serializers.CharField(source='product.code', read_only=True)
    allocator_name = serializers.CharField(source='allocator_company.name', read_only=True)
    recipient_name = serializers.CharField(source='recipient_company.name', read_only=True)
    remaining_quota = serializers.IntegerField(read_only=True)

    class Meta:
        model = ProductAllocation
        fields = (
            'id', 'uuid', 'allocator_company', 'allocator_name',
            'recipient_company', 'recipient_name', 'product', 'product_name', 'product_code',
            'allocated_licenses_quota', 'used_licenses_count', 'remaining_quota',
            'allowed_modules', 'can_redistribute', 'custom_wholesale_price', 'status',
            'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'uuid', 'used_licenses_count', 'remaining_quota', 'created_at', 'updated_at')


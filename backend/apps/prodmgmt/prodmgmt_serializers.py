from rest_framework import serializers
from .prodmgmt_models import (
    ProdmgmtCategory,
    ProdmgmtLogicalGroup,
    ProdmgmtProduct,
    ProdmgmtModule,
    ProdmgmtAllocation,
)


class ProdmgmtModuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProdmgmtModule
        fields = [
            'id', 'code', 'name', 'description',
            'is_core', 'is_license_entitled', 'entitlement_unit',
            'sort_order', 'is_active', 'created_at', 'updated_at'
        ]


class ProdmgmtCategoryChildSerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = ProdmgmtCategory
        fields = [
            'id', 'code', 'name', 'unspsc_code', 'gs1_gpc_brick',
            'icon_name', 'description', 'sort_order', 'is_active',
            'product_count'
        ]

    def get_product_count(self, obj):
        return obj.products.filter(is_deleted=False, status='ACTIVE').count()


class ProdmgmtCategoryTreeSerializer(serializers.ModelSerializer):
    """
    Recursive serializer for Hierarchical Category Tree with children and item counts.
    """
    children = serializers.SerializerMethodField()
    product_count = serializers.SerializerMethodField()
    total_aggregate_products = serializers.SerializerMethodField()

    class Meta:
        model = ProdmgmtCategory
        fields = [
            'id', 'code', 'name', 'unspsc_code', 'gs1_gpc_brick',
            'icon_name', 'description', 'sort_order', 'is_active',
            'level', 'product_count', 'total_aggregate_products', 'children'
        ]

    def get_children(self, obj):
        children = obj.children.filter(is_active=True, is_deleted=False).order_order() if hasattr(obj.children, 'order_order') else obj.children.filter(is_active=True, is_deleted=False).order_by('sort_order', 'name')
        return ProdmgmtCategoryTreeSerializer(children, many=True, context=self.context).data

    def get_product_count(self, obj):
        return obj.products.filter(is_deleted=False, status='ACTIVE').count()

    def get_total_aggregate_products(self, obj):
        # Count products in this category plus all descendant subcategories
        direct = obj.products.filter(is_deleted=False, status='ACTIVE').count()
        sub_ids = obj.children.filter(is_deleted=False).values_list('id', flat=True)
        sub_count = ProdmgmtProduct.objects.filter(category_id__in=sub_ids, is_deleted=False, status='ACTIVE').count()
        return direct + sub_count


class ProdmgmtLogicalGroupSerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = ProdmgmtLogicalGroup
        fields = [
            'id', 'code', 'name', 'tagline', 'color_hex',
            'badge_text', 'description', 'icon_name', 'sort_order',
            'is_active', 'product_count'
        ]

    def get_product_count(self, obj):
        return obj.products.filter(is_deleted=False, status='ACTIVE').count()


class ProdmgmtProductListSerializer(serializers.ModelSerializer):
    """
    Optimized representation for Dynamic Product Grid Cards.
    """
    category_name = serializers.ReadOnlyField(source='category.name')
    category_code = serializers.ReadOnlyField(source='category.code')
    parent_category_name = serializers.SerializerMethodField()
    logical_group_name = serializers.ReadOnlyField(source='logical_group.name')
    logical_group_code = serializers.ReadOnlyField(source='logical_group.code')
    logical_group_color = serializers.ReadOnlyField(source='logical_group.color_hex')
    core_modules_count = serializers.ReadOnlyField()
    total_modules_count = serializers.ReadOnlyField()

    class Meta:
        model = ProdmgmtProduct
        fields = [
            'id', 'uuid', 'code', 'name', 'tagline',
            'category', 'category_name', 'category_code', 'parent_category_name',
            'logical_group', 'logical_group_name', 'logical_group_code', 'logical_group_color',
            'version', 'standard_tier', 'deployment_model', 'status',
            'pricing_model', 'base_price_monthly_usd', 'sla_uptime_pct',
            'icon_name', 'compliance_certifications', 'supported_regions',
            'supported_currencies', 'core_modules_count', 'total_modules_count',
            'sort_order', 'created_at'
        ]

    def get_parent_category_name(self, obj):
        if obj.category and obj.category.parent:
            return obj.category.parent.name
        return None


class ProdmgmtProductDetailSerializer(serializers.ModelSerializer):
    """
    Deep-dive representation for Product Detail modal/drawer including all modules.
    """
    category_name = serializers.ReadOnlyField(source='category.name')
    category_code = serializers.ReadOnlyField(source='category.code')
    parent_category_name = serializers.SerializerMethodField()
    unspsc_code = serializers.ReadOnlyField(source='category.unspsc_code')
    logical_group_name = serializers.ReadOnlyField(source='logical_group.name')
    logical_group_color = serializers.ReadOnlyField(source='logical_group.color_hex')
    modules = ProdmgmtModuleSerializer(many=True, read_only=True)
    core_modules_count = serializers.ReadOnlyField()
    total_modules_count = serializers.ReadOnlyField()

    class Meta:
        model = ProdmgmtProduct
        fields = [
            'id', 'uuid', 'code', 'name', 'tagline',
            'category', 'category_name', 'category_code', 'parent_category_name', 'unspsc_code',
            'logical_group', 'logical_group_name', 'logical_group_color',
            'version', 'standard_tier', 'deployment_model', 'status',
            'pricing_model', 'base_price_monthly_usd', 'minimum_commitment_months',
            'sla_uptime_pct', 'icon_name', 'overview_description',
            'compliance_certifications', 'supported_regions', 'supported_currencies',
            'technical_specifications', 'core_modules_count', 'total_modules_count',
            'modules', 'sort_order', 'created_at', 'updated_at'
        ]

    def get_parent_category_name(self, obj):
        if obj.category and obj.category.parent:
            return obj.category.parent.name
        return None


class ProdmgmtAllocationSerializer(serializers.ModelSerializer):
    allocator_company_name = serializers.ReadOnlyField(source='allocator_company.name')
    recipient_company_name = serializers.ReadOnlyField(source='recipient_company.name')
    product_code = serializers.ReadOnlyField(source='product.code')
    product_name = serializers.ReadOnlyField(source='product.name')
    remaining_quota = serializers.ReadOnlyField()

    class Meta:
        model = ProdmgmtAllocation
        fields = [
            'id', 'allocator_company', 'allocator_company_name',
            'recipient_company', 'recipient_company_name',
            'product', 'product_code', 'product_name',
            'allocated_license_quota', 'used_license_quota', 'remaining_quota',
            'authorized_modules', 'can_redistribute',
            'custom_wholesale_price_monthly', 'status', 'valid_until',
            'created_at', 'updated_at'
        ]

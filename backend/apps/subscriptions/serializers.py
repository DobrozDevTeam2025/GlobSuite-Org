from rest_framework import serializers
from .models import SubscriptionPlan, Subscription


class SubscriptionPlanSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_code = serializers.CharField(source='product.code', read_only=True)

    class Meta:
        model = SubscriptionPlan
        fields = (
            'id', 'uuid', 'product', 'product_name', 'product_code',
            'name', 'billing_cycle', 'base_price', 'currency',
            'user_limit', 'device_limit', 'storage_limit_gb',
            'grace_period_days', 'features', 'is_active', 'created_at'
        )
        read_only_fields = ('id', 'uuid', 'created_at')


class SubscriptionSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    plan_name = serializers.CharField(source='plan.name', read_only=True)
    product_name = serializers.CharField(source='plan.product.name', read_only=True)
    billing_cycle = serializers.CharField(source='plan.billing_cycle', read_only=True)

    class Meta:
        model = Subscription
        fields = (
            'id', 'uuid', 'company', 'company_name', 'plan', 'plan_name',
            'product_name', 'billing_cycle', 'start_date', 'end_date',
            'status', 'auto_renew', 'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'uuid', 'created_at', 'updated_at')


from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q, Count

from .prodmgmt_models import (
    ProdmgmtCategory,
    ProdmgmtLogicalGroup,
    ProdmgmtProduct,
    ProdmgmtModule,
    ProdmgmtAllocation,
)
from .prodmgmt_serializers import (
    ProdmgmtCategoryTreeSerializer,
    ProdmgmtLogicalGroupSerializer,
    ProdmgmtProductListSerializer,
    ProdmgmtProductDetailSerializer,
    ProdmgmtModuleSerializer,
    ProdmgmtAllocationSerializer,
)


class ProdmgmtCategoryViewSet(viewsets.ModelViewSet):
    """
    Hierarchical Categories API with tree generation action.
    """
    queryset = ProdmgmtCategory.objects.filter(is_deleted=False).order_by('sort_order', 'name')
    serializer_class = ProdmgmtCategoryTreeSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['is_active', 'code']
    search_fields = ['name', 'code', 'unspsc_code', 'description']

    @action(detail=False, methods=['get'], url_path='tree')
    def get_category_tree(self, request):
        """
        Returns the top-level parent categories with all nested descendant children.
        """
        root_categories = ProdmgmtCategory.objects.filter(
            parent__isnull=True,
            is_active=True,
            is_deleted=False
        ).order_by('sort_order', 'name')

        serializer = ProdmgmtCategoryTreeSerializer(root_categories, many=True, context={'request': request})
        return Response({
            'status': 'SUCCESS',
            'total_root_nodes': root_categories.count(),
            'tree': serializer.data
        })


class ProdmgmtLogicalGroupViewSet(viewsets.ModelViewSet):
    """
    Logical Product Groups for Cross-Cutting Architecture.
    """
    queryset = ProdmgmtLogicalGroup.objects.filter(is_deleted=False, is_active=True).order_by('sort_order', 'name')
    serializer_class = ProdmgmtLogicalGroupSerializer
    permission_classes = [permissions.IsAuthenticated]
    search_fields = ['name', 'code', 'tagline', 'description']


class ProdmgmtProductViewSet(viewsets.ModelViewSet):
    """
    Standardized Product Catalog API supporting multifaceted filters and tree context.
    """
    queryset = ProdmgmtProduct.objects.filter(is_deleted=False).select_related(
        'category', 'category__parent', 'logical_group'
    ).prefetch_related('modules').order_by('sort_order', 'name')
    permission_classes = [permissions.IsAuthenticated]
    search_fields = ['name', 'code', 'tagline', 'overview_description']

    def get_serializer_class(self):
        if self.action in ['retrieve', 'update', 'partial_update']:
            return ProdmgmtProductDetailSerializer
        return ProdmgmtProductListSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        params = self.request.query_params

        # Filter by Category (Direct or Subcategories)
        category_id = params.get('category')
        category_code = params.get('category_code')
        include_subcategories = params.get('include_subcategories', 'true').lower() == 'true'

        if category_id:
            if include_subcategories:
                # Find all children of this category
                sub_ids = list(ProdmgmtCategory.objects.filter(
                    Q(id=category_id) | Q(parent_id=category_id),
                    is_deleted=False
                ).values_list('id', flat=True))
                qs = qs.filter(category_id__in=sub_ids)
            else:
                qs = qs.filter(category_id=category_id)
        elif category_code:
            target_cat = ProdmgmtCategory.objects.filter(code=category_code, is_deleted=False).first()
            if target_cat:
                if include_subcategories:
                    sub_ids = list(ProdmgmtCategory.objects.filter(
                        Q(id=target_cat.id) | Q(parent_id=target_cat.id),
                        is_deleted=False
                    ).values_list('id', flat=True))
                    qs = qs.filter(category_id__in=sub_ids)
                else:
                    qs = qs.filter(category_id=target_cat.id)

        # Filter by Logical Group
        group_id = params.get('logical_group')
        group_code = params.get('group_code')
        if group_id:
            qs = qs.filter(logical_group_id=group_id)
        elif group_code:
            qs = qs.filter(logical_group__code=group_code)

        # Filter by Tier & Deployment
        tier = params.get('standard_tier')
        if tier and tier != 'ALL':
            qs = qs.filter(standard_tier=tier)

        deployment = params.get('deployment_model')
        if deployment and deployment != 'ALL':
            qs = qs.filter(deployment_model=deployment)

        status_param = params.get('status')
        if status_param and status_param != 'ALL':
            qs = qs.filter(status=status_param)

        return qs

    @action(detail=False, methods=['get'], url_path='navigation-overview')
    def get_navigation_overview(self, request):
        """
        Unified payload containing:
        1. Hierarchical Category Tree
        2. Logical Product Groups
        3. Standard Tiers & Deployment Types with counts
        4. Global Catalog Summary Metrics
        """
        root_categories = ProdmgmtCategory.objects.filter(
            parent__isnull=True,
            is_active=True,
            is_deleted=False
        ).order_by('sort_order', 'name')
        tree_serializer = ProdmgmtCategoryTreeSerializer(root_categories, many=True, context={'request': request})

        groups = ProdmgmtLogicalGroup.objects.filter(is_active=True, is_deleted=False).order_by('sort_order')
        groups_serializer = ProdmgmtLogicalGroupSerializer(groups, many=True, context={'request': request})

        # Summary KPIs
        total_products = ProdmgmtProduct.objects.filter(is_deleted=False).count()
        active_products = ProdmgmtProduct.objects.filter(is_deleted=False, status='ACTIVE').count()
        total_modules = ProdmgmtModule.objects.filter(is_deleted=False, is_active=True).count()
        total_categories = ProdmgmtCategory.objects.filter(is_deleted=False, is_active=True).count()

        tier_breakdown = list(
            ProdmgmtProduct.objects.filter(is_deleted=False)
            .values('standard_tier')
            .annotate(count=Count('id'))
            .order_by('-count')
        )

        deployment_breakdown = list(
            ProdmgmtProduct.objects.filter(is_deleted=False)
            .values('deployment_model')
            .annotate(count=Count('id'))
            .order_by('-count')
        )

        return Response({
            'status': 'SUCCESS',
            'metrics': {
                'total_products': total_products,
                'active_products': active_products,
                'total_modules': total_modules,
                'total_categories': total_categories,
            },
            'category_tree': tree_serializer.data,
            'logical_groups': groups_serializer.data,
            'tier_breakdown': tier_breakdown,
            'deployment_breakdown': deployment_breakdown,
        })


class ProdmgmtModuleViewSet(viewsets.ModelViewSet):
    """
    Product Feature Modules API.
    """
    queryset = ProdmgmtModule.objects.filter(is_deleted=False, is_active=True).order_by('sort_order', 'name')
    serializer_class = ProdmgmtModuleSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['product', 'is_core', 'is_license_entitled']
    search_fields = ['name', 'code', 'description']


class ProdmgmtAllocationViewSet(viewsets.ModelViewSet):
    """
    Enterprise License Quota Allocation API.
    """
    queryset = ProdmgmtAllocation.objects.filter(is_deleted=False).select_related(
        'allocator_company', 'recipient_company', 'product'
    ).order_by('-created_at')
    serializer_class = ProdmgmtAllocationSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['allocator_company', 'recipient_company', 'product', 'status']

    def create(self, request, *args, **kwargs):
        allocator_id = request.data.get('allocator_company')
        recipient_id = request.data.get('recipient_company')
        product_id = request.data.get('product')
        quota = request.data.get('allocated_license_quota', 10)
        authorized_modules = request.data.get('authorized_modules', [])
        can_redistribute = request.data.get('can_redistribute', False)
        custom_price = request.data.get('custom_wholesale_price_monthly')

        # Fallback to request user's company if allocator not passed
        if not allocator_id and hasattr(request.user, 'company') and request.user.company:
            allocator_id = request.user.company.id

        allocation, created = ProdmgmtAllocation.objects.update_or_create(
            allocator_company_id=allocator_id,
            recipient_company_id=recipient_id,
            product_id=product_id,
            defaults={
                'allocated_license_quota': quota,
                'authorized_modules': authorized_modules,
                'can_redistribute': can_redistribute,
                'custom_wholesale_price_monthly': custom_price,
                'status': 'ACTIVE',
            }
        )

        serializer = self.get_serializer(allocation)
        return Response(serializer.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

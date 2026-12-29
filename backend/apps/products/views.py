from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.core.exceptions import ValidationError
from django.db import transaction
from .models import Product, ProductModule, ProductAllocation
from .serializers import ProductSerializer, ProductModuleSerializer, ProductAllocationSerializer
from apps.companies.models import Company
from apps.audit_logs.models import AuditLog


class ProductListView(generics.ListCreateAPIView):
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return Product.objects.all().prefetch_related('modules')
        if user.company:
            # Products allocated to this company
            allocated_product_ids = ProductAllocation.objects.filter(
                recipient_company=user.company,
                status='active'
            ).values_list('product_id', flat=True)
            return Product.objects.filter(id__in=allocated_product_ids).prefetch_related('modules')
        return Product.objects.none()

    def perform_create(self, serializer):
        if not self.request.user.is_platform_admin:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only GlobSuite platform administrators can create products.")
        serializer.save()


class ProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'id'

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return Product.objects.all().prefetch_related('modules')
        if user.company:
            allocated_product_ids = ProductAllocation.objects.filter(
                recipient_company=user.company,
                status='active'
            ).values_list('product_id', flat=True)
            return Product.objects.filter(id__in=allocated_product_ids).prefetch_related('modules')
        return Product.objects.none()


class ProductModuleListCreateView(generics.ListCreateAPIView):
    serializer_class = ProductModuleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        product_id = self.kwargs.get('product_id')
        return ProductModule.objects.filter(product_id=product_id)

    def perform_create(self, serializer):
        if not self.request.user.is_platform_admin:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only platform administrators can define product modules.")
        product = get_object_or_404(Product, id=self.kwargs.get('product_id'))
        serializer.save(product=product)


class ProductAllocationListView(generics.ListAPIView):
    serializer_class = ProductAllocationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return ProductAllocation.objects.all().select_related('product', 'allocator_company', 'recipient_company')
        if user.company:
            return ProductAllocation.objects.filter(
                recipient_company=user.company
            ).select_related('product', 'allocator_company', 'recipient_company')
        return ProductAllocation.objects.none()


class ProductAllocateCreateView(APIView):
    """
    Allocates product quota and module rights from allocator to recipient.
    Enforces quota checks and downstream relationship verification.
    """
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        user = request.user
        recipient_id = request.data.get('recipient_company_id')
        product_id = request.data.get('product_id')
        licenses_quota = int(request.data.get('allocated_licenses_quota', 10))
        allowed_modules = request.data.get('allowed_modules', [])
        can_redistribute = bool(request.data.get('can_redistribute', False))
        custom_wholesale_price = request.data.get('custom_wholesale_price')

        recipient = get_object_or_404(Company, id=recipient_id)
        product = get_object_or_404(Product, id=product_id)

        if user.is_platform_admin:
            allocator = Company.objects.filter(company_type__code='product_owner').first()
            if not allocator:
                allocator = recipient.parent_company or recipient
        else:
            allocator = user.company
            if not allocator:
                return Response({'status': 'error', 'message': 'No allocator company linked.'}, status=status.HTTP_400_BAD_REQUEST)

            # Verify recipient is direct child or in downstream
            if recipient.id not in allocator.get_downstream_company_ids():
                return Response({'status': 'error', 'message': 'Target company is not within your downstream distribution network.'}, status=status.HTTP_403_FORBIDDEN)

            # Check if allocator has sufficient remaining quota for this product
            parent_alloc = ProductAllocation.objects.filter(
                recipient_company=allocator,
                product=product,
                status='active'
            ).first()

            if not parent_alloc:
                return Response({'status': 'error', 'message': 'You have not been allocated this product.'}, status=status.HTTP_400_BAD_REQUEST)

            if not parent_alloc.can_redistribute:
                return Response({'status': 'error', 'message': 'You do not have redistribution rights for this product.'}, status=status.HTTP_403_FORBIDDEN)

            if parent_alloc.remaining_quota < licenses_quota:
                return Response({
                    'status': 'error',
                    'message': f'Allocation quota exceeded. You have {parent_alloc.remaining_quota} units available, requested {licenses_quota}.'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Ensure requested modules are a subset of allocator's allowed modules
            if allowed_modules:
                invalid_modules = set(allowed_modules) - set(parent_alloc.allowed_modules)
                if invalid_modules:
                    return Response({
                        'status': 'error',
                        'message': f'Cannot grant unauthorized modules: {list(invalid_modules)}'
                    }, status=status.HTTP_400_BAD_REQUEST)
            else:
                allowed_modules = parent_alloc.allowed_modules

            # Deduct from allocator quota
            parent_alloc.consume_license_quota(licenses_quota)

        allocation, created = ProductAllocation.objects.update_or_create(
            allocator_company=allocator,
            recipient_company=recipient,
            product=product,
            defaults={
                'allocated_licenses_quota': licenses_quota,
                'allowed_modules': allowed_modules,
                'can_redistribute': can_redistribute,
                'custom_wholesale_price': custom_wholesale_price,
                'status': 'active'
            }
        )

        AuditLog.objects.create(
            user=user,
            company=allocator,
            action='PRODUCT_ALLOCATED',
            resource_type='ProductAllocation',
            resource_id=str(allocation.id),
            changes_snapshot={
                'product': product.code,
                'recipient': recipient.name,
                'quota': licenses_quota,
                'modules': allowed_modules
            }
        )

        return Response({
            'status': 'success',
            'message': f'Allocated {licenses_quota} licenses of {product.name} to {recipient.name}.',
            'allocation': ProductAllocationSerializer(allocation).data
        }, status=status.HTTP_201_CREATED)


class AllProductModulesListView(APIView):
    """
    Returns all 70 logistics modules across all suites, with category,
    code, name, is_core, description, and parent product suite information.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        modules = ProductModule.objects.select_related('product').filter(is_active=True).order_by('id')
        data = []
        for m in modules:
            data.append({
                'id': m.id,
                'code': m.code,
                'name': m.name,
                'description': m.description,
                'is_core': m.is_core,
                'is_active': m.is_active,
                'product_id': m.product.id,
                'product_code': m.product.code,
                'product_name': m.product.name,
                'category': m.product.category,
            })
        return Response({
            'status': 'success',
            'total_count': len(data),
            'results': data
        })


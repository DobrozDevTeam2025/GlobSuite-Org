from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.utils import timezone
from .models import Company, CompanyType, CompanyRegistration
from .serializers import (
    CompanySerializer, CompanyTypeSerializer, CompanyRegistrationSerializer, PublicSignupSerializer
)
from apps.accounts.models import PlatformUser
from apps.audit_logs.models import AuditLog


class CompanyTypeListView(generics.ListAPIView):
    queryset = CompanyType.objects.all()
    serializer_class = CompanyTypeSerializer
    permission_classes = [permissions.AllowAny]


class CompanyListView(generics.ListCreateAPIView):
    serializer_class = CompanySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return Company.objects.all().select_related('company_type', 'parent_company')
        if user.company:
            # Return downstream companies
            downstream_ids = user.company.get_downstream_company_ids()
            return Company.objects.filter(id__in=downstream_ids).select_related('company_type', 'parent_company')
        return Company.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        if not user.is_platform_admin and user.company:
            # Ensure parent company is the user's company or downstream
            parent_company = serializer.validated_data.get('parent_company')
            if not parent_company:
                serializer.save(parent_company=user.company)
            else:
                downstream_ids = user.company.get_downstream_company_ids()
                if parent_company.id not in downstream_ids:
                    from rest_framework.exceptions import PermissionDenied
                    raise PermissionDenied("You can only assign parent companies within your own distribution tree.")
                serializer.save()
        else:
            serializer.save()


class CompanyDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CompanySerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'id'

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return Company.objects.all()
        if user.company:
            downstream_ids = user.company.get_downstream_company_ids()
            return Company.objects.filter(id__in=downstream_ids)
        return Company.objects.none()

    def _check_admin_mutation(self, request):
        user = request.user
        if not (getattr(user, 'is_platform_admin', False) or getattr(user, 'is_company_admin', False)):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only authorized administrators can modify or delete company records.")

    def perform_update(self, serializer):
        self._check_admin_mutation(self.request)
        serializer.save()

    def perform_destroy(self, instance):
        self._check_admin_mutation(self.request)
        if not getattr(self.request.user, 'is_platform_admin', False):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only Platform Admins can delete company entities.")
        instance.delete()


class CompanyApproveView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, id):
        company = get_object_or_404(Company, id=id)
        user = request.user

        # Permission check: Platform admin or authorized parent
        if not user.is_platform_admin:
            if not user.company or company.parent_company_id != user.company.id:
                return Response({'status': 'error', 'message': 'Unauthorized to approve this company.'}, status=status.HTTP_403_FORBIDDEN)

        company.status = 'active'
        company.save(update_fields=['status', 'updated_at'])

        # Activate linked users
        PlatformUser.objects.filter(company=company).update(is_active=True, is_verified=True)

        AuditLog.objects.create(
            user=user,
            company=user.company,
            action='COMPANY_APPROVED',
            resource_type='Company',
            resource_id=str(company.id),
            changes_snapshot={'status': 'active'}
        )

        return Response({'status': 'success', 'message': f'Company {company.name} approved and activated successfully.'})


class CompanyRejectView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, id):
        company = get_object_or_404(Company, id=id)
        user = request.user

        if not user.is_platform_admin:
            if not user.company or company.parent_company_id != user.company.id:
                return Response({'status': 'error', 'message': 'Unauthorized to reject this company.'}, status=status.HTTP_403_FORBIDDEN)

        company.status = 'rejected'
        company.save(update_fields=['status', 'updated_at'])

        return Response({'status': 'success', 'message': f'Company {company.name} rejected.'})


class CompanySuspendView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, id):
        company = get_object_or_404(Company, id=id)
        user = request.user

        if not user.is_platform_admin:
            if not user.company or company.id not in user.company.get_downstream_company_ids():
                return Response({'status': 'error', 'message': 'Unauthorized.'}, status=status.HTTP_403_FORBIDDEN)

        # Suspend company and all its downstream companies
        downstream_ids = company.get_downstream_company_ids()
        Company.objects.filter(id__in=downstream_ids).update(status='suspended', updated_at=timezone.now())

        return Response({'status': 'success', 'message': f'Company {company.name} and {len(downstream_ids)} downstream nodes suspended.'})


class CompanyActivateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, id):
        company = get_object_or_404(Company, id=id)
        user = request.user

        if not user.is_platform_admin:
            if not user.company or company.id not in user.company.get_downstream_company_ids():
                return Response({'status': 'error', 'message': 'Unauthorized.'}, status=status.HTTP_403_FORBIDDEN)

        company.status = 'active'
        company.save(update_fields=['status', 'updated_at'])

        return Response({'status': 'success', 'message': f'Company {company.name} reactivated.'})


class DistributionTreeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.is_platform_admin:
            # Root is the GlobSuite product owner or all top-level companies
            root_companies = Company.objects.filter(parent_company__isnull=True, is_deleted=False)
        elif user.company:
            root_companies = Company.objects.filter(id=user.company.id, is_deleted=False)
        else:
            return Response({'tree': []})

        def build_tree_node(company):
            from apps.licenses.models import License
            active_lics = License.objects.filter(company=company, status='active').count()
            expired_lics = License.objects.filter(company=company, status='expired').count()
            allocations = company.allocations_received.filter(status='active').values('product__code', 'product__name')

            children = company.child_companies.filter(is_deleted=False)
            return {
                'id': company.id,
                'name': company.name,
                'code': company.registration_number,
                'company_type': company.company_type.code,
                'company_type_name': company.company_type.name,
                'distribution_level': company.distribution_level,
                'status': company.status,
                'active_licenses': active_lics,
                'expired_licenses': expired_lics,
                'products': list(allocations),
                'children': [build_tree_node(child) for child in children]
            }

        tree_data = [build_tree_node(c) for c in root_companies]
        return Response({'tree': tree_data})


class PublicCompanySignupView(APIView):
    permission_classes = [permissions.AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = PublicSignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        company_type = CompanyType.objects.filter(code=data['company_type_code']).first()
        if not company_type:
            company_type = CompanyType.objects.get(code='end_customer')

        parent_dist = None
        if data.get('parent_distributor_id'):
            parent_dist = Company.objects.filter(id=data['parent_distributor_id']).first()

        # Create registration request
        registration = CompanyRegistration.objects.create(
            company_name=data['company_name'],
            registration_number=data['registration_number'],
            website=data.get('website', ''),
            country=data['country'],
            state=data.get('state', ''),
            city=data.get('city', ''),
            address=data.get('address', ''),
            industry=data.get('industry', 'Logistics'),
            contact_person=data['contact_person'],
            business_email=data['business_email'],
            mobile_number=data['mobile_number'],
            company_type=company_type,
            parent_distributor=parent_dist,
            requested_products=data.get('requested_products', []),
            terms_accepted=True,
            status='pending'
        )

        # Create company in pending status
        new_company = Company.objects.create(
            name=data['company_name'],
            registration_number=data['registration_number'],
            website=data.get('website', ''),
            business_email=data['business_email'],
            phone_number=data['mobile_number'],
            country=data['country'],
            state=data.get('state', ''),
            city=data.get('city', ''),
            address=data.get('address', ''),
            industry=data.get('industry', 'Logistics'),
            company_type=company_type,
            parent_company=parent_dist,
            status='pending'
        )
        registration.created_company = new_company
        registration.save(update_fields=['created_company'])

        # Create Company Administrator User (inactive until company approval)
        admin_user = PlatformUser.objects.create_user(
            email=data['business_email'],
            username=data['business_email'].split('@')[0] + f"_{new_company.id}",
            password=data['password'],
            first_name=data['contact_person'],
            company=new_company,
            is_company_admin=True,
            company_role='COMPANY_ADMIN',
            is_active=False,
            is_verified=False
        )

        return Response({
            'status': 'success',
            'message': 'Company registration submitted successfully. Your application is pending review and approval.',
            'registration_id': registration.id,
            'company_id': new_company.id
        }, status=status.HTTP_201_CREATED)


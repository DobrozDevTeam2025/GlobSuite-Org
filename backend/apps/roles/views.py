from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db import models
from .models import TenantRole, TenantPermission, TenantUserRole
from .serializers import TenantRoleSerializer, TenantPermissionSerializer
from apps.accounts.models import PlatformUser
from apps.companies.models import Company
from apps.audit_logs.models import AuditLog


class PermissionListView(generics.ListAPIView):
    queryset = TenantPermission.objects.all()
    serializer_class = TenantPermissionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        category = self.request.query_params.get('category')
        qs = TenantPermission.objects.all().order_by('category', 'name')
        if category:
            qs = qs.filter(category__iexact=category)
        return qs


class RoleListCreateView(generics.ListCreateAPIView):
    serializer_class = TenantRoleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return TenantRole.objects.all().prefetch_related('permissions')
        if user.company:
            return TenantRole.objects.filter(
                models.Q(company=user.company) | models.Q(company__isnull=True)
            ).prefetch_related('permissions')
        return TenantRole.objects.filter(company__isnull=True).prefetch_related('permissions')

    def perform_create(self, serializer):
        user = self.request.user
        if not user.is_platform_admin and not user.is_company_admin:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only Platform Admins or Company Admins may create roles.")
        if not user.is_platform_admin and user.company:
            role = serializer.save(company=user.company, is_system=False)
        else:
            role = serializer.save()

        AuditLog.objects.create(
            user=user,
            company=role.company or (user.company if user.company else None),
            action='ROLE_CREATED',
            resource_type='TenantRole',
            resource_id=str(role.id),
            changes_snapshot={'name': role.name, 'code': role.code}
        )


class RoleDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TenantRoleSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'id'

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return TenantRole.objects.all().prefetch_related('permissions')
        if user.company:
            return TenantRole.objects.filter(
                models.Q(company=user.company) | models.Q(company__isnull=True)
            ).prefetch_related('permissions')
        return TenantRole.objects.none()

    def perform_update(self, serializer):
        user = self.request.user
        instance = self.get_object()
        if not user.is_platform_admin:
            from rest_framework.exceptions import PermissionDenied
            if not user.is_company_admin or instance.is_system or instance.company_id != user.company_id:
                raise PermissionDenied("Cannot modify system or cross-tenant roles.")
        role = serializer.save()
        AuditLog.objects.create(
            user=user, company=role.company or user.company, action='ROLE_UPDATED',
            resource_type='TenantRole', resource_id=str(role.id),
            changes_snapshot={'name': role.name, 'code': role.code}
        )

    def perform_destroy(self, instance):
        user = self.request.user
        if not user.is_platform_admin:
            from rest_framework.exceptions import PermissionDenied
            if not user.is_company_admin or instance.is_system or instance.company_id != user.company_id:
                raise PermissionDenied("Cannot delete system or cross-tenant roles.")
        AuditLog.objects.create(
            user=user, company=instance.company or user.company, action='ROLE_DELETED',
            resource_type='TenantRole', resource_id=str(instance.id),
            changes_snapshot={'name': instance.name, 'code': instance.code}
        )
        instance.delete()


class ChildUsersListView(APIView):
    """
    Returns platform child users with their current company, roles,
    explicit allowed modules, and effective modules.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.is_platform_admin:
            users_qs = PlatformUser.objects.all().select_related('company').order_by('id')
        elif user.company:
            # Current company + immediate child companies
            downline_ids = list(Company.objects.filter(parent_company=user.company).values_list('id', flat=True))
            users_qs = PlatformUser.objects.filter(
                models.Q(company=user.company) | models.Q(company_id__in=downline_ids)
            ).select_related('company').order_by('id')
        else:
            users_qs = PlatformUser.objects.filter(id=user.id).select_related('company')

        data = []
        for u in users_qs:
            assigned_roles = [
                {'id': ur.role.id, 'name': ur.role.name, 'code': ur.role.code}
                for ur in u.assigned_roles.select_related('role').all()
            ]
            eff_modules = u.get_effective_modules()
            data.append({
                'id': u.id,
                'uuid': str(u.uuid),
                'username': u.username,
                'email': u.email,
                'first_name': u.first_name,
                'last_name': u.last_name,
                'is_platform_admin': u.is_platform_admin,
                'is_company_admin': u.is_company_admin,
                'company_id': u.company.id if u.company else None,
                'company_name': u.company.name if u.company else 'GlobSuite HQ',
                'company_role': u.company_role,
                'is_active': u.is_active,
                'allowed_modules': u.allowed_modules or [],
                'allowed_modules_count': len(u.allowed_modules or []),
                'effective_modules': eff_modules,
                'effective_modules_count': len(eff_modules),
                'assigned_roles': assigned_roles,
            })

        return Response({
            'status': 'success',
            'count': len(data),
            'results': data
        })


class ManageUserModulesView(APIView):
    """
    Allows Super Admin (or authorized company admins) to configure explicit
    module access for child users across all 70 modules.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, user_id):
        target_user = get_object_or_404(PlatformUser, id=user_id)
        current_user = request.user

        if not current_user.is_platform_admin:
            if not current_user.is_company_admin or target_user.company != current_user.company:
                return Response(
                    {'error': 'Only Super Admins or authorized Company Admins can manage child user modules.'},
                    status=status.HTTP_403_FORBIDDEN
                )

        allowed_modules = request.data.get('allowed_modules', [])
        if not isinstance(allowed_modules, list):
            return Response(
                {'error': 'allowed_modules must be a list of module code strings.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        old_modules = target_user.allowed_modules or []
        target_user.allowed_modules = allowed_modules
        target_user.save(update_fields=['allowed_modules', 'updated_at'])

        AuditLog.objects.create(
            user=current_user,
            company=target_user.company or (current_user.company if current_user.company else None),
            action='USER_MODULES_UPDATED',
            resource_type='PlatformUser',
            resource_id=str(target_user.id),
            changes_snapshot={
                'target_username': target_user.username,
                'previous_count': len(old_modules),
                'new_count': len(allowed_modules),
                'new_modules': allowed_modules
            }
        )

        return Response({
            'status': 'success',
            'message': f"Updated module entitlements for user '{target_user.username}'. {len(allowed_modules)} modules active.",
            'user_id': target_user.id,
            'allowed_modules': target_user.allowed_modules,
            'effective_modules': target_user.get_effective_modules()
        })


class ManageUserRolesView(APIView):
    """
    Allows Super Admin / Company Admin to assign/unassign RBAC roles for a user.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, user_id):
        target_user = get_object_or_404(PlatformUser, id=user_id)
        current_user = request.user

        if not current_user.is_platform_admin:
            if not current_user.is_company_admin or target_user.company != current_user.company:
                return Response(
                    {'error': 'You do not have permission to assign roles to this user.'},
                    status=status.HTTP_403_FORBIDDEN
                )

        role_ids = request.data.get('role_ids', [])
        if not isinstance(role_ids, list):
            return Response(
                {'error': 'role_ids must be a list of integer IDs.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if current_user.is_platform_admin:
            roles = TenantRole.objects.filter(id__in=role_ids)
        else:
            roles = TenantRole.objects.filter(id__in=role_ids).filter(
                models.Q(company=current_user.company) | models.Q(company__isnull=True, is_system=False)
            )
            if roles.count() != len(set(role_ids)):
                return Response(
                    {'error': 'Cannot assign cross-tenant or restricted platform roles.'},
                    status=status.HTTP_403_FORBIDDEN
                )
        TenantUserRole.objects.filter(user=target_user).delete()
        TenantUserRole.objects.bulk_create([
            TenantUserRole(user=target_user, role=r) for r in roles
        ])

        AuditLog.objects.create(
            user=current_user,
            company=target_user.company or (current_user.company if current_user.company else None),
            action='USER_ROLES_UPDATED',
            resource_type='PlatformUser',
            resource_id=str(target_user.id),
            changes_snapshot={
                'target_username': target_user.username,
                'assigned_roles': [r.name for r in roles]
            }
        )

        return Response({
            'status': 'success',
            'message': f"Assigned {len(roles)} role(s) to user {target_user.username}.",
            'assigned_roles': [{'id': r.id, 'name': r.name, 'code': r.code} for r in roles]
        })


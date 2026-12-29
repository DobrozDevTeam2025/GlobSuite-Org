"""
GlobSuite Bill of Entry (BOE) Management System
Role-Based Access Control (RBAC), Multi-Tenant Isolation & Scoped Permissions
"""
from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions

from apps.boe.boe_models import BoeRoleScope, BoeSupportElevation


# Section 3.1 Permission Catalogue
BOE_PERMISSIONS = [
    # BOE
    'boe.create', 'boe.view', 'boe.edit_draft', 'boe.submit_review',
    'boe.approve', 'boe.close', 'boe.archive',
    # Declaration
    'declaration.prepare', 'declaration.validate', 'declaration.submit',
    'declaration.amend', 'declaration.withdraw', 'declaration.view_official_response',
    # Documents
    'document.upload', 'document.view', 'document.replace',
    'document.download', 'document.share', 'document.archive',
    # Customs workflow
    'customs.query.respond', 'customs.examination.update',
    'customs.assessment.record', 'customs.release.confirm',
    # Finance
    'duty.view', 'duty.verify', 'payment.record', 'refund.manage',
    'invoice.view', 'financial_hold.release',
    # Compliance
    'classification.review', 'valuation.review', 'origin.review',
    'permit.manage', 'screening.review', 'compliance.override',
    # Administration
    'user.manage', 'role.assign', 'template.manage', 'checklist.manage',
    'reference_data.manage', 'integration.manage', 'report.view', 'audit.view',
]

# Section 3 Role -> Permission Matrix
BOE_ROLE_MATRIX = {
    'PLATFORM_SUPER_ADMIN': [
        'user.manage', 'role.assign', 'template.manage', 'reference_data.manage',
        'integration.manage', 'audit.view', 'report.view',
    ],
    'TENANT_ADMIN': list(BOE_PERMISSIONS),
    'IMPORT_OPS_MANAGER': [
        'boe.create', 'boe.view', 'boe.edit_draft', 'boe.submit_review', 'boe.approve', 'boe.close', 'boe.archive',
        'declaration.prepare', 'declaration.validate', 'declaration.view_official_response',
        'document.upload', 'document.view', 'document.replace', 'document.download', 'document.share',
        'customs.query.respond', 'customs.examination.update', 'customs.release.confirm',
        'duty.view', 'invoice.view', 'permit.manage', 'report.view', 'audit.view',
        'template.manage', 'checklist.manage',
    ],
    'IMPORT_DOC_EXEC': [
        'boe.create', 'boe.view', 'boe.edit_draft', 'boe.submit_review',
        'declaration.prepare', 'declaration.validate', 'declaration.amend', 'declaration.view_official_response',
        'document.upload', 'document.view', 'document.replace', 'document.download',
        'customs.query.respond', 'duty.view', 'invoice.view', 'permit.manage', 'report.view',
    ],
    'CUSTOMS_BROKER': [
        'boe.view', 'boe.submit_review',
        'declaration.prepare', 'declaration.validate', 'declaration.submit',
        'declaration.amend', 'declaration.withdraw', 'declaration.view_official_response',
        'document.upload', 'document.view', 'document.download',
        'customs.query.respond', 'customs.examination.update', 'customs.assessment.record',
        'customs.release.confirm', 'duty.view', 'report.view',
    ],
    'CUSTOMS_SUPERVISOR': [
        'boe.view', 'boe.approve', 'boe.close',
        'declaration.validate', 'declaration.submit', 'declaration.amend',
        'declaration.withdraw', 'declaration.view_official_response',
        'document.view', 'document.download', 'document.share',
        'customs.query.respond', 'customs.examination.update', 'customs.assessment.record',
        'customs.release.confirm', 'duty.view', 'duty.verify',
        'classification.review', 'valuation.review', 'origin.review',
        'report.view', 'audit.view',
    ],
    'COMPLIANCE_OFFICER': [
        'boe.view', 'declaration.validate', 'declaration.view_official_response',
        'document.view', 'document.download',
        'classification.review', 'valuation.review', 'origin.review',
        'permit.manage', 'screening.review', 'compliance.override',
        'reference_data.manage', 'checklist.manage', 'report.view', 'audit.view',
    ],
    'FINANCE_USER': [
        'boe.view', 'declaration.view_official_response',
        'document.upload', 'document.view', 'document.download',
        'duty.view', 'duty.verify', 'payment.record', 'refund.manage',
        'invoice.view', 'financial_hold.release', 'report.view', 'audit.view',
    ],
    'WAREHOUSE_USER': [
        'boe.view', 'document.view', 'document.download',
        'customs.examination.update', 'customs.release.confirm', 'report.view',
    ],
    'IMPORTER_CUSTOMER': [
        'boe.create', 'boe.view', 'boe.approve',
        'document.upload', 'document.view', 'document.download',
        'customs.query.respond', 'duty.view', 'invoice.view', 'report.view',
    ],
    'AUDITOR_READONLY': [
        'boe.view', 'declaration.view_official_response',
        'document.view', 'document.download', 'duty.view', 'invoice.view',
        'report.view', 'audit.view',
    ],
}


class BoeRbacService:
    """Evaluates tenant isolation, support elevation, role scopes, and granular permissions."""

    @staticmethod
    def get_active_elevation(user, company_id):
        if not user or not user.is_authenticated or not user.is_platform_admin:
            return None
        now = timezone.now()
        return BoeSupportElevation.objects.filter(
            support_user=user,
            target_company_id=company_id,
            is_active=True,
            revoked_at__isnull=True,
            expires_at__gt=now,
        ).first()

    @staticmethod
    def get_user_scopes(user, company_id=None):
        if not user or not user.is_authenticated:
            return BoeRoleScope.objects.none()
        now = timezone.now()
        qs = BoeRoleScope.objects.filter(
            user=user,
            is_active=True,
            valid_from__lte=now,
        ).filter(Q(valid_until__isnull=True) | Q(valid_until__gt=now))
        if company_id is not None:
            qs = qs.filter(company_id=company_id)
        elif getattr(user, 'company_id', None):
            qs = qs.filter(company_id=user.company_id)
        return qs

    @classmethod
    def get_effective_permissions(cls, user, company_id=None):
        if not user or not user.is_authenticated:
            return set()
        perms = set()
        if user.is_platform_admin:
            perms.update(BOE_ROLE_MATRIX['PLATFORM_SUPER_ADMIN'])
            if company_id and cls.get_active_elevation(user, company_id):
                perms.update(BOE_PERMISSIONS)
            return perms

        target_company_id = company_id or getattr(user, 'company_id', None)
        if not target_company_id:
            return set()

        scopes = list(cls.get_user_scopes(user, target_company_id))
        if scopes:
            for scope in scopes:
                perms.update(BOE_ROLE_MATRIX.get(scope.boe_role_code, []))
                if scope.permissions_override:
                    perms.update(scope.permissions_override)
            return perms

        # Fallback for existing GlobSuite company admins or TenantRole assignments
        if getattr(user, 'is_company_admin', False) or getattr(user, 'company_role', None) in (
            'COMPANY_OWNER', 'COMPANY_ADMIN', 'MASTER_DIST_ADMIN'
        ):
            perms.update(BOE_ROLE_MATRIX['TENANT_ADMIN'])
            return perms

        # Check TenantUserRole permissions
        for ur in user.assigned_roles.select_related('role').prefetch_related('role__permissions').all():
            for p in ur.role.permissions.all():
                if p.code.startswith('boe.') or p.code.startswith('declaration.') or p.code.startswith('document.') or p.code in BOE_PERMISSIONS:
                    perms.add(p.code)

        # Standard company employee without explicit scope gets no silent write permissions
        if not perms and getattr(user, 'company_role', None) in ('MANAGER',):
            perms.update(BOE_ROLE_MATRIX['IMPORT_OPS_MANAGER'])

        return perms

    @classmethod
    def get_effective_roles(cls, user, company_id=None):
        if not user or not user.is_authenticated:
            return []
        if user.is_platform_admin:
            return ['PLATFORM_SUPER_ADMIN']
        scopes = list(cls.get_user_scopes(user, company_id))
        if scopes:
            return list({s.boe_role_code for s in scopes})
        if getattr(user, 'is_company_admin', False) or getattr(user, 'company_role', None) in (
            'COMPANY_OWNER', 'COMPANY_ADMIN', 'MASTER_DIST_ADMIN'
        ):
            return ['TENANT_ADMIN']
        return []

    @classmethod
    def has_permission(cls, user, perm_code, company_id=None):
        if not user or not user.is_authenticated:
            return False
        if user.is_platform_admin:
            # Global platform services without tenant record access unless active elevation exists
            if company_id and company_id != getattr(user, 'company_id', None):
                if cls.get_active_elevation(user, company_id):
                    return True
                return False
            if company_id is None and BoeSupportElevation.objects.filter(
                support_user=user,
                is_active=True,
                revoked_at__isnull=True,
                expires_at__gt=timezone.now(),
            ).exists():
                return True
            return perm_code in BOE_ROLE_MATRIX['PLATFORM_SUPER_ADMIN']
        return perm_code in cls.get_effective_permissions(user, company_id)

    @classmethod
    def can_access_company(cls, user, company_id):
        if not user or not user.is_authenticated:
            return False
        if user.company_id and user.company_id == company_id:
            return True
        if user.is_platform_admin:
            return cls.get_active_elevation(user, company_id) is not None
        return False

    @classmethod
    def scope_queryset(cls, qs, user, entity_kind='declaration', allow_global_templates=False):
        """Enforces strict tenant, branch, customs office, and customer/broker row-level isolation."""
        if not user or not user.is_authenticated:
            return qs.none()

        if user.is_platform_admin:
            now = timezone.now()
            elevated_company_ids = list(
                BoeSupportElevation.objects.filter(
                    support_user=user,
                    is_active=True,
                    revoked_at__isnull=True,
                    expires_at__gt=now,
                ).values_list('target_company_id', flat=True)
            )
            if allow_global_templates:
                if elevated_company_ids:
                    return qs.filter(Q(company__isnull=True) | Q(company_id__in=elevated_company_ids))
                return qs.filter(company__isnull=True)
            if elevated_company_ids:
                return qs.filter(company_id__in=elevated_company_ids)
            if user.company_id:
                return qs.filter(company_id=user.company_id)
            return qs.none()

        if not user.company_id:
            return qs.none()

        if allow_global_templates:
            qs = qs.filter(Q(company_id=user.company_id) | Q(company__isnull=True))
        else:
            qs = qs.filter(company_id=user.company_id)

        scopes = list(cls.get_user_scopes(user, user.company_id))
        if not scopes:
            return qs

        # Apply branch, customs office, and customer/broker scoping
        row_filter = Q()
        has_unrestricted_scope = False
        for scope in scopes:
            if scope.boe_role_code in ('TENANT_ADMIN', 'IMPORT_OPS_MANAGER', 'COMPLIANCE_OFFICER', 'FINANCE_USER', 'AUDITOR_READONLY', 'CUSTOMS_SUPERVISOR'):
                if not scope.branch_code and not scope.customs_office_code and not scope.customer_party_id:
                    has_unrestricted_scope = True
                    break

            sub_q = Q()
            if scope.branch_code and hasattr(qs.model, 'branch_code'):
                sub_q &= Q(branch_code=scope.branch_code)
            if scope.customs_office_code and hasattr(qs.model, 'customs_office_code'):
                sub_q &= Q(customs_office_code=scope.customs_office_code)
            if scope.boe_role_code == 'IMPORTER_CUSTOMER' and scope.customer_party_id:
                if entity_kind == 'import_file':
                    sub_q &= Q(importer_id=scope.customer_party_id)
                elif entity_kind == 'declaration':
                    sub_q &= Q(importer_party_id=scope.customer_party_id)
                elif entity_kind == 'child_of_declaration':
                    sub_q &= Q(declaration__importer_party_id=scope.customer_party_id)
                elif entity_kind == 'document':
                    sub_q &= (
                        Q(declaration__importer_party_id=scope.customer_party_id) |
                        Q(import_file__importer_id=scope.customer_party_id)
                    )
            if scope.boe_role_code == 'CUSTOMS_BROKER':
                if entity_kind == 'declaration':
                    sub_q &= (Q(broker_assignments__assigned_user=user) | Q(broker_party__isnull=False))
            row_filter |= sub_q

        if has_unrestricted_scope:
            return qs
        return qs.filter(row_filter).distinct()


class BoeScopedPermission(permissions.BasePermission):
    """
    DRF Permission class checking authentication, tenant isolation, and view-defined `required_permission`.
    """

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        # Allow global reference reads for authenticated tenant users where explicitly configured
        if getattr(view, 'allow_global_reference_read', False) and request.method in permissions.SAFE_METHODS:
            if request.user.company_id or request.user.is_platform_admin:
                return True

        required = None
        perm_map = getattr(view, 'permission_map', None)
        if perm_map:
            action = getattr(view, 'action', None)
            required = perm_map.get(action) or perm_map.get(request.method)
        if not required:
            required = getattr(view, 'required_permission', None)

        if not required:
            return bool(request.user.company_id or request.user.is_platform_admin)

        if isinstance(required, (list, tuple)):
            return any(BoeRbacService.has_permission(request.user, code, request.user.company_id) for code in required)
        return BoeRbacService.has_permission(request.user, required, request.user.company_id)

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False

        obj_company_id = getattr(obj, 'company_id', None)
        if obj_company_id is None:
            # Global template: read allowed for authenticated users, write only for platform admin
            if request.method in permissions.SAFE_METHODS:
                return True
            return bool(request.user.is_platform_admin)

        if not BoeRbacService.can_access_company(request.user, obj_company_id):
            return False

        required = None
        perm_map = getattr(view, 'permission_map', None)
        if perm_map:
            action = getattr(view, 'action', None)
            required = perm_map.get(action) or perm_map.get(request.method)
        if not required:
            required = getattr(view, 'required_permission', None)
        if not required:
            return True

        if isinstance(required, (list, tuple)):
            return any(BoeRbacService.has_permission(request.user, code, obj_company_id) for code in required)
        return BoeRbacService.has_permission(request.user, required, obj_company_id)

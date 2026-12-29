from django.db.models import Q
from rest_framework import permissions

from apps.fms.fms_models import FmsRoleScope


FMS_ALL_PERMS = {
    'fms.view', 'fms.create', 'fms.edit', 'fms.archive', 'fms.dispatch',
    'fms.safety_ground', 'fms.maintenance', 'fms.finance', 'fms.export',
    'fms.audit', 'fms.admin',
}

FMS_ROLE_PERMISSIONS = {
    'PLATFORM_SUPER_ADMIN': FMS_ALL_PERMS,
    'COMPANY_ADMIN': FMS_ALL_PERMS,
    'ENTERPRISE_FLEET_DIRECTOR': {
        'fms.view', 'fms.create', 'fms.edit', 'fms.archive', 'fms.dispatch',
        'fms.safety_ground', 'fms.maintenance', 'fms.finance', 'fms.export', 'fms.audit',
    },
    'REGIONAL_FLEET_VP': {
        'fms.view', 'fms.create', 'fms.edit', 'fms.dispatch', 'fms.safety_ground',
        'fms.maintenance', 'fms.finance', 'fms.export',
    },
    'FLEET_OPERATIONS_MANAGER': {
        'fms.view', 'fms.create', 'fms.edit', 'fms.archive', 'fms.dispatch',
        'fms.maintenance', 'fms.export',
    },
    'DEPOT_YARD_MANAGER': {'fms.view', 'fms.create', 'fms.edit', 'fms.dispatch'},
    'FLEET_DISPATCH_PLANNER': {'fms.view', 'fms.create', 'fms.edit', 'fms.dispatch'},
    'REALTIME_CONTROL_TOWER_OP': {'fms.view', 'fms.edit', 'fms.dispatch'},
    'TELEMATICS_IOT_ADMIN': {'fms.view', 'fms.create', 'fms.edit', 'fms.admin'},
    'COMMERCIAL_DRIVER': {'fms.view', 'fms.create'},
    'OWNER_OPERATOR_PARTNER': {'fms.view', 'fms.create'},
    'WORKSHOP_SERVICE_MANAGER': {'fms.view', 'fms.create', 'fms.edit', 'fms.maintenance', 'fms.safety_ground'},
    'FLEET_TECHNICIAN_MECHANIC': {'fms.view', 'fms.edit', 'fms.maintenance'},
    'TYRE_ASSET_SPECIALIST': {'fms.view', 'fms.create', 'fms.edit', 'fms.maintenance'},
    'SAFETY_COMPLIANCE_OFFICER': {'fms.view', 'fms.create', 'fms.edit', 'fms.safety_ground', 'fms.audit', 'fms.export'},
    'VIDEO_COACHING_SUPERVISOR': {'fms.view', 'fms.edit', 'fms.export'},
    'DANGEROUS_GOODS_ADR_OFFICER': {'fms.view', 'fms.create', 'fms.edit', 'fms.safety_ground'},
    'COLD_CHAIN_QUALITY_OFFICER': {'fms.view', 'fms.create', 'fms.edit', 'fms.export'},
    'FUEL_ENERGY_MANAGER': {'fms.view', 'fms.create', 'fms.edit', 'fms.finance', 'fms.export'},
    'TOLL_PERMIT_COORDINATOR': {'fms.view', 'fms.create', 'fms.edit', 'fms.finance'},
    'FLEET_PROCUREMENT_MANAGER': {'fms.view', 'fms.create', 'fms.edit', 'fms.archive', 'fms.finance'},
    'FLEET_FINANCE_CONTROLLER': {'fms.view', 'fms.edit', 'fms.finance', 'fms.export'},
    'ESG_CARBON_OFFICER': {'fms.view', 'fms.create', 'fms.export'},
    'FMS_AUDITOR_READONLY': {'fms.view', 'fms.audit', 'fms.export'},
    'CLAIMS_INSURANCE_OFFICER': {'fms.view', 'fms.create', 'fms.edit', 'fms.finance', 'fms.export'},
    'DRIVER_MANAGER': {'fms.view', 'fms.create', 'fms.edit', 'fms.dispatch', 'fms.export'},
    'CUSTOMER_PARTNER_VIEWER': {'fms.view'},
    'INTEGRATION_SERVICE_ACCOUNT': {'fms.view', 'fms.create', 'fms.edit'},
    'AUDITOR': {'fms.view', 'fms.audit'},
    'VIEWER': {'fms.view'},
}


class FmsRbacService:
    """Tenant + 24-role RBAC + ABAC queryset scoping service."""

    @classmethod
    def get_scopes(cls, user):
        if not user or not user.is_authenticated:
            return []
        return list(FmsRoleScope.objects.filter(user=user, is_active=True).select_related('depot', 'driver'))

    @classmethod
    def has_perm(cls, user, perm_code: str) -> bool:
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser or getattr(user, 'is_platform_admin', False):
            return True

        scopes = cls.get_scopes(user)
        if scopes:
            for sc in scopes:
                if perm_code in FMS_ROLE_PERMISSIONS.get(sc.role_code, set()):
                    return True
            return False

        user_roles = user.assigned_roles.select_related('role').all() if hasattr(user, 'assigned_roles') else []
        role_codes = [ur.role.code for ur in user_roles]
        if role_codes:
            for code in role_codes:
                if code in FMS_ROLE_PERMISSIONS and perm_code in FMS_ROLE_PERMISSIONS[code]:
                    return True
            # If user has non-FMS tenant roles and is company admin, allow company ops
            if getattr(user, 'is_company_admin', False):
                return True

        company_role = getattr(user, 'company_role', '')
        if company_role in ('AUDITOR', 'VIEWER'):
            return perm_code == 'fms.view'

        # Default authenticated tenant user with company assignment
        return getattr(user, 'company_id', None) is not None

    @classmethod
    def scope_queryset(cls, qs, user, scope_kind: str = 'company_direct'):
        if not user or not user.is_authenticated:
            return qs.none()

        is_super = user.is_superuser or getattr(user, 'is_platform_admin', False)
        company_id = getattr(user, 'company_id', None)

        if hasattr(qs.model, 'is_deleted'):
            qs = qs.filter(is_deleted=False)

        if not is_super:
            if not company_id:
                return qs.none()
            if scope_kind == 'company_direct':
                qs = qs.filter(company_id=company_id)
            elif scope_kind == 'vehicle_child':
                qs = qs.filter(vehicle__company_id=company_id)
            elif scope_kind == 'trailer_child':
                qs = qs.filter(trailer__company_id=company_id)
            elif scope_kind == 'driver_child':
                qs = qs.filter(driver__company_id=company_id)
            elif scope_kind == 'depot_child':
                qs = qs.filter(depot__company_id=company_id)
            elif scope_kind == 'global_or_company':
                if hasattr(qs.model, 'company_id'):
                    qs = qs.filter(Q(company_id=company_id) | Q(company__isnull=True))

        scopes = cls.get_scopes(user)
        if not scopes or is_super:
            return qs

        unrestricted_roles = {
            'COMPANY_ADMIN', 'ENTERPRISE_FLEET_DIRECTOR', 'PLATFORM_SUPER_ADMIN',
            'FMS_AUDITOR_READONLY', 'ESG_CARBON_OFFICER',
        }
        abac_q = Q()
        unrestricted = False
        for sc in scopes:
            if sc.role_code in unrestricted_roles and not sc.depot_id and not sc.driver_id:
                unrestricted = True
                break
            sub = Q()
            if sc.depot_id:
                if hasattr(qs.model, 'depot_id'):
                    sub &= Q(depot_id=sc.depot_id)
                elif hasattr(qs.model, 'home_depot_id'):
                    sub &= Q(home_depot_id=sc.depot_id)
                elif hasattr(qs.model, 'vehicle'):
                    sub &= Q(vehicle__depot_id=sc.depot_id)
            if sc.driver_id:
                if hasattr(qs.model, 'assigned_driver_id'):
                    sub &= Q(assigned_driver_id=sc.driver_id)
                elif hasattr(qs.model, 'driver_id'):
                    sub &= Q(driver_id=sc.driver_id)
                elif qs.model.__name__ == 'FmsDriver':
                    sub &= Q(id=sc.driver_id)
            abac_q |= sub

        return qs if unrestricted else qs.filter(abac_q).distinct()


class IsFmsScopedUser(permissions.BasePermission):
    """Enforces tenant isolation, 24-role RBAC permissions, and ABAC object bounds."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_superuser or getattr(request.user, 'is_platform_admin', False):
            return True
        if not getattr(request.user, 'company_id', None):
            return False

        perm_map = getattr(view, 'fms_permission_map', None)
        action = getattr(view, 'action', None)
        required = None
        if perm_map:
            required = perm_map.get(action) or perm_map.get(request.method)
        if not required:
            if request.method in permissions.SAFE_METHODS:
                required = 'fms.view'
            elif request.method == 'POST':
                required = 'fms.create'
            elif request.method in ('PUT', 'PATCH'):
                required = 'fms.edit'
            elif request.method == 'DELETE':
                required = 'fms.archive'
            else:
                required = 'fms.view'
        return FmsRbacService.has_perm(request.user, required)

    def has_object_permission(self, request, view, obj):
        if request.user.is_superuser or getattr(request.user, 'is_platform_admin', False):
            return True
        company_id = getattr(request.user, 'company_id', None)
        if not company_id:
            return False

        obj_company_id = getattr(obj, 'company_id', None)
        if obj_company_id is not None:
            if obj_company_id != company_id:
                return False
        elif getattr(obj, 'vehicle', None) is not None and obj.vehicle.company_id:
            if obj.vehicle.company_id != company_id:
                return False
        elif getattr(obj, 'driver', None) is not None and obj.driver.company_id:
            if obj.driver.company_id != company_id:
                return False
        elif getattr(obj, 'depot', None) is not None and obj.depot.company_id:
            if obj.depot.company_id != company_id:
                return False
        return True

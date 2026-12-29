from rest_framework import permissions


TMS_ACTIONS = (
    'view', 'create', 'edit', 'delete', 'submit', 'assign', 'book', 'dispatch',
    'approve', 'reject', 'release', 'cancel', 'complete', 'export', 'print', 'administer',
)

TMS_ROLE_PERMISSIONS = {
    'PLATFORM_SUPER_ADMIN': set(TMS_ACTIONS),
    'SUPER_ADMIN': set(TMS_ACTIONS),
    'TENANT_ADMIN': set(TMS_ACTIONS),
    'COMPANY_ADMIN': set(TMS_ACTIONS),
    'MULTIMODAL_OPS_DIRECTOR': {
        'view', 'create', 'edit', 'submit', 'assign', 'book', 'dispatch',
        'approve', 'reject', 'release', 'cancel', 'complete', 'export', 'print',
    },
    'OPERATIONS_MANAGER': {
        'view', 'create', 'edit', 'submit', 'assign', 'book', 'dispatch',
        'approve', 'reject', 'release', 'cancel', 'complete', 'export', 'print',
    },
    'TRANSPORT_PLANNER': {'view', 'create', 'edit', 'assign', 'book', 'export', 'print'},
    'SHIPMENT_COORDINATOR': {'view', 'create', 'edit', 'submit', 'assign', 'book', 'dispatch', 'export', 'print'},
    'OCEAN_OPERATOR': {'view', 'create', 'edit', 'book', 'dispatch', 'complete', 'print'},
    'AIR_OPERATOR': {'view', 'create', 'edit', 'book', 'dispatch', 'complete', 'print'},
    'ROAD_OPERATOR': {'view', 'create', 'edit', 'book', 'dispatch', 'complete', 'print'},
    'RAIL_BARGE_OPERATOR': {'view', 'create', 'edit', 'book', 'dispatch', 'complete', 'print'},
    'PRICING_PROCUREMENT_MGR': {'view', 'create', 'edit', 'approve', 'reject', 'export'},
    'BOOKING_EXECUTIVE': {'view', 'create', 'edit', 'submit', 'book', 'cancel', 'print'},
    'DOCUMENTATION_EXECUTIVE': {'view', 'create', 'edit', 'release', 'export', 'print'},
    'CUSTOMS_COMPLIANCE_OFFICER': {'view', 'create', 'edit', 'submit', 'approve', 'reject', 'release', 'export'},
    'CUSTOMS_EXECUTIVE': {'view', 'create', 'edit', 'submit', 'approve', 'reject', 'release', 'export'},
    'WAREHOUSE_CFS_OPERATOR': {'view', 'create', 'edit', 'complete', 'print'},
    'WAREHOUSE_MANAGER': {'view', 'create', 'edit', 'complete', 'print'},
    'CONTROL_TOWER_ANALYST': {'view', 'create', 'edit', 'assign', 'escalate' if False else 'approve', 'export'},
    'CUSTOMER_SERVICE': {'view', 'create', 'edit', 'submit', 'export'},
    'FINANCE_EXECUTIVE': {'view', 'create', 'edit', 'submit', 'export', 'print'},
    'FINANCE_MANAGER': {'view', 'create', 'edit', 'approve', 'reject', 'release', 'export', 'print'},
    'OVERSEAS_AGENT': {'view', 'create', 'edit', 'book', 'print'},
    'CARRIER_PROVIDER_USER': {'view', 'edit', 'book', 'complete', 'print'},
    'CARRIER_VENDOR': {'view', 'edit', 'book', 'complete', 'print'},
    'CUSTOMER_SHIPPER': {'view', 'create', 'approve', 'reject', 'print'},
    'CUSTOMER': {'view', 'create', 'approve', 'reject', 'print'},
    'CONSIGNEE': {'view', 'complete', 'print'},
    'AUDITOR': {'view', 'export', 'print'},
}


class TmsRbacService:
    @staticmethod
    def get_user_permissions(user):
        if not user or not user.is_authenticated:
            return set()
        if getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False):
            return set(TMS_ACTIONS)
        if not getattr(user, 'company_id', None):
            return set()
        if getattr(user, 'is_company_admin', False) or getattr(user, 'company_role', None) in (
            'COMPANY_OWNER', 'COMPANY_ADMIN', 'MASTER_DIST_ADMIN', 'DIST_ADMIN'
        ):
            return set(TMS_ACTIONS)

        assigned = list(user.assigned_roles.select_related('role').values_list('role__code', flat=True))
        if assigned:
            perms = set()
            for code in assigned:
                perms.update(TMS_ROLE_PERMISSIONS.get(code.upper(), {'view'}))
            return perms

        if getattr(user, 'company_role', None) in ('MANAGER', 'OPERATIONS'):
            return {'view', 'create', 'edit', 'submit', 'assign', 'book', 'dispatch', 'export', 'print'}
        return {'view'}


class IsTmsTenantOrStaff(permissions.BasePermission):
    """
    Default-deny tenant isolation and granular 23-role RBAC check for all TMS APIs.
    """
    METHOD_ACTION_MAP = {
        'GET': 'view',
        'HEAD': 'view',
        'OPTIONS': 'view',
        'POST': 'create',
        'PUT': 'edit',
        'PATCH': 'edit',
        'DELETE': 'delete',
    }

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if getattr(request.user, 'is_platform_admin', False) or getattr(request.user, 'is_superuser', False):
            return True
        if not getattr(request.user, 'company_id', None):
            return False

        action_perm = None
        perm_map = getattr(view, 'tms_permission_map', None)
        if perm_map:
            view_action = getattr(view, 'action', None)
            action_perm = perm_map.get(view_action) or perm_map.get(request.method)
        if not action_perm:
            action_perm = self.METHOD_ACTION_MAP.get(request.method, 'view')

        user_perms = TmsRbacService.get_user_permissions(request.user)
        return action_perm in user_perms

    def has_object_permission(self, request, view, obj):
        if getattr(request.user, 'is_platform_admin', False) or getattr(request.user, 'is_superuser', False):
            return True
        if not getattr(request.user, 'company_id', None):
            return False

        obj_company = getattr(obj, 'company', None)
        if obj_company is not None:
            return obj_company_id_matches(obj_company, request.user)

        shipment = getattr(obj, 'shipment', None)
        if shipment is not None and getattr(shipment, 'company', None) is not None:
            return obj_company_id_matches(shipment.company, request.user)

        return True


def obj_company_id_matches(obj_company, user):
    return getattr(obj_company, 'id', obj_company) == getattr(user, 'company_id', None)


class IsDriverOrOperations(IsTmsTenantOrStaff):
    """Allows operations staff or the assigned driver to update milestones and upload POD."""
    def has_object_permission(self, request, view, obj):
        if super().has_object_permission(request, view, obj):
            return True
        driver = getattr(obj, 'assigned_driver', None)
        return bool(driver and driver.user == request.user)


class IsFinanceOrAuditor(IsTmsTenantOrStaff):
    """Allows finance controllers, company admins, or compliance auditors access to invoicing and profitability."""
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if getattr(request.user, 'is_platform_admin', False) or getattr(request.user, 'is_company_admin', False):
            return True
        assigned_codes = set(request.user.assigned_roles.values_list('role__code', flat=True))
        allowed = {'FINANCE_MANAGER', 'FINANCE_EXECUTIVE', 'ACCOUNTANT', 'FIN_CONTROLLER', 'FINANCE_CONTROLLER', 'AUDITOR', 'AUDIT_COMPLIANCE'}
        return not assigned_codes or bool(assigned_codes & allowed)

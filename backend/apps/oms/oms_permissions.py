from rest_framework import permissions

OMS_PERMISSION_ACTIONS = [
    'View', 'Create', 'Edit', 'Submit', 'Approve', 'Reject', 'Release',
    'Allocate', 'Fulfil', 'Cancel', 'Amend', 'Invoice', 'Return',
    'Export', 'Print', 'Configure', 'Manage',
]

OMS_ROLE_PERMISSIONS = {
    'Platform Super Admin': set(OMS_PERMISSION_ACTIONS),
    'Company Admin': set(OMS_PERMISSION_ACTIONS),
    'Global OMS Administrator': set(OMS_PERMISSION_ACTIONS),
    'Order Management Manager': {
        'View', 'Create', 'Edit', 'Submit', 'Approve', 'Reject', 'Release',
        'Allocate', 'Fulfil', 'Cancel', 'Amend', 'Return', 'Export', 'Print',
    },
    'Order Entry Executive': {'View', 'Create', 'Edit', 'Submit', 'Amend', 'Print'},
    'Sales / Account Manager': {'View', 'Create', 'Edit', 'Submit', 'Approve', 'Export', 'Print'},
    'Customer Service Executive': {'View', 'Create', 'Edit', 'Return', 'Amend', 'Export', 'Print'},
    'Credit Controller': {'View', 'Approve', 'Reject', 'Release', 'Export'},
    'Pricing / Commercial Manager': {'View', 'Create', 'Edit', 'Approve', 'Reject', 'Export'},
    'Inventory Planner': {'View', 'Allocate', 'Fulfil', 'Export'},
    'Warehouse Manager': {'View', 'Allocate', 'Fulfil', 'Release', 'Export', 'Print'},
    'Warehouse Operator': {'View', 'Fulfil', 'Print'},
    'Procurement / Buyer': {'View', 'Create', 'Edit', 'Fulfil', 'Export'},
    'Logistics Coordinator': {'View', 'Fulfil', 'Release', 'Export', 'Print'},
    'Freight Forwarder / Agent User': {'View', 'Fulfil', 'Print'},
    'Trade Compliance Officer': {'View', 'Approve', 'Reject', 'Release', 'Export', 'Print'},
    'Finance / Billing User': {'View', 'Approve', 'Invoice', 'Export', 'Print'},
    'Returns / Claims Officer': {'View', 'Create', 'Edit', 'Approve', 'Return', 'Export'},
    'Customer Portal User': {'View', 'Create', 'Submit', 'Return', 'Print'},
    'Supplier Portal User': {'View', 'Fulfil', 'Print'},
    'Auditor / Read-only User': {'View', 'Export', 'Print'},
    'Integration Service Account': {'View', 'Create', 'Submit', 'Fulfil'},
}

OMS_DEFAULT_ROLE_MAP = {
    'SUPER_ADMIN': 'Platform Super Admin',
    'PLATFORM_ADMIN': 'Platform Super Admin',
    'COMPANY_ADMIN': 'Company Admin',
    'COMPANY_OWNER': 'Company Admin',
    'OMS_ADMIN': 'Global OMS Administrator',
    'OMS_MANAGER': 'Order Management Manager',
    'ORDER_ENTRY': 'Order Entry Executive',
    'CREDIT': 'Credit Controller',
    'PRICING': 'Pricing / Commercial Manager',
    'COMPLIANCE': 'Trade Compliance Officer',
    'FINANCE': 'Finance / Billing User',
    'CUSTOMER': 'Customer Portal User',
    'SUPPLIER': 'Supplier Portal User',
    'AUDITOR': 'Auditor / Read-only User',
    'EMPLOYEE': 'Order Management Manager',
}


def resolve_user_oms_role(user):
    if not user or not getattr(user, 'is_authenticated', False):
        return None
    if getattr(user, 'is_superuser', False) or getattr(user, 'is_platform_admin', False):
        return 'Platform Super Admin'

    assigned_mgr = getattr(user, 'assigned_roles', None)
    if assigned_mgr is not None:
        for tr in assigned_mgr.select_related('role').all():
            if tr.role.name in OMS_ROLE_PERMISSIONS:
                return tr.role.name
            norm = tr.role.name.replace('/', ' / ').replace('  ', ' ')
            if norm in OMS_ROLE_PERMISSIONS:
                return norm
            code_u = tr.role.code.replace('OMS_', '').upper()
            if code_u in OMS_DEFAULT_ROLE_MAP:
                return OMS_DEFAULT_ROLE_MAP[code_u]

    if getattr(user, 'is_company_admin', False):
        return 'Company Admin'

    key = (getattr(user, 'platform_role', None) or getattr(user, 'company_role', None) or '').upper()
    return OMS_DEFAULT_ROLE_MAP.get(key, 'Order Management Manager' if getattr(user, 'company_id', None) else 'Customer Portal User')


def user_has_oms_permission(user, action_name):
    role_name = resolve_user_oms_role(user)
    if not role_name:
        return False
    return action_name in OMS_ROLE_PERMISSIONS.get(role_name, set())


class IsOmsTenantAuthorized(permissions.BasePermission):
    """Enforces tenant ownership + 22-role OMS RBAC on all endpoints."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if not (getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False) or getattr(user, 'company_id', None)):
            return False

        if request.method in permissions.SAFE_METHODS:
            return user_has_oms_permission(user, 'View')
        if request.method == 'POST':
            return (
                user_has_oms_permission(user, 'Create')
                or user_has_oms_permission(user, 'Submit')
                or user_has_oms_permission(user, 'Fulfil')
                or user_has_oms_permission(user, 'Approve')
                or user_has_oms_permission(user, 'Release')
            )
        if request.method in ('PUT', 'PATCH'):
            return user_has_oms_permission(user, 'Edit') or user_has_oms_permission(user, 'Amend')
        if request.method == 'DELETE':
            return user_has_oms_permission(user, 'Cancel') or user_has_oms_permission(user, 'Manage')
        return False

    def has_object_permission(self, request, view, obj):
        user = request.user
        if getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False):
            return True
        cid = getattr(user, 'company_id', None)
        if hasattr(obj, 'company_id'):
            return obj.company_id == cid
        if hasattr(obj, 'order') and hasattr(obj.order, 'company_id'):
            return obj.order.company_id == cid
        return False

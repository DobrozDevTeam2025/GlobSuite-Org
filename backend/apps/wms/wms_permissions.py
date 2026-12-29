from rest_framework import permissions

WMS_PERMISSION_ACTIONS = [
    'View', 'Create', 'Edit', 'Archive', 'Assign', 'Execute',
    'Approve', 'Reject', 'Release Hold', 'Adjust Stock', 'Transfer',
    'Export', 'Print', 'Configure', 'Manage',
]

WMS_ROLE_PERMISSIONS = {
    'Platform Super Admin': set(WMS_PERMISSION_ACTIONS),
    'Company Admin': {
        'View', 'Create', 'Edit', 'Archive', 'Assign', 'Execute',
        'Approve', 'Reject', 'Release Hold', 'Adjust Stock', 'Transfer',
        'Export', 'Print', 'Configure', 'Manage',
    },
    'Warehouse Manager': {
        'View', 'Create', 'Edit', 'Archive', 'Assign', 'Execute',
        'Approve', 'Reject', 'Release Hold', 'Adjust Stock', 'Transfer',
        'Export', 'Print', 'Configure', 'Manage',
    },
    'Warehouse Supervisor': {
        'View', 'Create', 'Edit', 'Assign', 'Execute', 'Approve',
        'Reject', 'Release Hold', 'Adjust Stock', 'Transfer', 'Export', 'Print',
    },
    'Inbound Manager': {
        'View', 'Create', 'Edit', 'Assign', 'Execute', 'Approve', 'Reject', 'Print', 'Export',
    },
    'Receiving Clerk': {
        'View', 'Create', 'Execute', 'Print',
    },
    'Inventory Controller': {
        'View', 'Create', 'Edit', 'Assign', 'Execute', 'Approve',
        'Release Hold', 'Adjust Stock', 'Transfer', 'Export', 'Print',
    },
    'Picker': {
        'View', 'Execute', 'Print',
    },
    'Packer': {
        'View', 'Execute', 'Print',
    },
    'Dispatch Coordinator': {
        'View', 'Create', 'Edit', 'Assign', 'Execute', 'Approve', 'Print', 'Export',
    },
    'Forklift/Equipment Operator': {
        'View', 'Execute', 'Transfer',
    },
    'Quality Inspector': {
        'View', 'Create', 'Edit', 'Execute', 'Approve', 'Reject', 'Release Hold', 'Export', 'Print',
    },
    'Returns Operator': {
        'View', 'Create', 'Edit', 'Execute', 'Print',
    },
    'Customer/Client User': {
        'View', 'Create', 'Export', 'Print',
    },
    'Supplier/Vendor': {
        'View', 'Create', 'Edit', 'Print',
    },
    'Carrier/Transport Partner': {
        'View', 'Execute', 'Print',
    },
    'Finance/Billing User': {
        'View', 'Create', 'Edit', 'Approve', 'Export', 'Print',
    },
    'Auditor/Compliance Officer': {
        'View', 'Export', 'Print',
    },
    'Integration Service Account': {
        'View', 'Create', 'Execute',
    },
}

USER_TYPE_DEFAULT_ROLE = {
    'SUPER_ADMIN': 'Platform Super Admin',
    'PLATFORM_ADMIN': 'Platform Super Admin',
    'COMPANY_ADMIN': 'Company Admin',
    'ADMIN': 'Company Admin',
    'WAREHOUSE_MANAGER': 'Warehouse Manager',
    'MANAGER': 'Warehouse Manager',
    'SUPERVISOR': 'Warehouse Supervisor',
    'OPERATOR': 'Warehouse Supervisor',
    'CUSTOMER': 'Customer/Client User',
    'CLIENT': 'Customer/Client User',
    'CARRIER': 'Carrier/Transport Partner',
    'SUPPLIER': 'Supplier/Vendor',
    'AUDITOR': 'Auditor/Compliance Officer',
    'FINANCE': 'Finance/Billing User',
}


def resolve_user_wms_role(user):
    """Resolve authoritative WMS role name from user flags, TenantUserRole, or user_type."""
    if not user or not getattr(user, 'is_authenticated', False):
        return None
    if getattr(user, 'is_superuser', False) or getattr(user, 'is_platform_admin', False):
        return 'Platform Super Admin'

    # Check explicit TenantUserRole (related_name='assigned_roles')
    tenant_roles_mgr = getattr(user, 'assigned_roles', None) or getattr(user, 'tenant_roles', None)
    if tenant_roles_mgr is not None:
        first_tr = tenant_roles_mgr.select_related('role').first()
        if first_tr and getattr(first_tr, 'role', None):
            r_name = first_tr.role.name.replace(' / ', '/')
            if r_name in WMS_ROLE_PERMISSIONS:
                return r_name
            normalized = first_tr.role.code.strip().upper()
            if normalized in USER_TYPE_DEFAULT_ROLE:
                return USER_TYPE_DEFAULT_ROLE[normalized]

    # Check role FK if present directly
    direct_role = getattr(user, 'role', None)
    if direct_role:
        r_name = getattr(direct_role, 'name', str(direct_role))
        if r_name in WMS_ROLE_PERMISSIONS:
            return r_name

    ut = (
        getattr(user, 'platform_role', None)
        or getattr(user, 'company_role', None)
        or getattr(user, 'user_type', None)
        or ''
    ).upper()
    if getattr(user, 'is_company_admin', False) and ut not in ('CUSTOMER', 'AUDITOR_COMPLIANCE'):
        return 'Company Admin'
    return USER_TYPE_DEFAULT_ROLE.get(ut, 'Warehouse Supervisor' if getattr(user, 'company_id', None) else 'Customer/Client User')


def user_has_wms_permission(user, action_name):
    role_name = resolve_user_wms_role(user)
    if not role_name:
        return False
    allowed = WMS_ROLE_PERMISSIONS.get(role_name, set())
    return action_name in allowed


class IsWmsTenantOrStaff(permissions.BasePermission):
    """Enforces authenticated tenant membership and WMS RBAC action check."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if not (getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False) or getattr(user, 'company_id', None)):
            return False

        # Map HTTP method or explicit view.required_wms_action
        required = getattr(view, 'required_wms_action', None)
        if required:
            return user_has_wms_permission(user, required)

        if request.method in permissions.SAFE_METHODS:
            return user_has_wms_permission(user, 'View')
        if request.method == 'POST':
            return user_has_wms_permission(user, 'Create') or user_has_wms_permission(user, 'Execute')
        if request.method in ('PUT', 'PATCH'):
            return user_has_wms_permission(user, 'Edit') or user_has_wms_permission(user, 'Execute')
        if request.method == 'DELETE':
            return user_has_wms_permission(user, 'Archive') or user_has_wms_permission(user, 'Manage')
        return False

    def has_object_permission(self, request, view, obj):
        user = request.user
        if getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False):
            return True
        if hasattr(obj, 'company_id'):
            return obj.company_id == getattr(user, 'company_id', None)
        if hasattr(obj, 'warehouse') and hasattr(obj.warehouse, 'company_id'):
            return obj.warehouse.company_id == getattr(user, 'company_id', None)
        return False


class IsWarehouseOperatorOrStaff(IsWmsTenantOrStaff):
    """Floor execution tasks requiring Execute/Edit capability."""

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.method not in permissions.SAFE_METHODS:
            return user_has_wms_permission(request.user, 'Execute') or user_has_wms_permission(request.user, 'Manage')
        return True


class IsQualityOrAuditor(IsWmsTenantOrStaff):
    """Read-only auditors allowed View; Quality Hold releases require Release Hold/Manage."""

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.method in permissions.SAFE_METHODS:
            return user_has_wms_permission(request.user, 'View')
        return user_has_wms_permission(request.user, 'Release Hold') or user_has_wms_permission(request.user, 'Approve')

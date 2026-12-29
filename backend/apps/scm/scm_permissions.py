from rest_framework import permissions

SCM_PERMISSION_ACTIONS = [
    'View', 'Create', 'Edit', 'Submit', 'Assign', 'Approve', 'Reject',
    'Release', 'Receive', 'Confirm', 'Allocate', 'Transfer', 'Adjust',
    'Export', 'Print', 'Configure', 'Manage',
]

SCM_ROLE_PERMISSIONS = {
    'Platform Super Admin': set(SCM_PERMISSION_ACTIONS),
    'Company Admin': set(SCM_PERMISSION_ACTIONS),
    'Global Supply Chain Director': set(SCM_PERMISSION_ACTIONS),
    'SCM Manager': {
        'View', 'Create', 'Edit', 'Submit', 'Assign', 'Approve', 'Reject',
        'Release', 'Receive', 'Confirm', 'Allocate', 'Transfer', 'Adjust', 'Export', 'Print',
    },
    'Demand Planner': {'View', 'Create', 'Edit', 'Submit', 'Approve', 'Export', 'Print'},
    'Supply Planner': {'View', 'Create', 'Edit', 'Submit', 'Assign', 'Allocate', 'Transfer', 'Export'},
    'S&OP/IBP Manager': {'View', 'Create', 'Edit', 'Submit', 'Approve', 'Release', 'Export', 'Print'},
    'Procurement Director': {'View', 'Create', 'Edit', 'Submit', 'Approve', 'Reject', 'Release', 'Export', 'Print'},
    'Buyer/Purchasing Officer': {'View', 'Create', 'Edit', 'Submit', 'Export', 'Print'},
    'Strategic Sourcing Manager': {'View', 'Create', 'Edit', 'Submit', 'Approve', 'Release', 'Export'},
    'Supplier Relationship Manager': {'View', 'Create', 'Edit', 'Assign', 'Approve', 'Export'},
    'Supplier/Vendor User': {'View', 'Create', 'Edit', 'Confirm', 'Print'},
    'Inventory Manager': {'View', 'Create', 'Edit', 'Allocate', 'Transfer', 'Adjust', 'Approve', 'Export'},
    'Warehouse Manager': {'View', 'Create', 'Edit', 'Receive', 'Allocate', 'Transfer', 'Export'},
    'Logistics/Transport Manager': {'View', 'Create', 'Edit', 'Assign', 'Release', 'Export', 'Print'},
    'Production Planner': {'View', 'Create', 'Edit', 'Submit', 'Confirm', 'Allocate', 'Export'},
    'Quality Manager': {'View', 'Create', 'Edit', 'Approve', 'Reject', 'Release', 'Export'},
    'Order Management Manager': {'View', 'Create', 'Edit', 'Submit', 'Confirm', 'Allocate', 'Release', 'Export'},
    'Customer Service Executive': {'View', 'Create', 'Edit', 'Export', 'Print'},
    'Trade Compliance Officer': {'View', 'Create', 'Edit', 'Approve', 'Reject', 'Release', 'Export'},
    'Finance Manager': {'View', 'Create', 'Edit', 'Approve', 'Adjust', 'Export', 'Print'},
    'Cost Accountant/Analyst': {'View', 'Create', 'Edit', 'Export', 'Print'},
    'Sustainability Manager': {'View', 'Create', 'Edit', 'Export', 'Print'},
    'Auditor/Risk Officer': {'View', 'Export', 'Print'},
    'Customer/Distributor': {'View', 'Create', 'Export', 'Print'},
    'Integration Service Account': {'View', 'Create', 'Confirm'},
}

SCM_DEFAULT_ROLE_MAP = {
    'SUPER_ADMIN': 'Platform Super Admin',
    'PLATFORM_ADMIN': 'Platform Super Admin',
    'COMPANY_ADMIN': 'Company Admin',
    'COMPANY_OWNER': 'Company Admin',
    'SCM_DIRECTOR': 'Global Supply Chain Director',
    'SCM_MANAGER': 'SCM Manager',
    'DEMAND_PLANNER': 'Demand Planner',
    'SUPPLY_PLANNER': 'Supply Planner',
    'SOP_MANAGER': 'S&OP/IBP Manager',
    'PROCUREMENT_DIRECTOR': 'Procurement Director',
    'BUYER': 'Buyer/Purchasing Officer',
    'SUPPLIER': 'Supplier/Vendor User',
    'CUSTOMER': 'Customer/Distributor',
    'AUDITOR': 'Auditor/Risk Officer',
    'FINANCE': 'Finance Manager',
    'EMPLOYEE': 'SCM Manager',
}


def resolve_user_scm_role(user):
    if not user or not getattr(user, 'is_authenticated', False):
        return None
    if getattr(user, 'is_superuser', False) or getattr(user, 'is_platform_admin', False):
        return 'Platform Super Admin'

    assigned_mgr = getattr(user, 'assigned_roles', None)
    if assigned_mgr is not None:
        for tr in assigned_mgr.select_related('role').all():
            r_name = tr.role.name.replace(' / ', '/')
            if r_name in SCM_ROLE_PERMISSIONS:
                return r_name
            code_u = tr.role.code.replace('SCM_', '').upper()
            if code_u in SCM_DEFAULT_ROLE_MAP:
                return SCM_DEFAULT_ROLE_MAP[code_u]

    if getattr(user, 'is_company_admin', False):
        return 'Company Admin'

    key = (getattr(user, 'platform_role', None) or getattr(user, 'company_role', None) or '').upper()
    return SCM_DEFAULT_ROLE_MAP.get(key, 'SCM Manager' if getattr(user, 'company_id', None) else 'Customer/Distributor')


def user_has_scm_permission(user, action_name):
    role_name = resolve_user_scm_role(user)
    if not role_name:
        return False
    return action_name in SCM_ROLE_PERMISSIONS.get(role_name, set())


class IsScmTenantAuthorized(permissions.BasePermission):
    """Strict tenant + 26-role RBAC backend enforcement for GlobSuite SCM."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if not (getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False) or getattr(user, 'company_id', None)):
            return False

        required = getattr(view, 'required_scm_action', None)
        if required:
            return user_has_scm_permission(user, required)

        if request.method in permissions.SAFE_METHODS:
            return user_has_scm_permission(user, 'View')
        if request.method == 'POST':
            return user_has_scm_permission(user, 'Create') or user_has_scm_permission(user, 'Submit') or user_has_scm_permission(user, 'Confirm')
        if request.method in ('PUT', 'PATCH'):
            return user_has_scm_permission(user, 'Edit') or user_has_scm_permission(user, 'Confirm')
        if request.method == 'DELETE':
            return user_has_scm_permission(user, 'Manage')
        return False

    def has_object_permission(self, request, view, obj):
        user = request.user
        if getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False):
            return True
        cid = getattr(user, 'company_id', None)
        if hasattr(obj, 'company_id'):
            return obj.company_id == cid
        if hasattr(obj, 'rfq') and hasattr(obj.rfq, 'company_id'):
            return obj.rfq.company_id == cid
        if hasattr(obj, 'purchase_order') and hasattr(obj.purchase_order, 'company_id'):
            return obj.purchase_order.company_id == cid
        return False

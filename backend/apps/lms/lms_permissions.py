from rest_framework import permissions

LMS_PERMISSION_ACTIONS = [
    'View', 'Create', 'Edit', 'Assign', 'Approve', 'Reject', 'Cancel',
    'Reopen', 'Execute', 'Release', 'Dispatch', 'Invoice', 'Pay',
    'Export', 'Print', 'Configure', 'Manage',
]

LMS_ROLE_PERMISSIONS = {
    'Platform Super Admin': set(LMS_PERMISSION_ACTIONS),
    'Company Admin': set(LMS_PERMISSION_ACTIONS),
    'Global Logistics Director': {
        'View', 'Create', 'Edit', 'Assign', 'Approve', 'Reject', 'Cancel',
        'Reopen', 'Execute', 'Release', 'Dispatch', 'Export', 'Print', 'Configure', 'Manage',
    },
    'Branch Manager': {
        'View', 'Create', 'Edit', 'Assign', 'Approve', 'Reject', 'Cancel',
        'Reopen', 'Execute', 'Release', 'Dispatch', 'Export', 'Print',
    },
    'Logistics Operations Manager': {
        'View', 'Create', 'Edit', 'Assign', 'Approve', 'Reject', 'Reopen',
        'Execute', 'Release', 'Dispatch', 'Export', 'Print',
    },
    'Control Tower Operator': {'View', 'Create', 'Edit', 'Assign', 'Execute', 'Export', 'Print'},
    'Supply Chain Planner': {'View', 'Create', 'Edit', 'Assign', 'Execute', 'Export'},
    'Freight Manager': {'View', 'Create', 'Edit', 'Assign', 'Approve', 'Execute', 'Export', 'Print'},
    'Transport Manager': {'View', 'Create', 'Edit', 'Assign', 'Execute', 'Dispatch', 'Export', 'Print'},
    'Warehouse Manager': {'View', 'Create', 'Edit', 'Assign', 'Execute', 'Release', 'Dispatch', 'Export'},
    'Customs & Compliance Manager': {'View', 'Create', 'Edit', 'Approve', 'Reject', 'Release', 'Export', 'Print'},
    'Sales Manager': {'View', 'Create', 'Edit', 'Assign', 'Approve', 'Export', 'Print'},
    'Sales Executive': {'View', 'Create', 'Edit', 'Export'},
    'Customer Service Executive': {'View', 'Create', 'Edit', 'Export', 'Print'},
    'Import/Export Coordinator': {'View', 'Create', 'Edit', 'Execute', 'Export', 'Print'},
    'Documentation Executive': {'View', 'Create', 'Edit', 'Print', 'Export'},
    'Pricing & Procurement Executive': {'View', 'Create', 'Edit', 'Approve', 'Export'},
    'Finance Manager': {'View', 'Create', 'Edit', 'Approve', 'Invoice', 'Pay', 'Export', 'Print'},
    'Accountant/Billing Executive': {'View', 'Create', 'Edit', 'Invoice', 'Pay', 'Export', 'Print'},
    'Customer/Shipper/Consignee': {'View', 'Create', 'Export', 'Print'},
    'Supplier/Vendor': {'View', 'Create', 'Edit', 'Print'},
    'Carrier/Agent/Partner': {'View', 'Execute', 'Print'},
    'Auditor/Compliance Officer': {'View', 'Export', 'Print'},
    'Integration Service Account': {'View', 'Create', 'Execute'},
}

LMS_ROLE_DEFAULT_MAP = {
    'SUPER_ADMIN': 'Platform Super Admin',
    'PLATFORM_ADMIN': 'Platform Super Admin',
    'COMPANY_ADMIN': 'Company Admin',
    'COMPANY_OWNER': 'Company Admin',
    'LOGISTICS_DIRECTOR': 'Global Logistics Director',
    'BRANCH_MANAGER': 'Branch Manager',
    'OPS_MANAGER': 'Logistics Operations Manager',
    'CONTROL_TOWER': 'Control Tower Operator',
    'PLANNER': 'Supply Chain Planner',
    'CUSTOMS_MANAGER': 'Customs & Compliance Manager',
    'FINANCE_MANAGER': 'Finance Manager',
    'CUSTOMER': 'Customer/Shipper/Consignee',
    'SUPPLIER': 'Supplier/Vendor',
    'CARRIER': 'Carrier/Agent/Partner',
    'AUDITOR': 'Auditor/Compliance Officer',
    'EMPLOYEE': 'Import/Export Coordinator',
}


def resolve_user_lms_role(user):
    if not user or not getattr(user, 'is_authenticated', False):
        return None
    if getattr(user, 'is_superuser', False) or getattr(user, 'is_platform_admin', False):
        return 'Platform Super Admin'

    assigned_mgr = getattr(user, 'assigned_roles', None)
    if assigned_mgr is not None:
        for tr in assigned_mgr.select_related('role').all():
            r_name = tr.role.name.replace(' / ', '/')
            if r_name in LMS_ROLE_PERMISSIONS:
                return r_name
            code_u = tr.role.code.replace('LMS_', '').upper()
            if code_u in LMS_ROLE_DEFAULT_MAP:
                return LMS_ROLE_DEFAULT_MAP[code_u]

    if getattr(user, 'is_company_admin', False):
        return 'Company Admin'

    role_key = (getattr(user, 'platform_role', None) or getattr(user, 'company_role', None) or '').upper()
    return LMS_ROLE_DEFAULT_MAP.get(role_key, 'Import/Export Coordinator' if getattr(user, 'company_id', None) else 'Customer/Shipper/Consignee')


def user_has_lms_permission(user, action_name):
    role_name = resolve_user_lms_role(user)
    if not role_name:
        return False
    return action_name in LMS_ROLE_PERMISSIONS.get(role_name, set())


class IsLmsTenantAuthorized(permissions.BasePermission):
    """Strict tenant membership + 24-role RBAC permission guard."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if not (getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False) or getattr(user, 'company_id', None)):
            return False

        required = getattr(view, 'required_lms_action', None)
        if required:
            return user_has_lms_permission(user, required)

        if request.method in permissions.SAFE_METHODS:
            return user_has_lms_permission(user, 'View')
        if request.method == 'POST':
            return user_has_lms_permission(user, 'Create') or user_has_lms_permission(user, 'Execute')
        if request.method in ('PUT', 'PATCH'):
            return user_has_lms_permission(user, 'Edit') or user_has_lms_permission(user, 'Execute')
        if request.method == 'DELETE':
            return user_has_lms_permission(user, 'Cancel') or user_has_lms_permission(user, 'Manage')
        return False

    def has_object_permission(self, request, view, obj):
        user = request.user
        if getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False):
            return True
        company_id = getattr(user, 'company_id', None)
        if hasattr(obj, 'company_id'):
            return obj.company_id == company_id
        if hasattr(obj, 'order') and hasattr(obj.order, 'company_id'):
            return obj.order.company_id == company_id
        if hasattr(obj, 'plan') and hasattr(obj.plan, 'company_id'):
            return obj.plan.company_id == company_id
        return False

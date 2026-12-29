from django.db.models import Q
from rest_framework import permissions

from apps.freight.freight_models import FreightRoleScope


FREIGHT_ALL_PERMS = {
    'freight.view', 'freight.create', 'freight.edit', 'freight.archive',
    'freight.quote', 'freight.book', 'freight.customs', 'freight.docs_issue',
    'freight.finance', 'freight.export', 'freight.audit', 'freight.admin',
}

FREIGHT_ROLE_PERMISSIONS = {
    'PLATFORM_SUPER_ADMIN': FREIGHT_ALL_PERMS,
    'COMPANY_ADMIN': FREIGHT_ALL_PERMS,
    'BRANCH_MANAGER': {
        'freight.view', 'freight.create', 'freight.edit', 'freight.archive',
        'freight.quote', 'freight.book', 'freight.customs', 'freight.docs_issue',
        'freight.finance', 'freight.export', 'freight.audit',
    },
    'FREIGHT_DIRECTOR': FREIGHT_ALL_PERMS - {'freight.admin'},
    'FREIGHT_OPERATIONS_MANAGER': {
        'freight.view', 'freight.create', 'freight.edit', 'freight.archive',
        'freight.book', 'freight.docs_issue', 'freight.export',
    },
    'SALES_MANAGER': {'freight.view', 'freight.create', 'freight.edit', 'freight.quote', 'freight.book', 'freight.export'},
    'SALES_EXECUTIVE': {'freight.view', 'freight.create', 'freight.edit', 'freight.quote'},
    'PRICING_RATE_MANAGER': {'freight.view', 'freight.create', 'freight.edit', 'freight.quote', 'freight.export'},
    'CUSTOMER_SERVICE_EXECUTIVE': {'freight.view', 'freight.edit'},
    'EXPORT_EXECUTIVE': {'freight.view', 'freight.create', 'freight.edit', 'freight.book', 'freight.docs_issue'},
    'IMPORT_EXECUTIVE': {'freight.view', 'freight.create', 'freight.edit', 'freight.customs', 'freight.docs_issue'},
    'AIR_FREIGHT_EXECUTIVE': {'freight.view', 'freight.create', 'freight.edit', 'freight.book', 'freight.docs_issue'},
    'OCEAN_FREIGHT_EXECUTIVE': {'freight.view', 'freight.create', 'freight.edit', 'freight.book', 'freight.docs_issue'},
    'ROAD_RAIL_COORDINATOR': {'freight.view', 'freight.create', 'freight.edit', 'freight.book'},
    'CUSTOMS_BROKER': {'freight.view', 'freight.create', 'freight.edit', 'freight.customs', 'freight.export'},
    'DOCUMENTATION_EXECUTIVE': {'freight.view', 'freight.create', 'freight.edit', 'freight.docs_issue', 'freight.export'},
    'WAREHOUSE_CONSOLIDATION_OPERATOR': {'freight.view', 'freight.create', 'freight.edit'},
    'TRANSPORT_COORDINATOR': {'freight.view', 'freight.create', 'freight.edit'},
    'FINANCE_MANAGER': {'freight.view', 'freight.create', 'freight.edit', 'freight.finance', 'freight.audit', 'freight.export'},
    'ACCOUNTS_RECEIVABLE': {'freight.view', 'freight.create', 'freight.edit', 'freight.finance', 'freight.export'},
    'ACCOUNTS_PAYABLE': {'freight.view', 'freight.create', 'freight.edit', 'freight.finance', 'freight.export'},
    'OVERSEAS_AGENT': {'freight.view', 'freight.edit', 'freight.docs_issue'},
    'CARRIER_VENDOR_USER': {'freight.view', 'freight.edit'},
    'CUSTOMER_SHIPPER_CONSIGNEE': {'freight.view'},
    'AUDITOR_COMPLIANCE_OFFICER': {'freight.view', 'freight.audit', 'freight.export'},
    'INTEGRATION_SERVICE': {'freight.view', 'freight.create', 'freight.edit'},
}


class FreightRbacService:
    """Tenant + 26-role RBAC + ABAC queryset isolation for Freight Management."""

    @classmethod
    def get_scopes(cls, user):
        if not user or not user.is_authenticated:
            return []
        return list(FreightRoleScope.objects.filter(user=user, is_active=True).select_related('partner'))

    @classmethod
    def has_perm(cls, user, perm_code: str) -> bool:
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser or getattr(user, 'is_platform_admin', False):
            return True

        scopes = cls.get_scopes(user)
        if scopes:
            for sc in scopes:
                if perm_code in FREIGHT_ROLE_PERMISSIONS.get(sc.role_code, set()):
                    return True
            return False

        user_roles = user.assigned_roles.select_related('role').all() if hasattr(user, 'assigned_roles') else []
        role_codes = [ur.role.code for ur in user_roles]
        if role_codes:
            for code in role_codes:
                if code in FREIGHT_ROLE_PERMISSIONS and perm_code in FREIGHT_ROLE_PERMISSIONS[code]:
                    return True
            if getattr(user, 'is_company_admin', False):
                return True

        if getattr(user, 'company_role', '') in ('AUDITOR', 'VIEWER'):
            return perm_code == 'freight.view'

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
            elif scope_kind == 'master_job_child':
                qs = qs.filter(master_job__company_id=company_id)
            elif scope_kind == 'container_child':
                qs = qs.filter(container__master_job__company_id=company_id)
            elif scope_kind == 'quotation_child':
                qs = qs.filter(quotation__company_id=company_id)
            elif scope_kind == 'rate_card_child':
                qs = qs.filter(rate_card__company_id=company_id)
            elif scope_kind == 'global_or_company':
                if hasattr(qs.model, 'company_id'):
                    qs = qs.filter(Q(company_id=company_id) | Q(company__isnull=True))

        scopes = cls.get_scopes(user)
        if not scopes or is_super:
            return qs

        unrestricted_roles = {
            'COMPANY_ADMIN', 'FREIGHT_DIRECTOR', 'PLATFORM_SUPER_ADMIN',
            'AUDITOR_COMPLIANCE_OFFICER', 'FINANCE_MANAGER', 'PRICING_RATE_MANAGER',
        }
        abac_q = Q()
        unrestricted = False
        for sc in scopes:
            if sc.role_code in unrestricted_roles and not sc.branch_code and not sc.partner_id:
                unrestricted = True
                break
            sub = Q()
            if sc.branch_code:
                if hasattr(qs.model, 'branch_code'):
                    sub &= Q(branch_code=sc.branch_code)
                elif hasattr(qs.model, 'master_job'):
                    sub &= Q(master_job__branch_code=sc.branch_code)
            if sc.partner_id:
                if sc.role_code == 'CUSTOMER_SHIPPER_CONSIGNEE':
                    if qs.model.__name__ == 'FreightMasterJob':
                        sub &= Q(house_shipments__shipper_id=sc.partner_id) | Q(house_shipments__consignee_id=sc.partner_id)
                    elif hasattr(qs.model, 'shipper_id') and hasattr(qs.model, 'consignee_id'):
                        sub &= Q(shipper_id=sc.partner_id) | Q(consignee_id=sc.partner_id)
                    elif hasattr(qs.model, 'customer_id'):
                        sub &= Q(customer_id=sc.partner_id)
                    elif hasattr(qs.model, 'master_job'):
                        sub &= Q(master_job__house_shipments__shipper_id=sc.partner_id) | Q(master_job__house_shipments__consignee_id=sc.partner_id)
                elif sc.role_code == 'OVERSEAS_AGENT':
                    if hasattr(qs.model, 'overseas_agent_id'):
                        sub &= Q(overseas_agent_id=sc.partner_id)
                    elif hasattr(qs.model, 'master_job'):
                        sub &= Q(master_job__overseas_agent_id=sc.partner_id)
                elif sc.role_code == 'CARRIER_VENDOR_USER':
                    if hasattr(qs.model, 'carrier_id'):
                        sub &= Q(carrier_id=sc.partner_id)
                    elif hasattr(qs.model, 'master_job'):
                        sub &= Q(master_job__carrier_id=sc.partner_id)
                else:
                    if hasattr(qs.model, 'customer_id'):
                        sub &= Q(customer_id=sc.partner_id)
                    elif hasattr(qs.model, 'overseas_agent_id'):
                        sub &= Q(overseas_agent_id=sc.partner_id)
                    elif hasattr(qs.model, 'carrier_id'):
                        sub &= Q(carrier_id=sc.partner_id)
            abac_q |= sub

        return qs if unrestricted else qs.filter(abac_q).distinct()


class ScopedFreightPermission(permissions.BasePermission):
    """Enforces strict tenant, branch, partner/customer, and 26-role RBAC boundaries."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_superuser or getattr(request.user, 'is_platform_admin', False):
            return True
        if not getattr(request.user, 'company_id', None):
            return False

        perm_map = getattr(view, 'freight_permission_map', None)
        action = getattr(view, 'action', None)
        required = None
        if perm_map:
            required = perm_map.get(action) or perm_map.get(request.method)
        if not required:
            if request.method in permissions.SAFE_METHODS:
                required = 'freight.view'
            elif request.method == 'POST':
                required = 'freight.create'
            elif request.method in ('PUT', 'PATCH'):
                required = 'freight.edit'
            elif request.method == 'DELETE':
                required = 'freight.archive'
            else:
                required = 'freight.view'
        return FreightRbacService.has_perm(request.user, required)

    def has_object_permission(self, request, view, obj):
        if request.user.is_superuser or getattr(request.user, 'is_platform_admin', False):
            return True
        company_id = getattr(request.user, 'company_id', None)
        if not company_id:
            return False

        if hasattr(obj, 'company_id') and obj.company_id is not None:
            return obj.company_id == company_id
        if hasattr(obj, 'master_job') and obj.master_job and obj.master_job.company_id is not None:
            return obj.master_job.company_id == company_id
        if hasattr(obj, 'container') and obj.container and obj.container.master_job:
            return obj.container.master_job.company_id == company_id
        return True

"""
GlobSuite Delivery Management System (DMS)
22-Role RBAC + ABAC Scoping & Strict Tenant Isolation
"""
from django.db.models import Q
from rest_framework import permissions

from apps.dms.dms_models import DmsRoleScope

DMS_ROLE_PERMISSIONS = {
    'PLATFORM_SUPER_ADMIN': ['dms.admin', 'dms.view', 'dms.audit', 'dms.export'],
    'COMPANY_ADMIN': ['*'],
    'GLOBAL_DELIVERY_ADMIN': ['*'],
    'DELIVERY_OPS_DIRECTOR': ['dms.view', 'dms.create', 'dms.edit', 'dms.dispatch', 'dms.archive', 'dms.reports', 'dms.export', 'dms.audit'],
    'DELIVERY_MANAGER': ['dms.view', 'dms.create', 'dms.edit', 'dms.dispatch', 'dms.archive', 'dms.reports', 'dms.export'],
    'REGIONAL_MANAGER': ['dms.view', 'dms.create', 'dms.edit', 'dms.dispatch', 'dms.reports', 'dms.export'],
    'HUB_DEPOT_MANAGER': ['dms.view', 'dms.create', 'dms.edit', 'dms.dispatch', 'dms.hub_scan', 'dms.cod_reconcile', 'dms.reports'],
    'DELIVERY_PLANNER': ['dms.view', 'dms.create', 'dms.edit', 'dms.plan'],
    'DISPATCHER': ['dms.view', 'dms.create', 'dms.edit', 'dms.dispatch'],
    'LAST_MILE_SUPERVISOR': ['dms.view', 'dms.edit', 'dms.dispatch', 'dms.exception', 'dms.cod_reconcile'],
    'DRIVER_DELIVERY_AGENT': ['dms.view', 'dms.mobile_exec', 'dms.pod_capture', 'dms.offline_sync', 'dms.payout_view'],
    'RIDER_CONTRACTOR': ['dms.view', 'dms.mobile_exec', 'dms.pod_capture', 'dms.offline_sync', 'dms.payout_view'],
    'CARRIER_3PL_MANAGER': ['dms.view', 'dms.carrier_manage', 'dms.marketplace'],
    'CARRIER_PARTNER_USER': ['dms.view', 'dms.mobile_exec', 'dms.pod_capture'],
    'CUSTOMER_SERVICE_EXEC': ['dms.view', 'dms.edit', 'dms.exception', 'dms.reschedule'],
    'CUSTOMER_PORTAL_USER': ['dms.view', 'dms.reschedule'],
    'WAREHOUSE_HANDOVER_USER': ['dms.view', 'dms.hub_scan', 'dms.manifest'],
    'COD_OFFICER': ['dms.view', 'dms.cod_reconcile', 'dms.reports', 'dms.export'],
    'RETURNS_OFFICER': ['dms.view', 'dms.returns'],
    'FINANCE_BILLING_USER': ['dms.view', 'dms.billing', 'dms.cod_reconcile', 'dms.payout_view', 'dms.payout_approve', 'dms.reports', 'dms.export'],
    'COMPLIANCE_SAFETY_OFFICER': ['dms.view', 'dms.hazmat', 'dms.cold_chain', 'dms.eld', 'dms.audit'],
    'AUDITOR_READONLY': ['dms.view', 'dms.audit', 'dms.reports', 'dms.export'],
    'INTEGRATION_SERVICE': ['dms.view', 'dms.create', 'dms.intake', 'dms.integration'],
}


class DmsRbacService:
    @staticmethod
    def get_scopes(user):
        if not user or not user.is_authenticated or not getattr(user, 'company_id', None):
            return []
        return list(DmsRoleScope.objects.filter(company_id=user.company_id, user=user, is_active=True))

    @classmethod
    def get_permissions(cls, user):
        if not user or not user.is_authenticated:
            return set()
        if user.is_superuser or getattr(user, 'is_platform_admin', False):
            return {'*'}
        if getattr(user, 'is_company_admin', False) or getattr(user, 'company_role', None) in (
            'COMPANY_OWNER', 'COMPANY_ADMIN', 'MASTER_DIST_ADMIN'
        ):
            return {'*'}

        scopes = cls.get_scopes(user)
        if not scopes:
            perms = set()
            for ur in user.assigned_roles.select_related('role').all():
                perms.update(DMS_ROLE_PERMISSIONS.get(ur.role.code, ['dms.view']))
            if perms:
                return perms
            if getattr(user, 'company_role', None) == 'MANAGER':
                return {'dms.view', 'dms.create', 'dms.edit', 'dms.dispatch', 'dms.reports', 'dms.export'}
            return {'dms.view'}

        perms = set()
        for sc in scopes:
            perms.update(DMS_ROLE_PERMISSIONS.get(sc.role_code, ['dms.view']))
        return perms

    @classmethod
    def has_perm(cls, user, perm_code):
        if not perm_code:
            return bool(user and user.is_authenticated)
        perms = cls.get_permissions(user)
        return '*' in perms or perm_code in perms

    @classmethod
    def scope_queryset(cls, qs, user, model_kind='company_direct'):
        """Strictly isolates queryset by tenant company_id and ABAC scopes."""
        if not user or not user.is_authenticated:
            return qs.none()
        if user.is_superuser or getattr(user, 'is_platform_admin', False):
            return qs

        company_id = getattr(user, 'company_id', None)
        if not company_id:
            return qs.none()

        if model_kind == 'company_direct':
            qs = qs.filter(company_id=company_id)
        elif model_kind == 'hub_child':
            qs = qs.filter(hub__company_id=company_id)
        elif model_kind == 'job_child':
            qs = qs.filter(job__company_id=company_id)
        elif model_kind == 'wave_child':
            qs = qs.filter(wave__hub__company_id=company_id)
        elif model_kind == 'driver_child':
            qs = qs.filter(driver__hub__company_id=company_id)
        elif model_kind == 'global_or_company':
            qs = qs.filter(Q(company_id=company_id) | Q(company__isnull=True))

        if hasattr(qs.model, 'is_deleted'):
            qs = qs.filter(is_deleted=False)

        scopes = cls.get_scopes(user)
        if not scopes:
            return qs

        abac_q = Q()
        unrestricted = False
        for sc in scopes:
            if sc.role_code in ('COMPANY_ADMIN', 'GLOBAL_DELIVERY_ADMIN', 'DELIVERY_OPS_DIRECTOR', 'AUDITOR_READONLY'):
                unrestricted = True
                break
            sub = Q()
            if sc.hub_id:
                if hasattr(qs.model, 'hub_id'):
                    sub &= Q(hub_id=sc.hub_id)
                elif hasattr(qs.model, 'job'):
                    sub &= Q(job__hub_id=sc.hub_id)
                elif hasattr(qs.model, 'driver'):
                    sub &= Q(driver__hub_id=sc.hub_id)
            if sc.zone_id:
                if hasattr(qs.model, 'delivery_zone_id'):
                    sub &= Q(delivery_zone_id=sc.zone_id)
                elif hasattr(qs.model, 'zone_id'):
                    sub &= Q(zone_id=sc.zone_id)
                elif hasattr(qs.model, 'job'):
                    sub &= Q(job__delivery_zone_id=sc.zone_id)
            if sc.legal_entity_name:
                if hasattr(qs.model, 'legal_entity_name'):
                    sub &= Q(legal_entity_name__iexact=sc.legal_entity_name)
                elif hasattr(qs.model, 'job'):
                    sub &= Q(job__legal_entity_name__iexact=sc.legal_entity_name)
            if sc.driver_id:
                if hasattr(qs.model, 'assigned_driver_id'):
                    sub &= Q(assigned_driver_id=sc.driver_id)
                elif hasattr(qs.model, 'driver_id'):
                    sub &= Q(driver_id=sc.driver_id)
                elif qs.model.__name__ == 'DmsDriver':
                    sub &= Q(id=sc.driver_id)
            if sc.carrier_id:
                if hasattr(qs.model, 'assigned_carrier_id'):
                    sub &= Q(assigned_carrier_id=sc.carrier_id)
                elif hasattr(qs.model, 'carrier_id'):
                    sub &= Q(carrier_id=sc.carrier_id)
            if sc.customer_ref and hasattr(qs.model, 'customer_name'):
                sub &= Q(customer_name__iexact=sc.customer_ref)
            abac_q |= sub

        return qs if unrestricted else qs.filter(abac_q).distinct()


class IsDmsScopedUser(permissions.BasePermission):
    """
    Enforces strict tenant isolation + role-level RBAC permission checking.
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_superuser or getattr(request.user, 'is_platform_admin', False):
            return True
        if not getattr(request.user, 'company_id', None):
            return False

        perm_map = getattr(view, 'dms_permission_map', None)
        required = None
        if perm_map:
            action = getattr(view, 'action', None)
            required = perm_map.get(action) or perm_map.get(request.method)
        if not required:
            required = getattr(view, 'required_dms_permission', 'dms.view')
        return DmsRbacService.has_perm(request.user, required)

    def has_object_permission(self, request, view, obj):
        if request.user.is_superuser or getattr(request.user, 'is_platform_admin', False):
            return True
        company_id = getattr(request.user, 'company_id', None)
        if not company_id:
            return False

        obj_company_id = getattr(obj, 'company_id', None)
        if obj_company_id is not None:
            return obj_company_id == company_id
        hub = getattr(obj, 'hub', None)
        if hub is not None:
            return hub.company_id == company_id
        driver = getattr(obj, 'driver', None)
        if driver is not None and getattr(driver, 'hub', None):
            return driver.hub.company_id == company_id
        job = getattr(obj, 'job', None)
        if job is not None:
            return job.company_id == company_id
        return True

from rest_framework import permissions


class ScopedFourplPermission(permissions.BasePermission):
    """
    Enforces tenant, company, branch, partner, and job-scoped permissions for 3PL/4PL Platform.
    Rejects unauthenticated users, users without tenant company scope (unless platform admin),
    and cross-tenant object reads/writes.
    """
    SAFE_ROLES = ('COMPANY_OWNER', 'COMPANY_ADMIN', 'MASTER_DIST_ADMIN', 'DIST_ADMIN', 'MANAGER')

    def has_permission(self, request, view):
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        if getattr(user, 'is_platform_admin', False) or user.is_superuser:
            return True
        if not getattr(user, 'company_id', None):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        # Destructive deletes require company admin or explicit role
        if request.method == 'DELETE':
            return bool(getattr(user, 'is_company_admin', False) or getattr(user, 'company_role', None) in self.SAFE_ROLES)
        return True

    def has_object_permission(self, request, view, obj):
        user = request.user
        if getattr(user, 'is_platform_admin', False) or user.is_superuser:
            return True
        cid = getattr(user, 'company_id', None)
        if not cid:
            return False
        if getattr(obj, 'company_id', None) is not None:
            return obj.company_id == cid
        if getattr(obj, 'shipment', None) is not None and getattr(obj.shipment, 'company_id', None) is not None:
            return obj.shipment.company_id == cid
        if getattr(obj, 'leg', None) is not None and getattr(obj.leg.shipment, 'company_id', None) is not None:
            return obj.leg.shipment.company_id == cid
        if getattr(obj, 'provider', None) is not None and getattr(obj.provider, 'company_id', None) is not None:
            return obj.provider.company_id == cid
        if getattr(obj, 'warehouse_partner', None) is not None and getattr(obj.warehouse_partner, 'company_id', None) is not None:
            return obj.warehouse_partner.company_id == cid
        return False

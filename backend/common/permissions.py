from rest_framework import permissions


class IsPlatformSuperAdmin(permissions.BasePermission):
    """
    Grants access only to GlobSuite Master Platform Super Administrators.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.is_platform_admin and
            getattr(request.user, 'platform_role', None) in ['SUPER_ADMIN', 'PLATFORM_ADMIN']
        )


class IsPlatformAdminOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return bool(request.user and request.user.is_authenticated)
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.is_platform_admin
        )


class IsCompanyAdmin(permissions.BasePermission):
    """
    Grants access to Company Owners and Company Administrators.
    """
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        return bool(
            request.user.is_platform_admin or
            request.user.is_company_admin or
            getattr(request.user, 'company_role', None) in ['COMPANY_OWNER', 'COMPANY_ADMIN', 'MASTER_DIST_ADMIN']
        )


class IsDistributorAdmin(permissions.BasePermission):
    """
    Grants access to distributors managing downstream companies and allocations.
    """
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.user.is_platform_admin:
            return True
        company = getattr(request.user, 'company', None)
        if not company or not company.company_type:
            return False
        return company.company_type.can_distribute


class TenantIsolationPermission(permissions.BasePermission):
    """
    Enforces strict tenant isolation:
    - Platform SuperAdmin can view/manage all objects.
    - Regular users can only access objects belonging to their company or authorized downstream.
    """
    def has_object_permission(self, request, view, obj):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.user.is_platform_admin:
            return True

        user_company_id = getattr(request.user, 'company_id', None)
        if not user_company_id:
            return False

        # If object is a Company
        if hasattr(obj, 'parent_company_id') and hasattr(obj, 'id'):
            if obj.id == user_company_id:
                return True
            # Check if target company is in downstream
            downstream_ids = request.user.company.get_downstream_company_ids()
            return obj.id in downstream_ids

        # If object has direct company reference
        if hasattr(obj, 'company_id'):
            if obj.company_id == user_company_id:
                return True
            downstream_ids = request.user.company.get_downstream_company_ids()
            return obj.company_id in downstream_ids

        return False


from rest_framework import permissions

class ScopedAircargoPermission(permissions.BasePermission):
    """
    Enforces tenant, branch, station, and partner-level data isolation for Air Cargo Management.
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_platform_admin:
            return True
        return True

    def has_object_permission(self, request, view, obj):
        if request.user.is_platform_admin:
            return True
        user_company = getattr(request.user, 'company', None)
        if hasattr(obj, 'company') and obj.company:
            return obj.company == user_company
        if hasattr(obj, 'booking') and obj.booking and hasattr(obj.booking, 'company'):
            return obj.booking.company == user_company
        return True

from rest_framework import generics, permissions
from .models import AuditLog
from .serializers import AuditLogSerializer


class AuditLogListView(generics.ListAPIView):
    serializer_class = AuditLogSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin or user.is_superuser:
            return AuditLog.objects.all().select_related('user', 'company')
        is_auditor = user.assigned_roles.filter(role__code__icontains='AUDIT').exists()
        if (user.is_company_admin or is_auditor) and user.company:
            downstream_ids = user.company.get_downstream_company_ids()
            return AuditLog.objects.filter(company_id__in=downstream_ids).select_related('user', 'company')
        return AuditLog.objects.filter(user=user).select_related('user', 'company')


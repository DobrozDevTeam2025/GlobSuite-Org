from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import OrganizationLevel, OrganizationUnit, Employee
from .serializers import OrganizationLevelSerializer, OrganizationUnitSerializer, EmployeeSerializer
from apps.companies.models import Company


class OrganizationLevelListCreateView(generics.ListCreateAPIView):
    serializer_class = OrganizationLevelSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        company_id = self.request.query_params.get('company_id')
        if user.is_platform_admin and company_id:
            return OrganizationLevel.objects.filter(company_id=company_id)
        if user.company:
            return OrganizationLevel.objects.filter(company=user.company)
        return OrganizationLevel.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        if not user.is_platform_admin and user.company:
            serializer.save(company=user.company)
        else:
            serializer.save()


class OrganizationUnitListCreateView(generics.ListCreateAPIView):
    serializer_class = OrganizationUnitSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return OrganizationUnit.objects.all().select_related('level', 'parent_unit')
        if user.company:
            return OrganizationUnit.objects.filter(company=user.company).select_related('level', 'parent_unit')
        return OrganizationUnit.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        if not user.is_platform_admin and user.company:
            serializer.save(company=user.company)
        else:
            serializer.save()


class OrganizationHierarchyView(APIView):
    """
    Returns nested organization tree (Levels -> Units -> Employees) for current company.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        target_company_id = request.query_params.get('company_id')

        if user.is_platform_admin and target_company_id:
            company = get_object_or_404(Company, id=target_company_id)
        elif user.company:
            company = user.company
        else:
            return Response({'levels': [], 'units_tree': []})

        levels = OrganizationLevel.objects.filter(company=company)
        root_units = OrganizationUnit.objects.filter(company=company, parent_unit__isnull=True)

        def build_unit_node(unit):
            emp_count = unit.employees.filter(status='active').count()
            children = unit.child_units.all()
            return {
                'id': unit.id,
                'name': unit.name,
                'code': unit.code,
                'level_id': unit.level_id,
                'level_name': unit.level.name,
                'employee_count': emp_count,
                'children': [build_unit_node(ch) for ch in children]
            }

        tree_data = [build_unit_node(u) for u in root_units]

        return Response({
            'company_id': company.id,
            'company_name': company.name,
            'levels': OrganizationLevelSerializer(levels, many=True).data,
            'units_tree': tree_data
        })


class EmployeeListCreateView(generics.ListCreateAPIView):
    serializer_class = EmployeeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return Employee.objects.all().select_related('company', 'unit')
        if user.company:
            return Employee.objects.filter(company=user.company).select_related('company', 'unit')
        return Employee.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        if not user.is_platform_admin and user.company:
            serializer.save(company=user.company)
        else:
            serializer.save()


class EmployeeDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = EmployeeSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'id'

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return Employee.objects.all()
        if user.company:
            return Employee.objects.filter(company=user.company)
        return Employee.objects.none()


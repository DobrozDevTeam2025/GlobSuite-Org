from rest_framework import serializers
from .models import OrganizationLevel, OrganizationUnit, Employee


class OrganizationLevelSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrganizationLevel
        fields = '__all__'


class OrganizationUnitSerializer(serializers.ModelSerializer):
    level_name = serializers.CharField(source='level.name', read_only=True)
    parent_unit_name = serializers.CharField(source='parent_unit.name', read_only=True)
    manager_name = serializers.CharField(source='manager_user.username', read_only=True)

    class Meta:
        model = OrganizationUnit
        fields = (
            'id', 'uuid', 'company', 'level', 'level_name', 'parent_unit',
            'parent_unit_name', 'name', 'code', 'manager_user', 'manager_name',
            'created_at'
        )
        read_only_fields = ('id', 'uuid', 'created_at')


class EmployeeSerializer(serializers.ModelSerializer):
    unit_name = serializers.CharField(source='unit.name', read_only=True)
    company_name = serializers.CharField(source='company.name', read_only=True)

    class Meta:
        model = Employee
        fields = (
            'id', 'uuid', 'company', 'company_name', 'user', 'unit', 'unit_name',
            'employee_code', 'first_name', 'last_name', 'email', 'phone',
            'job_title', 'department', 'date_of_joining', 'status', 'created_at'
        )
        read_only_fields = ('id', 'uuid', 'created_at')


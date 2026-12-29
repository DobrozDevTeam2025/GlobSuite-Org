import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.accounts.models import PlatformUser
from apps.companies.models import Company, CompanyType
from apps.organization.models import OrganizationLevel, OrganizationUnit, Employee

print("=" * 80)
print("CREATING ALL GLOBSUITE LOGINS, USERNAMES, AND ROLES")
print("=" * 80)

# Fetch Companies
globsuite_hq = Company.objects.get(registration_number='GS-ROOT-0001')
comp_a = Company.objects.get(registration_number='MD-APAC-001') # TransAsia
comp_b = Company.objects.get(registration_number='DIST-IN-002') # Bharat Freight
comp_d = Company.objects.get(registration_number='RES-DEL-003') # NorthStar Cargo
comp_e = Company.objects.get(registration_number='CUST-MUM-004') # Apex Express
comp_g = Company.objects.get(registration_number='CUST-DIR-005') # Nordic Supply

# Sub-Distributor Company (Apollo Logistics)
sub_dist_type = CompanyType.objects.get(code='sub_distributor')
comp_sub, _ = Company.objects.update_or_create(
    registration_number='SUB-MY-001',
    defaults={
        'name': 'Apollo Logistics Distribution Sdn Bhd (Sub-Distributor)',
        'company_type': sub_dist_type,
        'parent_company': comp_a,
        'business_email': 'contact@apollodist.my',
        'phone_number': '+60-3-8765-4321',
        'country': 'Malaysia',
        'state': 'Selangor',
        'city': 'Petaling Jaya',
        'status': 'active',
        'max_sub_distributor_limit': 5,
        'max_customer_limit': 25,
    }
)

users_to_create = [
    # =========================================================================
    # 1. GLOBSUITE MASTER PLATFORM ROLES (Sovereign Authority)
    # =========================================================================
    {
        'category': 'GlobSuite Sovereign Platform',
        'role_title': 'Master Super Admin',
        'email': 'admin@globsuite.io',
        'username': 'globsuite_admin',
        'password': 'Admin@123456',
        'first_name': 'GlobSuite',
        'last_name': 'SuperAdmin',
        'company': globsuite_hq,
        'is_platform_admin': True,
        'is_staff': True,
        'is_superuser': True,
        'platform_role': 'SUPER_ADMIN',
        'company_role': 'COMPANY_OWNER',
        'description': 'Master Sovereign Administrator with unrestricted access across all companies, products, settings.'
    },
    {
        'category': 'GlobSuite Sovereign Platform',
        'role_title': 'Platform Operations Admin',
        'email': 'ops@globsuite.io',
        'username': 'globsuite_ops',
        'password': 'Admin@123456',
        'first_name': 'Alex',
        'last_name': 'Rivera',
        'company': globsuite_hq,
        'is_platform_admin': True,
        'is_staff': True,
        'is_superuser': False,
        'platform_role': 'PLATFORM_ADMIN',
        'company_role': 'COMPANY_ADMIN',
        'description': 'System operations, server monitoring, infrastructure performance.'
    },
    {
        'category': 'GlobSuite Sovereign Platform',
        'role_title': 'Product Catalog Admin',
        'email': 'products@globsuite.io',
        'username': 'globsuite_products',
        'password': 'Admin@123456',
        'first_name': 'Sarah',
        'last_name': 'Chen',
        'company': globsuite_hq,
        'is_platform_admin': True,
        'is_staff': True,
        'is_superuser': False,
        'platform_role': 'PRODUCT_ADMIN',
        'company_role': 'COMPANY_ADMIN',
        'description': 'Manages software suites (TMS, WMS, FMS, LMS, SCM), modules and version releases.'
    },
    {
        'category': 'GlobSuite Sovereign Platform',
        'role_title': 'Licensing & Crypto Admin',
        'email': 'licenses@globsuite.io',
        'username': 'globsuite_license',
        'password': 'Admin@123456',
        'first_name': 'Marcus',
        'last_name': 'Vance',
        'company': globsuite_hq,
        'is_platform_admin': True,
        'is_staff': True,
        'is_superuser': False,
        'platform_role': 'LICENSE_ADMIN',
        'company_role': 'COMPANY_ADMIN',
        'description': 'Cryptographic Authority: Ed25519 offline license generation, hardware binding, online activations.'
    },
    {
        'category': 'GlobSuite Sovereign Platform',
        'role_title': 'Finance & Settlement Admin',
        'email': 'finance@globsuite.io',
        'username': 'globsuite_finance',
        'password': 'Admin@123456',
        'first_name': 'Elena',
        'last_name': 'Rostova',
        'company': globsuite_hq,
        'is_platform_admin': True,
        'is_staff': True,
        'is_superuser': False,
        'platform_role': 'FINANCE_ADMIN',
        'company_role': 'COMPANY_ADMIN',
        'description': 'Wholesale pricing rules, distributor commission ledgers, invoices & revenue-sharing.'
    },
    {
        'category': 'GlobSuite Sovereign Platform',
        'role_title': 'Customer Support Admin',
        'email': 'support@globsuite.io',
        'username': 'globsuite_support',
        'password': 'Admin@123456',
        'first_name': 'David',
        'last_name': 'Miller',
        'company': globsuite_hq,
        'is_platform_admin': True,
        'is_staff': True,
        'is_superuser': False,
        'platform_role': 'SUPPORT_ADMIN',
        'company_role': 'COMPANY_ADMIN',
        'description': 'Global customer support, tenant account resets, audit log reviews.'
    },

    # =========================================================================
    # 2. MULTI-LEVEL DISTRIBUTION NETWORK
    # =========================================================================
    {
        'category': 'Distribution Network (Tier 1)',
        'role_title': 'Master Distributor Admin',
        'email': 'admin@transasia-logistics.com',
        'username': 'transasia_admin',
        'password': 'Distributor@123',
        'first_name': 'Kenji',
        'last_name': 'Sato',
        'company': comp_a,
        'is_platform_admin': False,
        'is_company_admin': True,
        'platform_role': None,
        'company_role': 'MASTER_DIST_ADMIN',
        'description': 'TransAsia Logistics (Singapore) - Controls APAC distribution, sub-quotas, downstream tiers.'
    },
    {
        'category': 'Distribution Network (Tier 1)',
        'role_title': 'Master Dist Operations Manager',
        'email': 'manager@transasia-logistics.com',
        'username': 'transasia_mgr',
        'password': 'Distributor@123',
        'first_name': 'Wei',
        'last_name': 'Ling',
        'company': comp_a,
        'is_platform_admin': False,
        'is_company_admin': False,
        'platform_role': None,
        'company_role': 'MANAGER',
        'description': 'TransAsia Operations Manager - Allocates quotas to Regional Distributors.'
    },
    {
        'category': 'Distribution Network (Tier 2)',
        'role_title': 'Regional Distributor Admin',
        'email': 'admin@bharatfreight.in',
        'username': 'bharat_admin',
        'password': 'Distributor@123',
        'first_name': 'Rajesh',
        'last_name': 'Sharma',
        'company': comp_b,
        'is_platform_admin': False,
        'is_company_admin': True,
        'platform_role': None,
        'company_role': 'DIST_ADMIN',
        'description': 'Bharat Freight Network (Mumbai) - India region distribution, reseller management.'
    },
    {
        'category': 'Distribution Network (Tier 2)',
        'role_title': 'Regional Dist Sales Head',
        'email': 'sales@bharatfreight.in',
        'username': 'bharat_sales',
        'password': 'Distributor@123',
        'first_name': 'Pooja',
        'last_name': 'Nair',
        'company': comp_b,
        'is_platform_admin': False,
        'is_company_admin': False,
        'platform_role': None,
        'company_role': 'MANAGER',
        'description': 'Bharat Freight Sales Lead - Quota utilization, customer license activations.'
    },
    {
        'category': 'Distribution Network (Tier 3)',
        'role_title': 'Sub-Distributor Admin',
        'email': 'admin@apollodist.my',
        'username': 'apollo_admin',
        'password': 'Distributor@123',
        'first_name': 'Ahmad',
        'last_name': 'Razak',
        'company': comp_sub,
        'is_platform_admin': False,
        'is_company_admin': True,
        'platform_role': None,
        'company_role': 'DIST_ADMIN',
        'description': 'Apollo Logistics (Malaysia) - Tier 3 Sub-distributor for Southeast Asia retail chains.'
    },
    {
        'category': 'Distribution Network (Tier 4)',
        'role_title': 'Value-Added Reseller (VAR)',
        'email': 'partner@northstarcargo.com',
        'username': 'northstar_partner',
        'password': 'Reseller@123',
        'first_name': 'Vikram',
        'last_name': 'Singhania',
        'company': comp_d,
        'is_platform_admin': False,
        'is_company_admin': True,
        'platform_role': None,
        'company_role': 'RESELLER_ADMIN',
        'description': 'NorthStar Cargo Systems (Delhi) - Sells software licenses and on-premise installation.'
    },

    # =========================================================================
    # 3. ENTERPRISE CUSTOMER TENANT (Apex Express Logistics)
    # =========================================================================
    {
        'category': 'End Customer Tenant (Apex Express)',
        'role_title': 'Company Admin / Executive',
        'email': 'admin@apexexpress.in',
        'username': 'apex_admin',
        'password': 'Customer@123',
        'first_name': 'Sunil',
        'last_name': 'Mehta',
        'company': comp_e,
        'is_platform_admin': False,
        'is_company_admin': True,
        'platform_role': None,
        'company_role': 'COMPANY_ADMIN',
        'description': 'Managing Director / Tenant Admin for Apex Express Logistics.'
    },
    {
        'category': 'End Customer Tenant (Apex Express)',
        'role_title': 'Branch Administrator (Pune)',
        'email': 'branch.pune@apexexpress.in',
        'username': 'apex_branch_pune',
        'password': 'Customer@123',
        'first_name': 'Amit',
        'last_name': 'Kulkarni',
        'company': comp_e,
        'is_platform_admin': False,
        'is_company_admin': False,
        'platform_role': None,
        'company_role': 'BRANCH_ADMIN',
        'description': 'Pune Central Branch Manager with branch-level user and vehicle management.'
    },
    {
        'category': 'End Customer Tenant (Apex Express)',
        'role_title': 'Fleet Operations Dept Admin',
        'email': 'dept.fleet@apexexpress.in',
        'username': 'apex_fleet_admin',
        'password': 'Customer@123',
        'first_name': 'Kavita',
        'last_name': 'Deshmukh',
        'company': comp_e,
        'is_platform_admin': False,
        'is_company_admin': False,
        'platform_role': None,
        'company_role': 'DEPT_ADMIN',
        'description': 'Fleet Operations Head managing dispatch, tracking, and driver assignments.'
    },
    {
        'category': 'End Customer Tenant (Apex Express)',
        'role_title': 'Operations Manager',
        'email': 'manager.ops@apexexpress.in',
        'username': 'apex_ops_mgr',
        'password': 'Customer@123',
        'first_name': 'Rohan',
        'last_name': 'Joshi',
        'company': comp_e,
        'is_platform_admin': False,
        'is_company_admin': False,
        'platform_role': None,
        'company_role': 'MANAGER',
        'description': 'Operational lead overlooking day-to-day TMS shipment consignments.'
    },
    {
        'category': 'End Customer Tenant (Apex Express)',
        'role_title': 'Dispatch Specialist / Staff',
        'email': 'dispatcher@apexexpress.in',
        'username': 'apex_dispatcher',
        'password': 'Customer@123',
        'first_name': 'Sanjay',
        'last_name': 'Verma',
        'company': comp_e,
        'is_platform_admin': False,
        'is_company_admin': False,
        'platform_role': None,
        'company_role': 'EMPLOYEE',
        'description': 'Front-line dispatcher generating waybills and tracking delivery manifests.'
    },
    {
        'category': 'End Customer Tenant (Apex Express)',
        'role_title': 'Fleet Driver / Mobile User',
        'email': 'driver.john@apexexpress.in',
        'username': 'apex_driver01',
        'password': 'Customer@123',
        'first_name': 'John',
        'last_name': 'D Souza',
        'company': comp_e,
        'is_platform_admin': False,
        'is_company_admin': False,
        'platform_role': None,
        'company_role': 'EMPLOYEE',
        'description': 'Vehicle driver logging into the React Native mobile app for route tracking & ePOD.'
    },

    # =========================================================================
    # 4. DIRECT ENTERPRISE CLIENT (Nordic Supply Line AB)
    # =========================================================================
    {
        'category': 'Direct Enterprise Client',
        'role_title': 'Direct Customer IT Admin',
        'email': 'admin@nordicsupply.se',
        'username': 'nordic_admin',
        'password': 'Customer@123',
        'first_name': 'Lars',
        'last_name': 'Lindqvist',
        'company': comp_g,
        'is_platform_admin': False,
        'is_company_admin': True,
        'platform_role': None,
        'company_role': 'COMPANY_ADMIN',
        'description': 'IT Administrator for Nordic Supply Line AB (Direct GlobSuite customer).'
    },
    {
        'category': 'Direct Enterprise Client',
        'role_title': 'Logistics & Supply Chain Mgr',
        'email': 'logistics@nordicsupply.se',
        'username': 'nordic_logistics',
        'password': 'Customer@123',
        'first_name': 'Astrid',
        'last_name': 'Bergman',
        'company': comp_g,
        'is_platform_admin': False,
        'is_company_admin': False,
        'platform_role': None,
        'company_role': 'MANAGER',
        'description': 'Supply chain manager controlling offline licensed container operations.'
    },
]

created_count = 0
updated_count = 0

print(f"\nProcessing {len(users_to_create)} user accounts...\n")

for u_data in users_to_create:
    user, created = PlatformUser.objects.get_or_create(
        email=u_data['email'],
        defaults={
            'username': u_data['username'],
            'first_name': u_data['first_name'],
            'last_name': u_data['last_name'],
            'company': u_data['company'],
            'is_platform_admin': u_data.get('is_platform_admin', False),
            'is_company_admin': u_data.get('is_company_admin', False),
            'is_staff': u_data.get('is_staff', False),
            'is_superuser': u_data.get('is_superuser', False),
            'is_active': True,
            'is_verified': True,
            'platform_role': u_data.get('platform_role'),
            'company_role': u_data.get('company_role', 'EMPLOYEE'),
        }
    )

    # Always ensure password is set and active
    user.set_password(u_data['password'])
    user.username = u_data['username']
    user.first_name = u_data['first_name']
    user.last_name = u_data['last_name']
    user.company = u_data['company']
    user.is_platform_admin = u_data.get('is_platform_admin', False)
    user.is_company_admin = u_data.get('is_company_admin', False)
    user.is_staff = u_data.get('is_staff', False)
    user.is_superuser = u_data.get('is_superuser', False)
    user.is_active = True
    user.is_verified = True
    user.platform_role = u_data.get('platform_role')
    user.company_role = u_data.get('company_role', 'EMPLOYEE')
    user.save()

    status_str = "CREATED" if created else "UPDATED"
    if created:
        created_count += 1
    else:
        updated_count += 1

    print(f"[{status_str}] {u_data['role_title']:<30} | {u_data['email']:<32} | User: {u_data['username']:<18}")

# Also ensure employee records for Apex Express
unit_branch = OrganizationUnit.objects.filter(code='BR-PUNE-01').first()
unit_dept = OrganizationUnit.objects.filter(code='DEPT-FLEET-OPS').first()

if unit_branch and unit_dept:
    employee_mappings = [
        ('branch.pune@apexexpress.in', 'EMP-002', unit_branch, 'Amit', 'Kulkarni', 'Branch Operations Head', 'Branch Ops'),
        ('dept.fleet@apexexpress.in', 'EMP-003', unit_dept, 'Kavita', 'Deshmukh', 'Fleet Department Head', 'Fleet Ops'),
        ('dispatcher@apexexpress.in', 'EMP-004', unit_dept, 'Sanjay', 'Verma', 'Senior Dispatch Specialist', 'Fleet Ops'),
        ('driver.john@apexexpress.in', 'EMP-005', unit_dept, 'John', 'D Souza', 'Fleet Driver', 'Fleet Ops'),
    ]
    for email, code, unit, f_name, l_name, title, dept in employee_mappings:
        u = PlatformUser.objects.filter(email=email).first()
        if u:
            Employee.objects.update_or_create(
                company=comp_e, employee_code=code,
                defaults={
                    'user': u,
                    'unit': unit,
                    'first_name': f_name,
                    'last_name': l_name,
                    'email': email,
                    'job_title': title,
                    'department': dept,
                    'date_of_joining': '2024-03-01',
                    'status': 'active'
                }
            )

print("\n" + "=" * 80)
print(f"SUCCESS: {len(users_to_create)} User accounts are ready in MySQL!")
print(f"({created_count} newly created, {updated_count} refreshed with verified passwords)")
print("=" * 80)

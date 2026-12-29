import sys
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta

from apps.companies.models import CompanyType, Company
from apps.accounts.models import PlatformUser
from apps.products.models import Product, ProductModule, ProductAllocation
from apps.subscriptions.models import SubscriptionPlan, Subscription
from apps.billing.models import PricingRule, CommissionRule, Invoice
from apps.licenses.models import License
from apps.organization.models import OrganizationLevel, OrganizationUnit, Employee
from apps.roles.models import TenantPermission, TenantRole, TenantRolePermission
from apps.notifications.models import Notification


class Command(BaseCommand):
    help = 'Seeds initial enterprise data for GlobSuite platform.'

    def handle(self, *args, **options):
        self.stdout.write("Seeding GlobSuite Enterprise Platform Data...")

        # 1. Company Types
        company_types_data = [
            ('product_owner', 'Product Owner (GlobSuite Central)', True, None),
            ('master_distributor', 'Master Distributor', True, 4),
            ('distributor', 'Regional Distributor', True, 3),
            ('sub_distributor', 'Sub Distributor', True, 2),
            ('reseller', 'Value-Added Reseller', True, 1),
            ('end_customer', 'End Customer (Enterprise Client)', False, 0),
        ]
        company_types = {}
        for code, name, can_dist, max_depth in company_types_data:
            ct, _ = CompanyType.objects.update_or_create(
                code=code,
                defaults={'name': name, 'can_distribute': can_dist, 'max_downstream_depth': max_depth}
            )
            company_types[code] = ct
        self.stdout.write(self.style.SUCCESS("✓ Company Types seeded."))

        # 2. GlobSuite Central Master Company
        globsuite_hq, _ = Company.objects.update_or_create(
            registration_number='GS-ROOT-0001',
            defaults={
                'name': 'GlobSuite Technologies Inc. (HQ)',
                'company_type': company_types['product_owner'],
                'business_email': 'admin@globsuite.io',
                'phone_number': '+1-800-456-2784',
                'country': 'United States',
                'state': 'California',
                'city': 'San Francisco',
                'address': '500 Howard Street, Suite 400',
                'status': 'active',
                'distribution_level': 0,
                'hierarchy_path': '/1/',
            }
        )

        # 3. Super Admin User
        super_admin, created = PlatformUser.objects.get_or_create(
            email='admin@globsuite.io',
            defaults={
                'username': 'globsuite_admin',
                'first_name': 'GlobSuite',
                'last_name': 'SuperAdmin',
                'company': globsuite_hq,
                'is_platform_admin': True,
                'is_staff': True,
                'is_superuser': True,
                'is_verified': True,
                'platform_role': 'SUPER_ADMIN',
            }
        )
        if created:
            super_admin.set_password('Admin@123456')
            super_admin.save()
        self.stdout.write(self.style.SUCCESS(f"✓ Super Admin user ready: admin@globsuite.io / Admin@123456"))

        # 4. Products & Modules
        products_spec = [
            (
                'GLOBSUITE_TMS', 'GlobSuite Transport Management System', 'Transportation & Fleet', '4.2.0',
                [
                    ('SHIPMENT_MGMT', 'Shipment Management', True),
                    ('FREIGHT_MGMT', 'Freight Management', False),
                    ('FLEET_TRACKING', 'Live Fleet GPS Tracking', False),
                    ('CONTAINER_MGMT', 'Container & Port Management', False),
                    ('DELIVERY_DISPATCH', 'Real-Time Delivery Dispatch', False),
                ]
            ),
            (
                'GLOBSUITE_WMS', 'GlobSuite Warehouse Management System', 'Warehousing & Storage', '3.8.0',
                [
                    ('INVENTORY_CONTROL', 'Inventory & Stock Control', True),
                    ('INBOUND_RECEIVING', 'Inbound ASN Receiving', False),
                    ('OUTBOUND_DISPATCH', 'Wave Picking & Packing', False),
                    ('BARCODE_SCANNING', 'Mobile RF Barcode Scanning', False),
                    ('YARD_MGMT', 'Dock & Yard Management', False),
                ]
            ),
            (
                'GLOBSUITE_FMS', 'GlobSuite Freight Forwarding System', 'Global Freight', '2.5.0',
                [
                    ('AIR_CARGO', 'Air Cargo Bookings & AWB', True),
                    ('OCEAN_FREIGHT', 'Ocean Freight FCL/LCL', False),
                    ('CUSTOMS_CLEARANCE', 'Customs Declaration Filing', False),
                    ('TARIFF_CALCULATOR', 'Automated Tariff Rate Cards', False),
                ]
            ),
            (
                'GLOBSUITE_LMS', 'GlobSuite Last-Mile Delivery Suite', 'Urban Delivery', '3.1.0',
                [
                    ('ROUTE_OPTIMIZATION', 'AI Route Optimization', True),
                    ('DRIVER_MOBILE_APP', 'Driver Mobile App Integration', False),
                    ('ELECTRONIC_POD', 'Contactless Electronic POD', False),
                    ('CUSTOMER_PORTAL', 'Real-Time Recipient Tracking', False),
                ]
            ),
            (
                'GLOBSUITE_DMS', 'GlobSuite Delivery Management System (DMS)', 'Last-Mile & Execution', '2.1.0',
                [
                    ('DMS_CONTROL_TOWER', 'DMS Control Tower & Live Map', True),
                    ('DMS_ROUTE_WAVES', 'Route Waves & Stop Sequencing', True),
                    ('DMS_EPOD_AUDIT', 'Electronic POD & Verification', True),
                    ('DMS_COD_SETTLEMENT', 'COD Float & Bank Reconciliation', False),
                    ('DMS_RETURNS_RMA', 'Reverse Logistics & RMA', False),
                ]
            ),
            (
                'GLOBSUITE_BOE', 'GlobSuite Bill of Entry (BOE) Management System', 'Customs & Trade', '1.0.0',
                [
                    ('BOE_DECLARATION_PREP', 'BOE Preparation & Item Classification', True),
                    ('BOE_GATEWAY_FILING', 'Authorised Broker & Gateway Filing', True),
                    ('BOE_ASSESSMENT_PAY', 'Official Assessment & Duty Reconciliation', True),
                    ('BOE_PCA_AUDIT', 'Amendments & Post-Clearance Audit', False),
                ]
            ),
            (
                'GLOBSUITE_SCM', 'GlobSuite Supply Chain Analytics', 'Analytics & Planning', '1.9.0',
                [
                    ('DEMAND_FORECASTING', 'Predictive Demand Forecasting', True),
                    ('SUPPLIER_PORTAL', 'Supplier Collaboration Hub', False),
                    ('PURCHASE_ORDERS', 'Automated Purchase Orders', False),
                ]
            ),
        ]

        products_dict = {}
        for code, name, category, version, modules in products_spec:
            prod, _ = Product.objects.update_or_create(
                code=code,
                defaults={
                    'name': name,
                    'category': category,
                    'version': version,
                    'description': f"Enterprise-grade {name} with high scalability and real-time event streaming.",
                    'status': 'active'
                }
            )
            products_dict[code] = prod
            for m_code, m_name, is_core in modules:
                ProductModule.objects.update_or_create(
                    product=prod,
                    code=m_code,
                    defaults={'name': m_name, 'is_core': is_core, 'is_active': True}
                )
        self.stdout.write(self.style.SUCCESS(f"✓ {len(products_spec)} Enterprise Software Products and Modules seeded."))

        # 5. Subscription Plans
        tms_prod = products_dict['GLOBSUITE_TMS']
        plans_data = [
            ('Starter Cloud', 'monthly', 499.00, 10, 20, 25, ['SHIPMENT_MGMT']),
            ('Professional Fleet', 'monthly', 999.00, 25, 50, 100, ['SHIPMENT_MGMT', 'FREIGHT_MGMT', 'FLEET_TRACKING']),
            ('Business Enterprise', 'annual', 9900.00, 100, 200, 500, ['SHIPMENT_MGMT', 'FREIGHT_MGMT', 'FLEET_TRACKING', 'DELIVERY_DISPATCH']),
            ('Global Logistics Suite', 'annual', 19500.00, 500, 1000, 2000, ['SHIPMENT_MGMT', 'FREIGHT_MGMT', 'FLEET_TRACKING', 'CONTAINER_MGMT', 'DELIVERY_DISPATCH']),
            ('Perpetual Enterprise Offline', 'perpetual', 45000.00, 1000, 2500, 5000, ['SHIPMENT_MGMT', 'FREIGHT_MGMT', 'FLEET_TRACKING', 'CONTAINER_MGMT', 'DELIVERY_DISPATCH']),
        ]
        for name, cycle, price, u_lim, d_lim, s_lim, feats in plans_data:
            SubscriptionPlan.objects.update_or_create(
                product=tms_prod,
                name=name,
                defaults={
                    'billing_cycle': cycle,
                    'base_price': Decimal(str(price)),
                    'user_limit': u_lim,
                    'device_limit': d_lim,
                    'storage_limit_gb': s_lim,
                    'features': feats,
                    'is_active': True
                }
            )
        self.stdout.write(self.style.SUCCESS("✓ Subscription Plans seeded."))

        # 6. Pricing Rules
        PricingRule.objects.update_or_create(
            product=tms_prod,
            defaults={
                'wholesale_price': Decimal('1000.00'),
                'distributor_price': Decimal('1200.00'),
                'sub_distributor_price': Decimal('1350.00'),
                'reseller_price': Decimal('1500.00'),
                'end_customer_price': Decimal('1700.00'),
                'min_selling_price': Decimal('1100.00'),
                'max_discount_percentage': Decimal('15.00'),
                'is_active': True
            }
        )
        self.stdout.write(self.style.SUCCESS("✓ Hierarchical Pricing Rules seeded."))

        # 7. Distribution Network Demonstration (Company A, Company B, Company C, Company D, Company E, Company G)
        # Company A: Master Distributor
        comp_a, _ = Company.objects.update_or_create(
            registration_number='MD-APAC-001',
            defaults={
                'name': 'TransAsia Logistics Group (Master Distributor)',
                'company_type': company_types['master_distributor'],
                'parent_company': globsuite_hq,
                'business_email': 'contact@transasia-logistics.com',
                'phone_number': '+65-6789-0123',
                'country': 'Singapore',
                'state': 'Singapore',
                'city': 'Singapore',
                'status': 'active',
                'max_sub_distributor_limit': 20,
                'max_customer_limit': 100,
            }
        )

        user_a, created = PlatformUser.objects.get_or_create(
            email='admin@transasia-logistics.com',
            defaults={
                'username': 'transasia_admin',
                'first_name': 'Kenji',
                'last_name': 'Sato',
                'company': comp_a,
                'is_company_admin': True,
                'company_role': 'MASTER_DIST_ADMIN',
                'is_verified': True,
            }
        )
        if created:
            user_a.set_password('Distributor@123')
            user_a.save()

        # Allocate Products from GlobSuite to Company A
        all_tms_modules = list(tms_prod.modules.values_list('code', flat=True))
        ProductAllocation.objects.update_or_create(
            allocator_company=globsuite_hq,
            recipient_company=comp_a,
            product=tms_prod,
            defaults={
                'allocated_licenses_quota': 150,
                'used_licenses_count': 30,
                'allowed_modules': all_tms_modules,
                'can_redistribute': True,
                'custom_wholesale_price': Decimal('1100.00'),
                'status': 'active'
            }
        )

        # Company B: Regional Distributor under Company A
        comp_b, _ = Company.objects.update_or_create(
            registration_number='DIST-IN-002',
            defaults={
                'name': 'Bharat Freight Network (Distributor)',
                'company_type': company_types['distributor'],
                'parent_company': comp_a,
                'business_email': 'sales@bharatfreight.in',
                'phone_number': '+91-22-6890-5432',
                'country': 'India',
                'state': 'Maharashtra',
                'city': 'Mumbai',
                'status': 'active',
                'max_sub_distributor_limit': 10,
                'max_customer_limit': 50,
            }
        )

        user_b, created = PlatformUser.objects.get_or_create(
            email='admin@bharatfreight.in',
            defaults={
                'username': 'bharat_admin',
                'first_name': 'Rajesh',
                'last_name': 'Sharma',
                'company': comp_b,
                'is_company_admin': True,
                'company_role': 'DIST_ADMIN',
                'is_verified': True,
            }
        )
        if created:
            user_b.set_password('Distributor@123')
            user_b.save()

        # Company A allocates 50 quota to Company B
        ProductAllocation.objects.update_or_create(
            allocator_company=comp_a,
            recipient_company=comp_b,
            product=tms_prod,
            defaults={
                'allocated_licenses_quota': 50,
                'used_licenses_count': 10,
                'allowed_modules': ['SHIPMENT_MGMT', 'FREIGHT_MGMT', 'FLEET_TRACKING'],
                'can_redistribute': True,
                'custom_wholesale_price': Decimal('1250.00'),
                'status': 'active'
            }
        )

        # Company D: Reseller under Company B
        comp_d, _ = Company.objects.update_or_create(
            registration_number='RES-DEL-003',
            defaults={
                'name': 'NorthStar Cargo Systems (Reseller)',
                'company_type': company_types['reseller'],
                'parent_company': comp_b,
                'business_email': 'partner@northstarcargo.com',
                'phone_number': '+91-11-2345-6789',
                'country': 'India',
                'state': 'Delhi',
                'city': 'New Delhi',
                'status': 'active',
            }
        )

        # Company E: End Customer under Company B
        comp_e, _ = Company.objects.update_or_create(
            registration_number='CUST-MUM-004',
            defaults={
                'name': 'Apex Express Logistics (Customer)',
                'company_type': company_types['end_customer'],
                'parent_company': comp_b,
                'business_email': 'ops@apexexpress.in',
                'phone_number': '+91-22-4455-6677',
                'country': 'India',
                'state': 'Maharashtra',
                'city': 'Pune',
                'status': 'active',
            }
        )

        user_e, created = PlatformUser.objects.get_or_create(
            email='admin@apexexpress.in',
            defaults={
                'username': 'apex_admin',
                'first_name': 'Sunil',
                'last_name': 'Mehta',
                'company': comp_e,
                'is_company_admin': True,
                'company_role': 'COMPANY_ADMIN',
                'is_verified': True,
            }
        )
        if created:
            user_e.set_password('Customer@123')
            user_e.save()

        # Company G: Direct Customer of GlobSuite
        comp_g, _ = Company.objects.update_or_create(
            registration_number='CUST-DIR-005',
            defaults={
                'name': 'Nordic Supply Line AB (Direct Customer)',
                'company_type': company_types['end_customer'],
                'parent_company': globsuite_hq,
                'business_email': 'it@nordicsupply.se',
                'phone_number': '+46-8-1234-5678',
                'country': 'Sweden',
                'state': 'Stockholm',
                'city': 'Stockholm',
                'status': 'active',
            }
        )

        # 8. Licenses for Company E and Company G
        # Active Online License for Company E
        lic_e, _ = License.objects.update_or_create(
            license_key='GS-TMS-2026-APEX-ONLINE',
            defaults={
                'license_type': 'online',
                'company': comp_e,
                'product': tms_prod,
                'parent_distributor': comp_a,
                'direct_distributor': comp_b,
                'max_users': 50,
                'max_devices': 100,
                'allowed_modules': ['SHIPMENT_MGMT', 'FREIGHT_MGMT', 'FLEET_TRACKING'],
                'status': 'active',
                'issued_at': timezone.now() - timedelta(days=30),
                'expires_at': timezone.now() + timedelta(days=335),
            }
        )

        # Active Offline Signed License for Company G
        from common.crypto import LicenseCryptoEngine
        lic_g_key = 'GS-TMS-2026-NORD-OFFLINE'
        lic_g_expires = timezone.now() + timedelta(days=300)
        lic_g_envelope = {
            "license_id": lic_g_key,
            "product_code": tms_prod.code,
            "product_name": tms_prod.name,
            "company_uuid": str(comp_g.uuid),
            "company_name": comp_g.name,
            "max_users": 100,
            "max_devices": 200,
            "allowed_modules": all_tms_modules,
            "machine_fingerprint": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
            "issued_at": timezone.now().isoformat(),
            "expires_at": lic_g_expires.isoformat(),
            "grace_period_days": 14,
            "signed_by": "GlobSuite Central Licensing Authority"
        }
        signed_g = LicenseCryptoEngine.sign_payload(lic_g_envelope)

        lic_g, _ = License.objects.update_or_create(
            license_key=lic_g_key,
            defaults={
                'license_type': 'offline',
                'company': comp_g,
                'product': tms_prod,
                'parent_distributor': globsuite_hq,
                'direct_distributor': globsuite_hq,
                'max_users': 100,
                'max_devices': 200,
                'allowed_modules': all_tms_modules,
                'digital_signature': signed_g['signature'],
                'status': 'active',
                'issued_at': timezone.now() - timedelta(days=65),
                'expires_at': lic_g_expires,
            }
        )
        self.stdout.write(self.style.SUCCESS("✓ Online and Offline Cryptographically Signed Licenses ready."))

        # 9. Tenant Org Hierarchy for Company E
        lvl1, _ = OrganizationLevel.objects.update_or_create(
            company=comp_e, level_order=1, defaults={'name': 'Zone'}
        )
        lvl2, _ = OrganizationLevel.objects.update_or_create(
            company=comp_e, level_order=2, defaults={'name': 'Branch'}
        )
        lvl3, _ = OrganizationLevel.objects.update_or_create(
            company=comp_e, level_order=3, defaults={'name': 'Department'}
        )

        unit_west, _ = OrganizationUnit.objects.update_or_create(
            company=comp_e, code='ZONE-WEST',
            defaults={'name': 'Western Zone HQ', 'level': lvl1}
        )
        unit_branch, _ = OrganizationUnit.objects.update_or_create(
            company=comp_e, code='BR-PUNE-01',
            defaults={'name': 'Pune Central Branch', 'level': lvl2, 'parent_unit': unit_west}
        )
        unit_dept, _ = OrganizationUnit.objects.update_or_create(
            company=comp_e, code='DEPT-FLEET-OPS',
            defaults={'name': 'Fleet Operations & Dispatch', 'level': lvl3, 'parent_unit': unit_branch}
        )

        Employee.objects.update_or_create(
            company=comp_e, employee_code='EMP-001',
            defaults={
                'user': user_e,
                'unit': unit_dept,
                'first_name': 'Sunil',
                'last_name': 'Mehta',
                'email': 'sunil.mehta@apexexpress.in',
                'job_title': 'Director of Fleet Operations',
                'department': 'Fleet Operations',
                'date_of_joining': '2023-01-15',
                'status': 'active'
            }
        )
        self.stdout.write(self.style.SUCCESS("✓ Organization hierarchy and employees seeded."))

        # 10. Default RBAC Permissions
        permissions_seed = [
            ('VIEW_COMPANIES', 'View Companies', 'Companies'),
            ('MANAGE_COMPANIES', 'Create/Edit Companies', 'Companies'),
            ('APPROVE_COMPANIES', 'Approve/Reject Signups', 'Companies'),
            ('VIEW_PRODUCTS', 'View Products Catalog', 'Products'),
            ('ALLOCATE_PRODUCTS', 'Allocate Products to Downstream', 'Products'),
            ('GENERATE_LICENSES', 'Generate Product Licenses', 'Licensing'),
            ('REVOKE_LICENSES', 'Revoke Licenses', 'Licensing'),
            ('VIEW_REPORTS', 'View Analytical Reports', 'Reports'),
            ('MANAGE_BILLING', 'Manage Invoices & Payments', 'Billing'),
            ('MANAGE_ORGANIZATION', 'Manage Org Hierarchy & Staff', 'Organization'),
        ]
        for p_code, p_name, p_cat in permissions_seed:
            TenantPermission.objects.update_or_create(
                code=p_code,
                defaults={'name': p_name, 'category': p_cat}
            )

        self.stdout.write(self.style.SUCCESS("======================================================="))
        self.stdout.write(self.style.SUCCESS("🎉 GLOBSUITE ENTERPRISE PLATFORM SEEDED SUCCESSFULLY!"))
        self.stdout.write(self.style.SUCCESS("Master Super Admin: admin@globsuite.io / Admin@123456"))
        self.stdout.write(self.style.SUCCESS("Master Distributor: admin@transasia-logistics.com / Distributor@123"))
        self.stdout.write(self.style.SUCCESS("Distributor Admin:  admin@bharatfreight.in / Distributor@123"))
        self.stdout.write(self.style.SUCCESS("Customer Admin:     admin@apexexpress.in / Customer@123"))
        self.stdout.write(self.style.SUCCESS("======================================================="))


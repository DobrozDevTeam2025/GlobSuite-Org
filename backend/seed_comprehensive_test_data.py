import os
import sys
import django
from decimal import Decimal
from datetime import timedelta

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.utils import timezone
from apps.accounts.models import PlatformUser
from apps.companies.models import Company, CompanyType, CompanyRegistration, DistributionTerritory
from apps.products.models import Product, ProductModule, ProductAllocation
from apps.subscriptions.models import SubscriptionPlan, Subscription
from apps.billing.models import Invoice, Payment, CommissionRule, CommissionTransaction, PricingRule
from apps.licenses.models import License, LicenseActivation, LicenseValidationLog
from apps.organization.models import OrganizationLevel, OrganizationUnit, Employee
from apps.roles.models import TenantPermission, TenantRole, TenantRolePermission, TenantUserRole
from apps.notifications.models import Notification
from apps.audit_logs.models import AuditLog

print("=" * 80)
print("SEEDING COMPREHENSIVE ENTERPRISE TEST DATA INTO MYSQL")
print("=" * 80)

# 1. Fetch Key Entities
super_admin = PlatformUser.objects.get(email='admin@globsuite.io')
globsuite_hq = Company.objects.get(registration_number='GS-ROOT-0001')
comp_a = Company.objects.get(registration_number='MD-APAC-001') # TransAsia (Master Dist)
comp_b = Company.objects.get(registration_number='DIST-IN-002') # Bharat Freight (Regional Dist)
comp_d = Company.objects.get(registration_number='RES-DEL-003') # NorthStar Cargo (Reseller)
comp_e = Company.objects.get(registration_number='CUST-MUM-004') # Apex Express (Customer)
comp_g = Company.objects.get(registration_number='CUST-DIR-005') # Nordic Supply (Direct Customer)

tms_prod = Product.objects.get(code='GLOBSUITE_TMS')
wms_prod = Product.objects.get(code='GLOBSUITE_WMS')
fms_prod = Product.objects.get(code='GLOBSUITE_FMS')

plan_starter = SubscriptionPlan.objects.filter(product=tms_prod, name='Starter Cloud').first()
plan_pro = SubscriptionPlan.objects.filter(product=tms_prod, name='Professional Fleet').first()
plan_ent = SubscriptionPlan.objects.filter(product=tms_prod, name='Business Enterprise').first()
plan_global = SubscriptionPlan.objects.filter(product=tms_prod, name='Global Logistics Suite').first()

# 2. Seed Company Registrations (Partner Application Workflows)
registrations_data = [
    {
        'company_name': 'Pacific Coast Logistics Inc.',
        'registration_number': 'US-CA-99281',
        'website': 'https://pacificcoastlogistics.com',
        'country': 'United States',
        'state': 'California',
        'city': 'Long Beach',
        'address': '120 Pier Ave, Suite 300',
        'industry': 'Port Logistics & Container Drayage',
        'contact_person': 'Robert Vance',
        'business_email': 'rvance@pacificcoastlogistics.com',
        'mobile_number': '+1-310-555-8291',
        'company_type': CompanyType.objects.get(code='distributor'),
        'parent_distributor': globsuite_hq,
        'requested_products': ['GLOBSUITE_TMS', 'GLOBSUITE_WMS'],
        'terms_accepted': True,
        'status': 'pending',
    },
    {
        'company_name': 'SilkRoad Freight Forwarders GmbH',
        'registration_number': 'DE-HAM-55412',
        'website': 'https://silkroad-freight.de',
        'country': 'Germany',
        'state': 'Hamburg',
        'city': 'Hamburg',
        'address': 'Hafenstrasse 45',
        'industry': 'Air & Ocean Freight Forwarding',
        'contact_person': 'Heidi Schmidt',
        'business_email': 'contact@silkroad-freight.de',
        'mobile_number': '+49-40-1234-5678',
        'company_type': CompanyType.objects.get(code='distributor'),
        'parent_distributor': globsuite_hq,
        'requested_products': ['GLOBSUITE_FMS', 'GLOBSUITE_TMS'],
        'terms_accepted': True,
        'status': 'pending',
    },
    {
        'company_name': 'Oriental Cargo Express Ltd.',
        'registration_number': 'HK-KOW-88123',
        'website': 'https://orientalcargo.hk',
        'country': 'Hong Kong',
        'state': 'Kowloon',
        'city': 'Hong Kong',
        'address': '88 Nathan Road, 14th Floor',
        'industry': 'Cross-Border Supply Chain',
        'contact_person': 'Daniel Wong',
        'business_email': 'dwong@orientalcargo.hk',
        'mobile_number': '+852-2345-6789',
        'company_type': CompanyType.objects.get(code='sub_distributor'),
        'parent_distributor': comp_a,
        'requested_products': ['GLOBSUITE_TMS', 'GLOBSUITE_LMS'],
        'terms_accepted': True,
        'status': 'approved',
        'reviewed_by': super_admin,
        'reviewed_at': timezone.now() - timedelta(days=5),
        'review_notes': 'Verified HK business registration & capital requirements. Approved for ASEAN-East Sub-distribution.'
    },
    {
        'company_name': 'SwiftLine Couriers LLC',
        'registration_number': 'AE-DXB-44129',
        'website': 'https://swiftline-uae.com',
        'country': 'United Arab Emirates',
        'state': 'Dubai',
        'city': 'Dubai',
        'address': 'Business Bay Tower 2, Office 804',
        'industry': 'Urban Delivery',
        'contact_person': 'Tariq Al-Mansoor',
        'business_email': 'tariq@swiftline-uae.com',
        'mobile_number': '+971-4-555-0199',
        'company_type': CompanyType.objects.get(code='end_customer'),
        'parent_distributor': comp_a,
        'requested_products': ['GLOBSUITE_LMS'],
        'terms_accepted': True,
        'status': 'rejected',
        'reviewed_by': super_admin,
        'reviewed_at': timezone.now() - timedelta(days=2),
        'review_notes': 'Rejected due to missing audited financial reports and invalid tax identification certificate.'
    }
]

for r_data in registrations_data:
    CompanyRegistration.objects.update_or_create(
        registration_number=r_data['registration_number'],
        defaults=r_data
    )
print(f"✓ Seeded {len(registrations_data)} Company Registration applications (Pending, Approved, Rejected).")

# 3. Seed Distribution Territories
territories_data = [
    (comp_a, 'Singapore', 'Southeast Asia', True),
    (comp_a, 'Japan', 'East Asia', True),
    (comp_a, 'Australia', 'Oceania', False),
    (comp_b, 'India', 'South Asia', True),
    (comp_b, 'Bangladesh', 'South Asia', False),
    (comp_b, 'Sri Lanka', 'South Asia', False),
    (comp_d, 'India', 'Northern Territory & NCR', False),
]

for dist, country, region, exclusive in territories_data:
    DistributionTerritory.objects.update_or_create(
        distributor=dist, country=country, region=region,
        defaults={'is_exclusive': exclusive}
    )
print(f"✓ Seeded {len(territories_data)} Regional Distribution Territories.")

# 4. Seed Subscriptions
now = timezone.now()
subscriptions_data = [
    (comp_e, plan_pro, now - timedelta(days=45), now + timedelta(days=320), 'active', True),
    (comp_g, plan_global, now - timedelta(days=90), now + timedelta(days=275), 'active', True),
    (comp_a, plan_ent, now - timedelta(days=120), now + timedelta(days=245), 'active', True),
    (comp_b, plan_starter, now - timedelta(days=60), now + timedelta(days=305), 'active', True),
]

sub_dict = {}
for comp, plan, s_date, e_date, status, renew in subscriptions_data:
    sub, _ = Subscription.objects.update_or_create(
        company=comp, plan=plan,
        defaults={'start_date': s_date, 'end_date': e_date, 'status': status, 'auto_renew': renew}
    )
    sub_dict[comp.registration_number] = sub
print(f"✓ Seeded {len(subscriptions_data)} Active Company Subscriptions.")

# 5. Seed Invoices and Payments
invoices_data = [
    {
        'invoice_number': 'INV-2026-00101',
        'company': comp_e,
        'subscription': sub_dict['CUST-MUM-004'],
        'subtotal': Decimal('999.00'),
        'tax_percentage': Decimal('18.00'),
        'tax_amount': Decimal('179.82'),
        'discount_amount': Decimal('0.00'),
        'total_amount': Decimal('1178.82'),
        'currency': 'USD',
        'status': 'paid',
        'issue_date': now.date() - timedelta(days=60),
        'due_date': now.date() - timedelta(days=45),
        'paid_date': now.date() - timedelta(days=47),
        'line_items': [{'item': 'TMS Professional Fleet Subscription (Month 1)', 'qty': 1, 'price': 999.00}]
    },
    {
        'invoice_number': 'INV-2026-00102',
        'company': comp_e,
        'subscription': sub_dict['CUST-MUM-004'],
        'subtotal': Decimal('999.00'),
        'tax_percentage': Decimal('18.00'),
        'tax_amount': Decimal('179.82'),
        'discount_amount': Decimal('0.00'),
        'total_amount': Decimal('1178.82'),
        'currency': 'USD',
        'status': 'paid',
        'issue_date': now.date() - timedelta(days=30),
        'due_date': now.date() - timedelta(days=15),
        'paid_date': now.date() - timedelta(days=16),
        'line_items': [{'item': 'TMS Professional Fleet Subscription (Month 2)', 'qty': 1, 'price': 999.00}]
    },
    {
        'invoice_number': 'INV-2026-00103',
        'company': comp_e,
        'subscription': sub_dict['CUST-MUM-004'],
        'subtotal': Decimal('999.00'),
        'tax_percentage': Decimal('18.00'),
        'tax_amount': Decimal('179.82'),
        'discount_amount': Decimal('0.00'),
        'total_amount': Decimal('1178.82'),
        'currency': 'USD',
        'status': 'issued',
        'issue_date': now.date(),
        'due_date': now.date() + timedelta(days=15),
        'paid_date': None,
        'line_items': [{'item': 'TMS Professional Fleet Subscription (Month 3 - Current)', 'qty': 1, 'price': 999.00}]
    },
    {
        'invoice_number': 'INV-2026-00201',
        'company': comp_g,
        'subscription': sub_dict['CUST-DIR-005'],
        'subtotal': Decimal('19500.00'),
        'tax_percentage': Decimal('0.00'),
        'tax_amount': Decimal('0.00'),
        'discount_amount': Decimal('1500.00'),
        'total_amount': Decimal('18000.00'),
        'currency': 'USD',
        'status': 'paid',
        'issue_date': now.date() - timedelta(days=90),
        'due_date': now.date() - timedelta(days=60),
        'paid_date': now.date() - timedelta(days=65),
        'line_items': [{'item': 'Global Logistics Suite Annual Enterprise License (Direct)', 'qty': 1, 'price': 18000.00}]
    },
    {
        'invoice_number': 'INV-2026-00301',
        'company': comp_b,
        'subscription': sub_dict['DIST-IN-002'],
        'subtotal': Decimal('1200.00'),
        'tax_percentage': Decimal('18.00'),
        'tax_amount': Decimal('216.00'),
        'discount_amount': Decimal('0.00'),
        'total_amount': Decimal('1416.00'),
        'currency': 'USD',
        'status': 'paid',
        'issue_date': now.date() - timedelta(days=40),
        'due_date': now.date() - timedelta(days=25),
        'paid_date': now.date() - timedelta(days=28),
        'line_items': [{'item': 'Distributor Quota Allocation Block (10 Node Activation Batch)', 'qty': 1, 'price': 1200.00}]
    },
    {
        'invoice_number': 'INV-2026-00302',
        'company': comp_b,
        'subscription': sub_dict['DIST-IN-002'],
        'subtotal': Decimal('2400.00'),
        'tax_percentage': Decimal('18.00'),
        'tax_amount': Decimal('432.00'),
        'discount_amount': Decimal('0.00'),
        'total_amount': Decimal('2832.00'),
        'currency': 'USD',
        'status': 'overdue',
        'issue_date': now.date() - timedelta(days=25),
        'due_date': now.date() - timedelta(days=5),
        'paid_date': None,
        'line_items': [{'item': 'Distributor Quota Expansion Batch (20 Node Additional Allocation)', 'qty': 1, 'price': 2400.00}]
    }
]

created_invoices = []
for inv_d in invoices_data:
    inv, _ = Invoice.objects.update_or_create(
        invoice_number=inv_d['invoice_number'],
        defaults=inv_d
    )
    created_invoices.append(inv)

    # If paid, generate Payment record
    if inv.status == 'paid':
        Payment.objects.update_or_create(
            invoice=inv,
            defaults={
                'company': inv.company,
                'transaction_reference': f"TXN-STRIPE-{inv.invoice_number[-5:]}-88219",
                'gateway_name': 'Stripe Enterprise',
                'amount': inv.total_amount,
                'currency': inv.currency,
                'payment_method': 'credit_card',
                'status': 'succeeded',
                'verified_at': now - timedelta(days=16)
            }
        )
print(f"✓ Seeded {len(invoices_data)} Billing Invoices & Payment Transactions (Paid, Issued, Overdue).")

# 6. Seed Commission Rules and Transactions
comm_rule_a, _ = CommissionRule.objects.update_or_create(
    distributor=comp_a, product=tms_prod,
    defaults={'commission_percentage': Decimal('15.00'), 'fixed_commission_amount': Decimal('0.00'), 'renewal_commission_percentage': Decimal('10.00')}
)
comm_rule_b, _ = CommissionRule.objects.update_or_create(
    distributor=comp_b, product=tms_prod,
    defaults={'commission_percentage': Decimal('12.00'), 'fixed_commission_amount': Decimal('0.00'), 'renewal_commission_percentage': Decimal('8.00')}
)

inv_apex_paid = Invoice.objects.get(invoice_number='INV-2026-00102')
inv_bharat_paid = Invoice.objects.get(invoice_number='INV-2026-00301')

CommissionTransaction.objects.update_or_create(
    invoice=inv_bharat_paid, distributor=comp_a,
    defaults={
        'source_company': comp_b,
        'amount': Decimal('180.00'),
        'currency': 'USD',
        'status': 'settled',
        'settled_at': now - timedelta(days=20)
    }
)
CommissionTransaction.objects.update_or_create(
    invoice=inv_apex_paid, distributor=comp_b,
    defaults={
        'source_company': comp_e,
        'amount': Decimal('119.88'),
        'currency': 'USD',
        'status': 'settled',
        'settled_at': now - timedelta(days=10)
    }
)
print("✓ Seeded Hierarchical Distributor Commission Ledgers (15% TransAsia, 12% Bharat Freight).")

# 7. Seed License Activations & Hardware Heartbeats
lic_apex = License.objects.get(license_key='GS-TMS-2026-APEX-ONLINE')
lic_nord = License.objects.get(license_key='GS-TMS-2026-NORD-OFFLINE')

LicenseActivation.objects.update_or_create(
    license=lic_apex,
    installation_id='INST-APEX-PUNE-PROD-01',
    defaults={
        'machine_fingerprint': 'a4f9104b2c89e211832049ba38120cde882199042940ba12',
        'hardware_specs': {'cpu': 'Intel Xeon Silver 4214R (24 Cores)', 'ram_gb': 64, 'mac_addr': '00:1A:2B:3C:4D:5E'},
        'os_info': 'Ubuntu 22.04 LTS (GNU/Linux 5.15.0-101-generic x86_64)',
        'activated_ip': '103.21.58.12',
        'activated_at': now - timedelta(days=28),
        'last_heartbeat_at': now - timedelta(minutes=14),
        'status': 'active'
    }
)

LicenseActivation.objects.update_or_create(
    license=lic_nord,
    installation_id='INST-NORDIC-STOCKHOLM-OFFLINE-01',
    defaults={
        'machine_fingerprint': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        'hardware_specs': {'cpu': 'AMD EPYC 7742 (64 Cores)', 'ram_gb': 128, 'mac_addr': '08:00:27:11:22:33'},
        'os_info': 'Red Hat Enterprise Linux 9.2 (Plow)',
        'activated_ip': '193.180.119.45',
        'activated_at': now - timedelta(days=64),
        'last_heartbeat_at': now - timedelta(hours=2),
        'status': 'active'
    }
)

# License Validation Audit Logs
validation_logs = [
    (lic_apex, 'online_heartbeat', '103.21.58.12', True, 'Heartbeat validated successfully. Quota: 12/50 active nodes.', now - timedelta(minutes=14)),
    (lic_apex, 'online_heartbeat', '103.21.58.12', True, 'Heartbeat validated successfully.', now - timedelta(hours=6)),
    (lic_apex, 'online_heartbeat', '103.21.58.12', True, 'Heartbeat validated successfully.', now - timedelta(hours=18)),
    (lic_apex, 'module_access_check', '103.21.58.12', True, 'FLEET_TRACKING entitlement authorized.', now - timedelta(hours=22)),
    (lic_apex, 'module_access_check', '103.21.58.12', False, 'CONTAINER_MGMT not included in Professional Fleet plan.', now - timedelta(days=2)),
    (lic_nord, 'offline_signature_verify', '193.180.119.45', True, 'Ed25519 signature cryptographically verified against GlobSuite Public Key.', now - timedelta(hours=2)),
    (lic_nord, 'tamper_detection', '193.180.119.45', True, 'System clock verified monotonic. Zero rollback detected.', now - timedelta(days=1)),
]

for lic, v_type, ip, valid, reason, ts in validation_logs:
    LicenseValidationLog.objects.create(
        license=lic,
        validation_type=v_type,
        request_ip=ip,
        machine_fingerprint=lic.license_key + "-HWID",
        is_valid=valid,
        reason=reason,
        timestamp=ts
    )
print(f"✓ Seeded License Activations, Hardware Fingerprints, and {len(validation_logs)} Cryptographic Validation Logs.")

# 8. Seed RBAC Tenant Roles
tenant_roles_data = [
    ('Executive Admin', 'TENANT_ADMIN', 'Full control over company portal, billing, users, and organizational structure.', True),
    ('Fleet Manager', 'FLEET_MGR', 'Oversees dispatch, vehicle fleet, driver assignments, and live GPS route maps.', False),
    ('Dispatch Specialist', 'DISPATCHER', 'Generates consignments, assigns drivers, updates waybill statuses.', False),
    ('Finance Controller', 'FIN_CONTROLLER', 'Manages invoices, subscription renewals, payments, and expense ledgers.', False),
    ('Fleet Driver', 'DRIVER', 'Mobile app user executing deliveries, ePOD signatures, and vehicle pre-checks.', False),
    ('Compliance Auditor', 'AUDITOR', 'Read-only access to shipment trails, security logs, and temperature compliance.', False),
]

for name, code, desc, sys_role in tenant_roles_data:
    TenantRole.objects.update_or_create(
        company=comp_e, code=code,
        defaults={'name': name, 'description': desc, 'is_system': sys_role}
    )

# Assign roles to users
role_admin = TenantRole.objects.get(company=comp_e, code='TENANT_ADMIN')
role_fleet = TenantRole.objects.get(company=comp_e, code='FLEET_MGR')
role_disp = TenantRole.objects.get(company=comp_e, code='DISPATCHER')
role_driver = TenantRole.objects.get(company=comp_e, code='DRIVER')

user_apex_admin = PlatformUser.objects.get(email='admin@apexexpress.in')
user_apex_fleet = PlatformUser.objects.get(email='dept.fleet@apexexpress.in')
user_apex_disp = PlatformUser.objects.get(email='dispatcher@apexexpress.in')
user_apex_driver = PlatformUser.objects.get(email='driver.john@apexexpress.in')

TenantUserRole.objects.update_or_create(user=user_apex_admin, role=role_admin)
TenantUserRole.objects.update_or_create(user=user_apex_fleet, role=role_fleet)
TenantUserRole.objects.update_or_create(user=user_apex_disp, role=role_disp)
TenantUserRole.objects.update_or_create(user=user_apex_driver, role=role_driver)
print("✓ Seeded RBAC Tenant Roles and User Permissions for Customer Tenant.")

# 9. Seed System Notifications
notifications_data = [
    # Super Admin Notifications
    (super_admin, globsuite_hq, 'New Distributor Partner Application', 'Pacific Coast Logistics Inc. (Long Beach, CA) submitted registration for TMS & WMS distribution.', 'action_required', False, '/admin/approvals'),
    (super_admin, globsuite_hq, 'Revenue Settlement Processed', 'Monthly commission payouts of $4,850.00 calculated for APAC & India distributors.', 'billing', True, '/admin/finance'),
    (super_admin, globsuite_hq, 'Security Compliance Notice', 'Quarterly Ed25519 master root key rotation completed successfully.', 'security', True, '/admin/licenses'),
    
    # TransAsia (Master Dist) Notifications
    (PlatformUser.objects.get(email='admin@transasia-logistics.com'), comp_a, 'Commission Settlement Credited', '$180.00 earned from Bharat Freight Network quota block settlement.', 'billing', False, '/distributor/billing'),
    (PlatformUser.objects.get(email='admin@transasia-logistics.com'), comp_a, 'Regional Allocation Alert', 'Bharat Freight Network utilized 30 of 50 allocated licenses (60% quota).', 'quota', True, '/distributor/allocations'),
    
    # Bharat Freight (Regional Dist) Notifications
    (PlatformUser.objects.get(email='admin@bharatfreight.in'), comp_b, 'Invoice Overdue Notice', 'Invoice INV-2026-00302 ($2,832.00) is 5 days overdue. Please process settlement.', 'billing', False, '/distributor/invoices'),
    (PlatformUser.objects.get(email='admin@bharatfreight.in'), comp_b, 'New Customer Subscribed', 'Apex Express Logistics activated TMS Professional Fleet plan via NorthStar Cargo.', 'license', True, '/distributor/customers'),
    
    # Apex Express (Customer Admin) Notifications
    (user_apex_admin, comp_e, 'Upcoming Invoice Notice', 'Invoice INV-2026-00103 ($1,178.82) has been issued. Payment due in 15 days.', 'billing', False, '/tenant/invoices'),
    (user_apex_admin, comp_e, 'Live Fleet GPS Enabled', '24 IoT GPS tracking devices synchronized with Fleet Operations dispatch board.', 'system', True, '/tenant/fleet'),
    (user_apex_driver, comp_e, 'New Route Assigned', 'Manifest #MF-8821 assigned: 14 drops on Mumbai-Pune Expressway Corridor.', 'dispatch', False, '/mobile/route'),
]

for u, comp, title, msg, n_type, is_read, url in notifications_data:
    Notification.objects.create(
        user=u,
        company=comp,
        title=title,
        message=msg,
        notification_type=n_type,
        is_read=is_read,
        action_url=url,
        read_at=now - timedelta(days=1) if is_read else None
    )
print(f"✓ Seeded {len(notifications_data)} Real-Time Portal Notifications across Super Admin, Distributor & Customer.")

# 10. Seed Security Audit Logs
audit_entries = [
    (super_admin, globsuite_hq, 'USER_LOGIN', 'PlatformUser', str(super_admin.id), '104.28.19.44', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0', {'auth_method': 'password', 'status': 'success'}, now - timedelta(minutes=45)),
    (super_admin, globsuite_hq, 'LICENSE_GENERATED', 'License', 'GS-TMS-2026-APEX-ONLINE', '104.28.19.44', 'Chrome/130.0', {'type': 'online', 'max_users': 50, 'company': 'Apex Express Logistics'}, now - timedelta(days=30)),
    (super_admin, globsuite_hq, 'OFFLINE_LICENSE_SIGNED', 'License', 'GS-TMS-2026-NORD-OFFLINE', '104.28.19.44', 'Chrome/130.0', {'algorithm': 'Ed25519', 'machine_id': 'e3b0c44298fc1c14...'}, now - timedelta(days=65)),
    (PlatformUser.objects.get(email='admin@transasia-logistics.com'), comp_a, 'QUOTA_ALLOCATED', 'ProductAllocation', 'ALLOC-APAC-002', '165.225.112.50', 'Safari/17.4', {'recipient': 'Bharat Freight Network', 'quota': 50}, now - timedelta(days=25)),
    (user_apex_admin, comp_e, 'EMPLOYEE_ROSTER_UPDATED', 'Employee', 'EMP-001', '103.21.58.12', 'Chrome/130.0', {'action': 'created', 'employee': 'Sunil Mehta'}, now - timedelta(days=15)),
    (user_apex_fleet, comp_e, 'DISPATCH_MANIFEST_GENERATED', 'Consignment', 'MF-8821', '103.21.58.12', 'Chrome/130.0', {'drops': 14, 'driver': 'John D Souza'}, now - timedelta(hours=3)),
]

for u, comp, action, res_type, res_id, ip, ua, snap, ts in audit_entries:
    AuditLog.objects.create(
        user=u,
        company=comp,
        action=action,
        resource_type=res_type,
        resource_id=res_id,
        ip_address=ip,
        user_agent=ua,
        changes_snapshot=snap,
        timestamp=ts
    )
print(f"✓ Seeded {len(audit_entries)} Enterprise Security Audit Trail events.")

print("\n" + "=" * 80)
print("🎉 ALL ENTERPRISE TEST DATA SEEDED SUCCESSFULLY INTO MYSQL!")
print("=" * 80)


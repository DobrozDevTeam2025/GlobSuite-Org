import pytest
from decimal import Decimal
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APIClient
from rest_framework import status

from apps.companies.models import CompanyType, Company, CompanyRegistration
from apps.accounts.models import PlatformUser
from apps.products.models import Product, ProductModule, ProductAllocation
from apps.licenses.models import License, LicenseActivation
from apps.subscriptions.models import SubscriptionPlan, Subscription
from apps.billing.models import PricingRule, Invoice, CommissionTransaction, Payment
from apps.organization.models import OrganizationLevel, OrganizationUnit, Employee
from common.crypto import LicenseCryptoEngine


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def setup_environment(db):
    """Sets up seed environment and returns primary actors."""
    from django.core.management import call_command
    call_command('seed_globsuite')

    super_admin = PlatformUser.objects.get(email='admin@globsuite.io')
    master_dist_admin = PlatformUser.objects.get(email='admin@transasia-logistics.com')
    dist_admin = PlatformUser.objects.get(email='admin@bharatfreight.in')
    customer_admin = PlatformUser.objects.get(email='admin@apexexpress.in')

    return {
        'super_admin': super_admin,
        'master_dist_admin': master_dist_admin,
        'dist_admin': dist_admin,
        'customer_admin': customer_admin,
    }


@pytest.mark.django_db
class TestGlobSuiteBusinessScenarios:

    def test_01_and_02_company_registration_and_approval(self, api_client, setup_environment):
        """Scenarios 1 & 2: GlobSuite registers and approves a company."""
        # 1. Public Signup
        signup_payload = {
            'company_name': 'Singapore Freight Direct',
            'registration_number': 'SG-FD-9988',
            'contact_person': 'Tan Wei Ming',
            'business_email': 'contact@sgfreight.com',
            'mobile_number': '+65-8888-9999',
            'country': 'Singapore',
            'password': 'SecurePassword@123',
            'confirm_password': 'SecurePassword@123',
            'company_type_code': 'distributor',
            'terms_accepted': True
        }
        res = api_client.post('/api/v1/companies/signup/', signup_payload, format='json')
        assert res.status_code == status.HTTP_201_CREATED
        new_company_id = res.data['company_id']
        new_company = Company.objects.get(id=new_company_id)
        assert new_company.status == 'pending'

        # 2. GlobSuite SuperAdmin approves company
        api_client.force_authenticate(user=setup_environment['super_admin'])
        approve_res = api_client.post(f'/api/v1/companies/{new_company_id}/approve/')
        assert approve_res.status_code == status.HTTP_200_OK
        new_company.refresh_from_db()
        assert new_company.status == 'active'

    def test_03_04_05_multi_level_product_distribution(self, api_client, setup_environment):
        """Scenarios 3, 4, 5, 6, 7: Product owner -> Comp A -> Comp B -> Comp C allocation chain."""
        admin = setup_environment['super_admin']
        master_admin = setup_environment['master_dist_admin']
        dist_admin = setup_environment['dist_admin']
        tms = Product.objects.get(code='GLOBSUITE_TMS')

        # Company B creates downstream Company C
        api_client.force_authenticate(user=dist_admin)
        ct_reseller = CompanyType.objects.get(code='reseller')
        comp_b = dist_admin.company

        comp_c_payload = {
            'name': 'Kolkata Cargo Hub',
            'registration_number': 'KOL-CARGO-771',
            'company_type': ct_reseller.id,
            'business_email': 'ops@kolkatacargo.in',
            'phone_number': '+91-33-8899-0011',
            'country': 'India',
            'status': 'active'
        }
        create_res = api_client.post('/api/v1/companies/', comp_c_payload, format='json')
        assert create_res.status_code == status.HTTP_201_CREATED
        comp_c_id = create_res.data['id']
        comp_c = Company.objects.get(id=comp_c_id)
        assert comp_c.parent_company == comp_b

        # Company B allocates 5 units of TMS to Company C (within B's 50 quota)
        alloc_payload = {
            'recipient_company_id': comp_c_id,
            'product_id': tms.id,
            'allocated_licenses_quota': 5,
            'allowed_modules': ['SHIPMENT_MGMT', 'FREIGHT_MGMT'],
            'can_redistribute': False
        }
        alloc_res = api_client.post('/api/v1/products/allocate/', alloc_payload, format='json')
        assert alloc_res.status_code == status.HTTP_201_CREATED

        # Verify allocation created
        alloc = ProductAllocation.objects.get(recipient_company=comp_c, product=tms)
        assert alloc.allocated_licenses_quota == 5
        assert 'SHIPMENT_MGMT' in alloc.allowed_modules

    def test_08_cross_tenant_isolation(self, api_client, setup_environment):
        """Scenario 8: Company D cannot access Company B's unrelated customers."""
        customer = Company.objects.get(registration_number='CUST-MUM-004') # Company E under Comp B
        user_e = setup_environment['customer_admin']

        # Direct customer Company G
        comp_g = Company.objects.get(registration_number='CUST-DIR-005')

        # Authenticate as Company E admin
        api_client.force_authenticate(user=user_e)

        # Attempt to retrieve Company G details
        res = api_client.get(f'/api/v1/companies/{comp_g.id}/')
        assert res.status_code == status.HTTP_404_NOT_FOUND

    def test_09_company_cannot_access_globsuite_admin(self, api_client, setup_environment):
        """Scenario 9: Non-superadmin cannot access platform admin metrics."""
        master_admin = setup_environment['master_dist_admin']
        api_client.force_authenticate(user=master_admin)

        res = api_client.get('/api/v1/reports/dashboard/super-admin/')
        assert res.status_code == status.HTTP_403_FORBIDDEN

    def test_10_end_customer_cannot_distribute(self, api_client, setup_environment):
        """Scenario 10: End customer cannot allocate products to others."""
        cust_admin = setup_environment['customer_admin']
        tms = Product.objects.get(code='GLOBSUITE_TMS')
        comp_g = Company.objects.get(registration_number='CUST-DIR-005')

        api_client.force_authenticate(user=cust_admin)
        res = api_client.post('/api/v1/products/allocate/', {
            'recipient_company_id': comp_g.id,
            'product_id': tms.id,
            'allocated_licenses_quota': 2
        })
        assert res.status_code in [status.HTTP_400_BAD_REQUEST, status.HTTP_403_FORBIDDEN]

    def test_11_and_12_quota_exhaustion_defense(self, api_client, setup_environment):
        """Scenarios 11 & 12: Distributors cannot exceed allocated product and license limits."""
        dist_admin = setup_environment['dist_admin']
        comp_b = dist_admin.company
        tms = Product.objects.get(code='GLOBSUITE_TMS')

        # Check existing allocation for Comp B
        b_alloc = ProductAllocation.objects.get(recipient_company=comp_b, product=tms)
        excessive_quota = b_alloc.remaining_quota + 100

        # Try to allocate more than remaining quota
        comp_d = Company.objects.get(registration_number='RES-DEL-003')
        api_client.force_authenticate(user=dist_admin)

        res = api_client.post('/api/v1/products/allocate/', {
            'recipient_company_id': comp_d.id,
            'product_id': tms.id,
            'allocated_licenses_quota': excessive_quota,
        })
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        assert 'quota exceeded' in res.data['message'].lower()

    def test_13_online_license_activation(self, api_client, setup_environment):
        """Scenario 13: Online license activation binds hardware fingerprint and succeeds."""
        lic = License.objects.get(license_key='GS-TMS-2026-APEX-ONLINE')

        payload = {
            'license_key': lic.license_key,
            'installation_id': 'NODE-SRV-MUMBAI-01',
            'machine_fingerprint': 'sha256_mock_hw_fingerprint_apex_01',
            'hardware_specs': {'cpu': 'Intel Xeon E5', 'cores': 16},
            'os_info': 'Ubuntu 22.04 LTS'
        }
        res = api_client.post('/api/v1/license-validation/validation/activate/', payload, format='json')
        assert res.status_code == status.HTTP_200_OK
        assert res.data['status'] == 'success'
        assert 'SHIPMENT_MGMT' in res.data['allowed_modules']

        lic.refresh_from_db()
        assert lic.status == 'active'
        assert lic.installation_id == 'NODE-SRV-MUMBAI-01'

    def test_14_and_15_offline_license_signing_and_tamper_detection(self, api_client, setup_environment):
        """Scenarios 14 & 15: Offline signing, Ed25519 verification, and tamper rejection."""
        super_admin = setup_environment['super_admin']
        tms = Product.objects.get(code='GLOBSUITE_TMS')
        comp_g = Company.objects.get(registration_number='CUST-DIR-005')

        # Generate a test license
        lic = License.objects.create(
            license_key='GS-OFFLINE-TEST-KEY',
            license_type='offline',
            company=comp_g,
            product=tms,
            max_users=20,
            allowed_modules=['SHIPMENT_MGMT'],
            expires_at=timezone.now() + timedelta(days=90),
            status='allocated'
        )

        api_client.force_authenticate(user=super_admin)
        sign_res = api_client.post('/api/v1/licenses/offline/sign-request/', {
            'request_payload': {
                'license_key': lic.license_key,
                'machine_fingerprint': 'valid_airgap_hw_hash_7788'
            }
        }, format='json')
        assert sign_res.status_code == status.HTTP_200_OK
        signed_pkg = sign_res.data['license_file_content']

        # 1. Verify valid package
        verify_res = api_client.post('/api/v1/licenses/offline/verify/', {
            'license_package': signed_pkg,
            'local_machine_fingerprint': 'valid_airgap_hw_hash_7788',
        }, format='json')
        assert verify_res.status_code == status.HTTP_200_OK
        assert verify_res.data['is_valid'] is True

        # 2. Tamper with payload (modify max_users from 20 to 2000)
        tampered_pkg = dict(signed_pkg)
        tampered_pkg['payload'] = dict(signed_pkg['payload'])
        tampered_pkg['payload']['max_users'] = 2000

        tamper_res = api_client.post('/api/v1/licenses/offline/verify/', {
            'license_package': tampered_pkg,
            'local_machine_fingerprint': 'valid_airgap_hw_hash_7788'
        }, format='json')
        assert tamper_res.status_code == status.HTTP_400_BAD_REQUEST
        assert tamper_res.data['is_valid'] is False

    def test_16_and_17_expired_license_rejection_and_renewal(self, api_client, setup_environment):
        """Scenarios 16 & 17: Expired license rejection and renewal extension."""
        lic = License.objects.get(license_key='GS-TMS-2026-APEX-ONLINE')
        lic.expires_at = timezone.now() - timedelta(days=30)
        lic.grace_period_days = 5
        lic.status = 'expired'
        lic.save()

        # Validation request should reject
        val_res = api_client.post('/api/v1/license-validation/validation/validate/', {
            'license_key': lic.license_key
        })
        assert val_res.status_code == status.HTTP_403_FORBIDDEN
        assert val_res.data['is_valid'] is False

        # SuperAdmin renews license
        api_client.force_authenticate(user=setup_environment['super_admin'])
        renew_res = api_client.post(f'/api/v1/licenses/{lic.id}/renew/', {'days': 180})
        assert renew_res.status_code == status.HTTP_200_OK

        lic.refresh_from_db()
        assert lic.status == 'active'
        assert lic.expires_at > timezone.now()

    def test_20_pricing_and_commission_calculation(self, api_client, setup_environment):
        """Scenario 20: Pricing and distributor margin commission calculation."""
        comp_e = Company.objects.get(registration_number='CUST-MUM-004') # Child of Comp B
        comp_b = comp_e.parent_company

        # Create invoice for Comp E
        inv = Invoice.objects.create(
            invoice_number='INV-TEST-2026-001',
            company=comp_e,
            subtotal=Decimal('2000.00'),
            total_amount=Decimal('2000.00'),
            currency='USD',
            status='issued',
            due_date=timezone.now().date() + timedelta(days=15)
        )

        api_client.force_authenticate(user=setup_environment['customer_admin'])
        pay_res = api_client.post('/api/v1/billing/payments/process/', {
            'invoice_id': inv.id,
            'payment_method': 'credit_card'
        })
        assert pay_res.status_code == status.HTTP_200_OK

        inv.refresh_from_db()
        assert inv.status == 'paid'

        # Verify commission recorded for parent distributor Comp B (15% of 2000 = 300)
        comm = CommissionTransaction.objects.filter(invoice=inv, distributor=comp_b).first()
        assert comm is not None
        assert comm.amount == Decimal('300.00')
        assert comm.status == 'approved'

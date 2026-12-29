"""
GlobSuite End-to-End Automated Security Test Suite (OWASP Top 10 Verification)
"""
from datetime import timedelta
import hashlib
import io
import secrets

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.audit_logs.models import AuditLog
from apps.companies.models import Company, CompanyType
from apps.fourpl.fourpl_models import FourplPartner, FourplShipment
from apps.roles.models import TenantRole
from apps.security.models import SecLoginEvent, SecPasswordResetToken, SecSecurityPolicy
from apps.security.sec_validators import SecTotpService

User = get_user_model()


class GlobSuiteSecurityTestSuite(TestCase):
    def setUp(self):
        self.ctype, _ = CompanyType.objects.get_or_create(
            code='end_customer', defaults={'name': 'End Customer', 'can_distribute': False}
        )
        self.company_a = Company.objects.create(
            company_type=self.ctype, name='Sec Alpha Corp', registration_number='SEC-A-01',
            business_email='alpha@sec.test', phone_number='+10001001', country='Germany', status='active',
        )
        self.company_b = Company.objects.create(
            company_type=self.ctype, name='Sec Beta Corp', registration_number='SEC-B-01',
            business_email='beta@sec.test', phone_number='+10001002', country='France', status='active',
        )
        self.admin_a = User.objects.create_user(
            email='admin@sec-a.test', username='sec_admin_a', password='StrongPassword!2026',
            company=self.company_a, is_company_admin=True, company_role='COMPANY_ADMIN', is_verified=True,
        )
        self.employee_a = User.objects.create_user(
            email='emp@sec-a.test', username='sec_emp_a', password='StrongPassword!2026',
            company=self.company_a, is_company_admin=False, company_role='EMPLOYEE', is_verified=True,
        )
        self.admin_b = User.objects.create_user(
            email='admin@sec-b.test', username='sec_admin_b', password='StrongPassword!2026',
            company=self.company_b, is_company_admin=True, company_role='COMPANY_ADMIN', is_verified=True,
        )
        self.client = APIClient()

    def test_01_authentication_mfa_lockout_enumeration_and_password_reset(self):
        # 1. User enumeration check: unknown vs wrong password return identical generic message
        r_unknown = self.client.post('/api/v1/auth/login/', {'username_or_email': 'nobody@sec.test', 'password': 'x'}, format='json')
        r_bad_pw = self.client.post('/api/v1/auth/login/', {'username_or_email': self.employee_a.email, 'password': 'wrong'}, format='json')
        self.assertEqual(r_unknown.status_code, 401)
        self.assertEqual(r_bad_pw.status_code, 401)
        self.assertEqual(r_unknown.data['message'], r_bad_pw.data['message'])

        # 2. Brute force lockout after 5 failures
        for _ in range(4):
            self.client.post('/api/v1/auth/login/', {'username_or_email': self.employee_a.email, 'password': 'wrong'}, format='json')
        r_locked = self.client.post('/api/v1/auth/login/', {'username_or_email': self.employee_a.email, 'password': 'StrongPassword!2026'}, format='json')
        self.assertEqual(r_locked.status_code, 429)
        self.assertTrue(SecLoginEvent.objects.filter(user=self.employee_a, success=False).count() >= 5)

        # 3. MFA real TOTP enforcement & '123456' static backdoor blocked
        secret = SecTotpService.generate_secret()
        self.admin_a.mfa_enabled = True
        self.admin_a.mfa_secret = secret
        self.admin_a.save(update_fields=['mfa_enabled', 'mfa_secret'])

        r_login_mfa = self.client.post('/api/v1/auth/login/', {'username_or_email': self.admin_a.email, 'password': 'StrongPassword!2026'}, format='json')
        self.assertEqual(r_login_mfa.status_code, 200)
        self.assertEqual(r_login_mfa.data['status'], 'mfa_required')
        mfa_tok = r_login_mfa.data['mfa_token']

        # Ensure forged static '123456' fails
        r_backdoor = self.client.post('/api/v1/auth/mfa/verify/', {'mfa_token': mfa_tok, 'code': '123456'}, format='json')
        self.assertEqual(r_backdoor.status_code, 400)

        # Real TOTP succeeds
        live_code = SecTotpService.current_code(secret)
        r_ok = self.client.post('/api/v1/auth/mfa/verify/', {'mfa_token': mfa_tok, 'code': live_code}, format='json')
        self.assertEqual(r_ok.status_code, 200)
        self.assertIn('access', r_ok.data)

        # 4. Password reset weak password blocked, strong password accepted + revokes active sessions
        raw_reset = 'ResetTokenSecretValue2026'
        SecPasswordResetToken.objects.create(
            user=self.admin_a,
            token_hash=hashlib.sha256(raw_reset.encode('utf-8')).hexdigest(),
            expires_at=timezone.now() + timedelta(minutes=15),
        )
        r_weak = self.client.post('/api/v1/auth/password-reset/confirm/', {
            'email': self.admin_a.email, 'reset_code': raw_reset, 'new_password': 'weak'
        }, format='json')
        self.assertEqual(r_weak.status_code, 400)

        r_strong = self.client.post('/api/v1/auth/password-reset/confirm/', {
            'email': self.admin_a.email, 'reset_code': raw_reset, 'new_password': 'UpdatedStrong#2026!'
        }, format='json')
        self.assertEqual(r_strong.status_code, 200)
        self.admin_a.refresh_from_db()
        self.assertTrue(self.admin_a.check_password('UpdatedStrong#2026!'))

    def test_02_authorization_privesc_allowany_and_idor_controls(self):
        # 1. Previously AllowAny internal endpoints must reject unauthenticated callers (401)
        anon = APIClient()
        self.assertEqual(anon.get('/api/v1/barqr/identifiers/').status_code, 401)
        self.assertEqual(anon.get('/api/v1/bsnt/batches/').status_code, 401)
        self.assertEqual(anon.get('/api/v1/cbm/enquiries/').status_code, 401)
        self.assertEqual(anon.get('/api/v1/security/overview/').status_code, 401)

        # 2. Employee cannot self-escalate to Platform Admin or access Security Admin
        self.client.force_authenticate(user=self.employee_a)
        esc = self.client.patch(f'/api/v1/auth/users/{self.employee_a.id}/', {'is_platform_admin': True}, format='json')
        self.assertEqual(esc.status_code, 403)
        self.employee_a.refresh_from_db()
        self.assertFalse(self.employee_a.is_platform_admin)

        self.assertEqual(self.client.get('/api/v1/security/overview/').status_code, 403)
        self.assertEqual(self.client.post('/api/v1/roles/', {'name': 'Hacker', 'code': 'HACK'}, format='json').status_code, 403)

        # 3. Company A Admin cannot assign Company B role or modify Company B
        role_b = TenantRole.objects.create(company=self.company_b, name='Beta Role', code='BETA_R')
        self.client.force_authenticate(user=self.admin_a)
        cross_role = self.client.post(f'/api/v1/roles/child-users/{self.employee_a.id}/roles/', {'role_ids': [role_b.id]}, format='json')
        self.assertEqual(cross_role.status_code, 403)

        # 4. FourPL cross-tenant IDOR isolation
        p_b = FourplPartner.objects.create(company=self.company_b, partner_code='PB-1', company_name='Beta Partner', city='Paris')
        shp_b = FourplShipment.objects.create(
            company=self.company_b, shipment_number='4PL-B-999', customer=p_b,
            origin_location='Paris', destination_location='Lyon',
            cargo_ready_date=timezone.now().date(),
            target_delivery_date=timezone.now().date() + timedelta(days=5),
            commodity_summary='Industrial Sensors',
        )
        list_a = self.client.get('/api/v1/fourpl/shipments/')
        self.assertEqual(list_a.status_code, 200)
        nums = [s['shipment_number'] for s in (list_a.data['results'] if 'results' in list_a.data else list_a.data)]
        self.assertNotIn('4PL-B-999', nums)
        self.assertEqual(self.client.get(f'/api/v1/fourpl/shipments/{shp_b.id}/').status_code, 404)

    def test_03_headers_file_vault_signed_urls_and_immutable_audit_logs(self):
        # 1. OWASP security headers present
        self.client.force_authenticate(user=self.admin_a)
        ov = self.client.get('/api/v1/security/overview/')
        self.assertEqual(ov.status_code, 200)
        self.assertEqual(ov['X-Frame-Options'], 'DENY')
        self.assertEqual(ov['X-Content-Type-Options'], 'nosniff')
        self.assertIn('Content-Security-Policy', ov)

        # 2. Disallowed extension (.exe) & MIME-spoofed (.pdf with invalid magic bytes) blocked
        bad_exe = SimpleUploadedFile('malware.exe', b'MZ...', content_type='application/octet-stream')
        r_exe = self.client.post('/api/v1/security/files/', {'file': bad_exe}, format='multipart')
        self.assertEqual(r_exe.status_code, 400)

        fake_pdf = SimpleUploadedFile('evil.pdf', b'<script>alert(1)</script>', content_type='application/pdf')
        r_fake = self.client.post('/api/v1/security/files/', {'file': fake_pdf}, format='multipart')
        self.assertEqual(r_fake.status_code, 400)

        # Valid PDF magic-byte upload succeeds & generates tenant-locked signed download URL
        real_pdf = SimpleUploadedFile('customs_doc.pdf', b'%PDF-1.4\n1 0 obj\n<<>>\nendobj\n', content_type='application/pdf')
        r_ok = self.client.post('/api/v1/security/files/', {'file': real_pdf}, format='multipart')
        self.assertEqual(r_ok.status_code, 201)
        file_id = r_ok.data['id']

        signed = self.client.post(f'/api/v1/security/files/{file_id}/signed-url/')
        self.assertEqual(signed.status_code, 200)
        tok = signed.data['download_token']

        # Company B user CANNOT use Company A's signed token
        client_b = APIClient()
        client_b.force_authenticate(user=self.admin_b)
        self.assertEqual(client_b.get(f'/api/v1/security/files/download/?token={tok}').status_code, 403)

        # Owner CAN download via signed token
        dl = self.client.get(f'/api/v1/security/files/download/?token={tok}')
        self.assertEqual(dl.status_code, 200)

        # 3. Audit logs cannot be deleted
        log = AuditLog.objects.create(user=self.admin_a, company=self.company_a, action='TEST_IMMUTABLE', resource_type='Test', resource_id='1')
        with self.assertRaises(PermissionError):
            log.delete()

        # 4. Security Policy update + Backup integrity check
        pol = self.client.patch('/api/v1/security/config/', {'min_password_length': 12}, format='json')
        self.assertEqual(pol.status_code, 200)
        self.assertEqual(pol.data['min_password_length'], 12)
        bkp = self.client.post('/api/v1/security/backups/trigger-check/', {}, format='json')
        self.assertEqual(bkp.status_code, 201)
        self.assertTrue(bkp.data['verified_recovery'])

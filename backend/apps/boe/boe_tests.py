"""
GlobSuite Bill of Entry (BOE) Management System
Comprehensive Automated Test Suite (Tenant Isolation, RBAC, Maker-Checker,
Conditional Checklists, Filing Idempotency, Queries/Exams, Assessment/Payment,
Partial Release, Amendments, Secure Uploads & Exports)
"""
import hashlib
import hmac
import json
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.boe.boe_models import (
    BoeAmendment,
    BoeAuditLog,
    BoeChecklistTemplate,
    BoeComment,
    BoeCustomsQuery,
    BoeDeclaration,
    BoeDocument,
    BoeExamination,
    BoeExchangeRate,
    BoeFilingEvent,
    BoeImportFile,
    BoeIntegrationConfig,
    BoeItemLine,
    BoeJurisdiction,
    BoeParty,
    BoePayment,
    BoeRoleScope,
    BoeSupportElevation,
    BoeTariffReference,
)
from apps.boe.boe_seed_data import seed_boe_demo_data
from apps.companies.models import Company, CompanyType

User = get_user_model()


class BoeEnterpriseTestSuite(TestCase):
    def setUp(self):
        self.today = timezone.now().date()
        self.now = timezone.now()

        self.cust_type, _ = CompanyType.objects.get_or_create(
            code='end_customer', defaults={'name': 'End Customer', 'can_distribute': False}
        )
        self.company_a = Company.objects.create(
            company_type=self.cust_type, name='Alpha Imports Corp', registration_number='REG-ALPHA-01',
            business_email='ops@alpha.test', phone_number='+10000001', country='IN', status='active'
        )
        self.company_b = Company.objects.create(
            company_type=self.cust_type, name='Beta Logistics Ltd', registration_number='REG-BETA-01',
            business_email='ops@beta.test', phone_number='+10000002', country='US', status='active'
        )

        self.super_admin = User.objects.create_superuser(
            email='super@globsuite.test', username='superadmin_boe', password='Password!2026'
        )
        self.maker_a = User.objects.create_user(
            email='maker@alpha.test', username='maker_a', password='Password!2026', company=self.company_a
        )
        self.checker_a = User.objects.create_user(
            email='checker@alpha.test', username='checker_a', password='Password!2026', company=self.company_a
        )
        self.auditor_a = User.objects.create_user(
            email='auditor@alpha.test', username='auditor_a', password='Password!2026', company=self.company_a
        )
        self.customer_a = User.objects.create_user(
            email='cust@alpha.test', username='customer_a', password='Password!2026', company=self.company_a
        )
        self.admin_b = User.objects.create_user(
            email='admin@beta.test', username='admin_b', password='Password!2026',
            company=self.company_b, is_company_admin=True, company_role='COMPANY_ADMIN'
        )

        # Master / Reference Data for Company A
        self.jur_in = BoeJurisdiction.objects.create(
            company=self.company_a, country_code='IN', country_name='India',
            declaration_term='Bill of Entry', form_code='BOE-HC', currency_code='INR',
            supports_partial_clearance=True, supports_refund_claims=True,
            mandatory_header_fields=['importer_party', 'customs_office_code', 'port_code', 'invoice_number'],
            mandatory_line_fields=['hs_code', 'country_of_origin', 'quantity', 'item_invoice_value'],
            approval_status='APPROVED',
        )
        self.imp_a1 = BoeParty.objects.create(
            company=self.company_a, party_type='IMPORTER', party_code='IMP-A1',
            legal_name='Alpha Consumer Goods', country_code='IN', screening_status='CLEAR'
        )
        self.imp_a2 = BoeParty.objects.create(
            company=self.company_a, party_type='IMPORTER', party_code='IMP-A2',
            legal_name='Other Client Division', country_code='IN', screening_status='CLEAR'
        )
        self.broker_a = BoeParty.objects.create(
            company=self.company_a, party_type='CUSTOMS_BROKER', party_code='BRK-A1',
            legal_name='Licensed Broker A', broker_licence_no='LIC-991', country_code='IN', screening_status='CLEAR'
        )
        self.tariff_in = BoeTariffReference.objects.create(
            company=self.company_a, jurisdiction=self.jur_in, country_code='IN',
            hs_code='84713010', description='Portable laptops',
            duty_components_rates=[
                {'code': 'BCD', 'name': 'Basic Duty', 'rate_pct': '10.00', 'basis': 'AD_VALOREM'},
                {'code': 'IGST', 'name': 'IGST', 'rate_pct': '18.00', 'basis': 'CUMULATIVE'},
            ],
            effective_from=self.today - timedelta(days=30),
            source_authority='Official Schedule Demo', approval_status='APPROVED',
        )
        BoeExchangeRate.objects.create(
            company=self.company_a, country_code='IN', from_currency='USD', to_currency='INR',
            rate=Decimal('80.000000'), source_name='Customs Gazette', effective_from=self.today - timedelta(days=10),
            approval_status='APPROVED',
        )
        BoeChecklistTemplate.objects.create(
            company=self.company_a, country_code='IN', document_type='COMMERCIAL_INVOICE',
            document_label='Commercial Invoice', is_mandatory=True,
        )
        BoeChecklistTemplate.objects.create(
            company=self.company_a, country_code='IN', hs_prefix='8471', document_type='PRODUCT_REGISTRATION',
            document_label='Electronics Registration', is_mandatory=True,
        )

        # Assign RBAC Scopes
        BoeRoleScope.objects.create(company=self.company_a, user=self.maker_a, boe_role_code='IMPORT_DOC_EXEC')
        BoeRoleScope.objects.create(company=self.company_a, user=self.checker_a, boe_role_code='CUSTOMS_SUPERVISOR')
        BoeRoleScope.objects.create(company=self.company_a, user=self.checker_a, boe_role_code='FINANCE_USER')
        BoeRoleScope.objects.create(company=self.company_a, user=self.auditor_a, boe_role_code='AUDITOR_READONLY')
        BoeRoleScope.objects.create(
            company=self.company_a, user=self.customer_a, boe_role_code='IMPORTER_CUSTOMER', customer_party=self.imp_a1
        )

        # Import Files & Declarations
        self.imp_file_a = BoeImportFile.objects.create(
            company=self.company_a, import_ref='IMP-A-001', jurisdiction=self.jur_in, importer=self.imp_a1,
            country_of_export='CN', country_of_origin='CN', port_of_loading='CNSZX',
            port_of_discharge='INNSA', customs_office_code='INNSA1', transport_mode='FCL',
        )
        self.decl_a1 = BoeDeclaration.objects.create(
            company=self.company_a, import_file=self.imp_file_a, jurisdiction=self.jur_in,
            internal_boe_number='BOE-A-0001', declaration_name='Bill of Entry',
            customs_office_code='INNSA1', port_code='INNSA', importer_party=self.imp_a1,
            broker_party=self.broker_a, country_of_export='CN', country_of_origin='CN',
            destination_country='IN', invoice_number='INV-A-100', invoice_currency='USD',
            invoice_amount=Decimal('1000.00'), transport_mode='FCL', prepared_by=self.maker_a,
        )
        self.decl_a2 = BoeDeclaration.objects.create(
            company=self.company_a, import_file=self.imp_file_a, jurisdiction=self.jur_in,
            internal_boe_number='BOE-A-0002', declaration_name='Bill of Entry',
            customs_office_code='INNSA1', port_code='INNSA', importer_party=self.imp_a2,
            country_of_export='CN', country_of_origin='CN', destination_country='IN',
            invoice_number='INV-A-200', invoice_currency='USD', invoice_amount=Decimal('2000.00'),
        )

        self.client = APIClient()

    def test_01_tenant_isolation_and_support_elevation(self):
        # Company B admin cannot see or fetch Company A declarations
        self.client.force_authenticate(user=self.admin_b)
        res_list = self.client.get('/api/v1/boe/declarations/')
        self.assertEqual(res_list.status_code, 200)
        ids = [r['id'] for r in res_list.data.get('results', res_list.data)]
        self.assertNotIn(self.decl_a1.id, ids)

        res_detail = self.client.get(f'/api/v1/boe/declarations/{self.decl_a1.id}/')
        self.assertIn(res_detail.status_code, (403, 404))

        # Platform Super Admin has no routine access without audited support elevation
        self.client.force_authenticate(user=self.super_admin)
        res_sa_denied = self.client.get(f'/api/v1/boe/declarations/{self.decl_a1.id}/')
        self.assertIn(res_sa_denied.status_code, (403, 404))

        # Grant time-limited support elevation
        BoeSupportElevation.objects.create(
            support_user=self.super_admin, target_company=self.company_a,
            authorized_by=self.checker_a, reason_code='INCIDENT_P1',
            justification='Investigating filing event ACK delay', expires_at=self.now + timedelta(hours=2),
        )
        res_sa_ok = self.client.get(f'/api/v1/boe/declarations/{self.decl_a1.id}/')
        self.assertEqual(res_sa_ok.status_code, 200)

    def test_02_rbac_and_customer_comment_isolation(self):
        # Read-only auditor cannot create declarations
        self.client.force_authenticate(user=self.auditor_a)
        res_aud_create = self.client.post('/api/v1/boe/declarations/', {
            'import_file': self.imp_file_a.id, 'jurisdiction': self.jur_in.id,
            'internal_boe_number': 'BOE-AUD-BLOCK', 'customs_office_code': 'INNSA1',
            'port_code': 'INNSA', 'importer_party': self.imp_a1.id,
            'country_of_export': 'CN', 'country_of_origin': 'CN', 'destination_country': 'IN',
        }, format='json')
        self.assertEqual(res_aud_create.status_code, 403)

        # Customer A sees only imp_a1 declaration, not imp_a2, and only CUSTOMER_VISIBLE comments
        BoeComment.objects.create(company=self.company_a, declaration=self.decl_a1, visibility='INTERNAL', body='Internal broker margin note')
        BoeComment.objects.create(company=self.company_a, declaration=self.decl_a1, visibility='CUSTOMER_VISIBLE', body='Please upload packing list')

        self.client.force_authenticate(user=self.customer_a)
        decls = self.client.get('/api/v1/boe/declarations/').data.get('results', [])
        decl_nums = [d['internal_boe_number'] for d in decls]
        self.assertIn('BOE-A-0001', decl_nums)
        self.assertNotIn('BOE-A-0002', decl_nums)

        comments = self.client.get(f'/api/v1/boe/comments/?declaration_id={self.decl_a1.id}').data.get('results', [])
        self.assertEqual(len(comments), 1)
        self.assertEqual(comments[0]['visibility'], 'CUSTOMER_VISIBLE')

    def test_03_conditional_checklist_ai_validation_maker_checker_and_idempotent_filing(self):
        # Add AI-suggested line (requires human classification review)
        line = BoeItemLine.objects.create(
            company=self.company_a, declaration=self.decl_a1, line_number=1,
            commercial_description='Enterprise Laptop', hs_code='84713010', tariff_reference=self.tariff_in,
            classification_source='AI_SUGGESTION', is_ai_suggested=True,
            classification_review_status='PENDING_REVIEW', country_of_origin='CN',
            quantity=Decimal('10.000'), item_invoice_value=Decimal('1000.00'),
        )

        # Validate fails due to unapproved AI HS suggestion & missing checklist docs
        self.client.force_authenticate(user=self.maker_a)
        val_res = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/validate_boe/')
        self.assertEqual(val_res.status_code, 200)
        self.assertFalse(val_res.data['is_valid'])
        checklist_types = [c.document_type for c in self.decl_a1.checklist_items.all()]
        self.assertIn('PRODUCT_REGISTRATION', checklist_types)

        # Upload & approve required documents + review AI HS classification
        for dtype in ('COMMERCIAL_INVOICE', 'PRODUCT_REGISTRATION'):
            d = BoeDocument.objects.create(
                company=self.company_a, declaration=self.decl_a1, document_type=dtype,
                title=f'{dtype} Doc', status='APPROVED',
            )
        line.licence_permit_ref = 'BIS-REG-2026-99'
        line.save()

        self.client.force_authenticate(user=self.checker_a)
        self.client.post(f'/api/v1/boe/item-lines/{line.id}/review_classification/', {'status': 'APPROVED'}, format='json')
        self.client.post(f'/api/v1/boe/item-lines/{line.id}/review_valuation/', {'status': 'APPROVED', 'declared_customs_value': '80000.00'}, format='json')

        # Maker submits for internal approval
        self.client.force_authenticate(user=self.maker_a)
        sub_app = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/submit_approval/')
        self.assertEqual(sub_app.status_code, 200)

        # Maker lacks boe.approve -> 403; and even a user WITH boe.approve cannot self-approve -> 400
        self_app = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/decide_approval/', {'decision': 'APPROVED'}, format='json')
        self.assertEqual(self_app.status_code, 403)
        BoeRoleScope.objects.create(company=self.company_a, user=self.maker_a, boe_role_code='IMPORT_OPS_MANAGER')
        self_app_2 = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/decide_approval/', {'decision': 'APPROVED'}, format='json')
        self.assertEqual(self_app_2.status_code, 400)

        # Checker approves declaration
        self.client.force_authenticate(user=self.checker_a)
        ok_app = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/decide_approval/', {'decision': 'APPROVED'}, format='json')
        self.assertEqual(ok_app.status_code, 200)

        # Idempotent gateway submission creates immutable version & avoids duplicates
        gw1 = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/submit_gateway/', {
            'idempotency_key': 'IDEM-TEST-001', 'gateway_provider': 'MOCK_SINGLE_WINDOW'
        }, format='json')
        self.assertEqual(gw1.status_code, 201)
        self.assertTrue(gw1.data['official_declaration_ref'].startswith('IN-CUS-'))

        gw2 = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/submit_gateway/', {
            'idempotency_key': 'IDEM-TEST-001', 'gateway_provider': 'MOCK_SINGLE_WINDOW'
        }, format='json')
        self.assertEqual(gw2.status_code, 201)
        self.assertEqual(gw1.data['id'], gw2.data['id'])
        self.assertEqual(BoeFilingEvent.objects.filter(declaration=self.decl_a1).count(), 1)
        self.assertEqual(self.decl_a1.versions.count(), 1)

    def test_04_estimate_vs_official_payment_reconciliation_release_and_closure(self):
        BoeItemLine.objects.create(
            company=self.company_a, declaration=self.decl_a1, line_number=1,
            commercial_description='Industrial Laptop', hs_code='84713010', tariff_reference=self.tariff_in,
            classification_review_status='APPROVED', valuation_review_status='APPROVED',
            country_of_origin='CN', quantity=Decimal('10.000'), item_invoice_value=Decimal('1000.00'),
        )
        self.client.force_authenticate(user=self.checker_a)

        # Internal Estimate from approved effective-dated tariff & FX (1000 USD * 80 = 80,000 INR)
        est_res = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/calculate_estimate/')
        self.assertEqual(est_res.status_code, 201)
        self.assertFalse(est_res.data['is_official'])
        self.assertEqual(Decimal(est_res.data['assessed_customs_value']), Decimal('80000.00'))

        # Official Assessment
        off_res = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/record_official_assessment/', {
            'assessment_kind': 'FINAL_OFFICIAL',
            'assessment_reference': 'OFF-9001',
            'currency_code': 'INR',
            'assessed_customs_value': '80000.00',
            'components': [{'component_code': 'BCD', 'amount': '8000.00', 'net_payable': '8000.00'},
                           {'component_code': 'IGST', 'amount': '15840.00', 'net_payable': '15840.00'}],
        }, format='json')
        self.assertEqual(off_res.status_code, 201)
        self.assertTrue(off_res.data['is_official'])

        # Partial payment -> not yet reconciled
        p1 = self.client.post('/api/v1/boe/payments/', {
            'declaration': self.decl_a1.id, 'assessment': off_res.data['id'],
            'payment_reference': 'CH-01', 'payment_provider': 'Bank', 'payer_name': 'Alpha',
            'currency_code': 'INR', 'amount': '10000.00', 'is_partial': True, 'verification_status': 'VERIFIED'
        }, format='json')
        self.assertEqual(p1.status_code, 201)
        recon1 = self.client.get(f'/api/v1/boe/declarations/{self.decl_a1.id}/reconcile_payments/')
        self.assertFalse(recon1.data['reconciled'])
        self.assertEqual(recon1.data['balance'], '13840.00')

        # Second payment completes reconciliation
        self.client.post('/api/v1/boe/payments/', {
            'declaration': self.decl_a1.id, 'assessment': off_res.data['id'],
            'payment_reference': 'CH-02', 'payment_provider': 'Bank', 'payer_name': 'Alpha',
            'currency_code': 'INR', 'amount': '13840.00', 'is_partial': True, 'verification_status': 'VERIFIED'
        }, format='json')
        recon2 = self.client.get(f'/api/v1/boe/declarations/{self.decl_a1.id}/reconcile_payments/')
        self.assertTrue(recon2.data['reconciled'])

        # Open query blocks closure until outcome & evidence recorded
        ev_doc = BoeDocument.objects.create(company=self.company_a, declaration=self.decl_a1, document_type='AUTHORITY_CORRESPONDENCE', title='Query Reply Proof', status='APPROVED')
        q = BoeCustomsQuery.objects.create(
            company=self.company_a, declaration=self.decl_a1, query_number='Q-01',
            authority_name='Appraiser', response_deadline=self.now + timedelta(days=1), query_text='Clarify specs'
        )
        close_blocked = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/close_boe/')
        self.assertEqual(close_blocked.status_code, 400)

        # Closing query without evidence blocked; with evidence succeeds
        self.assertEqual(self.client.post(f'/api/v1/boe/queries/{q.id}/close_query/', {'closure_outcome': 'Accepted'}, format='json').status_code, 400)
        self.assertEqual(self.client.post(f'/api/v1/boe/queries/{q.id}/close_query/', {'closure_outcome': 'Accepted', 'closure_evidence_doc_id': ev_doc.id}, format='json').status_code, 200)

        # Partial release then full release + separate carrier release
        line = self.decl_a1.item_lines.first()
        r_part = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/record_release/', {
            'release_type': 'CUSTOMS_RELEASE', 'release_reference': 'OOC-PART-1',
            'is_partial_release': True, 'released_lines_summary': [{'line_id': line.id, 'released_qty': '4.000'}]
        }, format='json')
        self.assertEqual(r_part.status_code, 201)
        line.refresh_from_db()
        self.assertEqual(line.released_quantity, Decimal('4.000'))

        self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/record_release/', {
            'release_type': 'CUSTOMS_RELEASE', 'release_reference': 'OOC-FINAL-1', 'is_partial_release': False
        }, format='json')
        self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/record_release/', {
            'release_type': 'CARRIER_RELEASE', 'release_reference': 'DO-CAR-1'
        }, format='json')

        close_ok = self.client.post(f'/api/v1/boe/declarations/{self.decl_a1.id}/close_boe/')
        self.assertEqual(close_ok.status_code, 200)
        self.assertEqual(close_ok.data['internal_status'], 'CLOSED')

    def test_05_secure_upload_malware_block_ocr_amendment_and_exports(self):
        doc = BoeDocument.objects.create(company=self.company_a, declaration=self.decl_a1, document_type='COMMERCIAL_INVOICE', title='Inv')
        self.client.force_authenticate(user=self.maker_a)

        # Malware signature blocked
        bad_up = self.client.post(f'/api/v1/boe/documents/{doc.id}/upload_version/', {
            'filename': 'invoice.pdf', 'content_text': 'X5O!EICAR-STANDARD-ANTIVIRUS-TEST-FILE'
        }, format='json')
        self.assertEqual(bad_up.status_code, 400)

        # Clean upload with OCR
        ok_up = self.client.post(f'/api/v1/boe/documents/{doc.id}/upload_version/', {
            'filename': 'invoice_clean.txt', 'content_text': 'Invoice INV-A-100 Total 1000 USD', 'run_ocr': True
        }, format='json')
        self.assertEqual(ok_up.status_code, 201)
        self.assertEqual(ok_up.data['ocr_status'], 'COMPLETED')

        # Signed download URL + cross-tenant download denial
        sign_res = self.client.get(f'/api/v1/boe/documents/{doc.id}/signed_download/')
        self.assertEqual(sign_res.status_code, 200)
        dl_res = self.client.get(sign_res.data['download_url'])
        self.assertEqual(dl_res.status_code, 200)

        self.client.force_authenticate(user=self.admin_b)
        self.assertIn(self.client.get(sign_res.data['download_url']).status_code, (403, 404))

        # Amendment maker-checker & version preservation
        self.client.force_authenticate(user=self.maker_a)
        amd_res = self.client.post('/api/v1/boe/amendments/', {
            'declaration': self.decl_a1.id, 'amendment_ref': 'AMD-A-1',
            'reason': 'Freight update', 'proposed_values': {'freight_amount': '350.00'}
        }, format='json')
        self.assertEqual(amd_res.status_code, 201)
        # Maker lacks boe.approve -> 403; even with boe.approve, self-approval blocked -> 400
        self.assertEqual(self.client.post(f'/api/v1/boe/amendments/{amd_res.data["id"]}/decide/', {'decision': 'APPROVED'}, format='json').status_code, 403)
        BoeRoleScope.objects.create(company=self.company_a, user=self.maker_a, boe_role_code='IMPORT_OPS_MANAGER')
        self.assertEqual(self.client.post(f'/api/v1/boe/amendments/{amd_res.data["id"]}/decide/', {'decision': 'APPROVED'}, format='json').status_code, 400)

        self.client.force_authenticate(user=self.checker_a)
        self.assertEqual(self.client.post(f'/api/v1/boe/amendments/{amd_res.data["id"]}/decide/', {'decision': 'APPROVED'}, format='json').status_code, 200)
        self.assertGreaterEqual(self.decl_a1.versions.count(), 1)

        # Exports CSV, XLSX, PDF
        for fmt in ('csv', 'xlsx', 'pdf'):
            exp = self.client.get(f'/api/v1/boe/declarations/register_export/?export_format={fmt}')
            self.assertEqual(exp.status_code, 200)
            self.assertGreater(len(exp.content), 50)

        # Webhook HMAC verification
        cfg = BoeIntegrationConfig.objects.create(
            company=self.company_a, provider_code='TEST_GW', provider_name='Test GW', webhook_secret_ref='my-secret'
        )
        payload = json.dumps({'event_name': 'ACK', 'idempotency_key': 'WH-1'}).encode('utf-8')
        sig = hmac.new(b'my-secret', payload, hashlib.sha256).hexdigest()
        wh_bad = self.client.post(f'/api/v1/boe/integrations/{cfg.id}/webhook/', data=payload, content_type='application/json', HTTP_X_BOE_SIGNATURE='bad')
        self.assertEqual(wh_bad.status_code, 403)
        wh_ok = self.client.post(f'/api/v1/boe/integrations/{cfg.id}/webhook/', data=payload, content_type='application/json', HTTP_X_BOE_SIGNATURE=sig)
        self.assertEqual(wh_ok.status_code, 200)

        # Seed helper idempotency
        msg = seed_boe_demo_data(company=self.company_b, actor=self.admin_b)
        self.assertIn('Seeded', msg)

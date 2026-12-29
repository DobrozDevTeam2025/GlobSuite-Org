from datetime import date, timedelta
from decimal import Decimal
import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import PlatformUser
from apps.companies.models import Company, CompanyType
from apps.freight.freight_models import (
    FreightAgentSettlement, FreightAtaCarnet, FreightAuditLog,
    FreightBranch, FreightBuyerPo, FreightCarbonLedger,
    FreightCassReconciliation, FreightCbamEudrRecord, FreightContainer,
    FreightCustomsDeclaration, FreightDgDeclaration, FreightDocument,
    FreightDutyDrawback, FreightFxContract, FreightGeneralAverage,
    FreightHouseShipment, FreightInvoice, FreightLcAudit, FreightMasterJob,
    FreightOsraDispute, FreightPartner, FreightPcsGateToken,
    FreightRegulatoryManifest, FreightRoleScope, FreightTelemetryInbox,
    FreightUldPlan, FreightVgmSubmission,
)


@pytest.mark.django_db
class TestFreightEnterpriseSuite:
    def _setup_tenants(self):
        ctype, _ = CompanyType.objects.get_or_create(
            code='end_customer', defaults={'name': 'End Customer', 'can_distribute': False}
        )
        comp_a = Company.objects.create(
            company_type=ctype, name='Alpha Global Forwarding', registration_number='FRT-ALPHA-1',
            business_email='ops@alpha-frt.test', phone_number='+491000301', country='Germany', status='active',
        )
        comp_b = Company.objects.create(
            company_type=ctype, name='Beta Ocean Cargo', registration_number='FRT-BETA-1',
            business_email='ops@beta-frt.test', phone_number='+491000402', country='Germany', status='active',
        )

        carrier_a = FreightPartner.objects.create(
            company=comp_a, partner_code='CARR-MAERSK-A', company_name='Maersk Line A',
            partner_type='SHIPPING_LINE', country='Denmark', city='Copenhagen',
        )
        shipper_a1 = FreightPartner.objects.create(
            company=comp_a, partner_code='SHIP-BOSCH-A1', company_name='Bosch GmbH',
            partner_type='CUSTOMER', country='Germany', city='Stuttgart',
        )
        carrier_b = FreightPartner.objects.create(
            company=comp_b, partner_code='CARR-MSC-B', company_name='MSC Line B',
            partner_type='SHIPPING_LINE', country='Switzerland', city='Geneva',
        )

        FreightBranch.objects.create(
            company=comp_a, branch_code='DEHAM-HQ', name='Hamburg Branch',
            unlocode='DEHAM', country='Germany', timezone='Europe/Berlin',
        )
        FreightBranch.objects.create(
            company=comp_a, branch_code='USNYC-BR', name='New York Branch',
            unlocode='USNYC', country='United States', timezone='America/New_York',
        )

        now = timezone.now()
        job_a1 = FreightMasterJob.objects.create(
            company=comp_a, job_number='JOB-A1', master_document_number='MBL-A1',
            mode='OCEAN', direction='EXPORT', carrier=carrier_a, branch_code='DEHAM-HQ',
            origin_port='DEHAM', destination_port='USNYC',
            planned_departure=now + timedelta(days=2), planned_arrival=now + timedelta(days=18),
            total_actual_revenue=Decimal('5000.00'), total_actual_cost=Decimal('3500.00'),
        )
        job_a2 = FreightMasterJob.objects.create(
            company=comp_a, job_number='JOB-A2', master_document_number='MAWB-A2',
            mode='AIR', direction='IMPORT', carrier=carrier_a, branch_code='USNYC-BR',
            origin_port='DEHAM', destination_port='USNYC',
            planned_departure=now + timedelta(days=1), planned_arrival=now + timedelta(days=3),
            total_actual_revenue=Decimal('2000.00'), total_actual_cost=Decimal('1400.00'),
        )
        job_b1 = FreightMasterJob.objects.create(
            company=comp_b, job_number='JOB-B1', master_document_number='MBL-B1',
            mode='OCEAN', direction='EXPORT', carrier=carrier_b, branch_code='DEHAM-HQ',
            origin_port='NLRTM', destination_port='USLAX',
            planned_departure=now + timedelta(days=2), planned_arrival=now + timedelta(days=22),
            total_actual_revenue=Decimal('8000.00'), total_actual_cost=Decimal('6000.00'),
        )

        FreightHouseShipment.objects.create(
            company=comp_a, master_job=job_a1, house_number='HSE-A1', house_document_number='HBL-A1',
            shipper=shipper_a1, consignee=shipper_a1, commodity='Auto Parts',
        )

        admin_a = PlatformUser.objects.create_user(username='frt_admin_a', email='fa@frt.test', password='Password123!', company=comp_a, is_company_admin=True)
        auditor_a = PlatformUser.objects.create_user(username='frt_auditor_a', email='aud@frt.test', password='Password123!', company=comp_a)
        branch_mgr_ham = PlatformUser.objects.create_user(username='frt_ham_mgr', email='ham@frt.test', password='Password123!', company=comp_a)
        cust_user_a1 = PlatformUser.objects.create_user(username='frt_cust_a1', email='cust@frt.test', password='Password123!', company=comp_a)
        admin_b = PlatformUser.objects.create_user(username='frt_admin_b', email='fb@frt.test', password='Password123!', company=comp_b, is_company_admin=True)

        FreightRoleScope.objects.create(company=comp_a, user=auditor_a, role_code='AUDITOR_COMPLIANCE_OFFICER')
        FreightRoleScope.objects.create(company=comp_a, user=branch_mgr_ham, role_code='BRANCH_MANAGER', branch_code='DEHAM-HQ')
        FreightRoleScope.objects.create(company=comp_a, user=cust_user_a1, role_code='CUSTOMER_SHIPPER_CONSIGNEE', partner=shipper_a1)

        return comp_a, comp_b, carrier_a, shipper_a1, job_a1, job_a2, job_b1, admin_a, auditor_a, branch_mgr_ham, cust_user_a1, admin_b

    def test_01_tenant_and_abac_isolation(self):
        comp_a, comp_b, _, _, job_a1, job_a2, job_b1, admin_a, auditor_a, branch_mgr_ham, cust_user_a1, admin_b = self._setup_tenants()
        client = APIClient()

        # Tenant A isolation
        client.force_authenticate(user=admin_a)
        res_a = client.get('/api/v1/freight/master-jobs/')
        assert res_a.status_code == 200
        assert {r['id'] for r in res_a.data['results']} == {job_a1.id, job_a2.id}
        assert client.get(f'/api/v1/freight/master-jobs/{job_b1.id}/').status_code in (403, 404)
        assert client.get('/api/v1/freight/executive-metrics/').data['total_jobs'] == 2

        # ABAC Branch Manager scoped strictly to DEHAM-HQ
        client.force_authenticate(user=branch_mgr_ham)
        assert {r['id'] for r in client.get('/api/v1/freight/master-jobs/').data['results']} == {job_a1.id}

        # ABAC Customer portal user sees only jobs where partner is shipper/consignee
        client.force_authenticate(user=cust_user_a1)
        assert {r['id'] for r in client.get('/api/v1/freight/master-jobs/').data['results']} == {job_a1.id}

        # Read-only Auditor blocked on mutations
        client.force_authenticate(user=auditor_a)
        assert client.get('/api/v1/freight/master-jobs/').status_code == 200
        assert client.post('/api/v1/freight/master-jobs/', {'job_number': 'X'}, format='json').status_code == 403

        # Tenant B isolated count
        client.force_authenticate(user=admin_b)
        assert client.get('/api/v1/freight/executive-metrics/').data['total_jobs'] == 1

    def test_02_idempotent_crud_reason_for_edit_docs_and_archive_locks(self):
        comp_a, _, carrier_a, _, job_a1, _, _, admin_a, _, _, _, _ = self._setup_tenants()
        client = APIClient()
        client.force_authenticate(user=admin_a)
        now = timezone.now()

        # 1. Idempotent creation
        payload = {
            'idempotency_key': 'frt-idem-7701',
            'job_number': 'JOB-IDEM-1',
            'master_document_number': 'MBL-IDEM-1',
            'carrier': carrier_a.id,
            'origin_port': 'DEHAM',
            'destination_port': 'USNYC',
            'planned_departure': (now + timedelta(days=3)).isoformat(),
            'planned_arrival': (now + timedelta(days=18)).isoformat(),
        }
        r1 = client.post('/api/v1/freight/master-jobs/', payload, format='json')
        r2 = client.post('/api/v1/freight/master-jobs/', payload, format='json')
        assert r1.status_code == 201
        assert r2.status_code == 200
        assert r1.data['id'] == r2.data['id']

        # 2. Mandatory reason_for_edit on regulated changes + audit trail
        assert client.patch(f'/api/v1/freight/master-jobs/{job_a1.id}/', {'status': 'DEPARTED'}, format='json').status_code == 400
        ok = client.patch(
            f'/api/v1/freight/master-jobs/{job_a1.id}/',
            {'status': 'DEPARTED', 'reason_for_edit': 'Vessel Maersk Elba departed DEHAM terminal'},
            format='json',
        )
        assert ok.status_code == 200
        assert FreightAuditLog.objects.filter(entity_id=str(job_a1.id), action='MASTER_JOB_UPDATED').exists()

        # 3. Direct DELETE blocked (405) + Hard-Delete lock on issued HBL & SHA-256 signature
        assert client.delete(f'/api/v1/freight/master-jobs/{job_a1.id}/').status_code == 405
        doc = FreightDocument.objects.create(
            company=comp_a, document_code='DOC-HBL-99', master_job=job_a1,
            document_type='HBL', document_title='House Bill 99', status='DRAFT',
        )
        signed = client.post(f'/api/v1/freight/documents/{doc.id}/sign_document/', {'signed_by': 'Jane Exporter'}, format='json')
        assert signed.status_code == 200 and len(signed.data['sha256_checksum']) == 64

        locked = client.post(
            f'/api/v1/freight/master-jobs/{job_a1.id}/archive/',
            {'reason_code': 'BOOKING_CANCELLED', 'reason_notes': 'Try archive'},
            format='json',
        )
        assert locked.status_code == 400
        assert 'Hard-delete lock active' in locked.data['detail']

        # Unlocked job archives cleanly
        new_job_id = r1.data['id']
        arch = client.post(
            f'/api/v1/freight/master-jobs/{new_job_id}/archive/',
            {'reason_code': 'SHIPPER_CANCELLED', 'reason_notes': 'No legal docs issued'},
            format='json',
        )
        assert arch.status_code == 200

    def test_03_bulk_import_edi_dedup_batch_ops_and_all_15_reports(self):
        comp_a, _, _, _, job_a1, job_a2, _, admin_a, _, _, _, _ = self._setup_tenants()
        client = APIClient()
        client.force_authenticate(user=admin_a)

        # 1. CSV Bulk Import dry-run & commit
        rows = [
            {'job_number': 'JOB-CSV-1', 'master_document_number': 'MBL-CSV-1', 'origin_port': 'NLRTM', 'destination_port': 'SGSIN'},
            {'job_number': '', 'master_document_number': '', 'origin_port': '', 'destination_port': ''},
        ]
        dry = client.post('/api/v1/freight/master-jobs/bulk_import/', {'rows': rows, 'dry_run': True}, format='json')
        assert dry.status_code == 200 and dry.data['valid_rows'] == 1 and dry.data['error_rows'] == 1
        commit = client.post('/api/v1/freight/master-jobs/bulk_import/', {'rows': rows[:1], 'dry_run': False}, format='json')
        assert commit.status_code == 200 and len(commit.data['created_job_ids']) == 1

        # 2. Batch Booking Request, Regulatory Manifest Submission, Invoice & PDF Export
        assert client.post('/api/v1/freight/master-jobs/batch_booking_request/', {'job_ids': [job_a1.id]}, format='json').data['submitted_count'] == 1
        assert len(client.post('/api/v1/freight/master-jobs/batch_manifest_submit/', {'job_ids': [job_a1.id], 'filing_system': 'EU_ICS2_ENS'}, format='json').data['filed_references']) == 1
        assert len(client.post('/api/v1/freight/master-jobs/batch_invoice_generate/', {'job_ids': [job_a1.id]}, format='json').data['generated_invoices']) == 1
        pdf = client.post('/api/v1/freight/master-jobs/batch_manifest_pdf/', {'job_ids': [job_a1.id, job_a2.id]}, format='json')
        assert pdf.status_code == 200 and pdf.content[:4] == b'%PDF'

        # 3. Idempotent EDI 315 Carrier Event Ingestion
        edi_payload = {
            'carrier_event_uuid': 'edi315-unique-uuid-001',
            'source_protocol': 'EDI_315',
            'milestone_code': 'VESSEL_ARRIVED',
            'location_unlocode': 'USNYC',
            'event_time_utc': timezone.now().isoformat(),
        }
        e1 = client.post(f'/api/v1/freight/master-jobs/{job_a1.id}/ingest_edi_event/', edi_payload, format='json')
        e2 = client.post(f'/api/v1/freight/master-jobs/{job_a1.id}/ingest_edi_event/', edi_payload, format='json')
        assert e1.status_code == 200 and e1.data['status'] == 'INGESTED'
        assert e2.status_code == 200 and e2.data['status'] == 'DUPLICATE_IGNORED'

        # 4. Seed sample records & test ALL 15 Enterprise Reports + CSV/PDF Export
        FreightCbamEudrRecord.objects.create(company=comp_a, master_job=job_a1, regulation_type='CBAM', reference_code='CBAM-1')
        FreightCbamEudrRecord.objects.create(company=comp_a, master_job=job_a1, regulation_type='EUDR', reference_code='EUDR-1')
        FreightOsraDispute.objects.create(company=comp_a, master_job=job_a1, container_number='MSKU1234567')
        FreightDutyDrawback.objects.create(company=comp_a, master_job=job_a1, claim_number='DD-1', import_entry_number='IMP-1', export_bill_number='EXP-1')
        FreightBuyerPo.objects.create(company=comp_a, master_job=job_a1, po_number='PO-1', vendor_name='Shenzhen Ltd', sku_code='SKU-9')
        FreightUldPlan.objects.create(company=comp_a, master_job=job_a2, uld_number='PMC-101')
        FreightGeneralAverage.objects.create(company=comp_a, master_job=job_a1, policy_or_bond_number='GA-99')
        FreightFxContract.objects.create(company=comp_a, master_job=job_a1, contract_number='FX-100')
        FreightCarbonLedger.objects.create(company=comp_a, master_job=job_a1)
        FreightCassReconciliation.objects.create(company=comp_a, master_job=job_a2, mawb_number='020-88192011')

        all_15_reports = (
            'CBAM_EMISSIONS', 'EUDR_DEFORESTATION', 'OSRA_DD_DISPUTES', 'DUTY_DRAWBACK_REFUND',
            'BUYER_CONSOL_PO', 'ULD_CONTOUR_LOSS', 'GENERAL_AVERAGE_EXPOSURE', 'FX_HEDGING_EXPOSURE',
            'LANE_PROFITABILITY', 'REGULATORY_MANIFESTS', 'GLEC_CARBON_SCOPE3', 'CARRIER_ROLLOVER_LOSS',
            'IATA_CASS_RECON', 'AGENT_PROFIT_SHARE', 'CUSTOMER_SLA_OTIF',
        )
        for rtype in all_15_reports:
            res = client.get('/api/v1/freight/reports/', {'report_type': rtype})
            assert res.status_code == 200 and res.data['report_type'] == rtype

        assert client.get('/api/v1/freight/reports/', {'report_type': 'CBAM_EMISSIONS', 'export_format': 'csv'}).status_code == 200
        pdf_r = client.get('/api/v1/freight/reports/', {'report_type': 'CBAM_EMISSIONS', 'export_format': 'pdf'})
        assert pdf_r.status_code == 200 and pdf_r.content[:4] == b'%PDF'

"""
GlobSuite Delivery Management System (DMS)
Enterprise Verification Test Suite
"""
from datetime import timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.companies.models import Company, CompanyType
from apps.dms.dms_models import (
    DmsDeliveryJob,
    DmsServiceCatalogue,
    DmsDriver,
    DmsHub,
    DmsIotTelemetry,
    DmsPudoLocker,
    DmsRoleScope,
)

User = get_user_model()


class DmsEnterpriseTestSuite(TestCase):
    def setUp(self):
        self.now = timezone.now()
        self.cust_type, _ = CompanyType.objects.get_or_create(
            code='end_customer', defaults={'name': 'End Customer', 'can_distribute': False}
        )
        self.company_a = Company.objects.create(
            company_type=self.cust_type, name='Alpha Delivery Corp', registration_number='DMS-ALPHA-1',
            business_email='dms@alpha.test', phone_number='+10000101', country='Germany', status='active'
        )
        self.company_b = Company.objects.create(
            company_type=self.cust_type, name='Beta Couriers Ltd', registration_number='DMS-BETA-1',
            business_email='dms@beta.test', phone_number='+10000102', country='France', status='active'
        )

        self.admin_a = User.objects.create_user(
            email='admin@alpha.test', username='dms_admin_a', password='Password!2026',
            company=self.company_a, is_company_admin=True, company_role='COMPANY_ADMIN'
        )
        self.auditor_a = User.objects.create_user(
            email='auditor@alpha.test', username='dms_auditor_a', password='Password!2026', company=self.company_a
        )
        self.driver_user_a = User.objects.create_user(
            email='driver@alpha.test', username='dms_driver_a', password='Password!2026', company=self.company_a
        )
        self.admin_b = User.objects.create_user(
            email='admin@beta.test', username='dms_admin_b', password='Password!2026',
            company=self.company_b, is_company_admin=True, company_role='COMPANY_ADMIN'
        )

        self.hub_a1 = DmsHub.objects.create(
            company=self.company_a, code='HUB-A1', name='Alpha Hub 1', address='Street 1', city='Frankfurt', postal_code='60311'
        )
        self.hub_a2 = DmsHub.objects.create(
            company=self.company_a, code='HUB-A2', name='Alpha Hub 2', address='Street 2', city='Munich', postal_code='80331'
        )
        self.service = DmsServiceCatalogue.objects.create(company=self.company_a, code='EXP-24', name='Express 24h')
        self.driver_a1 = DmsDriver.objects.create(
            hub=self.hub_a1, user=self.driver_user_a, driver_code='DRV-A1', name='Max Weber', phone='+49170111222'
        )
        DmsPudoLocker.objects.create(
            company=self.company_a, hub=self.hub_a1, locker_code='LOCK-01', name='Central Station Locker',
            address='Hbf 1', city='Frankfurt', total_compartments=40, occupied_compartments=12
        )

        DmsRoleScope.objects.create(company=self.company_a, user=self.auditor_a, role_code='AUDITOR_READONLY')
        DmsRoleScope.objects.create(
            company=self.company_a, user=self.driver_user_a, role_code='DRIVER_DELIVERY_AGENT',
            hub=self.hub_a1, driver=self.driver_a1
        )

        self.job_a1 = DmsDeliveryJob.objects.create(
            company=self.company_a, hub=self.hub_a1, service=self.service,
            job_number='DEL-A-001', order_reference='ORD-1001', customer_name='Merchant A',
            consignee_name='Anna Mueller', recipient_phone='+49170999888',
            delivery_address='Zeil 10', city='Frankfurt', postal_code='60313',
            promised_window_start=self.now + timedelta(hours=2),
            promised_window_end=self.now + timedelta(hours=8),
            assigned_driver=self.driver_a1, status='PLANNED',
        )
        self.job_a2 = DmsDeliveryJob.objects.create(
            company=self.company_a, hub=self.hub_a2, service=self.service,
            job_number='DEL-A-002', order_reference='ORD-1002', customer_name='Merchant A',
            consignee_name='Peter Klein', recipient_phone='+49170777666',
            delivery_address='Marienplatz 1', city='Munich', postal_code='80331',
            promised_window_start=self.now + timedelta(hours=2),
            promised_window_end=self.now + timedelta(hours=8),
            status='OUT_FOR_DELIVERY',
        )
        self.client = APIClient()

    def test_01_tenant_and_abac_isolation(self):
        # Tenant B cannot list or retrieve Tenant A jobs
        self.client.force_authenticate(user=self.admin_b)
        res = self.client.get('/api/v1/dms/jobs/')
        self.assertEqual(res.status_code, 200)
        ids = [r['id'] for r in res.data.get('results', res.data)]
        self.assertNotIn(self.job_a1.id, ids)
        self.assertIn(self.client.get(f'/api/v1/dms/jobs/{self.job_a1.id}/').status_code, (403, 404))

        # Driver ABAC scope sees only assigned hub_a1/driver_a1 job_a1, not hub_a2 job_a2
        self.client.force_authenticate(user=self.driver_user_a)
        drv_res = self.client.get('/api/v1/dms/jobs/')
        drv_ids = [r['id'] for r in drv_res.data.get('results', drv_res.data)]
        self.assertIn(self.job_a1.id, drv_ids)
        self.assertNotIn(self.job_a2.id, drv_ids)

        # Read-only auditor cannot create jobs
        self.client.force_authenticate(user=self.auditor_a)
        aud_create = self.client.post('/api/v1/dms/jobs/', {'job_number': 'DEL-AUD-X'}, format='json')
        self.assertEqual(aud_create.status_code, 403)

    def test_02_idempotent_crud_reason_for_change_and_archive_locks(self):
        self.client.force_authenticate(user=self.admin_a)
        payload = {
            'hub': self.hub_a1.id, 'service': self.service.id,
            'job_number': 'DEL-IDEM-100', 'order_reference': 'ORD-IDEM-100',
            'customer_name': 'Merchant A', 'consignee_name': 'Lukas Brandt',
            'recipient_phone': '+49170123456', 'delivery_address': 'Kaiserstr 5',
            'city': 'Frankfurt', 'postal_code': '60311',
            'promised_window_start': (self.now + timedelta(hours=2)).isoformat(),
            'promised_window_end': (self.now + timedelta(hours=6)).isoformat(),
            'idempotency_key': 'KEY-100',
        }
        r1 = self.client.post('/api/v1/dms/jobs/', payload, format='json')
        self.assertEqual(r1.status_code, 201)
        r2 = self.client.post('/api/v1/dms/jobs/', payload, format='json')
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r1.data['id'], r2.data['id'])

        # Post-dispatch edit requires reason_for_change
        bad_patch = self.client.patch(f'/api/v1/dms/jobs/{self.job_a2.id}/', {'priority': 'CRITICAL'}, format='json')
        self.assertEqual(bad_patch.status_code, 400)
        ok_patch = self.client.patch(
            f'/api/v1/dms/jobs/{self.job_a2.id}/',
            {'priority': 'CRITICAL', 'reason_for_change': 'VIP escalation'},
            format='json',
        )
        self.assertEqual(ok_patch.status_code, 200)

        # Hard-delete / archive lock blocks OUT_FOR_DELIVERY job
        lock_res = self.client.post(f'/api/v1/dms/jobs/{self.job_a2.id}/archive/', {'reason_code': 'CANCELLED'}, format='json')
        self.assertEqual(lock_res.status_code, 400)

        # Planned job archives cleanly with reason_code
        ok_arch = self.client.post(f'/api/v1/dms/jobs/{r1.data["id"]}/archive/', {'reason_code': 'CUSTOMER_CANCELLED'}, format='json')
        self.assertEqual(ok_arch.status_code, 200)

    def test_03_bulk_import_batch_ops_offline_sync_public_track_and_reports(self):
        self.client.force_authenticate(user=self.admin_a)

        # Dry-run bulk import
        dry = self.client.post('/api/v1/dms/jobs/bulk_import/', {
            'dry_run': True,
            'rows': [
                {'order_reference': 'BLK-1', 'consignee_name': 'Eva', 'delivery_address': 'Main 1', 'city': 'Frankfurt'},
                {'order_reference': '', 'consignee_name': 'Bad Row'},
            ],
        }, format='json')
        self.assertEqual(dry.status_code, 200)
        self.assertEqual(dry.data['valid_rows'], 1)
        self.assertEqual(dry.data['error_rows'], 1)

        # Commit bulk import + batch manifest PDF
        commit = self.client.post('/api/v1/dms/jobs/bulk_import/', {
            'dry_run': False,
            'rows': [{'order_reference': 'BLK-2', 'consignee_name': 'Eva', 'delivery_address': 'Main 1', 'city': 'Frankfurt'}],
        }, format='json')
        self.assertEqual(len(commit.data['created_job_ids']), 1)
        pdf = self.client.post('/api/v1/dms/jobs/batch_manifest_pdf/', {'job_ids': [self.job_a1.id]}, format='json')
        self.assertEqual(pdf.status_code, 200)
        self.assertGreater(len(pdf.content), 100)

        # Offline mobile sync idempotency
        sync_payload = {
            'events': [{
                'client_event_uuid': 'OFFLINE-UUID-001',
                'job_id': self.job_a1.id,
                'driver_id': self.driver_a1.id,
                'event_type': 'ARRIVED_AT_STOP',
                'occurred_at_utc': self.now.isoformat(),
                'payload': {'latitude': '50.110900', 'longitude': '8.682100'},
            }]
        }
        s1 = self.client.post('/api/v1/dms/offline-sync/', sync_payload, format='json')
        self.assertEqual(s1.data['results'][0]['status'], 'SYNCED')
        s2 = self.client.post('/api/v1/dms/offline-sync/', sync_payload, format='json')
        self.assertEqual(s2.data['results'][0]['status'], 'DEDUPLICATED')

        # Public token tracking hides phone & coordinates
        tok = self.client.post(f'/api/v1/dms/jobs/{self.job_a1.id}/issue_tracking_token/', {}, format='json')
        self.assertEqual(tok.status_code, 200)
        pub_client = APIClient()
        pub = pub_client.get(tok.data['public_url'])
        self.assertEqual(pub.status_code, 200)
        self.assertNotIn('recipient_phone', pub.data)
        self.assertNotIn('latitude', pub.data)

        # IoT Cold Chain excursion + Reports + CSV/PDF export
        DmsIotTelemetry.objects.create(
            company=self.company_a, job=self.job_a1, sensor_id='TEMP-01',
            temperature_c=Decimal('11.50'), is_excursion=True, excursion_notes='Above 8C threshold'
        )
        for rtype in ('OTD_OTIF', 'CARBON_ESG', 'COLD_CHAIN_HACCP', 'PUDO_UTILIZATION'):
            r = self.client.get(f'/api/v1/dms/reports/?report_type={rtype}')
            self.assertEqual(r.status_code, 200)
        csv_exp = self.client.get('/api/v1/dms/reports/?report_type=OTD_OTIF&export_format=csv')
        self.assertEqual(csv_exp.status_code, 200)
        pdf_exp = self.client.get('/api/v1/dms/reports/?report_type=CARBON_ESG&export_format=pdf')
        self.assertEqual(pdf_exp.status_code, 200)

    def test_04_manual_and_automated_workflows(self):
        from datetime import time
        from apps.dms.dms_models import DmsDeliverySlot, DmsDeliveryZone

        DmsDeliveryZone.objects.create(
            hub=self.hub_a1, zone_code='FRA-CORE', name='Frankfurt Core', postal_prefixes='603', is_active=True
        )
        slot = DmsDeliverySlot.objects.create(
            hub=self.hub_a1, slot_name='Morning 09-12', start_time=time(9, 0), end_time=time(12, 0), max_stops=10
        )

        self.client.force_authenticate(user=self.admin_a)

        # 1. Automation Policy GET & PATCH
        pol_res = self.client.get('/api/v1/dms/automation-policy/')
        self.assertEqual(pol_res.status_code, 200)
        pol_patch = self.client.patch('/api/v1/dms/automation-policy/', {'planning_mode': 'AUTOMATED', 'max_stops_per_wave': 15}, format='json')
        self.assertEqual(pol_patch.status_code, 200)
        self.assertEqual(pol_patch.data['planning_mode'], 'AUTOMATED')

        # 2. Automated Intake Ingestion + Auto-Convert
        ingest = self.client.post('/api/v1/dms/intake-items/auto_ingest/', {
            'auto_convert': True,
            'items': [{
                'source_channel': 'OMS',
                'external_order_ref': 'OMS-AUTO-501',
                'consignee_name': 'Clara Schumann',
                'delivery_address': 'Goethestr 22',
                'city': 'Frankfurt',
                'postal_code': '60313',
            }],
        }, format='json')
        self.assertEqual(ingest.status_code, 200)
        self.assertEqual(ingest.data['conversion']['converted'], 1)

        # 3. Manual vs Automated job checks (Validate, Serviceability, Slot, Charge)
        new_job = DmsDeliveryJob.objects.get(order_reference='OMS-AUTO-501')
        self.assertEqual(new_job.address_validation_status, 'VALIDATED')
        self.assertEqual(new_job.serviceability_status, 'SERVICEABLE')
        self.assertEqual(new_job.delivery_slot_id, slot.id)

        manual_val = self.client.post(f'/api/v1/dms/jobs/{self.job_a1.id}/validate_address/', {'mode': 'MANUAL', 'postal_code': '60311'}, format='json')
        self.assertEqual(manual_val.status_code, 200)
        self.assertEqual(manual_val.data['result']['status'], 'MANUAL_OVERRIDE')

        # 4. Auto-Plan -> Auto-Assign -> Auto-Dispatch -> Pipeline Summary
        plan_res = self.client.post('/api/v1/dms/route-waves/auto_plan/', {}, format='json')
        self.assertEqual(plan_res.status_code, 200)
        self.assertGreaterEqual(plan_res.data['waves_created'], 1)
        wave_id = plan_res.data['wave_ids'][0]

        assign_res = self.client.post(f'/api/v1/dms/route-waves/{wave_id}/auto_assign/', {}, format='json')
        self.assertEqual(assign_res.status_code, 200)
        self.assertEqual(assign_res.data['assigned_type'], 'DRIVER')

        disp_res = self.client.post('/api/v1/dms/route-waves/auto_dispatch/', {}, format='json')
        self.assertEqual(disp_res.status_code, 200)
        self.assertGreaterEqual(disp_res.data['dispatched_waves'], 1)

        # 5. Manual notification + Dashboard summary + Public Self-Service
        notif = self.client.post('/api/v1/dms/notifications/send_manual/', {
            'job': new_job.id, 'channel': 'SMS', 'recipient': '+49170000111', 'subject': 'ETA Update', 'message_body': 'Arriving soon'
        }, format='json')
        self.assertEqual(notif.status_code, 201)

        dash = self.client.get('/api/v1/dms/dashboard-summary/?role=PLANNER_DISPATCHER')
        self.assertEqual(dash.status_code, 200)
        self.assertIn('kpis', dash.data)

        tok = self.client.post(f'/api/v1/dms/jobs/{new_job.id}/issue_tracking_token/', {}, format='json')
        pub_post = APIClient().post(tok.data['public_url'], {'special_instructions': 'Leave at reception', 'reschedule_auto': True}, format='json')
        self.assertEqual(pub_post.status_code, 200)

    def test_05_phase2_zone_abac_capacity_otp_cod_payout_and_dlq(self):
        from datetime import date, timedelta
        from apps.dms.dms_models import DmsCodCollection, DmsDeliveryZone, DmsRouteWave
        from apps.dms.dms_enterprise_models import DmsCapacityCalendar, DmsDriverPayout
        from apps.dms.dms_enterprise_services import DmsEnterpriseOpsService

        # 1. Zone & legal_entity ABAC isolation
        z1 = DmsDeliveryZone.objects.create(hub=self.hub_a1, zone_code='Z-NORTH', name='North Zone', postal_prefixes='603')
        z2 = DmsDeliveryZone.objects.create(hub=self.hub_a1, zone_code='Z-SOUTH', name='South Zone', postal_prefixes='605')
        self.job_a1.delivery_zone = z1
        self.job_a1.legal_entity_name = 'Alpha GmbH'
        self.job_a1.save(update_fields=['delivery_zone', 'legal_entity_name'])

        z2_job = DmsDeliveryJob.objects.create(
            company=self.company_a, hub=self.hub_a1, delivery_zone=z2, service=self.service,
            legal_entity_name='Alpha Retail', job_number='DEL-Z2-001', order_reference='ORD-Z2',
            customer_name='Merchant Z2', consignee_name='Z2 Customer', recipient_phone='+49170000222',
            delivery_address='South Rd 5', city='Frankfurt', postal_code='60599',
            promised_window_start=self.now + timedelta(hours=1), promised_window_end=self.now + timedelta(hours=5),
        )
        zone_user = User.objects.create_user(
            email='planner_z1@alpha.test', username='dms_planner_z1', password='Password!2026', company=self.company_a
        )
        DmsRoleScope.objects.create(
            company=self.company_a, user=zone_user, role_code='DELIVERY_PLANNER',
            hub=self.hub_a1, zone=z1, legal_entity_name='Alpha GmbH'
        )
        self.client.force_authenticate(user=zone_user)
        z_res = self.client.get('/api/v1/dms/jobs/')
        self.assertEqual(z_res.status_code, 200)
        z_nums = [x['job_number'] for x in (z_res.data['results'] if 'results' in z_res.data else z_res.data)]
        self.assertIn('DEL-A-001', z_nums)
        self.assertNotIn('DEL-Z2-001', z_nums)

        # 2. Capacity blackout + overbooking rejection
        self.client.force_authenticate(user=self.admin_a)
        blackout_day = date.today() + timedelta(days=5)
        DmsCapacityCalendar.objects.create(
            company=self.company_a, hub=self.hub_a1, zone=z1, service_date=blackout_day,
            is_blackout=True, blackout_reason='Bank Holiday', max_jobs=0
        )
        blk_res = self.client.post('/api/v1/dms/capacity-calendars/reschedule-job/', {
            'job': self.job_a1.id, 'requested_date': blackout_day.isoformat()
        }, format='json')
        self.assertEqual(blk_res.status_code, 400)

        open_day = date.today() + timedelta(days=2)
        DmsCapacityCalendar.objects.create(
            company=self.company_a, hub=self.hub_a1, zone=z1, service_date=open_day, max_jobs=1, booked_jobs=0
        )
        ok_res = self.client.post('/api/v1/dms/capacity-calendars/reschedule-job/', {
            'job': self.job_a1.id, 'requested_date': open_day.isoformat()
        }, format='json')
        self.assertEqual(ok_res.status_code, 201)
        over_res = self.client.post('/api/v1/dms/capacity-calendars/reschedule-job/', {
            'job': self.job_a1.id, 'requested_date': open_day.isoformat()
        }, format='json')
        self.assertEqual(over_res.status_code, 400)

        # 3. Evidence policy enforcement (missing photo/OTP blocks POD & opens exception)
        otp_service = DmsServiceCatalogue.objects.create(
            company=self.company_a, code='HV-OTP', name='High Value OTP',
            requires_signature=True, requires_photo_pod=True, requires_otp=True
        )
        self.job_a1.service = otp_service
        self.job_a1.status = 'ARRIVED_AT_STOP'
        self.job_a1.save(update_fields=['service', 'status'])

        self.client.force_authenticate(user=self.driver_user_a)
        bad_pod = self.client.post('/api/v1/dms/policy-execution/', {
            'action': 'verify_pod', 'job': self.job_a1.id, 'recipient_name': 'Anna Mueller'
        }, format='json')
        self.assertEqual(bad_pod.status_code, 400)
        self.assertTrue(self.job_a1.exceptions.filter(exception_type='MISSING_POD').exists())

        otp_res = self.client.post('/api/v1/dms/policy-execution/', {'action': 'issue_otp', 'job': self.job_a1.id}, format='json')
        self.assertEqual(otp_res.status_code, 200)
        raw_otp = otp_res.data['otp_preview_for_demo']
        ok_pod = self.client.post('/api/v1/dms/policy-execution/', {
            'action': 'verify_pod', 'job': self.job_a1.id, 'recipient_name': 'Anna Mueller',
            'signature_svg': 'Signed', 'photo_url': 'https://demo/pod.jpg', 'otp_code': raw_otp
        }, format='json')
        self.assertEqual(ok_pod.status_code, 200)
        self.job_a1.refresh_from_db()
        self.assertEqual(self.job_a1.status, 'DELIVERED')

        # 4. Post-dispatch COD adjustment gate (Driver denied 403, Admin/COD Officer allowed 200)
        cod = DmsCodCollection.objects.create(
            job=self.job_a1, collection_number='COD-T5', driver=self.driver_a1, amount_due=Decimal('50.00')
        )
        denied_cod = self.client.post('/api/v1/dms/policy-execution/', {
            'action': 'adjust_cod', 'cod_collection': cod.id, 'amount_collected': '45.00', 'reason': 'Driver discount'
        }, format='json')
        self.assertEqual(denied_cod.status_code, 403)

        self.client.force_authenticate(user=self.admin_a)
        ok_cod = self.client.post('/api/v1/dms/policy-execution/', {
            'action': 'adjust_cod', 'cod_collection': cod.id, 'amount_collected': '50.00', 'reason': 'Verified depot cash'
        }, format='json')
        self.assertEqual(ok_cod.status_code, 200)
        self.assertEqual(ok_cod.data['status'], 'RECONCILED')

        # 5. Driver payout calculation + approval + Outbox DLQ replay + RBAC matrix
        pay_res = self.client.post('/api/v1/dms/driver-payouts/calculate/', {'driver': self.driver_a1.id, 'waiting_minutes': 20}, format='json')
        self.assertEqual(pay_res.status_code, 201)
        self.assertGreater(Decimal(pay_res.data['total_amount']), Decimal('40.00'))

        app_res = self.client.post(f"/api/v1/dms/driver-payouts/{pay_res.data['id']}/approve/", {}, format='json')
        self.assertEqual(app_res.status_code, 200)
        self.assertEqual(app_res.data['status'], 'APPROVED')

        msg = DmsEnterpriseOpsService.emit_outbox_event(self.company_a, 'PODCaptured', 'GlobSuite OMS', {'job': 'DEL-A-001'})
        sim_res = self.client.post(f'/api/v1/dms/integration-messages/{msg.id}/simulate-failure/', {}, format='json')
        self.assertEqual(sim_res.data['status'], 'DLQ')
        rep_res = self.client.post(f'/api/v1/dms/integration-messages/{msg.id}/replay/', {}, format='json')
        self.assertEqual(rep_res.data['status'], 'PROCESSED')
        self.assertEqual(rep_res.data['retry_count'], 1)

        rbac_res = self.client.get('/api/v1/dms/rbac/matrix/')
        self.assertEqual(rbac_res.status_code, 200)
        self.assertGreaterEqual(rbac_res.data['total_roles'], 23)

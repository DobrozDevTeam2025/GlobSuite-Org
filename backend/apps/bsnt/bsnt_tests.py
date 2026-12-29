"""
GlobSuite Batch & Serial Number Tracking System (bsnt)
Comprehensive Unit & API Verification Tests
"""
from datetime import timedelta
from decimal import Decimal
from django.test import TestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.bsnt.bsnt_models import (
    BsntProductTrackingPolicy,
    BsntBatch,
    BsntBatchGenealogy,
    BsntSerialNumber,
    BsntTraceabilityEvent,
    BsntRecallCase,
    BsntIdentifierException,
)
from apps.bsnt.bsnt_services import (
    BsntBusinessError,
    BsntValidationService,
    BsntBatchService,
    BsntSerialService,
    BsntAllocationService,
    BsntOperationsService,
    BsntTraceabilityRecallService,
)

User = get_user_model()


class BsntDomainAndApiTests(TestCase):
    def setUp(self):
        self.today = timezone.now().date()
        self.maker = User.objects.create_user(
            email='maker@globsuite.test',
            username='maker_op',
            password='StrongPassword!2026',
            first_name='Maker',
            last_name='Op',
        )
        self.checker = User.objects.create_user(
            email='checker@globsuite.test',
            username='checker_sup',
            password='StrongPassword!2026',
            first_name='Checker',
            last_name='Sup',
        )
        self.policy = BsntProductTrackingPolicy.objects.create(
            sku_code='TEST-SKU-01',
            product_name='Test Cold-Chain Biologic',
            tracking_mode='batch_serial',
            uniqueness_scope='tenant_product',
            allocation_strategy='FEFO',
            min_remaining_shelf_life_days=30,
            serial_prefix='TST-',
            serial_regex=r'^TST-[0-9]{4,8}$',
            allow_batch_split=True,
            allow_batch_merge=True,
        )
        self.client = APIClient()

    def test_serial_uniqueness_and_format_validation(self):
        batch = BsntBatchService.register_batch({
            'policy': self.policy,
            'sku_code': 'TEST-SKU-01',
            'product_name': 'Test Cold-Chain Biologic',
            'manufacturer_batch_code': 'MFG-100',
            'manufacturer_name': 'Test Bio GmbH',
            'initial_quantity': 10,
            'expiry_date': self.today + timedelta(days=120),
            'batch_status': 'released',
            'quality_status': 'released',
        }, actor=self.maker)

        # Invalid prefix fails
        with self.assertRaises(BsntBusinessError):
            BsntSerialService.register_serial({
                'policy': self.policy,
                'batch': batch,
                'sku_code': 'TEST-SKU-01',
                'serial_number': 'BAD-1234',
            }, actor=self.maker)

        # Valid serial succeeds
        s1 = BsntSerialService.register_serial({
            'policy': self.policy,
            'batch': batch,
            'sku_code': 'TEST-SKU-01',
            'serial_number': 'TST-10001',
        }, actor=self.maker)
        self.assertEqual(s1.serial_number, 'TST-10001')

        # Duplicate serial blocked and logged
        with self.assertRaises(BsntBusinessError):
            BsntSerialService.register_serial({
                'policy': self.policy,
                'batch': batch,
                'sku_code': 'TEST-SKU-01',
                'serial_number': 'TST-10001',
            }, actor=self.maker)
        self.assertTrue(BsntIdentifierException.objects.filter(scanned_value='TST-10001', category='duplicate_serial').exists())

    def test_batch_split_merge_and_genealogy(self):
        b1 = BsntBatchService.register_batch({
            'policy': self.policy,
            'sku_code': 'TEST-SKU-01',
            'product_name': 'Test Cold-Chain Biologic',
            'manufacturer_batch_code': 'MFG-200',
            'manufacturer_name': 'Test Bio GmbH',
            'initial_quantity': 100,
            'expiry_date': self.today + timedelta(days=90),
            'batch_status': 'released',
            'quality_status': 'released',
        })

        # Cannot split more than available
        with self.assertRaises(BsntBusinessError):
            BsntBatchService.split_batch(b1.id, Decimal('150'), 'Too much')

        child = BsntBatchService.split_batch(b1.id, Decimal('40'), 'Sub-lot for Export')
        b1.refresh_from_db()
        self.assertEqual(b1.on_hand_quantity, Decimal('60.000'))
        self.assertEqual(child.on_hand_quantity, Decimal('40.000'))
        self.assertTrue(BsntBatchGenealogy.objects.filter(parent_batch=b1, child_batch=child, operation_type='batch_split').exists())

        # Merge back
        merged = BsntBatchService.merge_batches([b1.id, child.id], 'Consolidate remaining stock')
        self.assertEqual(merged.on_hand_quantity, Decimal('100.000'))

        # Trace backward genealogy from merged
        trace = BsntTraceabilityRecallService.trace_batch_genealogy(merged.id)
        self.assertEqual(len(trace['backward_lineage']), 3)  # b1->merged, child->merged, b1->child

    def test_fefo_allocation_excludes_expired_and_quarantined(self):
        # Batch A: expires in 10 days (below 30d min shelf life -> excluded)
        BsntBatchService.register_batch({
            'policy': self.policy,
            'sku_code': 'TEST-SKU-01',
            'product_name': 'Test Cold-Chain Biologic',
            'manufacturer_batch_code': 'MFG-SHORT',
            'manufacturer_name': 'Test Bio',
            'initial_quantity': 50,
            'expiry_date': self.today + timedelta(days=10),
            'batch_status': 'released',
            'quality_status': 'released',
        })
        # Batch B: quarantined -> excluded
        BsntBatchService.register_batch({
            'policy': self.policy,
            'sku_code': 'TEST-SKU-01',
            'product_name': 'Test Cold-Chain Biologic',
            'manufacturer_batch_code': 'MFG-QUAR',
            'manufacturer_name': 'Test Bio',
            'initial_quantity': 50,
            'expiry_date': self.today + timedelta(days=45),
            'batch_status': 'quarantined',
            'quality_status': 'quarantined',
        })
        # Batch C: valid earliest FEFO (50 days)
        b_c = BsntBatchService.register_batch({
            'policy': self.policy,
            'sku_code': 'TEST-SKU-01',
            'product_name': 'Test Cold-Chain Biologic',
            'manufacturer_batch_code': 'MFG-VALID-C',
            'manufacturer_name': 'Test Bio',
            'initial_quantity': 30,
            'expiry_date': self.today + timedelta(days=50),
            'batch_status': 'released',
            'quality_status': 'released',
        })
        # Batch D: valid later FEFO (120 days)
        b_d = BsntBatchService.register_batch({
            'policy': self.policy,
            'sku_code': 'TEST-SKU-01',
            'product_name': 'Test Cold-Chain Biologic',
            'manufacturer_batch_code': 'MFG-VALID-D',
            'manufacturer_name': 'Test Bio',
            'initial_quantity': 40,
            'expiry_date': self.today + timedelta(days=120),
            'batch_status': 'released',
            'quality_status': 'released',
        })

        allocs = BsntAllocationService.allocate_for_order(
            sku_code='TEST-SKU-01',
            requested_quantity=Decimal('45'),
            order_number='ORD-2026-01',
            customer_name='Zurich Hospital',
        )
        self.assertEqual(len(allocs), 2)
        self.assertEqual(allocs[0].batch_id, b_c.id)
        self.assertEqual(allocs[0].allocated_quantity, Decimal('30.000'))
        self.assertEqual(allocs[1].batch_id, b_d.id)
        self.assertEqual(allocs[1].allocated_quantity, Decimal('15.000'))

    def test_scan_idempotency_dispatch_gate_and_maker_checker(self):
        batch = BsntBatchService.register_batch({
            'policy': self.policy,
            'sku_code': 'TEST-SKU-01',
            'product_name': 'Test Cold-Chain Biologic',
            'manufacturer_batch_code': 'MFG-300',
            'manufacturer_name': 'Test Bio',
            'initial_quantity': 20,
            'expiry_date': self.today + timedelta(days=100),
            'batch_status': 'released',
            'quality_status': 'released',
        })
        serial = BsntSerialService.register_serial({
            'policy': self.policy,
            'batch': batch,
            'sku_code': 'TEST-SKU-01',
            'serial_number': 'TST-20001',
            'quality_status': 'released',
        })

        # Idempotent scan replay
        res1 = BsntOperationsService.process_scan_event({
            'scanned_value': 'TST-20001',
            'event_type': 'put_away',
            'facility_name': 'Hub A',
            'location_bin': 'BIN-A1',
            'idempotency_key': 'fixed-idem-001',
        }, actor=self.maker)
        self.assertEqual(res1['status'], 'valid')

        res2 = BsntOperationsService.process_scan_event({
            'scanned_value': 'TST-20001',
            'event_type': 'put_away',
            'facility_name': 'Hub A',
            'location_bin': 'BIN-A1',
            'idempotency_key': 'fixed-idem-001',
        }, actor=self.maker)
        self.assertEqual(res2['status'], 'idempotent_replay')

        # Dispatch does NOT mark delivered
        BsntOperationsService.process_scan_event({
            'scanned_value': 'TST-20001',
            'event_type': 'dispatched',
            'facility_name': 'Hub A',
            'shipment_ref': 'SHP-99',
            'idempotency_key': 'fixed-idem-disp',
        }, actor=self.maker)
        serial.refresh_from_db()
        self.assertEqual(serial.lifecycle_status, 'dispatched')

        # Duplicate dispatch blocked
        with self.assertRaises(BsntBusinessError):
            BsntOperationsService.process_scan_event({
                'scanned_value': 'TST-20001',
                'event_type': 'dispatched',
                'facility_name': 'Hub A',
                'idempotency_key': 'fixed-idem-disp-2',
            }, actor=self.maker)

        # Maker-Checker Segregation of Duties
        req = BsntSerialService.request_maker_checker_action(
            action_type='identity_correction',
            target_model='BsntSerialNumber',
            target_id=str(serial.id),
            previous_value='TST-20001',
            proposed_value='TST-20009',
            reason='OCR misread digit 9 as 1',
            actor=self.maker,
        )
        # Maker cannot self-approve
        with self.assertRaises(BsntBusinessError):
            BsntSerialService.review_approval_request(req.id, 'approved', reviewer=self.maker)

        # Checker approves -> serial updated & immutable event logs previous+new
        BsntSerialService.review_approval_request(req.id, 'approved', reviewer=self.checker)
        serial.refresh_from_db()
        self.assertEqual(serial.serial_number, 'TST-20009')
        self.assertTrue(BsntTraceabilityEvent.objects.filter(
            serial=serial, event_type='identity_corrected', previous_value='TST-20001', new_value='TST-20009'
        ).exists())

    def test_recall_locks_stock_and_enforces_closure_sod(self):
        batch = BsntBatchService.register_batch({
            'policy': self.policy,
            'sku_code': 'TEST-SKU-01',
            'product_name': 'Test Cold-Chain Biologic',
            'manufacturer_batch_code': 'MFG-RCL-1',
            'manufacturer_name': 'Test Bio',
            'initial_quantity': 25,
            'expiry_date': self.today + timedelta(days=100),
            'batch_status': 'released',
            'quality_status': 'released',
        })
        recall = BsntTraceabilityRecallService.open_recall_case({
            'title': 'Glass Vial Defect Recall',
            'target_sku': 'TEST-SKU-01',
            'target_batch_code': 'MFG-RCL-1',
            'reason': 'Packaging micro-fracture detected',
        }, actor=self.maker)
        batch.refresh_from_db()
        self.assertEqual(batch.batch_status, 'recalled')
        self.assertEqual(recall.total_affected_units, Decimal('25.000'))

        # Initiator cannot close own recall
        with self.assertRaises(BsntBusinessError):
            BsntTraceabilityRecallService.close_recall_case(recall.id, actor=self.maker)

        # Distinct approver closes recall
        closed = BsntTraceabilityRecallService.close_recall_case(recall.id, actor=self.checker)
        self.assertEqual(closed.status, 'closed')

    def test_api_endpoints_and_csv_export(self):
        resp = self.client.get('/api/v1/bsnt/batches/dashboard_stats/')
        self.assertEqual(resp.status_code, 200)
        self.assertIn('total_batches', resp.data)

        csv_resp = self.client.get('/api/v1/bsnt/reports/export_csv/?type=batch_inventory')
        self.assertEqual(csv_resp.status_code, 200)
        self.assertIn('text/csv', csv_resp['Content-Type'])

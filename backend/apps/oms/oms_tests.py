from datetime import timedelta
from decimal import Decimal
from django.test import TestCase
from django.utils import timezone
from django.core.exceptions import ValidationError
from rest_framework.test import APIClient

from apps.companies.models import Company, CompanyType
from apps.accounts.models import PlatformUser
from apps.roles.models import TenantRole, TenantUserRole
from apps.wms.wms_models import WmsWarehouse, WmsZone, WmsBin, WmsItem, WmsInventoryBalance, WmsInventoryHold, WmsOrder

from apps.oms.oms_models import (
    OmsLegalEntity, OmsBranch, OmsCustomer, OmsProduct, OmsSalesOrder,
    OmsTradeDocument, OmsIntegrationMessage,
)
from apps.oms.oms_services import OmsOrchestrationService
from apps.oms.oms_adapters import OmsSourceAdapterService
from apps.oms.oms_seed_data import seed_oms_roles


class GlobSuiteOmsEnterpriseTestSuite(TestCase):
    def setUp(self):
        seed_oms_roles()
        ct, _ = CompanyType.objects.get_or_create(code='end_customer', defaults={'name': 'End Customer'})
        self.comp_a = Company.objects.create(
            name="Alpha Commerce GmbH", company_type=ct, registration_number="OMS-A-1",
            business_email="oms-a@test.example", phone_number="+49111222", country="Germany", status="active"
        )
        self.comp_b = Company.objects.create(
            name="Beta Retail Ltd", company_type=ct, registration_number="OMS-B-1",
            business_email="oms-b@test.example", phone_number="+44111222", country="UK", status="active"
        )

        self.wh_a = WmsWarehouse.objects.create(company=self.comp_a, code="WH-OMS-1", name="Alpha Hub", city="Frankfurt")
        self.zn_a = WmsZone.objects.create(warehouse=self.wh_a, code="Z1", name="Main")
        self.bin_a = WmsBin.objects.create(warehouse=self.wh_a, zone=self.zn_a, bin_code="A-01")
        self.wms_item = WmsItem.objects.create(company=self.comp_a, sku_code="OMS-SKU-1", name="Servo Unit")

        self.le_a = OmsLegalEntity.objects.create(company=self.comp_a, code="LE-A", name="Alpha Europe GmbH")
        self.br_a = OmsBranch.objects.create(company=self.comp_a, legal_entity=self.le_a, default_warehouse=self.wh_a, code="BR-A", name="Frankfurt Desk")
        self.cust_a = OmsCustomer.objects.create(
            company=self.comp_a, legal_entity=self.le_a, customer_code="C-A1", name="Bosch Test",
            credit_limit_usd=Decimal("10000.00"), portal_email="buyer@alpha.test"
        )
        self.cust_other = OmsCustomer.objects.create(
            company=self.comp_a, legal_entity=self.le_a, customer_code="C-A2", name="Other Customer",
            credit_limit_usd=Decimal("10000.00"), portal_email="other@alpha.test"
        )
        self.prod_std = OmsProduct.objects.create(
            company=self.comp_a, sku_code="OMS-SKU-1", name="Servo Unit",
            list_price=Decimal("200.00"), cost_floor=Decimal("150.00"), is_export_controlled=False
        )
        self.prod_ctrl = OmsProduct.objects.create(
            company=self.comp_a, sku_code="OMS-CTRL-1", name="Export Control Sensor",
            list_price=Decimal("2000.00"), cost_floor=Decimal("1500.00"), is_export_controlled=True
        )

        self.mgr_a = PlatformUser.objects.create_user(email="mgr@alpha.test", username="oms_mgr_a", password="pw", company=self.comp_a, is_company_admin=True)
        TenantUserRole.objects.create(user=self.mgr_a, role=TenantRole.objects.get(code="OMS_MANAGER"))

        self.cust_user = PlatformUser.objects.create_user(email="buyer@alpha.test", username="oms_cust_a", password="pw", company=self.comp_a)
        TenantUserRole.objects.create(user=self.cust_user, role=TenantRole.objects.get(code="OMS_CUSTOMER"))

        self.auditor_a = PlatformUser.objects.create_user(email="aud@alpha.test", username="oms_aud_a", password="pw", company=self.comp_a)
        TenantUserRole.objects.create(user=self.auditor_a, role=TenantRole.objects.get(code="OMS_AUDITOR"))

        self.admin_b = PlatformUser.objects.create_user(email="adm@beta.test", username="oms_adm_b", password="pw", company=self.comp_b, is_company_admin=True)
        TenantUserRole.objects.create(user=self.admin_b, role=TenantRole.objects.get(code="OMS_COMPANY_ADMIN"))

    def test_01_cross_tenant_customer_isolation_and_22_role_rbac(self):
        o_a, _ = OmsOrchestrationService.ingest_order_idempotent(self.comp_a, self.le_a, self.cust_a, self.mgr_a, {
            "order_number": "OMS-ISO-1", "idempotency_key": "K-ISO-1", "lines": [{"product": self.prod_std, "ordered_qty": 2}]
        })
        o_other, _ = OmsOrchestrationService.ingest_order_idempotent(self.comp_a, self.le_a, self.cust_other, self.mgr_a, {
            "order_number": "OMS-ISO-OTHER", "idempotency_key": "K-ISO-2", "lines": [{"product": self.prod_std, "ordered_qty": 2}]
        })

        client = APIClient()
        # Cross-tenant denied
        client.force_authenticate(user=self.admin_b)
        self.assertIn(client.get(f"/api/v1/oms/orders/{o_a.id}/").status_code, (403, 404))

        # Customer Portal strictly sees own customer order only
        client.force_authenticate(user=self.cust_user)
        res = client.get("/api/v1/oms/orders/").json()
        rows = res.get("results", res) if isinstance(res, dict) else res
        nums = [r["order_number"] for r in rows]
        self.assertIn("OMS-ISO-1", nums)
        self.assertNotIn("OMS-ISO-OTHER", nums)

        # Auditor read-only blocked from POST
        client.force_authenticate(user=self.auditor_a)
        self.assertEqual(client.post("/api/v1/oms/orders/intake/", {}, format="json").status_code, 403)

        # 22-role x 17-action RBAC matrix
        client.force_authenticate(user=self.mgr_a)
        mat = client.get("/api/v1/oms/rbac/matrix/").json()
        self.assertEqual(len(mat["roles_matrix"]), 22)
        self.assertEqual(len(mat["actions_catalog"]), 17)

    def test_02_idempotent_intake_credit_pricing_compliance_holds_and_release(self):
        payload = {
            "order_number": "OMS-HLD-100",
            "idempotency_key": "IDEMP-OMS-100",
            "channel": "API",
            "lines": [
                {"product": self.prod_ctrl, "ordered_qty": 10, "unit_price": Decimal("1200.00")}  # 12k > 10k credit, below 1500 cost_floor, export controlled!
            ],
        }
        o1, dup1 = OmsOrchestrationService.ingest_order_idempotent(self.comp_a, self.le_a, self.cust_a, self.mgr_a, payload)
        o2, dup2 = OmsOrchestrationService.ingest_order_idempotent(self.comp_a, self.le_a, self.cust_a, self.mgr_a, payload)
        self.assertFalse(dup1)
        self.assertTrue(dup2)
        self.assertEqual(o1.id, o2.id)

        validated = OmsOrchestrationService.validate_and_submit_order(o1, self.mgr_a)
        self.assertEqual(validated.header_status, "ON_HOLD")
        self.assertTrue(validated.credit_hold)
        self.assertTrue(validated.pricing_hold)
        self.assertTrue(validated.compliance_hold)

        # Release holds sequentially; only becomes ACCEPTED once all 3 cleared!
        validated = OmsOrchestrationService.resolve_hold_and_accept(validated, "CREDIT", self.mgr_a, "Credit limit waived")
        self.assertEqual(validated.header_status, "ON_HOLD")
        validated = OmsOrchestrationService.resolve_hold_and_accept(validated, "PRICING", self.mgr_a, "Promo approved")
        self.assertEqual(validated.header_status, "ON_HOLD")
        validated = OmsOrchestrationService.resolve_hold_and_accept(validated, "COMPLIANCE", self.mgr_a, "Export license verified")
        self.assertEqual(validated.header_status, "ACCEPTED")

    def test_03_wms_atp_allocation_backorder_handoff_amendment_and_cancel_guard(self):
        today = timezone.now().date()
        # Live WMS: 15 valid, 20 expired (ignored), 25 held (ignored)
        WmsInventoryBalance.objects.create(warehouse=self.wh_a, zone=self.zn_a, bin=self.bin_a, item=self.wms_item, lot_number="L-OK", expiry_date=today + timedelta(days=90), quantity_on_hand=15, quantity_available=15, stock_status="AVAILABLE")
        WmsInventoryBalance.objects.create(warehouse=self.wh_a, zone=self.zn_a, bin=self.bin_a, item=self.wms_item, lot_number="L-EXP", expiry_date=today - timedelta(days=1), quantity_on_hand=20, quantity_available=20, stock_status="AVAILABLE")
        WmsInventoryBalance.objects.create(warehouse=self.wh_a, zone=self.zn_a, bin=self.bin_a, item=self.wms_item, lot_number="L-HLD", expiry_date=today + timedelta(days=60), quantity_on_hand=25, quantity_available=25, stock_status="AVAILABLE")
        WmsInventoryHold.objects.create(warehouse=self.wh_a, hold_number="HLD-OMS-1", item=self.wms_item, bin=self.bin_a, lot_number="L-HLD", reason="QC", status="ACTIVE")

        ord_p, _ = OmsOrchestrationService.ingest_order_idempotent(self.comp_a, self.le_a, self.cust_a, self.mgr_a, {
            "order_number": "OMS-ALLOC-1", "branch": self.br_a, "idempotency_key": "K-ALC-1",
            "lines": [{"product": self.prod_std, "ordered_qty": 20, "unit_price": Decimal("200.00")}]
        })
        ord_p = OmsOrchestrationService.validate_and_submit_order(ord_p, self.mgr_a)
        ord_p = OmsOrchestrationService.allocate_order_fefo(ord_p, self.mgr_a)
        self.assertEqual(ord_p.header_status, "PARTIALLY_ALLOCATED")
        ln = ord_p.lines.first()
        self.assertEqual(ln.allocated_qty, 15)
        self.assertEqual(ln.backordered_qty, 5)

        # Concurrent second order cannot oversell the already reserved 15 units
        ord_2, _ = OmsOrchestrationService.ingest_order_idempotent(self.comp_a, self.le_a, self.cust_a, self.mgr_a, {
            "order_number": "OMS-ALLOC-2", "branch": self.br_a, "idempotency_key": "K-ALC-2",
            "lines": [{"product": self.prod_std, "ordered_qty": 10, "unit_price": Decimal("200.00")}]
        })
        ord_2 = OmsOrchestrationService.validate_and_submit_order(ord_2, self.mgr_a)
        ord_2 = OmsOrchestrationService.allocate_order_fefo(ord_2, self.mgr_a)
        self.assertEqual(ord_2.header_status, "BACKORDERED")
        self.assertEqual(ord_2.lines.first().allocated_qty, 0)

        # Controlled amendment increments revision & triggers VALIDATION_PENDING
        ord_p = OmsOrchestrationService.amend_order(ord_p, "Customer increased qty to 25", {str(ln.id): 25}, self.mgr_a)
        self.assertEqual(ord_p.revision_number, 2)
        self.assertEqual(ord_p.header_status, "VALIDATION_PENDING")

        # Idempotent WMS fulfilment handoff & duplicate invoice protection
        f1, d1 = OmsSourceAdapterService.handoff_to_wms_fulfilment(ord_p, "FUL-IDEMP-1")
        f2, d2 = OmsSourceAdapterService.handoff_to_wms_fulfilment(ord_p, "FUL-IDEMP-1")
        self.assertFalse(d1)
        self.assertTrue(d2)
        self.assertEqual(WmsOrder.objects.filter(company=self.comp_a).count(), 1)

        inv1, i_dup1 = OmsOrchestrationService.create_invoice_request_idempotent(ord_p, "INV-IDEMP-1", self.mgr_a)
        inv2, i_dup2 = OmsOrchestrationService.create_invoice_request_idempotent(ord_p, "INV-IDEMP-1", self.mgr_a)
        self.assertFalse(i_dup1)
        self.assertTrue(i_dup2)

        # Cancellation guard after DISPATCHED
        ord_p.header_status = "DISPATCHED"
        ord_p.save()
        with self.assertRaises(ValidationError):
            OmsOrchestrationService.cancel_order(ord_p, "Late cancel", self.mgr_a)

        # DLQ Replay
        msg = OmsIntegrationMessage.objects.create(
            company=self.comp_a, order=ord_p, message_id="MSG-DLQ-T", event_type="SYNC",
            correlation_id="C1", idempotency_key="D-1", status="RETRYING", retry_count=2, max_retries=3
        )
        msg = OmsOrchestrationService.process_dlq_or_replay(msg, "simulate_fail", self.mgr_a)
        self.assertEqual(msg.status, "DEAD_LETTER")
        msg = OmsOrchestrationService.process_dlq_or_replay(msg, "replay", self.mgr_a)
        self.assertEqual(msg.status, "DELIVERED")

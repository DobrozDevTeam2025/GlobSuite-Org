from datetime import timedelta
from decimal import Decimal
from django.test import TestCase
from django.utils import timezone
from django.core.exceptions import ValidationError
from rest_framework.test import APIClient

from apps.companies.models import Company, CompanyType
from apps.accounts.models import PlatformUser
from apps.roles.models import TenantRole, TenantUserRole
from apps.wms.wms_models import (
    WmsWarehouse, WmsZone, WmsBin, WmsItem, WmsLpn,
    WmsInventoryBalance, WmsInventoryLedger, WmsInventoryHold,
    WmsDock, WmsAsn, WmsReceipt, WmsOrder, WmsOrderLine,
    WmsTask, WmsRma, WmsBillingActivity, WmsStockAdjustment,
    WmsIntegrationEvent, WmsAuditLog, WmsClientPartner,
)
from apps.wms.wms_enterprise_services import WmsEnterpriseService
from apps.wms.wms_seed_data import seed_wms_roles


class GlobSuiteWmsEnterpriseTestSuite(TestCase):
    def setUp(self):
        seed_wms_roles()
        ct, _ = CompanyType.objects.get_or_create(code="end_customer", defaults={"name": "End Customer"})
        self.company_a = Company.objects.create(
            name="Alpha Logistics GmbH", company_type=ct, registration_number="REG-ALPHA-1",
            business_email="ops@alpha.test", phone_number="+4940123456", country="Germany", status="active"
        )
        self.company_b = Company.objects.create(
            name="Beta Freight SA", company_type=ct, registration_number="REG-BETA-1",
            business_email="ops@beta.test", phone_number="+3347212345", country="France", status="active"
        )

        self.wh_a = WmsWarehouse.objects.create(
            company=self.company_a, code="WH-ALPHA-1", name="Alpha Hamburg Hub", city="Hamburg", country="Germany"
        )
        self.wh_b = WmsWarehouse.objects.create(
            company=self.company_b, code="WH-BETA-1", name="Beta Lyon Hub", city="Lyon", country="France"
        )

        self.zone_stage = WmsZone.objects.create(
            warehouse=self.wh_a, code="STG-01", name="Receiving Staging", zone_type="RECEIVING_STAGING", temperature_class="AMBIENT"
        )
        self.zone_dry = WmsZone.objects.create(
            warehouse=self.wh_a, code="DRY-01", name="Dry Rack", zone_type="STORAGE_RACK", temperature_class="AMBIENT"
        )
        self.zone_cold = WmsZone.objects.create(
            warehouse=self.wh_a, code="CLD-01", name="Cold Room", zone_type="COLD_CHAIN", temperature_class="CHILLED"
        )
        self.zone_haz = WmsZone.objects.create(
            warehouse=self.wh_a, code="HAZ-01", name="Hazmat Cage", zone_type="HAZMAT_SECURE", temperature_class="AMBIENT"
        )

        self.bin_stage = WmsBin.objects.create(warehouse=self.wh_a, zone=self.zone_stage, bin_code="STG-A01", max_weight_kg=Decimal("5000.00"))
        self.bin_dry = WmsBin.objects.create(warehouse=self.wh_a, zone=self.zone_dry, bin_code="DRY-A01", max_weight_kg=Decimal("100.00"), max_volume_cbm=Decimal("10.00"))
        self.bin_cold = WmsBin.objects.create(warehouse=self.wh_a, zone=self.zone_cold, bin_code="CLD-A01", max_weight_kg=Decimal("2000.00"), max_volume_cbm=Decimal("10.00"))
        self.bin_haz = WmsBin.objects.create(warehouse=self.wh_a, zone=self.zone_haz, bin_code="HAZ-A01", max_weight_kg=Decimal("2000.00"), max_volume_cbm=Decimal("10.00"))
        self.bin_b = WmsBin.objects.create(
            warehouse=self.wh_b,
            zone=WmsZone.objects.create(warehouse=self.wh_b, code="Z-B1", name="Beta Dry"),
            bin_code="BETA-01",
        )

        self.item_std = WmsItem.objects.create(
            company=self.company_a, sku_code="SKU-STD-01", name="Standard Servo Drive",
            client_owner_name="Siemens Industrial", weight_kg=Decimal("10.00"), volume_cbm=Decimal("0.0500"), storage_class="STANDARD"
        )
        self.item_cold = WmsItem.objects.create(
            company=self.company_a, sku_code="SKU-CLD-01", name="Bio Vaccine Vial",
            client_owner_name="Pfizer EU", weight_kg=Decimal("2.00"), volume_cbm=Decimal("0.0100"), storage_class="COLD_CHAIN"
        )
        self.item_haz = WmsItem.objects.create(
            company=self.company_a, sku_code="SKU-HAZ-01", name="Lithium Battery Pack UN3480",
            client_owner_name="Alpha Tech", weight_kg=Decimal("5.00"), volume_cbm=Decimal("0.0200"), storage_class="HAZMAT"
        )

        # Users & RBAC Roles
        self.mgr_a = PlatformUser.objects.create_user(
            email="mgr@alpha.test", username="mgr_alpha", password="pw", company=self.company_a, company_role="COMPANY_ADMIN", is_company_admin=True
        )
        TenantUserRole.objects.create(user=self.mgr_a, role=TenantRole.objects.get(code="WAREHOUSE_MANAGER"))

        self.picker_a = PlatformUser.objects.create_user(
            email="picker@alpha.test", username="picker_alpha", password="pw", company=self.company_a
        )
        TenantUserRole.objects.create(user=self.picker_a, role=TenantRole.objects.get(code="PICKER"))

        self.auditor_a = PlatformUser.objects.create_user(
            email="auditor@alpha.test", username="auditor_alpha", password="pw", company=self.company_a
        )
        TenantUserRole.objects.create(user=self.auditor_a, role=TenantRole.objects.get(code="AUDITOR_COMPLIANCE"))

        self.user_b = PlatformUser.objects.create_user(
            email="mgr@beta.test", username="mgr_beta", password="pw", company=self.company_b, is_company_admin=True
        )
        TenantUserRole.objects.create(user=self.user_b, role=TenantRole.objects.get(code="WAREHOUSE_MANAGER"))

    def test_01_cross_tenant_idor_denied(self):
        client = APIClient()
        client.force_authenticate(user=self.user_b)

        # Alpha warehouse ID manipulated by Beta user must be blocked
        resp = client.get(f"/api/v1/wms/warehouses/{self.wh_a.id}/")
        self.assertIn(resp.status_code, (403, 404))

        # List endpoint must exclude Alpha records completely
        list_resp = client.get("/api/v1/wms/warehouses/")
        self.assertEqual(list_resp.status_code, 200)
        wh_codes = [row["code"] for row in list_resp.json().get("results", list_resp.json())] if isinstance(list_resp.json(), dict) else [r["code"] for r in list_resp.json()]
        self.assertNotIn("WH-ALPHA-1", wh_codes)
        self.assertIn("WH-BETA-1", wh_codes)

        # Ledger and metrics cannot leak Alpha numbers to Beta
        metrics = client.get("/api/v1/wms/executive-metrics/").json()
        self.assertEqual(metrics["warehouses_count"], 1)

    def test_02_rbac_backend_enforcement_all_key_roles(self):
        client = APIClient()

        # Auditor is strictly read-only: POST item or release hold must fail with 403
        client.force_authenticate(user=self.auditor_a)
        create_resp = client.post("/api/v1/wms/items/", {"sku_code": "HACK-01", "name": "Blocked"}, format="json")
        self.assertEqual(create_resp.status_code, 403)

        # Picker cannot approve stock adjustment
        adj = WmsStockAdjustment.objects.create(
            company=self.company_a, warehouse=self.wh_a, adjustment_number="ADJ-RBAC-1",
            item=self.item_std, bin=self.bin_dry, quantity_delta=Decimal("5.000"), reason_code="TEST"
        )
        client.force_authenticate(user=self.picker_a)
        approve_denied = client.post(f"/api/v1/wms/adjustments/{adj.id}/approve/", {}, format="json")
        self.assertEqual(approve_denied.status_code, 403)

        # Warehouse Manager CAN approve adjustment
        client.force_authenticate(user=self.mgr_a)
        approve_ok = client.post(f"/api/v1/wms/adjustments/{adj.id}/approve/", {}, format="json")
        self.assertEqual(approve_ok.status_code, 200)
        adj.refresh_from_db()
        self.assertEqual(adj.status, "APPROVED_POSTED")

        # RBAC matrix API exposes all 19 roles and 15 actions
        matrix = client.get("/api/v1/wms/rbac/matrix/").json()
        self.assertEqual(len(matrix["roles_matrix"]), 19)
        self.assertEqual(len(matrix["actions_catalog"]), 15)

    def test_03_duplicate_receipt_idempotency_no_double_post(self):
        client = APIClient()
        client.force_authenticate(user=self.mgr_a)
        payload = {
            "warehouse": self.wh_a.id,
            "vehicle_plate": "HH-AB-990",
            "idempotency_key": "IDEMP-GRN-001",
            "lines": [{"item": self.item_std.id, "received_quantity": 10, "lot_number": "LOT-IDEMP-1"}],
        }
        r1 = client.post("/api/v1/wms/receipts/process-inbound/", payload, format="json")
        self.assertEqual(r1.status_code, 201)
        self.assertFalse(r1.json()["deduplicated"])

        r2 = client.post("/api/v1/wms/receipts/process-inbound/", payload, format="json")
        self.assertEqual(r2.status_code, 200)
        self.assertTrue(r2.json()["deduplicated"])

        bal_total = sum(b.quantity_on_hand for b in WmsInventoryBalance.objects.filter(warehouse=self.wh_a, item=self.item_std))
        self.assertEqual(bal_total, 10)
        self.assertEqual(WmsInventoryLedger.objects.filter(warehouse=self.wh_a, item=self.item_std, transaction_type="RECEIPT").count(), 1)

    def test_04_bin_capacity_temperature_and_hazmat_rules(self):
        # 1. Cold chain item blocked from ambient dry bin
        with self.assertRaises(ValidationError):
            WmsEnterpriseService.validate_bin_compatibility(self.item_cold, self.bin_dry, 5)
        # Cold chain item allowed in CHILLED bin
        WmsEnterpriseService.validate_bin_compatibility(self.item_cold, self.bin_cold, 5)

        # 2. Hazmat item blocked from standard dry bin, allowed in HAZMAT_SECURE bin
        with self.assertRaises(ValidationError):
            WmsEnterpriseService.validate_bin_compatibility(self.item_haz, self.bin_dry, 2)
        WmsEnterpriseService.validate_bin_compatibility(self.item_haz, self.bin_haz, 2)

        # 3. Overweight blocked (bin_dry max_weight_kg=100, item_std=10kg each -> 11 units = 110kg blocked)
        with self.assertRaises(ValidationError):
            WmsEnterpriseService.validate_bin_compatibility(self.item_std, self.bin_dry, 11)

    def test_05_fefo_blocks_expired_and_held_stock_and_prevents_double_alloc(self):
        today = timezone.now().date()
        # Expired batch (must be skipped)
        WmsInventoryBalance.objects.create(
            warehouse=self.wh_a, zone=self.zone_cold, bin=self.bin_cold, item=self.item_cold,
            lot_number="LOT-EXPIRED", expiry_date=today - timedelta(days=5),
            quantity_on_hand=50, quantity_available=50, stock_status="AVAILABLE"
        )
        # Held batch (must be skipped)
        WmsInventoryBalance.objects.create(
            warehouse=self.wh_a, zone=self.zone_cold, bin=self.bin_cold, item=self.item_cold,
            lot_number="LOT-HELD", expiry_date=today + timedelta(days=10),
            quantity_on_hand=50, quantity_available=50, stock_status="AVAILABLE"
        )
        WmsInventoryHold.objects.create(
            warehouse=self.wh_a, hold_number="HLD-TEST-1", item=self.item_cold, bin=self.bin_cold,
            lot_number="LOT-HELD", reason="Recall check", status="ACTIVE"
        )
        # Earliest valid FEFO batch vs Later batch
        early_bal = WmsInventoryBalance.objects.create(
            warehouse=self.wh_a, zone=self.zone_cold, bin=self.bin_cold, item=self.item_cold,
            lot_number="LOT-FEFO-EARLY", expiry_date=today + timedelta(days=20),
            quantity_on_hand=15, quantity_available=15, stock_status="AVAILABLE"
        )
        late_bal = WmsInventoryBalance.objects.create(
            warehouse=self.wh_a, zone=self.zone_cold, bin=self.bin_cold, item=self.item_cold,
            lot_number="LOT-FEFO-LATE", expiry_date=today + timedelta(days=90),
            quantity_on_hand=20, quantity_available=20, stock_status="AVAILABLE"
        )

        order = WmsOrder.objects.create(
            company=self.company_a, warehouse=self.wh_a, order_number="ORD-FEFO-1",
            customer_name="Pfizer Clinic", ship_to_address="Berlin", requested_ship_date=today
        )
        line = WmsOrderLine.objects.create(order=order, line_number=1, item=self.item_cold, ordered_quantity=10)

        updated_order, tasks = WmsEnterpriseService.allocate_order_fefo_locked(order, user=self.mgr_a)
        self.assertEqual(updated_order.status, "ALLOCATED")
        self.assertEqual(len(tasks), 1)
        self.assertEqual(tasks[0].lot_number, "LOT-FEFO-EARLY")

        early_bal.refresh_from_db()
        late_bal.refresh_from_db()
        self.assertEqual(early_bal.quantity_allocated, 10)
        self.assertEqual(early_bal.quantity_available, 5)
        self.assertEqual(late_bal.quantity_allocated, 0)

        # Re-allocating already ALLOCATED order raises ValidationError (no double allocation)
        with self.assertRaises(ValidationError):
            WmsEnterpriseService.allocate_order_fefo_locked(updated_order, user=self.mgr_a)

    def test_06_asn_putaway_transfer_qc_dispatch_and_reconciliation(self):
        today = timezone.now().date()
        # 1. Inbound ASN -> Receipt -> Putaway Task
        receipt, _ = WmsEnterpriseService.process_inbound_receipt_idempotent(
            company=self.company_a, warehouse=self.wh_a, user=self.mgr_a,
            idempotency_key="E2E-GRN-01",
            lines=[{"item": self.item_std, "received_quantity": 8, "lot_number": "LOT-E2E-1", "expiry_date": today + timedelta(days=120)}]
        )
        putaway_task = WmsTask.objects.get(warehouse=self.wh_a, task_type="PUTAWAY", item=self.item_std)
        WmsEnterpriseService.confirm_putaway_validated(putaway_task, self.bin_dry, self.mgr_a)

        # 2. Internal Transfer (move 3 units dry -> dry/secondary or check balance)
        bin_dry_2 = WmsBin.objects.create(warehouse=self.wh_a, zone=self.zone_dry, bin_code="DRY-A02", max_weight_kg=Decimal("500.00"))
        WmsEnterpriseService.execute_transfer(
            company=self.company_a, warehouse=self.wh_a, item=self.item_std,
            from_bin=self.bin_dry, to_bin=bin_dry_2, quantity=3, user=self.mgr_a, reason="Zone balance"
        )
        self.assertEqual(WmsInventoryBalance.objects.get(bin=self.bin_dry, item=self.item_std, stock_status="AVAILABLE").quantity_on_hand, 5)
        self.assertEqual(WmsInventoryBalance.objects.get(bin=bin_dry_2, item=self.item_std, stock_status="AVAILABLE").quantity_on_hand, 3)

        # 3. Order -> Allocate -> Dispatch -> Billing & TMS Outbox Event
        order = WmsOrder.objects.create(
            company=self.company_a, warehouse=self.wh_a, order_number="ORD-E2E-1",
            customer_name="Siemens Munich", ship_to_address="Munich", requested_ship_date=today
        )
        WmsOrderLine.objects.create(order=order, line_number=1, item=self.item_std, ordered_quantity=4)
        WmsEnterpriseService.allocate_order_fefo_locked(order, user=self.mgr_a)
        dispatched, _ = WmsEnterpriseService.dispatch_order_idempotent(order, user=self.mgr_a, idempotency_key="DISP-E2E-1")
        self.assertEqual(dispatched.status, "DISPATCHED")
        self.assertTrue(WmsIntegrationEvent.objects.filter(company=self.company_a, event_type="ORDER_DISPATCHED", is_simulated=True).exists())

        # 4. Reports reconciliation check via API (balance on hand == ledger net delta)
        client = APIClient()
        client.force_authenticate(user=self.mgr_a)
        rep = client.get("/api/v1/wms/reports/summary/").json()
        self.assertEqual(rep["inventory_reconciliation"]["balance_on_hand"], 4)
        self.assertEqual(rep["inventory_reconciliation"]["ledger_net_delta"], 4)
        self.assertEqual(rep["inventory_reconciliation"]["variance"], 0)
        self.assertGreater(rep["billing_reconciliation"]["total_3pl_charges"], 0)
        self.assertEqual(rep["fulfilment_metrics"]["dispatched_orders"], 1)

    def test_07_rma_lot_serial_traceability_and_dlq_replay(self):
        # RMA preserves lot_number and serial_number
        rma = WmsRma.objects.create(
            company=self.company_a, warehouse=self.wh_a, rma_number="RMA-TRACE-1",
            customer_name="Alpha Customer", item=self.item_std, quantity=Decimal("2.000"),
            lot_number="LOT-TRACE-99", serial_number="SN-TRACE-777"
        )
        closed_rma = WmsEnterpriseService.process_rma_disposition(rma, "RESTOCK_AVAILABLE", self.mgr_a, "Verified unbroken seal")
        self.assertEqual(closed_rma.status, "CLOSED")
        bal = WmsInventoryBalance.objects.get(warehouse=self.wh_a, item=self.item_std, lot_number="LOT-TRACE-99", serial_number="SN-TRACE-777")
        self.assertEqual(bal.quantity_available, 2)

        # Integration Retry -> Dead Letter Queue -> Replay
        evt = WmsIntegrationEvent.objects.create(
            company=self.company_a, warehouse=self.wh_a, event_id="EVT-RETRY-1",
            event_type="CUSTOMS_EXPORT", target_system="ERP_FINANCE", correlation_id="CORR-1",
            payload={"ref": "123"}, status="RETRYING", retry_count=2, max_retries=3, is_simulated=True
        )
        evt = WmsEnterpriseService.process_integration_retry_or_replay(evt, action="simulate_fail", user=self.mgr_a)
        self.assertEqual(evt.status, "DEAD_LETTER")

        evt = WmsEnterpriseService.process_integration_retry_or_replay(evt, action="replay", user=self.mgr_a)
        self.assertEqual(evt.status, "DELIVERED")

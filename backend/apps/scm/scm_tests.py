from datetime import timedelta
from decimal import Decimal
from django.test import TestCase
from django.utils import timezone
from django.core.exceptions import ValidationError
from rest_framework.test import APIClient

from apps.companies.models import Company, CompanyType
from apps.accounts.models import PlatformUser
from apps.roles.models import TenantRole, TenantUserRole
from apps.wms.wms_models import WmsWarehouse, WmsZone, WmsBin, WmsItem, WmsInventoryBalance, WmsInventoryHold

from apps.scm.scm_models import (
    ScmBusinessUnit, ScmPlant, ScmSupplier, ScmCustomer, ScmProductSku,
    ScmForecast, ScmRequisition, ScmRfq, ScmBid, ScmPurchaseOrder, ScmPoLine,
    ScmCustomerOrder, ScmIntegrationEvent,
)
from apps.scm.scm_services import ScmPlanningProcurementService
from apps.scm.scm_seed_data import seed_scm_roles


class GlobSuiteScmEnterpriseTestSuite(TestCase):
    def setUp(self):
        seed_scm_roles()
        ct, _ = CompanyType.objects.get_or_create(code='end_customer', defaults={'name': 'End Customer'})
        self.comp_a = Company.objects.create(
            name="GlobSuite Alpha Supply", company_type=ct, registration_number="SCM-A-01",
            business_email="scm-a@test.example", phone_number="+49111222", country="Germany", status="active"
        )
        self.comp_b = Company.objects.create(
            name="Beta Industrial Ltd", company_type=ct, registration_number="SCM-B-01",
            business_email="scm-b@test.example", phone_number="+44111222", country="UK", status="active"
        )

        self.wh_a = WmsWarehouse.objects.create(company=self.comp_a, code="WH-SCM-A", name="Alpha Plant WH", city="Munich")
        self.zn_a = WmsZone.objects.create(warehouse=self.wh_a, code="Z-MAIN", name="Main")
        self.bin_a = WmsBin.objects.create(warehouse=self.wh_a, zone=self.zn_a, bin_code="BIN-01")
        self.wms_item = WmsItem.objects.create(company=self.comp_a, sku_code="SKU-NET-01", name="Precision Motor")

        self.bu_a = ScmBusinessUnit.objects.create(company=self.comp_a, code="BU-A", name="Automation BU")
        self.plant_a = ScmPlant.objects.create(company=self.comp_a, business_unit=self.bu_a, linked_wms_warehouse=self.wh_a, code="PLT-A", name="Munich Plant")
        self.sup_a = ScmSupplier.objects.create(company=self.comp_a, supplier_code="SUP-A1", name="Trusted Sup", portal_email="vendor@alpha.test", status="APPROVED")
        self.sup_other = ScmSupplier.objects.create(company=self.comp_a, supplier_code="SUP-A2", name="Second Sup", portal_email="other@alpha.test", status="APPROVED")
        self.cust_a = ScmCustomer.objects.create(company=self.comp_a, customer_code="CUST-A1", name="OEM Buyer")
        self.sku_a = ScmProductSku.objects.create(
            company=self.comp_a, preferred_supplier=self.sup_a, sku_code="SKU-NET-01", name="Precision Motor",
            moq=100, pack_multiple=25, safety_stock_qty=50, lead_time_days=14
        )

        self.director_a = PlatformUser.objects.create_user(email="dir@alpha.test", username="dir_scm_a", password="pw", company=self.comp_a, is_company_admin=True)
        TenantUserRole.objects.create(user=self.director_a, role=TenantRole.objects.get(code="SCM_DIRECTOR"))

        self.vendor_a = PlatformUser.objects.create_user(email="vendor@alpha.test", username="vend_scm_a", password="pw", company=self.comp_a)
        TenantUserRole.objects.create(user=self.vendor_a, role=TenantRole.objects.get(code="SCM_SUPPLIER"))

        self.auditor_a = PlatformUser.objects.create_user(email="aud@alpha.test", username="aud_scm_a", password="pw", company=self.comp_a)
        TenantUserRole.objects.create(user=self.auditor_a, role=TenantRole.objects.get(code="SCM_AUDITOR"))

        self.admin_b = PlatformUser.objects.create_user(email="adm@beta.test", username="adm_scm_b", password="pw", company=self.comp_b, is_company_admin=True)
        TenantUserRole.objects.create(user=self.admin_b, role=TenantRole.objects.get(code="SCM_COMPANY_ADMIN"))

    def test_01_cross_tenant_denial_supplier_scope_and_rbac_matrix(self):
        po_a = ScmPurchaseOrder.objects.create(company=self.comp_a, plant=self.plant_a, supplier=self.sup_a, po_number="PO-TEN-1")
        po_other_sup = ScmPurchaseOrder.objects.create(company=self.comp_a, plant=self.plant_a, supplier=self.sup_other, po_number="PO-OTHER-SUP")

        client = APIClient()
        # Cross-tenant user blocked from Alpha PO
        client.force_authenticate(user=self.admin_b)
        self.assertIn(client.get(f"/api/v1/scm/purchase-orders/{po_a.id}/").status_code, (403, 404))

        # Supplier portal user strictly sees only their own POs
        client.force_authenticate(user=self.vendor_a)
        res = client.get("/api/v1/scm/purchase-orders/").json()
        rows = res.get("results", res) if isinstance(res, dict) else res
        po_nums = [r["po_number"] for r in rows]
        self.assertIn("PO-TEN-1", po_nums)
        self.assertNotIn("PO-OTHER-SUP", po_nums)

        # Auditor blocked from POST/write
        client.force_authenticate(user=self.auditor_a)
        self.assertEqual(client.post("/api/v1/scm/suppliers/", {"supplier_code": "HACK", "name": "H"}, format="json").status_code, 403)

        # 26 roles x 17 actions RBAC matrix
        client.force_authenticate(user=self.director_a)
        mat = client.get("/api/v1/scm/rbac/matrix/").json()
        self.assertEqual(len(mat["roles_matrix"]), 26)
        self.assertEqual(len(mat["actions_catalog"]), 17)

    def test_02_forecast_versioning_supply_netting_moq_and_wms_exclusions(self):
        today = timezone.now().date()
        # Seed WMS usable stock = 30, EXPIRED = 40 (must ignore), HELD = 50 (must ignore)
        WmsInventoryBalance.objects.create(warehouse=self.wh_a, zone=self.zn_a, bin=self.bin_a, item=self.wms_item, lot_number="L-GOOD", expiry_date=today + timedelta(days=90), quantity_on_hand=30, quantity_available=30, stock_status="AVAILABLE")
        WmsInventoryBalance.objects.create(warehouse=self.wh_a, zone=self.zn_a, bin=self.bin_a, item=self.wms_item, lot_number="L-EXP", expiry_date=today - timedelta(days=2), quantity_on_hand=40, quantity_available=40, stock_status="AVAILABLE")
        WmsInventoryBalance.objects.create(warehouse=self.wh_a, zone=self.zn_a, bin=self.bin_a, item=self.wms_item, lot_number="L-HOLD", expiry_date=today + timedelta(days=60), quantity_on_hand=50, quantity_available=50, stock_status="AVAILABLE")
        WmsInventoryHold.objects.create(warehouse=self.wh_a, hold_number="H-1", item=self.wms_item, bin=self.bin_a, lot_number="L-HOLD", reason="QC Fail", status="ACTIVE")

        # Forecast versioning & accuracy computation
        fc = ScmForecast.objects.create(company=self.comp_a, plant=self.plant_a, sku=self.sku_a, forecast_code="FC-T1", historical_actual_qty=Decimal("100.00"), statistical_baseline_qty=Decimal("100.00"), consensus_qty=Decimal("100.00"))
        ScmPlanningProcurementService.override_forecast(fc, 140, "Promo demand", self.director_a)
        fc.refresh_from_db()
        self.assertEqual(fc.current_version, 2)
        self.assertEqual(fc.versions.count(), 1)

        # Netting: Gross(140) + Safety(50) - Usable(30) = 160 net; pack_multiple=25 -> ceil(160/25)*25 = 175
        plan = ScmPlanningProcurementService.run_supply_netting(self.comp_a, self.plant_a, self.sku_a, 140, forecast=fc, actor=self.director_a)
        self.assertEqual(plan.on_hand_usable_qty, 30)
        self.assertEqual(plan.net_requirement_qty, 160)
        self.assertEqual(plan.recommended_order_qty, 175)
        self.assertTrue(plan.is_shortage_flagged)

    def test_03_procure_to_receipt_requisition_rfq_award_po_asn_and_landed_cost(self):
        # 1. Requisition must be approved before PO release
        req = ScmRequisition.objects.create(company=self.comp_a, plant=self.plant_a, sku=self.sku_a, req_number="REQ-E2E-1", quantity=100)
        rfq = ScmRfq.objects.create(company=self.comp_a, requisition=req, sku=self.sku_a, rfq_number="RFQ-E2E-1", quantity=100, target_price_usd=Decimal("60.00"))
        bid = ScmBid.objects.create(rfq=rfq, supplier=self.sup_a, unit_price=Decimal("45.00"))

        po = ScmPurchaseOrder.objects.create(company=self.comp_a, plant=self.plant_a, supplier=self.sup_a, requisition=req, po_number="PO-E2E-1", currency="EUR", total_amount=Decimal("4500.00"), fx_rate_to_usd=Decimal("1.100000"))
        ScmPoLine.objects.create(purchase_order=po, sku=self.sku_a, quantity=100, unit_price=Decimal("45.00"))

        # Blocked before Requisition approval & Sourcing award
        with self.assertRaises(ValidationError):
            ScmPlanningProcurementService.release_purchase_order(po, self.director_a)

        ScmPlanningProcurementService.approve_requisition(req, self.director_a)
        with self.assertRaises(ValidationError):
            ScmPlanningProcurementService.release_purchase_order(po, self.director_a)

        award = ScmPlanningProcurementService.award_rfq(rfq, bid, self.director_a)
        po.sourcing_award = award
        po.save()

        # Bank change pending also blocks PO release!
        self.sup_a.bank_change_pending_approval = True
        self.sup_a.save()
        with self.assertRaises(ValidationError):
            ScmPlanningProcurementService.release_purchase_order(po, self.director_a)

        self.sup_a.bank_change_pending_approval = False
        self.sup_a.save()
        ScmPlanningProcurementService.release_purchase_order(po, self.director_a)
        po.refresh_from_db()
        self.assertEqual(po.status, "RELEASED")

        # 2. Idempotent Supplier ASN creates linked WMS ASN cleanly
        po1, asn1, dup1 = ScmPlanningProcurementService.supplier_submit_asn(po, "IDEMP-ASN-1", "ASN-VEN-1", timezone.now().date(), self.vendor_a)
        po2, asn2, dup2 = ScmPlanningProcurementService.supplier_submit_asn(po, "IDEMP-ASN-1", "ASN-VEN-1", timezone.now().date(), self.vendor_a)
        self.assertFalse(dup1)
        self.assertTrue(dup2)
        self.assertIsNotNone(asn1)
        self.assertEqual(po1.status, "ASN_SHIPPED")

        # 3. Multi-currency Landed Cost & ERP 3-way match pointer
        lc, inv = ScmPlanningProcurementService.post_landed_cost_and_erp_invoice(po, 4500, 300, 150, 50, "EUR", "1.100000", self.director_a)
        self.assertEqual(lc.total_landed_usd, Decimal("5500.00"))
        self.assertEqual(inv.amount_usd, Decimal("5500.00"))

    def test_04_atp_live_wms_order_to_delivery_and_dlq_out_of_order(self):
        WmsInventoryBalance.objects.create(warehouse=self.wh_a, zone=self.zn_a, bin=self.bin_a, item=self.wms_item, lot_number="L-ATP", quantity_on_hand=60, quantity_available=60, stock_status="AVAILABLE")
        co = ScmCustomerOrder.objects.create(company=self.comp_a, customer=self.cust_a, plant=self.plant_a, sku=self.sku_a, order_number="SO-ATP-1", ordered_qty=80)
        atp, updated_co = ScmPlanningProcurementService.check_atp_and_allocate_order(co, self.director_a)
        self.assertEqual(atp.wms_available_qty, 60)
        self.assertEqual(atp.promised_qty, 60)
        self.assertEqual(atp.shortfall_qty, 20)
        self.assertEqual(updated_co.status, "ATP_CONFIRMED")

        # Out-of-order & Duplicate event + DLQ replay
        e1, d1 = ScmPlanningProcurementService.ingest_event_or_dlq(self.comp_a, "SCM-K1", 5)
        e1b, d2 = ScmPlanningProcurementService.ingest_event_or_dlq(self.comp_a, "SCM-K1", 5)
        self.assertFalse(d1)
        self.assertTrue(d2)
        e_ooo, _ = ScmPlanningProcurementService.ingest_event_or_dlq(self.comp_a, "SCM-K2", 2)
        self.assertTrue(e_ooo.is_out_of_order)

        e_ooo.retry_count = 2
        e_ooo.save()
        e_dlq = ScmPlanningProcurementService.process_dlq_replay(e_ooo, "simulate_fail", self.director_a)
        self.assertEqual(e_dlq.status, "DEAD_LETTER")
        e_ok = ScmPlanningProcurementService.process_dlq_replay(e_dlq, "replay", self.director_a)
        self.assertEqual(e_ok.status, "DELIVERED")

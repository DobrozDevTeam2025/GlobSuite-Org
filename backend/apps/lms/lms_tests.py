from datetime import timedelta
from decimal import Decimal
from django.test import TestCase
from django.utils import timezone
from django.core.exceptions import ValidationError
from rest_framework.test import APIClient

from apps.companies.models import Company, CompanyType
from apps.accounts.models import PlatformUser
from apps.roles.models import TenantRole, TenantUserRole
from apps.tms.tms_models import TmsCustomer, TmsShipment, TmsPodRecord
from apps.wms.wms_models import WmsWarehouse, WmsZone, WmsBin, WmsItem, WmsInventoryBalance

from apps.lms.lms_models import (
    LmsBranch, LmsLocation, LmsService, LmsCustomer, LmsPartner,
    LmsOrder, LmsPlan, LmsCustomsReference, LmsDocument,
    LmsCostAccrual, LmsIntegrationEvent, LmsStatusHistory, LmsSustainabilityRecord,
)
from apps.lms.lms_services import LmsOrchestrationService
from apps.lms.lms_adapters import LmsSourceAdapterService
from apps.lms.lms_seed_data import seed_lms_roles


class GlobSuiteLmsEnterpriseTestSuite(TestCase):
    def setUp(self):
        seed_lms_roles()
        ct, _ = CompanyType.objects.get_or_create(code='end_customer', defaults={'name': 'End Customer'})
        self.comp_a = Company.objects.create(
            name="GlobSuite Alpha Corp", company_type=ct, registration_number="LMS-REG-A",
            business_email="alpha@lms.test", phone_number="+4911122233", country="Germany", status="active"
        )
        self.comp_b = Company.objects.create(
            name="Beta Shipping Ltd", company_type=ct, registration_number="LMS-REG-B",
            business_email="beta@lms.test", phone_number="+4411122233", country="UK", status="active"
        )

        self.branch_a = LmsBranch.objects.create(company=self.comp_a, code="BR-A", name="Hamburg Branch", country_iso="DE")
        self.loc_sha = LmsLocation.objects.create(company=self.comp_a, unlocode="CNSHA", name="Shanghai Port", location_type="PORT", country_iso="CN", city="Shanghai")
        self.loc_ham = LmsLocation.objects.create(company=self.comp_a, unlocode="DEHAM", name="Hamburg Port", location_type="PORT", country_iso="DE", city="Hamburg")
        self.loc_rtm = LmsLocation.objects.create(company=self.comp_a, unlocode="NLRTM", name="Rotterdam Port", location_type="PORT", country_iso="NL", city="Rotterdam")

        self.cust_a = LmsCustomer.objects.create(
            company=self.comp_a, branch=self.branch_a, customer_code="CUST-A1", name="Bosch Alpha",
            credit_limit_usd=Decimal("100000.00"), account_manager_email="customer@alpha.test"
        )
        self.carrier_a = LmsPartner.objects.create(company=self.comp_a, partner_code="CAR-1", name="Maersk Test", partner_role="CARRIER")

        # Users with explicit 24-role LMS TenantUserRoles
        self.dir_a = PlatformUser.objects.create_user(email="director@alpha.test", username="dir_a", password="pw", company=self.comp_a, is_company_admin=True)
        TenantUserRole.objects.create(user=self.dir_a, role=TenantRole.objects.get(code="LMS_LOGISTICS_DIRECTOR"))

        self.cust_user = PlatformUser.objects.create_user(email="customer@alpha.test", username="cust_a", password="pw", company=self.comp_a)
        TenantUserRole.objects.create(user=self.cust_user, role=TenantRole.objects.get(code="LMS_CUSTOMER"))

        self.auditor_a = PlatformUser.objects.create_user(email="auditor@alpha.test", username="aud_a", password="pw", company=self.comp_a)
        TenantUserRole.objects.create(user=self.auditor_a, role=TenantRole.objects.get(code="LMS_AUDITOR"))

        self.dir_b = PlatformUser.objects.create_user(email="director@beta.test", username="dir_b", password="pw", company=self.comp_b, is_company_admin=True)
        TenantUserRole.objects.create(user=self.dir_b, role=TenantRole.objects.get(code="LMS_COMPANY_ADMIN"))

    def test_01_cross_tenant_denial_and_rbac_matrix(self):
        order_a = LmsOrder.objects.create(
            company=self.comp_a, branch=self.branch_a, customer=self.cust_a,
            origin_location=self.loc_sha, destination_location=self.loc_ham, order_number="LMS-TEN-A1"
        )
        client = APIClient()
        client.force_authenticate(user=self.dir_b)
        self.assertIn(client.get(f"/api/v1/lms/orders/{order_a.id}/").status_code, (403, 404))
        self.assertEqual(client.get("/api/v1/lms/dashboard-summary/").json()["kpis"]["total_orders"], 0)

        # Auditor read-only blocked from creating orders
        client.force_authenticate(user=self.auditor_a)
        resp = client.post("/api/v1/lms/orders/", {"customer": self.cust_a.id}, format="json")
        self.assertEqual(resp.status_code, 403)

        # RBAC Matrix exposes 24 roles & 17 actions
        client.force_authenticate(user=self.dir_a)
        mat = client.get("/api/v1/lms/rbac/matrix/").json()
        self.assertEqual(len(mat["roles_matrix"]), 24)
        self.assertEqual(len(mat["actions_catalog"]), 17)

    def test_02_customer_partner_scope_and_document_permissions(self):
        order_a = LmsOrder.objects.create(
            company=self.comp_a, customer=self.cust_a, origin_location=self.loc_sha,
            destination_location=self.loc_ham, order_number="LMS-DOC-01"
        )
        doc_shared = LmsDocument.objects.create(
            company=self.comp_a, order=order_a, document_number="DOC-CUST-OK",
            document_type="BILL_OF_LADING", shared_with_customer=True
        )
        doc_internal = LmsDocument.objects.create(
            company=self.comp_a, order=order_a, document_number="DOC-INTERNAL-ONLY",
            document_type="COMMERCIAL_INVOICE", shared_with_customer=False
        )
        client = APIClient()
        client.force_authenticate(user=self.cust_user)
        docs_json = client.get("/api/v1/lms/documents/").json()
        rows = docs_json.get("results", docs_json) if isinstance(docs_json, dict) else docs_json
        doc_nums = [r["document_number"] for r in rows]
        self.assertIn(doc_shared.document_number, doc_nums)
        self.assertNotIn(doc_internal.document_number, doc_nums)

    def test_03_credit_high_value_route_customs_pod_and_e2e_orchestration(self):
        # 1. Credit limit & high-value gates block premature VALIDATED
        ord_hv = LmsOrder.objects.create(
            company=self.comp_a, customer=self.cust_a, origin_location=self.loc_sha, destination_location=self.loc_ham,
            order_number="LMS-E2E-100", declared_value_usd=Decimal("150000.00"), is_high_value=True,
            high_value_approved=False, total_weight_kg=Decimal("10000.000"), requires_pod=True, requires_customs_clearance=True
        )
        with self.assertRaises(ValidationError):
            LmsOrchestrationService.transition_order(ord_hv, "VALIDATED", self.dir_a)

        self.cust_a.credit_override_approved = True
        self.cust_a.save()
        with self.assertRaises(ValidationError):
            LmsOrchestrationService.transition_order(ord_hv, "VALIDATED", self.dir_a)

        ord_hv.high_value_approved = True
        ord_hv.save()
        LmsOrchestrationService.transition_order(ord_hv, "VALIDATED", self.dir_a)
        ord_hv.refresh_from_db()
        self.assertTrue(ord_hv.credit_check_passed)

        # 2. Multimodal plan with route change approval gate & GLEC carbon estimate
        plan = LmsOrchestrationService.create_multimodal_plan(ord_hv, [
            {"mode": "OCEAN", "origin_location_id": self.loc_sha.id, "destination_location_id": self.loc_rtm.id, "carrier_id": self.carrier_a.id, "distance_km": Decimal("19000.00")},
            {"mode": "RAIL", "origin_location_id": self.loc_rtm.id, "destination_location_id": self.loc_ham.id, "carrier_id": self.carrier_a.id, "distance_km": Decimal("450.00")},
        ], self.dir_a, requires_approval=True)
        LmsOrchestrationService.transition_order(ord_hv, "PLANNED", self.dir_a)
        with self.assertRaises(ValidationError):
            LmsOrchestrationService.transition_order(ord_hv, "FREIGHT_BOOKED", self.dir_a)
        plan.status = "ACTIVE"
        plan.save()
        LmsOrchestrationService.transition_order(ord_hv, "FREIGHT_BOOKED", self.dir_a)
        co2_rec = LmsSustainabilityRecord.objects.get(order=ord_hv)
        self.assertTrue(co2_rec.is_estimate)
        self.assertGreater(co2_rec.total_co2e_kg, Decimal("0"))

        # 3. Link FMS / TMS / WMS authoritative adapters
        wh = WmsWarehouse.objects.create(company=self.comp_a, code="WH-LMS-1", name="Hamburg WMS", city="Hamburg")
        zn = WmsZone.objects.create(warehouse=wh, code="Z1", name="Dry")
        bn = WmsBin.objects.create(warehouse=wh, zone=zn, bin_code="B1")
        it = WmsItem.objects.create(company=self.comp_a, sku_code="LMS-SKU-1", name="ECU Unit")
        WmsInventoryBalance.objects.create(warehouse=wh, zone=zn, bin=bn, item=it, quantity_on_hand=25, quantity_available=25, stock_status="AVAILABLE")
        wms_res = LmsSourceAdapterService.link_wms_warehouse(ord_hv, sku_code="LMS-SKU-1")
        self.assertEqual(wms_res["atp_available_units"], 25)

        tms_cust = TmsCustomer.objects.create(company=self.comp_a, code="TMS-C1", name="Bosch TMS")
        tms_ship = TmsShipment.objects.create(
            company=self.comp_a, customer=tms_cust, shipment_number="TMS-SHP-100",
            shipper_name="Shanghai Plant", shipper_address="Shanghai",
            consignee_name="Hamburg Plant", consignee_address="Hamburg",
            origin_hub="Rotterdam", destination_hub="Hamburg"
        )
        LmsSourceAdapterService.link_tms_transport(ord_hv, tms_shipment_id=tms_ship.id)
        LmsSourceAdapterService.link_fms_freight(ord_hv)

        # 4. Customs Hold blocks OUT_FOR_DELIVERY -> release unblocks
        LmsOrchestrationService.transition_order(ord_hv, "PICKUP_SCHEDULED", self.dir_a)
        LmsOrchestrationService.transition_order(ord_hv, "IN_TRANSIT", self.dir_a)
        LmsOrchestrationService.transition_order(ord_hv, "ARRIVED", self.dir_a)
        cus = LmsCustomsReference.objects.create(company=self.comp_a, order=ord_hv, declaration_number="CUS-HLD-1", status="HOLD", hold_reason="Inspect")
        with self.assertRaises(ValidationError):
            LmsOrchestrationService.transition_order(ord_hv, "OUT_FOR_DELIVERY", self.dir_a)
        LmsOrchestrationService.release_customs_hold(cus, self.dir_a, "Verified")
        LmsOrchestrationService.transition_order(ord_hv, "OUT_FOR_DELIVERY", self.dir_a)

        # 5. POD rule blocks DELIVERED without POD/override -> authorized override unlocks -> Finance reconcile
        with self.assertRaises(ValidationError):
            LmsOrchestrationService.transition_order(ord_hv, "DELIVERED", self.dir_a)
        LmsOrchestrationService.record_pod_override(ord_hv, None, "Authorized customer verbal waiver + signed CMR pending", self.dir_a)
        LmsOrchestrationService.transition_order(ord_hv, "DELIVERED", self.dir_a)

        # Multi-currency FX reconciliation (EUR -> USD @ 1.10) & Dashboard totals match
        LmsCostAccrual.objects.create(company=self.comp_a, order=ord_hv, entry_type="ACTUAL_COST", amount=Decimal("1000.00"), currency="EUR", fx_rate_snapshot=Decimal("1.100000"))
        LmsCostAccrual.objects.create(company=self.comp_a, order=ord_hv, entry_type="REVENUE_ACCRUAL", amount=Decimal("1500.00"), currency="EUR", fx_rate_snapshot=Decimal("1.100000"))
        fin = LmsOrchestrationService.reconcile_order_finance(ord_hv, self.dir_a)
        self.assertEqual(fin["actual_cost_usd"], 1100.0)
        self.assertEqual(fin["revenue_usd"], 1650.0)
        self.assertEqual(fin["gross_profit_usd"], 550.0)
        LmsOrchestrationService.transition_order(ord_hv, "FINANCE_RECONCILED", self.dir_a)
        LmsOrchestrationService.transition_order(ord_hv, "CLOSED", self.dir_a)
        self.assertGreaterEqual(LmsStatusHistory.objects.filter(order=ord_hv).count(), 8)

    def test_04_duplicate_out_of_order_tracking_and_dlq_replay(self):
        ord_t = LmsOrder.objects.create(
            company=self.comp_a, customer=self.cust_a, origin_location=self.loc_sha, destination_location=self.loc_ham, order_number="LMS-TRK-01"
        )
        now = timezone.now()
        e1, dup1 = LmsOrchestrationService.ingest_tracking_event(self.comp_a, ord_t, "KEY-1", "DEPARTED", 2, "Shanghai", now)
        e1_dup, dup2 = LmsOrchestrationService.ingest_tracking_event(self.comp_a, ord_t, "KEY-1", "DEPARTED", 2, "Shanghai", now)
        self.assertFalse(dup1)
        self.assertTrue(dup2)
        self.assertEqual(e1.id, e1_dup.id)

        # Sequence 1 arriving after Sequence 2 is flagged out-of-order
        e_ooo, _ = LmsOrchestrationService.ingest_tracking_event(self.comp_a, ord_t, "KEY-2", "GATE_IN", 1, "Shanghai", now - timedelta(hours=4))
        self.assertTrue(e_ooo.is_out_of_order)

        # Integration retry -> DLQ -> replay
        evt = LmsIntegrationEvent.objects.create(
            company=self.comp_a, order=ord_t, event_id="EVT-DLQ-99", event_type="SYNC", correlation_id="C99",
            idempotency_key="ID-99", payload={}, status="RETRYING", retry_count=2, max_retries=3
        )
        evt = LmsOrchestrationService.process_outbox_dlq_or_replay(evt, "simulate_fail", self.dir_a)
        self.assertEqual(evt.status, "DEAD_LETTER")
        evt = LmsOrchestrationService.process_outbox_dlq_or_replay(evt, "replay", self.dir_a)
        self.assertEqual(evt.status, "DELIVERED")

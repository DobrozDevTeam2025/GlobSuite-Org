from datetime import timedelta
from decimal import Decimal
from django.test import TestCase
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from apps.companies.models import Company, CompanyType
from apps.accounts.models import PlatformUser
from apps.tms.tms_models import TmsCustomer, TmsShipment
from apps.fms.fms_models import (
    FmsDepot, FmsVehicleCategory, FmsVehicle, FmsDriver,
    FmsComplianceDoc, FmsWorkOrder, FmsIncident, FmsGeofence,
    FmsRoleScope, FmsIntegrationMessage,
)
from apps.fms.fms_services import FmsFleetExecutionService
from apps.fms.fms_enterprise_services import FmsEnterpriseDispatchService


class GlobSuiteFmsEnterpriseTestSuite(TestCase):
    def setUp(self):
        ct, _ = CompanyType.objects.get_or_create(code='end_customer', defaults={'name': 'End Customer'})
        self.comp_a = Company.objects.create(
            name="Alpha Fleet Logistics", company_type=ct, registration_number="FMS-A-1",
            business_email="fms-a@test.example", phone_number="+49111222", country="Germany", status="active"
        )
        self.comp_b = Company.objects.create(
            name="Beta Carriers Ltd", company_type=ct, registration_number="FMS-B-1",
            business_email="fms-b@test.example", phone_number="+44111222", country="UK", status="active"
        )

        self.depot_a = FmsDepot.objects.create(
            company=self.comp_a, code="DEP-HAM-1", name="Hamburg Hub",
            address="Hafenstr 1", city="Hamburg", postal_code="20457"
        )
        self.depot_b = FmsDepot.objects.create(
            company=self.comp_b, code="DEP-LON-1", name="London Hub",
            address="Dock Rd 2", city="London", postal_code="E16"
        )
        self.cat = FmsVehicleCategory.objects.create(code="HEAVY_40T", name="40T Heavy Tractor")

        self.veh_1 = FmsVehicle.objects.create(
            company=self.comp_a, depot=self.depot_a, category=self.cat,
            fleet_number="FL-A01", vin="VINA0001", plate_number="HH-FL-101",
            make="MAN", model="TGX", status="AVAILABLE"
        )
        self.veh_2 = FmsVehicle.objects.create(
            company=self.comp_a, depot=self.depot_a, category=self.cat,
            fleet_number="FL-A02", vin="VINA0002", plate_number="HH-FL-102",
            make="Volvo", model="FH16", status="AVAILABLE"
        )
        self.veh_b = FmsVehicle.objects.create(
            company=self.comp_b, depot=self.depot_b, category=self.cat,
            fleet_number="FL-B01", vin="VINB0001", plate_number="LN-FL-901",
            make="DAF", model="XF", status="AVAILABLE"
        )

        today = timezone.now().date()
        self.drv_1 = FmsDriver.objects.create(
            company=self.comp_a, home_depot=self.depot_a, driver_code="DRV-A01",
            full_name="Hans Mueller", phone_number="+491700001",
            licence_number="LIC-DE-101", licence_expiry_date=today + timedelta(days=365), duty_status="OFF_DUTY"
        )
        self.drv_expired = FmsDriver.objects.create(
            company=self.comp_a, home_depot=self.depot_a, driver_code="DRV-A02",
            full_name="Expired Licence Driver", phone_number="+491700002",
            licence_number="LIC-DE-102", licence_expiry_date=today - timedelta(days=10), duty_status="OFF_DUTY"
        )
        self.drv_other = FmsDriver.objects.create(
            company=self.comp_a, home_depot=self.depot_a, driver_code="DRV-A03",
            full_name="Backup Driver", phone_number="+491700003",
            licence_number="LIC-DE-103", licence_expiry_date=today + timedelta(days=200), duty_status="OFF_DUTY"
        )

        self.mgr_a = PlatformUser.objects.create_user(email="mgr@fms-a.test", username="fms_mgr_a", password="pw", company=self.comp_a, is_company_admin=True)
        FmsRoleScope.objects.create(company=self.comp_a, user=self.mgr_a, role_code="COMPANY_ADMIN")

        self.driver_user = PlatformUser.objects.create_user(email="hans@fms-a.test", username="fms_drv_a", password="pw", company=self.comp_a)
        FmsRoleScope.objects.create(company=self.comp_a, user=self.driver_user, role_code="COMMERCIAL_DRIVER", driver=self.drv_1)

        self.auditor_a = PlatformUser.objects.create_user(email="aud@fms-a.test", username="fms_aud_a", password="pw", company=self.comp_a)
        FmsRoleScope.objects.create(company=self.comp_a, user=self.auditor_a, role_code="FMS_AUDITOR_READONLY")

        self.mgr_b = PlatformUser.objects.create_user(email="mgr@fms-b.test", username="fms_mgr_b", password="pw", company=self.comp_b, is_company_admin=True)
        FmsRoleScope.objects.create(company=self.comp_b, user=self.mgr_b, role_code="COMPANY_ADMIN")

    def test_01_cross_tenant_idor_driver_abac_isolation_and_rbac_matrix(self):
        self.veh_1.assigned_driver = self.drv_1
        self.veh_1.save()
        self.veh_2.assigned_driver = self.drv_other
        self.veh_2.save()

        client = APIClient()
        # Beta manager denied Alpha vehicle
        client.force_authenticate(user=self.mgr_b)
        self.assertIn(client.get(f"/api/v1/fms/vehicles/{self.veh_1.id}/").status_code, (403, 404))

        # Commercial Driver strictly isolated to own assigned vehicle only
        client.force_authenticate(user=self.driver_user)
        resp = client.get("/api/v1/fms/vehicles/").json()
        rows = resp.get("results", resp) if isinstance(resp, dict) else resp
        fleets = [r["fleet_number"] for r in rows]
        self.assertIn("FL-A01", fleets)
        self.assertNotIn("FL-A02", fleets)

        # Read-only Auditor blocked from creating vehicle
        client.force_authenticate(user=self.auditor_a)
        self.assertEqual(client.post("/api/v1/fms/vehicles/", {"fleet_number": "HACK"}, format="json").status_code, 403)

        # RBAC Matrix exposes all roles cleanly
        client.force_authenticate(user=self.mgr_a)
        mat = client.get("/api/v1/fms/rbac/matrix/").json()
        self.assertGreaterEqual(len(mat["roles_matrix"]), 24)

    def test_02_eligibility_overlap_grounded_compliance_and_tms_trip_bridge(self):
        today = timezone.now().date()
        # 1. Expired driver licence blocked
        with self.assertRaises(ValidationError):
            FmsFleetExecutionService.assign_vehicle_and_driver(self.veh_1.id, self.drv_expired.id)

        # 2. Expired compliance document blocks vehicle assignment
        doc = FmsComplianceDoc.objects.create(
            document_code="DOC-EXP-1", vehicle=self.veh_2, document_type="TUV Roadworthiness",
            document_number="TUV-99", issue_date=today - timedelta(days=400),
            expiry_date=today - timedelta(days=5), status="EXPIRED"
        )
        with self.assertRaises(ValidationError):
            FmsFleetExecutionService.assign_vehicle_and_driver(self.veh_2.id, self.drv_other.id)
        doc.status = "VALID"
        doc.expiry_date = today + timedelta(days=200)
        doc.save()

        # 3. Assign vehicle 1 + driver 1 via authoritative TMS shipment bridge -> overlapping second assign blocked!
        tms_cust = TmsCustomer.objects.create(company=self.comp_a, code="TMS-F1", name="Test Cust")
        tms_ship = TmsShipment.objects.create(
            company=self.comp_a, customer=tms_cust, shipment_number="TMS-FMS-99",
            shipper_name="Hamburg", shipper_address="Hafen",
            consignee_name="Rotterdam", consignee_address="Europort",
            origin_hub="Hamburg", destination_hub="Rotterdam"
        )
        trip_ref, assignment = FmsEnterpriseDispatchService.assign_tms_trip(
            self.comp_a, self.veh_1.id, self.drv_1.id, tms_shipment_id=tms_ship.id, actor=self.mgr_a
        )
        self.assertEqual(trip_ref.tms_shipment_id, tms_ship.id)

        # Overlap on already ASSIGNED vehicle 1 with backup driver must fail!
        with self.assertRaises(ValidationError):
            FmsFleetExecutionService.assign_vehicle_and_driver(self.veh_1.id, self.drv_other.id)
        # Overlap on already ON_DUTY/ACTIVE driver 1 with free vehicle 2 must fail!
        with self.assertRaises(ValidationError):
            FmsFleetExecutionService.assign_vehicle_and_driver(self.veh_2.id, self.drv_1.id)

    def test_03_inspection_grounding_maintenance_release_fuel_anomaly_claim_and_dlq(self):
        # 1. Pre-trip failed inspection -> safety grounded -> maintenance WO release restores AVAILABLE
        FmsFleetExecutionService.submit_inspection(
            self.veh_1.id, self.drv_1.id, "PRE_TRIP", 50000, "FAILED_GROUNDED", "Brake caliper leak",
            defects_data=[{"defect_title": "Brake Leak", "component_area": "BRAKES", "severity": "SAFETY_CRITICAL_GROUND"}]
        )
        self.veh_1.refresh_from_db()
        self.assertTrue(self.veh_1.is_grounded)
        self.assertEqual(self.veh_1.status, "GROUNDED")

        wo = FmsWorkOrder.objects.create(order_number="WO-FMS-1", vehicle=self.veh_1, depot=self.depot_a, description="Replace brake caliper")
        FmsFleetExecutionService.release_from_maintenance(wo.id, approver_name="Master Tech")
        self.veh_1.refresh_from_db()
        self.assertFalse(self.veh_1.is_grounded)
        self.assertEqual(self.veh_1.status, "AVAILABLE")

        # 2. Fuel anomaly routes for investigation cleanly (odometer jumped 200km using 150L = 75 L/100km > 45 L threshold)
        txn = FmsFleetExecutionService.record_fuel_transaction(self.veh_1.id, self.drv_1.id, "CARD-101", "Shell A7", 150, 1.85, 45200)
        self.assertTrue(txn.is_anomaly)

        # 3. Incident -> Insurance Claim escalation + DLQ outbox replay
        inc = FmsIncident.objects.create(
            incident_number="INC-FMS-9", vehicle=self.veh_1, driver=self.drv_1,
            location="Autobahn A1", incident_date=timezone.now(), description="Mirror collision"
        )
        claim = FmsEnterpriseDispatchService.escalate_incident_to_claim(inc, Decimal("1800.00"), actor=self.mgr_a)
        self.assertEqual(claim.claimed_amount, Decimal("1800.00"))

        msg = FmsIntegrationMessage.objects.create(
            company=self.comp_a, message_id="FMSG-T-DLQ", event_type="WorkOrderCompleted",
            correlation_id="C1", idempotency_key="F-DLQ-1", status="RETRYING", retry_count=2, max_retries=3
        )
        msg = FmsEnterpriseDispatchService.process_dlq_or_replay(msg, "simulate_fail", self.mgr_a)
        self.assertEqual(msg.status, "DEAD_LETTER")
        msg = FmsEnterpriseDispatchService.process_dlq_or_replay(msg, "replay", self.mgr_a)
        self.assertEqual(msg.status, "DELIVERED")

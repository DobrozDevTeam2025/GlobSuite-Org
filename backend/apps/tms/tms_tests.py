"""
GlobSuite International Multimodal TMS — Automated Verification Suite
Tests multi-leg sequencing, connection window validation, DG constraints, mode comparison,
document release locks & holds, handovers, controlled financial reversals, RBAC & tenant isolation.
"""
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.companies.models import Company, CompanyType
from apps.roles.models import TenantRole, TenantUserRole
from apps.tms.tms_models import (
    TmsCargoItem,
    TmsCarrier,
    TmsCustomer,
    TmsCustomsDeclaration,
    TmsLegCharge,
    TmsLocation,
    TmsRateAgreement,
    TmsShipment,
    TmsShipmentLeg,
    TmsTransportDocument,
)

User = get_user_model()


class TmsMultimodalEnterpriseTestSuite(TestCase):
    def setUp(self):
        self.now = timezone.now()
        self.cust_type, _ = CompanyType.objects.get_or_create(
            code='end_customer', defaults={'name': 'End Customer', 'can_distribute': False}
        )
        self.company_a = Company.objects.create(
            company_type=self.cust_type, name='Alpha Multimodal Ltd', registration_number='TMS-A-1',
            business_email='ops@alpha-tms.test', phone_number='+10001001', country='Netherlands', status='active'
        )
        self.company_b = Company.objects.create(
            company_type=self.cust_type, name='Beta Forwarding SA', registration_number='TMS-B-1',
            business_email='ops@beta-tms.test', phone_number='+10001002', country='Germany', status='active'
        )

        self.admin_a = User.objects.create_user(
            email='admin@alpha-tms.test', username='tms_admin_a', password='Password!2026',
            company=self.company_a, is_company_admin=True, company_role='COMPANY_ADMIN'
        )
        self.auditor_a = User.objects.create_user(
            email='auditor@alpha-tms.test', username='tms_auditor_a', password='Password!2026',
            company=self.company_a
        )
        self.admin_b = User.objects.create_user(
            email='admin@beta-tms.test', username='tms_admin_b', password='Password!2026',
            company=self.company_b, is_company_admin=True, company_role='COMPANY_ADMIN'
        )

        aud_role, _ = TenantRole.objects.get_or_create(
            code='AUDITOR', defaults={'name': 'Auditor', 'description': 'Read-only auditor', 'is_system': True}
        )
        TenantUserRole.objects.create(user=self.auditor_a, role=aud_role)

        self.customer_a = TmsCustomer.objects.create(
            company=self.company_a, code='CUST-A1', name='Global Electronics BV', currency='USD'
        )
        self.carrier_a = TmsCarrier.objects.create(
            company=self.company_a, code='CAR-OCN-1', name='Maersk Line', carrier_type='OCEAN_LINER'
        )
        self.loc_sha = TmsLocation.objects.create(
            company=self.company_a, code='CNSHA', name='Shanghai Port', location_type='PORT', country='China', city='Shanghai'
        )
        self.loc_rtm = TmsLocation.objects.create(
            company=self.company_a, code='NLRTM', name='Rotterdam Maasvlakte', location_type='PORT', country='Netherlands', city='Rotterdam'
        )
        TmsRateAgreement.objects.create(
            company=self.company_a, agreement_code='RATE-OCN-01', carrier=self.carrier_a,
            transport_mode='OCEAN', origin_code='CNSHA', destination_code='NLRTM',
            buy_rate=Decimal('2200.00'), sell_rate=Decimal('3100.00'), transit_days=22
        )

        self.shipment_a = TmsShipment.objects.create(
            company=self.company_a, customer=self.customer_a, shipment_number='GS-MM-001',
            transport_mode='MULTIMODAL', shipper_name='Shenzhen Factory', shipper_address='Dock 4',
            consignee_name='Global Electronics BV', consignee_address='Rotterdam Hub 9',
            origin_hub='CNSHA', origin_country='China', destination_hub='NLRTM', destination_country='Netherlands',
            gross_weight_kg=Decimal('12000.00'), chargeable_weight_kg=Decimal('12000.00'),
        )
        self.client = APIClient()

    def test_01_tenant_isolation_and_rbac_enforcement(self):
        # Cross-tenant isolation
        self.client.force_authenticate(user=self.admin_b)
        res = self.client.get(f'/api/v1/tms/shipments/{self.shipment_a.id}/')
        self.assertIn(res.status_code, (403, 404))

        # Auditor read-only RBAC
        self.client.force_authenticate(user=self.auditor_a)
        read_res = self.client.get('/api/v1/tms/shipments/')
        self.assertEqual(read_res.status_code, 200)
        write_res = self.client.post('/api/v1/tms/locations/', {
            'code': 'DEHAM', 'name': 'Hamburg', 'location_type': 'PORT', 'country': 'Germany', 'city': 'Hamburg'
        }, format='json')
        self.assertEqual(write_res.status_code, 403)

    def test_02_multimodal_leg_sequencing_validation_and_mode_comparison(self):
        self.client.force_authenticate(user=self.admin_a)

        # Mode comparison across all 6 modes
        comp = self.client.post('/api/v1/tms/shipments/compare_modes/', {
            'origin': 'CNSHA', 'destination': 'NLRTM', 'weight_kg': 12000, 'distance_km': 19500
        }, format='json')
        self.assertEqual(comp.status_code, 200)
        modes = [o['mode'] for o in comp.data['options']]
        self.assertEqual(set(modes), {'OCEAN', 'AIR', 'ROAD', 'RAIL', 'BARGE', 'COURIER'})

        # Connection window conflict rejected (Leg 2 ETD before Leg 1 ETA)
        bad_legs = self.client.post(f'/api/v1/tms/shipments/{self.shipment_a.id}/plan_multimodal_legs/', {
            'legs': [
                {
                    'leg_sequence': 1, 'leg_type': 'MAIN_LINEHAUL', 'transport_mode': 'OCEAN',
                    'origin_location': 'CNSHA', 'destination_location': 'NLRTM',
                    'scheduled_etd': (self.now + timedelta(days=1)).isoformat(),
                    'scheduled_eta': (self.now + timedelta(days=15)).isoformat(),
                },
                {
                    'leg_sequence': 2, 'leg_type': 'LAST_MILE', 'transport_mode': 'BARGE',
                    'origin_location': 'NLRTM', 'destination_location': 'Duisburg',
                    'scheduled_etd': (self.now + timedelta(days=10)).isoformat(),
                    'scheduled_eta': (self.now + timedelta(days=12)).isoformat(),
                },
            ]
        }, format='json')
        self.assertEqual(bad_legs.status_code, 400)

        # DG cargo cannot route on COURIER
        TmsCargoItem.objects.create(
            shipment=self.shipment_a, handling_unit_no='CONT-01', description='Lithium Batteries',
            is_dangerous_goods=True, dg_un_number='UN3480', dg_class='9'
        )
        dg_bad = self.client.post(f'/api/v1/tms/shipments/{self.shipment_a.id}/plan_multimodal_legs/', {
            'legs': [{
                'leg_sequence': 1, 'leg_type': 'LAST_MILE', 'transport_mode': 'COURIER',
                'origin_location': 'NLRTM', 'destination_location': 'Amsterdam',
            }]
        }, format='json')
        self.assertEqual(dg_bad.status_code, 400)

        # Valid 3-leg multimodal route (Road -> Ocean -> Rail)
        good = self.client.post(f'/api/v1/tms/shipments/{self.shipment_a.id}/plan_multimodal_legs/', {
            'legs': [
                {
                    'leg_sequence': 1, 'leg_type': 'PICKUP_HAUL', 'transport_mode': 'ROAD',
                    'origin_location': 'Suzhou', 'destination_location': 'CNSHA',
                    'provider_booking_ref': 'RD-101', 'buy_cost': '250.00', 'sell_rate': '400.00',
                    'scheduled_etd': (self.now + timedelta(days=1)).isoformat(),
                    'scheduled_eta': (self.now + timedelta(days=2)).isoformat(),
                },
                {
                    'leg_sequence': 2, 'leg_type': 'MAIN_LINEHAUL', 'transport_mode': 'OCEAN',
                    'origin_location': 'CNSHA', 'destination_location': 'NLRTM',
                    'provider_booking_ref': 'OCN-202', 'buy_cost': '2200.00', 'sell_rate': '3100.00',
                    'scheduled_etd': (self.now + timedelta(days=3)).isoformat(),
                    'scheduled_eta': (self.now + timedelta(days=21)).isoformat(),
                },
                {
                    'leg_sequence': 3, 'leg_type': 'LAST_MILE', 'transport_mode': 'RAIL',
                    'origin_location': 'NLRTM', 'destination_location': 'Duisburg Terminal',
                    'provider_booking_ref': 'RL-303', 'buy_cost': '450.00', 'sell_rate': '700.00',
                    'scheduled_etd': (self.now + timedelta(days=22)).isoformat(),
                    'scheduled_eta': (self.now + timedelta(days=23)).isoformat(),
                },
            ]
        }, format='json')
        self.assertEqual(good.status_code, 200)
        self.assertEqual(good.data['planned_legs'], 3)
        self.assertEqual(TmsLegCharge.objects.filter(shipment=self.shipment_a).count(), 3)

        # Capacity booking on Ocean leg creates simulated integration event
        ocean_leg = TmsShipmentLeg.objects.get(shipment=self.shipment_a, leg_sequence=2)
        bk = self.client.post(f'/api/v1/tms/legs/{ocean_leg.id}/book_capacity/', {
            'capacity_status': 'CONFIRMED', 'mode_details': {'vessel': 'MSC Oscar', 'voyage': 'V441'}
        }, format='json')
        self.assertEqual(bk.status_code, 200)
        self.assertEqual(bk.data['status'], 'BOOKED')

    def test_03_document_holds_controlled_amendment_handover_and_charge_reversal(self):
        self.client.force_authenticate(user=self.admin_a)

        doc = TmsTransportDocument.objects.create(
            company=self.company_a, shipment=self.shipment_a, doc_type='HBL',
            document_number='HBL-GS-001', hold_reason='PAYMENT_HOLD'
        )
        # Cannot release while PAYMENT_HOLD is active
        rel_fail = self.client.post(f'/api/v1/tms/documents/{doc.id}/release/', {}, format='json')
        self.assertEqual(rel_fail.status_code, 400)

        # Clear hold & customs clearance check -> release succeeds
        self.client.post(f'/api/v1/tms/documents/{doc.id}/release_hold/', {}, format='json')
        rel_ok = self.client.post(f'/api/v1/tms/documents/{doc.id}/release/', {}, format='json')
        self.assertEqual(rel_ok.status_code, 200)
        self.assertTrue(rel_ok.data['is_released'])

        # Hard delete on released document blocked; controlled amendment creates v2
        del_fail = self.client.delete(f'/api/v1/tms/documents/{doc.id}/')
        self.assertEqual(del_fail.status_code, 400)
        amend = self.client.post(f'/api/v1/tms/documents/{doc.id}/amend_version/', {'amendment_notes': 'Consignee address correction'}, format='json')
        self.assertEqual(amend.status_code, 201)
        self.assertEqual(amend.data['version'], 2)

        # Handover updates custody_party
        ho = self.client.post(f'/api/v1/tms/shipments/{self.shipment_a.id}/record_handover/', {
            'handover_type': 'CFS_GATE_IN', 'location_name': 'Rotterdam CFS 2',
            'from_party': 'Maersk Line', 'to_party': 'EuroCFS Terminal', 'tally_packages': 20
        }, format='json')
        self.assertEqual(ho.status_code, 201)
        self.shipment_a.refresh_from_db()
        self.assertEqual(self.shipment_a.custody_party, 'EuroCFS Terminal')

        # Charge hard delete blocked; controlled reversal creates offsetting entry
        ch = TmsLegCharge.objects.create(
            company=self.company_a, shipment=self.shipment_a, charge_type='TERMINAL',
            description='THC Origin', buy_amount=Decimal('150.00'), sell_amount=Decimal('220.00')
        )
        self.assertEqual(self.client.delete(f'/api/v1/tms/leg-charges/{ch.id}/').status_code, 400)
        rev = self.client.post(f'/api/v1/tms/leg-charges/{ch.id}/reverse/', {}, format='json')
        self.assertEqual(rev.status_code, 201)
        self.assertEqual(Decimal(rev.data['sell_amount']), Decimal('-220.00'))

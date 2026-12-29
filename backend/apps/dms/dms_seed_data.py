import os
import sys
from pathlib import Path

# Add backend directory to sys.path
BASE_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(BASE_DIR))

import django
from decimal import Decimal
from django.utils import timezone
from datetime import timedelta

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.companies.models import Company
from apps.roles.models import TenantRole
from apps.dms.dms_models import (
    DmsHub, DmsDeliveryZone, DmsServiceCatalogue, DmsDeliverySlot,
    DmsDriver, DmsCarrierPartner, DmsRouteWave, DmsDeliveryJob,
    DmsDeliveryStop, DmsDeliveryPackage, DmsManifest, DmsTrackingEvent,
    DmsPodRecord, DmsDeliveryAttempt, DmsExceptionCase, DmsReturn,
    DmsCodCollection, DmsCharge,
    DmsPudoLocker, DmsRtiAsset, DmsIotTelemetry, DmsHazmatDeclaration,
    DmsEldLog, DmsCarbonLedger, DmsIntakeItem, DmsHubScanEvent,
    DmsClaim, DmsMarketplaceBid, DmsIntegrationEndpoint, DmsAuditLog
)


def seed_dms_roles():
    print("--- Seeding 22 Enterprise DMS Personas & Roles ---")
    roles_spec = [
        ('PLATFORM_SUPER_ADMIN', 'Platform Super Admin', 'Platform provisioning, tenant setup, health and global control.'),
        ('COMPANY_ADMIN', 'Company Admin', 'Company, legal entities, depots, hubs, policy and integrations.'),
        ('GLOBAL_DELIVERY_ADMIN', 'Global Delivery Administrator', 'Global delivery configuration, service levels and cross-country visibility.'),
        ('DELIVERY_OPS_DIRECTOR', 'Delivery Operations Director', 'Network performance, capacity, SLA, cost and customer escalations.'),
        ('DELIVERY_MANAGER', 'Delivery Manager', 'Delivery queues, assignment, exceptions, SLA and operational approvals.'),
        ('REGIONAL_MANAGER', 'Regional Manager', 'Regional hubs, zones, capacity, carrier and delivery performance.'),
        ('HUB_DEPOT_MANAGER', 'Hub / Depot Manager', 'Inbound/outbound staging, dispatch waves, dock operations and handover.'),
        ('DELIVERY_PLANNER', 'Delivery Planner', 'Delivery job planning, route/stop sequencing coordination and appointments.'),
        ('DISPATCHER', 'Dispatcher', 'Assign delivery jobs to eligible drivers/vehicles/carriers, release dispatch and monitor execution.'),
        ('LAST_MILE_SUPERVISOR', 'Last-Mile Supervisor', 'Driver workload, route progress, failed attempts, cash reconciliation and field escalations.'),
        ('DRIVER_DELIVERY_AGENT', 'Driver / Delivery Agent', 'Assigned stops, navigation, scan events, delivery evidence, failed attempts and returns via mobile app.'),
        ('CARRIER_3PL_MANAGER', 'Carrier / 3PL Manager', 'Manage carrier allocation, service performance, rates and partner integration.'),
        ('CARRIER_PARTNER_USER', 'Carrier / Partner User', 'View and update only assigned delivery jobs, milestones, POD and exception details.'),
        ('CUSTOMER_SERVICE_EXEC', 'Customer Service Executive', 'Customer tracking enquiries, delivery reschedule, complaints and communication.'),
        ('CUSTOMER_PORTAL_USER', 'Customer Portal User', 'Track own authorised orders, choose eligible delivery slots and view POD.'),
        ('WAREHOUSE_HANDOVER_USER', 'Warehouse Handover User', 'Verify consignment, scan loading, record custody handover and dispatch readiness.'),
        ('COD_OFFICER', 'Cash-on-Delivery Officer', 'COD collection status, remittance, reconciliation, discrepancy and deposit evidence.'),
        ('RETURNS_OFFICER', 'Returns / Reverse Logistics Officer', 'Return authorisation, pickup, reverse movement, inspection and disposition coordination.'),
        ('FINANCE_BILLING_USER', 'Finance / Billing User', 'Delivery charges, surcharges, COD, failed attempt charges and invoice hand-off.'),
        ('COMPLIANCE_SAFETY_OFFICER', 'Compliance / Safety Officer', 'Restricted delivery checks, dangerous goods controls, evidence policies and safety compliance.'),
        ('AUDITOR_READONLY', 'Auditor / Read-only User', 'Read-only access to approved delivery records, evidence, reports and audit logs.'),
        ('INTEGRATION_SERVICE', 'Integration Service Account', 'Scoped machine-to-machine APIs and webhooks.')
    ]

    for code, name, desc in roles_spec:
        role, created = TenantRole.objects.get_or_create(
            code=code,
            company=None,
            defaults={'name': name, 'description': desc, 'is_system': True}
        )
        if not created and role.name != name:
            role.name = name
            role.description = desc
            role.save()
    print("✓ All 22 DMS roles registered in tenant_roles.")


def seed_dms_data():
    print("--- Seeding Complete DMS Operational & Master Data ---")
    company = Company.objects.first()
    if not company:
        company = Company.objects.create(name="GlobSuite Logistics International", code="GS-INTL")

    # 1. Hubs
    hub_fra, _ = DmsHub.objects.get_or_create(
        code="HUB-FRA-01",
        defaults={
            'company': company,
            'name': 'Frankfurt Cargo Hub & Metro Last-Mile Depot',
            'hub_type': 'AIR_GATEWAY',
            'address': 'CargoCity Sued, Gebaeude 554',
            'city': 'Frankfurt am Main',
            'country': 'Germany',
            'postal_code': '60549',
            'latitude': Decimal('50.0379'),
            'longitude': Decimal('8.5622'),
            'daily_capacity_parcels': 12000,
            'is_active': True
        }
    )

    hub_rtm, _ = DmsHub.objects.get_or_create(
        code="HUB-RTM-02",
        defaults={
            'company': company,
            'name': 'Rotterdam Gateway Depot & Cross-Dock',
            'hub_type': 'PORT_DEPOT',
            'address': 'Maasvlakte Boulevard 400',
            'city': 'Rotterdam',
            'country': 'Netherlands',
            'postal_code': '3199 LZ',
            'latitude': Decimal('51.9540'),
            'longitude': Decimal('4.0320'),
            'daily_capacity_parcels': 8500,
            'is_active': True
        }
    )

    # 2. Zones
    DmsDeliveryZone.objects.get_or_create(
        hub=hub_fra,
        zone_code="ZONE-FRA-METRO",
        defaults={
            'name': 'Frankfurt City Center & Westend Metro',
            'postal_prefixes': '60311,60313,60325,60329',
            'service_speed': 'SAME_DAY_METRO',
            'is_active': True
        }
    )

    DmsDeliveryZone.objects.get_or_create(
        hub=hub_fra,
        zone_code="ZONE-FRA-NORTH",
        defaults={
            'name': 'Frankfurt North & Taunus Corridor',
            'postal_prefixes': '60431,60439,61348,61350',
            'service_speed': 'NEXT_DAY_STANDARD',
            'is_active': True
        }
    )

    # 3. Services
    srv_std, _ = DmsServiceCatalogue.objects.get_or_create(
        code="STD-PARCEL",
        defaults={
            'name': 'Standard Next-Day Parcel Delivery',
            'sla_target_hours': 24,
            'requires_signature': True,
            'requires_photo_pod': True,
            'is_active': True
        }
    )

    srv_cold, _ = DmsServiceCatalogue.objects.get_or_create(
        code="COLD-PHARMA",
        defaults={
            'name': 'Cold Chain GDP Pharma Delivery (2°C to 8°C)',
            'sla_target_hours': 12,
            'requires_signature': True,
            'requires_photo_pod': True,
            'requires_otp': True,
            'is_cold_chain': True,
            'is_active': True
        }
    )

    srv_cod, _ = DmsServiceCatalogue.objects.get_or_create(
        code="COD-EXPRESS",
        defaults={
            'name': 'Cash-on-Delivery E-Commerce Express',
            'sla_target_hours': 24,
            'requires_signature': True,
            'requires_photo_pod': True,
            'is_active': True
        }
    )

    # 4. Slots
    DmsDeliverySlot.objects.get_or_create(
        hub=hub_fra,
        slot_name="Morning Express (08:00 - 12:00)",
        defaults={
            'start_time': '08:00:00',
            'end_time': '12:00:00',
            'max_stops': 35,
            'is_active': True
        }
    )
    DmsDeliverySlot.objects.get_or_create(
        hub=hub_fra,
        slot_name="Afternoon Slot (13:00 - 17:00)",
        defaults={
            'start_time': '13:00:00',
            'end_time': '17:00:00',
            'max_stops': 40,
            'is_active': True
        }
    )

    # 5. Drivers
    driver_1, _ = DmsDriver.objects.get_or_create(
        driver_code="DRV-801",
        defaults={
            'hub': hub_fra,
            'name': 'Stefan Becker',
            'phone': '+49 171 892019',
            'license_type': 'Class B Commercial',
            'vehicle_type': 'ELECTRIC_VAN',
            'current_lat': Decimal('50.1109'),
            'current_lng': Decimal('8.6821'),
            'status': 'OUT_ON_DELIVERY',
            'is_active': True
        }
    )

    driver_2, _ = DmsDriver.objects.get_or_create(
        driver_code="DRV-802",
        defaults={
            'hub': hub_fra,
            'name': 'Marco Rossi',
            'phone': '+49 172 449102',
            'license_type': 'Class C1 Heavy Van',
            'vehicle_type': 'TEMPERATURE_CONTROLLED_VAN',
            'current_lat': Decimal('50.1180'),
            'current_lng': Decimal('8.6920'),
            'status': 'AVAILABLE',
            'is_active': True
        }
    )

    # 6. Carriers
    carrier_1, _ = DmsCarrierPartner.objects.get_or_create(
        code="CAR-DHL",
        defaults={
            'name': 'DHL Express Global Logistics',
            'contact_email': 'dispatch.fra@dhl.com',
            'service_coverage': 'Pan-European & DACH',
            'sla_target_pct': Decimal('98.80'),
            'rating_score': Decimal('4.90'),
            'is_active': True
        }
    )

    # 7. Route Wave & Manifest
    wave_1, _ = DmsRouteWave.objects.get_or_create(
        wave_number="WAVE-FRA-M01",
        defaults={
            'hub': hub_fra,
            'wave_date': timezone.now().date(),
            'shift': 'Morning Metro Wave',
            'driver': driver_1,
            'total_stops': 4,
            'total_packages': 6,
            'planned_distance_km': Decimal('38.50'),
            'status': 'DISPATCHED'
        }
    )

    DmsManifest.objects.get_or_create(
        wave=wave_1,
        defaults={
            'manifest_number': 'MAN-WAVE-FRA-M01',
            'vehicle_plate': 'F-GS-8821',
            'driver_name': driver_1.name,
            'security_seal_number': 'SEAL-DMS-88190',
            'departure_checklist_verified': True,
            'total_packages_manifested': 6,
            'dispatched_at': timezone.now() - timedelta(hours=2)
        }
    )

    now = timezone.now()

    # 8. Delivery Jobs
    # Job 1: Cold Chain Pharma (Delivered with verified ePOD)
    job_1, _ = DmsDeliveryJob.objects.get_or_create(
        job_number="DEL-2026-0091",
        defaults={
            'company': company,
            'hub': hub_fra,
            'source_system': 'GlobSuite OMS',
            'order_reference': 'PO-BAYER-89102',
            'customer_name': 'Bayer Healthcare AG',
            'consignee_name': 'St. Katharinen Hospital Apotheke',
            'recipient_phone': '+49 69 46030',
            'recipient_email': 'apotheke@sankt-katharinen-ffm.de',
            'delivery_address': 'Seckbacher Landstrasse 65',
            'city': 'Frankfurt am Main',
            'postal_code': '60389',
            'country': 'Germany',
            'latitude': Decimal('50.1341'),
            'longitude': Decimal('8.7120'),
            'service': srv_cold,
            'promised_window_start': now - timedelta(hours=3),
            'promised_window_end': now - timedelta(hours=1),
            'route_wave': wave_1,
            'assigned_driver': driver_1,
            'declared_value': Decimal('14500.00'),
            'is_cod': False,
            'special_instructions': 'Verify temperature logger before signature. Unload in Pharma Airlock Bay 2.',
            'priority': 'CRITICAL',
            'status': 'DELIVERED'
        }
    )

    DmsDeliveryPackage.objects.get_or_create(
        package_barcode="PKG-BAYER-0091-1",
        defaults={
            'job': job_1,
            'package_type': 'TOTE',
            'weight_kg': Decimal('8.40'),
            'dimensions_cm': '40x30x25',
            'is_damaged': False,
            'status': 'DELIVERED'
        }
    )

    DmsPodRecord.objects.get_or_create(
        job=job_1,
        defaults={
            'pod_number': 'POD-DEL-2026-0091',
            'recipient_name': 'Dr. Elena Fischer',
            'relationship': 'CONCIERGE_RECEPTION',
            'signature_svg_data': '<svg viewBox="0 0 100 40"><path d="M10 20 Q 30 5, 50 20 T 90 20" fill="none" stroke="#2563EB" stroke-width="3"/></svg>',
            'photo_evidence_url': 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=80',
            'otp_code_verified': True,
            'gps_latitude': Decimal('50.1341'),
            'gps_longitude': Decimal('8.7120'),
            'gps_accuracy_meters': Decimal('3.20'),
            'verification_status': 'VERIFIED',
            'captured_at': now - timedelta(hours=1, minutes=15)
        }
    )

    # Job 2: Out For Delivery
    job_2, _ = DmsDeliveryJob.objects.get_or_create(
        job_number="DEL-2026-0092",
        defaults={
            'company': company,
            'hub': hub_fra,
            'source_system': 'GlobSuite WMS',
            'order_reference': 'SO-SIEMENS-44019',
            'customer_name': 'Siemens Industrial Automation',
            'consignee_name': 'Continental Teves AG & Co. oHG',
            'recipient_phone': '+49 69 76031',
            'recipient_email': 'logistics@continental-automotive.com',
            'delivery_address': 'Guerickestrasse 7',
            'city': 'Frankfurt am Main',
            'postal_code': '60488',
            'latitude': Decimal('50.1264'),
            'longitude': Decimal('8.6180'),
            'service': srv_std,
            'promised_window_start': now - timedelta(hours=1),
            'promised_window_end': now + timedelta(hours=2),
            'route_wave': wave_1,
            'assigned_driver': driver_1,
            'declared_value': Decimal('4800.00'),
            'is_cod': False,
            'special_instructions': 'Security gate registration required. Wear safety vest and steel toe boots.',
            'priority': 'HIGH',
            'status': 'OUT_FOR_DELIVERY'
        }
    )

    DmsDeliveryPackage.objects.get_or_create(
        package_barcode="PKG-SIEMENS-0092-1",
        defaults={
            'job': job_2,
            'package_type': 'PALLET',
            'weight_kg': Decimal('185.00'),
            'dimensions_cm': '120x80x110',
            'is_damaged': False,
            'status': 'LOADED_VEHICLE'
        }
    )

    # Job 3: Cash On Delivery (Arrived at Stop)
    job_3, _ = DmsDeliveryJob.objects.get_or_create(
        job_number="DEL-2026-0093",
        defaults={
            'company': company,
            'hub': hub_fra,
            'source_system': 'Shopify E-Commerce',
            'order_reference': 'SHP-992019',
            'customer_name': 'Zalando SE Merchant',
            'consignee_name': 'Anna Schmidt',
            'recipient_phone': '+49 176 991028',
            'recipient_email': 'anna.schmidt@web.de',
            'delivery_address': 'Goethestrasse 14, 3. Stock',
            'city': 'Frankfurt am Main',
            'postal_code': '60313',
            'latitude': Decimal('50.1147'),
            'longitude': Decimal('8.6732'),
            'service': srv_cod,
            'promised_window_start': now,
            'promised_window_end': now + timedelta(hours=3),
            'route_wave': wave_1,
            'assigned_driver': driver_1,
            'declared_value': Decimal('245.50'),
            'cod_amount': Decimal('245.50'),
            'is_cod': True,
            'special_instructions': 'Ring doorbell Schmidt. Collect exact cash or card via mPOS terminal.',
            'priority': 'STANDARD',
            'status': 'ARRIVED_AT_STOP'
        }
    )

    DmsCodCollection.objects.get_or_create(
        job=job_3,
        defaults={
            'collection_number': 'COD-DEL-2026-0093',
            'driver': driver_1,
            'amount_due': Decimal('245.50'),
            'amount_collected': Decimal('0.00'),
            'payment_method': 'CASH',
            'status': 'PENDING'
        }
    )

    # Job 4: Failed Delivery Attempt (Customer Unavailable)
    job_4, _ = DmsDeliveryJob.objects.get_or_create(
        job_number="DEL-2026-0094",
        defaults={
            'company': company,
            'hub': hub_fra,
            'source_system': 'GlobSuite TMS',
            'order_reference': 'TRIP-FRA-7718',
            'customer_name': 'Bosch Rexroth AG',
            'consignee_name': 'Heidelberg Print Tech Hub',
            'recipient_phone': '+49 6221 9200',
            'recipient_email': 'receiving@heidelberg.com',
            'delivery_address': 'Kurfuersten-Anlage 52',
            'city': 'Heidelberg',
            'postal_code': '69115',
            'latitude': Decimal('49.4076'),
            'longitude': Decimal('8.6907'),
            'service': srv_std,
            'promised_window_start': now - timedelta(hours=4),
            'promised_window_end': now - timedelta(hours=2),
            'route_wave': wave_1,
            'assigned_driver': driver_1,
            'declared_value': Decimal('1200.00'),
            'is_cod': False,
            'special_instructions': 'Goods receiving closes promptly at 14:00.',
            'priority': 'STANDARD',
            'status': 'FAILED_ATTEMPT'
        }
    )

    DmsDeliveryAttempt.objects.get_or_create(
        job=job_4,
        attempt_number=1,
        defaults={
            'reason_code': 'CUSTOMER_UNAVAILABLE',
            'attempt_notes': 'Arrived at 14:15. Goods inwards roller shutter closed, intercom unanswered.',
            'next_action': 'REATTEMPT_NEXT_DAY',
            'attempted_at': now - timedelta(hours=2)
        }
    )

    DmsExceptionCase.objects.get_or_create(
        case_number='EXC-DEL-2026-0094-1',
        defaults={
            'job': job_4,
            'exception_type': 'SLA_BREACH_ALERT',
            'severity': 'MEDIUM',
            'status': 'OPEN',
            'assigned_owner': 'Last-Mile Supervisor',
            'root_cause': 'CUSTOMER_UNAVAILABLE',
            'resolution_notes': 'Automated customer SMS dispatched with reschedule link for tomorrow morning.'
        }
    )

    # Job 5: Reverse Return Pickup (RMA)
    DmsReturn.objects.get_or_create(
        return_number="RET-2026-0041",
        defaults={
            'company': company,
            'hub': hub_fra,
            'original_job_number': 'DEL-2026-0080',
            'rma_number': 'RMA-ZALANDO-99410',
            'customer_name': 'Zalando SE Merchant',
            'pickup_address': 'Bockenheimer Landstrasse 88',
            'city': 'Frankfurt am Main',
            'reason_for_return': 'Incorrect item size sent. Return to hub for WMS restock.',
            'status': 'SCHEDULED'
        }
    )

    # 9. 3PL Billing Charges
    DmsCharge.objects.get_or_create(
        charge_number="CHG-DEL-2026-0091",
        defaults={
            'job': job_1,
            'client_name': 'Bayer Healthcare AG',
            'base_rate': Decimal('18.50'),
            'fuel_surcharge': Decimal('2.40'),
            'remote_area_surcharge': Decimal('0.00'),
            'cod_handling_fee': Decimal('0.00'),
            'total_amount': Decimal('20.90'),
            'currency': 'EUR',
            'billing_status': 'UNBILLED'
        }
    )

    print("✓ Seeded DMS operational test data with Hubs, Zones, Drivers, Jobs, ePOD, Attempts, COD and Exceptions!")


def seed_dms_enterprise_extras():
    """Idempotently seed enterprise verticals: PUDO, RTI, IoT, HAZMAT, ELD, Carbon, Intake, Hub Scans, Claims & Integrations."""
    print("--- Seeding Enterprise DMS Verticals & Admin Extras ---")
    company = Company.objects.first()
    hub = DmsHub.objects.filter(company=company).first() or DmsHub.objects.first()
    job = DmsDeliveryJob.objects.filter(company=company).first() or DmsDeliveryJob.objects.first()
    pkg = DmsDeliveryPackage.objects.filter(job=job).first() if job else None
    driver = DmsDriver.objects.filter(hub__company=company).first() or DmsDriver.objects.first()
    wave = DmsRouteWave.objects.filter(hub=hub).first() if hub else DmsRouteWave.objects.first()
    carrier = DmsCarrierPartner.objects.first()

    if not (company and hub):
        print("Skipping enterprise extras seed: Company or Hub not found.")
        return

    DmsPudoLocker.objects.get_or_create(
        locker_code="LOCKER-FRA-HBF-01",
        defaults={
            'company': company,
            'hub': hub,
            'name': 'Frankfurt Hbf Smart Parcel Locker Bank',
            'network_type': 'SMART_LOCKER',
            'address': 'Am Hauptbahnhof 1',
            'city': 'Frankfurt am Main',
            'total_compartments': 64,
            'occupied_compartments': 42,
            'is_active': True,
        }
    )
    DmsPudoLocker.objects.get_or_create(
        locker_code="PUDO-FRA-KAUF-02",
        defaults={
            'company': company,
            'hub': hub,
            'name': 'Sachsenhausen Partner Retail PUDO Desk',
            'network_type': 'RETAIL_PUDO',
            'address': 'Schweizer Strasse 44',
            'city': 'Frankfurt am Main',
            'total_compartments': 40,
            'occupied_compartments': 19,
            'is_active': True,
        }
    )

    DmsRtiAsset.objects.get_or_create(
        asset_tag="RTI-TOTE-88401",
        defaults={
            'company': company,
            'hub': hub,
            'job': job,
            'asset_type': 'INSULATED_TOTE',
            'status': 'WITH_DRIVER',
        }
    )
    DmsRtiAsset.objects.get_or_create(
        asset_tag="RTI-PAL-10290",
        defaults={
            'company': company,
            'hub': hub,
            'job': job,
            'asset_type': 'EURO_PALLET',
            'status': 'AT_HUB',
        }
    )

    if job:
        if not DmsIotTelemetry.objects.filter(job=job, sensor_id="BLE-THERM-FRA-09").exists():
            DmsIotTelemetry.objects.create(
                company=company,
                job=job,
                sensor_id="BLE-THERM-FRA-09",
                temperature_c=Decimal('4.60'),
                humidity_pct=Decimal('52.00'),
                min_threshold_c=Decimal('2.00'),
                max_threshold_c=Decimal('8.00'),
                is_excursion=False,
                excursion_notes='Within GDP 2-8C pharmaceutical envelope',
            )
        if not DmsIotTelemetry.objects.filter(job=job, sensor_id="BLE-THERM-FRA-12").exists():
            DmsIotTelemetry.objects.create(
                company=company,
                job=job,
                sensor_id="BLE-THERM-FRA-12",
                temperature_c=Decimal('9.40'),
                humidity_pct=Decimal('61.50'),
                min_threshold_c=Decimal('2.00'),
                max_threshold_c=Decimal('8.00'),
                is_excursion=True,
                excursion_notes='Door-open thermal spike detected during unloading',
            )

        DmsHazmatDeclaration.objects.get_or_create(
            job=job,
            defaults={
                'company': company,
                'un_number': 'UN3481',
                'dg_class': 'Class 9',
                'packing_group': 'II',
                'proper_shipping_name': 'Lithium Ion Batteries Contained in Equipment',
                'adr_verified': True,
                'verified_by': 'Compliance Officer (ADR-EU)',
            }
        )

        DmsCarbonLedger.objects.get_or_create(
            job=job,
            defaults={
                'company': company,
                'scope_category': 'SCOPE_1',
                'distance_km': Decimal('24.50'),
                'weight_tonnes': Decimal('0.1200'),
                'emission_factor_g_tkm': Decimal('112.00'),
                'co2e_kg': Decimal('0.3293'),
                'methodology': 'GLEC Framework v3 / ISO 14083',
            }
        )

        DmsClaim.objects.get_or_create(
            claim_number="CLM-2026-0014",
            defaults={
                'company': company,
                'job': job,
                'claim_type': 'COLD_EXCURSION',
                'claimed_amount_eur': Decimal('450.00'),
                'status': 'INVESTIGATING',
                'description': 'Minor thermal excursion alert during dock transfer at Frankfurt Hbf route.',
            }
        )

    if driver:
        DmsEldLog.objects.get_or_create(
            company=company,
            driver=driver,
            log_date=timezone.localdate(),
            defaults={
                'driving_minutes': 315,
                'on_duty_minutes': 410,
                'rest_break_minutes': 45,
                'hos_violation': False,
                'tachograph_ref': 'EU-TACHO-55019',
            }
        )

    DmsIntakeItem.objects.get_or_create(
        external_order_ref="EDI-204-77410",
        defaults={
            'company': company,
            'source_channel': 'EDI_204',
            'payload_json': {'consignee': 'Metro Klinikum', 'city': 'Frankfurt', 'packages': 3},
            'validation_status': 'VALID',
            'converted_job': job,
        }
    )

    if pkg:
        if not DmsHubScanEvent.objects.filter(package=pkg, scan_stage='SORTATION').exists():
            DmsHubScanEvent.objects.create(
                company=company,
                hub=hub,
                package=pkg,
                scan_stage='SORTATION',
                dock_door='DOOR-B4',
                staging_lane='LANE-WEST-02',
                operator_name='Inbound Sort Lead',
            )

    if wave and carrier:
        DmsMarketplaceBid.objects.get_or_create(
            company=company,
            wave=wave,
            carrier=carrier,
            defaults={
                'bid_amount_eur': Decimal('185.00'),
                'transit_eta_hours': 6,
                'status': 'AWARDED',
            }
        )

    DmsIntegrationEndpoint.objects.get_or_create(
        name="SAP S/4HANA TMS Webhook",
        defaults={
            'company': company,
            'protocol': 'REST_WEBHOOK',
            'endpoint_url': 'https://tms-gateway.internal.dobroz/webhooks/dms',
            'secret_ref': 'vault:dms/sap-hmac-key',
            'is_active': True,
        }
    )
    DmsIntegrationEndpoint.objects.get_or_create(
        name="DHL Europlus EDI 214 Feed",
        defaults={
            'company': company,
            'protocol': 'EDI_214',
            'endpoint_url': 'https://edi.dobroz.net/as2/edi214',
            'secret_ref': 'vault:dms/dhl-as2-cert',
            'is_active': True,
        }
    )

    if job and not DmsAuditLog.objects.filter(entity_id=str(job.id), action='SEED_INIT').exists():
        DmsAuditLog.objects.create(
            company=company,
            action='SEED_INIT',
            entity_type='DmsDeliveryJob',
            entity_id=str(job.id),
            reason_for_change='Enterprise DMS baseline data initialized',
            after_data={'job_number': job.job_number, 'status': job.status},
        )

    print("✓ Seeded Enterprise DMS Extras (PUDO, RTI, IoT, HAZMAT, ELD, Carbon, Intake, Scans, Claims, EDI).")


if __name__ == '__main__':
    seed_dms_roles()
    seed_dms_data()
    seed_dms_enterprise_extras()


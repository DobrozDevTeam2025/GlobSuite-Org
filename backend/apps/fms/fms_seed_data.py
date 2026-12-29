import os
import sys
import django
from datetime import date, timedelta
from django.utils import timezone

backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.companies.models import Company
from apps.roles.models import TenantRole
from apps.fms.fms_models import (
    FmsDepot, FmsVehicleCategory, FmsVehicle, FmsTrailer,
    FmsDriver, FmsDriverQualification, FmsVehicleAssignment,
    FmsTrip, FmsTelematicsDevice, FmsGpsPosition, FmsGeofence,
    FmsMaintenancePlan, FmsWorkOrder, FmsInspection, FmsDefect,
    FmsFuelTransaction, FmsChargingSession, FmsComplianceDoc,
    FmsIncident, FmsFleetCost,
    FmsTrailerTelemetry, FmsDashcamEvent, FmsCabotagePermit,
    FmsEldLog, FmsTyreAsset, FmsTollCharge, FmsLeaseContract,
    FmsCarbonLedger, FmsYardMovement, FmsIntegrationEndpoint,
    FmsAuditLog, FmsFleetAlert, FmsRtiAsset
)

def seed_fms():
    print("Beginning GlobSuite FMS Seed...")
    company = Company.objects.first()

    # 1. Seed 24 FMS Enterprise Personas
    personas = [
        ("PLATFORM_SUPER_ADMIN", "Platform Super Administrator", "Global multi-tenant infrastructure, tenant provisioning and audit surveillance."),
        ("COMPANY_ADMIN", "Company Administrator", "Company profile, depots, users, role allocations, policies and integration accounts."),
        ("FLEET_DIRECTOR", "Global Fleet Director", "Worldwide fleet strategy, cross-country visibility, budgets, utilization, ESG emissions and risk."),
        ("FLEET_MANAGER", "Fleet Operations Manager", "Vehicle and driver operations, availability, compliance, maintenance scheduling and exceptions."),
        ("REGIONAL_FLEET_MANAGER", "Regional Fleet Manager", "Regional operations, multi-depot capacity balancing, regional compliance and performance."),
        ("DEPOT_MANAGER", "Depot & Yard Manager", "Local vehicle readiness, morning rollout punctuality, yard traffic, and driver coordination."),
        ("FLEET_DISPATCHER", "Fleet Dispatcher", "Vehicle and driver dispatch, departure checklist, route release, and live tracking exceptions."),
        ("TRANSPORT_PLANNER", "Transport Planner", "Vehicle capacity review, cargo compatibility check, route planning and TMS coordination."),
        ("VEHICLE_ADMINISTRATOR", "Asset & Registration Administrator", "Vehicle onboarding, VIN/plate registration, ownership/lease records and asset disposal."),
        ("DRIVER_MANAGER", "Driver Workforce Manager", "Driver recruitment, licensing classes, medical/fitness clearances, rosters, and safety coaching."),
        ("DRIVER", "Commercial Fleet Driver", "Mobile pre-trip inspections, assigned trip execution, defect logging, and fuel receipt capture."),
        ("MAINTENANCE_MANAGER", "Maintenance & Workshop Manager", "Preventive service plans, workshop scheduling, repair work order approvals and downtime control."),
        ("WORKSHOP_SUPERVISOR", "Workshop Supervisor & Technician", "Work orders, repair execution, replacement parts, testing and release-to-service QC sign-off."),
        ("FUEL_ENERGY_MANAGER", "Fuel & Energy Manager", "Fuel card reconciliation, consumption anomalies, EV charging sessions and energy cost efficiency."),
        ("SAFETY_HSE_OFFICER", "Safety & HSE Officer", "Accident investigations, safety audits, corrective actions, hazard mitigation, and driver safety scores."),
        ("COMPLIANCE_OFFICER", "Statutory Compliance Officer", "Vehicle roadworthiness certificates, operator licenses, cross-border permits, and tachograph audits."),
        ("TELEMATICS_ADMINISTRATOR", "Telematics & IoT Administrator", "GPS hardware provisioning, CAN-bus sensor mapping, geofence corridors, and feed freshness."),
        ("PARTS_STOREKEEPER", "Tire & Spare Parts Storekeeper", "Spare parts inventory, tire rotation logs, replacement parts issue, and reorder procurement."),
        ("PROCUREMENT_OFFICER", "Fleet Procurement Officer", "Commercial lease negotiations, vehicle purchasing, vendor contracts, and fuel supply agreements."),
        ("FINANCE_CONTROLLER", "Fleet Cost & Finance Controller", "Cost-per-kilometer allocation, maintenance accounting, toll fee matching, and ERP cost posting."),
        ("CLAIMS_OFFICER", "Insurance & Claims Officer", "Accident insurance claims, damage assessment dossiers, third-party recovery, and loss settlements."),
        ("CUSTOMER_VIEWER", "Customer & Partner Viewer", "Scoped visibility into assigned movements and dedicated customer fleet allocations."),
        ("AUDITOR", "Fleet Compliance Auditor", "Read-only access to vehicle logs, maintenance evidence, safety records, and regulatory archives."),
        ("INTEGRATION_SERVICE", "Integration API Service Account", "Automated machine-to-machine data exchange linking TMS, WMS, OMS, and telematics gateways.")
    ]

    for code, name, desc in personas:
        TenantRole.objects.get_or_create(
            company=None,
            code=code,
            defaults={
                'name': name,
                'description': desc,
                'is_system': True
            }
        )
    print(f"Seeded {len(personas)} FMS Enterprise Personas.")

    # 2. Seed Depots
    depot_fra, _ = FmsDepot.objects.get_or_create(
        code='DEPOT-FRA-01',
        defaults={
            'company': company,
            'name': 'Frankfurt Rhine-Main Fleet Hub & Workshop',
            'depot_type': 'CENTRAL_HUB',
            'address': 'CargoCity Sued, Tor 32',
            'city': 'Frankfurt am Main',
            'country': 'Germany',
            'postal_code': '60549',
            'latitude': 50.0489,
            'longitude': 8.5721,
            'capacity_vehicles': 85,
            'has_workshop': True,
            'is_active': True
        }
    )

    depot_muc, _ = FmsDepot.objects.get_or_create(
        code='DEPOT-MUC-02',
        defaults={
            'company': company,
            'name': 'Munich South Regional Depot',
            'depot_type': 'REGIONAL_DEPOT',
            'address': 'Gewerbegebiet Nord 14',
            'city': 'Munich',
            'country': 'Germany',
            'postal_code': '80995',
            'latitude': 48.1921,
            'longitude': 11.5342,
            'capacity_vehicles': 45,
            'has_workshop': True,
            'is_active': True
        }
    )

    depot_rtm, _ = FmsDepot.objects.get_or_create(
        code='DEPOT-RTM-03',
        defaults={
            'company': company,
            'name': 'Rotterdam Europort Shuttle Yard',
            'depot_type': 'PORT_TERMINAL',
            'address': 'Maasvlakte 2, Haven 9800',
            'city': 'Rotterdam',
            'country': 'Netherlands',
            'postal_code': '3199 LK',
            'latitude': 51.9542,
            'longitude': 4.0215,
            'capacity_vehicles': 60,
            'has_workshop': False,
            'is_active': True
        }
    )

    # 3. Seed Categories
    cat_tractor, _ = FmsVehicleCategory.objects.get_or_create(
        code='CAT-TRACTOR-4X2',
        defaults={
            'name': 'Heavy Long-Haul Tractor (4x2 Euro VI)',
            'category_type': 'TRACTOR_UNIT',
            'axle_count': 2,
            'default_gvw_tonnes': 18.0
        }
    )

    cat_rigid, _ = FmsVehicleCategory.objects.get_or_create(
        code='CAT-RIGID-18T',
        defaults={
            'name': 'Rigid Distribution Truck (Curtainsider)',
            'category_type': 'RIGID_TRUCK',
            'axle_count': 2,
            'default_gvw_tonnes': 18.0
        }
    )

    cat_ev_van, _ = FmsVehicleCategory.objects.get_or_create(
        code='CAT-EV-VAN',
        defaults={
            'name': 'Electric Urban Delivery Van (BEV)',
            'category_type': 'ELECTRIC_VAN',
            'axle_count': 2,
            'default_gvw_tonnes': 4.25
        }
    )

    cat_reefer, _ = FmsVehicleCategory.objects.get_or_create(
        code='CAT-REEFER-HEAVY',
        defaults={
            'name': 'Temperature Controlled Reefer Truck',
            'category_type': 'REEFER_TRUCK',
            'axle_count': 3,
            'default_gvw_tonnes': 26.0
        }
    )

    # 4. Seed Drivers
    today = timezone.now().date()
    drv_weber, _ = FmsDriver.objects.get_or_create(
        driver_code='DRV-001',
        defaults={
            'company': company,
            'home_depot': depot_fra,
            'full_name': 'Hans Weber',
            'phone_number': '+49 171 4488991',
            'email': 'hans.weber@globsuite.io',
            'licence_number': 'DL-DE-9921448',
            'licence_class': 'CLASS_CE',
            'licence_country': 'Germany',
            'licence_expiry_date': today + timedelta(days=480),
            'duty_status': 'DRIVING',
            'total_driving_hours_today': 4.5,
            'safety_score': 99.1,
            'is_active': True
        }
    )

    drv_klein, _ = FmsDriver.objects.get_or_create(
        driver_code='DRV-002',
        defaults={
            'company': company,
            'home_depot': depot_fra,
            'full_name': 'Marcus Klein',
            'phone_number': '+49 172 8821903',
            'email': 'marcus.klein@globsuite.io',
            'licence_number': 'DL-DE-8819201',
            'licence_class': 'CLASS_C',
            'licence_country': 'Germany',
            'licence_expiry_date': today + timedelta(days=220),
            'duty_status': 'ON_DUTY',
            'total_driving_hours_today': 2.1,
            'safety_score': 97.8,
            'is_active': True
        }
    )

    drv_mueller, _ = FmsDriver.objects.get_or_create(
        driver_code='DRV-003',
        defaults={
            'company': company,
            'home_depot': depot_muc,
            'full_name': 'Stefan Mueller',
            'phone_number': '+49 173 5510294',
            'email': 'stefan.mueller@globsuite.io',
            'licence_number': 'DL-DE-7719280',
            'licence_class': 'CLASS_CE',
            'licence_country': 'Germany',
            'licence_expiry_date': today + timedelta(days=600),
            'duty_status': 'OFF_DUTY',
            'total_driving_hours_today': 0.0,
            'safety_score': 98.4,
            'is_active': True
        }
    )

    # 5. Seed Vehicles
    veh_101, _ = FmsVehicle.objects.get_or_create(
        fleet_number='FLT-101',
        defaults={
            'company': company,
            'depot': depot_fra,
            'category': cat_tractor,
            'vin': 'WDB9634031L881921',
            'plate_number': 'F-GS 101',
            'registration_country': 'Germany',
            'make': 'Mercedes-Benz',
            'model': 'Actros 1845 LSN',
            'year': 2024,
            'ownership_type': 'OWNED',
            'fuel_type': 'DIESEL',
            'emission_class': 'EURO_6',
            'payload_capacity_kg': 26000.0,
            'gvw_kg': 18000.0,
            'current_odometer_km': 64200.0,
            'current_engine_hours': 1420.0,
            'assigned_driver': drv_weber,
            'status': 'ON_TRIP',
            'is_grounded': False,
            'current_lat': 50.1109,
            'current_lng': 8.6821
        }
    )

    veh_102, _ = FmsVehicle.objects.get_or_create(
        fleet_number='FLT-102',
        defaults={
            'company': company,
            'depot': depot_fra,
            'category': cat_rigid,
            'vin': 'WMA06XZZ6M8912440',
            'plate_number': 'F-GS 102',
            'registration_country': 'Germany',
            'make': 'MAN',
            'model': 'TGX 18.510 Curtainsider',
            'year': 2023,
            'ownership_type': 'LEASED',
            'fuel_type': 'DIESEL',
            'emission_class': 'EURO_6',
            'payload_capacity_kg': 11500.0,
            'gvw_kg': 18000.0,
            'current_odometer_km': 92400.0,
            'current_engine_hours': 2140.0,
            'assigned_driver': drv_klein,
            'status': 'AVAILABLE',
            'is_grounded': False,
            'current_lat': 50.0489,
            'current_lng': 8.5721
        }
    )

    veh_103, _ = FmsVehicle.objects.get_or_create(
        fleet_number='FLT-103',
        defaults={
            'company': company,
            'depot': depot_fra,
            'category': cat_ev_van,
            'vin': 'YV2RT40A9PB912044',
            'plate_number': 'F-GS 103E',
            'registration_country': 'Germany',
            'make': 'Volvo / Mercedes',
            'model': 'eActros / eVito Electric',
            'year': 2025,
            'ownership_type': 'OWNED',
            'fuel_type': 'ELECTRIC',
            'emission_class': 'ZERO_EMISSION',
            'payload_capacity_kg': 1450.0,
            'gvw_kg': 4250.0,
            'current_odometer_km': 18500.0,
            'current_engine_hours': 540.0,
            'status': 'AVAILABLE',
            'is_grounded': False,
            'current_lat': 50.0489,
            'current_lng': 8.5721
        }
    )

    veh_104, _ = FmsVehicle.objects.get_or_create(
        fleet_number='FLT-104',
        defaults={
            'company': company,
            'depot': depot_muc,
            'category': cat_reefer,
            'vin': 'YS2R4X20002194812',
            'plate_number': 'M-GS 104',
            'registration_country': 'Germany',
            'make': 'Scania',
            'model': 'R450 Cold-Chain Reefer',
            'year': 2023,
            'ownership_type': 'OWNED',
            'fuel_type': 'DIESEL',
            'emission_class': 'EURO_6',
            'payload_capacity_kg': 16500.0,
            'gvw_kg': 26000.0,
            'current_odometer_km': 118400.0,
            'current_engine_hours': 2890.0,
            'assigned_driver': drv_mueller,
            'status': 'MAINTENANCE',
            'is_grounded': True,
            'grounded_reason': 'Scheduled 120,000 km Brake Disc & Retarder Service in Munich Workshop Bay #2',
            'current_lat': 48.1921,
            'current_lng': 11.5342
        }
    )

    # 6. Seed Trailer
    trl_201, _ = FmsTrailer.objects.get_or_create(
        trailer_number='TRL-201',
        defaults={
            'company': company,
            'depot': depot_fra,
            'vin': 'SKO24810294812903',
            'plate_number': 'WI-SC 201',
            'trailer_type': 'CURTAINSIDER',
            'length_meters': 13.6,
            'payload_capacity_kg': 25000.0,
            'tare_weight_kg': 6200.0,
            'is_coupled': True,
            'coupled_to_vehicle': veh_101,
            'status': 'ON_TRIP'
        }
    )

    # 7. Seed Active Trip
    trip_8801, _ = FmsTrip.objects.get_or_create(
        trip_number='TRIP-DE-8801',
        defaults={
            'company': company,
            'vehicle': veh_101,
            'driver': drv_weber,
            'trailer': trl_201,
            'tms_reference': 'TMS-SHP-2026-9041',
            'route_name': 'A3 / A9 Frankfurt to Munich Highway Linehaul',
            'origin_city': 'Frankfurt am Main',
            'destination_city': 'Munich',
            'planned_departure': timezone.now() - timedelta(hours=3),
            'actual_departure': timezone.now() - timedelta(hours=3),
            'planned_arrival': timezone.now() + timedelta(hours=2),
            'total_distance_km': 395.0,
            'cargo_description': 'High-Tech Automotive Components (24 Pallets)',
            'cargo_weight_kg': 18450.0,
            'status': 'IN_TRANSIT'
        }
    )

    # 8. Seed Work Order
    wo_001, _ = FmsWorkOrder.objects.get_or_create(
        order_number='WO-2026-001',
        defaults={
            'vehicle': veh_104,
            'depot': depot_muc,
            'work_type': 'SCHEDULED_PREVENTIVE',
            'priority': 'HIGH',
            'status': 'IN_PROGRESS',
            'technician_name': 'Wolfgang Bauer',
            'description': '120k km Major Service: Brake disc replacement, retarder hydraulic flush, and Thermo King reefer compressor audit.',
            'estimated_downtime_hours': 6.0,
            'estimated_cost': 1250.00
        }
    )

    # 9. Seed Inspection
    insp_001, _ = FmsInspection.objects.get_or_create(
        inspection_code='INSP-2026-0881',
        defaults={
            'vehicle': veh_101,
            'driver': drv_weber,
            'inspection_type': 'PRE_TRIP',
            'odometer_km': 64200.0,
            'overall_result': 'PASSED',
            'notes': 'All 18 tire pressures verified, lights and ABS signals green, Fifth wheel safety lock confirmed.'
        }
    )

    # 10. Seed Fuel & Charging Transactions
    FmsFuelTransaction.objects.get_or_create(
        transaction_code='FUEL-2026-99120',
        defaults={
            'vehicle': veh_101,
            'driver': drv_weber,
            'fuel_card_number': 'DKV-CARD-88192-DE',
            'fuel_station': 'Aral Autohof Spessart A3',
            'fuel_type': 'DIESEL',
            'volume_liters': 380.0,
            'unit_price': 1.629,
            'total_cost': 619.02,
            'currency': 'EUR',
            'odometer_km': 64150.0,
            'calculated_consumption_l_per_100km': 28.2,
            'is_anomaly': False,
            'transaction_date': timezone.now() - timedelta(hours=2)
        }
    )

    FmsChargingSession.objects.get_or_create(
        session_code='CHG-2026-0042',
        defaults={
            'vehicle': veh_103,
            'charging_station': 'Frankfurt CargoCity EV Fast Hub Bay 4',
            'charger_type': 'CCS2_DC_FAST',
            'start_soc_percent': 22.0,
            'end_soc_percent': 90.0,
            'energy_kwh': 72.5,
            'duration_minutes': 48,
            'cost': 29.00,
            'currency': 'EUR',
            'session_date': timezone.now() - timedelta(hours=5)
        }
    )

    # 11. Seed Compliance Document
    FmsComplianceDoc.objects.get_or_create(
        document_code='COMP-TUV-101',
        defaults={
            'vehicle': veh_101,
            'document_type': 'TÜV Roadworthiness & Safety Certificate',
            'document_number': 'TUV-HES-2025-8819',
            'issuing_country': 'Germany',
            'issue_date': today - timedelta(days=90),
            'expiry_date': today + timedelta(days=275),
            'status': 'VALID'
        }
    )

    # 12. Seed Live GPS Positions
    FmsGpsPosition.objects.get_or_create(
        vehicle=veh_101,
        latitude=50.1109,
        longitude=8.6821,
        defaults={
            'speed_kmh': 82.5,
            'heading_degrees': 135,
            'ignition_on': True,
            'fuel_percent': 78.0,
            'odometer_km': 64200.0
        }
    )

    print("GlobSuite FMS Seed completed successfully!")


def seed_fms_enterprise_extras():
    from decimal import Decimal
    print("--- Seeding FMS Enterprise Expansion Modules ---")
    company = Company.objects.first()
    depot = FmsDepot.objects.filter(company=company).first() or FmsDepot.objects.first()
    vehicle = FmsVehicle.objects.filter(company=company).first() or FmsVehicle.objects.first()
    driver = FmsDriver.objects.filter(company=company).first() or FmsDriver.objects.first()
    trailer = FmsTrailer.objects.filter(company=company).first() or FmsTrailer.objects.first()
    trip = FmsTrip.objects.filter(company=company).first() or FmsTrip.objects.first()

    if not (company and depot and vehicle):
        print("Skipping FMS enterprise extras: base Company/Depot/Vehicle missing.")
        return

    if trailer and not FmsTrailerTelemetry.objects.filter(trailer=trailer, sensor_id='REEFER-SENS-401').exists():
        FmsTrailerTelemetry.objects.create(
            company=company, trailer=trailer, sensor_id='REEFER-SENS-401',
            setpoint_temp_c=Decimal('4.00'), actual_temp_c=Decimal('4.30'),
            door_open=False, load_volume_pct=Decimal('84.5'), is_excursion=False,
        )

    if not FmsDashcamEvent.objects.filter(vehicle=vehicle, event_type='HARSH_BRAKING').exists():
        FmsDashcamEvent.objects.create(
            company=company, vehicle=vehicle, driver=driver,
            event_type='HARSH_BRAKING', severity='MEDIUM',
            video_clip_url='https://telemetry.dobroz.internal/clips/cam-fra-101.mp4',
            coaching_status='PENDING_REVIEW', coach_notes='Highway deceleration near A3 junction',
        )

    FmsCabotagePermit.objects.get_or_create(
        permit_number='ECMT-EU-2026-4410',
        defaults={
            'company': company, 'vehicle': vehicle, 'trip': trip,
            'e_seal_number': 'ESEAL-DE-99412', 'host_country': 'France',
            'cabotage_leg_count': 2, 'max_allowed_legs': 3,
            'border_checkpoint': 'Saarbrucken-Forbach', 'status': 'ACTIVE',
            'valid_until': timezone.now() + timedelta(days=90),
        }
    )

    if driver:
        FmsEldLog.objects.get_or_create(
            company=company, driver=driver, vehicle=vehicle, log_date=date.today(),
            defaults={
                'driving_minutes': 340, 'on_duty_minutes': 430, 'rest_break_minutes': 45,
                'hos_violation': False, 'tachograph_download_ref': 'EU-TACHO-DL-774',
            }
        )

    FmsTyreAsset.objects.get_or_create(
        serial_number='MICH-XLINE-88101',
        defaults={
            'company': company, 'vehicle': vehicle, 'axle_position': 'AXLE_1_LEFT',
            'tread_depth_mm': Decimal('9.40'), 'tpms_pressure_psi': Decimal('120.5'),
            'retread_count': 1, 'cost_per_km_eur': Decimal('0.0175'), 'status': 'IN_SERVICE',
        }
    )

    if not FmsTollCharge.objects.filter(vehicle=vehicle, gantry_location='A5 Walldorf-Heidelberg').exists():
        FmsTollCharge.objects.create(
            company=company, vehicle=vehicle, trip=trip,
            provider='TOLL_COLLECT_EETS', gantry_location='A5 Walldorf-Heidelberg',
            amount_eur=Decimal('26.40'), match_status='MATCHED',
        )

    FmsLeaseContract.objects.get_or_create(
        contract_number='LEASE-DTF-2024-101',
        defaults={
            'company': company, 'vehicle': vehicle, 'lessor_name': 'Daimler Truck Financial',
            'monthly_fee_eur': Decimal('2390.00'), 'annual_km_limit': 140000,
            'residual_value_eur': Decimal('44000.00'),
            'start_date': date.today() - timedelta(days=365),
            'end_date': date.today() + timedelta(days=730), 'status': 'ACTIVE',
        }
    )

    if not FmsCarbonLedger.objects.filter(vehicle=vehicle, recorded_date=date.today()).exists():
        FmsCarbonLedger.objects.create(
            company=company, vehicle=vehicle, trip=trip,
            scope_category='SCOPE_1', distance_km=Decimal('465.00'),
            fuel_liters_or_kwh=Decimal('132.50'), co2e_kg=Decimal('352.450'),
            methodology='GLEC v3 / ISO 14083',
        )

    if not FmsYardMovement.objects.filter(depot=depot, vehicle=vehicle, bay_code='GATE-IN-01').exists():
        FmsYardMovement.objects.create(
            company=company, depot=depot, vehicle=vehicle, trailer=trailer,
            movement_type='GATE_IN', bay_code='GATE-IN-01',
        )

    FmsIntegrationEndpoint.objects.get_or_create(
        name='DKV Mobility Fuel Card Feed',
        defaults={
            'company': company, 'adapter_type': 'FUEL_CARD_DKV',
            'endpoint_url': 'https://api.dkv.internal.dobroz/v2/transactions', 'is_active': True,
        }
    )
    FmsIntegrationEndpoint.objects.get_or_create(
        name='Toll Collect EETS Settlement API',
        defaults={
            'company': company, 'adapter_type': 'EETS_TOLL',
            'endpoint_url': 'https://eets.dobroz.internal/v1/tolls', 'is_active': True,
        }
    )

    if not FmsFleetAlert.objects.filter(vehicle=vehicle, alert_type='GEOFENCE_ENTRY').exists():
        FmsFleetAlert.objects.create(
            company=company, vehicle=vehicle, depot=depot,
            alert_type='GEOFENCE_ENTRY', severity='INFO',
            message=f"{vehicle.fleet_number} entered {depot.code} geofence perimeter.",
        )

    if not FmsAuditLog.objects.filter(entity_id=str(vehicle.id), action='SEED_INIT').exists():
        FmsAuditLog.objects.create(
            company=company, action='SEED_INIT', entity_type='FmsVehicle',
            entity_id=str(vehicle.id), reason_for_edit='Enterprise FMS baseline seed',
            after_json={'fleet_number': vehicle.fleet_number, 'status': vehicle.status},
        )

    FmsRtiAsset.objects.get_or_create(
        asset_tag='EPAL-POOL-4401',
        defaults={
            'company': company, 'depot': depot, 'vehicle': vehicle, 'trip': trip,
            'asset_type': 'EURO_PALLET', 'pool_partner': 'EPAL / CHEP Europe Pool',
            'quantity': 66, 'custody_status': 'ON_VEHICLE',
        }
    )
    FmsRtiAsset.objects.get_or_create(
        asset_tag='CAGE-ROLL-8812',
        defaults={
            'company': company, 'depot': depot,
            'asset_type': 'ROLL_CAGE', 'pool_partner': 'Frankfurt Depot Pool',
            'quantity': 18, 'custody_status': 'AT_DEPOT',
        }
    )
    print("✓ Seeded FMS Enterprise Expansion data successfully!")


if __name__ == '__main__':
    seed_fms()
    seed_fms_enterprise_extras()

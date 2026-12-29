import os
import sys
import django
from datetime import datetime, timedelta
from django.utils import timezone

if __name__ == '__main__':
    sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    django.setup()

from django.contrib.auth import get_user_model
from apps.companies.models import Company
from apps.barqr.barqr_models import (
    BarqrScheme,
    BarqrNumberingProfile,
    BarqrIdentifier,
    BarqrLabelTemplate,
    BarqrPrintJob,
    BarqrScanEvent,
    BarqrHandlingUnitRelation,
    BarqrExceptionCase,
    BarqrDevice,
    BarqrPublicVerification
)

User = get_user_model()


def seed_barqr_data():
    print("🌱 Seeding Barcode & QR Code Management System (BARQR) enterprise baseline...")

    company = Company.objects.filter(is_deleted=False).first()
    user = User.objects.filter(is_superuser=True).first() or User.objects.first()

    # 1. Symbology Schemes
    schemes_data = [
        {
            'code': 'GS1_128',
            'name': 'GS1-128 Logistics Label Format',
            'symbology_family': '1d_linear',
            'is_gs1_compliant': True,
            'has_check_digit': True,
            'check_digit_algorithm': 'mod10_gs1',
            'description': 'Universal logistics unit barcode supporting GS1 Application Identifiers (SSCC, GTIN, Batch, Expiry).',
        },
        {
            'code': 'QR_CODE',
            'name': 'Quick Response (QR) 2D Matrix Code',
            'symbology_family': '2d_matrix',
            'is_gs1_compliant': False,
            'has_check_digit': False,
            'check_digit_algorithm': 'none',
            'description': 'High-density 2D matrix code for direct URL navigation, opaque verification tokens, and mobile scanning.',
        },
        {
            'code': 'GS1_DATAMATRIX',
            'name': 'GS1 DataMatrix (ECC 200)',
            'symbology_family': '2d_matrix',
            'is_gs1_compliant': True,
            'has_check_digit': True,
            'check_digit_algorithm': 'mod10_gs1',
            'description': 'Compact 2D carrier used in pharmaceutical cold-chain and aerospace traceability.',
        },
        {
            'code': 'CODE_128',
            'name': 'ISO/IEC 15417 Code 128',
            'symbology_family': '1d_linear',
            'is_gs1_compliant': False,
            'has_check_digit': False,
            'check_digit_algorithm': 'none',
            'description': 'Standard alphanumeric industrial barcode for internal warehouse cartons, bins, and order totes.',
        },
        {
            'code': 'SSCC_18',
            'name': 'Serial Shipping Container Code (SSCC-18)',
            'symbology_family': '1d_linear',
            'is_gs1_compliant': True,
            'has_check_digit': True,
            'check_digit_algorithm': 'mod10_gs1',
            'description': '18-digit unique identifier for logistic units and master pallets across global supply chains.',
        },
        {
            'code': 'GTIN_14',
            'name': 'Global Trade Item Number (GTIN-14 ITF)',
            'symbology_family': '1d_linear',
            'is_gs1_compliant': True,
            'has_check_digit': True,
            'check_digit_algorithm': 'mod10_gs1',
            'description': '14-digit trade item identifier used for intermediate corrugated shipping cartons.',
        },
    ]

    scheme_objs = {}
    for sd in schemes_data:
        obj, _ = BarqrScheme.objects.update_or_create(code=sd['code'], defaults=sd)
        scheme_objs[sd['code']] = obj
    print(f"  ✓ Seeded {len(scheme_objs)} Symbology Schemes")

    # 2. Numbering Profiles
    profiles_data = [
        {
            'profile_code': 'PROF-SSCC-PALLET',
            'name': 'Global SSCC-18 Pallet Series',
            'object_type': 'pallet_sscc',
            'scheme': scheme_objs['SSCC_18'],
            'prefix': '00',
            'sequence_length': 9,
            'current_sequence': 10001,
        },
        {
            'profile_code': 'PROF-CARTON-128',
            'name': 'Warehouse Master Carton Series',
            'object_type': 'carton',
            'scheme': scheme_objs['CODE_128'],
            'prefix': 'CTN-2026-',
            'sequence_length': 7,
            'current_sequence': 8912,
        },
        {
            'profile_code': 'PROF-LOCATION-BIN',
            'name': 'High-Bay Rack Location Bin Series',
            'object_type': 'location_bin',
            'scheme': scheme_objs['CODE_128'],
            'prefix': 'LOC-',
            'sequence_length': 6,
            'current_sequence': 5001,
        },
        {
            'profile_code': 'PROF-SHIPMENT-QR',
            'name': 'International Shipment QR Verification Series',
            'object_type': 'shipment_job',
            'scheme': scheme_objs['QR_CODE'],
            'prefix': 'SHP-2026-',
            'sequence_length': 5,
            'current_sequence': 841,
        },
    ]

    profile_objs = {}
    for pd in profiles_data:
        obj, _ = BarqrNumberingProfile.objects.update_or_create(
            profile_code=pd['profile_code'],
            defaults={**pd, 'company': company}
        )
        profile_objs[pd['profile_code']] = obj
    print(f"  ✓ Seeded {len(profile_objs)} Numbering Profiles")

    # 3. Master Identifiers
    identifiers_data = [
        # Pallet SSCC-18
        {
            'identifier_value': '0000850006000000018',
            'human_readable_text': '(00) 0 0850006 000000001 8',
            'object_type': 'pallet_sscc',
            'linked_object_id': 'PALLET-ROBOTICS-400',
            'linked_object_name': 'Euro Pallet: Precision Robotics SMT Components',
            'profile': profile_objs['PROF-SSCC-PALLET'],
            'scheme': scheme_objs['SSCC_18'],
            'verification_token': 'v_sscc_robotics_850001',
            'qr_payload': 'https://verify.globsuite.com/v/v_sscc_robotics_850001',
            'print_count': 2,
            'scan_count': 14,
            'last_location': 'PSA Tuas Terminal - Berth 4',
            'status': 'active',
        },
        {
            'identifier_value': '0000850006000000025',
            'human_readable_text': '(00) 0 0850006 000000002 5',
            'object_type': 'pallet_sscc',
            'linked_object_id': 'PALLET-BIOPHARM-120',
            'linked_object_name': 'Cold-Chain Envirotainer: Biopharma Vaccines (+2C to +8C)',
            'profile': profile_objs['PROF-SSCC-PALLET'],
            'scheme': scheme_objs['SSCC_18'],
            'verification_token': 'v_sscc_pharma_850002',
            'qr_payload': 'https://verify.globsuite.com/v/v_sscc_pharma_850002',
            'print_count': 3,
            'scan_count': 19,
            'last_location': 'Frankfurt CargoCity South - Pharma Bay 2',
            'status': 'active',
        },
        # Master Cartons
        {
            'identifier_value': 'CTN-2026-0008912',
            'human_readable_text': 'CTN-2026-0008912',
            'object_type': 'carton',
            'linked_object_id': 'SKU-SMT-401',
            'linked_object_name': 'Robotic SMT Controller Assembly Boards (Qty: 25)',
            'profile': profile_objs['PROF-CARTON-128'],
            'scheme': scheme_objs['CODE_128'],
            'verification_token': 'v_ctn_smt_8912',
            'qr_payload': 'https://verify.globsuite.com/v/v_ctn_smt_8912',
            'print_count': 1,
            'scan_count': 6,
            'last_location': 'Warehouse 1 - Pack Station 3',
            'status': 'active',
        },
        {
            'identifier_value': 'CTN-2026-0008913',
            'human_readable_text': 'CTN-2026-0008913',
            'object_type': 'carton',
            'linked_object_id': 'SKU-BATT-402',
            'linked_object_name': 'Lithium-Ion Power Cartridges UN3480 (Qty: 10)',
            'profile': profile_objs['PROF-CARTON-128'],
            'scheme': scheme_objs['CODE_128'],
            'verification_token': 'v_ctn_batt_8913',
            'qr_payload': 'https://verify.globsuite.com/v/v_ctn_batt_8913',
            'print_count': 1,
            'scan_count': 5,
            'last_location': 'Dangerous Goods Segregation Area A',
            'status': 'active',
        },
        # Warehouse Storage Bin
        {
            'identifier_value': 'LOC-WH1-A04-B02',
            'human_readable_text': 'LOC-WH1-A04-B02',
            'object_type': 'location_bin',
            'linked_object_id': 'BIN-A04-B02',
            'linked_object_name': 'High-Bay Rack Aisle 04 Level 02 Tier B',
            'profile': profile_objs['PROF-LOCATION-BIN'],
            'scheme': scheme_objs['CODE_128'],
            'verification_token': 'v_loc_wh1_a04_b02',
            'qr_payload': 'https://verify.globsuite.com/v/v_loc_wh1_a04_b02',
            'print_count': 2,
            'scan_count': 42,
            'last_location': 'Warehouse 1 Sector A',
            'status': 'active',
        },
        # Shipping Container ISO
        {
            'identifier_value': 'MSKU-982140-5',
            'human_readable_text': 'MSKU 982140 [5]',
            'object_type': 'container',
            'linked_object_id': 'CONT-MSKU-982140',
            'linked_object_name': '40ft High Cube ISO Container (BIC Registered)',
            'scheme': scheme_objs['CODE_128'],
            'verification_token': 'v_cont_msku_9821405',
            'qr_payload': 'https://verify.globsuite.com/v/v_cont_msku_9821405',
            'print_count': 1,
            'scan_count': 11,
            'last_location': 'PSA Tanjong Pagar Container Yard',
            'status': 'active',
        },
        # International Shipment QR
        {
            'identifier_value': 'SHP-2026-00841',
            'human_readable_text': 'SHP-2026-00841 (SGSIN -> USLAX)',
            'object_type': 'shipment_job',
            'linked_object_id': 'BKG-2026-00841',
            'linked_object_name': 'Trans-Pacific Ocean Freight: Maersk Mc-Kinney Moller',
            'profile': profile_objs['PROF-SHIPMENT-QR'],
            'scheme': scheme_objs['QR_CODE'],
            'verification_token': 'v_shp_pacific_841',
            'qr_payload': 'https://verify.globsuite.com/v/v_shp_pacific_841',
            'print_count': 4,
            'scan_count': 28,
            'last_location': 'Pacific Corridor Transit',
            'status': 'active',
        },
    ]

    ident_objs = {}
    for id_data in identifiers_data:
        obj, _ = BarqrIdentifier.objects.update_or_create(
            identifier_value=id_data['identifier_value'],
            defaults={**id_data, 'company': company}
        )
        ident_objs[id_data['identifier_value']] = obj
    print(f"  ✓ Seeded {len(ident_objs)} Master Identifiers")

    # 4. Label Templates
    templates_data = [
        {
            'template_code': 'TPL-GS1-PALLET-4X6',
            'name': 'GS1-128 International Pallet Label (4x6 in)',
            'object_type': 'pallet_sscc',
            'width_mm': 101.6,
            'height_mm': 152.4,
            'orientation': 'portrait',
            'target_dpi': 203,
            'output_format': 'pdf',
            'layout_json': {
                'header': 'LOGISTICS SHIPPING UNIT',
                'barcode_symbology': 'GS1-128',
                'human_readable': True,
                'fields': ['SSCC', 'Customer', 'Destination', 'Weight', 'CBM', 'Carrier']
            }
        },
        {
            'template_code': 'TPL-CARTON-4X4',
            'name': 'Warehouse Carton Shipping Tag (4x4 in)',
            'object_type': 'carton',
            'width_mm': 101.6,
            'height_mm': 101.6,
            'orientation': 'portrait',
            'target_dpi': 203,
            'output_format': 'pdf',
            'layout_json': {
                'header': 'MASTER CARTON IDENTIFIER',
                'barcode_symbology': 'Code 128',
                'fields': ['Carton ID', 'Order Reference', 'Piece Count', 'Gross Weight']
            }
        },
        {
            'template_code': 'TPL-SHELF-BIN-2X1',
            'name': 'Storage Bin Shelf Edge Label (2x1 in)',
            'object_type': 'location_bin',
            'width_mm': 50.8,
            'height_mm': 25.4,
            'orientation': 'landscape',
            'target_dpi': 203,
            'output_format': 'pdf',
            'layout_json': {
                'header': 'BIN LOCATION',
                'barcode_symbology': 'Code 128',
                'fields': ['Bin Code', 'Aisle', 'Tier']
            }
        },
    ]

    template_objs = {}
    for td in templates_data:
        obj, _ = BarqrLabelTemplate.objects.update_or_create(
            template_code=td['template_code'],
            defaults={**td, 'company': company}
        )
        template_objs[td['template_code']] = obj
    print(f"  ✓ Seeded {len(template_objs)} Label Templates")

    # 5. Print Jobs
    print_jobs_data = [
        {
            'job_number': 'PRN-20261130-001',
            'template': template_objs['TPL-GS1-PALLET-4X6'],
            'identifier': ident_objs['0000850006000000018'],
            'target_printer': 'Zebra ZT411 - Primary Outbound Dock 4',
            'printer_ip': '192.168.10.42',
            'copies': 2,
            'is_reprint': False,
            'status': 'completed',
            'completed_at': timezone.now() - timedelta(hours=3),
        },
        {
            'job_number': 'PRN-20261130-002',
            'template': template_objs['TPL-CARTON-4X4'],
            'identifier': ident_objs['CTN-2026-0008912'],
            'target_printer': 'Sato CL4NX - Packing Station 2',
            'printer_ip': '192.168.10.55',
            'copies': 1,
            'is_reprint': True,
            'reprint_reason': 'Thermal printhead scratch on original barcode. Approved by supervisor.',
            'status': 'completed',
            'completed_at': timezone.now() - timedelta(hours=2),
        },
    ]

    for pjd in print_jobs_data:
        BarqrPrintJob.objects.update_or_create(
            job_number=pjd['job_number'],
            defaults={**pjd, 'operator': user}
        )
    print(f"  ✓ Seeded Print Queue Jobs")

    # 6. Scan Events
    scans_data = [
        {
            'event_number': 'SCN-20261130-901',
            'scanned_raw_value': '(00) 0 0850006 000000001 8',
            'identifier': ident_objs['0000850006000000018'],
            'event_type': 'dock_loading',
            'workflow_task_id': 'LOAD-MSK-841',
            'facility_name': 'PSA Tuas Terminal',
            'location_bin': 'Berth 4 Crane Bay',
            'scan_input_method': 'bluetooth_laser',
            'scan_result': 'valid',
            'validation_message': 'Pallet Loaded to Container MSKU-982140-5',
            'client_timestamp': timezone.now() - timedelta(hours=4),
            'idempotency_key': 'IDEM-SCN-901',
        },
        {
            'event_number': 'SCN-20261130-902',
            'scanned_raw_value': 'CTN-2026-0008912',
            'identifier': ident_objs['CTN-2026-0008912'],
            'event_type': 'palletization',
            'workflow_task_id': 'PALLET-BUILD-01',
            'facility_name': 'Singapore Warehouse 1',
            'location_bin': 'Pack Staging Area B',
            'scan_input_method': 'camera_mobile',
            'scan_result': 'valid',
            'validation_message': 'Carton Aggregated to Pallet SSCC-0000850006000000018',
            'client_timestamp': timezone.now() - timedelta(hours=6),
            'idempotency_key': 'IDEM-SCN-902',
        },
    ]

    for sc in scans_data:
        BarqrScanEvent.objects.update_or_create(
            event_number=sc['event_number'],
            defaults={**sc, 'operator': user}
        )
    print(f"  ✓ Seeded Scan Events")

    # 7. Handling Unit Aggregation Relations
    BarqrHandlingUnitRelation.objects.update_or_create(
        parent_identifier=ident_objs['MSKU-982140-5'],
        child_identifier=ident_objs['0000850006000000018'],
        defaults={
            'relation_type': 'pallet_in_container',
            'quantity': 1,
            'is_aggregated': True,
            'operator': user
        }
    )
    BarqrHandlingUnitRelation.objects.update_or_create(
        parent_identifier=ident_objs['0000850006000000018'],
        child_identifier=ident_objs['CTN-2026-0008912'],
        defaults={
            'relation_type': 'carton_on_pallet',
            'quantity': 1,
            'is_aggregated': True,
            'operator': user
        }
    )
    print(f"  ✓ Seeded Handling Unit Hierarchy (Genealogy)")

    # 8. Exception Cases
    BarqrExceptionCase.objects.update_or_create(
        case_number='EXC-20261130-001',
        defaults={
            'exception_type': 'duplicate_scan',
            'severity': 'low',
            'scanned_value': 'CTN-2026-0008912',
            'description': 'Operator scanned carton barcode twice within 1.2 seconds at packing station.',
            'resolution_status': 'resolved',
            'resolution_notes': 'Auto-resolved by idempotency cooldown rule.',
            'assigned_to': user,
            'resolved_at': timezone.now() - timedelta(hours=2)
        }
    )
    BarqrExceptionCase.objects.update_or_create(
        case_number='EXC-20261130-002',
        defaults={
            'exception_type': 'wrong_facility',
            'severity': 'high',
            'scanned_value': 'CTN-UNKNOWN-9924',
            'description': 'Unregistered carton scanned at Inbound Gate. Package belongs to 3PL Partner facility.',
            'resolution_status': 'open',
            'assigned_to': user
        }
    )
    print(f"  ✓ Seeded Exception Cases")

    # 9. Hardware Devices
    devices_data = [
        {
            'device_uuid': 'DEV-ZEBRA-TC57-01',
            'device_name': 'Zebra TC57 - Inbound Receiving #1',
            'device_model': 'Zebra TC57 Android 13',
            'device_type': 'handheld_terminal',
            'assigned_facility': 'Singapore Port Terminal',
            'battery_level': 88,
            'is_online': True,
        },
        {
            'device_uuid': 'DEV-HONEYWELL-CT40-02',
            'device_name': 'Honeywell CT40 - Forklift Staging #4',
            'device_model': 'Honeywell CT40 XP',
            'device_type': 'tablet_mount',
            'assigned_facility': 'Warehouse 1 Sector A',
            'battery_level': 94,
            'is_online': True,
        },
    ]

    for dev in devices_data:
        BarqrDevice.objects.update_or_create(
            device_uuid=dev['device_uuid'],
            defaults=dev
        )
    print(f"  ✓ Seeded Registered Hardware Devices")

    # 10. Public Verifications
    BarqrPublicVerification.objects.update_or_create(
        verification_token='v_shp_pacific_841',
        defaults={
            'public_title': 'International Pacific Cargo Waybill Verification',
            'shipment_reference': 'SHP-2026-00841',
            'origin_country': 'Singapore (SGSIN)',
            'destination_country': 'United States (USLAX)',
            'current_milestone': 'Vessel In Transit (Pacific Express)',
            'verified_issuer': 'GlobSuite International Verified Gateway',
            'access_count': 18,
            'is_active': True,
        }
    )
    print(f"  ✓ Seeded Public QR Verification Records")

    print("✨ Barcode & QR Code Management System (BARQR) seed data successfully finished!")


if __name__ == '__main__':
    seed_barqr_data()

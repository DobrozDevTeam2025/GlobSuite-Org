import os
import sys
import django
from decimal import Decimal
from datetime import date, timedelta
from django.utils import timezone

# Setup Django if standalone
if __name__ == '__main__':
    sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    django.setup()

from django.contrib.auth import get_user_model
from apps.companies.models import Company
from apps.cbm.cbm_models import (
    CbmEnquiry,
    CbmQuotation,
    CbmBooking,
    CbmCargoLine,
    CbmCapacityHold,
    CbmCarrierSubmission,
    CbmCutoffSchedule,
    CbmDocument,
    CbmAmendment,
    CbmHandover
)

User = get_user_model()


def seed_cbm_data():
    print("🌱 Seeding Cargo Booking Management (CBM) enterprise data...")

    # Fetch default company & user
    company = Company.objects.filter(is_deleted=False).first()
    user = User.objects.filter(is_superuser=True).first() or User.objects.first()

    today = date.today()

    # 1. Enquiries
    enquiries_data = [
        {
            'enquiry_number': 'ENQ-2026-00311',
            'customer_name': 'Global Tech Distribution AG',
            'customer_email': 'logistics@globaltech.de',
            'customer_phone': '+49 69 98765432',
            'transport_mode': 'ocean_fcl',
            'service_level': 'standard',
            'origin_location': 'Singapore Logistics Hub',
            'origin_port_code': 'SGSIN',
            'destination_location': 'Los Angeles Gateway Terminal',
            'destination_port_code': 'USLAX',
            'cargo_ready_date': today + timedelta(days=3),
            'target_departure_date': today + timedelta(days=7),
            'incoterm': 'FOB',
            'commodity_summary': 'Precision Electronics & Robotics Components',
            'total_pieces': 850,
            'estimated_gross_weight_kg': Decimal('18400.00'),
            'estimated_volume_cbm': Decimal('62.500'),
            'status': 'accepted',
        },
        {
            'enquiry_number': 'ENQ-2026-00312',
            'customer_name': 'Nordic BioPharm Solutions',
            'customer_email': 'supply@nordicbiopharm.se',
            'customer_phone': '+46 8 55512345',
            'transport_mode': 'air',
            'service_level': 'priority',
            'origin_location': 'Frankfurt CargoCity South',
            'origin_port_code': 'FRA',
            'destination_location': 'Chicago O\'Hare International',
            'destination_port_code': 'ORD',
            'cargo_ready_date': today + timedelta(days=1),
            'target_departure_date': today + timedelta(days=2),
            'incoterm': 'CIF',
            'commodity_summary': 'Temperature Sensitive Vaccines (+2C to +8C)',
            'total_pieces': 120,
            'estimated_gross_weight_kg': Decimal('3250.00'),
            'estimated_volume_cbm': Decimal('14.200'),
            'is_temperature_controlled': True,
            'temperature_min_c': Decimal('2.0'),
            'temperature_max_c': Decimal('8.0'),
            'status': 'accepted',
        },
        {
            'enquiry_number': 'ENQ-2026-00313',
            'customer_name': 'Apex Retail Sourcing Ltd',
            'customer_email': 'freight@apexretail.hk',
            'customer_phone': '+852 28901234',
            'transport_mode': 'ocean_lcl',
            'service_level': 'standard',
            'origin_location': 'Shanghai Pudong Logistics Park',
            'origin_port_code': 'CNSHA',
            'destination_location': 'Rotterdam Maasvlakte CFS',
            'destination_port_code': 'NLRTM',
            'cargo_ready_date': today + timedelta(days=5),
            'target_departure_date': today + timedelta(days=10),
            'incoterm': 'FCA',
            'commodity_summary': 'Apparel & Sustainable Footwear',
            'total_pieces': 420,
            'estimated_gross_weight_kg': Decimal('4800.00'),
            'estimated_volume_cbm': Decimal('22.800'),
            'status': 'quoted',
        },
    ]

    enquiry_objs = {}
    for ed in enquiries_data:
        enq, _ = CbmEnquiry.objects.update_or_create(
            enquiry_number=ed['enquiry_number'],
            defaults={**ed, 'company': company, 'assigned_to': user}
        )
        enquiry_objs[enq.enquiry_number] = enq

    print(f"  ✓ Seeded {len(enquiry_objs)} Enquiries")

    # 2. Quotations
    quotes_data = [
        {
            'enquiry': enquiry_objs['ENQ-2026-00311'],
            'quotation_number': 'QT-2026-00511',
            'version': 1,
            'carrier_name': 'Maersk Line',
            'routing_details': 'Direct Pacific Express Loop (SGSIN - USLAX)',
            'base_freight_usd': Decimal('3400.00'),
            'fuel_surcharge_usd': Decimal('520.00'),
            'security_surcharge_usd': Decimal('150.00'),
            'terminal_handling_usd': Decimal('380.00'),
            'other_charges_usd': Decimal('120.00'),
            'total_quoted_amount': Decimal('4570.00'),
            'currency': 'USD',
            'estimated_transit_days': 16,
            'valid_until': today + timedelta(days=14),
            'status': 'accepted',
            'accepted_at': timezone.now() - timedelta(days=1),
        },
        {
            'enquiry': enquiry_objs['ENQ-2026-00312'],
            'quotation_number': 'QT-2026-00512',
            'version': 1,
            'carrier_name': 'Lufthansa Cargo',
            'routing_details': 'LH8220 Direct Maindeck Pharma Flight',
            'base_freight_usd': Decimal('6800.00'),
            'fuel_surcharge_usd': Decimal('920.00'),
            'security_surcharge_usd': Decimal('240.00'),
            'terminal_handling_usd': Decimal('410.00'),
            'other_charges_usd': Decimal('350.00'),
            'total_quoted_amount': Decimal('8720.00'),
            'currency': 'USD',
            'estimated_transit_days': 1,
            'valid_until': today + timedelta(days=7),
            'status': 'accepted',
            'accepted_at': timezone.now() - timedelta(hours=12),
        },
    ]

    quote_objs = {}
    for qd in quotes_data:
        q, _ = CbmQuotation.objects.update_or_create(
            quotation_number=qd['quotation_number'],
            defaults=qd
        )
        quote_objs[q.quotation_number] = q

    print(f"  ✓ Seeded {len(quote_objs)} Quotations")

    # 3. Master Bookings across Modes
    bookings_data = [
        {
            'booking_number': 'BKG-2026-00841',
            'quotation': quote_objs['QT-2026-00511'],
            'enquiry': enquiry_objs['ENQ-2026-00311'],
            'customer_name': 'Global Tech Distribution AG',
            'customer_reference_po': 'PO-GT-88492',
            'carrier_name': 'Maersk Line',
            'carrier_booking_number': 'MSK-7841920',
            'transport_mode': 'ocean_fcl',
            'service_level': 'standard',
            'origin_location': 'Singapore Port Terminal',
            'origin_port_code': 'SGSIN',
            'destination_location': 'Los Angeles Pier 400',
            'destination_port_code': 'USLAX',
            'cargo_ready_date': today + timedelta(days=2),
            'requested_departure_date': today + timedelta(days=5),
            'confirmed_departure_date': today + timedelta(days=5),
            'estimated_arrival_date': today + timedelta(days=21),
            'shipper_name': 'Apex Precision Manufacturing Singapore Pte',
            'consignee_name': 'Global Tech Distribution USA LLC',
            'payment_term': 'prepaid',
            'total_pieces': 850,
            'total_gross_weight_kg': Decimal('18400.00'),
            'total_net_weight_kg': Decimal('16900.00'),
            'total_volume_cbm': Decimal('62.500'),
            'chargeable_weight_kg': Decimal('62500.00'),
            'vessel_name': 'Maersk Mc-Kinney Moller',
            'voyage_number': '2604W',
            'equipment_size_type': '40HC',
            'equipment_quantity': 1,
            'empty_pickup_depot': 'PSA Tuas Depot Singapore',
            'laden_gatein_terminal': 'PSA Tanjong Pagar Berth 4',
            'lifecycle_status': 'confirmed',
            'capacity_status': 'confirmed',
            'readiness_status': 'cargo_ready',
            'cutoff_risk': 'normal',
            'handover_status': 'ready',
            'total_cost_usd': Decimal('3950.00'),
            'client_price_usd': Decimal('4570.00'),
            'estimated_margin_usd': Decimal('620.00'),
        },
        {
            'booking_number': 'BKG-2026-00842',
            'quotation': quote_objs['QT-2026-00512'],
            'enquiry': enquiry_objs['ENQ-2026-00312'],
            'customer_name': 'Nordic BioPharm Solutions',
            'customer_reference_po': 'PO-NBP-00914',
            'carrier_name': 'Lufthansa Cargo',
            'carrier_booking_number': '020-LH-491028',
            'transport_mode': 'air',
            'service_level': 'priority',
            'origin_location': 'Frankfurt CargoCity South',
            'origin_port_code': 'FRA',
            'destination_location': 'Chicago O\'Hare International',
            'destination_port_code': 'ORD',
            'cargo_ready_date': today + timedelta(days=1),
            'requested_departure_date': today + timedelta(days=2),
            'confirmed_departure_date': today + timedelta(days=2),
            'estimated_arrival_date': today + timedelta(days=3),
            'shipper_name': 'BioPharma Europa GmbH',
            'consignee_name': 'Midwest Clinical Distribution Center',
            'payment_term': 'prepaid',
            'total_pieces': 120,
            'total_gross_weight_kg': Decimal('3250.00'),
            'total_net_weight_kg': Decimal('3050.00'),
            'total_volume_cbm': Decimal('14.200'),
            'chargeable_weight_kg': Decimal('3250.00'),
            'airline_name': 'Lufthansa Cargo',
            'flight_number': 'LH8220',
            'mawb_number': '020-94817263',
            'lifecycle_status': 'confirmed',
            'capacity_status': 'confirmed',
            'readiness_status': 'cargo_ready',
            'cutoff_risk': 'warning',
            'handover_status': 'not_started',
            'total_cost_usd': Decimal('7800.00'),
            'client_price_usd': Decimal('8720.00'),
            'estimated_margin_usd': Decimal('920.00'),
        },
        {
            'booking_number': 'BKG-2026-00843',
            'customer_name': 'Apex Retail Sourcing Ltd',
            'customer_reference_po': 'PO-ARS-4412',
            'carrier_name': 'MSC Mediterranean Shipping Co',
            'carrier_booking_number': 'MSC-SH-22910',
            'transport_mode': 'ocean_lcl',
            'service_level': 'standard',
            'origin_location': 'Shanghai Pudong Logistics Park',
            'origin_port_code': 'CNSHA',
            'destination_location': 'Rotterdam Maasvlakte CFS',
            'destination_port_code': 'NLRTM',
            'cargo_ready_date': today + timedelta(days=4),
            'requested_departure_date': today + timedelta(days=8),
            'shipper_name': 'Eastern Textile Manufacturing Ltd',
            'consignee_name': 'Apex Retail European Distribution',
            'payment_term': 'prepaid',
            'total_pieces': 420,
            'total_gross_weight_kg': Decimal('4800.00'),
            'total_net_weight_kg': Decimal('4500.00'),
            'total_volume_cbm': Decimal('22.800'),
            'chargeable_weight_kg': Decimal('22800.00'),
            'vessel_name': 'MSC Isabella',
            'voyage_number': 'IS2608E',
            'equipment_size_type': 'LCL Consolidation',
            'equipment_quantity': 1,
            'empty_pickup_depot': 'Shanghai CFS Station 3',
            'laden_gatein_terminal': 'Waigaoqiao Terminal 2',
            'lifecycle_status': 'submitted_to_carrier',
            'capacity_status': 'pending_carrier_response',
            'readiness_status': 'cargo_pending',
            'cutoff_risk': 'normal',
            'handover_status': 'not_started',
            'total_cost_usd': Decimal('2100.00'),
            'client_price_usd': Decimal('2650.00'),
            'estimated_margin_usd': Decimal('550.00'),
        },
        {
            'booking_number': 'BKG-2026-00844',
            'customer_name': 'Gulf Petrochemical Logistics',
            'customer_reference_po': 'PO-GPL-9921',
            'carrier_name': 'DHL Freight Road Network',
            'carrier_booking_number': 'DHL-RD-09924',
            'transport_mode': 'road',
            'service_level': 'express',
            'origin_location': 'Jebel Ali Free Zone, Dubai',
            'origin_port_code': 'AEJEA',
            'destination_location': 'Riyadh Dry Port & Logistics Hub',
            'destination_port_code': 'SARUH',
            'cargo_ready_date': today + timedelta(days=1),
            'requested_departure_date': today + timedelta(days=2),
            'shipper_name': 'Emirates Specialty Polymers FZE',
            'consignee_name': 'Saudi Advanced Industrial Corp',
            'payment_term': 'prepaid',
            'total_pieces': 48,
            'total_gross_weight_kg': Decimal('14200.00'),
            'total_net_weight_kg': Decimal('13500.00'),
            'total_volume_cbm': Decimal('42.000'),
            'chargeable_weight_kg': Decimal('14200.00'),
            'equipment_size_type': '40ft Semi-Trailer / Curtain-side',
            'equipment_quantity': 1,
            'lifecycle_status': 'provisionally_held',
            'capacity_status': 'provisionally_held',
            'readiness_status': 'cargo_ready',
            'cutoff_risk': 'critical',
            'handover_status': 'not_started',
            'total_cost_usd': Decimal('3200.00'),
            'client_price_usd': Decimal('3900.00'),
            'estimated_margin_usd': Decimal('700.00'),
        },
        {
            'booking_number': 'BKG-2026-00845',
            'customer_name': 'Tokai Semiconductor Corp',
            'customer_reference_po': 'PO-TSC-7714',
            'carrier_name': 'Emirates SkyCargo',
            'carrier_booking_number': '176-EK-882014',
            'transport_mode': 'air',
            'service_level': 'priority',
            'origin_location': 'Tokyo Haneda Cargo Center',
            'origin_port_code': 'HND',
            'destination_location': 'London Heathrow World Cargo Center',
            'destination_port_code': 'LHR',
            'cargo_ready_date': today + timedelta(days=1),
            'requested_departure_date': today + timedelta(days=2),
            'confirmed_departure_date': today + timedelta(days=2),
            'estimated_arrival_date': today + timedelta(days=3),
            'shipper_name': 'Tokai Silicon Works Inc',
            'consignee_name': 'Cambridge High Performance Compute Ltd',
            'payment_term': 'prepaid',
            'total_pieces': 35,
            'total_gross_weight_kg': Decimal('1150.00'),
            'total_net_weight_kg': Decimal('980.00'),
            'total_volume_cbm': Decimal('7.800'),
            'chargeable_weight_kg': Decimal('1300.00'),
            'airline_name': 'Emirates SkyCargo',
            'flight_number': 'EK319',
            'mawb_number': '176-44910283',
            'lifecycle_status': 'confirmed',
            'capacity_status': 'confirmed',
            'readiness_status': 'cargo_ready',
            'cutoff_risk': 'normal',
            'handover_status': 'ready',
            'total_cost_usd': Decimal('4900.00'),
            'client_price_usd': Decimal('5850.00'),
            'estimated_margin_usd': Decimal('950.00'),
        },
        {
            'booking_number': 'BKG-2026-00846',
            'customer_name': 'Central European Automotive Parts',
            'customer_reference_po': 'PO-CEAP-312',
            'carrier_name': 'DB Cargo Intermodal',
            'carrier_booking_number': 'DBC-PL-8812',
            'transport_mode': 'rail',
            'service_level': 'standard',
            'origin_location': 'Hamburg Waltershof Rail Terminal',
            'origin_port_code': 'DEHAM',
            'destination_location': 'Warsaw Pruszkow Rail Gateway',
            'destination_port_code': 'PLWAW',
            'cargo_ready_date': today + timedelta(days=3),
            'requested_departure_date': today + timedelta(days=5),
            'shipper_name': 'Hamburg Gearbox Systems GmbH',
            'consignee_name': 'Polski Auto Montaz Sp z o.o.',
            'payment_term': 'prepaid',
            'total_pieces': 320,
            'total_gross_weight_kg': Decimal('22500.00'),
            'total_net_weight_kg': Decimal('21000.00'),
            'total_volume_cbm': Decimal('58.000'),
            'chargeable_weight_kg': Decimal('22500.00'),
            'equipment_size_type': '40ft High Cube ISO Container',
            'equipment_quantity': 1,
            'lifecycle_status': 'approved',
            'capacity_status': 'provisionally_held',
            'readiness_status': 'cargo_pending',
            'cutoff_risk': 'normal',
            'handover_status': 'not_started',
            'total_cost_usd': Decimal('1850.00'),
            'client_price_usd': Decimal('2300.00'),
            'estimated_margin_usd': Decimal('450.00'),
        },
        {
            'booking_number': 'BKG-2026-00847',
            'customer_name': 'Trans-Pacific Medical Instruments',
            'customer_reference_po': 'PO-TPMI-552',
            'carrier_name': 'Korean Air Cargo + Ocean Feeder',
            'transport_mode': 'multimodal',
            'service_level': 'express',
            'origin_location': 'Jebel Ali Free Zone Port',
            'origin_port_code': 'AEJEA',
            'destination_location': 'New York JFK Cargo Hub',
            'destination_port_code': 'USJFK',
            'cargo_ready_date': today + timedelta(days=2),
            'requested_departure_date': today + timedelta(days=4),
            'shipper_name': 'Dubai Medical Devices Mfg',
            'consignee_name': 'Manhattan Diagnostic Hospitals Inc',
            'payment_term': 'prepaid',
            'total_pieces': 80,
            'total_gross_weight_kg': Decimal('2800.00'),
            'total_net_weight_kg': Decimal('2500.00'),
            'total_volume_cbm': Decimal('12.500'),
            'chargeable_weight_kg': Decimal('2800.00'),
            'lifecycle_status': 'pending_approval',
            'capacity_status': 'pending_carrier_response',
            'readiness_status': 'cargo_pending',
            'cutoff_risk': 'normal',
            'handover_status': 'not_started',
            'total_cost_usd': Decimal('6200.00'),
            'client_price_usd': Decimal('7400.00'),
            'estimated_margin_usd': Decimal('1200.00'),
        },
        {
            'booking_number': 'BKG-2026-00848',
            'customer_name': 'Latin American Solar Technology',
            'customer_reference_po': 'PO-LAST-1092',
            'carrier_name': 'CMA CGM',
            'carrier_booking_number': 'CMA-BR-77192',
            'transport_mode': 'ocean_fcl',
            'service_level': 'standard',
            'origin_location': 'Busan New Port',
            'origin_port_code': 'KRPUS',
            'destination_location': 'Santos Container Terminal',
            'destination_port_code': 'BRSSZ',
            'cargo_ready_date': today - timedelta(days=5),
            'requested_departure_date': today - timedelta(days=2),
            'confirmed_departure_date': today - timedelta(days=2),
            'estimated_arrival_date': today + timedelta(days=28),
            'shipper_name': 'Hanwha Solar Solutions Korea',
            'consignee_name': 'Solar do Brasil Equipamentos Ltda',
            'payment_term': 'prepaid',
            'total_pieces': 640,
            'total_gross_weight_kg': Decimal('21800.00'),
            'total_net_weight_kg': Decimal('20500.00'),
            'total_volume_cbm': Decimal('65.000'),
            'chargeable_weight_kg': Decimal('65000.00'),
            'vessel_name': 'CMA CGM Jacques Saade',
            'voyage_number': 'JS2601W',
            'equipment_size_type': '40HC',
            'equipment_quantity': 1,
            'empty_pickup_depot': 'Busan New Port Container Depot',
            'laden_gatein_terminal': 'PNIT Terminal Berth 2',
            'lifecycle_status': 'handed_over',
            'capacity_status': 'confirmed',
            'readiness_status': 'cargo_ready',
            'cutoff_risk': 'normal',
            'handover_status': 'completed',
            'total_cost_usd': Decimal('4200.00'),
            'client_price_usd': Decimal('4950.00'),
            'estimated_margin_usd': Decimal('750.00'),
        },
    ]

    booking_objs = {}
    for bd in bookings_data:
        b, _ = CbmBooking.objects.update_or_create(
            booking_number=bd['booking_number'],
            defaults={**bd, 'company': company, 'created_by': user, 'approved_by': user, 'approved_at': timezone.now()}
        )
        booking_objs[b.booking_number] = b

    print(f"  ✓ Seeded {len(booking_objs)} Bookings")

    # 4. Cargo Lines
    cargo_lines_data = [
        # For BKG-2026-00841 (Ocean FCL)
        {
            'booking': booking_objs['BKG-2026-00841'],
            'line_number': 1,
            'commodity_name': 'Robotic SMT PCB Assembly Modules',
            'hs_code': '8479.89.90',
            'package_type': 'pallet',
            'quantity_pieces': 400,
            'gross_weight_kg': Decimal('9200.00'),
            'net_weight_kg': Decimal('8500.00'),
            'length_cm': Decimal('120.0'),
            'width_cm': Decimal('80.0'),
            'height_cm': Decimal('140.0'),
            'calculated_cbm': Decimal('32.000'),
            'volumetric_weight_kg': Decimal('32000.00'),
            'chargeable_weight_kg': Decimal('32000.00'),
            'is_stackable': True,
            'is_fragile': True,
            'shipping_marks': 'GT-LAX-BOX 1/400',
        },
        {
            'booking': booking_objs['BKG-2026-00841'],
            'line_number': 2,
            'commodity_name': 'Industrial Lithium-Ion Power Storage Cartridges',
            'hs_code': '8507.60.00',
            'package_type': 'crate',
            'quantity_pieces': 450,
            'gross_weight_kg': Decimal('9200.00'),
            'net_weight_kg': Decimal('8400.00'),
            'length_cm': Decimal('100.0'),
            'width_cm': Decimal('80.0'),
            'height_cm': Decimal('120.0'),
            'calculated_cbm': Decimal('30.500'),
            'volumetric_weight_kg': Decimal('30500.00'),
            'chargeable_weight_kg': Decimal('30500.00'),
            'is_stackable': False,
            'is_dangerous_goods': True,
            'dg_un_number': 'UN3480',
            'dg_class': 'Class 9',
            'dg_packing_group': 'II',
            'shipping_marks': 'GT-LAX-LITH 401/850',
        },
        # For BKG-2026-00842 (Air Cargo Pharma)
        {
            'booking': booking_objs['BKG-2026-00842'],
            'line_number': 1,
            'commodity_name': 'Temperature-Controlled Biopharmaceutical Vials in Envirotainer',
            'hs_code': '3002.20.00',
            'package_type': 'pallet',
            'quantity_pieces': 120,
            'gross_weight_kg': Decimal('3250.00'),
            'net_weight_kg': Decimal('3050.00'),
            'length_cm': Decimal('120.0'),
            'width_cm': Decimal('100.0'),
            'height_cm': Decimal('150.0'),
            'calculated_cbm': Decimal('14.200'),
            'volumetric_weight_kg': Decimal('2366.67'),
            'chargeable_weight_kg': Decimal('3250.00'),
            'is_stackable': False,
            'is_fragile': True,
            'shipping_marks': 'NBP-ORD-TEMP (+2C to +8C)',
        },
    ]

    for cld in cargo_lines_data:
        CbmCargoLine.objects.update_or_create(
            booking=cld['booking'],
            line_number=cld['line_number'],
            defaults=cld
        )

    print(f"  ✓ Seeded Cargo Lines")

    # 5. Capacity Holds
    CbmCapacityHold.objects.update_or_create(
        hold_reference='HLD-00844-DHL',
        defaults={
            'booking': booking_objs['BKG-2026-00844'],
            'carrier_name': 'DHL Freight Road Network',
            'held_pieces': 48,
            'held_weight_kg': Decimal('14200.00'),
            'held_volume_cbm': Decimal('42.000'),
            'equipment_type': '40ft Semi-Trailer / Curtain-side',
            'equipment_quantity': 1,
            'expires_at': timezone.now() + timedelta(hours=18),
            'status': 'active',
        }
    )
    CbmCapacityHold.objects.update_or_create(
        hold_reference='HLD-00841-MSK',
        defaults={
            'booking': booking_objs['BKG-2026-00841'],
            'carrier_name': 'Maersk Line',
            'held_pieces': 850,
            'held_weight_kg': Decimal('62500.00'),
            'held_volume_cbm': Decimal('62.500'),
            'equipment_type': '40HC',
            'equipment_quantity': 1,
            'expires_at': timezone.now() + timedelta(days=2),
            'status': 'confirmed',
            'confirmed_at': timezone.now() - timedelta(hours=6),
        }
    )
    print("  ✓ Seeded Capacity Holds")

    # 6. Cut-Off Schedules
    CbmCutoffSchedule.objects.update_or_create(
        booking=booking_objs['BKG-2026-00841'],
        defaults={
            'cargo_ready_datetime': timezone.now() + timedelta(days=2),
            'documentation_cutoff': timezone.now() + timedelta(days=3),
            'vgm_cutoff': timezone.now() + timedelta(days=4),
            'si_cutoff': timezone.now() + timedelta(days=3, hours=12),
            'cy_cutoff': timezone.now() + timedelta(days=4, hours=18),
            'departure_datetime': timezone.now() + timedelta(days=5),
            'overall_status': 'normal',
        }
    )
    CbmCutoffSchedule.objects.update_or_create(
        booking=booking_objs['BKG-2026-00842'],
        defaults={
            'cargo_ready_datetime': timezone.now() + timedelta(hours=12),
            'documentation_cutoff': timezone.now() + timedelta(hours=18),
            'departure_datetime': timezone.now() + timedelta(days=2),
            'overall_status': 'warning',
        }
    )
    print("  ✓ Seeded Cutoff Schedules")

    # 7. Carrier Submissions
    CbmCarrierSubmission.objects.update_or_create(
        external_transaction_id='TXN-MSK-2026-99120',
        defaults={
            'booking': booking_objs['BKG-2026-00841'],
            'carrier_code': 'MAEU',
            'carrier_name': 'Maersk Line',
            'channel': 'api',
            'submitted_at': timezone.now() - timedelta(hours=24),
            'response_received_at': timezone.now() - timedelta(hours=22),
            'carrier_response_status': 'confirmed',
            'carrier_confirmation_number': 'MSK-7841920',
            'response_message': 'Maersk Pacific Loop 4 Space Confirmed. Equipment Allocated at PSA Tuas.',
            'verified_by_user': user,
        }
    )
    CbmCarrierSubmission.objects.update_or_create(
        external_transaction_id='TXN-LH-2026-8812',
        defaults={
            'booking': booking_objs['BKG-2026-00842'],
            'carrier_code': 'LH',
            'carrier_name': 'Lufthansa Cargo',
            'channel': 'api',
            'submitted_at': timezone.now() - timedelta(hours=14),
            'response_received_at': timezone.now() - timedelta(hours=13),
            'carrier_response_status': 'confirmed',
            'carrier_confirmation_number': '020-LH-491028',
            'response_message': 'Maindeck Space Confirmed on LH8220 (FRA-ORD). Pharma Temp Control Active.',
            'verified_by_user': user,
        }
    )
    print("  ✓ Seeded Carrier Submissions")

    # 8. Documents
    CbmDocument.objects.update_or_create(
        booking=booking_objs['BKG-2026-00841'],
        document_type='booking_confirmation',
        defaults={
            'document_name': 'Maersk_Booking_Confirmation_MSK7841920.pdf',
            'file_url': '/documents/cbm/Maersk_MSK7841920_Confirm.pdf',
            'file_size_kb': 285,
            'version': 1,
            'status': 'approved',
            'uploaded_by': user,
        }
    )
    CbmDocument.objects.update_or_create(
        booking=booking_objs['BKG-2026-00841'],
        document_type='dg_declaration',
        defaults={
            'document_name': 'IMO_Dangerous_Goods_Declaration_UN3480.pdf',
            'file_url': '/documents/cbm/DGD_UN3480_Signed.pdf',
            'file_size_kb': 412,
            'version': 1,
            'status': 'approved',
            'uploaded_by': user,
        }
    )
    CbmDocument.objects.update_or_create(
        booking=booking_objs['BKG-2026-00842'],
        document_type='air_waybill',
        defaults={
            'document_name': 'MAWB_020_94817263_Lufthansa.pdf',
            'file_url': '/documents/cbm/MAWB_020_94817263.pdf',
            'file_size_kb': 340,
            'version': 1,
            'status': 'approved',
            'uploaded_by': user,
        }
    )
    print("  ✓ Seeded Documents")

    # 9. Handover record for completed booking
    CbmHandover.objects.update_or_create(
        handover_number='HND-2026-00848',
        defaults={
            'booking': booking_objs['BKG-2026-00848'],
            'target_module': 'shipment_tracking',
            'created_shipment_id': 'SHP-2026-00848',
            'handover_operator': user,
            'transferred_payload_summary': {
                'booking_number': 'BKG-2026-00848',
                'customer': 'Latin American Solar Technology',
                'carrier': 'CMA CGM',
                'vessel': 'CMA CGM Jacques Saade',
                'voyage': 'JS2601W',
                'origin': 'KRPUS',
                'destination': 'BRSSZ',
                'pieces': 640,
                'gross_weight_kg': '21800.00',
                'cbm': '65.000'
            },
            'status': 'completed',
        }
    )
    print("  ✓ Seeded Handover Record")

    print("✨ Cargo Booking Management (CBM) enterprise data seeding successfully completed!")


if __name__ == '__main__':
    seed_cbm_data()

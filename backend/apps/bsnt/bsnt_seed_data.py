"""
GlobSuite Batch & Serial Number Tracking System (bsnt)
Non-Production Demo Seed Data (Explicitly Marked is_demo_data=True)
"""
from datetime import date, timedelta
from decimal import Decimal
from django.utils import timezone
from apps.bsnt.bsnt_models import (
    BsntProductTrackingPolicy,
    BsntBatch,
    BsntBatchGenealogy,
    BsntSerialNumber,
    BsntTraceabilityEvent,
    BsntInspection,
    BsntCertificate,
    BsntRecallCase,
    BsntRecallAffectedUnit,
    BsntReturnRepair,
    BsntApprovalRequest,
    BsntSensorConditionEvent,
    BsntIdentifierException,
)


def seed_bsnt_demo_data():
    if BsntProductTrackingPolicy.objects.exists():
        return "BSNT demo data already seeded."

    today = timezone.now().date()

    # 1. Tracking Policies
    p_pharma = BsntProductTrackingPolicy.objects.create(
        sku_code='SKU-VAC-900',
        product_name='Biologics Cold-Chain Vaccine Vial (10-Dose)',
        product_category='Pharmaceuticals & Biologics',
        uom='VIAL',
        hs_code='3002.20.00',
        tracking_mode='batch_serial',
        uniqueness_scope='tenant_product',
        allocation_strategy='FEFO',
        min_remaining_shelf_life_days=60,
        expiry_alert_threshold_days=90,
        serial_prefix='VAC-',
        serial_regex=r'^VAC-[0-9]{6,10}$',
        check_digit_rule='none',
        allow_batch_split=True,
        allow_batch_merge=False,
        require_coa_certificate=True,
        require_origin_evidence=True,
        require_cold_chain_iot=True,
        mandatory_fields_json=['manufacturer', 'batch_code', 'serial_number', 'manufacture_date', 'expiry_date', 'coa'],
    )

    p_elec = BsntProductTrackingPolicy.objects.create(
        sku_code='SKU-ECU-402',
        product_name='Automotive ADAS Control Module Gen4',
        product_category='Automotive Electronics',
        uom='UNIT',
        hs_code='8537.10.91',
        tracking_mode='serial',
        uniqueness_scope='manufacturer_product',
        allocation_strategy='FIFO',
        min_remaining_shelf_life_days=0,
        serial_prefix='ECU4-',
        serial_regex=r'^ECU4-[A-Z0-9]{6,12}$',
        allow_batch_split=False,
        allow_batch_merge=False,
        require_origin_evidence=True,
    )

    p_chem = BsntProductTrackingPolicy.objects.create(
        sku_code='SKU-POLY-210',
        product_name='Industrial Aerospace Resin Drum (200L)',
        product_category='Specialty Chemicals',
        uom='DRUM',
        hs_code='3907.30.00',
        tracking_mode='batch',
        uniqueness_scope='tenant_product',
        allocation_strategy='FEFO',
        min_remaining_shelf_life_days=45,
        allow_batch_split=True,
        allow_batch_merge=True,
        require_coa_certificate=True,
    )

    # 2. Batches
    b_raw = BsntBatch.objects.create(
        policy=p_pharma,
        internal_batch_id='LOT-RAW-2026-001',
        manufacturer_batch_code='MFG-BASE-881A',
        manufacturer_name='BioNordic Synthesis GmbH',
        production_site='Basel Plant 2, Switzerland',
        supplier_name='EuroPharma Ingredients AG',
        source_document_ref='PROD-2026-110',
        sku_code='SKU-VAC-900',
        product_name='Biologics Cold-Chain Vaccine Vial (10-Dose)',
        country_of_origin='Switzerland',
        manufacture_date=today - timedelta(days=45),
        expiry_date=today + timedelta(days=180),
        uom='VIAL',
        initial_quantity=Decimal('1000.000'),
        on_hand_quantity=Decimal('820.000'),
        allocated_quantity=Decimal('120.000'),
        batch_status='released',
        quality_status='released',
        customs_status='customs_cleared',
        current_warehouse='Frankfurt Pharma Cold Hub',
        current_location_bin='COLD-ZONE-A1',
        is_demo_data=True,
    )

    b_expiring = BsntBatch.objects.create(
        policy=p_pharma,
        internal_batch_id='LOT-VAC-2026-002',
        manufacturer_batch_code='MFG-VAC-442B',
        manufacturer_name='BioNordic Synthesis GmbH',
        production_site='Basel Plant 2, Switzerland',
        source_document_ref='ASN-2026-4490',
        sku_code='SKU-VAC-900',
        product_name='Biologics Cold-Chain Vaccine Vial (10-Dose)',
        country_of_origin='Switzerland',
        manufacture_date=today - timedelta(days=200),
        expiry_date=today + timedelta(days=18),
        uom='VIAL',
        initial_quantity=Decimal('500.000'),
        on_hand_quantity=Decimal('240.000'),
        batch_status='restricted',
        quality_status='conditional',
        customs_status='customs_cleared',
        current_warehouse='Rotterdam Deepwater Cold Vault',
        current_location_bin='COLD-EXP-B4',
        is_demo_data=True,
    )

    b_quar = BsntBatch.objects.create(
        policy=p_chem,
        internal_batch_id='LOT-CHM-2026-009',
        manufacturer_batch_code='RESIN-991-Z',
        manufacturer_name='Helios Polymer Works',
        production_site='Ludwigshafen Facility',
        source_document_ref='PO-77412',
        sku_code='SKU-POLY-210',
        product_name='Industrial Aerospace Resin Drum (200L)',
        country_of_origin='Germany',
        manufacture_date=today - timedelta(days=20),
        expiry_date=today + timedelta(days=340),
        uom='DRUM',
        initial_quantity=Decimal('80.000'),
        on_hand_quantity=Decimal('80.000'),
        quarantined_quantity=Decimal('80.000'),
        batch_status='quarantined',
        quality_status='quarantined',
        customs_status='bonded',
        current_warehouse='Rotterdam Hazmat Bonded Hub',
        current_location_bin='QUAR-HZ-03',
        is_demo_data=True,
    )

    BsntBatchGenealogy.objects.create(
        parent_batch=b_raw,
        child_batch=b_expiring,
        operation_type='batch_split',
        quantity_transferred=Decimal('500.000'),
        uom='VIAL',
        reason='Allocated cold-chain sub-lot for Rotterdam port export',
        approval_status='approved',
        correlation_id='SEED-SPLIT-01',
    )

    # 3. Serials
    s1 = BsntSerialNumber.objects.create(
        policy=p_pharma,
        batch=b_raw,
        serial_number='VAC-100201',
        manufacturer_serial='VAC-100201',
        internal_serial='GSN-VAC-001',
        normalized_uniqueness_key='DEFAULT:SKU-VAC-900:VAC-100201',
        sku_code='SKU-VAC-900',
        product_name=p_pharma.product_name,
        manufacturer_name='BioNordic Synthesis GmbH',
        country_of_origin='Switzerland',
        lifecycle_status='in_stock',
        quality_status='released',
        customs_status='customs_cleared',
        current_warehouse='Frankfurt Pharma Cold Hub',
        current_location_bin='COLD-ZONE-A1',
        handling_unit_code='0008941020000100458',
        manufacture_date=b_raw.manufacture_date,
        expiry_date=b_raw.expiry_date,
        warranty_end_date=today + timedelta(days=365),
        is_demo_data=True,
    )

    s2 = BsntSerialNumber.objects.create(
        policy=p_elec,
        serial_number='ECU4-DE99201',
        manufacturer_serial='ECU4-DE99201',
        internal_serial='GSN-ECU-001',
        normalized_uniqueness_key='DEFAULT:BOSCH:SKU-ECU-402:ECU4-DE99201',
        sku_code='SKU-ECU-402',
        product_name=p_elec.product_name,
        manufacturer_name='Continental Automotive GmbH',
        country_of_origin='Germany',
        lifecycle_status='in_transit',
        quality_status='released',
        customs_status='customs_cleared',
        current_owner='Munich EV Mobility GmbH',
        current_custodian='Maersk Ocean Line',
        current_warehouse='Rotterdam Outbound Berth 4',
        container_number='MSKU-894102-45G1',
        shipment_ref='SHP-2026-9910',
        manufacture_date=today - timedelta(days=30),
        warranty_start_date=today - timedelta(days=10),
        warranty_end_date=today + timedelta(days=720),
        is_demo_data=True,
    )

    # 4. Immutable Events, Inspections, Certificates, Recalls, RMAs, Approvals, IoT, Exceptions
    BsntTraceabilityEvent.objects.create(
        event_id='EVT-DEMO-001',
        idempotency_key='seed-evt-001',
        batch=b_raw,
        serial=s1,
        event_type='received',
        quantity_delta=Decimal('1000.000'),
        new_value='LOT-RAW-2026-001',
        warehouse_name='Frankfurt Pharma Cold Hub',
        to_location='COLD-ZONE-A1',
        source_document='GRN-2026-0881',
        actor_name='Klaus Fischer (Demo)',
        reason='Inbound ASN verified with CoA & temperature logger',
    )

    BsntInspection.objects.create(
        inspection_number='INSP-2026-0412',
        batch=b_quar,
        inspection_plan='Chemical Viscosity & Seal Integrity Plan v2',
        sample_size=8,
        test_summary='Drum #4 seal tamper ring displaced during port transshipment',
        decision='quarantined',
        inspector_name='Dr. Hannah Weber',
        lab_name='Frankfurt QA Lab',
    )

    BsntCertificate.objects.create(
        certificate_number='COA-BN-2026-991',
        certificate_type='coa',
        batch=b_raw,
        issuer_name='BioNordic Analytical QA',
        issue_date=today - timedelta(days=44),
        expiry_date=today + timedelta(days=180),
        verification_status='verified',
        hs_code='3002.20.00',
        country_of_origin='Switzerland',
    )

    rcl = BsntRecallCase.objects.create(
        recall_number='RCL-2026-0007',
        title='Voluntary Thermal Excursion Recall - Sub-lot 442B',
        classification='class_ii_moderate',
        status='containment',
        trigger_type='iot_excursion',
        target_sku='SKU-VAC-900',
        target_batch_code='MFG-VAC-442B',
        reason='Reefer sensor excursion > 8.5C detected for 45 mins at Antwerp relay',
        total_affected_units=Decimal('240.000'),
        recovered_units=Decimal('180.000'),
    )
    BsntRecallAffectedUnit.objects.create(
        recall_case=rcl,
        batch=b_expiring,
        exposure_state='on_hand',
        quantity=Decimal('240.000'),
        location_name='Rotterdam Deepwater Cold Vault',
        action_taken='quarantined',
        notification_sent=True,
    )

    BsntReturnRepair.objects.create(
        rma_number='RMA-2026-0192',
        return_source='customer',
        serial=s2,
        original_shipment_ref='SHP-2026-9910',
        customer_name='Munich EV Mobility GmbH',
        warranty_claim_eligible=True,
        condition_notes='CAN-bus diagnostic pin intermittent failure under warranty',
        disposition='repair',
        removed_component_serial='PCB-OLD-4410',
        installed_component_serial='PCB-NEW-8821',
        service_notes='Replaced daughterboard & passed burn-in test',
    )

    BsntApprovalRequest.objects.create(
        request_number='APR-2026-0081',
        action_type='quality_release',
        target_model='BsntBatch',
        target_id=str(b_quar.id),
        previous_value='quarantined',
        proposed_value='released',
        reason='Lab re-sample viscosity passed; requesting supervisor release of undamaged drums',
        evidence_ref='LAB-RESAMPLE-2026-19.pdf',
        requester_name='Receiving Operator A',
        status='pending',
    )

    BsntSensorConditionEvent.objects.create(
        sensor_id='IOT-T-88412',
        batch=b_expiring,
        container_number='MSKU-894102-45G1',
        metric_type='temperature_c',
        reading_value=Decimal('9.40'),
        threshold_min=Decimal('2.00'),
        threshold_max=Decimal('8.00'),
        is_excursion=True,
        calibration_valid=True,
        calibration_expires_at=today + timedelta(days=120),
        recorded_at=timezone.now() - timedelta(hours=6),
        location_name='Antwerp Gateway Reefer Plug 14',
    )

    BsntIdentifierException.objects.create(
        exception_number='EXC-2026-0301',
        scanned_value='ECU4-DE99201',
        category='duplicate_serial',
        expected_sku='SKU-ECU-402',
        facility_name='Frankfurt Receiving Gate 2',
        source_document='ASN-2026-7712',
        details='Duplicate serial scan suppressed during inbound pallet recount.',
    )

    return "BSNT demo dataset seeded (is_demo_data=True)."

"""
GlobSuite Bill of Entry (BOE) Management System
Synthetic Multi-Jurisdiction Demo Seed Data (Idempotent)
"""
from datetime import timedelta
from decimal import Decimal
from django.utils import timezone

from apps.boe.boe_models import (
    BoeAmendment,
    BoeAssessment,
    BoeAuditCase,
    BoeBrokerAssignment,
    BoeChecklistTemplate,
    BoeContainer,
    BoeCustomsQuery,
    BoeDeclaration,
    BoeDeclarationShipment,
    BoeDelivery,
    BoeDocument,
    BoeDutyComponent,
    BoeExamination,
    BoeExchangeRate,
    BoeFilingEvent,
    BoeImportFile,
    BoeIntegrationConfig,
    BoeItemLine,
    BoeJurisdiction,
    BoeParty,
    BoePayment,
    BoeReleaseEvent,
    BoeShipment,
    BoeTariffReference,
    BoeWorkflowDefinition,
)
from apps.boe.boe_services import BoeChecklistService


def seed_boe_demo_data(company=None, actor=None):
    from apps.companies.models import Company
    if company is None:
        company = Company.objects.filter(status='active').first() or Company.objects.first()
    if company is None:
        return "No active Company found to seed BOE demo data."

    if BoeDeclaration.objects.filter(company=company).exists():
        return f"BOE demo data already seeded for {company.name}."

    now = timezone.now()
    today = now.date()

    # 1. Configurable Jurisdictions (Synthetic templates)
    j_in, _ = BoeJurisdiction.objects.get_or_create(
        company=company, country_code='IN', form_code='BOE-HC-01',
        defaults={
            'country_name': 'India',
            'declaration_term': 'Bill of Entry (Home Consumption)',
            'customs_authority_name': 'Central Board of Indirect Taxes & Customs (Demo)',
            'currency_code': 'INR',
            'timezone': 'Asia/Kolkata',
            'supports_partial_clearance': True,
            'supports_refund_claims': True,
            'supports_multi_shipment_boe': True,
            'require_original_docs_before_closure': False,
            'mandatory_header_fields': ['importer_party', 'customs_office_code', 'port_code', 'invoice_number', 'incoterm'],
            'mandatory_line_fields': ['hs_code', 'country_of_origin', 'quantity', 'item_invoice_value'],
            'tax_components_schema': [
                {'code': 'BCD', 'name': 'Basic Customs Duty'},
                {'code': 'SWS', 'name': 'Social Welfare Surcharge'},
                {'code': 'IGST', 'name': 'Integrated GST'},
            ],
            'procedures_schema': ['4000 - Home Consumption', '7100 - Into-Bond Warehouse', '4071 - Ex-Bond Clearance'],
            'source_reference': 'Demo Reference Schedule (Synthetic)',
            'approval_status': 'APPROVED',
        }
    )

    j_us, _ = BoeJurisdiction.objects.get_or_create(
        company=company, country_code='US', form_code='CBP-7501',
        defaults={
            'country_name': 'United States',
            'declaration_term': 'Entry Summary (Form 7501)',
            'customs_authority_name': 'US Customs & Border Protection (Demo)',
            'currency_code': 'USD',
            'timezone': 'America/New_York',
            'supports_partial_clearance': True,
            'supports_refund_claims': True,
            'mandatory_header_fields': ['importer_party', 'port_code', 'invoice_number'],
            'mandatory_line_fields': ['hs_code', 'country_of_origin', 'quantity', 'item_invoice_value'],
            'tax_components_schema': [
                {'code': 'DUTY', 'name': 'Ad Valorem Customs Duty'},
                {'code': 'MPF', 'name': 'Merchandise Processing Fee'},
                {'code': 'HMF', 'name': 'Harbor Maintenance Fee'},
            ],
            'procedures_schema': ['01 - Consumption', '21 - Warehouse', '03 - AD/CVD'],
            'source_reference': 'Demo US HTS Schedule (Synthetic)',
            'approval_status': 'APPROVED',
        }
    )

    j_de, _ = BoeJurisdiction.objects.get_or_create(
        company=company, country_code='DE', form_code='EU-SAD-H1',
        defaults={
            'country_name': 'Germany (EU)',
            'declaration_term': 'Import Customs Declaration (H1)',
            'customs_authority_name': 'German Customs / ATLAS (Demo)',
            'currency_code': 'EUR',
            'timezone': 'Europe/Berlin',
            'supports_partial_clearance': True,
            'supports_refund_claims': True,
            'tax_components_schema': [
                {'code': 'EUDUTY', 'name': 'EU Common Customs Tariff'},
                {'code': 'EUST', 'name': 'Import VAT (EUSt)'},
            ],
            'source_reference': 'Demo TARIC Schedule (Synthetic)',
            'approval_status': 'APPROVED',
        }
    )

    # 2. Effective-Dated Exchange Rates (Non-Universal, Source Attributed)
    BoeExchangeRate.objects.get_or_create(
        company=company, country_code='IN', from_currency='USD', to_currency='INR', effective_from=today - timedelta(days=15),
        defaults={'rate': Decimal('84.250000'), 'rate_type': 'CUSTOMS_GAZETTE', 'source_name': 'Demo Customs Gazette Notification', 'approval_status': 'APPROVED'}
    )
    BoeExchangeRate.objects.get_or_create(
        company=company, country_code='DE', from_currency='USD', to_currency='EUR', effective_from=today - timedelta(days=15),
        defaults={'rate': Decimal('0.925000'), 'rate_type': 'CUSTOMS_GAZETTE', 'source_name': 'Demo EU Monthly Customs Rate', 'approval_status': 'APPROVED'}
    )

    # 3. Effective-Dated Tariff References
    t_in_1, _ = BoeTariffReference.objects.get_or_create(
        company=company, country_code='IN', hs_code='84713010', nomenclature_version='HS 2022',
        defaults={
            'jurisdiction': j_in,
            'description': 'Portable automatic data processing machines (Laptops / Industrial Tablets)',
            'uom': 'NOS',
            'duty_components_rates': [
                {'code': 'BCD', 'name': 'Basic Customs Duty', 'rate_pct': '0.00', 'basis': 'AD_VALOREM'},
                {'code': 'IGST', 'name': 'Integrated GST', 'rate_pct': '18.00', 'basis': 'CUMULATIVE'},
            ],
            'is_restricted': True,
            'permit_requirements': ['IMPORT_LICENCE', 'PRODUCT_REGISTRATION'],
            'effective_from': today - timedelta(days=90),
            'source_authority': 'Demo Tariff Reference (Synthetic)',
            'approval_status': 'APPROVED',
        }
    )
    t_in_2, _ = BoeTariffReference.objects.get_or_create(
        company=company, country_code='IN', hs_code='85044090', nomenclature_version='HS 2022',
        defaults={
            'jurisdiction': j_in,
            'description': 'Static converters and industrial power supplies',
            'uom': 'NOS',
            'duty_components_rates': [
                {'code': 'BCD', 'name': 'Basic Customs Duty', 'rate_pct': '7.50', 'basis': 'AD_VALOREM'},
                {'code': 'SWS', 'name': 'Social Welfare Surcharge', 'rate_pct': '0.75', 'basis': 'AD_VALOREM'},
                {'code': 'IGST', 'name': 'Integrated GST', 'rate_pct': '18.00', 'basis': 'CUMULATIVE'},
            ],
            'is_restricted': False,
            'effective_from': today - timedelta(days=90),
            'source_authority': 'Demo Tariff Reference (Synthetic)',
            'approval_status': 'APPROVED',
        }
    )
    t_us_1, _ = BoeTariffReference.objects.get_or_create(
        company=company, country_code='US', hs_code='84818090', nomenclature_version='HTS 2026',
        defaults={
            'jurisdiction': j_us,
            'description': 'Industrial precision control valves and actuators',
            'uom': 'PCS',
            'duty_components_rates': [
                {'code': 'DUTY', 'name': 'General Duty', 'rate_pct': '2.00', 'basis': 'AD_VALOREM'},
                {'code': 'MPF', 'name': 'Merchandise Processing Fee', 'rate_pct': '0.35', 'basis': 'AD_VALOREM'},
            ],
            'effective_from': today - timedelta(days=90),
            'source_authority': 'Demo HTS Reference (Synthetic)',
            'approval_status': 'APPROVED',
        }
    )

    # 4. Conditional Checklist Templates
    checklist_defs = [
        ('', '', '', '', 'COMMERCIAL_INVOICE', 'Commercial Invoice', True, False),
        ('', '', '', '', 'PACKING_LIST', 'Packing List', True, False),
        ('', '', 'FCL', '', 'BILL_OF_LADING', 'Ocean Bill of Lading', True, True),
        ('', '', 'AIR', '', 'AIR_WAYBILL', 'Air Waybill (AWB)', True, False),
        ('IN', '', '', '8471', 'PRODUCT_REGISTRATION', 'Electronics Conformity / Registration', True, False),
        ('US', '', '', '', 'CERTIFICATE_OF_ORIGIN', 'Certificate of Origin', False, False),
    ]
    for cc, proc, mode, hs_p, dt, lbl, mand, orig in checklist_defs:
        BoeChecklistTemplate.objects.get_or_create(
            company=company, country_code=cc, procedure_code=proc, transport_mode=mode, hs_prefix=hs_p, document_type=dt,
            defaults={'document_label': lbl, 'is_mandatory': mand, 'requires_original': orig, 'is_active': True}
        )

    # 5. Parties
    p_imp, _ = BoeParty.objects.get_or_create(
        company=company, party_code='IMP-APEX-01',
        defaults={'party_type': 'IMPORTER', 'legal_name': 'Apex Industrial Imports Ltd', 'tax_registration_no': 'TAX-IN-99182', 'customs_registration_no': 'IEC-0519002211', 'country_code': 'IN', 'city': 'Mumbai', 'screening_status': 'CLEAR'}
    )
    p_imp_us, _ = BoeParty.objects.get_or_create(
        company=company, party_code='IMP-NORD-US',
        defaults={'party_type': 'IMPORTER', 'legal_name': 'Nordic Robotics North America Inc', 'tax_registration_no': 'EIN-94-228191', 'customs_registration_no': 'IOR-9422819100', 'country_code': 'US', 'city': 'Savannah', 'screening_status': 'CLEAR'}
    )
    p_sup, _ = BoeParty.objects.get_or_create(
        company=company, party_code='SUP-SHEN-01',
        defaults={'party_type': 'SUPPLIER', 'legal_name': 'Shenzhen Precision Mechatronics Co', 'country_code': 'CN', 'city': 'Shenzhen', 'screening_status': 'CLEAR'}
    )
    p_brk, _ = BoeParty.objects.get_or_create(
        company=company, party_code='BRK-VANG-01',
        defaults={'party_type': 'CUSTOMS_BROKER', 'legal_name': 'Vanguard Licensed Customs Brokers', 'broker_licence_no': 'CHA-MUM-4419', 'country_code': 'IN', 'city': 'Nhava Sheva', 'screening_status': 'CLEAR'}
    )
    p_car, _ = BoeParty.objects.get_or_create(
        company=company, party_code='CAR-MAERSK',
        defaults={'party_type': 'CARRIER', 'legal_name': 'Global Ocean Container Line', 'country_code': 'DK', 'city': 'Copenhagen', 'screening_status': 'CLEAR'}
    )

    # 6. Integration Sandbox Configs
    BoeIntegrationConfig.objects.get_or_create(
        company=company, provider_code='MOCK_SINGLE_WINDOW',
        defaults={
            'provider_type': 'CUSTOMS_GATEWAY',
            'provider_name': 'Authorised Single-Window Sandbox Gateway',
            'country_code': 'IN',
            'endpoint_url': 'https://sandbox.customs-gateway.example/api/v1/boe',
            'is_sandbox': True,
            'health_status': 'CONFIGURED_SANDBOX',
            'last_health_check_at': now,
        }
    )
    BoeIntegrationConfig.objects.get_or_create(
        company=company, provider_code='MOCK_OCR_ENGINE',
        defaults={
            'provider_type': 'OCR_ENGINE',
            'provider_name': 'Enterprise Document OCR Extractor (Non-Binding)',
            'is_sandbox': True,
            'health_status': 'CONFIGURED_SANDBOX',
            'last_health_check_at': now,
        }
    )

    # 7. Workflow Definition
    BoeWorkflowDefinition.objects.get_or_create(
        company=company, entity_type='DECLARATION', country_code='IN',
        defaults={
            'name': 'India Import BOE Standard Lifecycle',
            'stages_config': {
                'stages': ['DRAFT', 'VALIDATION', 'INTERNAL_APPROVAL', 'BROKER_REVIEW', 'READY_TO_SUBMIT', 'SUBMITTED', 'ASSESSED', 'PAYMENT_VERIFIED', 'CUSTOMS_RELEASED', 'DELIVERED', 'CLOSED'],
                'maker_checker_required_on': ['INTERNAL_APPROVAL', 'AMENDMENT', 'FINANCIAL_HOLD_RELEASE'],
            }
        }
    )

    # 8. Import File 1 + BOE 1 (Active Query & Assessment Stage)
    imp1 = BoeImportFile.objects.create(
        company=company, branch_code='MUM', import_ref='IMP-2026-1001', intake_source='PRE_ALERT',
        booking_ref='BKG-88412', purchase_order_ref='PO-2026-771', supplier_invoice_ref='INV-SH-9012',
        jurisdiction=j_in, importer=p_imp, supplier=p_sup, consignee=p_imp, broker=p_brk,
        country_of_export='CN', country_of_origin='CN', port_of_loading='CNSZX', port_of_discharge='INNSA',
        customs_office_code='INNSA1', transport_mode='FCL', incoterm='CIF', workflow_status='BROKER_ASSIGNED',
        pre_alert_received_at=now - timedelta(days=5), arrival_confirmed_at=now - timedelta(days=2),
        sla_due_at=now + timedelta(days=2), allows_partial_clearance=True,
    )
    shp1 = BoeShipment.objects.create(
        company=company, import_file=imp1, shipment_ref='SHP-2026-1001', transport_mode='FCL',
        master_doc_no='MBL-GOL-778811', house_doc_no='HBL-88219', manifest_reference='IGM-2026-44102',
        carrier_party=p_car, vessel_or_flight='MV NORDIC HORIZON', voyage_or_flight_no='042E',
        eta=now - timedelta(days=2), ata=now - timedelta(days=2), arrival_notice_no='AN-7712',
        package_count=48, gross_weight_kg=Decimal('12450.000'), net_weight_kg=Decimal('11800.000'),
        volume_cbm=Decimal('38.500'), examination_location='JNPT CFS-3', delivery_order_no='DO-IN-5510',
        cargo_status='ARRIVED',
    )
    BoeContainer.objects.create(
        company=company, shipment=shp1, container_number='MSKU9044127', container_size_type='40HC',
        seal_number='SL-99102', packages=48, gross_weight_kg=Decimal('12450.000'), net_weight_kg=Decimal('11800.000'),
        empty_return_due_date=today + timedelta(days=10),
    )

    boe1 = BoeDeclaration.objects.create(
        company=company, branch_code='MUM', import_file=imp1, jurisdiction=j_in,
        internal_boe_number='BOE-IN-2026-0001', official_boe_number='IN-CUS-2026-8841201',
        declaration_name=j_in.declaration_term, declaration_type='HOME_CONSUMPTION',
        customs_procedure_code='4000', customs_office_code='INNSA1', port_code='INNSA',
        filing_date=today - timedelta(days=1), importer_party=p_imp, supplier_party=p_sup, broker_party=p_brk,
        country_of_export='CN', country_of_origin='CN', destination_country='IN',
        bl_awb_number='MBL-GOL-778811', manifest_reference='IGM-2026-44102',
        vessel_flight='MV NORDIC HORIZON', voyage_no='042E', arrival_date=today - timedelta(days=2),
        invoice_number='INV-SH-9012', invoice_date=today - timedelta(days=14), invoice_currency='USD',
        invoice_amount=Decimal('45000.00'), freight_amount=Decimal('2200.00'), insurance_amount=Decimal('450.00'),
        incoterm='CIF', exchange_rate_value=Decimal('84.250000'), exchange_rate_source='Demo Customs Gazette Notification',
        exchange_rate_date=today - timedelta(days=15), transport_mode='FCL', total_packages=48,
        gross_weight_kg=Decimal('12450.000'), net_weight_kg=Decimal('11800.000'), total_quantity=Decimal('250.000'),
        internal_status='ASSESSED', official_customs_status='ASSESSED_FINAL', prepared_by=actor,
    )
    BoeDeclarationShipment.objects.create(company=company, declaration=boe1, shipment=shp1, allocated_packages=48, allocated_gross_weight_kg=Decimal('12450.000'))

    l1 = BoeItemLine.objects.create(
        company=company, declaration=boe1, line_number=1,
        commercial_description='Industrial Programmable Power Supply Units 24V/48V',
        product_code='PSU-24V-IND', hs_code='85044090', tariff_reference=t_in_2,
        classification_source='TARIFF_MASTER', is_ai_suggested=False, classification_review_status='APPROVED',
        country_of_origin='CN', quantity=Decimal('250.000'), uom='NOS', package_count=48,
        gross_weight_kg=Decimal('12450.000'), net_weight_kg=Decimal('11800.000'),
        item_invoice_value=Decimal('45000.00'), valuation_method='METHOD_1_TRANSACTION',
        declared_customs_value=Decimal('3791250.00'), estimated_customs_value=Decimal('3791250.00'),
        official_customs_value=Decimal('3791250.00'), valuation_review_status='APPROVED',
    )

    doc1 = BoeDocument.objects.create(
        company=company, import_file=imp1, declaration=boe1, document_type='COMMERCIAL_INVOICE',
        document_number='INV-SH-9012', title='Commercial Invoice INV-SH-9012', issue_date=today - timedelta(days=14),
        issuer_name='Shenzhen Precision Mechatronics Co', issuer_country='CN', status='APPROVED',
    )
    BoeDocument.objects.create(
        company=company, import_file=imp1, declaration=boe1, document_type='BILL_OF_LADING',
        document_number='MBL-GOL-778811', title='Master Ocean Bill of Lading', status='APPROVED',
        original_required=True, original_status='VERIFIED_ORIGINAL',
    )
    BoeChecklistService.evaluate_and_sync_checklist(boe1)

    BoeBrokerAssignment.objects.create(
        company=company, declaration=boe1, broker_party=p_brk, country_code='IN',
        customs_office_code='INNSA1', service_agreement_ref='SLA-BRK-2026',
        due_at=now + timedelta(days=1), status='COMPLETED', assigned_by=actor,
    )
    BoeFilingEvent.objects.create(
        company=company, declaration=boe1, idempotency_key='SEED-SUB-0001', correlation_id='COR-SEED-0001',
        submission_channel='CUSTOMS_GATEWAY', gateway_provider='MOCK_SINGLE_WINDOW',
        message_id='GW-SEED-901', official_declaration_ref='IN-CUS-2026-8841201',
        event_type='SUBMIT', status='ACKNOWLEDGED', submitted_at=now - timedelta(days=1), acknowledged_at=now - timedelta(days=1),
        raw_response_payload={'channel': 'MOCK_SINGLE_WINDOW', 'ack': 'OK'},
    )

    est1 = BoeAssessment.objects.create(
        company=company, declaration=boe1, assessment_kind='ESTIMATE_INTERNAL',
        assessment_reference='EST-BOE-IN-0001', currency_code='INR',
        assessed_customs_value=Decimal('3791250.00'), total_duty_tax_amount=Decimal('1020000.00'),
        is_official=False, status='VERIFIED',
        calculation_assumptions={'disclaimer': 'Non-official internal estimate', 'exchange_rate': '84.25'},
    )
    off1 = BoeAssessment.objects.create(
        company=company, declaration=boe1, assessment_kind='FINAL_OFFICIAL',
        assessment_reference='ASSESS-IN-2026-7712', authority_timestamp=now - timedelta(hours=12),
        currency_code='INR', assessed_customs_value=Decimal('3791250.00'),
        total_duty_tax_amount=Decimal('1025672.00'), payment_due_date=today + timedelta(days=3),
        is_official=True, status='FINAL', calculation_assumptions={'source': 'Official Customs Assessment'},
    )
    BoeDutyComponent.objects.create(
        company=company, assessment=off1, item_line=l1, component_code='BCD', component_name='Basic Customs Duty',
        taxable_base=Decimal('3791250.00'), rate_applied=Decimal('7.5000'), rate_source='Demo Tariff',
        amount=Decimal('284343.75'), net_payable=Decimal('284343.75'),
    )
    BoeDutyComponent.objects.create(
        company=company, assessment=off1, item_line=l1, component_code='IGST', component_name='Integrated GST',
        taxable_base=Decimal('4118000.00'), rate_applied=Decimal('18.0000'), rate_source='Demo Tariff',
        amount=Decimal('741328.25'), net_payable=Decimal('741328.25'),
    )
    BoePayment.objects.create(
        company=company, declaration=boe1, assessment=off1, payment_reference='CHLN-2026-55019',
        payment_provider='Electronic Duty Payment Portal (Demo)', transaction_id='TXN-998120',
        payer_name='Apex Industrial Imports Ltd', currency_code='INR', amount=Decimal('500000.00'),
        is_partial=True, verification_status='VERIFIED', bank_confirmation_ref='BNK-CONF-101',
        receipt_document=doc1,
    )
    BoeCustomsQuery.objects.create(
        company=company, declaration=boe1, query_number='QRY-INNSA-2026-441',
        authority_name='Appraising Group V - Nhava Sheva', response_deadline=now + timedelta(hours=36),
        issue_category='VALUATION_CLASSIFICATION', affected_line_numbers=[1],
        query_text='Please upload technical datasheet confirming input/output voltage spec for HS 85044090.',
        requested_evidence=['Technical Datasheet', 'Manufacturer Price List'], status='OPEN',
    )
    BoeExamination.objects.create(
        company=company, declaration=boe1, examination_order_no='EXM-2026-310',
        examination_type='SCANNING_XRAY', location='JNPT Container Scanner Gate 2',
        scheduled_at=now + timedelta(hours=10), inspector_authority='Customs Dock Inspector',
        hold_active=False, status='SCHEDULED',
    )

    # 9. Import File 2 + BOE 2 (US Entry Summary Released & Delivered)
    imp2 = BoeImportFile.objects.create(
        company=company, branch_code='US-SAV', import_ref='IMP-2026-1002', intake_source='ERP_API',
        booking_ref='BKG-US-4410', purchase_order_ref='PO-US-882', supplier_invoice_ref='INV-DE-401',
        jurisdiction=j_us, importer=p_imp_us, supplier=p_sup, consignee=p_imp_us, broker=p_brk,
        country_of_export='DE', country_of_origin='DE', port_of_loading='DEHAM', port_of_discharge='USSAV',
        customs_office_code='USSAV01', transport_mode='AIR', incoterm='FCA', workflow_status='CLOSED',
        pre_alert_received_at=now - timedelta(days=10), arrival_confirmed_at=now - timedelta(days=7),
    )
    boe2 = BoeDeclaration.objects.create(
        company=company, branch_code='US-SAV', import_file=imp2, jurisdiction=j_us,
        internal_boe_number='BOE-US-2026-0002', official_boe_number='US-CBP-7501-88912',
        declaration_name=j_us.declaration_term, declaration_type='HOME_CONSUMPTION',
        customs_procedure_code='01', customs_office_code='USSAV01', port_code='USSAV',
        filing_date=today - timedelta(days=6), importer_party=p_imp_us, supplier_party=p_sup, broker_party=p_brk,
        country_of_export='DE', country_of_origin='DE', destination_country='US',
        bl_awb_number='MAWB-020-77129912', invoice_number='INV-DE-401', invoice_currency='USD',
        invoice_amount=Decimal('28000.00'), incoterm='FCA', transport_mode='AIR',
        total_packages=12, gross_weight_kg=Decimal('840.000'), net_weight_kg=Decimal('790.000'),
        total_quantity=Decimal('120.000'), internal_status='CUSTOMS_RELEASED', official_customs_status='RELEASED',
    )
    BoeItemLine.objects.create(
        company=company, declaration=boe2, line_number=1,
        commercial_description='Precision Pneumatic Control Valves',
        hs_code='84818090', tariff_reference=t_us_1, classification_review_status='APPROVED',
        country_of_origin='DE', quantity=Decimal('120.000'), uom='PCS',
        item_invoice_value=Decimal('28000.00'), declared_customs_value=Decimal('28000.00'),
        estimated_customs_value=Decimal('28000.00'), official_customs_value=Decimal('28000.00'),
        valuation_review_status='APPROVED', released_quantity=Decimal('120.000'),
    )
    off2 = BoeAssessment.objects.create(
        company=company, declaration=boe2, assessment_kind='FINAL_OFFICIAL',
        assessment_reference='CBP-ASSESS-2026-991', currency_code='USD',
        assessed_customs_value=Decimal('28000.00'), total_duty_tax_amount=Decimal('658.00'),
        is_official=True, status='FINAL',
    )
    BoePayment.objects.create(
        company=company, declaration=boe2, assessment=off2, payment_reference='ACH-CBP-9981',
        payment_provider='ACH Treasury Payment (Demo)', payer_name='Nordic Robotics North America Inc',
        currency_code='USD', amount=Decimal('658.00'), verification_status='VERIFIED',
    )
    BoeReleaseEvent.objects.create(
        company=company, declaration=boe2, release_type='CUSTOMS_RELEASE',
        release_reference='1C-REL-88912', authority_or_issuer='US CBP (Demo)',
        released_at=now - timedelta(days=4),
    )
    BoeReleaseEvent.objects.create(
        company=company, declaration=boe2, release_type='CARRIER_RELEASE',
        release_reference='DO-AIR-4412', authority_or_issuer='Airline Cargo Terminal',
        released_at=now - timedelta(days=3),
    )
    BoeDelivery.objects.create(
        company=company, declaration=boe2, delivery_order_no='DO-AIR-4412',
        transport_booking_ref='TRK-SAV-119', vehicle_no='US-GA-8821', driver_name='M. Vance',
        pod_received_at=now - timedelta(days=2), pod_signed_by='Warehouse Supervisor',
        delivery_status='DELIVERED',
    )
    BoeAmendment.objects.create(
        company=company, declaration=boe1, amendment_ref='AMD-IN-2026-001',
        amendment_type='POST_ASSESSMENT', reason='Correct supplier invoice freight split',
        original_values={'freight_amount': '2200.00'}, proposed_values={'freight_amount': '2350.00'},
        status='REQUESTED',
    )
    BoeAuditCase.objects.create(
        company=company, declaration=boe2, case_ref='PCA-US-2026-011',
        case_type='INTERNAL_COMPLIANCE_AUDIT', authority_name='Internal Trade Compliance',
        evidence_due_date=today + timedelta(days=14),
        findings='Routine post-entry sample audit on origin documentation.', status='OPEN',
    )

    return f"Seeded GlobSuite BOE demo data for {company.name} (IN & US declarations, tariffs, queries, assessments, releases)."

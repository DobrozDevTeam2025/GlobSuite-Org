"""
GlobSuite Bill of Entry (BOE) Management System
Core Business Services: Validation, Workflows, Maker-Checker, Filing, Assessment, Reconciliation & Exports
"""
import csv
import io
import uuid
import zipfile
from datetime import timedelta
from decimal import Decimal
from xml.sax.saxutils import escape

from django.db import transaction
from django.db.models import Q, Sum
from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from apps.boe.boe_adapters import (
    BoeCustomsGatewayAdapter,
    BoeMalwareScanAdapter,
    BoeOcrAdapter,
    BoePrivateStorageAdapter,
)
from apps.boe.boe_models import (
    BoeAmendment,
    BoeApproval,
    BoeAssessment,
    BoeAuditLog,
    BoeBrokerAssignment,
    BoeChecklistItem,
    BoeChecklistTemplate,
    BoeCustomsQuery,
    BoeDeclaration,
    BoeDeclarationVersion,
    BoeDocument,
    BoeDocumentVersion,
    BoeDutyComponent,
    BoeExamination,
    BoeExchangeRate,
    BoeFilingEvent,
    BoeIntegrationConfig,
    BoeIntegrationEvent,
    BoeItemLine,
    BoePayment,
    BoeRefundClaim,
    BoeReleaseEvent,
    BoeReportJob,
    BoeTariffReference,
)


class BoeBusinessError(Exception):
    """Domain validation or workflow state violation."""
    pass


class BoeAuditService:
    @staticmethod
    def log(company, actor, action, entity_type, entity_id, before_data=None, after_data=None, correlation_id='', ip_address=None):
        return BoeAuditLog.objects.create(
            company=company,
            actor=actor if (actor and getattr(actor, 'is_authenticated', False)) else None,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            correlation_id=correlation_id or '',
            before_data=before_data or {},
            after_data=after_data or {},
            ip_address=ip_address,
        )


class BoeChecklistService:
    @staticmethod
    @transaction.atomic
    def evaluate_and_sync_checklist(declaration: BoeDeclaration):
        """Evaluates conditional checklist rules against declaration attributes and syncs items."""
        country = declaration.jurisdiction.country_code if declaration.jurisdiction else declaration.destination_country
        hs_codes = list(declaration.item_lines.values_list('hs_code', flat=True))
        approx_usd = declaration.invoice_amount or Decimal('0.00')

        templates = BoeChecklistTemplate.objects.filter(
            Q(company=declaration.company) | Q(company__isnull=True),
            is_active=True,
            is_deleted=False,
        )
        matched = []
        for tpl in templates:
            if tpl.country_code and tpl.country_code != country:
                continue
            if tpl.procedure_code and tpl.procedure_code != declaration.customs_procedure_code:
                continue
            if tpl.transport_mode and tpl.transport_mode != declaration.transport_mode:
                continue
            if tpl.importer_party_id and tpl.importer_party_id != declaration.importer_party_id:
                continue
            if tpl.min_value_usd is not None and approx_usd < tpl.min_value_usd:
                continue
            if tpl.hs_prefix and not any((hs or '').startswith(tpl.hs_prefix) for hs in hs_codes):
                continue
            matched.append(tpl)

        existing_docs = {
            d.document_type: d
            for d in BoeDocument.objects.filter(
                company=declaration.company, is_deleted=False
            ).filter(Q(declaration=declaration) | Q(import_file=declaration.import_file))
        }

        created_or_updated = []
        for tpl in matched:
            linked_doc = existing_docs.get(tpl.document_type)
            due_date = None
            if declaration.arrival_date:
                due_date = declaration.arrival_date + timedelta(days=tpl.due_offset_days)

            item, _ = BoeChecklistItem.objects.get_or_create(
                company=declaration.company,
                declaration=declaration,
                document_type=tpl.document_type,
                defaults={
                    'template': tpl,
                    'document_label': tpl.document_label,
                    'is_mandatory': tpl.is_mandatory,
                    'requires_original': tpl.requires_original,
                    'due_date': due_date,
                    'linked_document': linked_doc,
                    'completion_status': BoeChecklistService._status_from_doc(linked_doc),
                },
            )
            if linked_doc and item.linked_document_id != linked_doc.id:
                item.linked_document = linked_doc
                item.completion_status = BoeChecklistService._status_from_doc(linked_doc)
                item.save(update_fields=['linked_document', 'completion_status', 'updated_at'])
            elif linked_doc:
                new_status = BoeChecklistService._status_from_doc(linked_doc)
                if item.completion_status != 'WAIVED' and item.completion_status != new_status:
                    item.completion_status = new_status
                    item.save(update_fields=['completion_status', 'updated_at'])
            created_or_updated.append(item)

        return created_or_updated

    @staticmethod
    def _status_from_doc(doc):
        if not doc:
            return 'PENDING'
        if doc.status in ('APPROVED', 'ACCEPTED', 'SUBMITTED'):
            return 'APPROVED'
        if doc.status == 'EXPIRED':
            return 'EXPIRED'
        if doc.status in ('UPLOADED', 'OCR_PROCESSING', 'VALIDATION_REQUIRED', 'UNDER_REVIEW'):
            return 'UPLOADED'
        return 'PENDING'


class BoeValidationService:
    @staticmethod
    @transaction.atomic
    def validate_declaration(declaration: BoeDeclaration, actor=None):
        """Runs comprehensive header, item-line, compliance, and document checklist validation."""
        BoeChecklistService.evaluate_and_sync_checklist(declaration)
        errors = []
        warnings = []

        # 1. Jurisdiction mandatory header fields
        mandatory_header = (declaration.jurisdiction.mandatory_header_fields or []) if declaration.jurisdiction else []
        for field_name in mandatory_header:
            val = getattr(declaration, field_name, None)
            if val in (None, '', Decimal('0.00')):
                errors.append(f"Missing mandatory header field: {field_name}")

        if not declaration.invoice_number:
            errors.append("Commercial invoice number is required.")
        if (declaration.invoice_amount or Decimal('0.00')) <= Decimal('0.00'):
            errors.append("Invoice amount must be greater than zero.")
        if not declaration.bl_awb_number:
            warnings.append("BL / AWB reference is blank.")

        # 2. Item lines checks
        lines = list(declaration.item_lines.filter(is_deleted=False))
        if not lines:
            errors.append("At least one BOE item line is required.")
        else:
            line_sum = Decimal('0.00')
            mandatory_line = (declaration.jurisdiction.mandatory_line_fields or []) if declaration.jurisdiction else []
            for line in lines:
                line_sum += line.item_invoice_value or Decimal('0.00')
                for lf in mandatory_line:
                    if getattr(line, lf, None) in (None, ''):
                        errors.append(f"Line {line.line_number}: missing mandatory field '{lf}'.")
                if not line.hs_code:
                    errors.append(f"Line {line.line_number}: HS / tariff code is required.")
                if line.is_ai_suggested and line.classification_review_status != 'APPROVED':
                    errors.append(
                        f"Line {line.line_number}: AI-suggested HS code ({line.hs_code}) requires qualified human approval."
                    )
                elif line.classification_review_status != 'APPROVED':
                    warnings.append(f"Line {line.line_number}: classification review pending.")
                if line.valuation_review_status != 'APPROVED':
                    warnings.append(f"Line {line.line_number}: valuation review pending.")
                if line.tariff_reference and line.tariff_reference.is_restricted and not line.licence_permit_ref:
                    errors.append(
                        f"Line {line.line_number}: HS {line.hs_code} is flagged restricted and requires licence/permit reference."
                    )

            if declaration.invoice_amount and abs(line_sum - declaration.invoice_amount) > Decimal('0.05'):
                warnings.append(
                    f"Sum of item line values ({line_sum}) differs from header invoice amount ({declaration.invoice_amount})."
                )

        # 3. Checklist readiness
        for item in declaration.checklist_items.filter(is_deleted=False):
            if item.is_mandatory and item.completion_status not in ('APPROVED', 'UPLOADED', 'WAIVED'):
                errors.append(f"Mandatory document missing or incomplete: {item.document_label} ({item.document_type}).")
            if item.completion_status == 'EXPIRED':
                errors.append(f"Checklist document expired: {item.document_label}.")

        # 4. Party screening check
        if declaration.importer_party and declaration.importer_party.screening_status == 'BLOCKED':
            errors.append("Importer party is blocked by trade compliance screening.")
        if declaration.supplier_party and declaration.supplier_party.screening_status == 'BLOCKED':
            errors.append("Supplier party is blocked by trade compliance screening.")

        summary = {
            'is_valid': len(errors) == 0,
            'error_count': len(errors),
            'warning_count': len(warnings),
            'errors': errors,
            'warnings': warnings,
            'validated_at': timezone.now().isoformat(),
        }
        declaration.validation_summary = summary
        declaration.last_validated_at = timezone.now()
        if len(errors) == 0 and declaration.internal_status == 'DRAFT':
            declaration.internal_status = 'VALIDATION'
        declaration.save(update_fields=['validation_summary', 'last_validated_at', 'internal_status', 'updated_at'])

        BoeAuditService.log(
            company=declaration.company,
            actor=actor,
            action='DECLARATION_VALIDATED',
            entity_type='BoeDeclaration',
            entity_id=declaration.id,
            after_data=summary,
        )
        return summary


class BoeWorkflowService:
    @staticmethod
    @transaction.atomic
    def create_immutable_version(declaration: BoeDeclaration, reason: str, actor=None) -> BoeDeclarationVersion:
        next_ver = declaration.current_version_no + 1 if declaration.versions.exists() else 1
        header_snap = {
            'internal_boe_number': declaration.internal_boe_number,
            'official_boe_number': declaration.official_boe_number,
            'declaration_name': declaration.declaration_name,
            'declaration_type': declaration.declaration_type,
            'customs_procedure_code': declaration.customs_procedure_code,
            'customs_office_code': declaration.customs_office_code,
            'port_code': declaration.port_code,
            'invoice_number': declaration.invoice_number,
            'invoice_currency': declaration.invoice_currency,
            'invoice_amount': str(declaration.invoice_amount),
            'freight_amount': str(declaration.freight_amount),
            'insurance_amount': str(declaration.insurance_amount),
            'incoterm': declaration.incoterm,
            'exchange_rate_value': str(declaration.exchange_rate_value),
            'exchange_rate_source': declaration.exchange_rate_source,
            'internal_status': declaration.internal_status,
            'official_customs_status': declaration.official_customs_status,
        }
        lines_snap = [
            {
                'line_number': ln.line_number,
                'commercial_description': ln.commercial_description,
                'hs_code': ln.hs_code,
                'country_of_origin': ln.country_of_origin,
                'quantity': str(ln.quantity),
                'uom': ln.uom,
                'item_invoice_value': str(ln.item_invoice_value),
                'valuation_method': ln.valuation_method,
                'declared_customs_value': str(ln.declared_customs_value),
                'exemption_concession_ref': ln.exemption_concession_ref,
                'licence_permit_ref': ln.licence_permit_ref,
            }
            for ln in declaration.item_lines.filter(is_deleted=False).order_by('line_number')
        ]
        ver = BoeDeclarationVersion.objects.create(
            company=declaration.company,
            declaration=declaration,
            version_number=next_ver,
            snapshot_reason=reason,
            header_snapshot=header_snap,
            lines_snapshot=lines_snap,
            created_by=actor if (actor and getattr(actor, 'is_authenticated', False)) else None,
            is_locked=True,
        )
        declaration.current_version_no = next_ver
        declaration.save(update_fields=['current_version_no', 'updated_at'])
        return ver

    @staticmethod
    @transaction.atomic
    def submit_for_internal_approval(declaration: BoeDeclaration, actor):
        summary = BoeValidationService.validate_declaration(declaration, actor=actor)
        if not summary['is_valid']:
            raise BoeBusinessError(f"Declaration failed validation: {'; '.join(summary['errors'])}")
        before = {'internal_status': declaration.internal_status}
        declaration.prepared_by = actor
        declaration.internal_status = 'INTERNAL_APPROVAL'
        declaration.save(update_fields=['prepared_by', 'internal_status', 'updated_at'])

        BoeApproval.objects.create(
            company=declaration.company,
            declaration=declaration,
            target_type='DECLARATION',
            target_id=declaration.id,
            step_order=1,
            requested_by=actor,
            decision='PENDING',
        )
        BoeAuditService.log(
            company=declaration.company,
            actor=actor,
            action='DECLARATION_SUBMITTED_FOR_APPROVAL',
            entity_type='BoeDeclaration',
            entity_id=declaration.id,
            before_data=before,
            after_data={'internal_status': 'INTERNAL_APPROVAL'},
        )
        return declaration

    @staticmethod
    @transaction.atomic
    def decide_internal_approval(declaration: BoeDeclaration, checker, decision: str, reason: str = ''):
        if declaration.prepared_by_id and checker.id == declaration.prepared_by_id:
            raise BoeBusinessError("Maker-checker violation: preparer cannot approve their own declaration.")
        if decision == 'REJECTED' and not (reason or '').strip():
            raise BoeBusinessError("A rejection reason is mandatory.")

        pending_approval = BoeApproval.objects.filter(
            company=declaration.company,
            declaration=declaration,
            target_type='DECLARATION',
            decision='PENDING',
        ).first()
        if pending_approval:
            pending_approval.decision = decision
            pending_approval.decided_by = checker
            pending_approval.decision_reason = reason
            pending_approval.decided_at = timezone.now()
            pending_approval.save()

        before = {'internal_status': declaration.internal_status}
        if decision == 'APPROVED':
            declaration.approved_by = checker
            declaration.approved_at = timezone.now()
            declaration.internal_status = 'BROKER_REVIEW' if declaration.broker_party_id else 'READY_TO_SUBMIT'
        else:
            declaration.internal_status = 'DRAFT'
        declaration.save(update_fields=['approved_by', 'approved_at', 'internal_status', 'updated_at'])

        BoeAuditService.log(
            company=declaration.company,
            actor=checker,
            action=f'DECLARATION_APPROVAL_{decision}',
            entity_type='BoeDeclaration',
            entity_id=declaration.id,
            before_data=before,
            after_data={'internal_status': declaration.internal_status, 'reason': reason},
        )
        return declaration

    @staticmethod
    @transaction.atomic
    def assign_broker(declaration: BoeDeclaration, broker_party, assigned_user, actor, due_at=None, instructions=''):
        if broker_party.company_id != declaration.company_id:
            raise BoeBusinessError("Broker party does not belong to the declaration tenant.")
        assignment = BoeBrokerAssignment.objects.create(
            company=declaration.company,
            declaration=declaration,
            broker_party=broker_party,
            assigned_user=assigned_user,
            country_code=declaration.jurisdiction.country_code if declaration.jurisdiction else declaration.destination_country,
            customs_office_code=declaration.customs_office_code,
            due_at=due_at,
            status='ASSIGNED',
            instructions=instructions,
            assigned_by=actor,
        )
        declaration.broker_party = broker_party
        if declaration.internal_status in ('VALIDATION', 'INTERNAL_APPROVAL'):
            declaration.internal_status = 'BROKER_REVIEW'
        declaration.save(update_fields=['broker_party', 'internal_status', 'updated_at'])
        BoeAuditService.log(
            company=declaration.company,
            actor=actor,
            action='BROKER_ASSIGNED',
            entity_type='BoeDeclaration',
            entity_id=declaration.id,
            after_data={'broker_party_id': broker_party.id, 'assignment_id': assignment.id},
        )
        return assignment

    @staticmethod
    @transaction.atomic
    def submit_to_authorised_gateway(
        declaration: BoeDeclaration,
        actor,
        channel: str = 'CUSTOMS_GATEWAY',
        provider_code: str = 'MOCK_SINGLE_WINDOW',
        idempotency_key: str = '',
    ) -> BoeFilingEvent:
        """
        Idempotent submission through configured authorised gateway / broker channel.
        Never marks declaration officially released from a UI click.
        """
        idem_key = (idempotency_key or f"SUB-{declaration.id}-v{declaration.current_version_no}-{uuid.uuid4().hex[:8]}").strip()
        existing = BoeFilingEvent.objects.filter(company=declaration.company, idempotency_key=idem_key).first()
        if existing:
            return existing

        if declaration.official_customs_status in ('ACKNOWLEDGED', 'RELEASED', 'ASSESSED_FINAL'):
            raise BoeBusinessError(
                f"Duplicate filing blocked: declaration already has official status '{declaration.official_customs_status}'."
            )
        if declaration.internal_status not in ('READY_TO_SUBMIT', 'BROKER_REVIEW', 'REJECTED', 'QUERY_RAISED'):
            raise BoeBusinessError(
                f"Declaration must pass validation & approval before submission (current internal status: {declaration.internal_status})."
            )

        config = BoeIntegrationConfig.objects.filter(
            company=declaration.company, provider_code=provider_code, is_active=True, is_deleted=False
        ).first()
        is_sandbox = config.is_sandbox if config else True

        event_type = 'RESUBMIT' if declaration.filing_events.exists() else 'SUBMIT'
        ver = BoeWorkflowService.create_immutable_version(
            declaration, reason='RESUBMISSION' if event_type == 'RESUBMIT' else 'SUBMISSION', actor=actor
        )
        correlation_id = f"COR-{uuid.uuid4().hex[:12].upper()}"

        payload = {
            'internal_boe_number': declaration.internal_boe_number,
            'country_code': declaration.jurisdiction.country_code if declaration.jurisdiction else declaration.destination_country,
            'customs_office_code': declaration.customs_office_code,
            'procedure_code': declaration.customs_procedure_code,
            'version_number': ver.version_number,
        }
        gw_result = BoeCustomsGatewayAdapter.submit_declaration(
            provider_code=provider_code,
            declaration_payload=payload,
            idempotency_key=idem_key,
            is_sandbox=is_sandbox,
        )

        filing_event = BoeFilingEvent.objects.create(
            company=declaration.company,
            declaration=declaration,
            declaration_version=ver,
            idempotency_key=idem_key,
            correlation_id=correlation_id,
            submission_channel=channel,
            gateway_provider=provider_code,
            message_id=gw_result.get('message_id', ''),
            official_declaration_ref=gw_result.get('official_declaration_ref', ''),
            event_type=event_type,
            status=gw_result.get('status', 'SENT'),
            attempt_count=1,
            submitted_at=timezone.now(),
            acknowledged_at=timezone.now() if gw_result.get('accepted') else None,
            request_payload_ref=payload,
            raw_response_payload=gw_result.get('raw_response', {}),
            initiated_by=actor,
        )

        BoeIntegrationEvent.objects.create(
            company=declaration.company,
            config=config,
            direction='OUTBOUND',
            correlation_id=correlation_id,
            idempotency_key=idem_key,
            event_name=f"BOE_{event_type}",
            payload_json=payload,
            response_json=gw_result.get('raw_response', {}),
            status='SUCCESS' if gw_result.get('accepted') else 'RETRYING',
        )

        declaration.internal_status = 'SUBMITTED'
        if gw_result.get('accepted'):
            declaration.official_customs_status = 'ACKNOWLEDGED'
            if gw_result.get('official_declaration_ref') and not declaration.official_boe_number:
                declaration.official_boe_number = gw_result['official_declaration_ref']
            declaration.filing_date = declaration.filing_date or timezone.now().date()
        else:
            declaration.official_customs_status = 'TRANSMITTED'
        declaration.save(update_fields=[
            'internal_status', 'official_customs_status', 'official_boe_number', 'filing_date', 'updated_at'
        ])

        BoeAuditService.log(
            company=declaration.company,
            actor=actor,
            action='DECLARATION_SUBMITTED_AUTHORISED_CHANNEL',
            entity_type='BoeDeclaration',
            entity_id=declaration.id,
            correlation_id=correlation_id,
            after_data={
                'filing_event_id': filing_event.id,
                'idempotency_key': idem_key,
                'official_declaration_ref': filing_event.official_declaration_ref,
                'status': filing_event.status,
            },
        )
        return filing_event


class BoeDocumentService:
    @staticmethod
    @transaction.atomic
    def upload_document_version(
        document: BoeDocument,
        filename: str,
        mime_type: str,
        content_bytes: bytes,
        actor,
        run_ocr: bool = False,
    ) -> BoeDocumentVersion:
        scan_result = BoeMalwareScanAdapter.scan(filename, content_bytes)
        if scan_result['status'] == 'INFECTED':
            raise BoeBusinessError(scan_result['detail'])

        stored = BoePrivateStorageAdapter.store_bytes(
            company_id=document.company_id,
            category='documents',
            filename=filename,
            content_bytes=content_bytes,
        )
        is_duplicate = BoeDocumentVersion.objects.filter(
            company=document.company,
            file_hash_sha256=stored['file_hash_sha256'],
            is_deleted=False,
        ).exists()

        next_ver = document.current_version_no + 1
        ocr_payload = {}
        ocr_status = 'NOT_REQUESTED'
        ocr_conf = None
        crosscheck_warnings = []

        if run_ocr:
            decl_ctx = {}
            if document.declaration:
                decl_ctx = {
                    'invoice_number': document.declaration.invoice_number,
                    'invoice_currency': document.declaration.invoice_currency,
                    'invoice_amount': document.declaration.invoice_amount,
                }
            ocr_payload = BoeOcrAdapter.extract(document.document_type, filename, content_bytes, decl_ctx)
            ocr_status = 'COMPLETED'
            ocr_conf = Decimal(str(ocr_payload.get('confidence_avg', 0)))
            if document.declaration and ocr_payload.get('fields', {}).get('currency', {}).get('value') != document.declaration.invoice_currency:
                crosscheck_warnings.append("OCR detected currency differs from declaration header currency.")

        version = BoeDocumentVersion.objects.create(
            company=document.company,
            document=document,
            version_number=next_ver,
            original_filename=filename,
            mime_type=mime_type or 'application/octet-stream',
            file_size_bytes=stored['file_size_bytes'],
            storage_object_key=stored['storage_object_key'],
            file_hash_sha256=stored['file_hash_sha256'],
            is_duplicate_hash=is_duplicate,
            malware_scan_status=scan_result['status'],
            malware_scanned_at=scan_result['scanned_at'],
            ocr_status=ocr_status,
            ocr_extracted_data=ocr_payload,
            ocr_confidence_avg=ocr_conf,
            ocr_crosscheck_warnings=crosscheck_warnings,
            uploaded_by=actor,
            is_immutable=True,
        )

        document.current_version_no = next_ver
        document.status = 'VALIDATION_REQUIRED' if run_ocr else 'UPLOADED'
        document.save(update_fields=['current_version_no', 'status', 'updated_at'])

        if document.declaration:
            BoeChecklistService.evaluate_and_sync_checklist(document.declaration)

        BoeAuditService.log(
            company=document.company,
            actor=actor,
            action='DOCUMENT_VERSION_UPLOADED',
            entity_type='BoeDocument',
            entity_id=document.id,
            after_data={
                'version_id': version.id,
                'version_number': next_ver,
                'sha256': stored['file_hash_sha256'],
                'is_duplicate_hash': is_duplicate,
            },
        )
        return version


class BoeAssessmentPaymentService:
    @staticmethod
    @transaction.atomic
    def calculate_internal_estimate(declaration: BoeDeclaration, actor) -> BoeAssessment:
        """
        Calculates a non-official internal duty estimate strictly from effective-dated,
        approved jurisdiction tariff & exchange rate reference data.
        """
        country = declaration.jurisdiction.country_code if declaration.jurisdiction else declaration.destination_country
        ref_date = declaration.filing_date or timezone.now().date()
        target_currency = declaration.jurisdiction.currency_code if declaration.jurisdiction else declaration.invoice_currency

        fx_rate = Decimal('1.000000')
        fx_source = '1:1 Same Currency'
        if declaration.invoice_currency != target_currency:
            rate_obj = BoeExchangeRate.objects.filter(
                Q(company=declaration.company) | Q(company__isnull=True),
                country_code=country,
                from_currency=declaration.invoice_currency,
                to_currency=target_currency,
                approval_status='APPROVED',
                effective_from__lte=ref_date,
                is_deleted=False,
            ).filter(Q(effective_to__isnull=True) | Q(effective_to__gte=ref_date)).order_by('-effective_from').first()
            if not rate_obj:
                raise BoeBusinessError(
                    f"No approved exchange rate found for {country} {declaration.invoice_currency}->{target_currency} on {ref_date}."
                )
            fx_rate = rate_obj.rate
            fx_source = f"{rate_obj.source_name} ({rate_obj.effective_from})"

        assessment = BoeAssessment.objects.create(
            company=declaration.company,
            declaration=declaration,
            assessment_kind='ESTIMATE_INTERNAL',
            assessment_reference=f"EST-{declaration.internal_boe_number}-{timezone.now().strftime('%H%M%S')}",
            currency_code=target_currency,
            is_official=False,
            recorded_by=actor,
            status='DRAFT',
            calculation_assumptions={
                'disclaimer': 'INTERNAL ESTIMATE ONLY — NOT AN OFFICIAL CUSTOMS ASSESSMENT.',
                'country_code': country,
                'reference_date': str(ref_date),
                'exchange_rate': str(fx_rate),
                'exchange_rate_source': fx_source,
            },
        )

        total_customs_val = Decimal('0.00')
        total_duty = Decimal('0.00')
        for line in declaration.item_lines.filter(is_deleted=False):
            tariff = line.tariff_reference
            if not tariff:
                tariff = BoeTariffReference.objects.filter(
                    Q(company=declaration.company) | Q(company__isnull=True),
                    country_code=country,
                    hs_code=line.hs_code,
                    approval_status='APPROVED',
                    effective_from__lte=ref_date,
                    is_deleted=False,
                ).filter(Q(effective_to__isnull=True) | Q(effective_to__gte=ref_date)).order_by('-effective_from').first()

            if not tariff:
                raise BoeBusinessError(
                    f"Line {line.line_number}: No approved effective-dated tariff reference found for HS {line.hs_code} in {country}."
                )

            cif_foreign = (
                (line.item_invoice_value or Decimal('0.00')) +
                (line.freight_allocated or Decimal('0.00')) +
                (line.insurance_allocated or Decimal('0.00')) +
                (line.assists_royalties_adjustments or Decimal('0.00'))
            )
            assessable_val = (cif_foreign * fx_rate).quantize(Decimal('0.01'))
            line.estimated_customs_value = assessable_val
            line.save(update_fields=['estimated_customs_value', 'updated_at'])
            total_customs_val += assessable_val

            running_base = assessable_val
            for comp in (tariff.duty_components_rates or []):
                rate_pct = Decimal(str(comp.get('rate_pct', '0.00')))
                basis = comp.get('basis', 'AD_VALOREM')
                base_val = assessable_val if basis == 'AD_VALOREM' else running_base
                amt = (base_val * rate_pct / Decimal('100')).quantize(Decimal('0.01'))
                BoeDutyComponent.objects.create(
                    company=declaration.company,
                    assessment=assessment,
                    item_line=line,
                    component_code=comp.get('code', 'DUTY'),
                    component_name=comp.get('name', 'Customs Duty'),
                    taxable_base=base_val,
                    rate_applied=rate_pct,
                    rate_source=f"{tariff.source_authority} ({tariff.effective_from})",
                    amount=amt,
                    exemption_amount=Decimal('0.00'),
                    net_payable=amt,
                )
                running_base += amt
                total_duty += amt

        assessment.assessed_customs_value = total_customs_val
        assessment.total_duty_tax_amount = total_duty
        assessment.save(update_fields=['assessed_customs_value', 'total_duty_tax_amount', 'updated_at'])

        BoeAuditService.log(
            company=declaration.company,
            actor=actor,
            action='INTERNAL_ESTIMATE_CALCULATED',
            entity_type='BoeAssessment',
            entity_id=assessment.id,
            after_data={'total_duty_tax_amount': str(total_duty), 'currency': target_currency},
        )
        return assessment

    @staticmethod
    @transaction.atomic
    def record_official_assessment(
        declaration: BoeDeclaration,
        assessment_kind: str,
        assessment_reference: str,
        currency_code: str,
        assessed_customs_value: Decimal,
        components_data: list,
        payment_due_date,
        actor,
    ) -> BoeAssessment:
        if assessment_kind not in ('PROVISIONAL_OFFICIAL', 'FINAL_OFFICIAL'):
            raise BoeBusinessError("Official assessment kind must be PROVISIONAL_OFFICIAL or FINAL_OFFICIAL.")

        total = sum(Decimal(str(c.get('net_payable', c.get('amount', '0.00')))) for c in components_data)
        assessment = BoeAssessment.objects.create(
            company=declaration.company,
            declaration=declaration,
            assessment_kind=assessment_kind,
            assessment_reference=assessment_reference,
            authority_timestamp=timezone.now(),
            currency_code=currency_code,
            assessed_customs_value=assessed_customs_value,
            total_duty_tax_amount=total,
            payment_due_date=payment_due_date,
            is_official=True,
            recorded_by=actor,
            status='FINAL' if assessment_kind == 'FINAL_OFFICIAL' else 'VERIFIED',
            calculation_assumptions={'source': 'Official Customs Authority Assessment'},
        )
        for c in components_data:
            BoeDutyComponent.objects.create(
                company=declaration.company,
                assessment=assessment,
                item_line_id=c.get('item_line_id'),
                component_code=c['component_code'],
                component_name=c.get('component_name', c['component_code']),
                taxable_base=Decimal(str(c.get('taxable_base', '0.00'))),
                rate_applied=Decimal(str(c.get('rate_applied', '0.0000'))),
                rate_source=c.get('rate_source', 'Official Customs Assessment'),
                amount=Decimal(str(c.get('amount', '0.00'))),
                exemption_amount=Decimal(str(c.get('exemption_amount', '0.00'))),
                net_payable=Decimal(str(c.get('net_payable', c.get('amount', '0.00')))),
            )

        declaration.internal_status = 'PAYMENT_PENDING' if total > Decimal('0.00') else 'ASSESSED'
        declaration.official_customs_status = 'ASSESSED_FINAL' if assessment_kind == 'FINAL_OFFICIAL' else 'ASSESSED_PROVISIONAL'
        declaration.save(update_fields=['internal_status', 'official_customs_status', 'updated_at'])

        BoeAuditService.log(
            company=declaration.company,
            actor=actor,
            action='OFFICIAL_ASSESSMENT_RECORDED',
            entity_type='BoeAssessment',
            entity_id=assessment.id,
            after_data={'assessment_reference': assessment_reference, 'total': str(total)},
        )
        return assessment

    @staticmethod
    @transaction.atomic
    def reconcile_declaration_payments(declaration: BoeDeclaration):
        """Reconciles verified/recorded payments against latest official assessment."""
        official = declaration.assessments.filter(is_official=True, is_deleted=False).order_by('-created_at').first()
        if not official:
            return {'reconciled': False, 'reason': 'No official assessment recorded yet.', 'assessed_total': '0.00', 'paid_total': '0.00', 'balance': '0.00'}

        paid_qs = declaration.payments.filter(is_deleted=False).exclude(verification_status='REVERSED')
        verified_total = paid_qs.filter(verification_status='VERIFIED').aggregate(s=Sum('amount'))['s'] or Decimal('0.00')
        recorded_total = paid_qs.aggregate(s=Sum('amount'))['s'] or Decimal('0.00')
        has_hold = paid_qs.filter(financial_hold_active=True).exists()
        balance = (official.total_duty_tax_amount - verified_total).quantize(Decimal('0.01'))

        reconciled = (balance <= Decimal('0.00')) and not has_hold
        if reconciled:
            declaration.internal_status = 'PAYMENT_VERIFIED'
            declaration.official_customs_status = 'PAYMENT_CONFIRMED'
            declaration.save(update_fields=['internal_status', 'official_customs_status', 'updated_at'])

        return {
            'reconciled': reconciled,
            'has_financial_hold': has_hold,
            'assessed_total': str(official.total_duty_tax_amount),
            'verified_paid_total': str(verified_total),
            'recorded_paid_total': str(recorded_total),
            'balance': str(balance),
            'currency_code': official.currency_code,
        }

    @staticmethod
    @transaction.atomic
    def release_financial_hold(payment: BoePayment, checker_user, reason: str):
        if not (reason or '').strip():
            raise BoeBusinessError("Reason is required to release a financial hold.")
        if payment.recorded_by_id and checker_user.id == payment.recorded_by_id:
            raise BoeBusinessError("Maker-checker violation: payment recorder cannot release the financial hold.")
        payment.financial_hold_active = False
        payment.hold_released_by = checker_user
        payment.hold_released_at = timezone.now()
        payment.financial_hold_reason = f"{payment.financial_hold_reason}\n[RELEASED]: {reason}".strip()
        payment.save()
        BoeAssessmentPaymentService.reconcile_declaration_payments(payment.declaration)
        BoeAuditService.log(
            company=payment.company,
            actor=checker_user,
            action='FINANCIAL_HOLD_RELEASED',
            entity_type='BoePayment',
            entity_id=payment.id,
            after_data={'reason': reason},
        )
        return payment


class BoeQueryExamService:
    @staticmethod
    @transaction.atomic
    def close_query(query: BoeCustomsQuery, outcome: str, evidence_doc, actor):
        if not (outcome or '').strip():
            raise BoeBusinessError("Query cannot be closed without a recorded closure outcome.")
        require_ev = query.declaration.jurisdiction.require_query_evidence_to_close if query.declaration.jurisdiction else True
        if require_ev and not evidence_doc and not query.closure_evidence_doc_id:
            raise BoeBusinessError("Jurisdiction policy requires closure evidence document before closing query.")
        query.closure_outcome = outcome
        if evidence_doc:
            query.closure_evidence_doc = evidence_doc
        query.status = 'CLOSED'
        query.closed_at = timezone.now()
        query.save()
        BoeAuditService.log(
            company=query.company, actor=actor, action='CUSTOMS_QUERY_CLOSED',
            entity_type='BoeCustomsQuery', entity_id=query.id, after_data={'outcome': outcome}
        )
        return query

    @staticmethod
    @transaction.atomic
    def close_examination(exam: BoeExamination, findings: str, report_doc, actor):
        if exam.hold_active:
            raise BoeBusinessError("Cannot close examination while an inspection hold is still active.")
        if not (findings or exam.findings or '').strip():
            raise BoeBusinessError("Examination cannot be closed without recorded findings.")
        require_ev = exam.declaration.jurisdiction.require_exam_evidence_to_close if exam.declaration.jurisdiction else True
        if require_ev and not report_doc and not exam.report_document_id:
            raise BoeBusinessError("Jurisdiction policy requires an examination report document before closing.")
        if findings:
            exam.findings = findings
        if report_doc:
            exam.report_document = report_doc
        exam.status = 'CLOSED'
        exam.completed_at = exam.completed_at or timezone.now()
        exam.save()
        BoeAuditService.log(
            company=exam.company, actor=actor, action='EXAMINATION_CLOSED',
            entity_type='BoeExamination', entity_id=exam.id, after_data={'status': 'CLOSED'}
        )
        return exam


class BoeReleaseClosureService:
    @staticmethod
    @transaction.atomic
    def record_release_event(
        declaration: BoeDeclaration,
        release_type: str,
        release_reference: str,
        authority_or_issuer: str,
        is_partial_release: bool = False,
        released_lines_summary: list = None,
        source_response_ref: str = '',
        evidence_document=None,
        actor=None,
    ) -> BoeReleaseEvent:
        if is_partial_release and declaration.jurisdiction and not declaration.jurisdiction.supports_partial_clearance:
            raise BoeBusinessError("Configured jurisdiction does not support partial clearance / partial release.")

        event = BoeReleaseEvent.objects.create(
            company=declaration.company,
            declaration=declaration,
            release_type=release_type,
            release_reference=release_reference,
            authority_or_issuer=authority_or_issuer,
            source_response_ref=source_response_ref,
            is_partial_release=is_partial_release,
            released_lines_summary=released_lines_summary or [],
            evidence_document=evidence_document,
            recorded_by=actor,
        )

        # Update line released quantities for partial release tracking
        for item in (released_lines_summary or []):
            line_id = item.get('line_id')
            qty = Decimal(str(item.get('released_qty', '0')))
            if line_id and qty > 0:
                ln = declaration.item_lines.filter(id=line_id).first()
                if ln:
                    if ln.released_quantity + qty > ln.quantity:
                        raise BoeBusinessError(f"Line {ln.line_number}: released quantity cannot exceed declared quantity.")
                    ln.released_quantity += qty
                    ln.save(update_fields=['released_quantity', 'updated_at'])

        if release_type == 'CUSTOMS_RELEASE':
            declaration.official_customs_status = 'PARTIALLY_RELEASED' if is_partial_release else 'RELEASED'
            declaration.internal_status = 'CUSTOMS_RELEASED'
        elif release_type in ('CARRIER_RELEASE', 'TERMINAL_RELEASE', 'WAREHOUSE_RELEASE', 'GATE_OUT'):
            if declaration.internal_status in ('CUSTOMS_RELEASED', 'PAYMENT_VERIFIED', 'EXAMINATION'):
                declaration.internal_status = 'CARRIER_RELEASED'
        declaration.save(update_fields=['internal_status', 'official_customs_status', 'updated_at'])

        BoeAuditService.log(
            company=declaration.company,
            actor=actor,
            action=f'RELEASE_RECORDED_{release_type}',
            entity_type='BoeReleaseEvent',
            entity_id=event.id,
            after_data={'release_reference': release_reference, 'is_partial_release': is_partial_release},
        )
        return event

    @staticmethod
    @transaction.atomic
    def close_declaration(declaration: BoeDeclaration, actor) -> BoeDeclaration:
        """Enforces configurable closure preconditions before marking BOE CLOSED."""
        blockers = []
        if declaration.official_customs_status != 'RELEASED':
            blockers.append(f"Official customs status must be RELEASED (currently {declaration.official_customs_status}).")

        recon = BoeAssessmentPaymentService.reconcile_declaration_payments(declaration)
        if not recon['reconciled']:
            blockers.append(f"Payment reconciliation incomplete: {recon.get('reason') or 'Balance ' + recon.get('balance', '')}.")

        if declaration.customs_queries.filter(is_deleted=False).exclude(status='CLOSED').exists():
            blockers.append("There are open customs queries.")
        if declaration.examinations.filter(is_deleted=False).exclude(status='CLOSED').exists():
            blockers.append("There are open customs examinations or active inspection holds.")
        if declaration.checklist_items.filter(is_deleted=False, is_mandatory=True).exclude(completion_status__in=['APPROVED', 'WAIVED']).exists():
            blockers.append("Mandatory document checklist items are not all approved/waived.")

        if declaration.jurisdiction and declaration.jurisdiction.require_original_docs_before_closure:
            pending_originals = declaration.documents.filter(
                is_deleted=False, original_required=True
            ).exclude(original_status__in=['VERIFIED_ORIGINAL', 'SUBMITTED_TO_CUSTOMS'])
            if pending_originals.exists():
                blockers.append("Original physical documents required by jurisdiction are not verified/submitted.")

        if blockers:
            raise BoeBusinessError("Cannot close BOE: " + " | ".join(blockers))

        retention_years = declaration.jurisdiction.retention_years if declaration.jurisdiction else 7
        declaration.internal_status = 'CLOSED'
        declaration.closed_by = actor
        declaration.closed_at = timezone.now()
        declaration.retention_until_date = (timezone.now() + timedelta(days=365 * retention_years)).date()
        declaration.save(update_fields=['internal_status', 'closed_by', 'closed_at', 'retention_until_date', 'updated_at'])

        BoeAuditService.log(
            company=declaration.company,
            actor=actor,
            action='BOE_CLOSED',
            entity_type='BoeDeclaration',
            entity_id=declaration.id,
            after_data={'retention_until_date': str(declaration.retention_until_date)},
        )
        return declaration


class BoeAmendmentRefundService:
    @staticmethod
    @transaction.atomic
    def approve_amendment(amendment: BoeAmendment, checker, decision: str, reason: str = ''):
        if amendment.requested_by_id and checker.id == amendment.requested_by_id:
            raise BoeBusinessError("Maker-checker violation: requester cannot approve their own amendment.")
        if decision == 'REJECTED' and not (reason or '').strip():
            raise BoeBusinessError("Rejection reason is mandatory.")

        amendment.status = 'APPROVED' if decision == 'APPROVED' else 'REJECTED'
        amendment.approved_by = checker
        amendment.approved_at = timezone.now()
        amendment.save()

        if decision == 'APPROVED':
            # Apply header changes from proposed_values if present, preserving immutable prior versions
            decl = amendment.declaration
            for field_name, new_val in (amendment.proposed_values or {}).items():
                if hasattr(decl, field_name) and field_name not in ('id', 'company', 'company_id', 'internal_boe_number'):
                    setattr(decl, field_name, new_val)
            decl.save()
            BoeWorkflowService.create_immutable_version(decl, reason='AMENDMENT_APPROVED', actor=checker)

        BoeAuditService.log(
            company=amendment.company,
            actor=checker,
            action=f'AMENDMENT_{decision}',
            entity_type='BoeAmendment',
            entity_id=amendment.id,
            after_data={'status': amendment.status, 'reason': reason},
        )
        return amendment

    @staticmethod
    @transaction.atomic
    def create_refund_claim(declaration: BoeDeclaration, payload: dict, actor) -> BoeRefundClaim:
        if declaration.jurisdiction and not declaration.jurisdiction.supports_refund_claims:
            raise BoeBusinessError("Refund / drawback claims are disabled for this jurisdiction configuration.")
        claim = BoeRefundClaim.objects.create(
            company=declaration.company,
            declaration=declaration,
            claim_ref=payload.get('claim_ref') or f"CLM-{uuid.uuid4().hex[:8].upper()}",
            claim_type=payload.get('claim_type', 'REFUND'),
            jurisdiction_rule_ref=payload.get('jurisdiction_rule_ref', ''),
            claimed_amount=Decimal(str(payload['claimed_amount'])),
            currency_code=payload.get('currency_code', declaration.invoice_currency),
            reason=payload['reason'],
            supporting_evidence=payload.get('supporting_evidence', []),
            prepared_by=actor,
            status='DRAFT',
        )
        BoeAuditService.log(
            company=declaration.company,
            actor=actor,
            action='REFUND_CLAIM_CREATED',
            entity_type='BoeRefundClaim',
            entity_id=claim.id,
            after_data={'claim_ref': claim.claim_ref, 'claimed_amount': str(claim.claimed_amount)},
        )
        return claim


class BoeReportExportService:
    """Generates permission-filtered CSV, XLSX, and PDF reports with audit metadata."""

    @staticmethod
    def build_register_rows(declarations_qs):
        headers = [
            'Internal BOE No', 'Official BOE No', 'Country', 'Declaration Name',
            'Importer', 'Broker', 'Customs Office', 'Port', 'Mode',
            'Invoice Currency', 'Invoice Amount', 'Internal Status', 'Official Status', 'Filing Date'
        ]
        rows = []
        for d in declarations_qs.select_related('jurisdiction', 'importer_party', 'broker_party'):
            rows.append([
                d.internal_boe_number,
                d.official_boe_number or '-',
                d.jurisdiction.country_code if d.jurisdiction else d.destination_country,
                d.declaration_name,
                d.importer_party.legal_name if d.importer_party else '-',
                d.broker_party.legal_name if d.broker_party else '-',
                d.customs_office_code,
                d.port_code,
                d.transport_mode,
                d.invoice_currency,
                str(d.invoice_amount),
                d.internal_status,
                d.official_customs_status,
                str(d.filing_date or '-'),
            ])
        return headers, rows

    @staticmethod
    def export_csv(headers, rows, metadata: dict) -> bytes:
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([f"# Report: {metadata.get('report_type', 'BOE_REGISTER')}"])
        writer.writerow([f"# Generated At: {metadata.get('generated_at')} ({metadata.get('timezone', 'UTC')}) | Currency Basis: {metadata.get('currency_basis', 'USD')}"])
        writer.writerow([f"# Applied Filters: {metadata.get('filters', {})}"])
        writer.writerow(headers)
        for row in rows:
            writer.writerow(row)
        return buf.getvalue().encode('utf-8-sig')

    @staticmethod
    def export_xlsx(headers, rows, metadata: dict) -> bytes:
        """Creates a standards-compliant OOXML .xlsx workbook using Python's built-in zipfile."""
        all_rows = [
            [f"GlobSuite BOE Report: {metadata.get('report_type', 'BOE_REGISTER')}"],
            [f"Generated: {metadata.get('generated_at')} ({metadata.get('timezone', 'UTC')}) | Currency: {metadata.get('currency_basis', 'USD')}"],
            headers,
        ] + rows

        def col_letter(idx):
            s = ''
            while idx >= 0:
                s = chr(idx % 26 + 65) + s
                idx = idx // 26 - 1
            return s

        sheet_rows_xml = []
        for r_idx, row in enumerate(all_rows, start=1):
            cells = []
            for c_idx, val in enumerate(row):
                ref = f"{col_letter(c_idx)}{r_idx}"
                cells.append(f'<c r="{ref}" t="inlineStr"><is><t>{escape(str(val))}</t></is></c>')
            sheet_rows_xml.append(f'<row r="{r_idx}">{"".join(cells)}</row>')

        sheet_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            f'<sheetData>{"".join(sheet_rows_xml)}</sheetData>'
            '</worksheet>'
        )
        workbook_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            '<sheets><sheet name="BOE Report" sheetId="1" r:id="rId1"/></sheets></workbook>'
        )
        rels_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            '</Relationships>'
        )
        wb_rels_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
            '</Relationships>'
        )
        content_types_xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            '<Default Extension="xml" ContentType="application/xml"/>'
            '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            '</Types>'
        )

        out = io.BytesIO()
        with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
            zf.writestr('[Content_Types].xml', content_types_xml)
            zf.writestr('_rels/.rels', rels_xml)
            zf.writestr('xl/workbook.xml', workbook_xml)
            zf.writestr('xl/_rels/workbook.xml.rels', wb_rels_xml)
            zf.writestr('xl/worksheets/sheet1.xml', sheet_xml)
        return out.getvalue()

    @staticmethod
    def export_pdf(headers, rows, metadata: dict) -> bytes:
        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=landscape(A4), leftMargin=20, rightMargin=20, topMargin=24, bottomMargin=24)
        styles = getSampleStyleSheet()
        elements = [
            Paragraph(f"<b>GlobSuite BOE Report: {escape(str(metadata.get('report_type', 'BOE Register')))}</b>", styles['Heading2']),
            Paragraph(
                f"Generated: {escape(str(metadata.get('generated_at')))} ({escape(str(metadata.get('timezone', 'UTC')))}) | "
                f"Currency Basis: {escape(str(metadata.get('currency_basis', 'USD')))}",
                styles['Normal'],
            ),
            Spacer(1, 10),
        ]
        table_data = [headers[:9]] + [r[:9] for r in rows[:200]]
        t = Table(table_data, repeatRows=1)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#12304A')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 7.5),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#DCE3EA')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F5F7FA')]),
        ]))
        elements.append(t)
        doc.build(elements)
        return buf.getvalue()

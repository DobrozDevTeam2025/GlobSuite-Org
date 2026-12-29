"""
GlobSuite Bill of Entry (BOE) Management System
Celery Background Tasks (OCR Processing, Deadline Alerts, Retry Queue & Async Reports)
"""
from celery import shared_task
from django.utils import timezone

from apps.boe.boe_adapters import BoeOcrAdapter, BoePrivateStorageAdapter
from apps.boe.boe_models import (
    BoeCustomsQuery,
    BoeDeclaration,
    BoeDocumentVersion,
    BoeIntegrationEvent,
    BoeReportJob,
)
from apps.boe.boe_services import BoeAuditService, BoeReportExportService


@shared_task(name='boe.process_document_ocr_task')
def process_document_ocr_task(company_id: int, version_id: int):
    version = BoeDocumentVersion.objects.filter(id=version_id, company_id=company_id, is_deleted=False).select_related('document', 'document__declaration').first()
    if not version:
        return {'status': 'not_found'}

    content = BoePrivateStorageAdapter.read_bytes(company_id, version.storage_object_key)
    decl = version.document.declaration
    ctx = {
        'invoice_number': decl.invoice_number if decl else '',
        'invoice_currency': decl.invoice_currency if decl else 'USD',
        'invoice_amount': str(decl.invoice_amount) if decl else '0.00',
    }
    extracted = BoeOcrAdapter.extract(version.document.document_type, version.original_filename, content, ctx)
    version.ocr_extracted_data = extracted
    version.ocr_status = 'COMPLETED'
    version.ocr_confidence_avg = extracted.get('confidence_avg')
    version.save(update_fields=['ocr_extracted_data', 'ocr_status', 'ocr_confidence_avg', 'updated_at'])
    return {'status': 'completed', 'version_id': version_id}


@shared_task(name='boe.flag_overdue_queries_task')
def flag_overdue_queries_task(company_id: int = None):
    now = timezone.now()
    qs = BoeCustomsQuery.objects.filter(
        is_deleted=False,
        status__in=['OPEN', 'IN_REVIEW', 'RESPONSE_DRAFTED', 'FURTHER_QUERY'],
        response_deadline__lt=now,
    )
    if company_id:
        qs = qs.filter(company_id=company_id)
    updated = qs.update(status='OVERDUE')
    return {'flagged_overdue': updated}


@shared_task(name='boe.generate_async_report_task')
def generate_async_report_task(report_job_id: int):
    job = BoeReportJob.objects.filter(id=report_job_id, is_deleted=False).first()
    if not job:
        return {'status': 'not_found'}
    job.status = 'PROCESSING'
    job.save(update_fields=['status', 'updated_at'])

    qs = BoeDeclaration.objects.filter(company_id=job.company_id, is_deleted=False)
    filters = job.filters_json or {}
    if filters.get('internal_status'):
        qs = qs.filter(internal_status=filters['internal_status'])
    if filters.get('customs_office_code'):
        qs = qs.filter(customs_office_code=filters['customs_office_code'])

    headers, rows = BoeReportExportService.build_register_rows(qs)
    meta = {
        'report_type': job.report_type,
        'generated_at': timezone.now().isoformat(),
        'timezone': job.timezone_name,
        'currency_basis': job.currency_basis,
        'filters': filters,
    }
    if job.export_format == 'PDF':
        content = BoeReportExportService.export_pdf(headers, rows, meta)
        ext = 'pdf'
    elif job.export_format == 'XLSX':
        content = BoeReportExportService.export_xlsx(headers, rows, meta)
        ext = 'xlsx'
    else:
        content = BoeReportExportService.export_csv(headers, rows, meta)
        ext = 'csv'

    stored = BoePrivateStorageAdapter.store_bytes(
        company_id=job.company_id,
        category='reports',
        filename=f"{job.report_type.lower()}_{job.id}.{ext}",
        content_bytes=content,
    )
    job.file_object_key = stored['storage_object_key']
    job.status = 'COMPLETED'
    job.generated_at = timezone.now()
    job.save(update_fields=['file_object_key', 'status', 'generated_at', 'updated_at'])
    BoeAuditService.log(job.company, job.requested_by, 'REPORT_JOB_COMPLETED', 'BoeReportJob', job.id)
    return {'status': 'completed', 'job_id': job.id}


@shared_task(name='boe.retry_failed_integrations_task')
def retry_failed_integrations_task():
    events = BoeIntegrationEvent.objects.filter(status='RETRYING', is_deleted=False)
    moved_dead = 0
    for ev in events:
        if ev.retry_count >= 5:
            ev.status = 'DEAD_LETTER'
            ev.save(update_fields=['status', 'updated_at'])
            moved_dead += 1
        else:
            ev.retry_count += 1
            ev.save(update_fields=['retry_count', 'updated_at'])
    return {'dead_lettered': moved_dead}

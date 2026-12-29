import csv
import hashlib
import io
import uuid
from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from .freight_models import (
    FreightAgentSettlement, FreightAuditLog, FreightBooking, FreightBuyerPo,
    FreightCarbonLedger, FreightCassReconciliation, FreightCbamEudrRecord,
    FreightCustomsDeclaration, FreightDocument, FreightDutyDrawback,
    FreightEnquiry, FreightException, FreightFxContract, FreightGeneralAverage,
    FreightHouseShipment, FreightInvoice, FreightJobCost, FreightMasterJob,
    FreightMilestone, FreightOsraDispute, FreightQuotation,
    FreightQuotationLine, FreightRegulatoryManifest, FreightTelemetryInbox,
    FreightUldPlan,
)


class FreightBusinessError(Exception):
    """Domain validation, regulatory guard, or hard-delete lock failure."""
    pass


class FreightService:
    @staticmethod
    @transaction.atomic
    def convert_enquiry_to_quote(enquiry_id: int, lines_data: list, validity_days: int = 14, transit_days: int = 18):
        enquiry = FreightEnquiry.objects.get(id=enquiry_id)
        quote_num = f"QT-{timezone.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

        total_buy = Decimal('0.00')
        total_sell = Decimal('0.00')
        for item in lines_data:
            q = Decimal(str(item.get('quantity', 1)))
            b = Decimal(str(item.get('buy_unit_price', 0)))
            s = Decimal(str(item.get('sell_unit_price', 0)))
            total_buy += (q * b)
            total_sell += (q * s)

        margin_amt = total_sell - total_buy
        margin_pct = (margin_amt / total_sell * 100) if total_sell > 0 else Decimal('0.00')
        today = timezone.now().date()
        expiry = today + timezone.timedelta(days=validity_days)

        quotation = FreightQuotation.objects.create(
            company=enquiry.company,
            quote_number=quote_num,
            enquiry=enquiry,
            customer=enquiry.customer,
            validity_start=today,
            validity_end=expiry,
            currency='USD',
            total_buy_amount=total_buy,
            total_sell_amount=total_sell,
            margin_amount=margin_amt,
            margin_percent=margin_pct,
            estimated_transit_days=transit_days,
            status='ISSUED',
        )

        for item in lines_data:
            q = Decimal(str(item.get('quantity', 1)))
            b = Decimal(str(item.get('buy_unit_price', 0)))
            s = Decimal(str(item.get('sell_unit_price', 0)))
            FreightQuotationLine.objects.create(
                quotation=quotation,
                charge_name=item.get('charge_name', 'Ocean Freight'),
                charge_category=item.get('charge_category', 'BASE_FREIGHT'),
                unit_basis=item.get('unit_basis', 'PER_CONTAINER'),
                quantity=q,
                buy_unit_price=b,
                sell_unit_price=s,
                total_buy=(q * b),
                total_sell=(q * s),
            )

        enquiry.status = 'QUOTED'
        enquiry.save(update_fields=['status'])
        return quotation

    @staticmethod
    @transaction.atomic
    def convert_quote_to_booking(quote_id: int, carrier_id: int, vessel_flight: str, voyage_flight_num: str):
        quote = FreightQuotation.objects.get(id=quote_id)
        book_num = f"BK-{timezone.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

        quote.status = 'ACCEPTED'
        quote.save(update_fields=['status'])
        if quote.enquiry:
            quote.enquiry.status = 'ACCEPTED'
            quote.enquiry.save(update_fields=['status'])

        now = timezone.now()
        return FreightBooking.objects.create(
            company=quote.company,
            booking_number=book_num,
            enquiry=quote.enquiry,
            quotation=quote,
            customer=quote.customer,
            carrier_id=carrier_id,
            carrier_booking_reference=f"CARR-{uuid.uuid4().hex[:8].upper()}",
            mode=quote.enquiry.mode if quote.enquiry else 'OCEAN',
            vessel_or_flight=vessel_flight,
            voyage_or_flight_number=voyage_flight_num,
            cargo_cut_off_date=now + timezone.timedelta(days=4),
            doc_si_cut_off_date=now + timezone.timedelta(days=5),
            vgm_cut_off_date=now + timezone.timedelta(days=5),
            equipment_quantity=1,
            status='CONFIRMED',
        )

    @staticmethod
    @transaction.atomic
    def create_master_job_from_booking(booking_id: int, master_doc_no: str, direction: str = 'EXPORT'):
        booking = FreightBooking.objects.get(id=booking_id)
        job_num = f"JOB-{timezone.now().strftime('%Y%m')}-{uuid.uuid4().hex[:6].upper()}"
        dep = timezone.now() + timezone.timedelta(days=7)
        arr = dep + timezone.timedelta(days=16)
        enquiry = booking.enquiry
        orig = enquiry.origin_port if enquiry else 'DEHAM'
        dest = enquiry.destination_port if enquiry else 'USNYC'
        orig_c = enquiry.origin_country if enquiry else 'Germany'
        dest_c = enquiry.destination_country if enquiry else 'United States'
        w = enquiry.gross_weight_kg if enquiry else Decimal('18500.00')
        cbm = enquiry.volume_cbm if enquiry else Decimal('45.000')
        rev = booking.quotation.total_sell_amount if booking.quotation else Decimal('3800.00')
        cost = booking.quotation.total_buy_amount if booking.quotation else Decimal('2900.00')

        master_job = FreightMasterJob.objects.create(
            company=booking.company,
            job_number=job_num,
            booking=booking,
            mode=booking.mode,
            direction=direction,
            master_document_number=master_doc_no,
            carrier=booking.carrier,
            origin_country=orig_c,
            origin_port=orig,
            destination_country=dest_c,
            destination_port=dest,
            planned_departure=dep,
            planned_arrival=arr,
            total_teu=Decimal('1.00'),
            total_gross_weight_kg=w,
            total_chargeable_weight_kg=w,
            total_volume_cbm=cbm,
            status='OPEN',
            currency='USD',
            total_estimated_revenue=rev,
            total_estimated_cost=cost,
        )

        milestones = [
            ('BOOKING_CONFIRMED', 'Carrier Space Confirmed', dep - timezone.timedelta(days=6)),
            ('CARGO_RECEIVED', 'Cargo Received at Origin CFS', dep - timezone.timedelta(days=3)),
            ('CUSTOMS_EXPORT_CLEARED', 'Export Customs Cleared', dep - timezone.timedelta(days=1)),
            ('DEPARTED', 'Vessel / Flight Departed', dep),
            ('ARRIVED', 'Arrived at Destination Port', arr),
            ('CUSTOMS_RELEASED', 'Import Clearance Release', arr + timezone.timedelta(days=1)),
            ('DELIVERED', 'Cargo Delivered to Consignee / POD', arr + timezone.timedelta(days=2)),
        ]
        for code, name, plan_dt in milestones:
            FreightMilestone.objects.create(
                master_job=master_job,
                milestone_code=code,
                milestone_name=name,
                planned_at=plan_dt,
                location_name=orig if 'DEPARTED' not in code and 'ARRIVED' not in code else dest,
                is_completed=(code == 'BOOKING_CONFIRMED'),
            )
        return master_job


class FreightEnterpriseService:
    """Enterprise CRUD lifecycle, hard-delete locks, EDI idempotency, document signing & batch ops."""

    REGULATED_FIELDS = {
        'master_document_number', 'status', 'financial_status',
        'total_actual_revenue', 'total_actual_cost', 'branch_code', 'carrier',
    }

    @staticmethod
    def write_audit(company, actor, action: str, entity_type: str, entity_id: str, reason: str, before_data: dict, after_data: dict):
        return FreightAuditLog.objects.create(
            company=company,
            actor=actor if (actor and getattr(actor, 'is_authenticated', False)) else None,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            reason_for_edit=reason or '',
            before_json=before_data,
            after_json=after_data,
        )

    @classmethod
    @transaction.atomic
    def create_master_job_idempotent(cls, company, serializer, actor):
        idem_key = (serializer.validated_data.get('idempotency_key') or '').strip()
        if idem_key:
            existing = FreightMasterJob.objects.filter(company=company, idempotency_key=idem_key, is_deleted=False).first()
            if existing:
                return existing, False
        job = serializer.save(company=company)
        cls.write_audit(
            company, actor, 'MASTER_JOB_CREATED', 'FreightMasterJob', job.id,
            'Job file initialized', {}, {'job_number': job.job_number, 'status': job.status},
        )
        return job, True

    @classmethod
    @transaction.atomic
    def update_master_job_with_audit(cls, job: FreightMasterJob, validated_data: dict, reason_for_edit: str, actor):
        changing_regulated = any(
            k in validated_data and validated_data[k] != getattr(job, k)
            for k in cls.REGULATED_FIELDS
        )
        if changing_regulated and not (reason_for_edit or '').strip():
            raise FreightBusinessError("Reason for edit is mandatory when amending master document #, branch, financial totals, or status.")

        before = {
            'status': job.status,
            'financial_status': job.financial_status,
            'master_document_number': job.master_document_number,
            'total_actual_revenue': str(job.total_actual_revenue),
            'total_actual_cost': str(job.total_actual_cost),
            'branch_code': job.branch_code,
        }
        for k, v in validated_data.items():
            setattr(job, k, v)
        if reason_for_edit:
            job.last_edit_reason = reason_for_edit.strip()
        job.save()

        after = {
            'status': job.status,
            'financial_status': job.financial_status,
            'master_document_number': job.master_document_number,
            'total_actual_revenue': str(job.total_actual_revenue),
            'total_actual_cost': str(job.total_actual_cost),
            'branch_code': job.branch_code,
        }
        cls.write_audit(job.company, actor, 'MASTER_JOB_UPDATED', 'FreightMasterJob', job.id, reason_for_edit, before, after)
        return job

    @classmethod
    @transaction.atomic
    def archive_master_job(cls, job: FreightMasterJob, reason_code: str, reason_notes: str, actor):
        if not reason_code:
            raise FreightBusinessError("Structured archive reason_code is required.")
        if job.documents.filter(document_type__in=['HBL', 'HAWB', 'MBL', 'MAWB'], status__in=['ISSUED', 'SURRENDERED', 'APPROVED']).exists():
            raise FreightBusinessError(f"Hard-delete lock active: Job {job.job_number} has issued legal transport documents (HBL/HAWB/MBL/MAWB).")
        if job.customs_declarations.filter(is_deleted=False, status__in=['SUBMITTED', 'CLEARED', 'EXAMINATION']).exists():
            raise FreightBusinessError(f"Hard-delete lock active: Job {job.job_number} has lodged customs declarations.")
        if job.invoices.filter(is_deleted=False, status__in=['ISSUED', 'PARTIALLY_PAID', 'PAID']).exists() or job.costs.filter(is_invoiced=True).exists():
            raise FreightBusinessError(f"Hard-delete lock active: Job {job.job_number} has posted financial accruals or issued invoices.")

        before = {'status': job.status, 'is_deleted': job.is_deleted}
        job.is_deleted = True
        job.status = 'CANCELLED'
        job.archive_reason_code = reason_code
        job.archive_notes = reason_notes or ''
        job.save(update_fields=['is_deleted', 'status', 'archive_reason_code', 'archive_notes', 'updated_at'])
        cls.write_audit(
            job.company, actor, 'MASTER_JOB_ARCHIVED', 'FreightMasterJob', job.id,
            f"{reason_code}: {reason_notes}".strip(': '), before, {'status': 'CANCELLED', 'is_deleted': True},
        )
        return job

    @classmethod
    @transaction.atomic
    def bulk_import_master_jobs(cls, company, rows: list, default_carrier, actor, dry_run: bool = True):
        preview = []
        created_ids = []
        now = timezone.now()
        for idx, row in enumerate(rows, start=1):
            errs = []
            job_num = (row.get('job_number') or '').strip()
            master_doc = (row.get('master_document_number') or '').strip()
            orig_port = (row.get('origin_port') or '').strip()
            dest_port = (row.get('destination_port') or '').strip()
            if not job_num:
                errs.append('Missing job_number')
            if not master_doc:
                errs.append('Missing master_document_number')
            if not orig_port or not dest_port:
                errs.append('Missing origin_port or destination_port')
            if dry_run and FreightMasterJob.objects.filter(job_number=job_num).exists():
                errs.append('Duplicate job_number')

            preview.append({'row': idx, 'job_number': job_num, 'master_document_number': master_doc, 'valid': len(errs) == 0, 'errors': errs})

            if not dry_run and len(errs) == 0:
                idem = row.get('idempotency_key') or f"BULK-FRT-{company.id}-{job_num}"
                existing = FreightMasterJob.objects.filter(company=company, idempotency_key=idem, is_deleted=False).first()
                if existing:
                    created_ids.append(existing.id)
                    continue
                j = FreightMasterJob.objects.create(
                    company=company,
                    job_number=job_num,
                    master_document_number=master_doc,
                    mode=row.get('mode', 'OCEAN'),
                    direction=row.get('direction', 'EXPORT'),
                    carrier=default_carrier,
                    origin_port=orig_port,
                    destination_port=dest_port,
                    planned_departure=now + timezone.timedelta(days=5),
                    planned_arrival=now + timezone.timedelta(days=20),
                    idempotency_key=idem,
                )
                cls.write_audit(company, actor, 'MASTER_JOB_BULK_IMPORT', 'FreightMasterJob', j.id, 'CSV Bulk Import', {}, {'job_number': j.job_number})
                created_ids.append(j.id)

        return {
            'dry_run': dry_run,
            'total_rows': len(rows),
            'valid_rows': sum(1 for p in preview if p['valid']),
            'error_rows': sum(1 for p in preview if not p['valid']),
            'created_job_ids': created_ids,
            'preview': preview,
        }

    @classmethod
    @transaction.atomic
    def ingest_carrier_edi_event(cls, company, job: FreightMasterJob, payload: dict):
        event_uuid = (payload.get('carrier_event_uuid') or '').strip()
        if not event_uuid:
            raise FreightBusinessError("carrier_event_uuid is required for idempotent EDI event ingestion.")
        existing = FreightTelemetryInbox.objects.filter(carrier_event_uuid=event_uuid).first()
        if existing:
            return {'status': 'DUPLICATE_IGNORED', 'inbox_id': existing.id, 'milestone_updated': False}

        ev_time = payload.get('event_time_utc') or timezone.now()
        if isinstance(ev_time, str):
            ev_time = parse_datetime(ev_time) or timezone.now()
        if timezone.is_naive(ev_time):
            ev_time = timezone.make_aware(ev_time, timezone.utc)

        inbox = FreightTelemetryInbox.objects.create(
            company=company,
            master_job=job,
            carrier_event_uuid=event_uuid,
            source_protocol=payload.get('source_protocol', 'EDI_315'),
            milestone_code=payload.get('milestone_code', 'IN_TRANSIT'),
            location_unlocode=payload.get('location_unlocode', job.destination_port),
            event_time_utc=ev_time,
            payload_json=payload,
        )

        # Handle out-of-order events: do not overwrite if a newer actual_at milestone already exists
        latest_existing = job.milestones.filter(milestone_code=inbox.milestone_code, actual_at__isnull=False).first()
        updated = False
        if not latest_existing or latest_existing.actual_at < ev_time:
            FreightMilestone.objects.create(
                master_job=job,
                milestone_code=inbox.milestone_code,
                milestone_name=f"{inbox.source_protocol}: {inbox.milestone_code}",
                actual_at=ev_time,
                event_time_utc=ev_time,
                ingestion_time_utc=timezone.now(),
                event_idempotency_key=event_uuid,
                source_feed=inbox.source_protocol,
                location_name=inbox.location_unlocode,
                is_completed=True,
                updated_by=f"EDI Gateway ({inbox.source_protocol})",
            )
            updated = True
        return {'status': 'INGESTED', 'inbox_id': inbox.id, 'milestone_updated': updated}

    @classmethod
    @transaction.atomic
    def sign_and_hash_document(cls, doc: FreightDocument, signer_name: str, company, actor):
        digest = hashlib.sha256(f"{doc.document_code}|{doc.document_type}|v{doc.version}|{signer_name}".encode()).hexdigest()
        doc.is_e_signed = True
        doc.signed_by = signer_name
        doc.signed_at_utc = timezone.now()
        doc.sha256_checksum = digest
        doc.status = 'ISSUED'
        doc.save(update_fields=['is_e_signed', 'signed_by', 'signed_at_utc', 'sha256_checksum', 'status', 'updated_at'])
        cls.write_audit(company, actor, 'DOCUMENT_ESIGNED', 'FreightDocument', doc.id, f"Tamper-evident SHA-256 signature by {signer_name}", {}, {'sha256': digest})
        return doc

    @staticmethod
    def build_batch_manifest_pdf(jobs_qs) -> bytes:
        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=landscape(A4), leftMargin=20, rightMargin=20, topMargin=24, bottomMargin=24)
        styles = getSampleStyleSheet()
        elements = [
            Paragraph("<b>GlobSuite Freight Management — Batch Master Consignment Manifest</b>", styles['Heading2']),
            Paragraph(f"Generated UTC: {timezone.now().isoformat()} | Master Files: {jobs_qs.count()}", styles['Normal']),
            Spacer(1, 10),
        ]
        table_data = [['Job #', 'Master Doc', 'Mode', 'Origin -> Dest', 'Carrier', 'TEU / Kg', 'Status']]
        for j in jobs_qs.select_related('carrier'):
            table_data.append([
                j.job_number,
                j.master_document_number,
                j.mode,
                f"{j.origin_port} -> {j.destination_port}",
                j.carrier.company_name if j.carrier else '-',
                f"{j.total_teu} TEU / {j.total_gross_weight_kg} kg",
                j.status,
            ])
        t = Table(table_data, repeatRows=1)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#123456')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#D9E1E8')),
        ]))
        elements.append(t)
        doc.build(elements)
        return buf.getvalue()


class FreightReportingService:
    """Generates all 15 pre-configured enterprise Freight reports + CSV/PDF export."""

    REPORT_TYPES = (
        'CBAM_EMISSIONS',
        'EUDR_DEFORESTATION',
        'OSRA_DD_DISPUTES',
        'DUTY_DRAWBACK_REFUND',
        'BUYER_CONSOL_PO',
        'ULD_CONTOUR_LOSS',
        'GENERAL_AVERAGE_EXPOSURE',
        'FX_HEDGING_EXPOSURE',
        'LANE_PROFITABILITY',
        'REGULATORY_MANIFESTS',
        'GLEC_CARBON_SCOPE3',
        'CARRIER_ROLLOVER_LOSS',
        'IATA_CASS_RECON',
        'AGENT_PROFIT_SHARE',
        'CUSTOMER_SLA_OTIF',
    )

    @classmethod
    def generate_report(cls, company_id, report_type: str):
        j_qs = FreightMasterJob.objects.filter(is_deleted=False)
        if company_id:
            j_qs = j_qs.filter(company_id=company_id)

        if report_type == 'CBAM_EMISSIONS':
            headers = ['Reference', 'Job #', 'HS Commodity', 'Embedded tCO2e', 'Status']
            qs = FreightCbamEudrRecord.objects.filter(regulation_type='CBAM').select_related('master_job')
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[r.reference_code, r.master_job.job_number, r.hs_commodity, str(r.embedded_emissions_tco2e), r.compliance_status] for r in qs]
        elif report_type == 'EUDR_DEFORESTATION':
            headers = ['Reference', 'Job #', 'Commodity', 'Farm Polygon GeoJSON', 'Status']
            qs = FreightCbamEudrRecord.objects.filter(regulation_type='EUDR').select_related('master_job')
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[r.reference_code, r.master_job.job_number, r.hs_commodity, r.farm_polygon_geojson, r.compliance_status] for r in qs]
        elif report_type == 'OSRA_DD_DISPUTES':
            headers = ['Container #', 'Job #', 'Port', 'Free / Dwell Days', 'Billed (USD)', 'Recovery (USD)', 'Status']
            qs = FreightOsraDispute.objects.select_related('master_job')
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[d.container_number, d.master_job.job_number, d.port_unlocode, f"{d.free_days_allowed}/{d.billable_dwell_days}", str(d.billed_dd_usd), str(d.disputed_recovery_usd), d.status] for d in qs]
        elif report_type == 'DUTY_DRAWBACK_REFUND':
            headers = ['Claim #', 'Job #', 'Import Entry', 'Export Bill', 'Duty Paid (USD)', 'Refund Eligible (USD)', 'Status']
            qs = FreightDutyDrawback.objects.select_related('master_job')
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[c.claim_number, c.master_job.job_number, c.import_entry_number, c.export_bill_number, str(c.duty_paid_usd), str(c.eligible_refund_usd), c.status] for c in qs]
        elif report_type == 'BUYER_CONSOL_PO':
            headers = ['PO #', 'Vendor', 'SKU', 'Ordered / CFS Qty', 'Fill Rate %', 'CFS Warehouse', 'Status']
            qs = FreightBuyerPo.objects.all()
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[p.po_number, p.vendor_name, p.sku_code, f"{p.received_cfs_qty}/{p.ordered_qty}", f"{round((p.received_cfs_qty / p.ordered_qty) * 100, 1) if p.ordered_qty else 0}%", p.cfs_warehouse, p.status] for p in qs]
        elif report_type == 'ULD_CONTOUR_LOSS':
            headers = ['ULD #', 'Job #', 'Type / Contour', 'Pivot (kg)', 'Actual (kg)', 'Utilization %', 'Status']
            qs = FreightUldPlan.objects.select_related('master_job')
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[u.uld_number, u.master_job.job_number, f"{u.uld_type}/{u.contour_code}", str(u.pivot_weight_kg), str(u.actual_loaded_kg), str(u.utilization_pct), u.status] for u in qs]
        elif report_type == 'GENERAL_AVERAGE_EXPOSURE':
            headers = ['Policy / Bond #', 'Job #', 'Underwriter', 'Insured Value (USD)', 'GA Contrib %', 'Status']
            qs = FreightGeneralAverage.objects.select_related('master_job')
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[g.policy_or_bond_number, g.master_job.job_number, g.underwriter_name, str(g.insured_cargo_value_usd), f"{g.ga_contribution_pct}%", g.status] for g in qs]
        elif report_type == 'FX_HEDGING_EXPOSURE':
            headers = ['Contract #', 'Job #', 'Currency Pair', 'Locked Rate', 'Notional', 'Unrealized PnL (USD)', 'Maturity']
            qs = FreightFxContract.objects.select_related('master_job')
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[f.contract_number, f.master_job.job_number if f.master_job else '-', f.currency_pair, str(f.locked_rate), str(f.allocated_notional), str(f.unrealized_pnl_usd), str(f.maturity_date)] for f in qs]
        elif report_type == 'LANE_PROFITABILITY':
            headers = ['Job #', 'Corridor', 'Mode', 'TEU', 'Est GP (USD)', 'Actual GP (USD)', 'Status']
            rows = [[j.job_number, f"{j.origin_port} -> {j.destination_port}", j.mode, str(j.total_teu), str(j.total_estimated_revenue - j.total_estimated_cost), str(j.total_actual_revenue - j.total_actual_cost), j.status] for j in j_qs]
        elif report_type == 'REGULATORY_MANIFESTS':
            headers = ['Filing Ref', 'Job #', 'System', 'SCAC/EORI', 'Filed UTC', 'Status']
            qs = FreightRegulatoryManifest.objects.select_related('master_job')
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[m.filing_reference, m.master_job.job_number, m.filing_system, m.scac_or_eori, m.filed_at_utc.isoformat(), m.status] for m in qs]
        elif report_type == 'GLEC_CARBON_SCOPE3':
            headers = ['Job #', 'Mode', 'Distance (km)', 'Weight (t)', 'CO2e (kg)', 'Methodology']
            qs = FreightCarbonLedger.objects.select_related('master_job')
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[c.master_job.job_number, c.mode, str(c.distance_km), str(c.weight_tonnes), str(c.co2e_kg), c.methodology] for c in qs]
        elif report_type == 'CARRIER_ROLLOVER_LOSS':
            headers = ['Exception Code', 'Job #', 'Severity', 'Title', 'Resolved']
            qs = FreightException.objects.select_related('master_job')
            if company_id: qs = qs.filter(master_job__company_id=company_id)
            rows = [[e.exception_code, e.master_job.job_number, e.severity, e.exception_title, 'YES' if e.is_resolved else 'OPEN'] for e in qs]
        elif report_type == 'IATA_CASS_RECON':
            headers = ['MAWB #', 'Job #', 'Period', 'Airline Billed (USD)', 'Expected (USD)', 'Dispute Status']
            qs = FreightCassReconciliation.objects.select_related('master_job')
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[c.mawb_number, c.master_job.job_number, c.billing_period, str(c.airline_billed_usd), str(c.expected_usd), c.dispute_status] for c in qs]
        elif report_type == 'AGENT_PROFIT_SHARE':
            headers = ['Job #', 'Overseas Agent', 'Split %', 'Net Profit (USD)', 'Agent Share (USD)', 'Offset Ref', 'Status']
            qs = FreightAgentSettlement.objects.select_related('master_job', 'overseas_agent')
            if company_id: qs = qs.filter(company_id=company_id)
            rows = [[s.master_job.job_number, s.overseas_agent.company_name, f"{s.profit_share_pct}%", str(s.net_job_profit_usd), str(s.agent_share_usd), s.reciprocal_offset_ref, s.status] for s in qs]
        elif report_type == 'CUSTOMER_SLA_OTIF':
            headers = ['Job #', 'Origin -> Dest', 'Planned ETA UTC', 'Actual ETA UTC', 'Status']
            rows = [[j.job_number, f"{j.origin_port} -> {j.destination_port}", j.planned_arrival.isoformat(), j.actual_arrival.isoformat() if j.actual_arrival else 'IN_TRANSIT', j.status] for j in j_qs]
        else:
            raise FreightBusinessError(f"Unsupported report_type: {report_type}")

        return {'report_type': report_type, 'headers': headers, 'rows': rows, 'generated_at_utc': timezone.now().isoformat()}

    @classmethod
    def export_csv(cls, company_id, report_type: str) -> str:
        report = cls.generate_report(company_id, report_type)
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(report['headers'])
        writer.writerows(report['rows'])
        return buf.getvalue()

    @classmethod
    def export_pdf(cls, company_id, report_type: str) -> bytes:
        report = cls.generate_report(company_id, report_type)
        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=landscape(A4), leftMargin=20, rightMargin=20, topMargin=24, bottomMargin=24)
        styles = getSampleStyleSheet()
        elements = [
            Paragraph(f"<b>GlobSuite Freight Report: {report_type}</b>", styles['Heading2']),
            Paragraph(f"Generated UTC: {report['generated_at_utc']}", styles['Normal']),
            Spacer(1, 10),
        ]
        table_data = [report['headers']] + (report['rows'] if report['rows'] else [['No data recorded'] + [''] * (len(report['headers']) - 1)])
        t = Table(table_data, repeatRows=1)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#123456')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#D9E1E8')),
        ]))
        elements.append(t)
        doc.build(elements)
        return buf.getvalue()

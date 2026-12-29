import uuid
from decimal import Decimal
from django.db.models import Q, Sum
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .freight_models import (
    FreightAgentSettlement, FreightAirShipment, FreightAtaCarnet,
    FreightAuditLog, FreightBooking, FreightBranch, FreightBuyerPo,
    FreightCarbonLedger, FreightCargoLine, FreightCassReconciliation,
    FreightCbamEudrRecord, FreightChargeCode, FreightClaim, FreightContainer,
    FreightCustomsDeclaration, FreightDgDeclaration, FreightDocument,
    FreightDutyDrawback, FreightEnquiry, FreightException, FreightFxContract,
    FreightGeneralAverage, FreightHouseShipment, FreightIntegrationEndpoint,
    FreightInvoice, FreightJobCost, FreightLcAudit, FreightMasterJob,
    FreightMilestone, FreightOceanShipment, FreightOsraDispute,
    FreightPartner, FreightPcsGateToken, FreightQuotation, FreightRateCard,
    FreightRegulatoryManifest, FreightRoadRailShipment, FreightRoleScope,
    FreightTelemetryInbox, FreightTransportLeg, FreightUldPlan,
    FreightVgmSubmission,
)
from .freight_permissions import FreightRbacService, ScopedFreightPermission
from .freight_serializers import (
    FreightAgentSettlementSerializer, FreightAirShipmentSerializer,
    FreightAtaCarnetSerializer, FreightAuditLogSerializer,
    FreightBookingSerializer, FreightBranchSerializer, FreightBuyerPoSerializer,
    FreightCarbonLedgerSerializer, FreightCargoLineSerializer,
    FreightCassReconciliationSerializer, FreightCbamEudrRecordSerializer,
    FreightChargeCodeSerializer, FreightClaimSerializer,
    FreightContainerSerializer, FreightCustomsDeclarationSerializer,
    FreightDgDeclarationSerializer, FreightDocumentSerializer,
    FreightDutyDrawbackSerializer, FreightEnquirySerializer,
    FreightExceptionSerializer, FreightFxContractSerializer,
    FreightGeneralAverageSerializer, FreightHouseShipmentSerializer,
    FreightIntegrationEndpointSerializer, FreightInvoiceSerializer,
    FreightJobCostSerializer, FreightLcAuditSerializer,
    FreightMasterJobSerializer, FreightMilestoneSerializer,
    FreightOceanShipmentSerializer, FreightOsraDisputeSerializer,
    FreightPartnerSerializer, FreightPcsGateTokenSerializer,
    FreightQuotationSerializer, FreightRateCardSerializer,
    FreightRegulatoryManifestSerializer, FreightRoadRailShipmentSerializer,
    FreightRoleScopeSerializer, FreightTelemetryInboxSerializer,
    FreightTransportLegSerializer, FreightUldPlanSerializer,
    FreightVgmSubmissionSerializer,
)
from .freight_services import (
    FreightBusinessError, FreightEnterpriseService, FreightReportingService,
    FreightService,
)


def _company_for(request):
    return getattr(request.user, 'company', None)


class FreightBaseScopedViewSet(viewsets.ModelViewSet):
    permission_classes = [ScopedFreightPermission]
    scope_kind = 'company_direct'

    def get_queryset(self):
        return FreightRbacService.scope_queryset(super().get_queryset(), self.request.user, self.scope_kind)

    def perform_create(self, serializer):
        company = _company_for(self.request)
        if hasattr(serializer.Meta.model, 'company') and company:
            serializer.save(company=company)
        else:
            serializer.save()


class FreightExecutiveMetricsView(APIView):
    """Real DB-driven Executive KPI barometer strictly scoped by tenant & ABAC scope."""
    permission_classes = [ScopedFreightPermission]

    def get(self, request):
        jobs = FreightRbacService.scope_queryset(FreightMasterJob.objects.all(), request.user, 'company_direct')
        enquiries = FreightRbacService.scope_queryset(FreightEnquiry.objects.all(), request.user, 'company_direct')
        quotations = FreightRbacService.scope_queryset(FreightQuotation.objects.all(), request.user, 'company_direct')
        bookings = FreightRbacService.scope_queryset(FreightBooking.objects.all(), request.user, 'company_direct')
        exceptions = FreightRbacService.scope_queryset(FreightException.objects.filter(is_resolved=False), request.user, 'master_job_child')
        milestones = FreightRbacService.scope_queryset(FreightMilestone.objects.filter(is_completed=False), request.user, 'master_job_child')

        total_rev = jobs.aggregate(s=Sum('total_actual_revenue'))['s'] or Decimal('0.00')
        total_cost = jobs.aggregate(s=Sum('total_actual_cost'))['s'] or Decimal('0.00')
        profit = float(total_rev) - float(total_cost)
        margin_pct = (profit / float(total_rev) * 100) if float(total_rev) > 0 else 0.0

        total_teu = jobs.filter(mode='OCEAN').aggregate(s=Sum('total_teu'))['s'] or Decimal('0.00')
        total_air_kg = jobs.filter(mode='AIR').aggregate(s=Sum('total_chargeable_weight_kg'))['s'] or Decimal('0.00')

        return Response({
            'total_jobs': jobs.count(),
            'open_jobs': jobs.filter(Q(status='OPEN') | Q(status='IN_TRANSIT') | Q(status='CARGO_RECEIVED')).count(),
            'active_ocean_teu': float(total_teu),
            'active_air_tonnage': round(float(total_air_kg) / 1000.0, 2),
            'total_enquiries': enquiries.count(),
            'total_quotes': quotations.count(),
            'total_bookings': bookings.count(),
            'total_revenue_usd': float(total_rev),
            'total_profit_usd': profit,
            'average_margin_pct': round(margin_pct, 1),
            'overdue_milestones_count': milestones.count(),
            'active_exceptions_count': exceptions.count(),
        })


class FreightPartnerViewSet(FreightBaseScopedViewSet):
    queryset = FreightPartner.objects.all().order_by('company_name')
    serializer_class = FreightPartnerSerializer


class FreightEnquiryViewSet(FreightBaseScopedViewSet):
    queryset = FreightEnquiry.objects.all().order_by('-created_at')
    serializer_class = FreightEnquirySerializer
    freight_permission_map = {'GET': 'freight.view', 'POST': 'freight.create', 'generate_quotation': 'freight.quote'}

    @action(detail=True, methods=['post'])
    def generate_quotation(self, request, pk=None):
        lines_data = request.data.get('lines', [
            {'charge_name': 'Ocean Base Freight', 'charge_category': 'BASE_FREIGHT', 'quantity': 1, 'buy_unit_price': 2400, 'sell_unit_price': 3100},
            {'charge_name': 'Bunker Adjustment Factor (BAF)', 'charge_category': 'SURCHARGE', 'quantity': 1, 'buy_unit_price': 350, 'sell_unit_price': 450},
        ])
        quote = FreightService.convert_enquiry_to_quote(int(pk), lines_data)
        return Response(FreightQuotationSerializer(quote).data, status=status.HTTP_201_CREATED)


class FreightQuotationViewSet(FreightBaseScopedViewSet):
    queryset = FreightQuotation.objects.all().order_by('-created_at')
    serializer_class = FreightQuotationSerializer
    freight_permission_map = {'GET': 'freight.view', 'POST': 'freight.quote', 'convert_to_booking': 'freight.book'}

    @action(detail=True, methods=['post'])
    def convert_to_booking(self, request, pk=None):
        carrier_id = request.data.get('carrier_id')
        vessel = request.data.get('vessel_or_flight', 'CMA CGM Palais Royal')
        voyage = request.data.get('voyage_or_flight_number', 'W2026')
        if not carrier_id:
            carrier = FreightPartner.objects.filter(partner_type='SHIPPING_LINE').first()
            carrier_id = carrier.id if carrier else 1
        booking = FreightService.convert_quote_to_booking(int(pk), int(carrier_id), vessel, voyage)
        return Response(FreightBookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class FreightRateCardViewSet(FreightBaseScopedViewSet):
    queryset = FreightRateCard.objects.all()
    serializer_class = FreightRateCardSerializer


class FreightBookingViewSet(FreightBaseScopedViewSet):
    queryset = FreightBooking.objects.all().order_by('-created_at')
    serializer_class = FreightBookingSerializer
    freight_permission_map = {'GET': 'freight.view', 'POST': 'freight.book', 'create_master_job': 'freight.create'}

    @action(detail=True, methods=['post'])
    def create_master_job(self, request, pk=None):
        master_doc_no = request.data.get('master_document_number', f"MBL-{request.data.get('booking_number', '001')}")
        direction = request.data.get('direction', 'EXPORT')
        job = FreightService.create_master_job_from_booking(int(pk), master_doc_no, direction)
        return Response(FreightMasterJobSerializer(job).data, status=status.HTTP_201_CREATED)


class FreightMasterJobViewSet(FreightBaseScopedViewSet):
    queryset = FreightMasterJob.objects.select_related('carrier').all().order_by('-created_at')
    serializer_class = FreightMasterJobSerializer
    freight_permission_map = {
        'GET': 'freight.view',
        'POST': 'freight.create',
        'PUT': 'freight.edit',
        'PATCH': 'freight.edit',
        'DELETE': 'freight.archive',
        'archive': 'freight.archive',
        'bulk_import': 'freight.create',
        'batch_booking_request': 'freight.book',
        'batch_manifest_submit': 'freight.customs',
        'batch_invoice_generate': 'freight.finance',
        'batch_manifest_pdf': 'freight.export',
        'ingest_edi_event': 'freight.edit',
    }

    def get_queryset(self):
        qs = super().get_queryset()
        p = self.request.query_params
        if p.get('mode') and p['mode'] != 'ALL':
            qs = qs.filter(mode=p['mode'])
        if p.get('direction') and p['direction'] != 'ALL':
            qs = qs.filter(direction=p['direction'])
        if p.get('status') and p['status'] != 'ALL':
            qs = qs.filter(status=p['status'])
        if p.get('branch_code') and p['branch_code'] != 'ALL':
            qs = qs.filter(branch_code=p['branch_code'])
        if p.get('search'):
            s = p['search']
            qs = qs.filter(
                Q(job_number__icontains=s) |
                Q(master_document_number__icontains=s) |
                Q(origin_port__icontains=s) |
                Q(destination_port__icontains=s)
            )
        ordering = p.get('ordering')
        if ordering in ('job_number', '-job_number', 'planned_departure', '-planned_departure', 'status', 'created_at', '-created_at'):
            qs = qs.order_by(ordering)
        return qs

    def create(self, request, *args, **kwargs):
        company = _company_for(request)
        if not company:
            return Response({'detail': 'Authenticated tenant company required.'}, status=status.HTTP_400_BAD_REQUEST)
        idem_key = (request.data.get('idempotency_key') or '').strip()
        if idem_key:
            existing = FreightMasterJob.objects.filter(company=company, idempotency_key=idem_key, is_deleted=False).first()
            if existing:
                return Response(self.get_serializer(existing).data, status=status.HTTP_200_OK)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        job, created = FreightEnterpriseService.create_master_job_idempotent(company, serializer, request.user)
        return Response(self.get_serializer(job).data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

    def partial_update(self, request, *args, **kwargs):
        job = self.get_object()
        serializer = self.get_serializer(job, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        reason = serializer.validated_data.pop('reason_for_edit', '')
        try:
            updated = FreightEnterpriseService.update_master_job_with_audit(job, serializer.validated_data, reason, request.user)
            return Response(self.get_serializer(updated).data)
        except FreightBusinessError as exc:
            return Response({'reason_for_edit': [str(exc)], 'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    def destroy(self, request, *args, **kwargs):
        return Response(
            {'detail': 'Direct hard DELETE is disabled. Use POST /api/v1/freight/master-jobs/{id}/archive/ with reason_code.'},
            status=status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        job = self.get_object()
        try:
            archived = FreightEnterpriseService.archive_master_job(
                job,
                reason_code=request.data.get('reason_code', ''),
                reason_notes=request.data.get('reason_notes', ''),
                actor=request.user,
            )
            return Response(self.get_serializer(archived).data)
        except FreightBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def bulk_import(self, request):
        company = _company_for(request)
        rows = request.data.get('rows', [])
        dry_run = bool(request.data.get('dry_run', True))
        carrier = FreightPartner.objects.filter(company=company).first() or FreightPartner.objects.first()
        if not carrier:
            return Response({'detail': 'At least one FreightPartner carrier required.'}, status=status.HTTP_400_BAD_REQUEST)
        res = FreightEnterpriseService.bulk_import_master_jobs(company, rows, carrier, request.user, dry_run=dry_run)
        return Response(res)

    @action(detail=False, methods=['post'])
    def batch_booking_request(self, request):
        ids = request.data.get('job_ids', [])
        qs = self.get_queryset().filter(id__in=ids)
        for j in qs:
            FreightEnterpriseService.write_audit(j.company, request.user, 'EDI_300_BOOKING_SENT', 'FreightMasterJob', j.id, 'Batch carrier booking tender', {}, {'job_number': j.job_number})
        return Response({'submitted_count': qs.count()})

    @action(detail=False, methods=['post'])
    def batch_manifest_submit(self, request):
        ids = request.data.get('job_ids', [])
        system = request.data.get('filing_system', 'EU_ICS2_ENS')
        qs = self.get_queryset().filter(id__in=ids)
        created_refs = []
        for j in qs:
            m = FreightRegulatoryManifest.objects.create(
                company=j.company, master_job=j, filing_system=system,
                filing_reference=f"{system[:3]}-{j.id}-{uuid.uuid4().hex[:6].upper()}", status='LODGED',
            )
            created_refs.append(m.filing_reference)
        return Response({'filed_references': created_refs})

    @action(detail=False, methods=['post'])
    def batch_invoice_generate(self, request):
        ids = request.data.get('job_ids', [])
        qs = self.get_queryset().filter(id__in=ids)
        created_invoices = []
        for j in qs:
            inv_num = f"INV-{j.id}-{uuid.uuid4().hex[:5].upper()}"
            amt = j.total_estimated_revenue or Decimal('2500.00')
            inv = FreightInvoice.objects.create(
                company=j.company, invoice_number=inv_num, master_job=j, partner=j.carrier,
                invoice_type='CUSTOMER_INVOICE', invoice_date=timezone.localdate(),
                due_date=timezone.localdate() + timezone.timedelta(days=30),
                subtotal=amt, total_amount=amt, status='ISSUED',
            )
            created_invoices.append(inv.invoice_number)
        return Response({'generated_invoices': created_invoices})

    @action(detail=False, methods=['post'])
    def batch_manifest_pdf(self, request):
        ids = request.data.get('job_ids', [])
        qs = self.get_queryset().filter(id__in=ids) if ids else self.get_queryset()[:50]
        pdf_bytes = FreightEnterpriseService.build_batch_manifest_pdf(qs)
        resp = HttpResponse(pdf_bytes, content_type='application/pdf')
        resp['Content-Disposition'] = 'attachment; filename="freight_batch_manifest.pdf"'
        return resp

    @action(detail=True, methods=['post'])
    def ingest_edi_event(self, request, pk=None):
        job = self.get_object()
        try:
            res = FreightEnterpriseService.ingest_carrier_edi_event(_company_for(request), job, request.data)
            return Response(res)
        except FreightBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class FreightHouseShipmentViewSet(FreightBaseScopedViewSet):
    queryset = FreightHouseShipment.objects.all()
    serializer_class = FreightHouseShipmentSerializer


class FreightCargoLineViewSet(FreightBaseScopedViewSet):
    queryset = FreightCargoLine.objects.all()
    serializer_class = FreightCargoLineSerializer
    scope_kind = 'global_or_company'


class FreightContainerViewSet(FreightBaseScopedViewSet):
    queryset = FreightContainer.objects.all()
    serializer_class = FreightContainerSerializer
    scope_kind = 'master_job_child'


class FreightTransportLegViewSet(FreightBaseScopedViewSet):
    queryset = FreightTransportLeg.objects.all()
    serializer_class = FreightTransportLegSerializer
    scope_kind = 'master_job_child'


class FreightOceanShipmentViewSet(FreightBaseScopedViewSet):
    queryset = FreightOceanShipment.objects.all()
    serializer_class = FreightOceanShipmentSerializer
    scope_kind = 'master_job_child'


class FreightAirShipmentViewSet(FreightBaseScopedViewSet):
    queryset = FreightAirShipment.objects.all()
    serializer_class = FreightAirShipmentSerializer
    scope_kind = 'master_job_child'


class FreightRoadRailShipmentViewSet(FreightBaseScopedViewSet):
    queryset = FreightRoadRailShipment.objects.all()
    serializer_class = FreightRoadRailShipmentSerializer
    scope_kind = 'master_job_child'


class FreightCustomsDeclarationViewSet(FreightBaseScopedViewSet):
    queryset = FreightCustomsDeclaration.objects.all()
    serializer_class = FreightCustomsDeclarationSerializer


class FreightDocumentViewSet(FreightBaseScopedViewSet):
    queryset = FreightDocument.objects.all()
    serializer_class = FreightDocumentSerializer

    @action(detail=True, methods=['post'])
    def sign_document(self, request, pk=None):
        doc = self.get_object()
        updated = FreightEnterpriseService.sign_and_hash_document(
            doc, request.data.get('signed_by') or request.user.username, _company_for(request), request.user
        )
        return Response(self.get_serializer(updated).data)


class FreightMilestoneViewSet(FreightBaseScopedViewSet):
    queryset = FreightMilestone.objects.all()
    serializer_class = FreightMilestoneSerializer
    scope_kind = 'master_job_child'


class FreightExceptionViewSet(FreightBaseScopedViewSet):
    queryset = FreightException.objects.all()
    serializer_class = FreightExceptionSerializer
    scope_kind = 'master_job_child'


class FreightChargeCodeViewSet(FreightBaseScopedViewSet):
    queryset = FreightChargeCode.objects.all()
    serializer_class = FreightChargeCodeSerializer
    scope_kind = 'global_or_company'


class FreightJobCostViewSet(FreightBaseScopedViewSet):
    queryset = FreightJobCost.objects.all()
    serializer_class = FreightJobCostSerializer
    scope_kind = 'master_job_child'


class FreightInvoiceViewSet(FreightBaseScopedViewSet):
    queryset = FreightInvoice.objects.all()
    serializer_class = FreightInvoiceSerializer


class FreightClaimViewSet(FreightBaseScopedViewSet):
    queryset = FreightClaim.objects.all()
    serializer_class = FreightClaimSerializer


# Enterprise Trade Compliance, Vertical & Admin ViewSets
class FreightBranchViewSet(FreightBaseScopedViewSet):
    queryset = FreightBranch.objects.filter(is_active=True)
    serializer_class = FreightBranchSerializer


class FreightBuyerPoViewSet(FreightBaseScopedViewSet):
    queryset = FreightBuyerPo.objects.all()
    serializer_class = FreightBuyerPoSerializer


class FreightUldPlanViewSet(FreightBaseScopedViewSet):
    queryset = FreightUldPlan.objects.select_related('master_job').all()
    serializer_class = FreightUldPlanSerializer


class FreightPcsGateTokenViewSet(FreightBaseScopedViewSet):
    queryset = FreightPcsGateToken.objects.select_related('master_job').all()
    serializer_class = FreightPcsGateTokenSerializer


class FreightRegulatoryManifestViewSet(FreightBaseScopedViewSet):
    queryset = FreightRegulatoryManifest.objects.select_related('master_job').all()
    serializer_class = FreightRegulatoryManifestSerializer


class FreightCbamEudrRecordViewSet(FreightBaseScopedViewSet):
    queryset = FreightCbamEudrRecord.objects.select_related('master_job').all()
    serializer_class = FreightCbamEudrRecordSerializer


class FreightOsraDisputeViewSet(FreightBaseScopedViewSet):
    queryset = FreightOsraDispute.objects.select_related('master_job').all()
    serializer_class = FreightOsraDisputeSerializer


class FreightDutyDrawbackViewSet(FreightBaseScopedViewSet):
    queryset = FreightDutyDrawback.objects.select_related('master_job').all()
    serializer_class = FreightDutyDrawbackSerializer


class FreightAtaCarnetViewSet(FreightBaseScopedViewSet):
    queryset = FreightAtaCarnet.objects.select_related('master_job').all()
    serializer_class = FreightAtaCarnetSerializer


class FreightDgDeclarationViewSet(FreightBaseScopedViewSet):
    queryset = FreightDgDeclaration.objects.select_related('master_job').all()
    serializer_class = FreightDgDeclarationSerializer


class FreightVgmSubmissionViewSet(FreightBaseScopedViewSet):
    queryset = FreightVgmSubmission.objects.select_related('container').all()
    serializer_class = FreightVgmSubmissionSerializer


class FreightLcAuditViewSet(FreightBaseScopedViewSet):
    queryset = FreightLcAudit.objects.select_related('master_job').all()
    serializer_class = FreightLcAuditSerializer


class FreightGeneralAverageViewSet(FreightBaseScopedViewSet):
    queryset = FreightGeneralAverage.objects.select_related('master_job').all()
    serializer_class = FreightGeneralAverageSerializer


class FreightCarbonLedgerViewSet(FreightBaseScopedViewSet):
    queryset = FreightCarbonLedger.objects.select_related('master_job').all()
    serializer_class = FreightCarbonLedgerSerializer


class FreightAgentSettlementViewSet(FreightBaseScopedViewSet):
    queryset = FreightAgentSettlement.objects.select_related('master_job', 'overseas_agent').all()
    serializer_class = FreightAgentSettlementSerializer


class FreightFxContractViewSet(FreightBaseScopedViewSet):
    queryset = FreightFxContract.objects.select_related('master_job').all()
    serializer_class = FreightFxContractSerializer


class FreightCassReconciliationViewSet(FreightBaseScopedViewSet):
    queryset = FreightCassReconciliation.objects.select_related('master_job').all()
    serializer_class = FreightCassReconciliationSerializer


class FreightRoleScopeViewSet(FreightBaseScopedViewSet):
    queryset = FreightRoleScope.objects.select_related('user', 'partner').all()
    serializer_class = FreightRoleScopeSerializer


class FreightIntegrationEndpointViewSet(FreightBaseScopedViewSet):
    queryset = FreightIntegrationEndpoint.objects.all()
    serializer_class = FreightIntegrationEndpointSerializer


class FreightAuditLogViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    permission_classes = [ScopedFreightPermission]
    queryset = FreightAuditLog.objects.select_related('actor').all().order_by('-created_at')
    serializer_class = FreightAuditLogSerializer
    freight_permission_map = {'GET': 'freight.audit'}

    def get_queryset(self):
        qs = FreightRbacService.scope_queryset(super().get_queryset(), self.request.user, 'company_direct')
        et = self.request.query_params.get('entity_type')
        eid = self.request.query_params.get('entity_id')
        if et:
            qs = qs.filter(entity_type=et)
        if eid:
            qs = qs.filter(entity_id=str(eid))
        return qs


class FreightTelemetryInboxViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    permission_classes = [ScopedFreightPermission]
    queryset = FreightTelemetryInbox.objects.select_related('master_job').all().order_by('-event_time_utc')
    serializer_class = FreightTelemetryInboxSerializer

    def get_queryset(self):
        return FreightRbacService.scope_queryset(super().get_queryset(), self.request.user, 'company_direct')


class FreightReportsView(APIView):
    """Unified Reporting Center covering all 15 Freight BI & Compliance Suites + CSV/PDF downloads."""
    permission_classes = [ScopedFreightPermission]

    def get(self, request):
        if request.query_params.get('export_format') and not FreightRbacService.has_perm(request.user, 'freight.export'):
            return Response({'detail': 'Export permission required.'}, status=status.HTTP_403_FORBIDDEN)
        report_type = request.query_params.get('report_type', 'LANE_PROFITABILITY')
        export_fmt = request.query_params.get('export_format')
        company_id = getattr(request.user, 'company_id', None)
        if request.user.is_superuser or getattr(request.user, 'is_platform_admin', False):
            company_id = request.query_params.get('company_id') or company_id

        try:
            if export_fmt == 'csv':
                csv_data = FreightReportingService.export_csv(company_id, report_type)
                resp = HttpResponse(csv_data, content_type='text/csv')
                resp['Content-Disposition'] = f'attachment; filename="freight_{report_type.lower()}.csv"'
                return resp
            if export_fmt == 'pdf':
                pdf_bytes = FreightReportingService.export_pdf(company_id, report_type)
                resp = HttpResponse(pdf_bytes, content_type='application/pdf')
                resp['Content-Disposition'] = f'attachment; filename="freight_{report_type.lower()}.pdf"'
                return resp
            return Response(FreightReportingService.generate_report(company_id, report_type))
        except FreightBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

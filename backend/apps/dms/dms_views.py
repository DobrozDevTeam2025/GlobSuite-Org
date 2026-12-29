"""
GlobSuite Delivery Management System (DMS)
Tenant-Isolated REST API ViewSets, Standardized CRUD, Batch Ops, Reports & Public Tracking
"""
from decimal import Decimal
from django.db.models import Q, Sum
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.dms.dms_models import (
    DmsAuditLog, DmsAutomationPolicy, DmsAutomationRunLog, DmsCarbonLedger, DmsCarrierPartner, DmsCharge, DmsClaim,
    DmsCodCollection, DmsDeliveryAttempt, DmsDeliveryJob, DmsDeliveryPackage,
    DmsDeliverySlot, DmsDeliveryStop, DmsDeliveryZone, DmsDriver, DmsEldLog,
    DmsExceptionCase, DmsHazmatDeclaration, DmsHub, DmsHubScanEvent,
    DmsIntakeItem, DmsIntegrationEndpoint, DmsIotTelemetry, DmsMarketplaceBid,
    DmsNotificationEvent, DmsOfflineSyncEvent, DmsPodRecord, DmsPublicTrackToken, DmsPudoLocker,
    DmsReturn, DmsRoleScope, DmsRouteWave, DmsRtiAsset, DmsServiceCatalogue,
)
from apps.dms.dms_permissions import DmsRbacService, IsDmsScopedUser
from apps.dms.dms_serializers import (
    DmsAuditLogSerializer, DmsAutomationPolicySerializer, DmsAutomationRunLogSerializer, DmsCarbonLedgerSerializer, DmsCarrierPartnerSerializer,
    DmsChargeSerializer, DmsClaimSerializer, DmsCodCollectionSerializer,
    DmsDeliveryAttemptSerializer, DmsDeliveryJobSerializer, DmsDeliveryPackageSerializer,
    DmsDeliverySlotSerializer, DmsDeliveryStopSerializer, DmsDeliveryZoneSerializer,
    DmsDriverSerializer, DmsEldLogSerializer, DmsExceptionCaseSerializer,
    DmsHazmatDeclarationSerializer, DmsHubScanEventSerializer, DmsHubSerializer,
    DmsIntakeItemSerializer, DmsIntegrationEndpointSerializer, DmsIotTelemetrySerializer,
    DmsMarketplaceBidSerializer, DmsNotificationEventSerializer, DmsOfflineSyncEventSerializer, DmsPodRecordSerializer,
    DmsPublicTrackTokenSerializer, DmsPudoLockerSerializer, DmsReturnSerializer,
    DmsRoleScopeSerializer, DmsRouteWaveSerializer, DmsRtiAssetSerializer,
    DmsServiceCatalogueSerializer,
)
from apps.dms.dms_services import (
    DmsBusinessError, DmsDeliveryExecutionService, DmsEnterpriseCrudService, DmsReportingService,
)
from apps.dms.dms_automation import DmsAutomationEngine


def _company_for(request):
    return getattr(request.user, 'company', None)


class DmsExecutiveMetricsView(APIView):
    """Real DB-driven KPI telematics strictly scoped to the authenticated tenant & ABAC scope."""
    permission_classes = [IsDmsScopedUser]

    def get(self, request):
        jobs_qs = DmsRbacService.scope_queryset(DmsDeliveryJob.objects.all(), request.user, 'company_direct')
        total_jobs = jobs_qs.count()
        out_for_delivery = jobs_qs.filter(status='OUT_FOR_DELIVERY').count()
        delivered = jobs_qs.filter(status='DELIVERED').count()
        failed = jobs_qs.filter(status='FAILED_ATTEMPT').count()

        cod_total = jobs_qs.filter(is_cod=True, status='DELIVERED').aggregate(s=Sum('cod_amount'))['s'] or Decimal('0.00')
        exceptions = DmsRbacService.scope_queryset(DmsExceptionCase.objects.filter(status='OPEN'), request.user, 'job_child').count()
        active_drivers = DmsRbacService.scope_queryset(DmsDriver.objects.filter(is_active=True), request.user, 'hub_child').count()
        active_hubs = DmsRbacService.scope_queryset(DmsHub.objects.filter(is_active=True), request.user, 'company_direct').count()
        excursions = DmsRbacService.scope_queryset(DmsIotTelemetry.objects.filter(is_excursion=True), request.user, 'company_direct').count()
        carbon_total = DmsRbacService.scope_queryset(DmsCarbonLedger.objects.all(), request.user, 'company_direct').aggregate(s=Sum('co2e_kg'))['s'] or Decimal('0.00')

        on_time_rate = round((delivered / total_jobs) * 100, 1) if total_jobs else 0.0
        first_attempt_rate = round(((total_jobs - failed) / total_jobs) * 100, 1) if total_jobs else 0.0

        return Response({
            'total_delivery_jobs': total_jobs,
            'out_for_delivery_count': out_for_delivery,
            'delivered_count': delivered,
            'failed_attempts_count': failed,
            'on_time_delivery_pct': on_time_rate,
            'first_attempt_success_pct': first_attempt_rate,
            'total_cod_collected_eur': float(cod_total),
            'open_exceptions_count': exceptions,
            'active_drivers_count': active_drivers,
            'active_hubs_count': active_hubs,
            'cold_chain_excursions': excursions,
            'total_carbon_kg_co2e': float(carbon_total),
        })


class DmsBaseCompanyViewSet(viewsets.ModelViewSet):
    permission_classes = [IsDmsScopedUser]
    scope_kind = 'company_direct'

    def get_queryset(self):
        return DmsRbacService.scope_queryset(super().get_queryset(), self.request.user, self.scope_kind)

    def perform_create(self, serializer):
        company = _company_for(self.request)
        if hasattr(serializer.Meta.model, 'company') and company:
            serializer.save(company=company)
        else:
            serializer.save()


class DmsHubViewSet(DmsBaseCompanyViewSet):
    queryset = DmsHub.objects.filter(is_active=True)
    serializer_class = DmsHubSerializer


class DmsDeliveryZoneViewSet(DmsBaseCompanyViewSet):
    queryset = DmsDeliveryZone.objects.filter(is_active=True)
    serializer_class = DmsDeliveryZoneSerializer
    scope_kind = 'hub_child'


class DmsServiceCatalogueViewSet(DmsBaseCompanyViewSet):
    queryset = DmsServiceCatalogue.objects.filter(is_active=True)
    serializer_class = DmsServiceCatalogueSerializer
    scope_kind = 'global_or_company'


class DmsDeliverySlotViewSet(DmsBaseCompanyViewSet):
    queryset = DmsDeliverySlot.objects.filter(is_active=True)
    serializer_class = DmsDeliverySlotSerializer
    scope_kind = 'hub_child'


class DmsDriverViewSet(DmsBaseCompanyViewSet):
    queryset = DmsDriver.objects.filter(is_active=True)
    serializer_class = DmsDriverSerializer
    scope_kind = 'hub_child'


class DmsCarrierPartnerViewSet(DmsBaseCompanyViewSet):
    queryset = DmsCarrierPartner.objects.filter(is_active=True)
    serializer_class = DmsCarrierPartnerSerializer
    scope_kind = 'global_or_company'


class DmsRouteWaveViewSet(DmsBaseCompanyViewSet):
    queryset = DmsRouteWave.objects.select_related('hub', 'driver', 'carrier').all().order_by('-created_at')
    serializer_class = DmsRouteWaveSerializer
    scope_kind = 'hub_child'
    dms_permission_map = {
        'GET': 'dms.view',
        'POST': 'dms.create',
        'PUT': 'dms.edit',
        'PATCH': 'dms.edit',
        'DELETE': 'dms.archive',
        'dispatch_wave': 'dms.dispatch',
        'auto_plan': 'dms.plan',
        'auto_assign': 'dms.dispatch',
        'auto_dispatch': 'dms.dispatch',
    }

    @action(detail=False, methods=['post'])
    def auto_plan(self, request):
        company = _company_for(request)
        if not company:
            return Response({'detail': 'Tenant company required.'}, status=status.HTTP_400_BAD_REQUEST)
        hub_id = request.data.get('hub_id')
        res = DmsAutomationEngine.auto_plan_route_waves(company, hub_id=hub_id, actor=request.user)
        return Response(res)

    @action(detail=True, methods=['post'])
    def auto_assign(self, request, pk=None):
        wave = self.get_object()
        res = DmsAutomationEngine.auto_assign_wave(wave, actor=request.user)
        return Response(res)

    @action(detail=False, methods=['post'])
    def auto_dispatch(self, request):
        company = _company_for(request)
        if not company:
            return Response({'detail': 'Tenant company required.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(DmsAutomationEngine.auto_dispatch_ready_waves(company, actor=request.user))

    @action(detail=True, methods=['post'])
    def dispatch_wave(self, request, pk=None):
        wave = self.get_object()
        driver_id = request.data.get('driver_id')
        if driver_id:
            wave.driver_id = driver_id
            wave.save(update_fields=['driver'])
        vehicle_plate = request.data.get('vehicle_plate', 'HH-DL-9921')
        seal_number = request.data.get('seal_number', 'SEAL-DMS-88190')
        updated = DmsDeliveryExecutionService.dispatch_wave(
            wave.id,
            driver_id=driver_id,
            vehicle_plate=vehicle_plate,
            seal_number=seal_number,
        )
        return Response(DmsRouteWaveSerializer(updated).data)


class DmsDeliveryJobViewSet(DmsBaseCompanyViewSet):
    queryset = DmsDeliveryJob.objects.select_related('hub', 'service', 'assigned_driver', 'assigned_carrier').all().order_by('-created_at')
    serializer_class = DmsDeliveryJobSerializer
    dms_permission_map = {
        'GET': 'dms.view',
        'POST': 'dms.create',
        'PUT': 'dms.edit',
        'PATCH': 'dms.edit',
        'DELETE': 'dms.archive',
        'archive': 'dms.archive',
        'bulk_import': 'dms.create',
        'batch_status': 'dms.edit',
        'batch_assign_driver': 'dms.dispatch',
        'batch_manifest_pdf': 'dms.export',
        'issue_tracking_token': 'dms.view',
        'validate_address': 'dms.edit',
        'check_serviceability': 'dms.edit',
        'allocate_slot': 'dms.edit',
        'calculate_charge': 'dms.edit',
    }

    def get_queryset(self):
        qs = super().get_queryset()
        p = self.request.query_params
        if p.get('status') and p['status'] != 'ALL':
            qs = qs.filter(status=p['status'])
        if p.get('hub'):
            qs = qs.filter(hub_id=p['hub'])
        if p.get('route_wave'):
            qs = qs.filter(route_wave_id=p['route_wave'])
        if p.get('priority') and p['priority'] != 'ALL':
            qs = qs.filter(priority=p['priority'])
        if p.get('solution_vertical') and p['solution_vertical'] != 'ALL':
            qs = qs.filter(solution_vertical=p['solution_vertical'])
        if p.get('is_cod') in ('true', 'false'):
            qs = qs.filter(is_cod=(p['is_cod'] == 'true'))
        if p.get('search'):
            s = p['search']
            qs = qs.filter(
                Q(job_number__icontains=s) |
                Q(order_reference__icontains=s) |
                Q(consignee_name__icontains=s) |
                Q(city__icontains=s)
            )
        ordering = p.get('ordering')
        if ordering in ('created_at', '-created_at', 'job_number', '-job_number', 'status', 'priority', 'promised_window_end'):
            qs = qs.order_by(ordering)
        return qs

    def create(self, request, *args, **kwargs):
        company = _company_for(request)
        if not company:
            return Response({'detail': 'Tenant company required.'}, status=status.HTTP_400_BAD_REQUEST)
        idem = (request.data.get('idempotency_key') or '').strip()
        if idem:
            existing = DmsDeliveryJob.objects.filter(company=company, idempotency_key=idem, is_deleted=False).first()
            if existing:
                return Response(DmsDeliveryJobSerializer(existing).data, status=status.HTTP_200_OK)

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        job = serializer.save(company=company)
        DmsAutomationEngine.apply_automated_post_create_rules(job, actor=request.user)
        DmsEnterpriseCrudService.audit(company, request.user, 'JOB_CREATED', 'DmsDeliveryJob', job.id)
        return Response(DmsDeliveryJobSerializer(job).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        job = self.get_object()
        reason = request.data.get('reason_for_change', '')
        data = {k: v for k, v in request.data.items() if k != 'reason_for_change'}
        serializer = self.get_serializer(job, data=data, partial=True)
        serializer.is_valid(raise_exception=True)
        try:
            updated = DmsEnterpriseCrudService.update_job_with_audit(job, serializer.validated_data, request.user, reason)
            return Response(DmsDeliveryJobSerializer(updated).data)
        except DmsBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    def destroy(self, request, *args, **kwargs):
        job = self.get_object()
        reason_code = request.data.get('reason_code') or request.query_params.get('reason_code', 'USER_CANCELLED')
        reason_notes = request.data.get('reason_notes') or ''
        try:
            DmsEnterpriseCrudService.archive_job_safely(job, reason_code, reason_notes, request.user)
            return Response(status=status.HTTP_204_NO_CONTENT)
        except DmsBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        job = self.get_object()
        try:
            archived = DmsEnterpriseCrudService.archive_job_safely(
                job,
                reason_code=request.data.get('reason_code', ''),
                reason_notes=request.data.get('reason_notes', ''),
                actor=request.user,
            )
            return Response({'archived': True, 'id': archived.id, 'reason_code': archived.archived_reason_code})
        except DmsBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def bulk_import(self, request):
        company = _company_for(request)
        rows = request.data.get('rows', [])
        dry_run = bool(request.data.get('dry_run', True))
        hub = DmsHub.objects.filter(company=company, is_active=True).first()
        svc = DmsServiceCatalogue.objects.filter(Q(company=company) | Q(company__isnull=True), is_active=True).first()
        if not hub or not svc:
            return Response({'detail': 'At least one active Hub and Service Catalogue item are required.'}, status=status.HTTP_400_BAD_REQUEST)
        res = DmsEnterpriseCrudService.bulk_import_rows(company, rows, hub, svc, request.user, dry_run=dry_run)
        return Response(res)

    @action(detail=False, methods=['post'])
    def batch_status(self, request):
        ids = request.data.get('job_ids', [])
        new_status = request.data.get('status')
        reason = request.data.get('reason_for_change', 'Batch status update')
        qs = self.get_queryset().filter(id__in=ids)
        updated_count = 0
        for job in qs:
            try:
                DmsEnterpriseCrudService.update_job_with_audit(job, {'status': new_status}, request.user, reason)
                updated_count += 1
            except DmsBusinessError:
                pass
        return Response({'updated_count': updated_count})

    @action(detail=False, methods=['post'])
    def batch_assign_driver(self, request):
        ids = request.data.get('job_ids', [])
        driver_id = request.data.get('driver_id')
        reason = request.data.get('reason_for_change', 'Batch driver assignment')
        driver = DmsDriver.objects.filter(id=driver_id, hub__company=_company_for(request)).first()
        if not driver:
            return Response({'detail': 'Driver not found in tenant scope.'}, status=status.HTTP_404_NOT_FOUND)
        qs = self.get_queryset().filter(id__in=ids)
        for job in qs:
            DmsEnterpriseCrudService.update_job_with_audit(job, {'assigned_driver': driver, 'status': 'ASSIGNED'}, request.user, reason)
        return Response({'assigned_count': qs.count(), 'driver_id': driver.id})

    @action(detail=False, methods=['post'])
    def batch_manifest_pdf(self, request):
        ids = request.data.get('job_ids', [])
        qs = self.get_queryset().filter(id__in=ids) if ids else self.get_queryset()[:50]
        pdf_bytes = DmsEnterpriseCrudService.build_batch_manifest_pdf(qs)
        resp = HttpResponse(pdf_bytes, content_type='application/pdf')
        resp['Content-Disposition'] = 'attachment; filename="dms_batch_manifest.pdf"'
        return resp

    @action(detail=True, methods=['post'])
    def issue_tracking_token(self, request, pk=None):
        job = self.get_object()
        tok = DmsEnterpriseCrudService.issue_public_track_token(job, ttl_hours=int(request.data.get('ttl_hours', 72)))
        return Response({'token': tok.token, 'expires_at': tok.expires_at, 'public_url': f"/api/v1/dms/public-track/{tok.token}/"})

    @action(detail=True, methods=['post'])
    def record_arrival(self, request, pk=None):
        job = self.get_object()
        updated = DmsDeliveryExecutionService.record_arrival_at_stop(job.id, lat=request.data.get('latitude'), lng=request.data.get('longitude'))
        return Response(DmsDeliveryJobSerializer(updated).data)

    @action(detail=True, methods=['post'])
    def capture_pod(self, request, pk=None):
        job = self.get_object()
        pod = DmsDeliveryExecutionService.complete_delivery_pod(
            job_id=job.id,
            recipient_name=request.data.get('recipient_name', 'Authorized Recipient'),
            relationship=request.data.get('relationship', 'RECIPIENT_SELF'),
            signature_svg=request.data.get('signature_svg_data', ''),
            photo_url=request.data.get('photo_evidence_url', ''),
            otp_verified=request.data.get('otp_code_verified', True),
            lat=request.data.get('latitude'),
            lng=request.data.get('longitude'),
        )
        return Response(DmsPodRecordSerializer(pod).data)

    @action(detail=True, methods=['post'])
    def record_failed_attempt(self, request, pk=None):
        job = self.get_object()
        attempt = DmsDeliveryExecutionService.record_failed_attempt(
            job_id=job.id,
            reason_code=request.data.get('reason_code', 'CUSTOMER_UNAVAILABLE'),
            notes=request.data.get('attempt_notes', 'No response at delivery address.'),
            photo_url=request.data.get('photo_proof_url', ''),
            next_action=request.data.get('next_action', 'REATTEMPT_NEXT_DAY'),
        )
        policy = DmsAutomationEngine.get_or_create_policy(job.company)
        if policy.auto_reattempt_on_failure:
            attempt_count = job.attempts.count()
            if attempt_count >= policy.max_delivery_attempts:
                job.status = 'RETURNED_TO_HUB'
                job.save(update_fields=['status', 'updated_at'])
            elif policy.slot_allocation_mode in ('AUTOMATED', 'HYBRID'):
                DmsAutomationEngine.allocate_slot(job, mode='AUTOMATED')
                job.status = 'RESCHEDULED'
                job.save(update_fields=['status', 'updated_at'])
        if policy.notifications_mode in ('AUTOMATED', 'HYBRID'):
            DmsAutomationEngine.emit_notification(
                company=job.company,
                event_trigger='FAILED_ATTEMPT',
                recipient=job.recipient_email or job.recipient_phone,
                subject=f"Delivery update for {job.job_number}",
                message_body=f"Attempt logged ({attempt.reason_code}). Next action: {attempt.next_action}.",
                job=job,
                channel='SMS' if job.recipient_phone else 'EMAIL',
                mode='AUTOMATED',
            )
        return Response(DmsDeliveryAttemptSerializer(attempt).data)

    @action(detail=True, methods=['post'])
    def validate_address(self, request, pk=None):
        job = self.get_object()
        mode = (request.data.get('mode') or 'AUTOMATED').upper()
        res = DmsAutomationEngine.validate_job_address(job, mode=mode, override_data=request.data, actor=request.user)
        return Response({'result': res, 'job': DmsDeliveryJobSerializer(job).data})

    @action(detail=True, methods=['post'])
    def check_serviceability(self, request, pk=None):
        job = self.get_object()
        mode = (request.data.get('mode') or 'AUTOMATED').upper()
        res = DmsAutomationEngine.check_serviceability(job, mode=mode, override_data=request.data)
        return Response({'result': res, 'job': DmsDeliveryJobSerializer(job).data})

    @action(detail=True, methods=['post'])
    def allocate_slot(self, request, pk=None):
        job = self.get_object()
        mode = (request.data.get('mode') or 'AUTOMATED').upper()
        try:
            res = DmsAutomationEngine.allocate_slot(
                job,
                mode=mode,
                slot_id=request.data.get('slot_id'),
                slot_date=request.data.get('slot_date'),
            )
            return Response({'result': res, 'job': DmsDeliveryJobSerializer(job).data})
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def calculate_charge(self, request, pk=None):
        job = self.get_object()
        mode = (request.data.get('mode') or 'AUTOMATED').upper()
        ch = DmsAutomationEngine.calculate_job_charge(job, mode=mode, override_data=request.data)
        return Response(DmsChargeSerializer(ch).data)


class DmsDeliveryStopViewSet(DmsBaseCompanyViewSet):
    queryset = DmsDeliveryStop.objects.all()
    serializer_class = DmsDeliveryStopSerializer
    scope_kind = 'job_child'


class DmsDeliveryPackageViewSet(DmsBaseCompanyViewSet):
    queryset = DmsDeliveryPackage.objects.all()
    serializer_class = DmsDeliveryPackageSerializer
    scope_kind = 'job_child'


class DmsPodRecordViewSet(DmsBaseCompanyViewSet):
    queryset = DmsPodRecord.objects.all().order_by('-captured_at')
    serializer_class = DmsPodRecordSerializer
    scope_kind = 'job_child'


class DmsExceptionCaseViewSet(DmsBaseCompanyViewSet):
    queryset = DmsExceptionCase.objects.select_related('job').all().order_by('-created_at')
    serializer_class = DmsExceptionCaseSerializer
    scope_kind = 'job_child'
    dms_permission_map = {
        'GET': 'dms.view',
        'POST': 'dms.create',
        'PUT': 'dms.edit',
        'PATCH': 'dms.edit',
        'DELETE': 'dms.archive',
    }


class DmsReturnViewSet(DmsBaseCompanyViewSet):
    queryset = DmsReturn.objects.all().order_by('-created_at')
    serializer_class = DmsReturnSerializer


class DmsCodCollectionViewSet(DmsBaseCompanyViewSet):
    queryset = DmsCodCollection.objects.all().order_by('-collected_at')
    serializer_class = DmsCodCollectionSerializer
    scope_kind = 'job_child'

    @action(detail=True, methods=['post'])
    def reconcile(self, request, pk=None):
        cod = self.get_object()
        updated = DmsDeliveryExecutionService.reconcile_cod_remittance(cod.id, bank_deposit_reference=request.data.get('bank_deposit_reference'))
        return Response(DmsCodCollectionSerializer(updated).data)


class DmsChargeViewSet(DmsBaseCompanyViewSet):
    queryset = DmsCharge.objects.all()
    serializer_class = DmsChargeSerializer
    scope_kind = 'job_child'


class DmsPudoLockerViewSet(DmsBaseCompanyViewSet):
    queryset = DmsPudoLocker.objects.all()
    serializer_class = DmsPudoLockerSerializer


class DmsRtiAssetViewSet(DmsBaseCompanyViewSet):
    queryset = DmsRtiAsset.objects.all()
    serializer_class = DmsRtiAssetSerializer


class DmsIotTelemetryViewSet(DmsBaseCompanyViewSet):
    queryset = DmsIotTelemetry.objects.all()
    serializer_class = DmsIotTelemetrySerializer

    def perform_create(self, serializer):
        company = _company_for(self.request)
        temp = Decimal(str(serializer.validated_data['temperature_c']))
        min_t = Decimal(str(serializer.validated_data.get('min_threshold_c', '2.00')))
        max_t = Decimal(str(serializer.validated_data.get('max_threshold_c', '8.00')))
        excursion = temp < min_t or temp > max_t
        serializer.save(company=company, is_excursion=excursion)


class DmsHazmatDeclarationViewSet(DmsBaseCompanyViewSet):
    queryset = DmsHazmatDeclaration.objects.all()
    serializer_class = DmsHazmatDeclarationSerializer


class DmsEldLogViewSet(DmsBaseCompanyViewSet):
    queryset = DmsEldLog.objects.all()
    serializer_class = DmsEldLogSerializer


class DmsCarbonLedgerViewSet(DmsBaseCompanyViewSet):
    queryset = DmsCarbonLedger.objects.all()
    serializer_class = DmsCarbonLedgerSerializer


class DmsIntakeItemViewSet(DmsBaseCompanyViewSet):
    queryset = DmsIntakeItem.objects.all()
    serializer_class = DmsIntakeItemSerializer

    @action(detail=True, methods=['post'])
    def convert(self, request, pk=None):
        item = self.get_object()
        mode = (request.data.get('mode') or 'MANUAL').upper()
        res = DmsAutomationEngine.process_intake_items(item.company, item_ids=[item.id], mode=mode, actor=request.user)
        item.refresh_from_db()
        return Response({'result': res, 'item': DmsIntakeItemSerializer(item).data})

    @action(detail=False, methods=['post'])
    def auto_ingest(self, request):
        company = _company_for(request)
        if not company:
            return Response({'detail': 'Tenant company required.'}, status=status.HTTP_400_BAD_REQUEST)
        items = request.data.get('items')
        created_ids = []
        if isinstance(items, list):
            for idx, payload in enumerate(items, start=1):
                obj = DmsIntakeItem.objects.create(
                    company=company,
                    source_channel=payload.get('source_channel', 'REST_API'),
                    external_order_ref=payload.get('external_order_ref') or f"EXT-{timezone.now().strftime('%y%m%d%H%M')}-{idx}",
                    payload_json=payload,
                    validation_status='PENDING',
                )
                created_ids.append(obj.id)
        auto_convert = bool(request.data.get('auto_convert', True))
        res = {'ingested': len(created_ids)}
        if auto_convert:
            res['conversion'] = DmsAutomationEngine.process_intake_items(company, item_ids=created_ids or None, mode='AUTOMATED', actor=request.user)
        return Response(res)


class DmsHubScanEventViewSet(DmsBaseCompanyViewSet):
    queryset = DmsHubScanEvent.objects.all()
    serializer_class = DmsHubScanEventSerializer

    @action(detail=False, methods=['post'])
    def auto_advance(self, request):
        company = _company_for(request)
        if not company:
            return Response({'detail': 'Tenant company required.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(DmsAutomationEngine.auto_advance_hub_scans(company, actor=request.user))


class DmsClaimViewSet(DmsBaseCompanyViewSet):
    queryset = DmsClaim.objects.all()
    serializer_class = DmsClaimSerializer


class DmsMarketplaceBidViewSet(DmsBaseCompanyViewSet):
    queryset = DmsMarketplaceBid.objects.all()
    serializer_class = DmsMarketplaceBidSerializer


class DmsRoleScopeViewSet(DmsBaseCompanyViewSet):
    queryset = DmsRoleScope.objects.all()
    serializer_class = DmsRoleScopeSerializer
    required_dms_permission = 'dms.admin'


class DmsIntegrationEndpointViewSet(DmsBaseCompanyViewSet):
    queryset = DmsIntegrationEndpoint.objects.all()
    serializer_class = DmsIntegrationEndpointSerializer
    required_dms_permission = 'dms.integration'


class DmsAuditLogViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = DmsAuditLog.objects.select_related('actor').all()
    serializer_class = DmsAuditLogSerializer
    permission_classes = [IsDmsScopedUser]
    required_dms_permission = 'dms.audit'

    def get_queryset(self):
        return DmsRbacService.scope_queryset(super().get_queryset(), self.request.user, 'company_direct')


class DmsOfflineSyncView(APIView):
    """Idempotent mobile driver offline sync endpoint."""
    permission_classes = [IsDmsScopedUser]

    def post(self, request):
        company = _company_for(request)
        events = request.data.get('events', [])
        results = []
        for ev in events:
            job = DmsDeliveryJob.objects.filter(id=ev.get('job_id'), company=company).first()
            driver = DmsDriver.objects.filter(id=ev.get('driver_id'), hub__company=company).first()
            if not job or not driver:
                results.append({'client_event_uuid': ev.get('client_event_uuid'), 'status': 'IGNORED_NOT_FOUND'})
                continue
            obj, created = DmsEnterpriseCrudService.sync_offline_event(
                company=company,
                driver=driver,
                job=job,
                client_event_uuid=ev['client_event_uuid'],
                event_type=ev['event_type'],
                payload=ev.get('payload', {}),
                occurred_at_utc=ev.get('occurred_at_utc'),
            )
            results.append({'client_event_uuid': obj.client_event_uuid, 'status': 'SYNCED' if created else 'DEDUPLICATED'})
        return Response({'processed': len(results), 'results': results})


class DmsReportsView(APIView):
    """Generates & exports all 9 pre-configured enterprise DMS reports."""
    permission_classes = [IsDmsScopedUser]
    required_dms_permission = 'dms.reports'

    def get(self, request):
        report_type = request.query_params.get('report_type', 'OTD_OTIF')
        export_fmt = (request.query_params.get('export_format') or '').lower()
        jobs_qs = DmsRbacService.scope_queryset(DmsDeliveryJob.objects.all(), request.user, 'company_direct')
        data = DmsReportingService.generate_report(report_type, jobs_qs, getattr(request.user, 'company_id', None))

        if export_fmt == 'csv':
            if not DmsRbacService.has_perm(request.user, 'dms.export'):
                return Response({'detail': 'Export permission required.'}, status=status.HTTP_403_FORBIDDEN)
            csv_bytes = DmsReportingService.export_csv(data)
            resp = HttpResponse(csv_bytes, content_type='text/csv; charset=utf-8')
            resp['Content-Disposition'] = f'attachment; filename="dms_{report_type.lower()}.csv"'
            return resp
        if export_fmt == 'pdf':
            if not DmsRbacService.has_perm(request.user, 'dms.export'):
                return Response({'detail': 'Export permission required.'}, status=status.HTTP_403_FORBIDDEN)
            pdf_bytes = DmsReportingService.export_pdf(data)
            resp = HttpResponse(pdf_bytes, content_type='application/pdf')
            resp['Content-Disposition'] = f'attachment; filename="dms_{report_type.lower()}.pdf"'
            return resp

        return Response(data)


class DmsPublicTrackView(APIView):
    """Token-gated public tracking & customer self-service endpoint; never exposes driver phone or exact recipient coordinates."""
    permission_classes = [permissions.AllowAny]

    def get(self, request, token):
        try:
            return Response(DmsEnterpriseCrudService.get_sanitized_public_tracking(token))
        except DmsBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_404_NOT_FOUND)

    def post(self, request, token):
        tok = DmsPublicTrackToken.objects.select_related('job').filter(
            token=token, is_revoked=False, expires_at__gt=timezone.now()
        ).first()
        if not tok:
            return Response({'detail': 'Tracking link is invalid or expired.'}, status=status.HTTP_404_NOT_FOUND)
        job = tok.job
        instructions = request.data.get('special_instructions')
        if instructions is not None:
            job.special_instructions = str(instructions)[:500]
            job.save(update_fields=['special_instructions', 'updated_at'])
        if request.data.get('reschedule_auto'):
            DmsAutomationEngine.allocate_slot(job, mode='AUTOMATED', slot_date=request.data.get('slot_date'))
            job.status = 'RESCHEDULED'
            job.save(update_fields=['status', 'updated_at'])
        DmsAutomationEngine.emit_notification(
            company=job.company,
            event_trigger='CUSTOMER_SELF_SERVICE_UPDATE',
            recipient=job.recipient_email or job.recipient_phone,
            subject=f"Delivery preferences updated for {job.job_number}",
            message_body=f"Your delivery preferences for {job.job_number} have been saved.",
            job=job,
            channel=request.data.get('preferred_channel', 'EMAIL'),
            mode='MANUAL',
        )
        return Response(DmsEnterpriseCrudService.get_sanitized_public_tracking(token))


class DmsAutomationPolicyView(APIView):
    """Get or update tenant-scoped Manual / Automated / Hybrid DMS workflow policy."""
    permission_classes = [IsDmsScopedUser]
    required_dms_permission = 'dms.view'

    def get(self, request):
        company = _company_for(request)
        if not company:
            return Response({'detail': 'Tenant company required.'}, status=status.HTTP_400_BAD_REQUEST)
        policy = DmsAutomationEngine.get_or_create_policy(company)
        return Response(DmsAutomationPolicySerializer(policy).data)

    def patch(self, request):
        company = _company_for(request)
        if not company:
            return Response({'detail': 'Tenant company required.'}, status=status.HTTP_400_BAD_REQUEST)
        if not (DmsRbacService.has_perm(request.user, 'dms.admin') or DmsRbacService.has_perm(request.user, 'dms.edit')):
            return Response({'detail': 'Permission required to update automation policy.'}, status=status.HTTP_403_FORBIDDEN)
        policy = DmsAutomationEngine.get_or_create_policy(company)
        ser = DmsAutomationPolicySerializer(policy, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        DmsAutomationEngine.log_run(company, 'POLICY_UPDATE', 'MANUAL', request.user, 'Updated DMS automation policy settings.', 1, request.data)
        return Response(ser.data)


class DmsAutomationRunView(APIView):
    """Execute or dry-run automated DMS workflow stages."""
    permission_classes = [IsDmsScopedUser]
    required_dms_permission = 'dms.edit'

    def post(self, request):
        company = _company_for(request)
        if not company:
            return Response({'detail': 'Tenant company required.'}, status=status.HTTP_400_BAD_REQUEST)
        stage = request.data.get('stage', 'FULL_PIPELINE')
        dry_run = bool(request.data.get('dry_run', False))
        result = DmsAutomationEngine.run_stage(company, stage=stage, actor=request.user, dry_run=dry_run)
        return Response({'stage': stage, 'dry_run': dry_run, 'result': result})


class DmsAutomationRunLogViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = DmsAutomationRunLog.objects.select_related('triggered_by').all()
    serializer_class = DmsAutomationRunLogSerializer
    permission_classes = [IsDmsScopedUser]

    def get_queryset(self):
        return DmsRbacService.scope_queryset(super().get_queryset(), self.request.user, 'company_direct')


class DmsNotificationEventViewSet(DmsBaseCompanyViewSet):
    queryset = DmsNotificationEvent.objects.select_related('job').all()
    serializer_class = DmsNotificationEventSerializer

    @action(detail=False, methods=['post'])
    def send_manual(self, request):
        company = _company_for(request)
        if not company:
            return Response({'detail': 'Tenant company required.'}, status=status.HTTP_400_BAD_REQUEST)
        job = None
        if request.data.get('job'):
            job = DmsDeliveryJob.objects.filter(id=request.data['job'], company=company).first()
        ev = DmsAutomationEngine.emit_notification(
            company=company,
            event_trigger=request.data.get('event_trigger', 'MANUAL_DISPATCH_ALERT'),
            recipient=request.data.get('recipient') or (job.recipient_email or job.recipient_phone if job else 'customer@globsuite.local'),
            subject=request.data.get('subject', 'GlobSuite Delivery Notification'),
            message_body=request.data.get('message_body', 'Your delivery status has been updated.'),
            job=job,
            channel=request.data.get('channel', 'EMAIL'),
            language=request.data.get('language', 'en'),
            mode='MANUAL',
        )
        return Response(DmsNotificationEventSerializer(ev).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def retry(self, request, pk=None):
        ev = self.get_object()
        ev.retry_count += 1
        ev.status = 'SENT'
        ev.sent_at = timezone.now()
        ev.save(update_fields=['retry_count', 'status', 'sent_at'])
        return Response(DmsNotificationEventSerializer(ev).data)


class DmsRoleDashboardSummaryView(APIView):
    """Provides metrics and action queues tailored to all 10 DMS Dashboard views."""
    permission_classes = [IsDmsScopedUser]

    def get(self, request):
        role = (request.query_params.get('role') or 'CONTROL_TOWER').upper()
        jobs_qs = DmsRbacService.scope_queryset(DmsDeliveryJob.objects.all(), request.user, 'company_direct')
        waves_qs = DmsRbacService.scope_queryset(DmsRouteWave.objects.all(), request.user, 'hub_child')
        exc_qs = DmsRbacService.scope_queryset(DmsExceptionCase.objects.all(), request.user, 'job_child')
        ret_qs = DmsRbacService.scope_queryset(DmsReturn.objects.all(), request.user, 'company_direct')
        cod_qs = DmsRbacService.scope_queryset(DmsCodCollection.objects.all(), request.user, 'job_child')
        scans_qs = DmsRbacService.scope_queryset(DmsHubScanEvent.objects.all(), request.user, 'company_direct')
        charges_qs = DmsRbacService.scope_queryset(DmsCharge.objects.all(), request.user, 'job_child')
        drivers_qs = DmsRbacService.scope_queryset(DmsDriver.objects.filter(is_active=True), request.user, 'hub_child')
        carriers_qs = DmsRbacService.scope_queryset(DmsCarrierPartner.objects.filter(is_active=True), request.user, 'global_or_company')

        total = jobs_qs.count()
        delivered = jobs_qs.filter(status='DELIVERED').count()
        failed = jobs_qs.filter(status='FAILED_ATTEMPT').count()
        unplanned = jobs_qs.filter(route_wave__isnull=True).exclude(status__in=['DELIVERED', 'RETURNED_TO_HUB']).count()
        unassigned_waves = waves_qs.filter(driver__isnull=True, carrier__isnull=True).count()
        invalid_addrs = jobs_qs.filter(address_validation_status__in=['INVALID', 'DUPLICATE', 'PENDING']).count()

        cod_expected = cod_qs.aggregate(s=Sum('amount_due'))['s'] or Decimal('0.00')
        cod_collected = cod_qs.aggregate(s=Sum('amount_collected'))['s'] or Decimal('0.00')
        cod_reconciled = cod_qs.filter(status='RECONCILED').aggregate(s=Sum('amount_collected'))['s'] or Decimal('0.00')
        charges_total = charges_qs.aggregate(s=Sum('total_amount'))['s'] or Decimal('0.00')

        return Response({
            'role': role,
            'kpis': {
                'total_jobs': total,
                'out_for_delivery': jobs_qs.filter(status='OUT_FOR_DELIVERY').count(),
                'delivered': delivered,
                'failed_attempts': failed,
                'unplanned_jobs': unplanned,
                'unassigned_waves': unassigned_waves,
                'invalid_or_pending_addresses': invalid_addrs,
                'open_exceptions': exc_qs.filter(status='OPEN').count(),
                'active_waves': waves_qs.count(),
                'hub_scans_count': scans_qs.count(),
                'active_drivers': drivers_qs.count(),
                'active_carriers': carriers_qs.count(),
                'returns_open': ret_qs.exclude(status__in=['RESTOCKED', 'SCRAPPED']).count(),
                'cod_expected_eur': float(cod_expected),
                'cod_collected_eur': float(cod_collected),
                'cod_reconciled_eur': float(cod_reconciled),
                'cod_discrepancies': cod_qs.filter(status='DISCREPANCY').count(),
                'total_charges_eur': float(charges_total),
                'otd_pct': round((delivered / total) * 100, 1) if total else 0.0,
                'first_attempt_pct': round(((total - failed) / total) * 100, 1) if total else 0.0,
            },
        })

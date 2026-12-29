from datetime import date
from decimal import Decimal
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.dms.dms_enterprise_models import (
    DmsCapacityCalendar,
    DmsCarrierSettlement,
    DmsDriverPayout,
    DmsIntegrationMessage,
    DmsRescheduleRequest,
    DmsRiderProfile,
    DmsRoutePlanRef,
    DmsSlaClock,
)
from apps.dms.dms_enterprise_serializers import (
    DmsCapacityCalendarSerializer,
    DmsCarrierSettlementSerializer,
    DmsDriverPayoutSerializer,
    DmsIntegrationMessageSerializer,
    DmsRescheduleRequestSerializer,
    DmsRiderProfileSerializer,
    DmsRoutePlanRefSerializer,
    DmsSlaClockSerializer,
)
from apps.dms.dms_enterprise_services import DmsEnterpriseOpsService
from apps.dms.dms_models import DmsCodCollection, DmsDeliveryJob, DmsDriver, DmsRouteWave
from apps.dms.dms_permissions import DMS_ROLE_PERMISSIONS, DmsRbacService, IsDmsScopedUser
from apps.dms.dms_services import DmsBusinessError
from apps.dms.dms_views import DmsBaseCompanyViewSet, _company_for


class DmsCapacityCalendarViewSet(DmsBaseCompanyViewSet):
    queryset = DmsCapacityCalendar.objects.select_related('hub', 'zone').all().order_by('-service_date')
    serializer_class = DmsCapacityCalendarSerializer
    dms_scope_kind = 'company_direct'

    @action(detail=False, methods=['post'], url_path='reschedule-job')
    def reschedule_job(self, request):
        company = _company_for(request)
        job_id = request.data.get('job')
        req_date_str = request.data.get('requested_date')
        if not job_id or not req_date_str:
            return Response({'detail': 'job and requested_date are required.'}, status=status.HTTP_400_BAD_REQUEST)
        job = DmsDeliveryJob.objects.filter(id=job_id, company=company, is_deleted=False).first()
        if not job:
            return Response({'detail': 'Job not found in tenant scope.'}, status=status.HTTP_404_NOT_FOUND)
        try:
            parsed_date = date.fromisoformat(str(req_date_str))
            req = DmsEnterpriseOpsService.reserve_capacity_and_reschedule(
                job=job,
                requested_date=parsed_date,
                requested_slot_id=request.data.get('requested_slot'),
                reason_code=request.data.get('reason_code', 'CUSTOMER_REQUEST'),
                notes=request.data.get('notes', ''),
                actor=request.user,
            )
            return Response(DmsRescheduleRequestSerializer(req).data, status=status.HTTP_201_CREATED)
        except DmsBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class DmsRescheduleRequestViewSet(DmsBaseCompanyViewSet):
    queryset = DmsRescheduleRequest.objects.select_related('job', 'requested_slot').all().order_by('-created_at')
    serializer_class = DmsRescheduleRequestSerializer
    dms_scope_kind = 'company_direct'


class DmsRoutePlanRefViewSet(DmsBaseCompanyViewSet):
    queryset = DmsRoutePlanRef.objects.select_related('wave', 'tms_shipment', 'fms_vehicle').all().order_by('-updated_at')
    serializer_class = DmsRoutePlanRefSerializer
    dms_scope_kind = 'company_direct'

    @action(detail=False, methods=['post'], url_path='bind-wave')
    def bind_wave(self, request):
        company = _company_for(request)
        wave_id = request.data.get('wave')
        wave = DmsRouteWave.objects.select_related('hub', 'driver').filter(id=wave_id, hub__company=company).first()
        if not wave:
            return Response({'detail': 'Route wave not found in tenant scope.'}, status=status.HTTP_404_NOT_FOUND)
        try:
            ref = DmsEnterpriseOpsService.bind_tms_fms_route(
                wave=wave,
                tms_shipment_id=request.data.get('tms_shipment'),
                fms_vehicle_id=request.data.get('fms_vehicle'),
                eta_source_type=request.data.get('eta_source_type', 'CALCULATED'),
                gps_freshness_status=request.data.get('gps_freshness_status', 'SIMULATED'),
            )
            return Response(DmsRoutePlanRefSerializer(ref).data)
        except DmsBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class DmsSlaClockViewSet(DmsBaseCompanyViewSet):
    queryset = DmsSlaClock.objects.select_related('job').all().order_by('sla_due_utc')
    serializer_class = DmsSlaClockSerializer
    dms_scope_kind = 'company_direct'


class DmsRiderProfileViewSet(DmsBaseCompanyViewSet):
    queryset = DmsRiderProfile.objects.select_related('driver', 'driver__hub').all()
    serializer_class = DmsRiderProfileSerializer
    dms_scope_kind = 'company_direct'


class DmsDriverPayoutViewSet(DmsBaseCompanyViewSet):
    queryset = DmsDriverPayout.objects.select_related('driver', 'wave').all().order_by('-created_at')
    serializer_class = DmsDriverPayoutSerializer
    dms_scope_kind = 'company_direct'

    @action(detail=False, methods=['post'])
    def calculate(self, request):
        company = _company_for(request)
        driver_id = request.data.get('driver')
        driver = DmsDriver.objects.select_related('hub').filter(id=driver_id, hub__company=company).first()
        if not driver:
            return Response({'detail': 'Driver not found inside tenant hub scope.'}, status=status.HTTP_404_NOT_FOUND)
        payout = DmsEnterpriseOpsService.calculate_driver_payout(
            driver=driver,
            waiting_minutes=int(request.data.get('waiting_minutes', 0) or 0),
            wave_id=request.data.get('wave'),
        )
        return Response(DmsDriverPayoutSerializer(payout).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        if not DmsRbacService.has_perm(request.user, 'dms.payout_approve'):
            return Response({'detail': 'Payout approval permission required.'}, status=status.HTTP_403_FORBIDDEN)
        payout = self.get_object()
        if payout.status in ('EXPORTED_ERP', 'PAID'):
            return Response({'detail': f"Payout already {payout.status}."}, status=status.HTTP_400_BAD_REQUEST)
        payout.status = 'APPROVED'
        payout.approved_by = getattr(request.user, 'email', '') or 'Finance'
        payout.save(update_fields=['status', 'approved_by'])
        return Response(DmsDriverPayoutSerializer(payout).data)


class DmsCarrierSettlementViewSet(DmsBaseCompanyViewSet):
    queryset = DmsCarrierSettlement.objects.select_related('carrier').all().order_by('-created_at')
    serializer_class = DmsCarrierSettlementSerializer
    dms_scope_kind = 'company_direct'


class DmsIntegrationMessageViewSet(DmsBaseCompanyViewSet):
    queryset = DmsIntegrationMessage.objects.all().order_by('-created_at')
    serializer_class = DmsIntegrationMessageSerializer
    dms_scope_kind = 'company_direct'

    @action(detail=True, methods=['post'])
    def replay(self, request, pk=None):
        msg = self.get_object()
        return Response(DmsIntegrationMessageSerializer(DmsEnterpriseOpsService.process_outbox_or_replay(msg, 'replay')).data)

    @action(detail=True, methods=['post'], url_path='simulate-failure')
    def simulate_failure(self, request, pk=None):
        msg = self.get_object()
        return Response(DmsIntegrationMessageSerializer(DmsEnterpriseOpsService.process_outbox_or_replay(msg, 'simulate_failure', request.data.get('error', ''))).data)


class DmsPolicyExecutionView(APIView):
    """Policy-enforced OTP issuance, ePOD capture, and post-dispatch COD adjustment."""
    permission_classes = [IsDmsScopedUser]
    required_dms_permission = 'dms.view'

    def post(self, request):
        company = _company_for(request)
        action_name = request.data.get('action')
        job_id = request.data.get('job')
        if action_name in ('issue_otp', 'verify_pod') and not DmsRbacService.has_perm(request.user, 'dms.pod_capture'):
            return Response({'detail': 'POD capture permission required.'}, status=status.HTTP_403_FORBIDDEN)
        if action_name == 'issue_otp':
            job = DmsDeliveryJob.objects.filter(id=job_id, company=company, is_deleted=False).first()
            if not job:
                return Response({'detail': 'Job not found.'}, status=status.HTTP_404_NOT_FOUND)
            return Response(DmsEnterpriseOpsService.issue_otp(job))

        if action_name == 'verify_pod':
            job = DmsDeliveryJob.objects.select_related('service', 'assigned_driver').filter(id=job_id, company=company, is_deleted=False).first()
            if not job:
                return Response({'detail': 'Job not found.'}, status=status.HTTP_404_NOT_FOUND)
            try:
                pod = DmsEnterpriseOpsService.verify_pod_with_policy(
                    job=job,
                    recipient_name=request.data.get('recipient_name', ''),
                    relationship=request.data.get('relationship', 'RECIPIENT_SELF'),
                    signature_svg=request.data.get('signature_svg', ''),
                    photo_url=request.data.get('photo_url', ''),
                    otp_code=request.data.get('otp_code', ''),
                    lat=request.data.get('latitude'),
                    lng=request.data.get('longitude'),
                    actor=request.user,
                )
                return Response({'pod_number': pod.pod_number, 'status': job.status, 'otp_verified': pod.otp_code_verified})
            except DmsBusinessError as exc:
                return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        if action_name == 'adjust_cod':
            cod_id = request.data.get('cod_collection')
            cod = DmsCodCollection.objects.select_related('job').filter(id=cod_id, job__company=company).first()
            if not cod:
                return Response({'detail': 'COD record not found.'}, status=status.HTTP_404_NOT_FOUND)
            try:
                updated = DmsEnterpriseOpsService.adjust_cod_with_approval(
                    cod=cod,
                    new_amount_collected=Decimal(str(request.data.get('amount_collected', '0.00'))),
                    reason=request.data.get('reason', ''),
                    actor=request.user,
                    bank_deposit_reference=request.data.get('bank_deposit_reference', ''),
                )
                return Response({'collection_number': updated.collection_number, 'status': updated.status, 'discrepancy_amount': str(updated.discrepancy_amount)})
            except DmsBusinessError as exc:
                return Response({'detail': str(exc)}, status=status.HTTP_403_FORBIDDEN if 'permission' in str(exc).lower() else status.HTTP_400_BAD_REQUEST)

        return Response({'detail': 'Unsupported action.'}, status=status.HTTP_400_BAD_REQUEST)


class DmsRbacMatrixView(APIView):
    permission_classes = [IsDmsScopedUser]
    required_dms_permission = 'dms.view'

    def get(self, request):
        return Response({
            'total_roles': len(DMS_ROLE_PERMISSIONS),
            'roles': DMS_ROLE_PERMISSIONS,
            'abac_scopes': ['company', 'legal_entity_name', 'hub', 'zone', 'driver', 'carrier', 'customer_ref'],
        })

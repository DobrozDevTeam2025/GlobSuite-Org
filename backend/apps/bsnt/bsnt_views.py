"""
GlobSuite Batch & Serial Number Tracking System (bsnt)
REST API ViewSets & Workflow Endpoints
"""
from datetime import timedelta
from decimal import Decimal
from django.http import HttpResponse
from django.utils import timezone
from django.db.models import Q, Sum
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from apps.bsnt.bsnt_models import (
    BsntProductTrackingPolicy,
    BsntBatch,
    BsntBatchGenealogy,
    BsntSerialNumber,
    BsntTraceabilityEvent,
    BsntReservationAllocation,
    BsntInspection,
    BsntCertificate,
    BsntRecallCase,
    BsntReturnRepair,
    BsntApprovalRequest,
    BsntSensorConditionEvent,
    BsntIdentifierException,
)
from apps.bsnt.bsnt_serializers import (
    BsntProductTrackingPolicySerializer,
    BsntBatchSerializer,
    BsntBatchGenealogySerializer,
    BsntSerialNumberSerializer,
    BsntTraceabilityEventSerializer,
    BsntReservationAllocationSerializer,
    BsntInspectionSerializer,
    BsntCertificateSerializer,
    BsntRecallCaseSerializer,
    BsntReturnRepairSerializer,
    BsntApprovalRequestSerializer,
    BsntSensorConditionEventSerializer,
    BsntIdentifierExceptionSerializer,
)
from apps.bsnt.bsnt_services import (
    BsntBusinessError,
    BsntBatchService,
    BsntSerialService,
    BsntAllocationService,
    BsntOperationsService,
    BsntTraceabilityRecallService,
    BsntReportService,
    BsntEventService,
)


class BsntProductTrackingPolicyViewSet(viewsets.ModelViewSet):
    queryset = BsntProductTrackingPolicy.objects.filter(is_deleted=False)
    serializer_class = BsntProductTrackingPolicySerializer
    permission_classes = [IsAuthenticated]


class BsntBatchViewSet(viewsets.ModelViewSet):
    queryset = BsntBatch.objects.filter(is_deleted=False)
    serializer_class = BsntBatchSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        search = self.request.query_params.get('search')
        st = self.request.query_params.get('status')
        sku = self.request.query_params.get('sku')
        if search:
            qs = qs.filter(
                Q(internal_batch_id__icontains=search) |
                Q(manufacturer_batch_code__icontains=search) |
                Q(sku_code__icontains=search) |
                Q(product_name__icontains=search)
            )
        if st and st != 'all':
            qs = qs.filter(batch_status=st)
        if sku:
            qs = qs.filter(sku_code=sku)
        return qs

    @action(detail=False, methods=['post'])
    def register(self, request):
        try:
            actor = request.user if request.user.is_authenticated else None
            batch = BsntBatchService.register_batch(request.data, actor=actor)
            return Response(BsntBatchSerializer(batch).data, status=status.HTTP_201_CREATED)
        except BsntBusinessError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def split(self, request, pk=None):
        try:
            qty = request.data.get('split_quantity')
            reason = request.data.get('reason', 'Operational split')
            new_loc = request.data.get('new_location', '')
            actor = request.user if request.user.is_authenticated else None
            child = BsntBatchService.split_batch(int(pk), qty, reason, actor=actor, new_location=new_loc)
            return Response(BsntBatchSerializer(child).data, status=status.HTTP_201_CREATED)
        except (BsntBusinessError, BsntBatch.DoesNotExist) as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def merge(self, request):
        try:
            ids = request.data.get('source_batch_ids', [])
            reason = request.data.get('reason', 'Lot consolidation merge')
            actor = request.user if request.user.is_authenticated else None
            merged = BsntBatchService.merge_batches(ids, reason, actor=actor)
            return Response(BsntBatchSerializer(merged).data, status=status.HTTP_201_CREATED)
        except BsntBusinessError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['get'])
    def genealogy(self, request, pk=None):
        try:
            data = BsntTraceabilityRecallService.trace_batch_genealogy(int(pk))
            return Response(data)
        except BsntBatch.DoesNotExist:
            return Response({'error': 'Batch not found'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=False, methods=['get'])
    def dashboard_stats(self, request):
        today = timezone.now().date()
        soon = today + timedelta(days=30)
        return Response({
            'total_batches': BsntBatch.objects.filter(is_deleted=False).count(),
            'released_batches': BsntBatch.objects.filter(is_deleted=False, batch_status='released').count(),
            'expiring_within_30d': BsntBatch.objects.filter(is_deleted=False, expiry_date__gte=today, expiry_date__lte=soon).count(),
            'expired_batches': BsntBatch.objects.filter(is_deleted=False, expiry_date__lt=today).count(),
            'quarantined_batches': BsntBatch.objects.filter(is_deleted=False, batch_status='quarantined').count(),
            'total_serials': BsntSerialNumber.objects.filter(is_deleted=False).count(),
            'in_stock_serials': BsntSerialNumber.objects.filter(is_deleted=False, lifecycle_status='in_stock').count(),
            'in_transit_serials': BsntSerialNumber.objects.filter(is_deleted=False, lifecycle_status__in=['dispatched', 'in_transit']).count(),
            'open_recalls': BsntRecallCase.objects.filter(is_deleted=False).exclude(status='closed').count(),
            'open_exceptions': BsntIdentifierException.objects.filter(is_deleted=False, is_resolved=False).count(),
            'pending_approvals': BsntApprovalRequest.objects.filter(is_deleted=False, status='pending').count(),
            'iot_excursions': BsntSensorConditionEvent.objects.filter(is_deleted=False, is_excursion=True).count(),
        })


class BsntSerialNumberViewSet(viewsets.ModelViewSet):
    queryset = BsntSerialNumber.objects.filter(is_deleted=False).select_related('batch', 'policy')
    serializer_class = BsntSerialNumberSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        search = self.request.query_params.get('search')
        lifecycle = self.request.query_params.get('lifecycle_status')
        if search:
            qs = qs.filter(
                Q(serial_number__icontains=search) |
                Q(manufacturer_serial__icontains=search) |
                Q(sku_code__icontains=search) |
                Q(container_number__icontains=search) |
                Q(shipment_ref__icontains=search)
            )
        if lifecycle and lifecycle != 'all':
            qs = qs.filter(lifecycle_status=lifecycle)
        return qs

    @action(detail=False, methods=['post'])
    def register(self, request):
        try:
            actor = request.user if request.user.is_authenticated else None
            serial_obj = BsntSerialService.register_serial(request.data, actor=actor)
            return Response(BsntSerialNumberSerializer(serial_obj).data, status=status.HTTP_201_CREATED)
        except BsntBusinessError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def request_correction(self, request, pk=None):
        try:
            serial_obj = self.get_object()
            actor = request.user if request.user.is_authenticated else None
            req = BsntSerialService.request_maker_checker_action(
                action_type='identity_correction',
                target_model='BsntSerialNumber',
                target_id=str(serial_obj.id),
                previous_value=serial_obj.serial_number,
                proposed_value=request.data.get('proposed_serial', ''),
                reason=request.data.get('reason', ''),
                evidence_ref=request.data.get('evidence_ref', ''),
                actor=actor,
                requester_name=request.data.get('requester_name', 'Warehouse Operator'),
            )
            return Response(BsntApprovalRequestSerializer(req).data, status=status.HTTP_201_CREATED)
        except BsntBusinessError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['get'])
    def timeline(self, request, pk=None):
        serial_obj = self.get_object()
        events = serial_obj.events.all()
        return Response(BsntTraceabilityEventSerializer(events, many=True).data)


class BsntTraceabilityEventViewSet(viewsets.ReadOnlyModelViewSet):
    """Immutable append-only event history."""
    queryset = BsntTraceabilityEvent.objects.filter(is_deleted=False).select_related('batch', 'serial')
    serializer_class = BsntTraceabilityEventSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['post'])
    def process_scan(self, request):
        try:
            actor = request.user if request.user.is_authenticated else None
            res = BsntOperationsService.process_scan_event(request.data, actor=actor)
            return Response({
                'status': res['status'],
                'message': res['message'],
                'event': BsntTraceabilityEventSerializer(res['event']).data,
            })
        except BsntBusinessError as e:
            return Response({'status': 'blocked', 'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def batch_offline_sync(self, request):
        scans = request.data.get('scans', [])
        actor = request.user if request.user.is_authenticated else None
        results = []
        for s in scans:
            s['is_offline_sync'] = True
            try:
                res = BsntOperationsService.process_scan_event(s, actor=actor)
                results.append({'scanned_value': s.get('scanned_value'), 'status': res['status']})
            except BsntBusinessError as e:
                results.append({'scanned_value': s.get('scanned_value'), 'status': 'error', 'error': str(e)})
        return Response({'synced': len(results), 'results': results})


class BsntReservationAllocationViewSet(viewsets.ModelViewSet):
    queryset = BsntReservationAllocation.objects.filter(is_deleted=False).select_related('batch', 'serial')
    serializer_class = BsntReservationAllocationSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['post'])
    def allocate(self, request):
        try:
            actor = request.user if request.user.is_authenticated else None
            allocs = BsntAllocationService.allocate_for_order(
                sku_code=request.data['sku_code'],
                requested_quantity=Decimal(str(request.data['quantity'])),
                order_number=request.data['order_number'],
                customer_name=request.data['customer_name'],
                shipment_ref=request.data.get('shipment_ref', ''),
                strategy_override=request.data.get('strategy'),
                actor=actor,
            )
            return Response(BsntReservationAllocationSerializer(allocs, many=True).data, status=status.HTTP_201_CREATED)
        except (BsntBusinessError, KeyError) as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class BsntInspectionViewSet(viewsets.ModelViewSet):
    queryset = BsntInspection.objects.filter(is_deleted=False).select_related('batch', 'serial')
    serializer_class = BsntInspectionSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['post'])
    def decide(self, request, pk=None):
        insp = self.get_object()
        decision = request.data.get('decision', 'released')
        insp.decision = decision
        insp.notes = request.data.get('notes', insp.notes)
        insp.save()
        if insp.batch:
            insp.batch.quality_status = decision
            if decision == 'released':
                insp.batch.batch_status = 'released'
            elif decision in ('rejected', 'quarantined'):
                insp.batch.batch_status = 'quarantined'
            insp.batch.save(update_fields=['quality_status', 'batch_status', 'updated_at'])
            BsntEventService.record_event(
                event_type='quality_released' if decision == 'released' else 'quarantined',
                batch=insp.batch,
                new_value=decision,
                actor=request.user if request.user.is_authenticated else None,
                reason=f"Inspection {insp.inspection_number}: {decision}",
            )
        return Response(BsntInspectionSerializer(insp).data)


class BsntCertificateViewSet(viewsets.ModelViewSet):
    queryset = BsntCertificate.objects.filter(is_deleted=False).select_related('batch', 'serial')
    serializer_class = BsntCertificateSerializer
    permission_classes = [IsAuthenticated]


class BsntRecallCaseViewSet(viewsets.ModelViewSet):
    queryset = BsntRecallCase.objects.filter(is_deleted=False).prefetch_related('affected_units')
    serializer_class = BsntRecallCaseSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['post'])
    def open_recall(self, request):
        try:
            actor = request.user if request.user.is_authenticated else None
            case = BsntTraceabilityRecallService.open_recall_case(request.data, actor=actor)
            return Response(BsntRecallCaseSerializer(case).data, status=status.HTTP_201_CREATED)
        except (BsntBusinessError, KeyError) as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def close_recall(self, request, pk=None):
        try:
            actor = request.user if request.user.is_authenticated else None
            case = BsntTraceabilityRecallService.close_recall_case(int(pk), actor=actor)
            return Response(BsntRecallCaseSerializer(case).data)
        except BsntBusinessError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class BsntReturnRepairViewSet(viewsets.ModelViewSet):
    queryset = BsntReturnRepair.objects.filter(is_deleted=False).select_related('batch', 'serial', 'replacement_serial')
    serializer_class = BsntReturnRepairSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['post'])
    def set_disposition(self, request, pk=None):
        rma = self.get_object()
        disp = request.data.get('disposition', 'restock')
        rma.disposition = disp
        rma.service_notes = request.data.get('service_notes', rma.service_notes)
        rma.completed_at = timezone.now()
        rma.save()
        if rma.serial:
            if disp == 'restock':
                rma.serial.lifecycle_status = 'in_stock'
            elif disp in ('repair', 'refurbish'):
                rma.serial.lifecycle_status = 'under_repair'
            elif disp == 'scrap':
                rma.serial.lifecycle_status = 'scrapped'
            elif disp == 'quarantine':
                rma.serial.lifecycle_status = 'quarantined'
            rma.serial.save(update_fields=['lifecycle_status', 'updated_at'])
            BsntEventService.record_event(
                event_type='repaired' if disp in ('repair', 'refurbish') else 'returned_rma',
                serial=rma.serial,
                batch=rma.batch,
                new_value=disp,
                source_document=rma.rma_number,
                reason=f"RMA disposition: {disp}",
            )
        return Response(BsntReturnRepairSerializer(rma).data)


class BsntApprovalRequestViewSet(viewsets.ModelViewSet):
    queryset = BsntApprovalRequest.objects.filter(is_deleted=False)
    serializer_class = BsntApprovalRequestSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['post'])
    def review(self, request, pk=None):
        try:
            actor = request.user if request.user.is_authenticated else None
            req = BsntSerialService.review_approval_request(
                approval_id=int(pk),
                decision=request.data.get('decision', 'approved'),
                reviewer=actor,
                reviewer_name=request.data.get('reviewer_name', 'Quality Manager'),
                review_notes=request.data.get('review_notes', ''),
            )
            return Response(BsntApprovalRequestSerializer(req).data)
        except BsntBusinessError as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class BsntSensorConditionEventViewSet(viewsets.ModelViewSet):
    queryset = BsntSensorConditionEvent.objects.filter(is_deleted=False).select_related('batch', 'serial')
    serializer_class = BsntSensorConditionEventSerializer
    permission_classes = [IsAuthenticated]


class BsntIdentifierExceptionViewSet(viewsets.ModelViewSet):
    queryset = BsntIdentifierException.objects.filter(is_deleted=False)
    serializer_class = BsntIdentifierExceptionSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['post'])
    def resolve(self, request, pk=None):
        exc = self.get_object()
        exc.is_resolved = True
        exc.resolution_notes = request.data.get('resolution_notes', 'Reviewed and closed')
        exc.resolved_at = timezone.now()
        exc.save()
        return Response(BsntIdentifierExceptionSerializer(exc).data)


class BsntReportViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'])
    def export_csv(self, request):
        report_type = request.query_params.get('type', 'batch_inventory')
        csv_data = BsntReportService.generate_csv_export(report_type)
        resp = HttpResponse(csv_data, content_type='text/csv')
        resp['Content-Disposition'] = f'attachment; filename="bsnt_{report_type}_report.csv"'
        return resp

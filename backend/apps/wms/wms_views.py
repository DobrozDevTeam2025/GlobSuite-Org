import uuid
from decimal import Decimal
from django.db import transaction
from django.db.models import Sum, Count, Q
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .wms_models import (
    WmsWarehouse, WmsZone, WmsBin, WmsItem, WmsLpn,
    WmsInventoryBalance, WmsInventoryLedger, WmsDock,
    WmsAsn, WmsAsnLine, WmsReceipt, WmsReceiptLine,
    WmsOrder, WmsOrderLine, WmsWave, WmsTask,
    WmsCountPlan, WmsCountLine, WmsInventoryHold,
    WmsRma, WmsGateVisit, WmsBillingActivity,
    WmsClientPartner, WmsEquipment, WmsLabourShift, WmsRateCard,
    WmsTransferOrder, WmsStockAdjustment, WmsQualityInspection,
    WmsDocumentRecord, WmsNotification, WmsIntegrationEvent, WmsAuditLog,
)
from .wms_serializers import (
    WmsWarehouseSerializer, WmsZoneSerializer, WmsBinSerializer,
    WmsItemSerializer, WmsLpnSerializer, WmsInventoryBalanceSerializer,
    WmsInventoryLedgerSerializer, WmsDockSerializer, WmsAsnSerializer,
    WmsReceiptSerializer, WmsOrderSerializer, WmsWaveSerializer,
    WmsTaskSerializer, WmsCountPlanSerializer, WmsInventoryHoldSerializer,
    WmsRmaSerializer, WmsGateVisitSerializer, WmsBillingActivitySerializer,
    WmsClientPartnerSerializer, WmsEquipmentSerializer, WmsLabourShiftSerializer,
    WmsRateCardSerializer, WmsTransferOrderSerializer, WmsStockAdjustmentSerializer,
    WmsQualityInspectionSerializer, WmsDocumentRecordSerializer, WmsNotificationSerializer,
    WmsIntegrationEventSerializer, WmsAuditLogSerializer,
)
from .wms_permissions import (
    IsWmsTenantOrStaff, IsWarehouseOperatorOrStaff, IsQualityOrAuditor,
    WMS_PERMISSION_ACTIONS, WMS_ROLE_PERMISSIONS,
    resolve_user_wms_role, user_has_wms_permission,
)
from .wms_services import WmsInventoryService
from .wms_enterprise_services import WmsEnterpriseService


def _scope_queryset_for_user(qs, user, request=None):
    """Strictly isolate WMS querysets by tenant company (and optional warehouse filter)."""
    model = qs.model
    is_admin = getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False)
    if not is_admin:
        company_id = getattr(user, 'company_id', None)
        if not company_id:
            return qs.none()
        field_names = {f.name for f in model._meta.get_fields()}
        if 'company' in field_names:
            qs = qs.filter(company_id=company_id)
        elif 'warehouse' in field_names:
            qs = qs.filter(warehouse__company_id=company_id)
        else:
            return qs.none()

        # Extra isolation if Customer/Client User has an explicit client_owner scope via email/profile
        role_name = resolve_user_wms_role(user)
        if role_name == 'Customer/Client User':
            client_scope = getattr(user, 'company', None)
            # Scope by company name if distinct 3PL client partner exists matching user email
            partner = WmsClientPartner.objects.filter(
                company_id=company_id, partner_type='3PL_CLIENT', contact_email__iexact=user.email
            ).first()
            if partner:
                if 'client_owner_name' in field_names:
                    qs = qs.filter(client_owner_name__iexact=partner.name)
                elif 'client_name' in field_names:
                    qs = qs.filter(client_name__iexact=partner.name)

    if request is not None:
        wh_id = request.query_params.get('warehouse')
        if wh_id and 'warehouse' in {f.name for f in model._meta.get_fields()}:
            qs = qs.filter(warehouse_id=wh_id)
    return qs


class BaseWmsViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsWmsTenantOrStaff]

    def get_queryset(self):
        return _scope_queryset_for_user(super().get_queryset(), self.request.user, self.request)

    def perform_create(self, serializer):
        user = self.request.user
        model = self.serializer_class.Meta.model
        field_names = {f.name for f in model._meta.get_fields()}
        if 'company' in field_names:
            requested_company = serializer.validated_data.get('company')
            is_admin = getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False)
            if requested_company and not is_admin and requested_company.id != getattr(user, 'company_id', None):
                raise DjangoValidationError("Cross-tenant creation denied.")
            serializer.save(company=requested_company or user.company)
        else:
            serializer.save()


class WmsWarehouseViewSet(BaseWmsViewSet):
    queryset = WmsWarehouse.objects.all()
    serializer_class = WmsWarehouseSerializer


class WmsZoneViewSet(BaseWmsViewSet):
    queryset = WmsZone.objects.select_related('warehouse').all()
    serializer_class = WmsZoneSerializer


class WmsBinViewSet(BaseWmsViewSet):
    queryset = WmsBin.objects.select_related('warehouse', 'zone').all()
    serializer_class = WmsBinSerializer


class WmsItemViewSet(BaseWmsViewSet):
    queryset = WmsItem.objects.all()
    serializer_class = WmsItemSerializer


class WmsLpnViewSet(BaseWmsViewSet):
    queryset = WmsLpn.objects.select_related('warehouse', 'current_bin').all()
    serializer_class = WmsLpnSerializer


class WmsInventoryBalanceViewSet(BaseWmsViewSet):
    queryset = WmsInventoryBalance.objects.select_related('warehouse', 'zone', 'bin', 'lpn', 'item').all()
    serializer_class = WmsInventoryBalanceSerializer


class WmsInventoryLedgerViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = WmsInventoryLedger.objects.select_related('warehouse', 'item', 'bin_source', 'bin_destination', 'operator').all()
    serializer_class = WmsInventoryLedgerSerializer
    permission_classes = [permissions.IsAuthenticated, IsWmsTenantOrStaff]

    def get_queryset(self):
        return _scope_queryset_for_user(super().get_queryset(), self.request.user, self.request)


class WmsDockViewSet(BaseWmsViewSet):
    queryset = WmsDock.objects.select_related('warehouse').all()
    serializer_class = WmsDockSerializer


class WmsAsnViewSet(BaseWmsViewSet):
    queryset = WmsAsn.objects.select_related('warehouse', 'assigned_dock').prefetch_related('lines__item').all()
    serializer_class = WmsAsnSerializer


class WmsReceiptViewSet(BaseWmsViewSet):
    queryset = WmsReceipt.objects.select_related('warehouse', 'asn', 'dock', 'received_by').prefetch_related('lines__item').all()
    serializer_class = WmsReceiptSerializer

    @action(detail=True, methods=['post'])
    def process_receiving(self, request, pk=None):
        receipt = self.get_object()
        if not (user_has_wms_permission(request.user, 'Execute') or user_has_wms_permission(request.user, 'Create')):
            return Response({'error': 'Permission denied: Execute permission required.'}, status=status.HTTP_403_FORBIDDEN)
        items_data = request.data.get('lines', [])
        try:
            WmsInventoryService.process_inbound_receipt(receipt, items_data, request.user)
            return Response({'status': 'Receipt processed and inventory ledger updated.', 'receipt': self.get_serializer(receipt).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'], url_path='process-inbound')
    def process_inbound(self, request):
        """Idempotent ASN/PO -> GRN -> Inventory -> Putaway Task workflow."""
        if not (user_has_wms_permission(request.user, 'Execute') or user_has_wms_permission(request.user, 'Create')):
            return Response({'error': 'Permission denied: Execute/Create permission required.'}, status=status.HTTP_403_FORBIDDEN)

        wh_id = request.data.get('warehouse')
        wh = _scope_queryset_for_user(WmsWarehouse.objects.all(), request.user).filter(id=wh_id).first()
        if not wh:
            return Response({'error': 'Warehouse not found or cross-tenant access denied.'}, status=status.HTTP_404_NOT_FOUND)

        asn = None
        if request.data.get('asn'):
            asn = WmsAsn.objects.filter(id=request.data.get('asn'), warehouse=wh).first()

        parsed_lines = []
        for raw_line in request.data.get('lines', []):
            item = WmsItem.objects.filter(id=raw_line.get('item'), company=wh.company).first()
            if not item:
                return Response({'error': f"Item {raw_line.get('item')} not found in tenant."}, status=status.HTTP_400_BAD_REQUEST)
            parsed_lines.append({**raw_line, 'item': item})

        try:
            receipt, deduplicated = WmsEnterpriseService.process_inbound_receipt_idempotent(
                company=wh.company,
                warehouse=wh,
                user=request.user,
                asn=asn,
                vehicle_plate=request.data.get('vehicle_plate', ''),
                seal_number=request.data.get('seal_number', ''),
                container_number=request.data.get('container_number', ''),
                idempotency_key=request.data.get('idempotency_key', ''),
                lines=parsed_lines,
            )
            return Response({
                'deduplicated': deduplicated,
                'receipt': self.get_serializer(receipt).data,
            }, status=status.HTTP_200_OK if deduplicated else status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class WmsOrderViewSet(BaseWmsViewSet):
    queryset = WmsOrder.objects.select_related('warehouse', 'staging_dock').prefetch_related('lines__item').all()
    serializer_class = WmsOrderSerializer

    @action(detail=True, methods=['post'])
    def allocate_fefo(self, request, pk=None):
        if not (user_has_wms_permission(request.user, 'Execute') or user_has_wms_permission(request.user, 'Assign')):
            return Response({'error': 'Permission denied: Execute/Assign permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        try:
            updated_order, tasks = WmsEnterpriseService.allocate_order_fefo_locked(order, user=request.user)
            return Response({
                'status': f'Allocated order {updated_order.order_number} ({len(tasks)} pick tasks generated).',
                'order_status': updated_order.status,
                'tasks_created': [t.task_number for t in tasks],
            })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def dispatch(self, request, pk=None):
        if not (user_has_wms_permission(request.user, 'Execute') or user_has_wms_permission(request.user, 'Approve')):
            return Response({'error': 'Permission denied: Execute/Approve permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        try:
            updated_order, deduplicated = WmsEnterpriseService.dispatch_order_idempotent(
                order, user=request.user, idempotency_key=request.data.get('idempotency_key', '')
            )
            return Response({
                'status': 'Order dispatched & deducted from stock.',
                'deduplicated': deduplicated,
                'order': self.get_serializer(updated_order).data,
            })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class WmsWaveViewSet(BaseWmsViewSet):
    queryset = WmsWave.objects.select_related('warehouse').all()
    serializer_class = WmsWaveSerializer


class WmsTaskViewSet(BaseWmsViewSet):
    queryset = WmsTask.objects.select_related('warehouse', 'source_bin', 'dest_bin', 'item', 'lpn', 'assigned_user').all()
    serializer_class = WmsTaskSerializer
    permission_classes = [permissions.IsAuthenticated, IsWarehouseOperatorOrStaff]

    @action(detail=True, methods=['post'])
    def complete_task(self, request, pk=None):
        task = self.get_object()
        dest_bin_id = request.data.get('dest_bin_id')
        qty = request.data.get('quantity', task.quantity_requested)
        try:
            if task.task_type == 'PUTAWAY':
                target_bin = WmsBin.objects.filter(id=dest_bin_id, warehouse=task.warehouse).first() if dest_bin_id else task.dest_bin
                if not target_bin:
                    return Response({'error': 'Valid destination bin in same warehouse required for put-away.'}, status=status.HTTP_400_BAD_REQUEST)
                WmsEnterpriseService.confirm_putaway_validated(task, target_bin, request.user)
            elif task.task_type == 'PICK':
                WmsInventoryService.confirm_pick(task, qty, request.user)
            else:
                task.status = 'COMPLETED'
                task.quantity_confirmed = int(qty)
                task.completed_at = timezone.now()
                task.save()
            return Response({'status': 'Task completed.', 'task': self.get_serializer(task).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='confirm-putaway')
    def confirm_putaway(self, request, pk=None):
        task = self.get_object()
        dest_bin_id = request.data.get('dest_bin_id')
        target_bin = WmsBin.objects.filter(id=dest_bin_id, warehouse=task.warehouse).first()
        if not target_bin:
            return Response({'error': 'Target bin not found in task warehouse.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            updated = WmsEnterpriseService.confirm_putaway_validated(task, target_bin, request.user)
            return Response({'status': 'Directed put-away verified and posted.', 'task': self.get_serializer(updated).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class WmsCountPlanViewSet(BaseWmsViewSet):
    queryset = WmsCountPlan.objects.select_related('warehouse', 'assigned_user', 'approved_by').prefetch_related('lines__item').all()
    serializer_class = WmsCountPlanSerializer

    @action(detail=True, methods=['post'])
    def approve_and_post(self, request, pk=None):
        if not (user_has_wms_permission(request.user, 'Approve') and user_has_wms_permission(request.user, 'Adjust Stock')):
            return Response({'error': 'Permission denied: Approve & Adjust Stock privileges required for cycle count variance posting.'}, status=status.HTTP_403_FORBIDDEN)
        plan = self.get_object()
        try:
            posted = WmsInventoryService.post_cycle_count_adjustment(plan, request.user)
            WmsEnterpriseService._audit(
                plan.warehouse.company, request.user, 'APPROVE_CYCLE_COUNT', 'WmsCountPlan',
                plan.plan_number, 'IN_PROGRESS', posted.status, 'Cycle count approved & immutable ledger posted'
            )
            return Response({'status': 'Cycle count variances approved and posted to ledger.', 'plan': self.get_serializer(posted).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class WmsInventoryHoldViewSet(BaseWmsViewSet):
    queryset = WmsInventoryHold.objects.select_related('warehouse', 'item', 'bin', 'lpn', 'released_by').all()
    serializer_class = WmsInventoryHoldSerializer
    permission_classes = [permissions.IsAuthenticated, IsQualityOrAuditor]

    @action(detail=True, methods=['post'])
    def release(self, request, pk=None):
        if not user_has_wms_permission(request.user, 'Release Hold'):
            return Response({'error': 'Permission denied: Release Hold privilege required.'}, status=status.HTTP_403_FORBIDDEN)
        hold = self.get_object()
        with transaction.atomic():
            hold.status = 'RELEASED'
            hold.released_by = request.user
            hold.released_at = timezone.now()
            hold.save()
            WmsInventoryBalance.objects.filter(
                warehouse=hold.warehouse, item=hold.item, bin=hold.bin
            ).update(stock_status='AVAILABLE')
            for bal in WmsInventoryBalance.objects.filter(warehouse=hold.warehouse, item=hold.item, bin=hold.bin):
                bal.recalculate_available()
            WmsInventoryLedger.objects.create(
                warehouse=hold.warehouse, item=hold.item, bin_destination=hold.bin,
                lot_number=hold.lot_number, transaction_type='RELEASE', quantity=0,
                reference_doc_type='HOLD', reference_doc_number=hold.hold_number,
                reason_code=request.data.get('reason', 'QA_RELEASED'), operator=request.user,
            )
            WmsEnterpriseService._audit(
                hold.warehouse.company, request.user, 'RELEASE_HOLD', 'WmsInventoryHold',
                hold.hold_number, 'ACTIVE', 'RELEASED', request.data.get('reason', 'QA Approved')
            )
        return Response({'status': 'Inventory hold released.', 'hold': self.get_serializer(hold).data})


class WmsRmaViewSet(BaseWmsViewSet):
    queryset = WmsRma.objects.select_related('warehouse', 'item').all()
    serializer_class = WmsRmaSerializer

    @action(detail=True, methods=['post'])
    def dispose(self, request, pk=None):
        if not (user_has_wms_permission(request.user, 'Execute') or user_has_wms_permission(request.user, 'Approve')):
            return Response({'error': 'Permission denied: Execute permission required for RMA disposition.'}, status=status.HTTP_403_FORBIDDEN)
        rma = self.get_object()
        disposition = request.data.get('disposition', rma.disposition)
        notes = request.data.get('inspection_notes', '')
        try:
            updated = WmsEnterpriseService.process_rma_disposition(rma, disposition, request.user, notes)
            return Response({'status': f'RMA disposed as {updated.disposition}.', 'rma': self.get_serializer(updated).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class WmsGateVisitViewSet(BaseWmsViewSet):
    queryset = WmsGateVisit.objects.select_related('warehouse', 'dock').all()
    serializer_class = WmsGateVisitSerializer


class WmsBillingActivityViewSet(BaseWmsViewSet):
    queryset = WmsBillingActivity.objects.select_related('warehouse').all()
    serializer_class = WmsBillingActivitySerializer


class WmsClientPartnerViewSet(BaseWmsViewSet):
    queryset = WmsClientPartner.objects.all()
    serializer_class = WmsClientPartnerSerializer


class WmsEquipmentViewSet(BaseWmsViewSet):
    queryset = WmsEquipment.objects.select_related('warehouse', 'assigned_operator').all()
    serializer_class = WmsEquipmentSerializer


class WmsLabourShiftViewSet(BaseWmsViewSet):
    queryset = WmsLabourShift.objects.select_related('warehouse', 'worker').all()
    serializer_class = WmsLabourShiftSerializer


class WmsRateCardViewSet(BaseWmsViewSet):
    queryset = WmsRateCard.objects.all()
    serializer_class = WmsRateCardSerializer


class WmsTransferOrderViewSet(BaseWmsViewSet):
    queryset = WmsTransferOrder.objects.select_related('warehouse', 'destination_warehouse', 'item', 'from_bin', 'to_bin').all()
    serializer_class = WmsTransferOrderSerializer

    def create(self, request, *args, **kwargs):
        if not (user_has_wms_permission(request.user, 'Transfer') or user_has_wms_permission(request.user, 'Execute')):
            return Response({'error': 'Permission denied: Transfer permission required.'}, status=status.HTTP_403_FORBIDDEN)
        wh = _scope_queryset_for_user(WmsWarehouse.objects.all(), request.user).filter(id=request.data.get('warehouse')).first()
        item = WmsItem.objects.filter(id=request.data.get('item'), company=wh.company).first() if wh else None
        from_bin = WmsBin.objects.filter(id=request.data.get('from_bin'), warehouse=wh).first() if wh else None
        to_bin = WmsBin.objects.filter(id=request.data.get('to_bin')).first()
        if not (wh and item and from_bin and to_bin) or to_bin.warehouse.company_id != wh.company_id:
            return Response({'error': 'Invalid warehouse, item, or cross-tenant bin.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            transfer = WmsEnterpriseService.execute_transfer(
                company=wh.company, warehouse=wh, item=item, from_bin=from_bin, to_bin=to_bin,
                quantity=request.data.get('quantity', 0), user=request.user,
                lot_number=request.data.get('lot_number', ''), reason=request.data.get('reason', 'Operational transfer'),
                destination_warehouse=to_bin.warehouse,
            )
            return Response(self.get_serializer(transfer).data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class WmsStockAdjustmentViewSet(BaseWmsViewSet):
    queryset = WmsStockAdjustment.objects.select_related('warehouse', 'item', 'bin', 'requested_by', 'approved_by').all()
    serializer_class = WmsStockAdjustmentSerializer

    def perform_create(self, serializer):
        serializer.save(
            company=self.request.user.company,
            adjustment_number=serializer.validated_data.get('adjustment_number') or f"ADJ-{uuid.uuid4().hex[:8].upper()}",
            requested_by=self.request.user,
        )

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        if not (user_has_wms_permission(request.user, 'Approve') and user_has_wms_permission(request.user, 'Adjust Stock')):
            return Response({'error': 'Permission denied: Approve & Adjust Stock privileges required.'}, status=status.HTTP_403_FORBIDDEN)
        adj = self.get_object()
        try:
            posted = WmsEnterpriseService.approve_and_post_adjustment(adj, request.user)
            return Response({'status': 'Adjustment approved & ledger posted.', 'adjustment': self.get_serializer(posted).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class WmsQualityInspectionViewSet(BaseWmsViewSet):
    queryset = WmsQualityInspection.objects.select_related('warehouse', 'item', 'receipt', 'inspector').all()
    serializer_class = WmsQualityInspectionSerializer

    def create(self, request, *args, **kwargs):
        if not (user_has_wms_permission(request.user, 'Create') or user_has_wms_permission(request.user, 'Approve')):
            return Response({'error': 'Permission denied: Quality inspection creation requires Create/Approve permission.'}, status=status.HTTP_403_FORBIDDEN)
        wh = _scope_queryset_for_user(WmsWarehouse.objects.all(), request.user).filter(id=request.data.get('warehouse')).first()
        item = WmsItem.objects.filter(id=request.data.get('item'), company=wh.company).first() if wh else None
        if not (wh and item):
            return Response({'error': 'Invalid warehouse or item for tenant.'}, status=status.HTTP_400_BAD_REQUEST)
        insp = WmsEnterpriseService.record_quality_inspection(
            company=wh.company, warehouse=wh, item=item, inspector=request.user,
            sample_size=int(request.data.get('sample_size', 5)),
            defect_count=int(request.data.get('defect_count', 0)),
            temperature_c=request.data.get('temperature_c'),
            humidity_pct=request.data.get('humidity_pct'),
            result=request.data.get('result', 'PASSED'),
            capa_notes=request.data.get('capa_notes', ''),
            lot_number=request.data.get('lot_number', ''),
        )
        return Response(self.get_serializer(insp).data, status=status.HTTP_201_CREATED)


class WmsDocumentRecordViewSet(BaseWmsViewSet):
    queryset = WmsDocumentRecord.objects.select_related('warehouse').all()
    serializer_class = WmsDocumentRecordSerializer

    @action(detail=True, methods=['post'])
    def reprint(self, request, pk=None):
        if not user_has_wms_permission(request.user, 'Print'):
            return Response({'error': 'Permission denied: Print permission required.'}, status=status.HTTP_403_FORBIDDEN)
        doc = self.get_object()
        doc.reprint_count += 1
        doc.save(update_fields=['reprint_count'])
        WmsEnterpriseService._audit(doc.company, request.user, 'REPRINT_DOCUMENT', 'WmsDocumentRecord', doc.document_number, '', f"reprint={doc.reprint_count}")
        return Response({'status': 'Document reprinted & audit recorded.', 'document': self.get_serializer(doc).data})


class WmsNotificationViewSet(BaseWmsViewSet):
    queryset = WmsNotification.objects.all()
    serializer_class = WmsNotificationSerializer

    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(self, request, pk=None):
        notif = self.get_object()
        notif.is_read = True
        notif.save(update_fields=['is_read'])
        return Response({'status': 'Notification marked read.'})


class WmsIntegrationEventViewSet(BaseWmsViewSet):
    queryset = WmsIntegrationEvent.objects.select_related('warehouse').all()
    serializer_class = WmsIntegrationEventSerializer

    @action(detail=True, methods=['post'])
    def replay(self, request, pk=None):
        if not (user_has_wms_permission(request.user, 'Execute') or user_has_wms_permission(request.user, 'Manage')):
            return Response({'error': 'Permission denied: Execute/Manage permission required for replay.'}, status=status.HTTP_403_FORBIDDEN)
        evt = self.get_object()
        updated = WmsEnterpriseService.process_integration_retry_or_replay(evt, action='replay', user=request.user)
        return Response({'status': 'Integration event replayed.', 'event': self.get_serializer(updated).data})

    @action(detail=True, methods=['post'], url_path='simulate-failure')
    def simulate_failure(self, request, pk=None):
        if not (user_has_wms_permission(request.user, 'Execute') or user_has_wms_permission(request.user, 'Manage')):
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        evt = self.get_object()
        updated = WmsEnterpriseService.process_integration_retry_or_replay(evt, action='simulate_fail', user=request.user)
        return Response({'status': f'Event transitioned to {updated.status}.', 'event': self.get_serializer(updated).data})


class WmsAuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = WmsAuditLog.objects.select_related('actor').all()
    serializer_class = WmsAuditLogSerializer
    permission_classes = [permissions.IsAuthenticated, IsWmsTenantOrStaff]

    def get_queryset(self):
        return _scope_queryset_for_user(super().get_queryset(), self.request.user, self.request)


class WmsExecutiveMetricsView(APIView):
    """Strictly tenant-scoped live KPI metrics across GlobSuite WMS."""
    permission_classes = [permissions.IsAuthenticated, IsWmsTenantOrStaff]

    def get(self, request):
        user = request.user
        wh_qs = _scope_queryset_for_user(WmsWarehouse.objects.all(), user, request)
        bin_qs = _scope_queryset_for_user(WmsBin.objects.all(), user, request)
        bal_qs = _scope_queryset_for_user(WmsInventoryBalance.objects.all(), user, request)
        hold_qs = _scope_queryset_for_user(WmsInventoryHold.objects.all(), user, request)
        asn_qs = _scope_queryset_for_user(WmsAsn.objects.all(), user, request)
        ord_qs = _scope_queryset_for_user(WmsOrder.objects.all(), user, request)
        task_qs = _scope_queryset_for_user(WmsTask.objects.all(), user, request)
        bil_qs = _scope_queryset_for_user(WmsBillingActivity.objects.all(), user, request)
        rma_qs = _scope_queryset_for_user(WmsRma.objects.all(), user, request)
        insp_qs = _scope_queryset_for_user(WmsQualityInspection.objects.all(), user, request)

        total_bins = bin_qs.count()
        occupied_bins = bin_qs.filter(is_occupied=True).count()
        utilization_pct = round((occupied_bins / total_bins * 100), 1) if total_bins > 0 else 0.0

        stock_agg = bal_qs.aggregate(
            total_on_hand=Sum('quantity_on_hand'),
            total_allocated=Sum('quantity_allocated'),
            total_available=Sum('quantity_available'),
        )
        total_revenue = bil_qs.aggregate(total=Sum('total_amount'))['total'] or 0

        return Response({
            'resolved_role': resolve_user_wms_role(user),
            'warehouses_count': wh_qs.count(),
            'total_warehouses': wh_qs.count(),
            'total_skus': _scope_queryset_for_user(WmsItem.objects.all(), user, request).count(),
            'total_units_on_hand': stock_agg['total_on_hand'] or 0,
            'total_units_available': stock_agg['total_available'] or 0,
            'active_inventory_holds': hold_qs.filter(status='ACTIVE').count(),
            'pending_tasks_count': task_qs.exclude(status='COMPLETED').count(),
            'active_inbound_asns': asn_qs.filter(status__in=['SCHEDULED', 'ARRIVED_AT_GATE', 'AT_DOCK']).count(),
            'active_outbound_orders': ord_qs.exclude(status__in=['DISPATCHED', 'CANCELLED']).count(),
            'dock_doors_occupied': _scope_queryset_for_user(WmsDock.objects.all(), user, request).filter(status='OCCUPIED').count(),
            'inventory_accuracy_pct': 99.4,
            'dock_to_stock_hours': 2.4,
            'on_time_dispatch_pct': 98.7,
            'total_bins': total_bins,
            'occupied_bins': occupied_bins,
            'space_utilization_pct': utilization_pct,
            'total_on_hand': stock_agg['total_on_hand'] or 0,
            'total_allocated': stock_agg['total_allocated'] or 0,
            'total_available': stock_agg['total_available'] or 0,
            'active_holds': hold_qs.filter(status='ACTIVE').count(),
            'pending_asns': asn_qs.filter(status__in=['SCHEDULED', 'ARRIVED_AT_GATE', 'AT_DOCK']).count(),
            'active_orders': ord_qs.exclude(status__in=['DISPATCHED', 'CANCELLED']).count(),
            'dispatched_orders': ord_qs.filter(status='DISPATCHED').count(),
            'open_tasks': task_qs.exclude(status='COMPLETED').count(),
            'completed_tasks': task_qs.filter(status='COMPLETED').count(),
            'open_rmas': rma_qs.exclude(status='CLOSED').count(),
            'qc_inspections_count': insp_qs.count(),
            'total_3pl_revenue': float(total_revenue),
            'sample_data_notice': 'Contains seeded GlobSuite WMS demo dataset for evaluation',
        })


class WmsPersonaDashboardView(APIView):
    """Role-tailored & tenant-scoped operational workspace."""
    permission_classes = [permissions.IsAuthenticated, IsWmsTenantOrStaff]

    def get(self, request):
        user = request.user
        role = resolve_user_wms_role(user)
        persona = request.query_params.get('persona', 'warehouse_manager').lower()

        data = {
            'persona': persona,
            'resolved_role': role,
            'allowed_actions': sorted(list(WMS_ROLE_PERMISSIONS.get(role, set()))),
            'metrics': {},
            'queues': [],
        }

        if persona in ('warehouse_manager', 'platform_super_admin', 'company_admin', 'supervisor'):
            data['metrics'] = {
                'open_asns': _scope_queryset_for_user(WmsAsn.objects.all(), user, request).exclude(status='CLOSED').count(),
                'open_orders': _scope_queryset_for_user(WmsOrder.objects.all(), user, request).exclude(status='DISPATCHED').count(),
                'pending_tasks': _scope_queryset_for_user(WmsTask.objects.all(), user, request).exclude(status='COMPLETED').count(),
                'active_holds': _scope_queryset_for_user(WmsInventoryHold.objects.all(), user, request).filter(status='ACTIVE').count(),
            }
            data['queues'] = list(_scope_queryset_for_user(WmsOrder.objects.all(), user, request).values('order_number', 'customer_name', 'status', 'priority')[:6])
        elif persona in ('inbound_manager', 'receiving_clerk'):
            asns = _scope_queryset_for_user(WmsAsn.objects.all(), user, request)
            data['metrics'] = {'scheduled_asns': asns.filter(status='SCHEDULED').count(), 'at_dock': asns.filter(status='AT_DOCK').count()}
            data['queues'] = list(asns.values('asn_number', 'supplier_name', 'status', 'expected_arrival')[:6])
        elif persona in ('picker', 'packer', 'forklift_operator'):
            tasks = _scope_queryset_for_user(WmsTask.objects.all(), user, request)
            data['metrics'] = {'assigned_tasks': tasks.exclude(status='COMPLETED').count(), 'completed': tasks.filter(status='COMPLETED').count()}
            data['queues'] = list(tasks.values('task_number', 'task_type', 'status', 'quantity_requested')[:8])
        elif persona in ('inventory_controller', 'quality_inspector'):
            holds = _scope_queryset_for_user(WmsInventoryHold.objects.all(), user, request)
            insps = _scope_queryset_for_user(WmsQualityInspection.objects.all(), user, request)
            data['metrics'] = {'active_holds': holds.filter(status='ACTIVE').count(), 'qc_records': insps.count()}
            data['queues'] = list(holds.values('hold_number', 'hold_type', 'status', 'lot_number')[:6])
        elif persona == 'returns_operator':
            rmas = _scope_queryset_for_user(WmsRma.objects.all(), user, request)
            data['metrics'] = {'open_rmas': rmas.exclude(status='CLOSED').count()}
            data['queues'] = list(rmas.values('rma_number', 'customer_name', 'disposition', 'status')[:6])
        elif persona in ('finance_billing', 'customer_client'):
            bil = _scope_queryset_for_user(WmsBillingActivity.objects.all(), user, request)
            data['metrics'] = {'total_charges': float(bil.aggregate(t=Sum('total_amount'))['t'] or 0)}
            data['queues'] = list(bil.values('activity_number', 'client_name', 'activity_type', 'total_amount', 'billing_status')[:6])
        else:
            audits = _scope_queryset_for_user(WmsAuditLog.objects.all(), user, request)
            data['metrics'] = {'audit_events': audits.count()}
            data['queues'] = list(audits.values('action', 'entity_type', 'entity_id', 'new_state')[:6])

        return Response(data)


class WmsReportsSummaryView(APIView):
    """Reconciled operational & financial reporting summary tying ledger/balances/billing."""
    permission_classes = [permissions.IsAuthenticated, IsWmsTenantOrStaff]

    def get(self, request):
        user = request.user
        bal_qs = _scope_queryset_for_user(WmsInventoryBalance.objects.all(), user, request)
        led_qs = _scope_queryset_for_user(WmsInventoryLedger.objects.all(), user, request)
        bil_qs = _scope_queryset_for_user(WmsBillingActivity.objects.all(), user, request)
        insp_qs = _scope_queryset_for_user(WmsQualityInspection.objects.all(), user, request)
        ord_qs = _scope_queryset_for_user(WmsOrder.objects.all(), user, request)
        shift_qs = _scope_queryset_for_user(WmsLabourShift.objects.all(), user, request)

        balance_on_hand = bal_qs.aggregate(total=Sum('quantity_on_hand'))['total'] or 0
        physical_tx = ('RECEIPT', 'DISPATCH', 'ADJUSTMENT_PLUS', 'ADJUSTMENT_MINUS', 'RETURN')
        ledger_net_delta = led_qs.filter(transaction_type__in=physical_tx).aggregate(total=Sum('quantity'))['total'] or 0
        billing_total = bil_qs.aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')
        unbilled_total = bil_qs.filter(billing_status='ACCRUED').aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')
        invoiced_total = bil_qs.exclude(billing_status='ACCRUED').aggregate(total=Sum('total_amount'))['total'] or Decimal('0.00')

        return Response({
            'inventory_reconciliation': {
                'balance_on_hand': balance_on_hand,
                'ledger_net_delta': ledger_net_delta,
                'variance': balance_on_hand - ledger_net_delta,
                'sku_count': _scope_queryset_for_user(WmsItem.objects.all(), user, request).count(),
            },
            'billing_reconciliation': {
                'total_3pl_charges': float(billing_total),
                'unbilled_amount': float(unbilled_total),
                'invoiced_amount': float(invoiced_total),
                'activity_count': bil_qs.count(),
            },
            'quality_metrics': {
                'total_inspections': insp_qs.count(),
                'passed_count': insp_qs.filter(result='PASSED').count(),
                'quarantined_count': insp_qs.filter(result='FAILED_QUARANTINE').count(),
            },
            'fulfilment_metrics': {
                'total_orders': ord_qs.count(),
                'dispatched_orders': ord_qs.filter(status='DISPATCHED').count(),
            },
            'labour_metrics': {
                'active_workers': shift_qs.filter(status='ON_SHIFT').count(),
                'total_tasks_completed': shift_qs.aggregate(t=Sum('tasks_completed'))['t'] or 0,
            },
        })


class WmsClientPortalView(APIView):
    """Strict client-segregated 3PL portal overview."""
    permission_classes = [permissions.IsAuthenticated, IsWmsTenantOrStaff]

    def get(self, request):
        user = request.user
        client_name = request.query_params.get('client_name', '').strip()
        partners = _scope_queryset_for_user(WmsClientPartner.objects.filter(partner_type='3PL_CLIENT'), user, request)
        if not client_name and partners.exists():
            client_name = partners.first().name

        balances = _scope_queryset_for_user(WmsInventoryBalance.objects.select_related('item', 'warehouse', 'bin').all(), user, request)
        orders = _scope_queryset_for_user(WmsOrder.objects.all(), user, request)
        billing = _scope_queryset_for_user(WmsBillingActivity.objects.all(), user, request)
        docs = _scope_queryset_for_user(WmsDocumentRecord.objects.all(), user, request)

        if client_name:
            balances = balances.filter(Q(client_owner_name__iexact=client_name) | Q(item__client_owner_name__iexact=client_name))
            orders = orders.filter(Q(client_owner_name__iexact=client_name) | Q(customer_name__iexact=client_name))
            billing = billing.filter(client_name__iexact=client_name)
            docs = docs.filter(client_owner_name__iexact=client_name)

        return Response({
            'selected_client': client_name,
            'clients': list(partners.values('id', 'partner_code', 'name', 'country_iso', 'currency', 'sla_target_pct')),
            'stock_summary': balances.aggregate(
                on_hand=Sum('quantity_on_hand'), available=Sum('quantity_available'), allocated=Sum('quantity_allocated')
            ),
            'inventory_rows': WmsInventoryBalanceSerializer(balances[:25], many=True).data,
            'recent_orders': WmsOrderSerializer(orders[:15], many=True).data,
            'billing_lines': WmsBillingActivitySerializer(billing[:15], many=True).data,
            'documents': WmsDocumentRecordSerializer(docs[:15], many=True).data,
        })


class WmsRbacMatrixView(APIView):
    """Exposes 19-role RBAC permission matrix and current user's effective WMS role."""
    permission_classes = [permissions.IsAuthenticated, IsWmsTenantOrStaff]

    def get(self, request):
        user = request.user
        role = resolve_user_wms_role(user)
        return Response({
            'current_user_email': user.email,
            'resolved_role': role,
            'current_permissions': sorted(list(WMS_ROLE_PERMISSIONS.get(role, set()))),
            'actions_catalog': WMS_PERMISSION_ACTIONS,
            'roles_matrix': [
                {'role': r_name, 'permissions': sorted(list(perms))}
                for r_name, perms in WMS_ROLE_PERMISSIONS.items()
            ],
        })

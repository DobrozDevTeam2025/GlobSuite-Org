import uuid
from decimal import Decimal
from django.db.models import Sum, Count, Q
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .lms_models import (
    LmsBranch, LmsLocation, LmsService, LmsLane, LmsFxRate,
    LmsCustomer, LmsPartner, LmsOrder, LmsPlan, LmsFreightJobRef,
    LmsTmsTripRef, LmsWmsActivityRef, LmsCustomsReference,
    LmsTrackingEvent, LmsDocument, LmsException, LmsCostAccrual,
    LmsInvoiceReference, LmsClaim, LmsSustainabilityRecord,
    LmsIntegrationEvent, LmsAuditLog,
)
from .lms_serializers import (
    LmsBranchSerializer, LmsLocationSerializer, LmsServiceSerializer,
    LmsLaneSerializer, LmsFxRateSerializer, LmsCustomerSerializer,
    LmsPartnerSerializer, LmsOrderSerializer, LmsPlanSerializer,
    LmsFreightJobRefSerializer, LmsTmsTripRefSerializer, LmsWmsActivityRefSerializer,
    LmsCustomsReferenceSerializer, LmsTrackingEventSerializer, LmsDocumentSerializer,
    LmsExceptionSerializer, LmsCostAccrualSerializer, LmsInvoiceReferenceSerializer,
    LmsClaimSerializer, LmsSustainabilityRecordSerializer, LmsIntegrationEventSerializer,
    LmsAuditLogSerializer,
)
from .lms_permissions import (
    IsLmsTenantAuthorized, LMS_PERMISSION_ACTIONS, LMS_ROLE_PERMISSIONS,
    resolve_user_lms_role, user_has_lms_permission,
)
from .lms_adapters import LmsSourceAdapterService
from .lms_services import LmsOrchestrationService


def _scope_lms_queryset(qs, user, request=None):
    model = qs.model
    is_admin = getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False)
    field_names = {f.name for f in model._meta.get_fields()}

    if not is_admin:
        company_id = getattr(user, 'company_id', None)
        if not company_id:
            return qs.none()
        if 'company' in field_names:
            qs = qs.filter(company_id=company_id)
        elif 'order' in field_names:
            qs = qs.filter(order__company_id=company_id)
        else:
            return qs.none()

        role_name = resolve_user_lms_role(user)
        if role_name == 'Customer/Shipper/Consignee':
            if model is LmsDocument:
                qs = qs.filter(shared_with_customer=True)
            if 'customer' in field_names:
                matched = LmsCustomer.objects.filter(company_id=company_id, account_manager_email__iexact=user.email).first()
                if matched:
                    qs = qs.filter(customer=matched)
        elif role_name == 'Carrier/Agent/Partner':
            if model is LmsDocument:
                qs = qs.filter(shared_with_partner=True)

    if request is not None:
        branch_id = request.query_params.get('branch')
        if branch_id and 'branch' in field_names:
            qs = qs.filter(branch_id=branch_id)
    return qs


class BaseLmsViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsLmsTenantAuthorized]

    def get_queryset(self):
        return _scope_lms_queryset(super().get_queryset(), self.request.user, self.request)

    def perform_create(self, serializer):
        user = self.request.user
        model = self.serializer_class.Meta.model
        field_names = {f.name for f in model._meta.get_fields()}
        if 'company' in field_names:
            req_comp = serializer.validated_data.get('company')
            is_admin = getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False)
            if req_comp and not is_admin and req_comp.id != getattr(user, 'company_id', None):
                raise DjangoValidationError("Cross-tenant creation denied.")
            serializer.save(company=req_comp or user.company)
        else:
            serializer.save()


class LmsBranchViewSet(BaseLmsViewSet):
    queryset = LmsBranch.objects.all()
    serializer_class = LmsBranchSerializer


class LmsLocationViewSet(BaseLmsViewSet):
    queryset = LmsLocation.objects.all()
    serializer_class = LmsLocationSerializer


class LmsServiceViewSet(BaseLmsViewSet):
    queryset = LmsService.objects.all()
    serializer_class = LmsServiceSerializer


class LmsLaneViewSet(BaseLmsViewSet):
    queryset = LmsLane.objects.select_related('origin_location', 'destination_location').all()
    serializer_class = LmsLaneSerializer


class LmsFxRateViewSet(BaseLmsViewSet):
    queryset = LmsFxRate.objects.all()
    serializer_class = LmsFxRateSerializer


class LmsCustomerViewSet(BaseLmsViewSet):
    queryset = LmsCustomer.objects.select_related('branch').all()
    serializer_class = LmsCustomerSerializer

    @action(detail=True, methods=['post'], url_path='approve-credit-override')
    def approve_credit_override(self, request, pk=None):
        if not user_has_lms_permission(request.user, 'Approve'):
            return Response({'error': 'Approve permission required.'}, status=status.HTTP_403_FORBIDDEN)
        cust = self.get_object()
        cust.credit_override_approved = True
        cust.save(update_fields=['credit_override_approved'])
        LmsOrchestrationService.audit(cust.company, request.user, 'APPROVE_CREDIT_OVERRIDE', 'LmsCustomer', cust.customer_code, 'False', 'True')
        return Response({'status': 'Credit override approved.', 'customer': self.get_serializer(cust).data})


class LmsPartnerViewSet(BaseLmsViewSet):
    queryset = LmsPartner.objects.all()
    serializer_class = LmsPartnerSerializer


class LmsOrderViewSet(BaseLmsViewSet):
    queryset = LmsOrder.objects.select_related('customer', 'origin_location', 'destination_location', 'branch').prefetch_related('lines', 'cargo_items', 'plans__legs', 'milestones', 'status_history').all()
    serializer_class = LmsOrderSerializer

    def perform_create(self, serializer):
        user = self.request.user
        order = serializer.save(
            company=serializer.validated_data.get('company') or user.company,
            order_number=serializer.validated_data.get('order_number') or f"LMS-{uuid.uuid4().hex[:7].upper()}",
        )
        LmsOrchestrationService.audit(order.company, user, 'CREATE_ORDER', 'LmsOrder', order.order_number, '', order.status)

    @action(detail=True, methods=['post'])
    def transition(self, request, pk=None):
        if not (user_has_lms_permission(request.user, 'Execute') or user_has_lms_permission(request.user, 'Approve')):
            return Response({'error': 'Execute/Approve permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        target = request.data.get('target_status')
        try:
            updated = LmsOrchestrationService.transition_order(
                order, target, request.user,
                reason=request.data.get('reason', ''),
                location=request.data.get('location', ''),
                evidence_ref=request.data.get('evidence_ref', ''),
            )
            return Response({'status': f'Transitioned to {updated.status}.', 'order': self.get_serializer(updated).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='approve-high-value')
    def approve_high_value(self, request, pk=None):
        if not user_has_lms_permission(request.user, 'Approve'):
            return Response({'error': 'Approve permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        order.high_value_approved = True
        order.save(update_fields=['high_value_approved'])
        LmsOrchestrationService.audit(order.company, request.user, 'APPROVE_HIGH_VALUE', 'LmsOrder', order.order_number, 'False', 'True')
        return Response({'status': 'High-value cargo approved.'})

    @action(detail=True, methods=['post'], url_path='create-plan')
    def create_plan(self, request, pk=None):
        if not (user_has_lms_permission(request.user, 'Execute') or user_has_lms_permission(request.user, 'Create')):
            return Response({'error': 'Execute/Create permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        legs = request.data.get('legs', [])
        if not legs:
            legs = [{'mode': 'OCEAN', 'origin_location_id': order.origin_location_id, 'destination_location_id': order.destination_location_id, 'distance_km': 4200}]
        plan = LmsOrchestrationService.create_multimodal_plan(order, legs, request.user, requires_approval=bool(request.data.get('requires_approval', False)))
        return Response(LmsPlanSerializer(plan).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='link-adapters')
    def link_adapters(self, request, pk=None):
        if not (user_has_lms_permission(request.user, 'Execute') or user_has_lms_permission(request.user, 'Assign')):
            return Response({'error': 'Execute permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        try:
            fms = LmsSourceAdapterService.link_fms_freight(order, fms_master_job_id=request.data.get('fms_master_job_id'))
            tms = LmsSourceAdapterService.link_tms_transport(order, tms_shipment_id=request.data.get('tms_shipment_id'))
            wms = LmsSourceAdapterService.link_wms_warehouse(order, wms_order_id=request.data.get('wms_order_id'), sku_code=request.data.get('sku_code', ''))
            return Response({'fms': fms, 'tms': tms, 'wms': wms})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='pod-override')
    def pod_override(self, request, pk=None):
        if not (user_has_lms_permission(request.user, 'Approve') and user_has_lms_permission(request.user, 'Release')):
            return Response({'error': 'Approve & Release permission required for POD override.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        try:
            ref = LmsOrchestrationService.record_pod_override(order, request.data.get('tms_ref_id'), request.data.get('reason', ''), request.user)
            return Response({'status': 'Authorized POD override recorded.', 'override_reason': ref.pod_override_reason})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='reconcile-finance')
    def reconcile_finance(self, request, pk=None):
        if not (user_has_lms_permission(request.user, 'Invoice') or user_has_lms_permission(request.user, 'Approve')):
            return Response({'error': 'Invoice/Approve permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        summary = LmsOrchestrationService.reconcile_order_finance(order, request.user)
        return Response(summary)


class LmsPlanViewSet(BaseLmsViewSet):
    queryset = LmsPlan.objects.select_related('order', 'selected_carrier').prefetch_related('legs').all()
    serializer_class = LmsPlanSerializer

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        if not user_has_lms_permission(request.user, 'Approve'):
            return Response({'error': 'Approve permission required.'}, status=status.HTTP_403_FORBIDDEN)
        plan = self.get_object()
        plan.status = 'ACTIVE'
        plan.approved_by = request.user
        plan.save()
        LmsOrchestrationService.audit(plan.company, request.user, 'APPROVE_ROUTE_PLAN', 'LmsPlan', plan.plan_number, 'PENDING_CHANGE_APPROVAL', 'ACTIVE')
        return Response({'status': 'Route change approved.', 'plan': self.get_serializer(plan).data})


class LmsFreightJobRefViewSet(BaseLmsViewSet):
    queryset = LmsFreightJobRef.objects.select_related('order').all()
    serializer_class = LmsFreightJobRefSerializer


class LmsTmsTripRefViewSet(BaseLmsViewSet):
    queryset = LmsTmsTripRef.objects.select_related('order').all()
    serializer_class = LmsTmsTripRefSerializer


class LmsWmsActivityRefViewSet(BaseLmsViewSet):
    queryset = LmsWmsActivityRef.objects.select_related('order').all()
    serializer_class = LmsWmsActivityRefSerializer


class LmsCustomsReferenceViewSet(BaseLmsViewSet):
    queryset = LmsCustomsReference.objects.select_related('order').all()
    serializer_class = LmsCustomsReferenceSerializer

    @action(detail=True, methods=['post'])
    def release(self, request, pk=None):
        if not user_has_lms_permission(request.user, 'Release'):
            return Response({'error': 'Customs Release permission required.'}, status=status.HTTP_403_FORBIDDEN)
        ref = self.get_object()
        updated = LmsOrchestrationService.release_customs_hold(ref, request.user, request.data.get('reason', 'Customs documentation approved'))
        return Response({'status': 'Customs clearance released.', 'customs': self.get_serializer(updated).data})


class LmsTrackingEventViewSet(BaseLmsViewSet):
    queryset = LmsTrackingEvent.objects.select_related('order').all()
    serializer_class = LmsTrackingEventSerializer

    @action(detail=False, methods=['post'], url_path='ingest')
    def ingest(self, request):
        if not (user_has_lms_permission(request.user, 'Execute') or user_has_lms_permission(request.user, 'Create')):
            return Response({'error': 'Execute/Create permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = _scope_lms_queryset(LmsOrder.objects.all(), request.user).filter(id=request.data.get('order')).first()
        if not order:
            return Response({'error': 'Order not found or cross-tenant access denied.'}, status=status.HTTP_404_NOT_FOUND)
        occ_raw = request.data.get('occurred_at_utc')
        occ_dt = parse_datetime(occ_raw) if isinstance(occ_raw, str) else timezone.now()
        if occ_dt and timezone.is_naive(occ_dt):
            occ_dt = timezone.make_aware(occ_dt, timezone.utc)

        evt, deduplicated = LmsOrchestrationService.ingest_tracking_event(
            company=order.company,
            order=order,
            idempotency_key=request.data.get('idempotency_key') or f"EVT-{uuid.uuid4().hex[:10]}",
            event_code=request.data.get('event_code', 'MILESTONE_UPDATE'),
            event_sequence=int(request.data.get('event_sequence', 1)),
            location_name=request.data.get('location_name', 'Unknown Hub'),
            occurred_at_utc=occ_dt or timezone.now(),
            source_timezone=request.data.get('source_timezone', 'UTC'),
            source_system=request.data.get('source_system', 'LMS_INGEST'),
            is_simulated=bool(request.data.get('is_simulated', False)),
        )
        return Response(
            {'deduplicated': deduplicated, 'is_out_of_order': evt.is_out_of_order, 'event': self.get_serializer(evt).data},
            status=status.HTTP_200_OK if deduplicated else status.HTTP_201_CREATED,
        )


class LmsDocumentViewSet(BaseLmsViewSet):
    queryset = LmsDocument.objects.select_related('order').all()
    serializer_class = LmsDocumentSerializer


class LmsExceptionViewSet(BaseLmsViewSet):
    queryset = LmsException.objects.select_related('order').all()
    serializer_class = LmsExceptionSerializer


class LmsCostAccrualViewSet(BaseLmsViewSet):
    queryset = LmsCostAccrual.objects.select_related('order').all()
    serializer_class = LmsCostAccrualSerializer


class LmsInvoiceReferenceViewSet(BaseLmsViewSet):
    queryset = LmsInvoiceReference.objects.select_related('order').all()
    serializer_class = LmsInvoiceReferenceSerializer


class LmsClaimViewSet(BaseLmsViewSet):
    queryset = LmsClaim.objects.select_related('order').all()
    serializer_class = LmsClaimSerializer


class LmsSustainabilityRecordViewSet(BaseLmsViewSet):
    queryset = LmsSustainabilityRecord.objects.select_related('order').all()
    serializer_class = LmsSustainabilityRecordSerializer


class LmsIntegrationEventViewSet(BaseLmsViewSet):
    queryset = LmsIntegrationEvent.objects.select_related('order').all()
    serializer_class = LmsIntegrationEventSerializer

    @action(detail=True, methods=['post'])
    def replay(self, request, pk=None):
        if not (user_has_lms_permission(request.user, 'Execute') or user_has_lms_permission(request.user, 'Manage')):
            return Response({'error': 'Execute/Manage permission required.'}, status=status.HTTP_403_FORBIDDEN)
        evt = self.get_object()
        updated = LmsOrchestrationService.process_outbox_dlq_or_replay(evt, 'replay', request.user)
        return Response({'status': 'Event replayed.', 'event': self.get_serializer(updated).data})

    @action(detail=True, methods=['post'], url_path='simulate-failure')
    def simulate_failure(self, request, pk=None):
        if not (user_has_lms_permission(request.user, 'Execute') or user_has_lms_permission(request.user, 'Manage')):
            return Response({'error': 'Execute/Manage permission required.'}, status=status.HTTP_403_FORBIDDEN)
        evt = self.get_object()
        updated = LmsOrchestrationService.process_outbox_dlq_or_replay(evt, 'simulate_fail', request.user)
        return Response({'status': f'Transitioned to {updated.status}', 'event': self.get_serializer(updated).data})


class LmsAuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = LmsAuditLog.objects.select_related('actor').all()
    serializer_class = LmsAuditLogSerializer
    permission_classes = [permissions.IsAuthenticated, IsLmsTenantAuthorized]

    def get_queryset(self):
        return _scope_lms_queryset(super().get_queryset(), self.request.user, self.request)


class LmsDashboardSummaryView(APIView):
    """Unified Control Tower & 10-Role Dashboard Reconciled Telemetry."""
    permission_classes = [permissions.IsAuthenticated, IsLmsTenantAuthorized]

    def get(self, request):
        user = request.user
        role_view = request.query_params.get('role_view', 'executive').lower()
        orders = _scope_lms_queryset(LmsOrder.objects.all(), user, request)
        exceptions = _scope_lms_queryset(LmsException.objects.all(), user, request)
        customs = _scope_lms_queryset(LmsCustomsReference.objects.all(), user, request)
        accruals = _scope_lms_queryset(LmsCostAccrual.objects.filter(is_adjustment_approved=True), user, request)
        co2 = _scope_lms_queryset(LmsSustainabilityRecord.objects.all(), user, request)
        fms_refs = _scope_lms_queryset(LmsFreightJobRef.objects.all(), user, request)
        tms_refs = _scope_lms_queryset(LmsTmsTripRef.objects.all(), user, request)
        wms_refs = _scope_lms_queryset(LmsWmsActivityRef.objects.all(), user, request)

        total_rev = accruals.filter(entry_type='REVENUE_ACCRUAL').aggregate(t=Sum('usd_equivalent'))['t'] or Decimal('0.00')
        act_cost = accruals.filter(entry_type='ACTUAL_COST').aggregate(t=Sum('usd_equivalent'))['t'] or Decimal('0.00')
        est_cost = accruals.filter(entry_type='ESTIMATED_COST').aggregate(t=Sum('usd_equivalent'))['t'] or Decimal('0.00')
        cost_basis = act_cost if act_cost > 0 else est_cost
        gross_profit = total_rev - cost_basis

        delivered = orders.filter(status__in=['DELIVERED', 'FINANCE_RECONCILED', 'CLOSED']).count()
        total_ord = orders.count()

        return Response({
            'resolved_role': resolve_user_lms_role(user),
            'role_view': role_view,
            'kpis': {
                'total_orders': total_ord,
                'in_transit_orders': orders.filter(status__in=['IN_TRANSIT', 'ARRIVED', 'OUT_FOR_DELIVERY']).count(),
                'delivered_orders': delivered,
                'on_time_delivery_pct': round((delivered / total_ord * 100), 1) if total_ord > 0 else 100.0,
                'open_exceptions': exceptions.exclude(status='RESOLVED').count(),
                'customs_holds': customs.filter(status='HOLD').count(),
                'fms_linked_jobs': fms_refs.count(),
                'tms_linked_trips': tms_refs.count(),
                'wms_linked_ops': wms_refs.count(),
                'total_revenue_usd': float(total_rev),
                'total_cost_usd': float(cost_basis),
                'gross_profit_usd': float(gross_profit),
                'total_estimated_co2e_kg': float(co2.aggregate(t=Sum('total_co2e_kg'))['t'] or 0),
            },
            'recent_orders': LmsOrderSerializer(orders[:10], many=True).data,
            'open_exceptions_list': LmsExceptionSerializer(exceptions.exclude(status='RESOLVED')[:8], many=True).data,
            'sample_data_notice': 'Demo evaluation records seeded; external ERP/GPS webhooks run in simulation mode.',
        })


class LmsRbacMatrixView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsLmsTenantAuthorized]

    def get(self, request):
        role = resolve_user_lms_role(request.user)
        return Response({
            'current_user_email': request.user.email,
            'resolved_role': role,
            'current_permissions': sorted(list(LMS_ROLE_PERMISSIONS.get(role, set()))),
            'actions_catalog': LMS_PERMISSION_ACTIONS,
            'roles_matrix': [
                {'role': r_name, 'permissions': sorted(list(perms))}
                for r_name, perms in LMS_ROLE_PERMISSIONS.items()
            ],
        })

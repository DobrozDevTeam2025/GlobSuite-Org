import uuid
from decimal import Decimal
from django.db.models import Sum, Q
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .oms_models import (
    OmsLegalEntity, OmsBranch, OmsCustomer, OmsSupplier, OmsProduct, OmsFxRate,
    OmsSalesOrder, OmsOrderApproval, OmsAtpResult, OmsAllocation, OmsBackorder,
    OmsFulfilmentRequest, OmsFreightRequest, OmsTrackingEvent, OmsComplianceHold,
    OmsTradeDocument, OmsReturnAuthorisation, OmsExceptionCase, OmsInvoiceRequest,
    OmsIntegrationMessage, OmsAuditEvent,
)
from .oms_serializers import (
    OmsLegalEntitySerializer, OmsBranchSerializer, OmsCustomerSerializer,
    OmsSupplierSerializer, OmsProductSerializer, OmsFxRateSerializer,
    OmsSalesOrderSerializer, OmsOrderApprovalSerializer, OmsAtpResultSerializer,
    OmsAllocationSerializer, OmsBackorderSerializer, OmsFulfilmentRequestSerializer,
    OmsFreightRequestSerializer, OmsTrackingEventSerializer, OmsComplianceHoldSerializer,
    OmsTradeDocumentSerializer, OmsReturnAuthorisationSerializer, OmsExceptionCaseSerializer,
    OmsInvoiceRequestSerializer, OmsIntegrationMessageSerializer, OmsAuditEventSerializer,
)
from .oms_permissions import (
    IsOmsTenantAuthorized, OMS_PERMISSION_ACTIONS, OMS_ROLE_PERMISSIONS,
    resolve_user_oms_role, user_has_oms_permission,
)
from .oms_adapters import OmsSourceAdapterService
from .oms_services import OmsOrchestrationService


def _scope_oms_queryset(qs, user, request=None):
    model = qs.model
    is_admin = getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False)
    fields = {f.name for f in model._meta.get_fields()}

    if not is_admin:
        cid = getattr(user, 'company_id', None)
        if not cid:
            return qs.none()
        if 'company' in fields:
            qs = qs.filter(company_id=cid)
        elif 'order' in fields:
            qs = qs.filter(order__company_id=cid)
        else:
            return qs.none()

        role_name = resolve_user_oms_role(user)
        if role_name == 'Customer Portal User':
            if model is OmsTradeDocument:
                qs = qs.filter(shared_with_customer=True)
            cust = OmsCustomer.objects.filter(company_id=cid, portal_email__iexact=user.email).first()
            if cust:
                if 'customer' in fields:
                    qs = qs.filter(customer=cust)
                elif 'order' in fields:
                    qs = qs.filter(order__customer=cust)
        elif role_name == 'Supplier Portal User':
            if model is OmsTradeDocument:
                qs = qs.filter(shared_with_supplier=True)

    if request is not None:
        branch_id = request.query_params.get('branch')
        if branch_id and 'branch' in fields:
            qs = qs.filter(branch_id=branch_id)
    return qs


class BaseOmsViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsOmsTenantAuthorized]

    def get_queryset(self):
        return _scope_oms_queryset(super().get_queryset(), self.request.user, self.request)

    def perform_create(self, serializer):
        user = self.request.user
        model = self.serializer_class.Meta.model
        fields = {f.name for f in model._meta.get_fields()}
        if 'company' in fields:
            req_c = serializer.validated_data.get('company')
            is_admin = getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False)
            if req_c and not is_admin and req_c.id != getattr(user, 'company_id', None):
                raise DjangoValidationError("Cross-tenant creation denied.")
            serializer.save(company=req_c or user.company)
        else:
            serializer.save()


class OmsLegalEntityViewSet(BaseOmsViewSet):
    queryset = OmsLegalEntity.objects.all()
    serializer_class = OmsLegalEntitySerializer


class OmsBranchViewSet(BaseOmsViewSet):
    queryset = OmsBranch.objects.select_related('legal_entity', 'default_warehouse').all()
    serializer_class = OmsBranchSerializer


class OmsCustomerViewSet(BaseOmsViewSet):
    queryset = OmsCustomer.objects.prefetch_related('addresses').all()
    serializer_class = OmsCustomerSerializer


class OmsSupplierViewSet(BaseOmsViewSet):
    queryset = OmsSupplier.objects.all()
    serializer_class = OmsSupplierSerializer


class OmsProductViewSet(BaseOmsViewSet):
    queryset = OmsProduct.objects.all()
    serializer_class = OmsProductSerializer


class OmsFxRateViewSet(BaseOmsViewSet):
    queryset = OmsFxRate.objects.all()
    serializer_class = OmsFxRateSerializer


class OmsSalesOrderViewSet(BaseOmsViewSet):
    queryset = OmsSalesOrder.objects.select_related('customer', 'legal_entity', 'branch').prefetch_related('lines__product', 'revisions', 'status_history', 'approvals').all()
    serializer_class = OmsSalesOrderSerializer

    @action(detail=False, methods=['post'], url_path='intake')
    def intake(self, request):
        """Multi-channel idempotent order intake (UI / Portal / REST / EDI / CSV / Marketplace)."""
        if not (user_has_oms_permission(request.user, 'Create') or user_has_oms_permission(request.user, 'Submit')):
            return Response({'error': 'Create/Submit permission required.'}, status=status.HTTP_403_FORBIDDEN)

        comp = request.user.company
        le = _scope_oms_queryset(OmsLegalEntity.objects.all(), request.user).filter(id=request.data.get('legal_entity')).first() or _scope_oms_queryset(OmsLegalEntity.objects.all(), request.user).first()
        cust = _scope_oms_queryset(OmsCustomer.objects.all(), request.user).filter(id=request.data.get('customer')).first()
        if not (le and cust):
            return Response({'error': 'Valid legal entity and customer in tenant required.'}, status=status.HTTP_400_BAD_REQUEST)

        lines = []
        for raw in request.data.get('lines', []):
            prod = OmsProduct.objects.filter(id=raw.get('product'), company=comp).first()
            if not prod:
                return Response({'error': f"Product {raw.get('product')} not found in tenant."}, status=status.HTTP_400_BAD_REQUEST)
            lines.append({**raw, 'product': prod})

        order, dup = OmsOrchestrationService.ingest_order_idempotent(comp, le, cust, request.user, {**request.data, 'lines': lines})
        return Response({'deduplicated': dup, 'order': self.get_serializer(order).data}, status=status.HTTP_200_OK if dup else status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='validate-submit')
    def validate_submit(self, request, pk=None):
        order = self.get_object()
        try:
            updated = OmsOrchestrationService.validate_and_submit_order(order, request.user)
            return Response({'status': f'Order validated -> {updated.header_status}', 'order': self.get_serializer(updated).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='release-hold')
    def release_hold(self, request, pk=None):
        hold_type = (request.data.get('hold_type') or 'CREDIT').upper()
        if not (user_has_oms_permission(request.user, 'Approve') or user_has_oms_permission(request.user, 'Release')):
            return Response({'error': 'Approve/Release permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        updated = OmsOrchestrationService.resolve_hold_and_accept(order, hold_type, request.user, request.data.get('reason', 'Approved'))
        return Response({'status': f'{hold_type} hold resolved -> {updated.header_status}', 'order': self.get_serializer(updated).data})

    @action(detail=True, methods=['post'])
    def allocate(self, request, pk=None):
        if not (user_has_oms_permission(request.user, 'Allocate') or user_has_oms_permission(request.user, 'Fulfil')):
            return Response({'error': 'Allocate permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        try:
            updated = OmsOrchestrationService.allocate_order_fefo(order, request.user)
            return Response({'status': f'Allocation complete -> {updated.header_status}', 'order': self.get_serializer(updated).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='request-fulfilment')
    def request_fulfilment(self, request, pk=None):
        if not user_has_oms_permission(request.user, 'Fulfil'):
            return Response({'error': 'Fulfil permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        idemp = request.data.get('idempotency_key') or f"FUL-{order.order_number}-v{order.revision_number}"
        freq, dup = OmsSourceAdapterService.handoff_to_wms_fulfilment(order, idemp)
        frt = OmsSourceAdapterService.handoff_to_freight_and_tms(order)
        if not dup:
            order.header_status = 'FULFILMENT_REQUESTED'
            order.fulfilment_status = 'REQUESTED'
            order.shipment_status = 'BOOKED'
            order.save()
        return Response({'deduplicated': dup, 'fulfilment_request': freq.request_number, 'freight_request': frt.request_number})

    @action(detail=True, methods=['post'])
    def amend(self, request, pk=None):
        if not (user_has_oms_permission(request.user, 'Amend') or user_has_oms_permission(request.user, 'Edit')):
            return Response({'error': 'Amend permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        try:
            updated = OmsOrchestrationService.amend_order(
                order, request.data.get('change_summary', 'Quantity amendment'), request.data.get('line_quantities', {}), request.user
            )
            return Response({'status': f'Order amended (rev {updated.revision_number})', 'order': self.get_serializer(updated).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        if not user_has_oms_permission(request.user, 'Cancel'):
            return Response({'error': 'Cancel permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        try:
            updated = OmsOrchestrationService.cancel_order(order, request.data.get('reason', 'Customer cancellation'), request.user)
            return Response({'status': 'Order cancelled.', 'order': self.get_serializer(updated).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='request-invoice')
    def request_invoice(self, request, pk=None):
        if not (user_has_oms_permission(request.user, 'Invoice') or user_has_oms_permission(request.user, 'Approve')):
            return Response({'error': 'Invoice permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        idemp = request.data.get('idempotency_key') or f"INV-{order.order_number}"
        inv, dup = OmsOrchestrationService.create_invoice_request_idempotent(order, idemp, request.user)
        return Response({'deduplicated': dup, 'invoice': OmsInvoiceRequestSerializer(inv).data})


class OmsOrderApprovalViewSet(BaseOmsViewSet):
    queryset = OmsOrderApproval.objects.select_related('order').all()
    serializer_class = OmsOrderApprovalSerializer


class OmsAtpResultViewSet(BaseOmsViewSet):
    queryset = OmsAtpResult.objects.select_related('order').all()
    serializer_class = OmsAtpResultSerializer


class OmsAllocationViewSet(BaseOmsViewSet):
    queryset = OmsAllocation.objects.select_related('order', 'line__product', 'wms_warehouse').all()
    serializer_class = OmsAllocationSerializer


class OmsBackorderViewSet(BaseOmsViewSet):
    queryset = OmsBackorder.objects.select_related('order', 'line__product').all()
    serializer_class = OmsBackorderSerializer


class OmsFulfilmentRequestViewSet(BaseOmsViewSet):
    queryset = OmsFulfilmentRequest.objects.select_related('order', 'wms_order').all()
    serializer_class = OmsFulfilmentRequestSerializer


class OmsFreightRequestViewSet(BaseOmsViewSet):
    queryset = OmsFreightRequest.objects.select_related('order').all()
    serializer_class = OmsFreightRequestSerializer


class OmsTrackingEventViewSet(BaseOmsViewSet):
    queryset = OmsTrackingEvent.objects.select_related('order').all()
    serializer_class = OmsTrackingEventSerializer


class OmsComplianceHoldViewSet(BaseOmsViewSet):
    queryset = OmsComplianceHold.objects.select_related('order').all()
    serializer_class = OmsComplianceHoldSerializer


class OmsTradeDocumentViewSet(BaseOmsViewSet):
    queryset = OmsTradeDocument.objects.select_related('order').all()
    serializer_class = OmsTradeDocumentSerializer


class OmsReturnAuthorisationViewSet(BaseOmsViewSet):
    queryset = OmsReturnAuthorisation.objects.select_related('order').all()
    serializer_class = OmsReturnAuthorisationSerializer


class OmsExceptionCaseViewSet(BaseOmsViewSet):
    queryset = OmsExceptionCase.objects.select_related('order').all()
    serializer_class = OmsExceptionCaseSerializer


class OmsInvoiceRequestViewSet(BaseOmsViewSet):
    queryset = OmsInvoiceRequest.objects.select_related('order').all()
    serializer_class = OmsInvoiceRequestSerializer


class OmsIntegrationMessageViewSet(BaseOmsViewSet):
    queryset = OmsIntegrationMessage.objects.all()
    serializer_class = OmsIntegrationMessageSerializer

    @action(detail=True, methods=['post'])
    def replay(self, request, pk=None):
        msg = OmsOrchestrationService.process_dlq_or_replay(self.get_object(), 'replay', request.user)
        return Response({'status': 'Replayed.', 'message': self.get_serializer(msg).data})

    @action(detail=True, methods=['post'], url_path='simulate-failure')
    def simulate_failure(self, request, pk=None):
        msg = OmsOrchestrationService.process_dlq_or_replay(self.get_object(), 'simulate_fail', request.user)
        return Response({'status': f'Status -> {msg.status}', 'message': self.get_serializer(msg).data})


class OmsAuditEventViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = OmsAuditEvent.objects.select_related('actor').all()
    serializer_class = OmsAuditEventSerializer
    permission_classes = [permissions.IsAuthenticated, IsOmsTenantAuthorized]

    def get_queryset(self):
        return _scope_oms_queryset(super().get_queryset(), self.request.user, self.request)


class OmsDashboardSummaryView(APIView):
    """11-Role OMS Command Center Reconciled Metrics."""
    permission_classes = [permissions.IsAuthenticated, IsOmsTenantAuthorized]

    def get(self, request):
        user = request.user
        orders = _scope_oms_queryset(OmsSalesOrder.objects.all(), user, request)
        approvals = _scope_oms_queryset(OmsOrderApproval.objects.filter(decision='PENDING'), user, request)
        backorders = _scope_oms_queryset(OmsBackorder.objects.filter(status='AWAITING_SUPPLY'), user, request)
        exceptions = _scope_oms_queryset(OmsExceptionCase.objects.exclude(status='RESOLVED'), user, request)
        invoices = _scope_oms_queryset(OmsInvoiceRequest.objects.all(), user, request)
        rmas = _scope_oms_queryset(OmsReturnAuthorisation.objects.exclude(status='CLOSED'), user, request)

        total_orders = orders.count()
        delivered = orders.filter(header_status__in=['DELIVERED', 'COMPLETED', 'CLOSED']).count()
        return Response({
            'resolved_role': resolve_user_oms_role(user),
            'role_view': request.query_params.get('role_view', 'executive'),
            'kpis': {
                'total_orders': total_orders,
                'order_intake_value_usd': float(orders.aggregate(t=Sum('total_amount_usd'))['t'] or 0),
                'on_hold_orders': orders.filter(header_status='ON_HOLD').count(),
                'pending_approvals': approvals.count(),
                'backorder_lines': backorders.count(),
                'open_exceptions': exceptions.count(),
                'open_rmas': rmas.count(),
                'invoiced_usd': float(invoices.aggregate(t=Sum('amount_usd'))['t'] or 0),
                'otif_pct': round((delivered / total_orders * 100), 1) if total_orders > 0 else 100.0,
            },
            'recent_orders': OmsSalesOrderSerializer(orders[:10], many=True).data,
            'sample_data_notice': 'Contains seeded GlobSuite OMS demo orders; external ERP/EDI/channel webhooks run in simulation mode.',
        })


class OmsRbacMatrixView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsOmsTenantAuthorized]

    def get(self, request):
        role = resolve_user_oms_role(request.user)
        return Response({
            'current_user_email': request.user.email,
            'resolved_role': role,
            'current_permissions': sorted(list(OMS_ROLE_PERMISSIONS.get(role, set()))),
            'actions_catalog': OMS_PERMISSION_ACTIONS,
            'roles_matrix': [
                {'role': r_name, 'permissions': sorted(list(perms))}
                for r_name, perms in OMS_ROLE_PERMISSIONS.items()
            ],
        })

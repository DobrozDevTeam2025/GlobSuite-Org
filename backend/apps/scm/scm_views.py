import uuid
from decimal import Decimal
from django.db.models import Sum
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.dateparse import parse_date
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .scm_models import (
    ScmBusinessUnit, ScmPlant, ScmSupplier, ScmCustomer, ScmProductSku,
    ScmSopCycle, ScmForecast, ScmSupplyPlan, ScmScenario,
    ScmRequisition, ScmRfq, ScmBid, ScmSourcingAward, ScmContract, ScmPurchaseOrder,
    ScmSupplierScorecard, ScmRiskAssessment, ScmInventoryPolicy, ScmReplenishment,
    ScmProductionRef, ScmCustomerOrder, ScmAtpResult, ScmShipmentRef,
    ScmQualityResult, ScmTradeComplianceRef, ScmLandedCost, ScmInvoiceReference,
    ScmEmissionsRecord, ScmIntegrationEvent, ScmAuditLog,
)
from .scm_serializers import (
    ScmBusinessUnitSerializer, ScmPlantSerializer, ScmSupplierSerializer, ScmCustomerSerializer,
    ScmProductSkuSerializer, ScmSopCycleSerializer, ScmForecastSerializer, ScmSupplyPlanSerializer,
    ScmScenarioSerializer, ScmRequisitionSerializer, ScmRfqSerializer, ScmBidSerializer,
    ScmSourcingAwardSerializer, ScmContractSerializer, ScmPurchaseOrderSerializer,
    ScmSupplierScorecardSerializer, ScmRiskAssessmentSerializer, ScmInventoryPolicySerializer,
    ScmReplenishmentSerializer, ScmProductionRefSerializer, ScmCustomerOrderSerializer,
    ScmAtpResultSerializer, ScmShipmentRefSerializer, ScmQualityResultSerializer,
    ScmTradeComplianceRefSerializer, ScmLandedCostSerializer, ScmInvoiceReferenceSerializer,
    ScmEmissionsRecordSerializer, ScmIntegrationEventSerializer, ScmAuditLogSerializer,
)
from .scm_permissions import (
    IsScmTenantAuthorized, SCM_PERMISSION_ACTIONS, SCM_ROLE_PERMISSIONS,
    resolve_user_scm_role, user_has_scm_permission,
)
from .scm_adapters import ScmSourceAdapterService
from .scm_services import ScmPlanningProcurementService


def _scope_scm_queryset(qs, user, request=None):
    model = qs.model
    is_admin = getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False)
    field_names = {f.name for f in model._meta.get_fields()}

    if not is_admin:
        cid = getattr(user, 'company_id', None)
        if not cid:
            return qs.none()
        if 'company' in field_names:
            qs = qs.filter(company_id=cid)
        elif 'rfq' in field_names:
            qs = qs.filter(rfq__company_id=cid)
        else:
            return qs.none()

        role_name = resolve_user_scm_role(user)
        if role_name == 'Supplier/Vendor User' and 'supplier' in field_names:
            sup = ScmSupplier.objects.filter(company_id=cid, portal_email__iexact=user.email).first()
            if sup:
                qs = qs.filter(supplier=sup)
        elif role_name == 'Customer/Distributor' and 'customer' in field_names:
            cust = ScmCustomer.objects.filter(company_id=cid, portal_email__iexact=user.email).first()
            if cust:
                qs = qs.filter(customer=cust)

    if request is not None:
        plant_id = request.query_params.get('plant')
        if plant_id and 'plant' in field_names:
            qs = qs.filter(plant_id=plant_id)
    return qs


class BaseScmViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsScmTenantAuthorized]

    def get_queryset(self):
        return _scope_scm_queryset(super().get_queryset(), self.request.user, self.request)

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


class ScmBusinessUnitViewSet(BaseScmViewSet):
    queryset = ScmBusinessUnit.objects.all()
    serializer_class = ScmBusinessUnitSerializer


class ScmPlantViewSet(BaseScmViewSet):
    queryset = ScmPlant.objects.select_related('linked_wms_warehouse').all()
    serializer_class = ScmPlantSerializer


class ScmSupplierViewSet(BaseScmViewSet):
    queryset = ScmSupplier.objects.prefetch_related('sites').all()
    serializer_class = ScmSupplierSerializer


class ScmCustomerViewSet(BaseScmViewSet):
    queryset = ScmCustomer.objects.all()
    serializer_class = ScmCustomerSerializer


class ScmProductSkuViewSet(BaseScmViewSet):
    queryset = ScmProductSku.objects.select_related('preferred_supplier').all()
    serializer_class = ScmProductSkuSerializer


class ScmSopCycleViewSet(BaseScmViewSet):
    queryset = ScmSopCycle.objects.all()
    serializer_class = ScmSopCycleSerializer

    @action(detail=True, methods=['post'])
    def publish(self, request, pk=None):
        if not user_has_scm_permission(request.user, 'Approve'):
            return Response({'error': 'Approve permission required for S&OP publication.'}, status=status.HTTP_403_FORBIDDEN)
        cycle = self.get_object()
        cycle.status = 'PUBLISHED'
        cycle.published_by = request.user
        cycle.save()
        ScmForecast.objects.filter(sop_cycle=cycle).update(is_locked=True)
        ScmPlanningProcurementService.audit(cycle.company, request.user, 'PUBLISH_SOP', 'ScmSopCycle', cycle.cycle_code, 'EXECUTIVE_CONSENSUS', 'PUBLISHED')
        return Response({'status': 'S&OP cycle approved & published.'})


class ScmForecastViewSet(BaseScmViewSet):
    queryset = ScmForecast.objects.select_related('sku').prefetch_related('versions').all()
    serializer_class = ScmForecastSerializer

    @action(detail=True, methods=['post'])
    def override(self, request, pk=None):
        if not (user_has_scm_permission(request.user, 'Edit') or user_has_scm_permission(request.user, 'Approve')):
            return Response({'error': 'Edit/Approve permission required for forecast override.'}, status=status.HTTP_403_FORBIDDEN)
        fc = self.get_object()
        try:
            updated = ScmPlanningProcurementService.override_forecast(
                fc, request.data.get('consensus_qty', fc.consensus_qty), request.data.get('reason', ''), request.user
            )
            return Response({'status': f'Forecast updated to v{updated.current_version}.', 'forecast': self.get_serializer(updated).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class ScmScenarioViewSet(BaseScmViewSet):
    queryset = ScmScenario.objects.all()
    serializer_class = ScmScenarioSerializer


class ScmSupplyPlanViewSet(BaseScmViewSet):
    queryset = ScmSupplyPlan.objects.select_related('sku', 'plant').all()
    serializer_class = ScmSupplyPlanSerializer

    @action(detail=False, methods=['post'], url_path='run-netting')
    def run_netting(self, request):
        if not (user_has_scm_permission(request.user, 'Create') or user_has_scm_permission(request.user, 'Allocate')):
            return Response({'error': 'Planning permission required.'}, status=status.HTTP_403_FORBIDDEN)
        plant = _scope_scm_queryset(ScmPlant.objects.all(), request.user).filter(id=request.data.get('plant')).first()
        sku = _scope_scm_queryset(ScmProductSku.objects.all(), request.user).filter(id=request.data.get('sku')).first()
        if not (plant and sku):
            return Response({'error': 'Valid plant & SKU in tenant required.'}, status=status.HTTP_400_BAD_REQUEST)
        plan = ScmPlanningProcurementService.run_supply_netting(
            company=plant.company, plant=plant, sku=sku,
            gross_demand_qty=int(request.data.get('gross_demand_qty', 200)), actor=request.user
        )
        return Response(self.get_serializer(plan).data, status=status.HTTP_201_CREATED)


class ScmRequisitionViewSet(BaseScmViewSet):
    queryset = ScmRequisition.objects.select_related('sku', 'plant').all()
    serializer_class = ScmRequisitionSerializer

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        if not user_has_scm_permission(request.user, 'Approve'):
            return Response({'error': 'Approve permission required for budget requisition.'}, status=status.HTTP_403_FORBIDDEN)
        req = self.get_object()
        updated = ScmPlanningProcurementService.approve_requisition(req, request.user)
        return Response({'status': 'Requisition approved.', 'requisition': self.get_serializer(updated).data})


class ScmRfqViewSet(BaseScmViewSet):
    queryset = ScmRfq.objects.select_related('sku').prefetch_related('bids__supplier').all()
    serializer_class = ScmRfqSerializer

    @action(detail=True, methods=['post'], url_path='submit-bid')
    def submit_bid(self, request, pk=None):
        rfq = self.get_object()
        sup = _scope_scm_queryset(ScmSupplier.objects.all(), request.user).filter(id=request.data.get('supplier')).first()
        if not sup:
            return Response({'error': 'Supplier not found in tenant.'}, status=status.HTTP_400_BAD_REQUEST)
        bid = ScmBid.objects.create(
            rfq=rfq, supplier=sup,
            unit_price=Decimal(str(request.data.get('unit_price', '40.00'))),
            currency=request.data.get('currency', 'USD'),
            lead_time_days=int(request.data.get('lead_time_days', 14)),
        )
        return Response(ScmBidSerializer(bid).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def award(self, request, pk=None):
        if not user_has_scm_permission(request.user, 'Approve'):
            return Response({'error': 'Approve permission required for sourcing award.'}, status=status.HTTP_403_FORBIDDEN)
        rfq = self.get_object()
        bid = ScmBid.objects.filter(id=request.data.get('bid_id'), rfq=rfq).first()
        if not bid:
            return Response({'error': 'Valid bid required for RFQ award.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            awd = ScmPlanningProcurementService.award_rfq(rfq, bid, request.user)
            return Response(ScmSourcingAwardSerializer(awd).data)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class ScmContractViewSet(BaseScmViewSet):
    queryset = ScmContract.objects.select_related('supplier').all()
    serializer_class = ScmContractSerializer


class ScmPurchaseOrderViewSet(BaseScmViewSet):
    queryset = ScmPurchaseOrder.objects.select_related('supplier', 'plant', 'requisition', 'sourcing_award').prefetch_related('lines__sku').all()
    serializer_class = ScmPurchaseOrderSerializer

    @action(detail=True, methods=['post'])
    def release(self, request, pk=None):
        if not user_has_scm_permission(request.user, 'Release'):
            return Response({'error': 'Release permission required to release PO.'}, status=status.HTTP_403_FORBIDDEN)
        po = self.get_object()
        try:
            updated = ScmPlanningProcurementService.release_purchase_order(po, request.user)
            return Response({'status': 'PO released to supplier.', 'po': self.get_serializer(updated).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='supplier-asn')
    def supplier_asn(self, request, pk=None):
        if not (user_has_scm_permission(request.user, 'Confirm') or user_has_scm_permission(request.user, 'Create')):
            return Response({'error': 'Confirm permission required for ASN.'}, status=status.HTTP_403_FORBIDDEN)
        po = self.get_object()
        idemp = request.data.get('idempotency_key') or f"ASN-{po.po_number}-{uuid.uuid4().hex[:6]}"
        promised = parse_date(request.data['promised_date']) if request.data.get('promised_date') else None
        try:
            updated, wms_asn, dup = ScmPlanningProcurementService.supplier_submit_asn(
                po, idemp, request.data.get('asn_reference', ''), promised, request.user
            )
            return Response({'deduplicated': dup, 'wms_asn_number': wms_asn.asn_number if wms_asn else None, 'po': self.get_serializer(updated).data})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], url_path='landed-cost-erp')
    def landed_cost_erp(self, request, pk=None):
        if not (user_has_scm_permission(request.user, 'Approve') or user_has_scm_permission(request.user, 'Edit')):
            return Response({'error': 'Finance permission required.'}, status=status.HTTP_403_FORBIDDEN)
        po = self.get_object()
        lc, inv = ScmPlanningProcurementService.post_landed_cost_and_erp_invoice(
            po,
            request.data.get('material_cost', po.total_amount),
            request.data.get('freight_cost', '450.00'),
            request.data.get('duty_cost', '120.00'),
            request.data.get('insurance_cost', '35.00'),
            request.data.get('currency', po.currency),
            request.data.get('fx_rate', po.fx_rate_to_usd),
            request.user,
        )
        return Response({'landed_cost': ScmLandedCostSerializer(lc).data, 'erp_invoice': ScmInvoiceReferenceSerializer(inv).data})


class ScmSupplierScorecardViewSet(BaseScmViewSet):
    queryset = ScmSupplierScorecard.objects.select_related('supplier').all()
    serializer_class = ScmSupplierScorecardSerializer


class ScmRiskAssessmentViewSet(BaseScmViewSet):
    queryset = ScmRiskAssessment.objects.select_related('supplier').all()
    serializer_class = ScmRiskAssessmentSerializer


class ScmInventoryPolicyViewSet(BaseScmViewSet):
    queryset = ScmInventoryPolicy.objects.select_related('plant', 'sku').all()
    serializer_class = ScmInventoryPolicySerializer


class ScmReplenishmentViewSet(BaseScmViewSet):
    queryset = ScmReplenishment.objects.select_related('plant', 'sku').all()
    serializer_class = ScmReplenishmentSerializer


class ScmProductionRefViewSet(BaseScmViewSet):
    queryset = ScmProductionRef.objects.select_related('plant', 'sku').all()
    serializer_class = ScmProductionRefSerializer


class ScmCustomerOrderViewSet(BaseScmViewSet):
    queryset = ScmCustomerOrder.objects.select_related('customer', 'plant', 'sku').all()
    serializer_class = ScmCustomerOrderSerializer

    @action(detail=True, methods=['post'], url_path='check-atp')
    def check_atp(self, request, pk=None):
        if not (user_has_scm_permission(request.user, 'Allocate') or user_has_scm_permission(request.user, 'Confirm')):
            return Response({'error': 'Allocate/Confirm permission required.'}, status=status.HTTP_403_FORBIDDEN)
        order = self.get_object()
        atp, updated = ScmPlanningProcurementService.check_atp_and_allocate_order(order, request.user)
        return Response({'atp': ScmAtpResultSerializer(atp).data, 'order': self.get_serializer(updated).data})


class ScmShipmentRefViewSet(BaseScmViewSet):
    queryset = ScmShipmentRef.objects.all()
    serializer_class = ScmShipmentRefSerializer


class ScmQualityResultViewSet(BaseScmViewSet):
    queryset = ScmQualityResult.objects.select_related('supplier', 'sku').all()
    serializer_class = ScmQualityResultSerializer


class ScmTradeComplianceRefViewSet(BaseScmViewSet):
    queryset = ScmTradeComplianceRef.objects.all()
    serializer_class = ScmTradeComplianceRefSerializer

    @action(detail=True, methods=['post'])
    def release(self, request, pk=None):
        if not user_has_scm_permission(request.user, 'Release'):
            return Response({'error': 'Trade compliance Release permission required.'}, status=status.HTTP_403_FORBIDDEN)
        ref = self.get_object()
        ref.hold_active = False
        ref.sanctions_screening = 'CLEARED'
        ref.save()
        ScmPlanningProcurementService.audit(ref.company, request.user, 'RELEASE_TRADE_COMPLIANCE', 'ScmTradeComplianceRef', ref.id, 'HOLD', 'CLEARED')
        return Response({'status': 'Trade compliance hold cleared.', 'record': self.get_serializer(ref).data})


class ScmLandedCostViewSet(BaseScmViewSet):
    queryset = ScmLandedCost.objects.select_related('purchase_order').all()
    serializer_class = ScmLandedCostSerializer


class ScmInvoiceReferenceViewSet(BaseScmViewSet):
    queryset = ScmInvoiceReference.objects.select_related('purchase_order').all()
    serializer_class = ScmInvoiceReferenceSerializer


class ScmEmissionsRecordViewSet(BaseScmViewSet):
    queryset = ScmEmissionsRecord.objects.select_related('supplier').all()
    serializer_class = ScmEmissionsRecordSerializer


class ScmIntegrationEventViewSet(BaseScmViewSet):
    queryset = ScmIntegrationEvent.objects.all()
    serializer_class = ScmIntegrationEventSerializer

    @action(detail=True, methods=['post'])
    def replay(self, request, pk=None):
        if not (user_has_scm_permission(request.user, 'Confirm') or user_has_scm_permission(request.user, 'Manage')):
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        evt = ScmPlanningProcurementService.process_dlq_replay(self.get_object(), 'replay', request.user)
        return Response({'status': 'Event replayed.', 'event': self.get_serializer(evt).data})

    @action(detail=True, methods=['post'], url_path='simulate-failure')
    def simulate_failure(self, request, pk=None):
        if not (user_has_scm_permission(request.user, 'Confirm') or user_has_scm_permission(request.user, 'Manage')):
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        evt = ScmPlanningProcurementService.process_dlq_replay(self.get_object(), 'simulate_fail', request.user)
        return Response({'status': f'Event transitioned to {evt.status}.', 'event': self.get_serializer(evt).data})


class ScmAuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ScmAuditLog.objects.select_related('actor').all()
    serializer_class = ScmAuditLogSerializer
    permission_classes = [permissions.IsAuthenticated, IsScmTenantAuthorized]

    def get_queryset(self):
        return _scope_scm_queryset(super().get_queryset(), self.request.user, self.request)


class ScmDashboardSummaryView(APIView):
    """11-Role Reconciled SCM Executive & Planning Command View."""
    permission_classes = [permissions.IsAuthenticated, IsScmTenantAuthorized]

    def get(self, request):
        user = request.user
        role_view = request.query_params.get('role_view', 'executive').lower()
        skus = _scope_scm_queryset(ScmProductSku.objects.all(), user, request)
        forecasts = _scope_scm_queryset(ScmForecast.objects.all(), user, request)
        sup_plans = _scope_scm_queryset(ScmSupplyPlan.objects.all(), user, request)
        pos = _scope_scm_queryset(ScmPurchaseOrder.objects.all(), user, request)
        cust_orders = _scope_scm_queryset(ScmCustomerOrder.objects.all(), user, request)
        risks = _scope_scm_queryset(ScmRiskAssessment.objects.all(), user, request)
        landed = _scope_scm_queryset(ScmLandedCost.objects.all(), user, request)
        co2 = _scope_scm_queryset(ScmEmissionsRecord.objects.all(), user, request)

        wms_stock_total = 0
        for s in skus[:25]:
            wms_stock_total += int(ScmSourceAdapterService.get_wms_usable_stock(s.company, s.sku_code)['usable_available_qty'])

        demand_total = float(forecasts.aggregate(t=Sum('consensus_qty'))['t'] or 0)
        supply_total = float(sup_plans.aggregate(t=Sum('recommended_order_qty'))['t'] or 0) + wms_stock_total

        return Response({
            'resolved_role': resolve_user_scm_role(user),
            'role_view': role_view,
            'kpis': {
                'total_skus': skus.count(),
                'consensus_demand_units': demand_total,
                'usable_wms_stock_units': wms_stock_total,
                'planned_supply_units': supply_total,
                'open_purchase_orders': pos.exclude(status__in=['RECEIVED', 'CANCELLED']).count(),
                'customer_orders_count': cust_orders.count(),
                'shortage_alerts': sup_plans.filter(is_shortage_flagged=True).count(),
                'active_risks': risks.filter(status='ACTIVE_MONITORING').count(),
                'total_landed_spend_usd': float(landed.aggregate(t=Sum('total_landed_usd'))['t'] or 0),
                'estimated_scope3_co2e_kg': float(co2.aggregate(t=Sum('estimated_co2e_kg'))['t'] or 0),
            },
            'recent_pos': ScmPurchaseOrderSerializer(pos[:8], many=True).data,
            'recent_customer_orders': ScmCustomerOrderSerializer(cust_orders[:8], many=True).data,
            'sample_data_notice': 'Demo SCM evaluation data active; ERP/MES/EDI connectors run in simulation mode.',
        })


class ScmRbacMatrixView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsScmTenantAuthorized]

    def get(self, request):
        role = resolve_user_scm_role(request.user)
        return Response({
            'current_user_email': request.user.email,
            'resolved_role': role,
            'current_permissions': sorted(list(SCM_ROLE_PERMISSIONS.get(role, set()))),
            'actions_catalog': SCM_PERMISSION_ACTIONS,
            'roles_matrix': [
                {'role': r_name, 'permissions': sorted(list(perms))}
                for r_name, perms in SCM_ROLE_PERMISSIONS.items()
            ],
        })

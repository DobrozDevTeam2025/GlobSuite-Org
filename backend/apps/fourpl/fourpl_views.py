from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import action
from django.db.models import Count, Sum, Avg, Q
from django.utils import timezone
import decimal

from .fourpl_permissions import ScopedFourplPermission
from .fourpl_models import (
    FourplPartner,
    FourplShipment,
    FourplCargoItem,
    FourplOrchestrationPlan,
    FourplShipmentLeg,
    FourplProviderAllocation,
    FourplControlTowerEvent,
    FourplProviderScorecard,
    FourplProcurementRfq,
    FourplProcurementBid,
    FourplMilestone,
    FourplException,
    FourplCustomsCase,
    FourplDocument,
    FourplWarehouseOrder,
    FourplInventorySnapshot,
    FourplTransportOrder,
    FourplDeliveryPod,
    FourplInvoice,
    FourplCostSettlement,
    FourplClaim,
    FourplServiceTicket,
)
from .fourpl_serializers import (
    FourplPartnerSerializer,
    FourplShipmentSerializer,
    FourplCargoItemSerializer,
    FourplOrchestrationPlanSerializer,
    FourplShipmentLegSerializer,
    FourplProviderAllocationSerializer,
    FourplControlTowerEventSerializer,
    FourplProviderScorecardSerializer,
    FourplProcurementRfqSerializer,
    FourplProcurementBidSerializer,
    FourplMilestoneSerializer,
    FourplExceptionSerializer,
    FourplCustomsCaseSerializer,
    FourplDocumentSerializer,
    FourplWarehouseOrderSerializer,
    FourplInventorySnapshotSerializer,
    FourplTransportOrderSerializer,
    FourplDeliveryPodSerializer,
    FourplInvoiceSerializer,
    FourplCostSettlementSerializer,
    FourplClaimSerializer,
    FourplServiceTicketSerializer,
)
from .fourpl_services import FourplOrchestrationService


class FourplBaseScopedViewSet(viewsets.ModelViewSet):
    """Enforces strict tenant company isolation across 3PL/4PL querysets and mutations."""
    permission_classes = [permissions.IsAuthenticated, ScopedFourplPermission]
    fourpl_scope_field = 'company_id'

    def get_queryset(self):
        qs = super().get_queryset()
        user = getattr(self.request, 'user', None)
        if not user or not user.is_authenticated:
            return qs.none()
        if getattr(user, 'is_platform_admin', False) or user.is_superuser:
            return qs
        cid = getattr(user, 'company_id', None)
        if not cid:
            return qs.none()
        if self.fourpl_scope_field == 'global':
            return qs
        return qs.filter(**{self.fourpl_scope_field: cid})


class FourplPartnerViewSet(FourplBaseScopedViewSet):
    queryset = FourplPartner.objects.all().order_by('company_name')
    serializer_class = FourplPartnerSerializer
    search_fields = ['company_name', 'partner_code', 'partner_type', 'country', 'city']
    filterset_fields = ['partner_type', 'is_active', 'country']

    def perform_create(self, serializer):
        if not getattr(self.request.user, 'is_platform_admin', False):
            serializer.save(company=self.request.user.company)
        else:
            serializer.save()


class FourplShipmentViewSet(FourplBaseScopedViewSet):
    queryset = FourplShipment.objects.all().order_by('-created_at')
    serializer_class = FourplShipmentSerializer
    search_fields = ['shipment_number', 'origin_location', 'destination_location', 'commodity_summary']
    filterset_fields = ['service_type', 'mode', 'status', 'is_at_risk', 'incoterms']

    def perform_create(self, serializer):
        if not getattr(self.request.user, 'is_platform_admin', False):
            serializer.save(company=self.request.user.company)
        else:
            serializer.save()

    @action(detail=True, methods=['post'], url_path='reroute')
    def reroute(self, request, pk=None):
        shipment = self.get_object()
        strategy = request.data.get('strategy', 'FASTEST_TRANSIT')
        options = FourplOrchestrationService.evaluate_routing_options(shipment.id, strategy)
        return Response({'status': 'SUCCESS', 'message': f'Rerouting evaluated with {strategy}', 'data': options})


class FourplCargoItemViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplCargoItem.objects.all()
    serializer_class = FourplCargoItemSerializer
    filterset_fields = ['shipment']


class FourplOrchestrationPlanViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplOrchestrationPlan.objects.all().order_by('-created_at')
    serializer_class = FourplOrchestrationPlanSerializer
    filterset_fields = ['shipment', 'strategy', 'status']


class FourplShipmentLegViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplShipmentLeg.objects.all().order_by('shipment', 'leg_sequence')
    serializer_class = FourplShipmentLegSerializer
    filterset_fields = ['shipment', 'leg_type', 'handover_status', 'assigned_provider']


class FourplProviderAllocationViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'leg__shipment__company_id'
    queryset = FourplProviderAllocation.objects.all().order_by('-created_at')
    serializer_class = FourplProviderAllocationSerializer
    filterset_fields = ['leg', 'candidate_provider', 'is_selected']


class FourplControlTowerEventViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplControlTowerEvent.objects.all().order_by('-recorded_at')
    serializer_class = FourplControlTowerEventSerializer
    search_fields = ['shipment__shipment_number', 'event_title', 'location']
    filterset_fields = ['shipment', 'event_type', 'severity', 'is_delay_risk', 'is_resolved']


class FourplProviderScorecardViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'provider__company_id'
    queryset = FourplProviderScorecard.objects.all().order_by('-sla_compliance_score')
    serializer_class = FourplProviderScorecardSerializer
    search_fields = ['provider__company_name', 'evaluation_period']
    filterset_fields = ['provider', 'carbon_rating', 'overall_grade']


class FourplProcurementRfqViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'global'
    queryset = FourplProcurementRfq.objects.all().order_by('-created_at')
    serializer_class = FourplProcurementRfqSerializer
    filterset_fields = ['status', 'transport_mode']


class FourplProcurementBidViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'provider__company_id'
    queryset = FourplProcurementBid.objects.all().order_by('bid_unit_rate_usd')
    serializer_class = FourplProcurementBidSerializer
    filterset_fields = ['rfq', 'provider', 'is_awarded']


class FourplMilestoneViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplMilestone.objects.all().order_by('shipment', 'planned_at')
    serializer_class = FourplMilestoneSerializer
    filterset_fields = ['shipment', 'is_completed']


class FourplExceptionViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplException.objects.all().order_by('-created_at')
    serializer_class = FourplExceptionSerializer
    filterset_fields = ['shipment', 'severity', 'is_resolved']


class FourplCustomsCaseViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplCustomsCase.objects.all().order_by('-created_at')
    serializer_class = FourplCustomsCaseSerializer
    filterset_fields = ['shipment', 'clearance_status', 'broker']


class FourplDocumentViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplDocument.objects.all().order_by('-created_at')
    serializer_class = FourplDocumentSerializer
    filterset_fields = ['shipment', 'document_type', 'status']


class FourplWarehouseOrderViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplWarehouseOrder.objects.all().order_by('-created_at')
    serializer_class = FourplWarehouseOrderSerializer
    filterset_fields = ['warehouse_partner', 'order_type', 'status']


class FourplInventorySnapshotViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'warehouse_partner__company_id'
    queryset = FourplInventorySnapshot.objects.all().order_by('sku_code')
    serializer_class = FourplInventorySnapshotSerializer
    filterset_fields = ['warehouse_partner', 'owner_client', 'sku_code']


class FourplTransportOrderViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'leg__shipment__company_id'
    queryset = FourplTransportOrder.objects.all().order_by('-created_at')
    serializer_class = FourplTransportOrderSerializer
    filterset_fields = ['transporter', 'dispatch_status']


class FourplDeliveryPodViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplDeliveryPod.objects.all().order_by('-delivered_at')
    serializer_class = FourplDeliveryPodSerializer
    filterset_fields = ['shipment', 'delivery_status']


class FourplInvoiceViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplInvoice.objects.all().order_by('-invoice_date')
    serializer_class = FourplInvoiceSerializer
    filterset_fields = ['invoice_type', 'payment_status', 'partner']


class FourplCostSettlementViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplCostSettlement.objects.all().order_by('-created_at')
    serializer_class = FourplCostSettlementSerializer
    filterset_fields = ['shipment', 'settlement_status']


class FourplClaimViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplClaim.objects.all().order_by('-created_at')
    serializer_class = FourplClaimSerializer
    filterset_fields = ['claim_type', 'status', 'shipment']


class FourplServiceTicketViewSet(FourplBaseScopedViewSet):
    fourpl_scope_field = 'shipment__company_id'
    queryset = FourplServiceTicket.objects.all().order_by('-created_at')
    serializer_class = FourplServiceTicketSerializer
    filterset_fields = ['customer', 'priority', 'status']


class FourplExecutiveMetricsView(APIView):
    """
    Returns real-time aggregated metrics across 3PL execution and 4PL orchestration network.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        is_pa = getattr(user, 'is_platform_admin', False) or user.is_superuser
        cid = getattr(user, 'company_id', None)
        if not is_pa and not cid:
            return Response({'overview': {}, 'financials': {}, 'recent_control_tower_events': [], 'top_scorecards': []})

        shp_qs = FourplShipment.objects.all() if is_pa else FourplShipment.objects.filter(company_id=cid)
        partner_qs = FourplPartner.objects.all() if is_pa else FourplPartner.objects.filter(company_id=cid)
        scorecard_qs = FourplProviderScorecard.objects.all() if is_pa else FourplProviderScorecard.objects.filter(provider__company_id=cid)
        settle_qs = FourplCostSettlement.objects.all() if is_pa else FourplCostSettlement.objects.filter(shipment__company_id=cid)
        exc_qs = FourplException.objects.all() if is_pa else FourplException.objects.filter(shipment__company_id=cid)
        claim_qs = FourplClaim.objects.all() if is_pa else FourplClaim.objects.filter(shipment__company_id=cid)
        evt_qs = FourplControlTowerEvent.objects.all() if is_pa else FourplControlTowerEvent.objects.filter(shipment__company_id=cid)

        total_shipments = shp_qs.count()
        fourpl_orchestrated = shp_qs.filter(service_type='4PL_ORCHESTRATION').count()
        threepl_execution = shp_qs.filter(service_type='3PL_EXECUTION').count()

        in_transit = shp_qs.filter(status__in=['IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DESTINATION_HANDLING']).count()
        delivered = shp_qs.filter(status__in=['DELIVERED', 'FINANCIALLY_CLOSED']).count()
        at_risk = shp_qs.filter(is_at_risk=True).count()

        active_partners = partner_qs.filter(is_active=True).count()
        avg_scorecard = scorecard_qs.aggregate(avg=Avg('sla_compliance_score'))['avg'] or 0.0

        financials = settle_qs.aggregate(
            total_savings=Sum('procurement_savings_usd'),
            fourpl_fees=Sum('fourpl_management_fee_usd'),
            gainshare=Sum('fourpl_gainshare_usd'),
            benchmark_spend=Sum('budgeted_cost_usd'),
            actual_spend=Sum('actual_provider_cost_usd'),
            client_billed=Sum('total_client_billed_usd'),
            net_margin=Sum('net_4pl_margin_usd'),
        )

        open_exceptions = exc_qs.filter(is_resolved=False).count()
        open_rfqs = FourplProcurementRfq.objects.filter(status='ACTIVE').count()
        active_claims = claim_qs.filter(status__in=['SUBMITTED', 'UNDER_REVIEW', 'INVESTIGATING']).count()

        return Response({
            'overview': {
                'total_shipments': total_shipments,
                'fourpl_orchestrated': fourpl_orchestrated,
                'threepl_execution': threepl_execution,
                'in_transit': in_transit,
                'delivered': delivered,
                'at_risk': at_risk,
                'active_partners': active_partners,
                'average_sla_score': float(avg_scorecard),
                'open_exceptions': open_exceptions,
                'open_rfqs': open_rfqs,
                'active_claims': active_claims,
            },
            'financials': {
                'benchmark_spend': float(financials['benchmark_spend'] or 0),
                'actual_3pl_spend': float(financials['actual_spend'] or 0),
                'procurement_savings': float(financials['total_savings'] or 0),
                'fourpl_management_fee': float(financials['fourpl_fees'] or 0),
                'fourpl_gainshare': float(financials['gainshare'] or 0),
                'total_client_billed': float(financials['client_billed'] or 0),
                'net_4pl_margin': float(financials['net_margin'] or 0),
            },
            'recent_control_tower_events': FourplControlTowerEventSerializer(
                evt_qs.order_by('-recorded_at')[:8],
                many=True
            ).data,
            'top_scorecards': FourplProviderScorecardSerializer(
                scorecard_qs.order_by('-sla_compliance_score')[:6],
                many=True
            ).data,
        })

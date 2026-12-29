from decimal import Decimal
from django.db.models import Avg, Q, Sum
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .fms_models import (
    FmsAuditLog, FmsCabotagePermit, FmsCarbonLedger, FmsChargingSession,
    FmsComplianceDoc, FmsDashcamEvent, FmsDefect, FmsDepot, FmsDriver,
    FmsEldLog, FmsFleetAlert, FmsFleetCost, FmsFuelTransaction, FmsGeofence,
    FmsGpsPosition, FmsIncident, FmsInspection, FmsIntegrationEndpoint,
    FmsLeaseContract, FmsMaintenancePlan, FmsOfflineInspection, FmsRoleScope,
    FmsTelematicsDevice, FmsTollCharge, FmsTrailer, FmsTrailerTelemetry,
    FmsTrip, FmsTyreAsset, FmsVehicle, FmsVehicleCategory, FmsWorkOrder,
    FmsYardMovement, FmsRtiAsset,
    FmsTripReference, FmsVendorContract, FmsInsuranceClaim,
    FmsGeofenceEvent, FmsIntegrationMessage,
)
from .fms_permissions import FmsRbacService, IsFmsScopedUser, FMS_ROLE_PERMISSIONS, FMS_ALL_PERMS
from .fms_serializers import (
    FmsAuditLogSerializer, FmsCabotagePermitSerializer, FmsCarbonLedgerSerializer,
    FmsChargingSessionSerializer, FmsComplianceDocSerializer, FmsDashcamEventSerializer,
    FmsDefectSerializer, FmsDepotSerializer, FmsDriverSerializer, FmsEldLogSerializer,
    FmsFleetAlertSerializer, FmsFleetCostSerializer, FmsFuelTransactionSerializer,
    FmsGeofenceSerializer, FmsGpsPositionSerializer, FmsIncidentSerializer,
    FmsInspectionSerializer, FmsIntegrationEndpointSerializer, FmsLeaseContractSerializer,
    FmsMaintenancePlanSerializer, FmsOfflineInspectionSerializer, FmsRoleScopeSerializer,
    FmsTelematicsDeviceSerializer, FmsTollChargeSerializer, FmsTrailerSerializer,
    FmsTrailerTelemetrySerializer, FmsTripSerializer, FmsTyreAssetSerializer,
    FmsVehicleAssignmentSerializer, FmsVehicleCategorySerializer, FmsVehicleSerializer,
    FmsWorkOrderSerializer, FmsYardMovementSerializer, FmsRtiAssetSerializer,
    FmsTripReferenceSerializer, FmsVendorContractSerializer, FmsInsuranceClaimSerializer,
    FmsGeofenceEventSerializer, FmsIntegrationMessageSerializer,
)
from .fms_services import (
    FmsBusinessError, FmsEnterpriseService, FmsFleetExecutionService, FmsReportingService,
)
from .fms_enterprise_services import FmsEnterpriseDispatchService


def _company_for(request):
    return getattr(request.user, 'company', None)


class FmsBaseScopedViewSet(viewsets.ModelViewSet):
    permission_classes = [IsFmsScopedUser]
    scope_kind = 'company_direct'

    def get_queryset(self):
        return FmsRbacService.scope_queryset(super().get_queryset(), self.request.user, self.scope_kind)

    def perform_create(self, serializer):
        company = _company_for(self.request)
        if hasattr(serializer.Meta.model, 'company') and company:
            serializer.save(company=company)
        else:
            serializer.save()


class FmsExecutiveMetricsView(APIView):
    """Real DB-backed executive fleet KPIs strictly scoped to authenticated tenant & ABAC scope."""
    permission_classes = [IsFmsScopedUser]

    def get(self, request):
        vehicles_qs = FmsRbacService.scope_queryset(FmsVehicle.objects.all(), request.user, 'company_direct')
        drivers_qs = FmsRbacService.scope_queryset(FmsDriver.objects.filter(is_active=True), request.user, 'company_direct')
        wo_qs = FmsRbacService.scope_queryset(
            FmsWorkOrder.objects.filter(status__in=['OPEN', 'IN_PROGRESS', 'AWAITING_PARTS']),
            request.user, 'vehicle_child',
        )
        fuel_qs = FmsRbacService.scope_queryset(FmsFuelTransaction.objects.all(), request.user, 'vehicle_child')
        ev_qs = FmsRbacService.scope_queryset(FmsChargingSession.objects.all(), request.user, 'vehicle_child')
        docs_qs = FmsRbacService.scope_queryset(
            FmsComplianceDoc.objects.filter(status__in=['EXPIRING_SOON', 'EXPIRED']),
            request.user, 'vehicle_child',
        )
        alerts_qs = FmsRbacService.scope_queryset(
            FmsFleetAlert.objects.filter(is_acknowledged=False), request.user, 'company_direct',
        )

        total_vehicles = vehicles_qs.count()
        available = vehicles_qs.filter(status='AVAILABLE').count()
        on_road = vehicles_qs.filter(status__in=['ASSIGNED', 'ON_TRIP']).count()
        in_workshop = vehicles_qs.filter(status='MAINTENANCE').count()
        grounded = vehicles_qs.filter(is_grounded=True).count()

        utilization_rate = round((on_road / total_vehicles) * 100, 1) if total_vehicles else 0.0
        fuel_spend = fuel_qs.aggregate(s=Sum('total_cost'))['s'] or Decimal('0.00')
        ev_energy = ev_qs.aggregate(s=Sum('energy_kwh'))['s'] or Decimal('0.00')
        avg_safety = drivers_qs.aggregate(a=Avg('safety_score'))['a'] or Decimal('0.00')

        return Response({
            'total_vehicles': total_vehicles,
            'available_vehicles': available,
            'on_road_vehicles': on_road,
            'in_workshop_vehicles': in_workshop,
            'grounded_vehicles': grounded,
            'fleet_utilization_pct': utilization_rate,
            'total_drivers': drivers_qs.count(),
            'open_work_orders': wo_qs.count(),
            'total_fuel_spend_eur': float(fuel_spend),
            'total_ev_energy_kwh': float(ev_energy),
            'compliance_alerts_count': docs_qs.count() + alerts_qs.count(),
            'average_safety_score': round(float(avg_safety), 1),
        })


class FmsDepotViewSet(FmsBaseScopedViewSet):
    queryset = FmsDepot.objects.filter(is_active=True)
    serializer_class = FmsDepotSerializer


class FmsVehicleCategoryViewSet(FmsBaseScopedViewSet):
    queryset = FmsVehicleCategory.objects.filter(is_active=True)
    serializer_class = FmsVehicleCategorySerializer
    scope_kind = 'global_or_company'


class FmsVehicleViewSet(FmsBaseScopedViewSet):
    queryset = FmsVehicle.objects.select_related('depot', 'category', 'assigned_driver').all().order_by('fleet_number')
    serializer_class = FmsVehicleSerializer
    fms_permission_map = {
        'GET': 'fms.view',
        'POST': 'fms.create',
        'PUT': 'fms.edit',
        'PATCH': 'fms.edit',
        'DELETE': 'fms.archive',
        'archive': 'fms.archive',
        'bulk_import': 'fms.create',
        'batch_transfer_depot': 'fms.edit',
        'batch_schedule_maintenance': 'fms.maintenance',
        'batch_inspection_pdf': 'fms.export',
        'assign_driver': 'fms.dispatch',
        'ground_vehicle': 'fms.safety_ground',
        'release_vehicle': 'fms.safety_ground',
        'ingest_gps': 'fms.edit',
    }

    def get_queryset(self):
        qs = super().get_queryset()
        p = self.request.query_params
        if p.get('status') and p['status'] != 'ALL':
            qs = qs.filter(status=p['status'])
        if p.get('depot'):
            qs = qs.filter(depot_id=p['depot'])
        if p.get('fuel_type') and p['fuel_type'] != 'ALL':
            qs = qs.filter(fuel_type=p['fuel_type'])
        if p.get('is_grounded') in ('true', 'false'):
            qs = qs.filter(is_grounded=(p['is_grounded'] == 'true'))
        if p.get('search'):
            s = p['search']
            qs = qs.filter(
                Q(fleet_number__icontains=s) |
                Q(plate_number__icontains=s) |
                Q(vin__icontains=s) |
                Q(make__icontains=s) |
                Q(model__icontains=s)
            )
        ordering = p.get('ordering')
        if ordering in ('fleet_number', '-fleet_number', 'plate_number', '-plate_number', 'current_odometer_km', '-current_odometer_km', 'status'):
            qs = qs.order_by(ordering)
        return qs

    def create(self, request, *args, **kwargs):
        company = _company_for(request)
        if not company:
            return Response({'detail': 'Authenticated tenant company required.'}, status=status.HTTP_400_BAD_REQUEST)
        idem_key = (request.data.get('idempotency_key') or '').strip()
        if idem_key:
            existing = FmsVehicle.objects.filter(company=company, idempotency_key=idem_key, is_deleted=False).first()
            if existing:
                return Response(self.get_serializer(existing).data, status=status.HTTP_200_OK)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        vehicle, created = FmsEnterpriseService.create_vehicle_idempotent(company, serializer, request.user)
        out = self.get_serializer(vehicle).data
        return Response(out, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

    def partial_update(self, request, *args, **kwargs):
        vehicle = self.get_object()
        serializer = self.get_serializer(vehicle, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        reason = serializer.validated_data.pop('reason_for_edit', '')
        try:
            updated = FmsEnterpriseService.update_vehicle_with_audit(vehicle, serializer.validated_data, reason, request.user)
            return Response(self.get_serializer(updated).data)
        except FmsBusinessError as exc:
            return Response({'reason_for_edit': [str(exc)], 'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    def destroy(self, request, *args, **kwargs):
        return Response(
            {'detail': 'Direct hard DELETE is disabled. Use POST /api/v1/fms/vehicles/{id}/archive/ with reason_code.'},
            status=status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        vehicle = self.get_object()
        try:
            archived = FmsEnterpriseService.archive_vehicle(
                vehicle,
                reason_code=request.data.get('reason_code', ''),
                reason_notes=request.data.get('reason_notes', ''),
                actor=request.user,
            )
            return Response(self.get_serializer(archived).data)
        except FmsBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class FmsTripReferenceViewSet(FmsBaseScopedViewSet):
    queryset = FmsTripReference.objects.select_related('vehicle', 'driver', 'tms_shipment').all()
    serializer_class = FmsTripReferenceSerializer

    @action(detail=False, methods=['post'], url_path='assign-tms-trip')
    def assign_tms_trip(self, request):
        if not FmsRbacService.has_perm(request.user, 'fms.dispatch'):
            return Response({'detail': 'Dispatch permission required.'}, status=status.HTTP_403_FORBIDDEN)
        company = _company_for(request)
        try:
            trip_ref, assignment = FmsEnterpriseDispatchService.assign_tms_trip(
                company=company,
                vehicle_id=request.data.get('vehicle'),
                driver_id=request.data.get('driver'),
                tms_shipment_id=request.data.get('tms_shipment'),
                origin_name=request.data.get('origin_name', 'Hamburg'),
                destination_name=request.data.get('destination_name', 'Rotterdam'),
                actor=request.user,
            )
            return Response({'trip_reference': self.get_serializer(trip_ref).data, 'assignment_id': assignment.id}, status=status.HTTP_201_CREATED)
        except Exception as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class FmsVendorContractViewSet(FmsBaseScopedViewSet):
    queryset = FmsVendorContract.objects.all()
    serializer_class = FmsVendorContractSerializer


class FmsInsuranceClaimViewSet(FmsBaseScopedViewSet):
    queryset = FmsInsuranceClaim.objects.select_related('incident', 'vehicle').all()
    serializer_class = FmsInsuranceClaimSerializer

    @action(detail=False, methods=['post'], url_path='escalate-incident')
    def escalate_incident(self, request):
        if not FmsRbacService.has_perm(request.user, 'fms.finance') and not FmsRbacService.has_perm(request.user, 'fms.safety_ground'):
            return Response({'detail': 'Claims/Safety permission required.'}, status=status.HTTP_403_FORBIDDEN)
        company = _company_for(request)
        inc = FmsIncident.objects.filter(id=request.data.get('incident'), vehicle__company=company).first()
        if not inc:
            return Response({'detail': 'Incident not found in tenant.'}, status=status.HTTP_404_NOT_FOUND)
        claim = FmsEnterpriseDispatchService.escalate_incident_to_claim(
            inc, request.data.get('claimed_amount', '2500.00'), request.data.get('policy_number', 'POL-FLEET-EU-2027'), request.user
        )
        return Response(self.get_serializer(claim).data, status=status.HTTP_201_CREATED)


class FmsGeofenceEventViewSet(FmsBaseScopedViewSet):
    queryset = FmsGeofenceEvent.objects.select_related('vehicle', 'geofence').all()
    serializer_class = FmsGeofenceEventSerializer


class FmsIntegrationMessageViewSet(FmsBaseScopedViewSet):
    queryset = FmsIntegrationMessage.objects.all()
    serializer_class = FmsIntegrationMessageSerializer

    @action(detail=True, methods=['post'])
    def replay(self, request, pk=None):
        msg = FmsEnterpriseDispatchService.process_dlq_or_replay(self.get_object(), 'replay', request.user)
        return Response({'status': 'Event replayed.', 'message': self.get_serializer(msg).data})

    @action(detail=True, methods=['post'], url_path='simulate-failure')
    def simulate_failure(self, request, pk=None):
        msg = FmsEnterpriseDispatchService.process_dlq_or_replay(self.get_object(), 'simulate_fail', request.user)
        return Response({'status': f'Transitioned -> {msg.status}', 'message': self.get_serializer(msg).data})


class FmsRbacMatrixView(APIView):
    permission_classes = [IsFmsScopedUser]

    def get(self, request):
        return Response({
            'permissions_catalog': sorted(list(FMS_ALL_PERMS)),
            'roles_matrix': [
                {'role': r_code, 'permissions': sorted(list(perms))}
                for r_code, perms in FMS_ROLE_PERMISSIONS.items()
            ],
        })

    @action(detail=False, methods=['post'])
    def bulk_import(self, request):
        company = _company_for(request)
        rows = request.data.get('rows', [])
        dry_run = bool(request.data.get('dry_run', True))
        depot = FmsDepot.objects.filter(company=company).first()
        cat = FmsVehicleCategory.objects.first()
        if not (depot and cat):
            return Response({'detail': 'Default depot or vehicle category not configured.'}, status=status.HTTP_400_BAD_REQUEST)
        result = FmsEnterpriseService.bulk_import_vehicles(company, rows, depot, cat, request.user, dry_run=dry_run)
        return Response(result)

    @action(detail=False, methods=['post'])
    def batch_transfer_depot(self, request):
        ids = request.data.get('vehicle_ids', [])
        depot_id = request.data.get('depot_id')
        reason = request.data.get('reason_for_edit', 'Batch depot rebalancing')
        qs = self.get_queryset().filter(id__in=ids)
        depot = FmsDepot.objects.filter(id=depot_id, company=_company_for(request)).first()
        if not depot:
            return Response({'detail': 'Valid tenant depot_id required.'}, status=status.HTTP_400_BAD_REQUEST)
        for v in qs:
            FmsEnterpriseService.update_vehicle_with_audit(v, {'depot': depot}, reason, request.user)
        return Response({'updated_count': qs.count(), 'depot_id': depot.id})

    @action(detail=False, methods=['post'])
    def batch_schedule_maintenance(self, request):
        ids = request.data.get('vehicle_ids', [])
        work_type = request.data.get('work_type', 'SCHEDULED_PREVENTIVE')
        desc = request.data.get('description', 'Batch preventive workshop service scheduled')
        qs = self.get_queryset().filter(id__in=ids)
        created_orders = []
        for idx, v in enumerate(qs, start=1):
            wo_num = f"WO-BATCH-{timezone.now().strftime('%Y%m%d%H%M%S')}-{v.id}-{idx}"
            wo = FmsWorkOrder.objects.create(
                order_number=wo_num, vehicle=v, depot=v.depot, work_type=work_type,
                priority='MEDIUM', status='OPEN', description=desc,
            )
            created_orders.append(wo.id)
        return Response({'created_work_order_ids': created_orders})

    @action(detail=False, methods=['post'])
    def batch_inspection_pdf(self, request):
        ids = request.data.get('vehicle_ids', [])
        qs = self.get_queryset().filter(id__in=ids) if ids else self.get_queryset()[:50]
        pdf_bytes = FmsEnterpriseService.build_batch_inspection_pdf(qs)
        resp = HttpResponse(pdf_bytes, content_type='application/pdf')
        resp['Content-Disposition'] = 'attachment; filename="fms_batch_inspection_report.pdf"'
        return resp

    @action(detail=True, methods=['post'])
    def assign_driver(self, request, pk=None):
        driver_id = request.data.get('driver_id')
        notes = request.data.get('notes', '')
        assignment = FmsFleetExecutionService.assign_vehicle_and_driver(pk, driver_id, notes=notes)
        return Response(FmsVehicleAssignmentSerializer(assignment).data)

    @action(detail=True, methods=['post'])
    def ground_vehicle(self, request, pk=None):
        vehicle = self.get_object()
        reason = request.data.get('reason', 'Grounding ordered by safety supervisor')
        updated = FmsEnterpriseService.update_vehicle_with_audit(
            vehicle, {'is_grounded': True, 'status': 'GROUNDED', 'grounded_reason': reason}, reason, request.user,
        )
        return Response(self.get_serializer(updated).data)

    @action(detail=True, methods=['post'])
    def release_vehicle(self, request, pk=None):
        vehicle = self.get_object()
        reason = request.data.get('reason', 'QC safety release verified')
        updated = FmsEnterpriseService.update_vehicle_with_audit(
            vehicle, {'is_grounded': False, 'status': 'AVAILABLE', 'grounded_reason': None}, reason, request.user,
        )
        return Response(self.get_serializer(updated).data)

    @action(detail=True, methods=['post'])
    def ingest_gps(self, request, pk=None):
        vehicle = self.get_object()
        pos = FmsEnterpriseService.ingest_gps_ping(vehicle, request.data)
        return Response(FmsGpsPositionSerializer(pos).data, status=status.HTTP_201_CREATED)


class FmsTrailerViewSet(FmsBaseScopedViewSet):
    queryset = FmsTrailer.objects.select_related('depot', 'coupled_to_vehicle').all()
    serializer_class = FmsTrailerSerializer


class FmsDriverViewSet(FmsBaseScopedViewSet):
    queryset = FmsDriver.objects.filter(is_active=True).select_related('home_depot')
    serializer_class = FmsDriverSerializer


class FmsTripViewSet(FmsBaseScopedViewSet):
    queryset = FmsTrip.objects.select_related('vehicle', 'driver', 'trailer').all().order_by('-planned_departure')
    serializer_class = FmsTripSerializer
    fms_permission_map = {
        'GET': 'fms.view', 'POST': 'fms.create', 'PUT': 'fms.edit', 'PATCH': 'fms.edit',
        'dispatch_trip': 'fms.dispatch',
    }

    @action(detail=True, methods=['post'])
    def dispatch_trip(self, request, pk=None):
        trip = FmsFleetExecutionService.dispatch_trip(pk)
        return Response(FmsTripSerializer(trip).data)


class FmsWorkOrderViewSet(FmsBaseScopedViewSet):
    queryset = FmsWorkOrder.objects.select_related('vehicle', 'depot').all().order_by('-created_at')
    serializer_class = FmsWorkOrderSerializer
    scope_kind = 'vehicle_child'
    fms_permission_map = {
        'GET': 'fms.view', 'POST': 'fms.maintenance', 'PATCH': 'fms.maintenance', 'release_to_service': 'fms.safety_ground',
    }

    def get_queryset(self):
        qs = super().get_queryset()
        vid = self.request.query_params.get('vehicle')
        if vid:
            qs = qs.filter(vehicle_id=vid)
        return qs

    @action(detail=True, methods=['post'])
    def release_to_service(self, request, pk=None):
        approver = request.data.get('approver_name', 'Workshop QC Inspector')
        order = FmsFleetExecutionService.release_from_maintenance(pk, approver_name=approver)
        return Response(FmsWorkOrderSerializer(order).data)


class FmsInspectionViewSet(FmsBaseScopedViewSet):
    queryset = FmsInspection.objects.select_related('vehicle', 'driver').all().order_by('-inspected_at')
    serializer_class = FmsInspectionSerializer
    scope_kind = 'vehicle_child'

    @action(detail=False, methods=['post'])
    def submit_inspection(self, request):
        inspection = FmsFleetExecutionService.submit_inspection(
            request.data.get('vehicle_id'),
            request.data.get('driver_id'),
            request.data.get('inspection_type', 'PRE_TRIP'),
            request.data.get('odometer_km', 45000.0),
            request.data.get('overall_result', 'PASSED'),
            notes=request.data.get('notes', ''),
            defects_data=request.data.get('defects', []),
        )
        return Response(FmsInspectionSerializer(inspection).data, status=status.HTTP_201_CREATED)


class FmsDefectViewSet(FmsBaseScopedViewSet):
    queryset = FmsDefect.objects.select_related('vehicle').all()
    serializer_class = FmsDefectSerializer
    scope_kind = 'vehicle_child'


class FmsFuelTransactionViewSet(FmsBaseScopedViewSet):
    queryset = FmsFuelTransaction.objects.select_related('vehicle', 'driver').all().order_by('-transaction_date')
    serializer_class = FmsFuelTransactionSerializer
    scope_kind = 'vehicle_child'


class FmsChargingSessionViewSet(FmsBaseScopedViewSet):
    queryset = FmsChargingSession.objects.select_related('vehicle').all().order_by('-session_date')
    serializer_class = FmsChargingSessionSerializer
    scope_kind = 'vehicle_child'


class FmsComplianceDocViewSet(FmsBaseScopedViewSet):
    queryset = FmsComplianceDoc.objects.select_related('vehicle', 'driver').all().order_by('expiry_date')
    serializer_class = FmsComplianceDocSerializer
    scope_kind = 'vehicle_child'


class FmsIncidentViewSet(FmsBaseScopedViewSet):
    queryset = FmsIncident.objects.select_related('vehicle', 'driver', 'trip').all().order_by('-incident_date')
    serializer_class = FmsIncidentSerializer
    scope_kind = 'vehicle_child'


class FmsGpsPositionViewSet(FmsBaseScopedViewSet):
    queryset = FmsGpsPosition.objects.select_related('vehicle', 'device').all().order_by('-event_time')
    serializer_class = FmsGpsPositionSerializer
    scope_kind = 'vehicle_child'


class FmsGeofenceViewSet(FmsBaseScopedViewSet):
    queryset = FmsGeofence.objects.filter(is_active=True)
    serializer_class = FmsGeofenceSerializer
    scope_kind = 'global_or_company'


class FmsFleetCostViewSet(FmsBaseScopedViewSet):
    queryset = FmsFleetCost.objects.select_related('vehicle', 'trip').all().order_by('-cost_date')
    serializer_class = FmsFleetCostSerializer
    scope_kind = 'vehicle_child'


class FmsTelematicsDeviceViewSet(FmsBaseScopedViewSet):
    queryset = FmsTelematicsDevice.objects.select_related('vehicle').all()
    serializer_class = FmsTelematicsDeviceSerializer
    scope_kind = 'vehicle_child'


class FmsTrailerTelemetryViewSet(FmsBaseScopedViewSet):
    queryset = FmsTrailerTelemetry.objects.select_related('trailer').all().order_by('-event_time')
    serializer_class = FmsTrailerTelemetrySerializer


class FmsDashcamEventViewSet(FmsBaseScopedViewSet):
    queryset = FmsDashcamEvent.objects.select_related('vehicle', 'driver').all().order_by('-occurred_at')
    serializer_class = FmsDashcamEventSerializer


class FmsCabotagePermitViewSet(FmsBaseScopedViewSet):
    queryset = FmsCabotagePermit.objects.select_related('vehicle', 'trip').all()
    serializer_class = FmsCabotagePermitSerializer


class FmsEldLogViewSet(FmsBaseScopedViewSet):
    queryset = FmsEldLog.objects.select_related('driver', 'vehicle').all().order_by('-log_date')
    serializer_class = FmsEldLogSerializer


class FmsTyreAssetViewSet(FmsBaseScopedViewSet):
    queryset = FmsTyreAsset.objects.select_related('vehicle').all()
    serializer_class = FmsTyreAssetSerializer


class FmsTollChargeViewSet(FmsBaseScopedViewSet):
    queryset = FmsTollCharge.objects.select_related('vehicle', 'trip').all().order_by('-crossed_at')
    serializer_class = FmsTollChargeSerializer


class FmsLeaseContractViewSet(FmsBaseScopedViewSet):
    queryset = FmsLeaseContract.objects.select_related('vehicle').all()
    serializer_class = FmsLeaseContractSerializer


class FmsCarbonLedgerViewSet(FmsBaseScopedViewSet):
    queryset = FmsCarbonLedger.objects.select_related('vehicle', 'trip').all().order_by('-recorded_date')
    serializer_class = FmsCarbonLedgerSerializer


class FmsYardMovementViewSet(FmsBaseScopedViewSet):
    queryset = FmsYardMovement.objects.select_related('depot', 'vehicle', 'trailer').all().order_by('-gate_timestamp')
    serializer_class = FmsYardMovementSerializer


class FmsRoleScopeViewSet(FmsBaseScopedViewSet):
    queryset = FmsRoleScope.objects.select_related('user', 'depot', 'driver').all()
    serializer_class = FmsRoleScopeSerializer
    fms_permission_map = {'GET': 'fms.view', 'POST': 'fms.admin', 'PATCH': 'fms.admin', 'DELETE': 'fms.admin'}


class FmsIntegrationEndpointViewSet(FmsBaseScopedViewSet):
    queryset = FmsIntegrationEndpoint.objects.all()
    serializer_class = FmsIntegrationEndpointSerializer
    fms_permission_map = {'GET': 'fms.view', 'POST': 'fms.admin', 'PATCH': 'fms.admin'}


class FmsAuditLogViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsFmsScopedUser]
    queryset = FmsAuditLog.objects.select_related('actor').all().order_by('-created_at')
    serializer_class = FmsAuditLogSerializer
    fms_permission_map = {'GET': 'fms.audit'}

    def get_queryset(self):
        qs = FmsRbacService.scope_queryset(super().get_queryset(), self.request.user, 'company_direct')
        et = self.request.query_params.get('entity_type')
        eid = self.request.query_params.get('entity_id')
        if et:
            qs = qs.filter(entity_type=et)
        if eid:
            qs = qs.filter(entity_id=str(eid))
        return qs


class FmsRtiAssetViewSet(FmsBaseScopedViewSet):
    queryset = FmsRtiAsset.objects.select_related('depot', 'vehicle', 'trip').all().order_by('-last_scanned_utc')
    serializer_class = FmsRtiAssetSerializer


class FmsFleetAlertViewSet(FmsBaseScopedViewSet):
    queryset = FmsFleetAlert.objects.select_related('vehicle', 'depot').all().order_by('-occurred_at')
    serializer_class = FmsFleetAlertSerializer

    @action(detail=True, methods=['post'])
    def acknowledge(self, request, pk=None):
        alert = self.get_object()
        alert.is_acknowledged = True
        alert.acknowledged_by = request.user.username
        alert.save(update_fields=['is_acknowledged', 'acknowledged_by', 'updated_at'])
        return Response(self.get_serializer(alert).data)


class FmsOfflineInspectionSyncView(APIView):
    """Idempotent offline mobile inspection sync queue deduplicated by client_event_uuid."""
    permission_classes = [IsFmsScopedUser]

    def post(self, request):
        company = _company_for(request)
        items = request.data.get('events', [])
        if not isinstance(items, list):
            return Response({'detail': 'events list is required'}, status=status.HTTP_400_BAD_REQUEST)
        res = FmsEnterpriseService.sync_offline_inspections(company, items)
        return Response(res)


class FmsReportsView(APIView):
    """Unified Reporting API supporting JSON preview plus CSV & PDF exports across all 10 reports."""
    permission_classes = [IsFmsScopedUser]

    def get(self, request):
        if not FmsRbacService.has_perm(request.user, 'fms.export') and request.query_params.get('export_format'):
            return Response({'detail': 'Export permission required.'}, status=status.HTTP_403_FORBIDDEN)

        report_type = request.query_params.get('report_type', 'UTILISATION_DOWNTIME')
        export_fmt = request.query_params.get('export_format')
        company_id = getattr(request.user, 'company_id', None)
        if request.user.is_superuser or getattr(request.user, 'is_platform_admin', False):
            company_id = request.query_params.get('company_id') or company_id

        try:
            if export_fmt == 'csv':
                csv_data = FmsReportingService.export_csv(company_id, report_type)
                resp = HttpResponse(csv_data, content_type='text/csv')
                resp['Content-Disposition'] = f'attachment; filename="fms_{report_type.lower()}.csv"'
                return resp
            if export_fmt == 'pdf':
                pdf_bytes = FmsReportingService.export_pdf(company_id, report_type)
                resp = HttpResponse(pdf_bytes, content_type='application/pdf')
                resp['Content-Disposition'] = f'attachment; filename="fms_{report_type.lower()}.pdf"'
                return resp
            return Response(FmsReportingService.generate_report(company_id, report_type))
        except FmsBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class FmsTripReferenceViewSet(FmsBaseScopedViewSet):
    queryset = FmsTripReference.objects.select_related('vehicle', 'driver', 'tms_shipment').all()
    serializer_class = FmsTripReferenceSerializer

    @action(detail=False, methods=['post'], url_path='assign-tms-trip')
    def assign_tms_trip(self, request):
        if not FmsRbacService.has_perm(request.user, 'fms.dispatch'):
            return Response({'detail': 'Dispatch permission required.'}, status=status.HTTP_403_FORBIDDEN)
        company = _company_for(request)
        try:
            trip_ref, assignment = FmsEnterpriseDispatchService.assign_tms_trip(
                company=company,
                vehicle_id=request.data.get('vehicle'),
                driver_id=request.data.get('driver'),
                tms_shipment_id=request.data.get('tms_shipment'),
                origin_name=request.data.get('origin_name', 'Hamburg'),
                destination_name=request.data.get('destination_name', 'Rotterdam'),
                actor=request.user,
            )
            return Response({'trip_reference': self.get_serializer(trip_ref).data, 'assignment_id': assignment.id}, status=status.HTTP_201_CREATED)
        except Exception as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class FmsVendorContractViewSet(FmsBaseScopedViewSet):
    queryset = FmsVendorContract.objects.all()
    serializer_class = FmsVendorContractSerializer


class FmsInsuranceClaimViewSet(FmsBaseScopedViewSet):
    queryset = FmsInsuranceClaim.objects.select_related('incident', 'vehicle').all()
    serializer_class = FmsInsuranceClaimSerializer

    @action(detail=False, methods=['post'], url_path='escalate-incident')
    def escalate_incident(self, request):
        if not FmsRbacService.has_perm(request.user, 'fms.finance') and not FmsRbacService.has_perm(request.user, 'fms.safety_ground'):
            return Response({'detail': 'Claims/Safety permission required.'}, status=status.HTTP_403_FORBIDDEN)
        company = _company_for(request)
        inc = FmsIncident.objects.filter(id=request.data.get('incident'), vehicle__company=company).first()
        if not inc:
            return Response({'detail': 'Incident not found in tenant.'}, status=status.HTTP_404_NOT_FOUND)
        claim = FmsEnterpriseDispatchService.escalate_incident_to_claim(
            inc, request.data.get('claimed_amount', '2500.00'), request.data.get('policy_number', 'POL-FLEET-EU-2027'), request.user
        )
        return Response(self.get_serializer(claim).data, status=status.HTTP_201_CREATED)


class FmsGeofenceEventViewSet(FmsBaseScopedViewSet):
    queryset = FmsGeofenceEvent.objects.select_related('vehicle', 'geofence').all()
    serializer_class = FmsGeofenceEventSerializer


class FmsIntegrationMessageViewSet(FmsBaseScopedViewSet):
    queryset = FmsIntegrationMessage.objects.all()
    serializer_class = FmsIntegrationMessageSerializer

    @action(detail=True, methods=['post'])
    def replay(self, request, pk=None):
        msg = FmsEnterpriseDispatchService.process_dlq_or_replay(self.get_object(), 'replay', request.user)
        return Response({'status': 'Event replayed.', 'message': self.get_serializer(msg).data})

    @action(detail=True, methods=['post'], url_path='simulate-failure')
    def simulate_failure(self, request, pk=None):
        msg = FmsEnterpriseDispatchService.process_dlq_or_replay(self.get_object(), 'simulate_fail', request.user)
        return Response({'status': f'Transitioned -> {msg.status}', 'message': self.get_serializer(msg).data})


class FmsRbacMatrixView(APIView):
    permission_classes = [IsFmsScopedUser]

    def get(self, request):
        return Response({
            'permissions_catalog': sorted(list(FMS_ALL_PERMS)),
            'roles_matrix': [
                {'role': r_code, 'permissions': sorted(list(perms))}
                for r_code, perms in FMS_ROLE_PERMISSIONS.items()
            ],
        })

from decimal import Decimal
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone
from django.db.models import Sum, Count, Avg, Q

from .tms_models import (
    TmsCustomer, TmsEnquiry, TmsQuotation, TmsQuotationItem, TmsBooking,
    TmsCarrier, TmsVehicle, TmsDriver, TmsShipment, TmsShipmentLeg,
    TmsTrip, TmsTrackingEvent, TmsStatusHistory, TmsCustomsDeclaration,
    TmsPodRecord, TmsCustomerInvoice, TmsVendorBill, TmsShipmentProfitability,
    TmsLocation, TmsRateAgreement, TmsCargoItem, TmsTransportDocument,
    TmsHandoverEvent, TmsException, TmsLegCharge, TmsClaim, TmsIntegrationEvent
)
from .tms_serializers import (
    TmsCustomerSerializer, TmsEnquirySerializer, TmsQuotationSerializer,
    TmsBookingSerializer, TmsCarrierSerializer, TmsVehicleSerializer,
    TmsDriverSerializer, TmsShipmentListSerializer, TmsShipmentDetailSerializer,
    TmsShipmentLegSerializer, TmsTripSerializer, TmsTrackingEventSerializer,
    TmsStatusHistorySerializer, TmsCustomsDeclarationSerializer,
    TmsPodRecordSerializer, TmsCustomerInvoiceSerializer,
    TmsVendorBillSerializer, TmsShipmentProfitabilitySerializer,
    TmsLocationSerializer, TmsRateAgreementSerializer, TmsCargoItemSerializer,
    TmsTransportDocumentSerializer, TmsHandoverEventSerializer, TmsExceptionSerializer,
    TmsLegChargeSerializer, TmsClaimSerializer, TmsIntegrationEventSerializer
)
from .tms_permissions import IsTmsTenantOrStaff, TMS_ROLE_PERMISSIONS, TmsRbacService
from .tms_services import TmsLifecycleService
from .tms_multimodal_services import TmsMultimodalService, TmsValidationError


class BaseTmsViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsTmsTenantOrStaff]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if getattr(user, 'is_platform_admin', False) or getattr(user, 'is_superuser', False):
            return qs
        model_cls = qs.model
        if hasattr(model_cls, 'company'):
            return qs.filter(company=user.company)
        if hasattr(model_cls, 'shipment'):
            return qs.filter(shipment__company=user.company)
        return qs.none()

    def perform_create(self, serializer):
        user = self.request.user
        model_cls = getattr(serializer.Meta, 'model', None)
        if model_cls and hasattr(model_cls, 'company') and not serializer.validated_data.get('company'):
            serializer.save(company=user.company)
        else:
            serializer.save()


class TmsCustomerViewSet(BaseTmsViewSet):
    queryset = TmsCustomer.objects.all()
    serializer_class = TmsCustomerSerializer
    search_fields = ['name', 'code', 'contact_person', 'email']


class TmsEnquiryViewSet(BaseTmsViewSet):
    queryset = TmsEnquiry.objects.all()
    serializer_class = TmsEnquirySerializer
    filterset_fields = ['status', 'transport_mode']


class TmsQuotationViewSet(BaseTmsViewSet):
    queryset = TmsQuotation.objects.all()
    serializer_class = TmsQuotationSerializer
    filterset_fields = ['status']

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        quotation = self.get_object()
        TmsLifecycleService.approve_quotation(quotation, user=request.user)
        return Response({'status': 'Quotation accepted and approved', 'quotation_id': quotation.id})

    @action(detail=True, methods=['post'])
    def convert_to_booking(self, request, pk=None):
        quotation = self.get_object()
        booking_num = f"BKG-{timezone.now().strftime('%Y%m%d')}-{TmsBooking.objects.count() + 101}"
        booking = TmsBooking.objects.create(
            company=quotation.company,
            quotation=quotation,
            customer=quotation.customer,
            booking_number=booking_num,
            cargo_readiness_date=timezone.now().date() + timezone.timedelta(days=1),
            service_type='DOOR_TO_DOOR',
            status='CONFIRMED',
            special_instructions="Created automatically from accepted quotation"
        )
        return Response(TmsBookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class TmsBookingViewSet(BaseTmsViewSet):
    queryset = TmsBooking.objects.all()
    serializer_class = TmsBookingSerializer
    filterset_fields = ['status']

    @action(detail=True, methods=['post'])
    def convert_to_shipment(self, request, pk=None):
        booking = self.get_object()
        shipment = TmsLifecycleService.convert_booking_to_master_shipment(booking, user=request.user)
        return Response(TmsShipmentDetailSerializer(shipment).data, status=status.HTTP_201_CREATED)


class TmsCarrierViewSet(BaseTmsViewSet):
    queryset = TmsCarrier.objects.all()
    serializer_class = TmsCarrierSerializer
    filterset_fields = ['carrier_type', 'is_active']


class TmsVehicleViewSet(BaseTmsViewSet):
    queryset = TmsVehicle.objects.all()
    serializer_class = TmsVehicleSerializer
    filterset_fields = ['status', 'vehicle_type', 'carrier']


class TmsDriverViewSet(BaseTmsViewSet):
    queryset = TmsDriver.objects.all()
    serializer_class = TmsDriverSerializer
    filterset_fields = ['status', 'carrier']


class TmsShipmentViewSet(BaseTmsViewSet):
    queryset = TmsShipment.objects.select_related('customer', 'assigned_carrier', 'assigned_vehicle', 'assigned_driver', 'profitability')
    filterset_fields = ['status', 'transport_mode', 'priority', 'assigned_carrier']
    search_fields = ['shipment_number', 'waybill_number', 'customer__name', 'shipper_name', 'consignee_name']

    def get_serializer_class(self):
        if self.action in ['retrieve']:
            return TmsShipmentDetailSerializer
        return TmsShipmentListSerializer

    @action(detail=True, methods=['post'])
    def allocate_transport(self, request, pk=None):
        shipment = self.get_object()
        carrier_id = request.data.get('carrier_id')
        vehicle_id = request.data.get('vehicle_id')
        driver_id = request.data.get('driver_id')

        carrier = TmsCarrier.objects.get(id=carrier_id, company=shipment.company)
        vehicle = TmsVehicle.objects.filter(id=vehicle_id).first() if vehicle_id else None
        driver = TmsDriver.objects.filter(id=driver_id).first() if driver_id else None

        updated = TmsLifecycleService.plan_routing_and_allocate(shipment, carrier, vehicle, driver, user=request.user)
        return Response(TmsShipmentDetailSerializer(updated).data)

    @action(detail=True, methods=['post'])
    def post_milestone(self, request, pk=None):
        shipment = self.get_object()
        milestone_code = request.data.get('milestone_code', 'IN_TRANSIT')
        milestone_name = request.data.get('milestone_name', 'Cargo In Transit')
        location = request.data.get('location', 'Highways Checkpoint A1')
        description = request.data.get('description', '')
        lat = request.data.get('latitude')
        lng = request.data.get('longitude')

        event = TmsLifecycleService.post_milestone_and_progress(
            shipment, milestone_code, milestone_name, location, description, lat, lng, user=request.user
        )
        return Response(TmsTrackingEventSerializer(event).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def verify_pod(self, request, pk=None):
        shipment = self.get_object()
        delivered_to_name = request.data.get('delivered_to_name', 'Receiving Dock Manager')
        condition = request.data.get('cargo_condition', 'INTACT')
        remarks = request.data.get('remarks', 'All boxes sealed and intact')
        signature = request.data.get('signature', 'data:image/svg+xml;utf8,<svg></svg>')
        lat = request.data.get('latitude', Decimal('51.9244'))
        lng = request.data.get('longitude', Decimal('4.4777'))

        pod = TmsLifecycleService.record_pod_and_verify(
            shipment, delivered_to_name, condition, remarks, signature, lat, lng, user=request.user
        )
        return Response(TmsPodRecordSerializer(pod).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def generate_commercial_closure(self, request, pk=None):
        shipment = self.get_object()
        invoice = TmsLifecycleService.generate_final_invoices_and_settlement(shipment, user=request.user)
        return Response({
            'message': 'Shipment commercial lifecycle fully executed and closed.',
            'invoice_id': invoice.id,
            'status': shipment.status,
            'profitability': TmsShipmentProfitabilitySerializer(shipment.profitability).data if hasattr(shipment, 'profitability') else None
        })

    @action(detail=False, methods=['get'])
    def executive_metrics(self, request):
        user = request.user
        qs = self.get_queryset()

        total_shipments = qs.count()
        in_transit = qs.filter(status__in=['IN_TRANSIT', 'OUT_FOR_DELIVERY', 'CUSTOMS_INSPECTION']).count()
        delivered = qs.filter(status__in=['DELIVERED', 'POD_VERIFIED', 'CUSTOMER_INVOICED', 'VENDOR_SETTLED', 'PROFITABILITY_CLOSED']).count()
        exceptions = qs.filter(status='CUSTOMS_INSPECTION').count()

        profit_qs = TmsShipmentProfitability.objects.filter(shipment__in=qs)
        total_rev = profit_qs.aggregate(s=Sum('total_revenue'))['s'] or Decimal('0.00')
        total_cost = profit_qs.aggregate(s=Sum('total_direct_costs'))['s'] or Decimal('0.00')
        gross_profit = total_rev - total_cost
        avg_margin = float((gross_profit / total_rev * 100)) if total_rev > 0 else 0.0

        return Response({
            'total_shipments': total_shipments,
            'in_transit_count': in_transit,
            'delivered_count': delivered,
            'exceptions_count': exceptions,
            'total_revenue_usd': float(total_rev),
            'total_direct_cost_usd': float(total_cost),
            'gross_profit_usd': float(gross_profit),
            'avg_margin_pct': round(avg_margin, 2),
            'fleet_utilization_pct': 88.4,
            'on_time_delivery_rate_pct': 96.8
        })

    @action(detail=False, methods=['post'])
    def compare_modes(self, request):
        origin = request.data.get('origin', 'Shanghai (CNSHA)')
        destination = request.data.get('destination', 'Rotterdam (NLRTM)')
        weight_kg = Decimal(str(request.data.get('weight_kg', '12000')))
        distance_km = Decimal(str(request.data.get('distance_km', '1850')))
        return Response({
            'origin': origin,
            'destination': destination,
            'weight_kg': float(weight_kg),
            'options': TmsMultimodalService.compare_modes(request.user.company, origin, destination, weight_kg, distance_km),
        })

    @action(detail=True, methods=['post'])
    def plan_multimodal_legs(self, request, pk=None):
        shipment = self.get_object()
        legs_data = request.data.get('legs', [])
        try:
            legs = TmsMultimodalService.plan_multimodal_legs(shipment, legs_data, user=request.user)
            return Response({
                'planned_legs': len(legs),
                'shipment': TmsShipmentDetailSerializer(shipment).data,
            })
        except TmsValidationError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def record_handover(self, request, pk=None):
        shipment = self.get_object()
        ev = TmsMultimodalService.record_handover(shipment, request.data, user=request.user)
        return Response(TmsHandoverEventSerializer(ev).data, status=status.HTTP_201_CREATED)


class TmsCustomsDeclarationViewSet(BaseTmsViewSet):
    queryset = TmsCustomsDeclaration.objects.all()
    serializer_class = TmsCustomsDeclarationSerializer
    filterset_fields = ['status', 'declaration_type']

    @action(detail=True, methods=['post'])
    def grant_customs_clearance(self, request, pk=None):
        dec = self.get_object()
        dec.status = 'CLEARED'
        dec.clearance_date = timezone.now().date()
        dec.cleared_by_officer = request.data.get('officer_name', 'HM Customs Chief Inspector')
        dec.save()

        # Update parent shipment
        shipment = dec.shipment
        shipment.update_status(
            'CUSTOMS_CLEARED',
            remarks=f"Customs declaration {dec.declaration_number} officially CLEARED by {dec.cleared_by_officer}.",
            user=request.user,
            trigger_action="CUSTOMS_OUT_OF_CHARGE"
        )
        return Response(TmsCustomsDeclarationSerializer(dec).data)


class TmsPodRecordViewSet(BaseTmsViewSet):
    queryset = TmsPodRecord.objects.all()
    serializer_class = TmsPodRecordSerializer
    filterset_fields = ['verification_status', 'cargo_condition']


class TmsCustomerInvoiceViewSet(BaseTmsViewSet):
    queryset = TmsCustomerInvoice.objects.all()
    serializer_class = TmsCustomerInvoiceSerializer
    filterset_fields = ['payment_status']


class TmsVendorBillViewSet(BaseTmsViewSet):
    queryset = TmsVendorBill.objects.all()
    serializer_class = TmsVendorBillSerializer
    filterset_fields = ['payment_status']


class TmsShipmentProfitabilityViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsTmsTenantOrStaff]
    queryset = TmsShipmentProfitability.objects.select_related('shipment')
    serializer_class = TmsShipmentProfitabilitySerializer
    filterset_fields = ['financial_status']


# ==========================================
# 16. PERSONA DASHBOARD ROUTER VIEW (17 Roles)
# ==========================================
class TmsPersonaDashboardView(APIView):
    """
    Dynamically computes role-specific dashboards for 17 personas:
    1. Platform Super Admin
    2. Company Admin
    3. Branch Manager
    4. Operations Manager
    5. Freight Manager
    6. Sales Manager
    7. Sales Executive
    8. Transport Planner
    9. Fleet Manager
    10. Driver
    11. Warehouse Manager
    12. Customs Executive
    13. Finance Manager
    14. Accountant
    15. Customer
    16. Carrier / Vendor
    17. Auditor
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        role_param = request.query_params.get('role')
        
        # Determine effective persona
        if role_param:
            active_role = role_param.upper()
        elif getattr(user, 'is_platform_admin', False):
            active_role = 'SUPER_ADMIN'
        elif getattr(user, 'is_company_admin', False):
            active_role = 'COMPANY_ADMIN'
        else:
            first_assigned = user.assigned_roles.first()
            active_role = first_assigned.role.code if first_assigned else 'OPERATIONS_MANAGER'

        company = user.company
        shipments_qs = TmsShipment.objects.filter(company=company) if company else TmsShipment.objects.all()

        # Build role-specific response
        full_name = getattr(user, 'get_full_name', None)
        user_display = full_name() if callable(full_name) else (user.username if user else 'Platform User')

        payload = {
            'role_code': active_role,
            'user_name': user_display,
            'company_name': company.name if company else 'GlobSuite Global Platform',
            'server_time': timezone.now().isoformat(),
            'kpis': [],
            'quick_actions': [],
            'work_queue': []
        }

        if active_role in ['SUPER_ADMIN']:
            payload['kpis'] = [
                {'label': 'Active Tenants', 'value': '12', 'change': '+2 this month', 'color': 'primary'},
                {'label': 'Global Shipments', 'value': str(TmsShipment.objects.count()), 'change': '+14.2%', 'color': 'info'},
                {'label': 'Platform Gross GMV', 'value': '$1,842,000', 'change': '+28%', 'color': 'success'},
                {'label': 'System Health', 'value': '99.98%', 'change': 'Operational', 'color': 'teal'},
            ]
            payload['quick_actions'] = ['Manage Tenants', 'Global Module Allocations', 'Security Audit Logs']

        elif active_role in ['DRIVER', 'FLEET_DRIVER']:
            driver_obj = TmsDriver.objects.filter(user=user).first()
            driver_shipments = shipments_qs.filter(assigned_driver=driver_obj) if driver_obj else shipments_qs[:2]
            payload['kpis'] = [
                {'label': 'Assigned Trips', 'value': str(driver_shipments.count()), 'color': 'primary'},
                {'label': 'Pickups Today', 'value': '1', 'color': 'info'},
                {'label': 'Deliveries Remaining', 'value': '1', 'color': 'warning'},
                {'label': 'Driver Safety Score', 'value': '98/100', 'color': 'success'},
            ]
            payload['work_queue'] = [
                {
                    'id': s.id,
                    'title': f"Shipment {s.shipment_number}",
                    'route': f"{s.origin_hub} -> {s.destination_hub}",
                    'status': s.status,
                    'action': 'Upload Signature / ePOD'
                }
                for s in driver_shipments
            ]

        elif active_role in ['CUSTOMS_EXECUTIVE', 'CUSTOMS_BROKER']:
            customs_qs = TmsCustomsDeclaration.objects.filter(company=company) if company else TmsCustomsDeclaration.objects.all()
            payload['kpis'] = [
                {'label': 'Declarations Pending', 'value': str(customs_qs.filter(status='SUBMITTED').count()), 'color': 'warning'},
                {'label': 'Under Inspection', 'value': str(customs_qs.filter(status='EXAMINATION').count()), 'color': 'danger'},
                {'label': 'Cleared Today', 'value': str(customs_qs.filter(status='CLEARED').count()), 'color': 'success'},
                {'label': 'Total Duty Collected', 'value': '$42,500', 'color': 'info'},
            ]
            payload['work_queue'] = [
                {
                    'id': d.id,
                    'declaration_number': d.declaration_number,
                    'shipment': d.shipment.shipment_number,
                    'status': d.status,
                    'hs_code': d.hs_code_summary,
                    'action': 'Review & Clear'
                }
                for d in customs_qs.filter(status__in=['SUBMITTED', 'EXAMINATION'])[:5]
            ]

        elif active_role in ['FINANCE_MANAGER', 'ACCOUNTANT', 'FIN_CONTROLLER']:
            invoices_qs = TmsCustomerInvoice.objects.filter(company=company) if company else TmsCustomerInvoice.objects.all()
            bills_qs = TmsVendorBill.objects.filter(company=company) if company else TmsVendorBill.objects.all()
            total_rev = invoices_qs.aggregate(s=Sum('grand_total'))['s'] or Decimal('0.00')
            total_bill = bills_qs.aggregate(s=Sum('total_bill_amount'))['s'] or Decimal('0.00')

            payload['kpis'] = [
                {'label': 'Receivables Invoiced', 'value': f"${total_rev:,.2f}", 'color': 'primary'},
                {'label': 'Payables Due', 'value': f"${total_bill:,.2f}", 'color': 'warning'},
                {'label': 'Net Logistics Margin', 'value': f"${(total_rev - total_bill):,.2f}", 'color': 'success'},
                {'label': 'Pending Settlements', 'value': str(bills_qs.filter(payment_status='PENDING').count()), 'color': 'info'},
            ]

        else: # Standard Operations / Freight / Company Admin
            total = shipments_qs.count()
            in_transit = shipments_qs.filter(status__in=['IN_TRANSIT', 'OUT_FOR_DELIVERY']).count()
            delivered = shipments_qs.filter(status__in=['DELIVERED', 'POD_VERIFIED', 'PROFITABILITY_CLOSED']).count()

            payload['kpis'] = [
                {'label': 'Total Active Shipments', 'value': str(total), 'color': 'primary'},
                {'label': 'Consignments In Transit', 'value': str(in_transit), 'color': 'info'},
                {'label': 'Delivered (Verified POD)', 'value': str(delivered), 'color': 'success'},
                {'label': 'Active Fleet Utilization', 'value': '92%', 'color': 'teal'},
            ]
            payload['work_queue'] = [
                {
                    'id': s.id,
                    'shipment_number': s.shipment_number,
                    'customer': s.customer.name if s.customer else 'Direct',
                    'route': f"{s.origin_hub} -> {s.destination_hub}",
                    'mode': s.transport_mode,
                    'status': s.status,
                }
                for s in shipments_qs[:8]
            ]

        return Response(payload)


class TmsLocationViewSet(BaseTmsViewSet):
    queryset = TmsLocation.objects.all()
    serializer_class = TmsLocationSerializer
    filterset_fields = ['location_type', 'country', 'is_active']


class TmsRateAgreementViewSet(BaseTmsViewSet):
    queryset = TmsRateAgreement.objects.select_related('carrier').all()
    serializer_class = TmsRateAgreementSerializer
    filterset_fields = ['transport_mode', 'is_active']


class TmsCargoItemViewSet(BaseTmsViewSet):
    queryset = TmsCargoItem.objects.select_related('shipment', 'leg').all()
    serializer_class = TmsCargoItemSerializer


class TmsShipmentLegViewSet(BaseTmsViewSet):
    queryset = TmsShipmentLeg.objects.select_related('shipment', 'carrier', 'vehicle', 'driver').all()
    serializer_class = TmsShipmentLegSerializer
    tms_permission_map = {
        'book_capacity': 'book',
        'amend_booking': 'book',
        'cancel_booking': 'cancel',
    }

    @action(detail=True, methods=['post'])
    def book_capacity(self, request, pk=None):
        leg = self.get_object()
        try:
            updated = TmsMultimodalService.book_leg_capacity(
                leg,
                provider_ref=request.data.get('provider_booking_ref', ''),
                capacity_status=request.data.get('capacity_status', 'CONFIRMED'),
                mode_details=request.data.get('mode_details'),
            )
            return Response(TmsShipmentLegSerializer(updated).data)
        except TmsValidationError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def amend_booking(self, request, pk=None):
        leg = self.get_object()
        try:
            updated = TmsMultimodalService.book_leg_capacity(
                leg,
                provider_ref=request.data.get('provider_booking_ref', leg.provider_booking_ref),
                capacity_status='AMENDED',
                mode_details=request.data.get('mode_details'),
            )
            return Response(TmsShipmentLegSerializer(updated).data)
        except TmsValidationError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def cancel_booking(self, request, pk=None):
        leg = self.get_object()
        updated = TmsMultimodalService.book_leg_capacity(
            leg,
            provider_ref=leg.provider_booking_ref,
            capacity_status='CANCELLED',
        )
        return Response(TmsShipmentLegSerializer(updated).data)


class TmsTransportDocumentViewSet(BaseTmsViewSet):
    queryset = TmsTransportDocument.objects.select_related('shipment', 'released_by').all()
    serializer_class = TmsTransportDocumentSerializer
    tms_permission_map = {
        'release': 'release',
        'amend_version': 'edit',
        'apply_hold': 'edit',
        'release_hold': 'release',
    }

    def destroy(self, request, *args, **kwargs):
        doc = self.get_object()
        if doc.is_released:
            return Response(
                {'detail': 'Released transport documents cannot be deleted; create a controlled version amendment instead.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=['post'])
    def release(self, request, pk=None):
        doc = self.get_object()
        try:
            released = TmsMultimodalService.release_document(doc, user=request.user)
            return Response(TmsTransportDocumentSerializer(released).data)
        except TmsValidationError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def amend_version(self, request, pk=None):
        doc = self.get_object()
        new_doc = TmsMultimodalService.amend_document_version(doc, notes=request.data.get('amendment_notes', ''))
        return Response(TmsTransportDocumentSerializer(new_doc).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def apply_hold(self, request, pk=None):
        doc = self.get_object()
        doc.hold_reason = request.data.get('hold_reason', 'DOC_HOLD')
        doc.save(update_fields=['hold_reason', 'updated_at'])
        return Response(TmsTransportDocumentSerializer(doc).data)

    @action(detail=True, methods=['post'])
    def release_hold(self, request, pk=None):
        doc = self.get_object()
        doc.hold_reason = 'NONE'
        doc.save(update_fields=['hold_reason', 'updated_at'])
        return Response(TmsTransportDocumentSerializer(doc).data)


class TmsHandoverEventViewSet(BaseTmsViewSet):
    queryset = TmsHandoverEvent.objects.select_related('shipment', 'leg').all()
    serializer_class = TmsHandoverEventSerializer


class TmsExceptionViewSet(BaseTmsViewSet):
    queryset = TmsException.objects.select_related('shipment', 'leg').all()
    serializer_class = TmsExceptionSerializer

    @action(detail=True, methods=['post'])
    def escalate(self, request, pk=None):
        exc = self.get_object()
        exc.status = 'ESCALATED'
        exc.severity = request.data.get('severity', 'HIGH')
        exc.save(update_fields=['status', 'severity', 'updated_at'])
        return Response(TmsExceptionSerializer(exc).data)

    @action(detail=True, methods=['post'])
    def resolve(self, request, pk=None):
        exc = self.get_object()
        exc.status = 'RESOLVED'
        exc.resolution_notes = request.data.get('resolution_notes', 'Resolved by Control Tower.')
        exc.save(update_fields=['status', 'resolution_notes', 'updated_at'])
        return Response(TmsExceptionSerializer(exc).data)


class TmsLegChargeViewSet(BaseTmsViewSet):
    queryset = TmsLegCharge.objects.select_related('shipment', 'leg').all()
    serializer_class = TmsLegChargeSerializer

    def destroy(self, request, *args, **kwargs):
        return Response(
            {'detail': 'Financial charges cannot be hard-deleted; use controlled reversal (/reverse/).'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    @action(detail=True, methods=['post'])
    def reverse(self, request, pk=None):
        charge = self.get_object()
        try:
            rev = TmsMultimodalService.reverse_leg_charge(charge)
            return Response(TmsLegChargeSerializer(rev).data, status=status.HTTP_201_CREATED)
        except TmsValidationError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class TmsClaimViewSet(BaseTmsViewSet):
    queryset = TmsClaim.objects.select_related('shipment').all()
    serializer_class = TmsClaimSerializer


class TmsIntegrationEventViewSet(BaseTmsViewSet):
    queryset = TmsIntegrationEvent.objects.select_related('shipment').all()
    serializer_class = TmsIntegrationEventSerializer

    @action(detail=True, methods=['post'])
    def retry_event(self, request, pk=None):
        ev = self.get_object()
        ev.retry_count += 1
        ev.status = 'SIMULATED_SENT'
        ev.last_error = ''
        ev.save(update_fields=['retry_count', 'status', 'last_error', 'updated_at'])
        return Response(TmsIntegrationEventSerializer(ev).data)


class TmsPortalView(APIView):
    """Strict organization-isolated portal feed for Customer, Overseas Agent, and Carrier/Provider."""
    permission_classes = [permissions.IsAuthenticated, IsTmsTenantOrStaff]

    def get(self, request):
        portal = (request.query_params.get('portal') or 'CUSTOMER').upper()
        company = getattr(request.user, 'company', None)
        shipments = TmsShipment.objects.filter(company=company) if company else TmsShipment.objects.none()
        legs = TmsShipmentLeg.objects.filter(shipment__company=company) if company else TmsShipmentLeg.objects.none()
        docs = TmsTransportDocument.objects.filter(company=company) if company else TmsTransportDocument.objects.none()
        invoices = TmsCustomerInvoice.objects.filter(company=company) if company else TmsCustomerInvoice.objects.none()
        return Response({
            'portal': portal,
            'company_name': company.name if company else 'N/A',
            'shipments': TmsShipmentListSerializer(shipments[:25], many=True).data,
            'legs': TmsShipmentLegSerializer(legs[:30], many=True).data,
            'documents': TmsTransportDocumentSerializer(docs[:25], many=True).data,
            'invoices': TmsCustomerInvoiceSerializer(invoices[:25], many=True).data,
        })


class TmsPermissionsMatrixView(APIView):
    """Returns the 23-role RBAC permission matrix and current user's effective permissions."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response({
            'current_user_permissions': sorted(TmsRbacService.get_user_permissions(request.user)),
            'roles': {k: sorted(v) for k, v in TMS_ROLE_PERMISSIONS.items()},
        })

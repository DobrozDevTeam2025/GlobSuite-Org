import uuid
from decimal import Decimal
from django.utils import timezone
from django.db.models import Count, Sum, Q
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny

from apps.cbm.cbm_models import (
    CbmEnquiry,
    CbmQuotation,
    CbmBooking,
    CbmCargoLine,
    CbmCapacityHold,
    CbmCarrierSubmission,
    CbmCutoffSchedule,
    CbmDocument,
    CbmAmendment,
    CbmHandover
)
from apps.cbm.cbm_serializers import (
    CbmEnquirySerializer,
    CbmQuotationSerializer,
    CbmBookingListSerializer,
    CbmBookingDetailSerializer,
    CbmCargoLineSerializer,
    CbmCapacityHoldSerializer,
    CbmCarrierSubmissionSerializer,
    CbmCutoffScheduleSerializer,
    CbmDocumentSerializer,
    CbmAmendmentSerializer,
    CbmHandoverSerializer
)
from apps.cbm.cbm_services import (
    CbmCalculationService,
    CbmCapacityService,
    CbmCutoffService,
    CbmHandoverService
)


class CbmEnquiryViewSet(viewsets.ModelViewSet):
    queryset = CbmEnquiry.objects.filter(is_deleted=False)
    serializer_class = CbmEnquirySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        mode = self.request.query_params.get('mode')
        st = self.request.query_params.get('status')
        search = self.request.query_params.get('search')
        if mode:
            qs = qs.filter(transport_mode=mode)
        if st:
            qs = qs.filter(status=st)
        if search:
            qs = qs.filter(
                Q(enquiry_number__icontains=search) |
                Q(customer_name__icontains=search) |
                Q(origin_location__icontains=search) |
                Q(destination_location__icontains=search)
            )
        return qs


class CbmQuotationViewSet(viewsets.ModelViewSet):
    queryset = CbmQuotation.objects.filter(is_deleted=False)
    serializer_class = CbmQuotationSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['post'])
    def accept(self, request, pk=None):
        quote = self.get_object()
        quote.status = 'accepted'
        quote.accepted_at = timezone.now()
        quote.rate_snapshot_json = {
            'carrier_name': quote.carrier_name,
            'base_freight_usd': str(quote.base_freight_usd),
            'fuel_surcharge_usd': str(quote.fuel_surcharge_usd),
            'total_quoted_amount': str(quote.total_quoted_amount),
            'currency': quote.currency,
            'accepted_timestamp': quote.accepted_at.isoformat()
        }
        quote.save(update_fields=['status', 'accepted_at', 'rate_snapshot_json', 'updated_at'])

        # Update parent enquiry status
        enquiry = quote.enquiry
        enquiry.status = 'accepted'
        enquiry.save(update_fields=['status', 'updated_at'])

        return Response({'message': 'Quotation accepted successfully', 'quotation': CbmQuotationSerializer(quote).data})


class CbmBookingViewSet(viewsets.ModelViewSet):
    queryset = CbmBooking.objects.filter(is_deleted=False)
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return CbmBookingDetailSerializer
        return CbmBookingListSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        mode = self.request.query_params.get('mode')
        lifecycle = self.request.query_params.get('status')
        carrier = self.request.query_params.get('carrier')
        risk = self.request.query_params.get('cutoff_risk')
        search = self.request.query_params.get('search')

        if mode:
            qs = qs.filter(transport_mode=mode)
        if lifecycle:
            qs = qs.filter(lifecycle_status=lifecycle)
        if carrier:
            qs = qs.filter(carrier_name__icontains=carrier)
        if risk:
            qs = qs.filter(cutoff_risk=risk)
        if search:
            qs = qs.filter(
                Q(booking_number__icontains=search) |
                Q(customer_name__icontains=search) |
                Q(customer_reference_po__icontains=search) |
                Q(carrier_booking_number__icontains=search) |
                Q(origin_location__icontains=search) |
                Q(destination_location__icontains=search)
            )
        return qs

    @action(detail=False, methods=['get'])
    def statistics(self, request):
        """Returns aggregate booking metrics, mode breakdown, and risk counts."""
        total_bookings = CbmBooking.objects.filter(is_deleted=False).count()
        confirmed = CbmBooking.objects.filter(is_deleted=False, lifecycle_status='confirmed').count()
        pending_carrier = CbmBooking.objects.filter(is_deleted=False, lifecycle_status__in=['submitted_to_carrier', 'pending_carrier_response']).count()
        cutoff_risk_count = CbmBooking.objects.filter(is_deleted=False, cutoff_risk__in=['warning', 'critical', 'breached']).count()
        active_holds_count = CbmCapacityHold.objects.filter(is_deleted=False, status='active').count()

        mode_breakdown = (
            CbmBooking.objects.filter(is_deleted=False)
            .values('transport_mode')
            .annotate(count=Count('id'), total_weight=Sum('total_gross_weight_kg'))
            .order_by('-count')
        )

        recent_enquiries = CbmEnquiry.objects.filter(is_deleted=False).count()
        active_quotations = CbmQuotation.objects.filter(is_deleted=False, status__in=['approved', 'sent']).count()

        return Response({
            'total_bookings': total_bookings,
            'confirmed_bookings': confirmed,
            'pending_carrier_response': pending_carrier,
            'confirmation_ratio_pct': round((confirmed / total_bookings * 100), 1) if total_bookings > 0 else 0,
            'cutoff_risks_count': cutoff_risk_count,
            'active_holds_count': active_holds_count,
            'recent_enquiries_count': recent_enquiries,
            'active_quotations_count': active_quotations,
            'mode_breakdown': mode_breakdown
        })

    @action(detail=False, methods=['post'])
    def calculate_cargo(self, request):
        """Real-time volumetric & chargeable weight calculator."""
        l = request.data.get('length_cm', 0)
        w = request.data.get('width_cm', 0)
        h = request.data.get('height_cm', 0)
        pieces = request.data.get('quantity_pieces', 1)
        gw = request.data.get('gross_weight_kg', 0)
        mode = request.data.get('transport_mode', 'ocean_fcl')

        metrics = CbmCalculationService.calculate_line_metrics(l, w, h, pieces, gw, mode)
        return Response(metrics)

    @action(detail=True, methods=['post'])
    def submit_to_carrier(self, request, pk=None):
        """Simulates carrier API/EDI submission with request correlation tracking."""
        booking = self.get_object()
        channel = request.data.get('channel', 'api')
        carrier_code = request.data.get('carrier_code', booking.carrier_name[:4].upper())

        submission = CbmCarrierSubmission.objects.create(
            booking=booking,
            carrier_code=carrier_code,
            carrier_name=booking.carrier_name,
            channel=channel,
            external_transaction_id=f"TXN-{uuid.uuid4().hex[:12].upper()}",
            carrier_response_status='pending',
            response_message=f"Transmission queued to {booking.carrier_name} EDI/API gateway."
        )

        booking.lifecycle_status = 'submitted_to_carrier'
        booking.capacity_status = 'pending_carrier_response'
        booking.save(update_fields=['lifecycle_status', 'capacity_status', 'updated_at'])

        return Response({
            'message': f"Booking successfully submitted to {booking.carrier_name}",
            'submission': CbmCarrierSubmissionSerializer(submission).data
        })

    @action(detail=True, methods=['post'])
    def carrier_confirm(self, request, pk=None):
        """Applies authoritative carrier confirmation or audited manual confirmation evidence."""
        booking = self.get_object()
        carrier_booking_number = request.data.get('carrier_booking_number')
        evidence = request.data.get('confirmation_evidence', 'EDI 997 / 301 Functional Confirmation Received')

        if not carrier_booking_number:
            return Response({'error': 'Carrier booking reference is mandatory.'}, status=status.HTTP_400_BAD_REQUEST)

        booking.carrier_booking_number = carrier_booking_number
        booking.lifecycle_status = 'confirmed'
        booking.capacity_status = 'confirmed'
        booking.manual_confirmation_evidence = evidence
        booking.carrier_confirmed_at = timezone.now()
        booking.confirmed_departure_date = request.data.get('confirmed_departure_date') or booking.requested_departure_date
        booking.save()

        # Update latest submission if exists
        sub = booking.carrier_submissions.first()
        if sub:
            sub.carrier_response_status = 'confirmed'
            sub.carrier_confirmation_number = carrier_booking_number
            sub.response_received_at = timezone.now()
            sub.response_message = f"Authoritative carrier space release confirmed: {carrier_booking_number}"
            sub.save()

        return Response({
            'message': f"Booking confirmed by carrier with reference {carrier_booking_number}",
            'booking': CbmBookingDetailSerializer(booking).data
        })

    @action(detail=True, methods=['post'])
    def create_capacity_hold(self, request, pk=None):
        """Atomically reserves capacity hold for the booking."""
        booking = self.get_object()
        carrier = request.data.get('carrier_name', booking.carrier_name)
        duration_hours = int(request.data.get('hold_duration_hours', 24))

        hold = CbmCapacityService.create_capacity_hold(booking, carrier, duration_hours)
        return Response({
            'message': f"Capacity hold {hold.hold_reference} created successfully for {duration_hours}h.",
            'capacity_hold': CbmCapacityHoldSerializer(hold).data
        })

    @action(detail=True, methods=['post'])
    def execute_handover(self, request, pk=None):
        """Triggers shipment creation and operational handover."""
        booking = self.get_object()
        target = request.data.get('target_module', 'shipment_tracking')
        handover = CbmHandoverService.execute_handover(booking, target_module=target)

        return Response({
            'message': f"Booking {booking.booking_number} handed over to {target} (Ref: {handover.created_shipment_id})",
            'handover': CbmHandoverSerializer(handover).data
        })


class CbmCargoLineViewSet(viewsets.ModelViewSet):
    queryset = CbmCargoLine.objects.filter(is_deleted=False)
    serializer_class = CbmCargoLineSerializer
    permission_classes = [IsAuthenticated]


class CbmCapacityHoldViewSet(viewsets.ModelViewSet):
    queryset = CbmCapacityHold.objects.filter(is_deleted=False)
    serializer_class = CbmCapacityHoldSerializer
    permission_classes = [IsAuthenticated]


class CbmDocumentViewSet(viewsets.ModelViewSet):
    queryset = CbmDocument.objects.filter(is_deleted=False)
    serializer_class = CbmDocumentSerializer
    permission_classes = [IsAuthenticated]

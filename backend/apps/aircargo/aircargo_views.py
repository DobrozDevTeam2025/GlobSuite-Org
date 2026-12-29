from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import action
from django.db.models import Count, Sum, Avg, Q
from django.utils import timezone
from decimal import Decimal

from .aircargo_permissions import ScopedAircargoPermission
from .aircargo_models import (
    AircargoStation,
    AircargoPartner,
    AircargoEnquiry,
    AircargoQuotation,
    AircargoBooking,
    AircargoCargoLine,
    AircargoFlightSchedule,
    AircargoCapacityAllotment,
    AircargoMawb,
    AircargoHawb,
    AircargoWarehouseReceipt,
    AircargoScreening,
    AircargoDangerousGoods,
    AircargoUld,
    AircargoManifest,
    AircargoFlightEvent,
    AircargoCustomsDeclaration,
    AircargoDeliveryPod,
    AircargoIrregularity,
    AircargoChargeLine,
    AircargoDocument,
)
from .aircargo_serializers import (
    AircargoStationSerializer,
    AircargoPartnerSerializer,
    AircargoEnquirySerializer,
    AircargoQuotationSerializer,
    AircargoBookingSerializer,
    AircargoCargoLineSerializer,
    AircargoFlightScheduleSerializer,
    AircargoCapacityAllotmentSerializer,
    AircargoMawbSerializer,
    AircargoHawbSerializer,
    AircargoWarehouseReceiptSerializer,
    AircargoScreeningSerializer,
    AircargoDangerousGoodsSerializer,
    AircargoUldSerializer,
    AircargoManifestSerializer,
    AircargoFlightEventSerializer,
    AircargoCustomsDeclarationSerializer,
    AircargoDeliveryPodSerializer,
    AircargoIrregularitySerializer,
    AircargoChargeLineSerializer,
    AircargoDocumentSerializer,
)
from .aircargo_services import AircargoWeightService, AircargoMawbValidator, AircargoCapacityService


class AircargoStationViewSet(viewsets.ModelViewSet):
    queryset = AircargoStation.objects.all().order_by('iata_code')
    serializer_class = AircargoStationSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    search_fields = ['iata_code', 'icao_code', 'name', 'city', 'country']
    filterset_fields = ['is_hub', 'is_active', 'country']


class AircargoPartnerViewSet(viewsets.ModelViewSet):
    queryset = AircargoPartner.objects.all().order_by('company_name')
    serializer_class = AircargoPartnerSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    search_fields = ['partner_code', 'company_name', 'iata_airline_code', 'airline_prefix']
    filterset_fields = ['partner_type', 'is_active', 'country']


class AircargoEnquiryViewSet(viewsets.ModelViewSet):
    queryset = AircargoEnquiry.objects.all().order_by('-created_at')
    serializer_class = AircargoEnquirySerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    search_fields = ['enquiry_number', 'commodity_summary']
    filterset_fields = ['status', 'service_level', 'customer']


class AircargoQuotationViewSet(viewsets.ModelViewSet):
    queryset = AircargoQuotation.objects.all().order_by('-created_at')
    serializer_class = AircargoQuotationSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['enquiry', 'airline', 'approval_status']


class AircargoBookingViewSet(viewsets.ModelViewSet):
    queryset = AircargoBooking.objects.all().order_by('-created_at')
    serializer_class = AircargoBookingSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    search_fields = ['booking_reference', 'commodity_summary', 'customer__company_name']
    filterset_fields = ['status', 'booking_type', 'service_level', 'airline', 'origin_station', 'destination_station']

    @action(detail=False, methods=['post'], url_path='calculate-weight')
    def calculate_weight(self, request):
        length = request.data.get('length_cm', 100)
        width = request.data.get('width_cm', 80)
        height = request.data.get('height_cm', 120)
        pieces = request.data.get('piece_count', 1)
        gross = request.data.get('gross_weight_kg', 150)
        divisor = request.data.get('volumetric_divisor', 6000)

        calc = AircargoWeightService.calculate_line_weights(
            length, width, height, pieces, gross, divisor
        )
        return Response({'status': 'SUCCESS', 'data': calc})

    @action(detail=False, methods=['post'], url_path='validate-mawb')
    def validate_mawb(self, request):
        mawb_number = request.data.get('mawb_number', '')
        is_valid, msg = AircargoMawbValidator.validate_mawb_number(mawb_number)
        return Response({
            'status': 'SUCCESS' if is_valid else 'INVALID',
            'is_valid': is_valid,
            'message': msg
        })


class AircargoCargoLineViewSet(viewsets.ModelViewSet):
    queryset = AircargoCargoLine.objects.all().order_by('line_number')
    serializer_class = AircargoCargoLineSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['booking', 'package_type']


class AircargoFlightScheduleViewSet(viewsets.ModelViewSet):
    queryset = AircargoFlightSchedule.objects.all().order_by('scheduled_departure')
    serializer_class = AircargoFlightScheduleSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    search_fields = ['flight_number', 'operating_carrier']
    filterset_fields = ['airline', 'origin_station', 'destination_station', 'is_active']


class AircargoCapacityAllotmentViewSet(viewsets.ModelViewSet):
    queryset = AircargoCapacityAllotment.objects.all().order_by('-validity_start')
    serializer_class = AircargoCapacityAllotmentSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['airline', 'station', 'status']


class AircargoMawbViewSet(viewsets.ModelViewSet):
    queryset = AircargoMawb.objects.all().order_by('-created_at')
    serializer_class = AircargoMawbSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    search_fields = ['mawb_number', 'nature_and_quantity_of_goods', 'flight_number']
    filterset_fields = ['document_status', 'airline', 'origin_station', 'destination_station']

    @action(detail=False, methods=['post'], url_path='validate-mawb')
    def validate_mawb(self, request):
        mawb_number = request.data.get('mawb_number', '')
        is_valid, msg = AircargoMawbValidator.validate_mawb_number(mawb_number)
        return Response({
            'status': 'SUCCESS' if is_valid else 'INVALID',
            'is_valid': is_valid,
            'message': msg
        })


class AircargoHawbViewSet(viewsets.ModelViewSet):
    queryset = AircargoHawb.objects.all().order_by('-created_at')
    serializer_class = AircargoHawbSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    search_fields = ['hawb_number', 'nature_of_goods']
    filterset_fields = ['mawb', 'document_status']


class AircargoWarehouseReceiptViewSet(viewsets.ModelViewSet):
    queryset = AircargoWarehouseReceipt.objects.all().order_by('-received_at')
    serializer_class = AircargoWarehouseReceiptSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['booking', 'receiving_station', 'has_discrepancy']


class AircargoScreeningViewSet(viewsets.ModelViewSet):
    queryset = AircargoScreening.objects.all().order_by('-screened_at')
    serializer_class = AircargoScreeningSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['booking', 'screening_station', 'screening_result', 'screening_method']


class AircargoDangerousGoodsViewSet(viewsets.ModelViewSet):
    queryset = AircargoDangerousGoods.objects.all().order_by('-created_at')
    serializer_class = AircargoDangerousGoodsSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    search_fields = ['declaration_reference', 'un_number', 'proper_shipping_name']
    filterset_fields = ['booking', 'dg_class_division', 'review_status']


class AircargoUldViewSet(viewsets.ModelViewSet):
    queryset = AircargoUld.objects.all().order_by('uld_number')
    serializer_class = AircargoUldSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    search_fields = ['uld_number', 'position_code']
    filterset_fields = ['airline', 'station', 'build_up_status', 'uld_type']


class AircargoManifestViewSet(viewsets.ModelViewSet):
    queryset = AircargoManifest.objects.all().order_by('-manifested_at')
    serializer_class = AircargoManifestSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['flight_schedule', 'manifest_status', 'departure_station', 'arrival_station']


class AircargoFlightEventViewSet(viewsets.ModelViewSet):
    queryset = AircargoFlightEvent.objects.all().order_by('-event_timestamp')
    serializer_class = AircargoFlightEventSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['flight_schedule', 'location_station', 'event_type']


class AircargoCustomsDeclarationViewSet(viewsets.ModelViewSet):
    queryset = AircargoCustomsDeclaration.objects.all().order_by('-created_at')
    serializer_class = AircargoCustomsDeclarationSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['booking', 'station', 'customs_status', 'declaration_type']


class AircargoDeliveryPodViewSet(viewsets.ModelViewSet):
    queryset = AircargoDeliveryPod.objects.all().order_by('-delivered_at')
    serializer_class = AircargoDeliveryPodSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['booking', 'delivery_station', 'delivery_status']


class AircargoIrregularityViewSet(viewsets.ModelViewSet):
    queryset = AircargoIrregularity.objects.all().order_by('-created_at')
    serializer_class = AircargoIrregularitySerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['booking', 'irregularity_type', 'severity', 'case_status']


class AircargoChargeLineViewSet(viewsets.ModelViewSet):
    queryset = AircargoChargeLine.objects.all().order_by('id')
    serializer_class = AircargoChargeLineSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['booking', 'charge_type', 'is_prepaid']


class AircargoDocumentViewSet(viewsets.ModelViewSet):
    queryset = AircargoDocument.objects.all().order_by('-uploaded_at')
    serializer_class = AircargoDocumentSerializer
    permission_classes = [permissions.IsAuthenticated, ScopedAircargoPermission]
    filterset_fields = ['booking', 'document_type', 'verification_status']


class AircargoExecutiveMetricsView(APIView):
    """
    Returns real-time air cargo operational and financial control tower metrics.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        total_bookings = AircargoBooking.objects.count()
        confirmed_space = AircargoBooking.objects.filter(status__in=['CONFIRMED', 'READY_FOR_CARRIAGE', 'DEPARTED', 'ARRIVED', 'DELIVERED']).count()
        ready_for_carriage = AircargoBooking.objects.filter(status='READY_FOR_CARRIAGE').count()
        departed_flights = AircargoBooking.objects.filter(status='DEPARTED').count()
        delivered = AircargoBooking.objects.filter(status='DELIVERED').count()

        total_weight = AircargoBooking.objects.aggregate(sum=Sum('chargeable_weight_kg'))['sum'] or Decimal('0.00')
        active_ulds = AircargoUld.objects.filter(build_up_status__in=['IN_BUILD_UP', 'COMPLETED_AND_NETTED', 'LOADED_ON_AIRCRAFT']).count()
        open_irregularities = AircargoIrregularity.objects.filter(case_status__in=['OPEN', 'INVESTIGATING']).count()
        screened_count = AircargoScreening.objects.filter(screening_result='CLEARED').count()
        dg_count = AircargoDangerousGoods.objects.filter(review_status='APPROVED').count()

        total_mawbs = AircargoMawb.objects.count()
        total_hawbs = AircargoHawb.objects.count()

        finance = AircargoChargeLine.objects.aggregate(
            total_sell=Sum('sell_amount_usd'),
            total_buy=Sum('buy_amount_usd'),
            total_margin=Sum('margin_usd')
        )

        return Response({
            'overview': {
                'total_bookings': total_bookings,
                'confirmed_space': confirmed_space,
                'space_confirmation_pct': round((confirmed_space / total_bookings * 100), 1) if total_bookings > 0 else 100.0,
                'ready_for_carriage': ready_for_carriage,
                'departed_flights': departed_flights,
                'delivered': delivered,
                'total_chargeable_weight_kg': float(total_weight),
                'active_ulds': active_ulds,
                'open_irregularities': open_irregularities,
                'screened_count': screened_count,
                'dg_approved_count': dg_count,
                'total_mawbs': total_mawbs,
                'total_hawbs': total_hawbs,
            },
            'financials': {
                'total_sell_revenue': float(finance['total_sell'] or 0),
                'total_buy_cost': float(finance['total_buy'] or 0),
                'net_freight_margin': float(finance['total_margin'] or 0),
            },
            'recent_flight_events': AircargoFlightEventSerializer(
                AircargoFlightEvent.objects.order_by('-event_timestamp')[:6],
                many=True
            ).data,
            'recent_screenings': AircargoScreeningSerializer(
                AircargoScreening.objects.order_by('-screened_at')[:5],
                many=True
            ).data,
        })

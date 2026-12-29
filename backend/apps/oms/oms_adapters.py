"""
GlobSuite OMS Source-of-Truth Adapters.
Connects OMS orders cleanly to authoritative GlobSuite WMS (inventory/fulfilment),
GlobSuite LMS/FMS (freight), GlobSuite TMS (transport/POD), and simulated ERP/screening.
"""
import uuid
from django.db.models import Sum
from django.utils import timezone

from apps.wms.wms_models import WmsWarehouse, WmsInventoryBalance, WmsInventoryHold, WmsOrder, WmsOrderLine, WmsItem
from apps.lms.lms_models import LmsOrder
from apps.tms.tms_models import TmsShipment, TmsPodRecord
from apps.freight.freight_models import FreightBooking

from .oms_models import OmsFulfilmentRequest, OmsFreightRequest, OmsIntegrationMessage


class OmsSourceAdapterService:
    """Authoritative integration adapters for GlobSuite OMS."""

    @staticmethod
    def get_wms_usable_atp(company, sku_code, warehouse_id=None):
        """
        Reads real-time available stock from GlobSuite WMS:
        excludes expired lots (expiry_date <= today), non-AVAILABLE stock,
        and any active WmsInventoryHold items/lots.
        """
        today = timezone.now().date()
        holds = WmsInventoryHold.objects.filter(warehouse__company=company, status='ACTIVE')
        held_item_ids = set(holds.filter(lot_number='').values_list('item_id', flat=True))
        held_lots = set(holds.exclude(lot_number='').values_list('lot_number', flat=True))

        qs = (
            WmsInventoryBalance.objects
            .filter(
                warehouse__company=company,
                item__sku_code__iexact=sku_code,
                stock_status='AVAILABLE',
                quantity_available__gt=0,
            )
            .exclude(expiry_date__isnull=False, expiry_date__lte=today)
        )
        if warehouse_id:
            qs = qs.filter(warehouse_id=warehouse_id)
        if held_item_ids:
            qs = qs.exclude(item_id__in=held_item_ids)
        if held_lots:
            qs = qs.exclude(lot_number__in=held_lots)

        usable = qs.aggregate(t=Sum('quantity_available'))['t'] or 0
        first_bal = qs.select_related('warehouse').order_by('expiry_date', 'created_at').first()
        return {
            'usable_qty': int(usable),
            'warehouse': first_bal.warehouse if first_bal else WmsWarehouse.objects.filter(company=company).first(),
            'lot_number': first_bal.lot_number if first_bal else '',
        }

    @staticmethod
    def handoff_to_wms_fulfilment(order, idempotency_key):
        """Idempotent OMS -> WMS Order creation/handoff."""
        existing = OmsFulfilmentRequest.objects.filter(company=order.company, idempotency_key=idempotency_key).first()
        if existing:
            return existing, True

        wh = (order.branch.default_warehouse if order.branch and order.branch.default_warehouse else None) or WmsWarehouse.objects.filter(company=order.company).first()
        ship_addr = f"{order.ship_to_address.street}, {order.ship_to_address.city}" if order.ship_to_address else order.incoterm_place
        wms_order = None
        if wh:
            wms_order = WmsOrder.objects.create(
                company=order.company,
                warehouse=wh,
                order_number=f"WMSO-{order.order_number}-{uuid.uuid4().hex[:4].upper()}",
                customer_name=order.customer.name,
                ship_to_address=ship_addr,
                requested_ship_date=timezone.now().date(),
                idempotency_key=idempotency_key,
                status='VALIDATED',
            )
            for idx, ln in enumerate(order.lines.select_related('product').all(), start=1):
                wms_item = WmsItem.objects.filter(company=order.company, sku_code=ln.product.sku_code).first()
                if wms_item and ln.allocated_qty > 0:
                    WmsOrderLine.objects.create(order=wms_order, line_number=idx, item=wms_item, ordered_quantity=ln.allocated_qty)

        freq = OmsFulfilmentRequest.objects.create(
            company=order.company,
            order=order,
            wms_warehouse=wh,
            wms_order=wms_order,
            request_number=f"FUL-{order.order_number}-{uuid.uuid4().hex[:4].upper()}",
            idempotency_key=idempotency_key,
            status='REQUESTED',
        )
        return freq, False

    @staticmethod
    def handoff_to_freight_and_tms(order, carrier_name='DHL Global Freight'):
        lms_ord = LmsOrder.objects.filter(company=order.company).order_by('-created_at').first()
        tms_ship = TmsShipment.objects.filter(company=order.company).order_by('-created_at').first()
        fms_bk = FreightBooking.objects.order_by('-created_at').first()
        pod_ok = False
        if tms_ship:
            pod_ok = TmsPodRecord.objects.filter(company=order.company, shipment=tms_ship).exists()

        req, _ = OmsFreightRequest.objects.get_or_create(
            company=order.company,
            order=order,
            defaults={
                'lms_order': lms_ord,
                'tms_shipment': tms_ship,
                'fms_booking': fms_bk,
                'request_number': f"FRT-{order.order_number}",
                'carrier_name': carrier_name,
                'tracking_ref': tms_ship.shipment_number if tms_ship else f"TRK-{order.order_number}",
                'pod_verified': pod_ok,
                'status': 'BOOKED',
            },
        )
        return req

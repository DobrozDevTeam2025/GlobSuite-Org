"""
GlobSuite SCM Source-of-Truth Adapters.
Queries GlobSuite WMS (inventory/holds/ASNs), LMS (orchestration),
and TMS (shipments/POD) without duplicating inventory or GL ledgers.
"""
import uuid
from django.db.models import Sum
from django.utils import timezone

from apps.wms.wms_models import WmsWarehouse, WmsInventoryBalance, WmsInventoryHold, WmsAsn
from apps.lms.lms_models import LmsOrder, LmsLocation, LmsCustomer as LmsCustModel
from apps.tms.tms_models import TmsShipment

from .scm_models import ScmShipmentRef, ScmIntegrationEvent


class ScmSourceAdapterService:
    """Connects SCM planning & procurement to authoritative WMS, LMS, TMS & ERP systems."""

    @staticmethod
    def get_wms_usable_stock(company, sku_code):
        """
        Inspect authoritative WMS available stock for sku_code:
        excludes EXPIRED batches (expiry_date <= today), non-AVAILABLE statuses,
        and active WmsInventoryHold items/lots.
        """
        today = timezone.now().date()
        held_item_ids = set(
            WmsInventoryHold.objects.filter(
                warehouse__company=company, status='ACTIVE', lot_number=''
            ).values_list('item_id', flat=True)
        )
        held_lots = set(
            WmsInventoryHold.objects.filter(
                warehouse__company=company, status='ACTIVE'
            ).exclude(lot_number='').values_list('lot_number', flat=True)
        )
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
        if held_item_ids:
            qs = qs.exclude(item_id__in=held_item_ids)
        if held_lots:
            qs = qs.exclude(lot_number__in=held_lots)

        usable = qs.aggregate(total=Sum('quantity_available'))['total'] or 0
        held = WmsInventoryBalance.objects.filter(
            warehouse__company=company, item__sku_code__iexact=sku_code
        ).exclude(stock_status='AVAILABLE').aggregate(total=Sum('quantity_on_hand'))['total'] or 0
        return {'usable_available_qty': usable, 'quarantined_or_held_qty': held}

    @staticmethod
    def create_wms_asn_from_po(po, actor=None):
        """Create linked WMS ASN record when supplier submits ASN on SCM PO."""
        wh = po.plant.linked_wms_warehouse or WmsWarehouse.objects.filter(company=po.company).first()
        if not wh:
            return None
        asn = WmsAsn.objects.create(
            company=po.company,
            warehouse=wh,
            asn_number=f"ASN-{po.po_number}-{uuid.uuid4().hex[:4].upper()}",
            supplier_name=po.supplier.name,
            po_number=po.po_number,
            expected_delivery_date=timezone.now().date(),
            status='CONFIRMED',
        )
        return asn

    @staticmethod
    def link_execution_shipment(customer_order=None, purchase_order=None, lms_order_id=None, tms_shipment_id=None):
        company = customer_order.company if customer_order else purchase_order.company
        lms_ord = LmsOrder.objects.filter(id=lms_order_id, company=company).first() if lms_order_id else LmsOrder.objects.filter(company=company).first()
        tms_ship = TmsShipment.objects.filter(id=tms_shipment_id, company=company).first() if tms_shipment_id else TmsShipment.objects.filter(company=company).first()
        ext_ref = (lms_ord.order_number if lms_ord else (tms_ship.shipment_number if tms_ship else f"SHP-{uuid.uuid4().hex[:6].upper()}"))
        ref, _ = ScmShipmentRef.objects.get_or_create(
            company=company,
            customer_order=customer_order,
            purchase_order=purchase_order,
            external_shipment_ref=ext_ref,
            defaults={
                'lms_order': lms_ord,
                'tms_shipment': tms_ship,
                'mode': lms_ord.mode_mix if lms_ord else 'MULTIMODAL',
                'current_status': lms_ord.status if lms_ord else 'PLANNED',
            },
        )
        return ref

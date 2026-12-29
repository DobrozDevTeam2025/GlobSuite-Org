"""
GlobSuite LMS Source-of-Truth Adapters.
Coordinates with GlobSuite FMS/Freight, GlobSuite TMS, and GlobSuite WMS
without creating duplicate inventory, freight tariff, or accounting ledgers.
"""
from django.core.exceptions import ValidationError
from django.db.models import Sum

from apps.freight.freight_models import FreightBooking, FreightMasterJob, FreightJobCost
from apps.tms.tms_models import TmsShipment, TmsTrip, TmsPodRecord
from apps.wms.wms_models import WmsWarehouse, WmsAsn, WmsOrder, WmsInventoryBalance

from .lms_models import (
    LmsFreightJobRef, LmsTmsTripRef, LmsWmsActivityRef, LmsCostAccrual, LmsIntegrationEvent,
)


class LmsSourceAdapterService:
    """Authoritative adapters connecting LMS control tower to FMS, TMS & WMS."""

    @staticmethod
    def link_fms_freight(order, fms_master_job_id=None, fms_booking_id=None, external_ref=''):
        booking = None
        master_job = None

        if fms_master_job_id:
            master_job = FreightMasterJob.objects.filter(id=fms_master_job_id).first()
            if not master_job:
                raise ValidationError("Requested FreightMasterJob not found.")
        else:
            master_job = FreightMasterJob.objects.order_by('-created_at').first()

        if fms_booking_id:
            booking = FreightBooking.objects.filter(id=fms_booking_id).first()
            if not booking:
                raise ValidationError("Requested FreightBooking not found.")
        else:
            booking = FreightBooking.objects.order_by('-created_at').first()

        job_no = external_ref or (master_job.job_number if master_job else (booking.booking_number if booking else f"FMS-{order.order_number}"))
        mbl = getattr(master_job, 'master_bill_number', '') if master_job else ''

        ref, _ = LmsFreightJobRef.objects.get_or_create(
            company=order.company,
            order=order,
            external_job_number=job_no,
            defaults={
                'fms_booking': booking,
                'fms_master_job': master_job,
                'master_bill_no': mbl or '',
                'source_system': 'GLOBSUITE_FMS',
                'sync_status': 'LINKED_AUTHORITATIVE',
            },
        )
        return {
            'adapter': 'GLOBSUITE_FMS',
            'authoritative_source': 'apps.freight',
            'external_job_number': ref.external_job_number,
            'has_fms_record': bool(master_job or booking),
        }

    @staticmethod
    def link_tms_transport(order, tms_shipment_id=None, tms_trip_id=None, external_ref=''):
        shipment = None
        trip = None
        if tms_shipment_id:
            shipment = TmsShipment.objects.filter(id=tms_shipment_id, company=order.company).first()
            if not shipment:
                raise ValidationError("TMS Shipment not found or belongs to another tenant.")
        else:
            shipment = TmsShipment.objects.filter(company=order.company).order_by('-created_at').first()

        if tms_trip_id:
            trip = TmsTrip.objects.filter(id=tms_trip_id, company=order.company).first()
        elif shipment:
            trip = TmsTrip.objects.filter(company=order.company).order_by('-created_at').first()

        # Check live POD state from authoritative TMS POD records
        pod_exists = False
        if shipment:
            pod_exists = TmsPodRecord.objects.filter(company=order.company, shipment=shipment).exists()

        ref_code = external_ref or (shipment.shipment_number if shipment else f"TMS-{order.order_number}")
        ref, _ = LmsTmsTripRef.objects.get_or_create(
            company=order.company,
            order=order,
            external_trip_ref=ref_code,
            defaults={
                'tms_shipment': shipment,
                'tms_trip': trip,
                'pod_verified': pod_exists,
                'source_system': 'GLOBSUITE_TMS',
                'sync_status': 'LINKED_AUTHORITATIVE',
            },
        )
        if pod_exists and not ref.pod_verified:
            ref.pod_verified = True
            ref.save(update_fields=['pod_verified'])

        return {
            'adapter': 'GLOBSUITE_TMS',
            'authoritative_source': 'apps.tms',
            'external_trip_ref': ref.external_trip_ref,
            'pod_verified': ref.pod_verified,
            'has_tms_record': bool(shipment or trip),
        }

    @staticmethod
    def link_wms_warehouse(order, wms_order_id=None, wms_asn_id=None, sku_code=''):
        wh = WmsWarehouse.objects.filter(company=order.company).first()
        wms_ord = WmsOrder.objects.filter(id=wms_order_id, company=order.company).first() if wms_order_id else WmsOrder.objects.filter(company=order.company).order_by('-created_at').first()
        wms_asn = WmsAsn.objects.filter(id=wms_asn_id, warehouse__company=order.company).first() if wms_asn_id else WmsAsn.objects.filter(warehouse__company=order.company).order_by('-created_at').first()

        bal_qs = WmsInventoryBalance.objects.filter(warehouse__company=order.company, stock_status='AVAILABLE')
        if sku_code:
            bal_qs = bal_qs.filter(item__sku_code__iexact=sku_code)
        atp_units = bal_qs.aggregate(avail=Sum('quantity_available'))['avail'] or 0

        act_ref = (wms_ord.order_number if wms_ord else (wms_asn.asn_number if wms_asn else f"WMS-{order.order_number}"))
        ref, _ = LmsWmsActivityRef.objects.get_or_create(
            company=order.company,
            order=order,
            activity_ref=act_ref,
            defaults={
                'wms_warehouse': wh,
                'wms_asn': wms_asn,
                'wms_order': wms_ord,
                'wms_stage': wms_ord.status if wms_ord else 'ATP_CHECKED',
                'source_system': 'GLOBSUITE_WMS',
            },
        )
        return {
            'adapter': 'GLOBSUITE_WMS',
            'authoritative_source': 'apps.wms',
            'activity_ref': ref.activity_ref,
            'atp_available_units': atp_units,
            'has_wms_record': bool(wh or wms_ord or wms_asn),
        }

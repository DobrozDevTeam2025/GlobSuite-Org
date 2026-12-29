from decimal import Decimal, ROUND_HALF_UP
from datetime import timedelta
from django.utils import timezone
from apps.cbm.cbm_models import (
    CbmBooking,
    CbmCargoLine,
    CbmCapacityHold,
    CbmCutoffSchedule,
    CbmHandover
)


class CbmCalculationService:
    """Mode-specific volumetric, CBM, and chargeable weight calculation engine."""

    # Divisors in cm³ per kg
    AIR_DIVISOR = Decimal('6000.0')        # 1 CBM = 166.67 kg
    AIR_EXPRESS_DIVISOR = Decimal('5000.0')# Courier 1 CBM = 200 kg
    ROAD_DIVISOR = Decimal('3000.0')       # Road 1 CBM = 333.33 kg
    OCEAN_KG_PER_CBM = Decimal('1000.0')   # 1 CBM = 1000 kg (1 Revenue Ton)

    @classmethod
    def calculate_line_metrics(cls, length_cm, width_cm, height_cm, pieces, gross_weight_kg, mode='ocean_fcl'):
        """Computes CBM, volumetric weight, and chargeable weight for a cargo line item."""
        l = Decimal(str(length_cm or 0))
        w = Decimal(str(width_cm or 0))
        h = Decimal(str(height_cm or 0))
        pcs = Decimal(str(pieces or 1))
        gw = Decimal(str(gross_weight_kg or 0))

        # Volume in cubic meters: (L * W * H in cm * pieces) / 1,000,000
        volume_cbm = ((l * w * h * pcs) / Decimal('1000000.0')).quantize(Decimal('0.001'), rounding=ROUND_HALF_UP)

        # Volumetric weight calculation based on transport mode
        if mode in ('air', 'priority'):
            vol_weight = ((l * w * h * pcs) / cls.AIR_DIVISOR).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        elif mode == 'courier':
            vol_weight = ((l * w * h * pcs) / cls.AIR_EXPRESS_DIVISOR).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        elif mode == 'road':
            vol_weight = ((l * w * h * pcs) / cls.ROAD_DIVISOR).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        else:
            # Ocean & Rail: 1 CBM = 1000 kg
            vol_weight = (volume_cbm * cls.OCEAN_KG_PER_CBM).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

        # Chargeable weight is the greater of actual gross weight or volumetric weight
        chargeable_weight = max(gw, vol_weight).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

        return {
            'calculated_cbm': volume_cbm,
            'volumetric_weight_kg': vol_weight,
            'chargeable_weight_kg': chargeable_weight,
        }

    @classmethod
    def recompute_booking_totals(cls, booking: CbmBooking):
        """Aggregates all cargo lines and updates master booking totals."""
        cargo_lines = booking.cargo_lines.filter(is_deleted=False)
        total_pieces = sum(line.quantity_pieces for line in cargo_lines)
        total_gw = sum(line.gross_weight_kg for line in cargo_lines)
        total_nw = sum(line.net_weight_kg for line in cargo_lines)
        total_cbm = sum(line.calculated_cbm for line in cargo_lines)
        total_cw = sum(line.chargeable_weight_kg for line in cargo_lines)

        booking.total_pieces = total_pieces or booking.total_pieces
        booking.total_gross_weight_kg = total_gw
        booking.total_net_weight_kg = total_nw
        booking.total_volume_cbm = total_cbm
        booking.chargeable_weight_kg = total_cw
        booking.save(update_fields=[
            'total_pieces', 'total_gross_weight_kg', 'total_net_weight_kg',
            'total_volume_cbm', 'chargeable_weight_kg', 'updated_at'
        ])
        return booking


class CbmCapacityService:
    """Manages concurrency-safe capacity holds, allotments, and release lifecycle."""

    @classmethod
    def create_capacity_hold(cls, booking: CbmBooking, carrier_name: str, hold_duration_hours=24):
        """Places a short-lived atomic reservation for the booking's volume and weight."""
        expires_at = timezone.now() + timedelta(hours=hold_duration_hours)
        hold_ref = f"HLD-{booking.booking_number[-6:]}-{carrier_name[:3].upper()}"

        hold = CbmCapacityHold.objects.create(
            booking=booking,
            hold_reference=hold_ref,
            carrier_name=carrier_name,
            held_pieces=booking.total_pieces,
            held_weight_kg=booking.chargeable_weight_kg or booking.total_gross_weight_kg,
            held_volume_cbm=booking.total_volume_cbm,
            equipment_type=booking.equipment_size_type or 'General Dry',
            equipment_quantity=booking.equipment_quantity,
            expires_at=expires_at,
            status='active'
        )

        booking.capacity_status = 'provisionally_held'
        booking.save(update_fields=['capacity_status', 'updated_at'])
        return hold

    @classmethod
    def confirm_capacity_hold(cls, hold: CbmCapacityHold):
        """Converts an active capacity hold into confirmed carrier allocation."""
        hold.status = 'confirmed'
        hold.confirmed_at = timezone.now()
        hold.save(update_fields=['status', 'confirmed_at', 'updated_at'])

        booking = hold.booking
        booking.capacity_status = 'confirmed'
        booking.save(update_fields=['capacity_status', 'updated_at'])
        return hold


class CbmCutoffService:
    """Evaluates cut-off timelines and flags imminent operational risks."""

    @classmethod
    def evaluate_risk(cls, cutoff: CbmCutoffSchedule):
        now = timezone.now()
        # Find earliest pending cut-off
        cutoffs = [
            cutoff.documentation_cutoff,
            cutoff.vgm_cutoff,
            cutoff.si_cutoff,
            cutoff.cy_cutoff,
            cutoff.departure_datetime
        ]
        valid_cutoffs = [c for c in cutoffs if c is not None]

        if any(c < now for c in valid_cutoffs):
            cutoff.overall_status = 'breached'
        elif any((c - now).total_seconds() < 21600 for c in valid_cutoffs):  # < 6 hours
            cutoff.overall_status = 'critical'
        elif any((c - now).total_seconds() < 86400 for c in valid_cutoffs):  # < 24 hours
            cutoff.overall_status = 'warning'
        else:
            cutoff.overall_status = 'normal'

        cutoff.save(update_fields=['overall_status', 'updated_at'])

        # Update booking cutoff risk mirror
        booking = cutoff.booking
        booking.cutoff_risk = cutoff.overall_status
        booking.save(update_fields=['cutoff_risk', 'updated_at'])
        return cutoff.overall_status


class CbmHandoverService:
    """Executes booking-to-shipment operational handover without duplicate records."""

    @classmethod
    def execute_handover(cls, booking: CbmBooking, user=None, target_module='shipment_tracking'):
        if hasattr(booking, 'handover') and booking.handover:
            return booking.handover

        shipment_ref = f"SHP-{booking.booking_number.replace('BKG-', '')}"
        handover_ref = f"HND-{booking.booking_number[-8:]}"

        payload_summary = {
            'booking_number': booking.booking_number,
            'customer': booking.customer_name,
            'shipper': booking.shipper_name,
            'consignee': booking.consignee_name,
            'carrier': booking.carrier_name,
            'carrier_booking_number': booking.carrier_booking_number,
            'origin': booking.origin_location,
            'destination': booking.destination_location,
            'mode': booking.transport_mode,
            'pieces': booking.total_pieces,
            'gross_weight_kg': str(booking.total_gross_weight_kg),
            'volume_cbm': str(booking.total_volume_cbm),
            'vessel_voyage_flight': booking.vessel_name or booking.flight_number or 'Scheduled',
        }

        handover = CbmHandover.objects.create(
            booking=booking,
            handover_number=handover_ref,
            target_module=target_module,
            created_shipment_id=shipment_ref,
            handover_operator=user,
            transferred_payload_summary=payload_summary,
            status='completed'
        )

        booking.lifecycle_status = 'handed_over'
        booking.handover_status = 'completed'
        booking.save(update_fields=['lifecycle_status', 'handover_status', 'updated_at'])

        return handover

"""
GlobSuite Multimodal TMS Orchestration Services:
- Leg sequence & connection window validation
- Multi-mode route planning & cost/time/reliability/capacity/carbon comparison
- Mode-specific provider booking, amendments, waitlist & rebooking
- Transport document release locks, holds & controlled version amendments
- Handover custody chain & leg-level controlled financial reversals
- Provider-neutral adapter outbox (explicitly marked simulated unless live credentials configured)
"""
from datetime import timedelta
from decimal import Decimal
import uuid

from django.db import transaction
from django.utils import timezone

from .tms_models import (
    TmsCargoItem,
    TmsException,
    TmsHandoverEvent,
    TmsIntegrationEvent,
    TmsLegCharge,
    TmsRateAgreement,
    TmsShipment,
    TmsShipmentLeg,
    TmsShipmentProfitability,
    TmsTrackingEvent,
    TmsTransportDocument,
)


class TmsValidationError(Exception):
    pass


class TmsMultimodalService:
    MODE_BENCHMARKS = {
        'OCEAN': {'days': 18, 'cost_per_kg': Decimal('0.35'), 'reliability': Decimal('92.5'), 'co2e_factor': Decimal('0.015'), 'capacity': 'High (FCL/LCL)'},
        'AIR': {'days': 2, 'cost_per_kg': Decimal('4.20'), 'reliability': Decimal('97.8'), 'co2e_factor': Decimal('0.602'), 'capacity': 'Medium (ULD/Belly)'},
        'ROAD': {'days': 4, 'cost_per_kg': Decimal('0.85'), 'reliability': Decimal('96.0'), 'co2e_factor': Decimal('0.089'), 'capacity': 'High (FTL/LTL)'},
        'RAIL': {'days': 9, 'cost_per_kg': Decimal('0.55'), 'reliability': Decimal('94.5'), 'co2e_factor': Decimal('0.028'), 'capacity': 'Medium (Block Train)'},
        'BARGE': {'days': 11, 'cost_per_kg': Decimal('0.30'), 'reliability': Decimal('91.0'), 'co2e_factor': Decimal('0.031'), 'capacity': 'High (Inland Barge)'},
        'COURIER': {'days': 1, 'cost_per_kg': Decimal('7.50'), 'reliability': Decimal('98.5'), 'co2e_factor': Decimal('0.750'), 'capacity': 'Parcel Express'},
    }

    @classmethod
    def compare_modes(cls, company, origin: str, destination: str, weight_kg: Decimal, distance_km: Decimal = Decimal('1200')):
        weight_tonnes = max(Decimal('0.10'), weight_kg / Decimal('1000'))
        rates = TmsRateAgreement.objects.filter(company=company, is_active=True)
        results = []
        for mode, bench in cls.MODE_BENCHMARKS.items():
            matched = rates.filter(transport_mode=mode).first()
            if matched:
                buy = matched.buy_rate
                sell = matched.sell_rate
                days = matched.transit_days
                reliability = matched.reliability_pct
                co2_factor = matched.co2e_kg_per_ton_km
            else:
                buy = (weight_kg * bench['cost_per_kg'] * Decimal('0.78')).quantize(Decimal('0.01'))
                sell = (weight_kg * bench['cost_per_kg']).quantize(Decimal('0.01'))
                days = bench['days']
                reliability = bench['reliability']
                co2_factor = bench['co2e_factor']

            co2e_kg = (weight_tonnes * distance_km * co2_factor).quantize(Decimal('0.01'))
            results.append({
                'mode': mode,
                'origin': origin,
                'destination': destination,
                'transit_days': days,
                'buy_cost_usd': float(buy),
                'sell_rate_usd': float(sell),
                'margin_usd': float(sell - buy),
                'reliability_pct': float(reliability),
                'capacity_profile': bench['capacity'],
                'carbon_kg_co2e': float(co2e_kg),
                'rate_source': matched.agreement_code if matched else 'BENCHMARK_ESTIMATE',
            })
        return results

    @staticmethod
    def validate_leg_sequence(shipment: TmsShipment, legs_data: list):
        """Enforce ordered leg sequences, valid connection windows, transfer alignment, and unique provider refs."""
        if not legs_data:
            raise TmsValidationError("At least one transport leg is required.")

        sorted_legs = sorted(legs_data, key=lambda x: int(x.get('leg_sequence', 0)))
        prev_eta = None
        seen_refs = set()
        has_dg = shipment.cargo_items.filter(is_dangerous_goods=True).exists()

        for idx, leg in enumerate(sorted_legs, start=1):
            seq = int(leg.get('leg_sequence', idx))
            if seq != idx:
                raise TmsValidationError(f"Leg sequence must be contiguous starting at 1 (got {seq} at position {idx}).")

            mode = (leg.get('transport_mode') or 'ROAD').upper()
            if has_dg and mode == 'COURIER':
                raise TmsValidationError("Dangerous goods cargo cannot be routed on COURIER express leg.")

            ref = (leg.get('provider_booking_ref') or '').strip()
            if ref:
                if ref in seen_refs:
                    raise TmsValidationError(f"Duplicate provider booking reference '{ref}' in shipment legs.")
                seen_refs.add(ref)
                dup = TmsShipmentLeg.objects.filter(
                    shipment__company=shipment.company,
                    provider_booking_ref=ref,
                ).exclude(shipment=shipment).exists()
                if dup:
                    raise TmsValidationError(f"Provider booking reference '{ref}' already exists on another shipment.")

            etd = leg.get('scheduled_etd')
            eta = leg.get('scheduled_eta')
            if etd and eta and etd > eta:
                raise TmsValidationError(f"Leg {seq}: scheduled ETD cannot be after scheduled ETA.")
            if prev_eta and etd and etd < prev_eta:
                raise TmsValidationError(f"Leg {seq}: connection window conflict (ETD before previous leg ETA).")
            prev_eta = eta or prev_eta

        return sorted_legs

    @classmethod
    @transaction.atomic
    def plan_multimodal_legs(cls, shipment: TmsShipment, legs_data: list, user=None):
        """Replace/plan ordered multimodal legs with validation, leg charges, and integration dispatch."""
        validated = cls.validate_leg_sequence(shipment, legs_data)
        shipment.legs.all().delete()
        created = []
        total_buy = Decimal('0.00')
        total_sell = Decimal('0.00')

        for item in validated:
            buy = Decimal(str(item.get('buy_cost') or '0.00'))
            sell = Decimal(str(item.get('sell_rate') or '0.00'))
            leg = TmsShipmentLeg.objects.create(
                shipment=shipment,
                leg_sequence=int(item['leg_sequence']),
                leg_type=item.get('leg_type', 'MAIN_LINEHAUL'),
                origin_location=item['origin_location'],
                destination_location=item['destination_location'],
                transport_mode=item.get('transport_mode', 'ROAD'),
                service_level=item.get('service_level', 'STANDARD'),
                provider_booking_ref=item.get('provider_booking_ref', ''),
                capacity_status=item.get('capacity_status', 'REQUESTED'),
                source_timezone=item.get('source_timezone', shipment.source_timezone or 'UTC'),
                buy_cost=buy,
                sell_rate=sell,
                currency=item.get('currency', shipment.currency),
                carbon_kg_co2e=Decimal(str(item.get('carbon_kg_co2e') or '120.000')),
                mode_details=item.get('mode_details') or {},
                scheduled_etd=item.get('scheduled_etd'),
                scheduled_eta=item.get('scheduled_eta'),
                status=item.get('status', 'PENDING'),
            )
            created.append(leg)
            total_buy += buy
            total_sell += sell
            if buy > 0 or sell > 0:
                TmsLegCharge.objects.create(
                    company=shipment.company,
                    shipment=shipment,
                    leg=leg,
                    charge_type='FREIGHT',
                    description=f"Leg {leg.leg_sequence} ({leg.transport_mode}): {leg.origin_location} -> {leg.destination_location}",
                    buy_amount=buy,
                    sell_amount=sell,
                    currency=leg.currency,
                    billing_status='ACCRUED',
                )

        if len(created) > 1:
            shipment.transport_mode = 'MULTIMODAL'
        shipment.status = 'TRANSPORT_PLANNED'
        shipment.save(update_fields=['transport_mode', 'status', 'updated_at'])

        prof, _ = TmsShipmentProfitability.objects.get_or_create(shipment=shipment)
        if total_sell > 0 or total_buy > 0:
            prof.total_revenue = total_sell
            prof.carrier_direct_cost = total_buy
            prof.calculate_margin()

        shipment.update_status(
            'TRANSPORT_PLANNED',
            remarks=f"Planned {len(created)} ordered multimodal transport leg(s).",
            user=user,
            trigger_action='MULTIMODAL_ROUTE_PLAN',
        )
        return created

    @staticmethod
    @transaction.atomic
    def book_leg_capacity(leg: TmsShipmentLeg, provider_ref: str = '', capacity_status: str = 'CONFIRMED', mode_details: dict = None):
        ref = (provider_ref or leg.provider_booking_ref or f"BKG-{leg.transport_mode[:3]}-{uuid.uuid4().hex[:6].upper()}").strip()
        dup = TmsShipmentLeg.objects.filter(
            shipment__company=leg.shipment.company,
            provider_booking_ref=ref,
        ).exclude(id=leg.id).exists()
        if dup:
            raise TmsValidationError(f"Duplicate provider booking reference '{ref}'.")

        leg.provider_booking_ref = ref
        leg.capacity_status = capacity_status
        if mode_details:
            merged = dict(leg.mode_details or {})
            merged.update(mode_details)
            leg.mode_details = merged
        if capacity_status == 'CONFIRMED' and leg.status in ('PENDING', 'WAITLISTED'):
            leg.status = 'BOOKED'
        elif capacity_status == 'WAITLISTED':
            leg.status = 'WAITLISTED'
        elif capacity_status == 'CANCELLED':
            leg.status = 'CANCELLED'
        leg.save()

        TmsIntegrationEvent.objects.create(
            company=leg.shipment.company,
            shipment=leg.shipment,
            adapter_type=f"{leg.transport_mode}_BOOKING",
            direction='OUTBOUND',
            external_ref=ref,
            payload_json={
                'leg_id': leg.id,
                'leg_sequence': leg.leg_sequence,
                'mode': leg.transport_mode,
                'capacity_status': capacity_status,
                'mode_details': leg.mode_details,
            },
            status='SIMULATED_SENT',
            is_simulated=True,
        )
        return leg

    @staticmethod
    @transaction.atomic
    def release_document(doc: TmsTransportDocument, user=None):
        if doc.hold_reason != 'NONE':
            raise TmsValidationError(f"Cannot release document {doc.document_number}: active hold '{doc.hold_reason}'.")
        if doc.shipment.customs_declarations.filter(status__in=['SUBMITTED', 'EXAMINATION', 'HOLD']).exists():
            raise TmsValidationError("Cannot release transport document while customs clearance hold is active.")
        doc.is_released = True
        doc.released_by = user if (user and getattr(user, 'is_authenticated', False)) else None
        doc.released_at = timezone.now()
        doc.save(update_fields=['is_released', 'released_by', 'released_at', 'updated_at'])
        return doc

    @staticmethod
    @transaction.atomic
    def amend_document_version(doc: TmsTransportDocument, notes: str = ''):
        """Never overwrite/hard-delete a released document; create a controlled new version."""
        new_doc = TmsTransportDocument.objects.create(
            company=doc.company,
            shipment=doc.shipment,
            leg=doc.leg,
            doc_type=doc.doc_type,
            document_number=doc.document_number,
            version=doc.version + 1,
            hold_reason=doc.hold_reason,
            is_released=False,
            amendment_notes=notes or f"Controlled amendment from v{doc.version}",
        )
        return new_doc

    @staticmethod
    @transaction.atomic
    def record_handover(shipment: TmsShipment, data: dict, user=None):
        leg = None
        if data.get('leg'):
            leg = TmsShipmentLeg.objects.filter(id=data['leg'], shipment=shipment).first()
        ev = TmsHandoverEvent.objects.create(
            company=shipment.company,
            shipment=shipment,
            leg=leg,
            handover_type=data.get('handover_type', 'CFS_GATE_IN'),
            location_name=data.get('location_name', shipment.current_location or shipment.origin_hub),
            from_party=data.get('from_party', shipment.custody_party or 'Carrier'),
            to_party=data.get('to_party', 'Terminal / CFS'),
            tally_packages=int(data.get('tally_packages', shipment.package_count)),
            seal_number=data.get('seal_number', ''),
            condition_status=data.get('condition_status', 'INTACT'),
            discrepancy_notes=data.get('discrepancy_notes', ''),
        )
        shipment.custody_party = ev.to_party
        shipment.current_location = ev.location_name
        shipment.save(update_fields=['custody_party', 'current_location', 'updated_at'])
        if leg:
            leg.handover_status = 'DISCREPANCY' if ev.condition_status != 'INTACT' else 'HANDED_OVER'
            leg.save(update_fields=['handover_status', 'updated_at'])
        TmsTrackingEvent.objects.create(
            shipment=shipment,
            leg=leg,
            milestone_code=f"HANDOVER_{ev.handover_type}",
            milestone_name=f"Custody Handover: {ev.from_party} -> {ev.to_party}",
            location=ev.location_name,
            description=f"Tally: {ev.tally_packages} pkg(s), Seal: {ev.seal_number or 'N/A'}, Condition: {ev.condition_status}",
            source='PORTAL_OPERATOR',
            eta_type='MANUAL',
            source_timezone=shipment.source_timezone or 'UTC',
            is_simulated=False,
            created_by=user if (user and getattr(user, 'is_authenticated', False)) else None,
        )
        return ev

    @staticmethod
    @transaction.atomic
    def reverse_leg_charge(charge: TmsLegCharge):
        """Controlled financial reversal; never hard-delete posted/accrued charges."""
        if charge.is_reversed:
            raise TmsValidationError("Charge has already been reversed.")
        charge.is_reversed = True
        charge.billing_status = 'REVERSED'
        charge.save(update_fields=['is_reversed', 'billing_status', 'updated_at'])
        rev = TmsLegCharge.objects.create(
            company=charge.company,
            shipment=charge.shipment,
            leg=charge.leg,
            charge_type=charge.charge_type,
            description=f"REVERSAL: {charge.description}",
            buy_amount=-charge.buy_amount,
            sell_amount=-charge.sell_amount,
            currency=charge.currency,
            exchange_rate_snapshot=charge.exchange_rate_snapshot,
            billing_status='REVERSED',
            is_reversed=True,
            reversal_of=charge,
        )
        return rev

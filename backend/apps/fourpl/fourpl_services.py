import decimal
from django.utils import timezone
from .fourpl_models import (
    FourplPartner,
    FourplShipment,
    FourplOrchestrationPlan,
    FourplShipmentLeg,
    FourplProviderAllocation,
    FourplControlTowerEvent,
    FourplProviderScorecard,
    FourplCostSettlement,
)

class FourplOrchestrationService:
    """
    4PL Control Tower & Provider Orchestration Engine.
    Coordinates multi-provider selection, leg handovers, SLA evaluation, and financial gainshare.
    """

    @staticmethod
    def evaluate_routing_options(shipment_id, strategy='BALANCED'):
        """
        Evaluates multi-provider alternatives for a shipment based on strategy:
        - LOWEST_COST
        - FASTEST_TRANSIT
        - HIGHEST_SLA
        - GREEN_LOGISTICS
        - BALANCED
        """
        try:
            shipment = FourplShipment.objects.get(id=shipment_id)
        except FourplShipment.DoesNotExist:
            return None

        # Fetch candidate providers from fourpl_partners
        providers = FourplPartner.objects.filter(is_active=True).exclude(partner_type='CLIENT_4PL')
        
        candidates = []
        for p in providers:
            # Check scorecard if available
            scorecard = FourplProviderScorecard.objects.filter(provider=p).first()
            sla_score = scorecard.sla_compliance_score if scorecard else decimal.Decimal('95.0')
            on_time_pct = scorecard.on_time_pickup_pct if scorecard else decimal.Decimal('96.0')
            carbon_rating = scorecard.carbon_rating if scorecard else 'A'

            weight = shipment.total_gross_weight_kg or decimal.Decimal('500.0')
            rate_per_kg = decimal.Decimal('2.40') if p.partner_type == 'AIR_CARRIER' else decimal.Decimal('0.85')
            estimated_cost = weight * rate_per_kg
            transit_days = 3 if p.partner_type == 'AIR_CARRIER' else 14

            candidates.append({
                'provider_id': p.id,
                'provider_name': p.company_name,
                'partner_type': p.partner_type,
                'estimated_cost': round(estimated_cost, 2),
                'transit_days': transit_days,
                'sla_score': float(sla_score),
                'on_time_pct': float(on_time_pct),
                'carbon_rating': carbon_rating,
            })

        return {
            'shipment_id': shipment.id,
            'shipment_number': shipment.shipment_number,
            'strategy': strategy,
            'candidates': candidates,
        }

    @staticmethod
    def log_control_tower_event(shipment, event_type, event_title, location, severity='INFO', delay_hours=0.0):
        """
        Records a real-time tracking event in the 4PL Control Tower ledger.
        """
        return FourplControlTowerEvent.objects.create(
            shipment=shipment,
            event_type=event_type,
            event_title=event_title,
            location=location,
            severity=severity,
            is_delay_risk=delay_hours > 0,
            predicted_delay_hours=delay_hours,
            resolution_notes='Standard automated telemetry' if severity == 'INFO' else 'Alert dispatched to control tower desk.'
        )

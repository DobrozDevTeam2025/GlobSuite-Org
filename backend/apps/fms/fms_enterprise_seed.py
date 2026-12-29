import os
import sys
from pathlib import Path
from decimal import Decimal
from datetime import timedelta

BASE_DIR = Path(__file__).resolve().parent.parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.utils import timezone
from apps.companies.models import Company
from apps.tms.tms_models import TmsShipment
from apps.fms.fms_models import (
    FmsVehicle, FmsDriver, FmsIncident, FmsGeofence,
    FmsTripReference, FmsVendorContract, FmsInsuranceClaim,
    FmsGeofenceEvent, FmsIntegrationMessage,
)


def seed_fms_enterprise_extensions():
    company = Company.objects.first()
    if not company:
        print("! No company found.")
        return

    veh = FmsVehicle.objects.filter(company=company).first()
    drv = FmsDriver.objects.filter(company=company).first()
    tms_ship = TmsShipment.objects.filter(company=company).first()
    gf = FmsGeofence.objects.first()
    inc = FmsIncident.objects.filter(vehicle__company=company).first()

    if veh and drv:
        FmsTripReference.objects.get_or_create(
            external_trip_ref=tms_ship.shipment_number if tms_ship else 'FMS-TMS-2027-01',
            defaults={
                'company': company, 'tms_shipment': tms_ship, 'vehicle': veh, 'driver': drv,
                'origin_name': 'Hamburg Depot', 'destination_name': 'Rotterdam Europort',
                'readiness_verified': True, 'dispatch_status': 'RELEASED',
            }
        )

    FmsVendorContract.objects.get_or_create(
        contract_code='FMS-VND-WORKSHOP-01',
        defaults={
            'company': company, 'vendor_name': 'MAN Truck & Bus Service Hamburg',
            'vendor_type': 'WORKSHOP', 'sla_response_hours': 4, 'annual_budget': Decimal('120000.00'),
            'valid_until': timezone.now().date() + timedelta(days=365),
        }
    )
    FmsVendorContract.objects.get_or_create(
        contract_code='FMS-VND-EV-CHG-02',
        defaults={
            'company': company, 'vendor_name': 'IONITY & Shell Recharge Fleet Network',
            'vendor_type': 'CHARGING', 'sla_response_hours': 2, 'annual_budget': Decimal('85000.00'),
            'valid_until': timezone.now().date() + timedelta(days=365),
        }
    )

    if inc and veh:
        FmsInsuranceClaim.objects.get_or_create(
            claim_number='CLM-FMS-2027-01',
            defaults={
                'company': company, 'incident': inc, 'vehicle': veh,
                'claimed_amount': Decimal('4200.00'), 'excess_deductible': Decimal('1000.00'),
                'status': 'REPAIR_QUOTED', 'notes': 'Front bumper sensor replacement estimate approved.',
            }
        )

    if veh and gf:
        FmsGeofenceEvent.objects.get_or_create(
            company=company, idempotency_key='FMS-SEED-GF-01',
            defaults={'vehicle': veh, 'geofence': gf, 'event_type': 'ENTRY', 'is_simulated': True}
        )

    FmsIntegrationMessage.objects.get_or_create(
        message_id='FMSG-DLQ-SEED-01',
        defaults={
            'company': company, 'target_system': 'TELEMATICS_GEOTAB_SIM',
            'event_type': 'GPSPositionUpdated', 'correlation_id': 'CORR-FMS-SEED-01',
            'idempotency_key': 'FMS-SEED-DLQ-1', 'payload': {'fleet_number': veh.fleet_number if veh else 'V-01'},
            'status': 'DEAD_LETTER', 'retry_count': 3, 'max_retries': 3,
            'last_error': 'Simulated external telematics gateway timeout', 'is_simulated': True,
        }
    )
    print("✓ Seeded GlobSuite FMS enterprise extensions (TMS bridge, vendor contracts, claims, geofence & DLQ)!")


if __name__ == '__main__':
    seed_fms_enterprise_extensions()

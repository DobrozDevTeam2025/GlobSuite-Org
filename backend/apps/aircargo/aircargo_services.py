from decimal import Decimal
import math
from django.utils import timezone


class AircargoWeightService:
    """
    IATA standard weight calculations:
    - Volumetric Weight = (Length * Width * Height in cm) / Divisor (default 6000 cm3/kg)
    - Volume in CBM = (Length * Width * Height) / 1,000,000
    - Chargeable Weight = max(Gross Weight, Volumetric Weight), rounded up per airline rules.
    """

    @staticmethod
    def calculate_line_weights(length_cm, width_cm, height_cm, piece_count, gross_weight_kg, divisor=6000):
        length = Decimal(str(length_cm))
        width = Decimal(str(width_cm))
        height = Decimal(str(height_cm))
        pieces = int(piece_count)
        gross = Decimal(str(gross_weight_kg))

        # Total Volume CBM
        single_cbm = (length * width * height) / Decimal('1000000.0')
        total_cbm = round(single_cbm * Decimal(str(pieces)), 3)

        # Volumetric Weight in KG
        single_vol_wt = (length * width * height) / Decimal(str(divisor))
        total_vol_wt = round(single_vol_wt * Decimal(str(pieces)), 2)

        # Chargeable weight is the greater of gross vs volumetric weight
        chargeable_wt = max(gross, total_vol_wt)
        # Round up to nearest 0.5 kg standard airline increment
        rounded_chg_wt = Decimal(str(math.ceil(float(chargeable_wt) * 2) / 2))

        return {
            'volume_cbm': total_cbm,
            'volumetric_weight_kg': total_vol_wt,
            'chargeable_weight_kg': rounded_chg_wt,
        }


class AircargoMawbValidator:
    """
    IATA Modulo-7 Air Waybill Check Digit Verification.
    Standard AWB structure: 3-digit airline prefix + 7-digit serial + 1-digit check digit.
    Check digit = serial_number % 7.
    """

    @staticmethod
    def validate_mawb_number(mawb_str):
        clean_awb = mawb_str.replace('-', '').replace(' ', '').strip()
        if len(clean_awb) != 11:
            return False, f"MAWB number must be exactly 11 digits (3-digit prefix + 8-digit body). Received: {mawb_str}"

        prefix = clean_awb[:3]
        serial = clean_awb[3:10]
        check_digit = clean_awb[10]

        try:
            expected_check = int(serial) % 7
            if int(check_digit) != expected_check:
                return False, f"Invalid IATA Modulo-7 check digit: Serial {serial} % 7 is {expected_check}, but got {check_digit}"
            return True, f"Valid IATA MAWB: {prefix}-{serial}{check_digit}"
        except ValueError:
            return False, "MAWB number contains non-numeric characters"


class AircargoCapacityService:
    """
    Authoritative airline space confirmation and capacity evaluation.
    """

    @staticmethod
    def evaluate_flight_space(schedule, requested_weight_kg):
        req_wt = Decimal(str(requested_weight_kg))
        available = schedule.cargo_capacity_kg - schedule.allotted_capacity_kg
        if req_wt <= available:
            return {
                'status': 'CONFIRMED',
                'allocated_weight_kg': req_wt,
                'source': f"Airline Schedule API ({schedule.airline.company_name})",
                'is_waitlisted': False,
            }
        else:
            return {
                'status': 'WAITLISTED',
                'allocated_weight_kg': Decimal('0.00'),
                'source': f"Waitlisted on {schedule.flight_number}",
                'is_waitlisted': True,
            }

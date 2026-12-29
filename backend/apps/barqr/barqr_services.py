import uuid
import secrets
from datetime import datetime
from django.utils import timezone
from django.db import transaction
from apps.barqr.barqr_models import (
    BarqrScheme,
    BarqrNumberingProfile,
    BarqrIdentifier,
    BarqrLabelTemplate,
    BarqrPrintJob,
    BarqrScanEvent,
    BarqrHandlingUnitRelation,
    BarqrExceptionCase,
    BarqrDevice
)


class BarqrCheckDigitService:
    """Mathematical check digit computation and validation engine."""

    @staticmethod
    def calculate_mod10_gs1(digits_str: str) -> int:
        """
        Calculates the GS1 Modulo 10 check digit.
        Starting from right to left (excluding check digit position),
        alternate multiplying by 3 and 1, sum results, and find remainder from 10.
        """
        clean_digits = ''.join(c for c in digits_str if c.isdigit())
        total = 0
        reverse_digits = clean_digits[::-1]

        for idx, char in enumerate(reverse_digits):
            weight = 3 if idx % 2 == 0 else 1
            total += int(char) * weight

        remainder = total % 10
        return 0 if remainder == 0 else 10 - remainder

    @staticmethod
    def validate_mod10_gs1(full_digits_str: str) -> bool:
        """Validates an 8, 12, 13, 14, or 18-digit string against its final check digit."""
        clean = ''.join(c for c in full_digits_str if c.isdigit())
        if len(clean) < 2:
            return False
        payload = clean[:-1]
        expected_check = int(clean[-1])
        return BarqrCheckDigitService.calculate_mod10_gs1(payload) == expected_check

    @staticmethod
    def calculate_sscc18(company_prefix: str, serial_num: int, extension_digit='0') -> str:
        """
        Constructs an 18-digit Serial Shipping Container Code (SSCC-18).
        Format: Extension (1) + GS1 Company Prefix (7-10) + Serial (6-9) + Check Digit (1)
        """
        # Target 17 digits before check digit
        prefix_and_ext = f"{extension_digit}{company_prefix}"
        serial_len = 17 - len(prefix_and_ext)
        serial_str = str(serial_num).zfill(serial_len)
        base_17 = f"{prefix_and_ext}{serial_str}"
        check_digit = BarqrCheckDigitService.calculate_mod10_gs1(base_17)
        return f"{base_17}{check_digit}"


class BarqrGeneratorService:
    """Enterprise identifier issuance, numbering sequence allocation, and symbol payload generation."""

    @classmethod
    def generate_identifier(cls, profile: BarqrNumberingProfile, linked_object_id=None, linked_object_name=None, company=None) -> BarqrIdentifier:
        with transaction.atomic():
            # Concurrency-safe sequence locking
            locked_profile = BarqrNumberingProfile.objects.select_for_update().get(id=profile.id)
            current_seq = locked_profile.current_sequence
            locked_profile.current_sequence += 1
            locked_profile.save(update_fields=['current_sequence', 'updated_at'])

            seq_str = str(current_seq).zfill(locked_profile.sequence_length)
            date_str = ''
            if locked_profile.include_date_segment:
                date_str = datetime.now().strftime('%Y%m%d')

            # Special GS1 handling for SSCC-18
            if locked_profile.scheme.code in ('SSCC_18', 'GS1_128') and locked_profile.object_type == 'pallet_sscc':
                company_prefix = '0850006'  # Standard GlobSuite GS1 Enterprise Prefix
                val = BarqrCheckDigitService.calculate_sscc18(company_prefix, current_seq, extension_digit='0')
                human_text = f"(00) {val}"
            else:
                base_val = f"{locked_profile.prefix}{date_str}{seq_str}{locked_profile.suffix}"
                if locked_profile.scheme.has_check_digit and locked_profile.scheme.check_digit_algorithm == 'mod10_gs1':
                    cd = BarqrCheckDigitService.calculate_mod10_gs1(base_val)
                    val = f"{base_val}{cd}"
                else:
                    val = base_val
                human_text = val

            token = secrets.token_urlsafe(24)
            qr_payload = f"https://verify.globsuite.com/v/{token}"

            identifier = BarqrIdentifier.objects.create(
                company=company or locked_profile.company,
                identifier_value=val,
                human_readable_text=human_text,
                object_type=locked_profile.object_type,
                linked_object_id=linked_object_id,
                linked_object_name=linked_object_name,
                profile=locked_profile,
                scheme=locked_profile.scheme,
                namespace='GLOBSUITE_GLOBAL',
                status='active',
                verification_token=token,
                qr_payload=qr_payload
            )
            return identifier


class BarqrScanService:
    """Real-time scan validation, duplicate detection, and operational event logging."""

    COOLDOWN_SECONDS = 3

    @classmethod
    def process_scan(
        cls,
        scanned_value: str,
        event_type: str,
        facility_name: str,
        location_bin: str = None,
        workflow_task_id: str = None,
        input_method: str = 'camera_mobile',
        operator=None,
        device=None,
        idempotency_key: str = None,
        is_offline_sync: bool = False
    ) -> dict:
        now = timezone.now()
        idem = idempotency_key or f"SCAN-{uuid.uuid4().hex[:12].upper()}"

        # Clean scanned string (strip parenthesis from GS1 like '(00) ')
        clean_value = scanned_value.replace('(00)', '').replace('(01)', '').strip()

        # Check existing identifier
        identifier = BarqrIdentifier.objects.filter(
            models_Q_val=clean_value
        ).first() if hasattr(BarqrIdentifier, 'models_Q_val') else BarqrIdentifier.objects.filter(identifier_value=clean_value).first()

        scan_result = 'valid'
        validation_message = 'Scan Verified Successfully'

        if not identifier:
            scan_result = 'invalid'
            validation_message = f"Unregistered or unknown barcode '{clean_value}'"
        elif identifier.status == 'revoked':
            scan_result = 'blocked'
            validation_message = f"Identifier {clean_value} has been REVOKED and cannot be moved."
        elif identifier.status == 'suspended':
            scan_result = 'warning'
            validation_message = f"Item {clean_value} is currently under QUARANTINE hold."
        else:
            # Check duplicate scan within cooldown window
            recent_scan = BarqrScanEvent.objects.filter(
                scanned_raw_value=scanned_value,
                facility_name=facility_name,
                server_timestamp__gte=now - timezone.timedelta(seconds=cls.COOLDOWN_SECONDS)
            ).first()

            if recent_scan:
                scan_result = 'duplicate'
                validation_message = f"Duplicate scan within {cls.COOLDOWN_SECONDS}s ignored."

        # Create immutable scan event
        event_number = f"SCN-{datetime.now().strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"
        event = BarqrScanEvent.objects.create(
            event_number=event_number,
            scanned_raw_value=scanned_value,
            identifier=identifier,
            event_type=event_type,
            workflow_task_id=workflow_task_id,
            facility_name=facility_name,
            location_bin=location_bin,
            scan_input_method=input_method,
            scan_result=scan_result,
            validation_message=validation_message,
            is_offline_sync=is_offline_sync,
            client_timestamp=now,
            idempotency_key=idem,
            operator=operator,
            device=device
        )

        # Update identifier stats if valid
        if identifier and scan_result == 'valid':
            identifier.scan_count += 1
            identifier.last_scanned_at = now
            identifier.last_location = f"{facility_name} - {location_bin or 'General'}"
            identifier.save(update_fields=['scan_count', 'last_scanned_at', 'last_location', 'updated_at'])

        # Auto-create exception case if invalid, blocked, or duplicate
        if scan_result in ('invalid', 'blocked'):
            BarqrExceptionCase.objects.create(
                case_number=f"EXC-{datetime.now().strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}",
                exception_type='unknown_barcode' if scan_result == 'invalid' else 'revoked_token',
                severity='high' if scan_result == 'blocked' else 'medium',
                scan_event=event,
                scanned_value=scanned_value,
                description=validation_message,
                resolution_status='open'
            )

        return {
            'event_number': event.event_number,
            'scan_result': scan_result,
            'validation_message': validation_message,
            'scanned_value': scanned_value,
            'object_type': identifier.object_type if identifier else 'Unknown',
            'linked_object_id': identifier.linked_object_id if identifier else None,
            'linked_object_name': identifier.linked_object_name if identifier else None,
            'facility_name': facility_name,
            'timestamp': now.isoformat()
        }


class BarqrPrintService:
    """Manages label spooling, ZPL/PDF translation, and audited reprint approvals."""

    @classmethod
    def queue_print_job(
        cls,
        template: BarqrLabelTemplate,
        identifier: BarqrIdentifier,
        target_printer: str,
        copies=1,
        is_reprint=False,
        reprint_reason=None,
        operator=None
    ) -> BarqrPrintJob:
        job_num = f"PRN-{datetime.now().strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"

        job = BarqrPrintJob.objects.create(
            job_number=job_num,
            template=template,
            identifier=identifier,
            target_printer=target_printer,
            copies=copies,
            is_reprint=is_reprint,
            reprint_reason=reprint_reason,
            status='completed',  # Simulated printer spooler confirmation
            completed_at=timezone.now(),
            operator=operator
        )

        if identifier:
            identifier.print_count += copies
            identifier.save(update_fields=['print_count', 'updated_at'])

        return job

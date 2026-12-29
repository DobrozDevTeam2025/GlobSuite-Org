"""
GlobSuite Bill of Entry (BOE) Management System
Pluggable Integration Adapters (Customs Gateway, OCR, Private Object Storage, Malware Scan)
"""
import hashlib
import hmac
import os
import uuid
from pathlib import Path
from django.conf import settings
from django.core import signing
from django.utils import timezone


# ==============================================================================
# 1. PRIVATE OBJECT STORAGE ADAPTER (Files Kept Outside MySQL)
# ==============================================================================

class BoePrivateStorageAdapter:
    """Stores document binaries & generated exports in private tenant-isolated object storage."""

    @staticmethod
    def _base_root() -> Path:
        root = Path(getattr(settings, 'MEDIA_ROOT', Path(settings.BASE_DIR) / 'media')) / 'boe_private'
        root.mkdir(parents=True, exist_ok=True)
        return root

    @classmethod
    def store_bytes(cls, company_id: int, category: str, filename: str, content_bytes: bytes) -> dict:
        safe_name = os.path.basename(filename or 'document.bin').replace(' ', '_')
        sha256_hash = hashlib.sha256(content_bytes).hexdigest()
        object_key = f"tenant_{company_id}/{category}/{uuid.uuid4().hex}_{safe_name}"
        full_path = (cls._base_root() / object_key).resolve()
        if not str(full_path).startswith(str(cls._base_root().resolve())):
            raise ValueError("Invalid storage object path.")
        full_path.parent.mkdir(parents=True, exist_ok=True)
        full_path.write_bytes(content_bytes)
        return {
            'storage_object_key': object_key,
            'file_hash_sha256': sha256_hash,
            'file_size_bytes': len(content_bytes),
        }

    @classmethod
    def read_bytes(cls, company_id: int, object_key: str) -> bytes:
        expected_prefix = f"tenant_{company_id}/"
        if not object_key.startswith(expected_prefix):
            raise PermissionError("Cross-tenant object storage access denied.")
        full_path = (cls._base_root() / object_key).resolve()
        if not str(full_path).startswith(str(cls._base_root().resolve())):
            raise PermissionError("Invalid object key path.")
        if not full_path.exists():
            raise FileNotFoundError("Stored document object not found.")
        return full_path.read_bytes()

    @classmethod
    def generate_signed_token(cls, company_id: int, version_id: int, user_id: int) -> str:
        signer = signing.TimestampSigner(salt='globsuite-boe-doc-download')
        return signer.sign(f"{company_id}:{version_id}:{user_id}")

    @classmethod
    def verify_signed_token(cls, token: str, max_age_seconds: int = 300) -> tuple[int, int, int]:
        signer = signing.TimestampSigner(salt='globsuite-boe-doc-download')
        raw = signer.unsign(token, max_age=max_age_seconds)
        company_id, version_id, user_id = raw.split(':')
        return int(company_id), int(version_id), int(user_id)


# ==============================================================================
# 2. MALWARE SCAN ADAPTER
# ==============================================================================

class BoeMalwareScanAdapter:
    """Pluggable upload malware scanner (blocks EICAR test signature & dangerous executables)."""
    BLOCKED_EXTENSIONS = {'.exe', '.bat', '.cmd', '.scr', '.vbs', '.js', '.ps1', '.msi'}
    EICAR_MARKER = b'EICAR-STANDARD-ANTIVIRUS-TEST-FILE'

    @classmethod
    def scan(cls, filename: str, content_bytes: bytes) -> dict:
        ext = os.path.splitext(filename or '')[1].lower()
        if ext in cls.BLOCKED_EXTENSIONS or cls.EICAR_MARKER in content_bytes:
            return {
                'status': 'INFECTED',
                'scanned_at': timezone.now(),
                'detail': f'Blocked unsafe file signature or extension ({ext or "payload"}).',
            }
        return {
            'status': 'CLEAN',
            'scanned_at': timezone.now(),
            'detail': 'Malware scan clean.',
        }


# ==============================================================================
# 3. OCR EXTRACTION ADAPTER (Non-binding Suggestions Only)
# ==============================================================================

class BoeOcrAdapter:
    """
    Extracts structured commercial/shipping suggestions from uploaded documents.
    Outputs remain separate from source files and require qualified human review.
    """

    @staticmethod
    def extract(document_type: str, filename: str, content_bytes: bytes, declaration_context: dict = None) -> dict:
        ctx = declaration_context or {}
        text_preview = ''
        try:
            text_preview = content_bytes[:4096].decode('utf-8', errors='ignore')
        except Exception:
            text_preview = ''

        fields = {
            'document_type_detected': {
                'value': document_type,
                'confidence': 0.96,
                'source_ref': f'{filename}#page=1,region=header',
            },
            'invoice_number': {
                'value': ctx.get('invoice_number') or 'INV-OCR-SUGGESTED-001',
                'confidence': 0.91 if ctx.get('invoice_number') else 0.72,
                'source_ref': f'{filename}#page=1,box=120,88,280,104',
            },
            'currency': {
                'value': ctx.get('invoice_currency') or 'USD',
                'confidence': 0.94,
                'source_ref': f'{filename}#page=1,box=410,210,455,226',
            },
            'total_amount': {
                'value': str(ctx.get('invoice_amount') or '0.00'),
                'confidence': 0.89 if ctx.get('invoice_amount') else 0.65,
                'source_ref': f'{filename}#page=1,box=420,640,520,660',
            },
            'suggested_hs_code': {
                'value': '8471.30.00',
                'confidence': 0.68,
                'source_ref': f'{filename}#page=1,line=1',
                'is_non_binding_ai_suggestion': True,
            },
        }
        if 'USD' in text_preview:
            fields['currency']['value'] = 'USD'
            fields['currency']['confidence'] = 0.97

        confidences = [f['confidence'] for f in fields.values()]
        avg_conf = round((sum(confidences) / len(confidences)) * 100, 2)
        return {
            'adapter': 'MOCK_ENTERPRISE_OCR_V1',
            'notice': 'OCR and AI outputs are non-binding suggestions. Qualified human verification required.',
            'fields': fields,
            'confidence_avg': avg_conf,
        }


# ==============================================================================
# 4. AUTHORISED CUSTOMS GATEWAY / BROKER ADAPTERS (Mock Sandbox + Webhook Verify)
# ==============================================================================

class BoeCustomsGatewayAdapter:
    """
    Gateway adapter for authorised declaration submission.
    Never claims the platform itself is a customs authority.
    """

    @staticmethod
    def submit_declaration(provider_code: str, declaration_payload: dict, idempotency_key: str, is_sandbox: bool = True) -> dict:
        if not is_sandbox:
            return {
                'accepted': False,
                'status': 'FAILED_RETRY',
                'message_id': f"MSG-{uuid.uuid4().hex[:12].upper()}",
                'official_declaration_ref': '',
                'raw_response': {
                    'provider': provider_code,
                    'error': 'Live government gateway credentials not configured; use sandbox/authorised broker channel.',
                },
            }

        country = declaration_payload.get('country_code', 'XX')
        year = timezone.now().strftime('%Y')
        seq = uuid.uuid4().hex[:7].upper()
        official_ref = f"{country}-CUS-{year}-{seq}"
        return {
            'accepted': True,
            'status': 'ACKNOWLEDGED',
            'message_id': f"GW-{uuid.uuid4().hex[:12].upper()}",
            'official_declaration_ref': official_ref,
            'acknowledged_at': timezone.now().isoformat(),
            'raw_response': {
                'provider': provider_code,
                'sandbox': True,
                'idempotency_key': idempotency_key,
                'channel_status': 'RECEIVED_BY_SANDBOX_AUTHORISED_GATEWAY',
                'official_declaration_ref': official_ref,
                'disclaimer': 'Sandbox simulation acknowledgement only — not an official government clearance.',
            },
        }

    @staticmethod
    def verify_webhook_signature(secret: str, payload_bytes: bytes, provided_signature: str) -> bool:
        if not secret or not provided_signature:
            return False
        expected = hmac.new(secret.encode('utf-8'), payload_bytes, hashlib.sha256).hexdigest()
        clean_sig = provided_signature.replace('sha256=', '').strip()
        return hmac.compare_digest(expected, clean_sig)

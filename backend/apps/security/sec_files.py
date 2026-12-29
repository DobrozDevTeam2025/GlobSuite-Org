"""
Secure Private Document Vault:
- Extension allowlist & double-extension blocking
- Magic-byte MIME verification
- Size enforcement (10 MB max)
- UUID sanitized local storage (blocks directory traversal)
- HMAC-SHA256 time-bounded signed download tokens
"""
import hashlib
import os
from pathlib import Path
import uuid

from django.conf import settings
from django.core import signing
from django.core.exceptions import ValidationError

ALLOWED_EXTENSIONS = {
    '.pdf': {'application/pdf'},
    '.png': {'image/png'},
    '.jpg': {'image/jpeg'},
    '.jpeg': {'image/jpeg'},
    '.csv': {'text/csv', 'text/plain', 'application/csv'},
    '.txt': {'text/plain'},
    '.xml': {'application/xml', 'text/xml'},
}

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

MAGIC_PREFIXES = {
    '.pdf': [b'%PDF-'],
    '.png': [b'\x89PNG\r\n\x1a\n'],
    '.jpg': [b'\xff\xd8\xff'],
    '.jpeg': [b'\xff\xd8\xff'],
}


def get_vault_root() -> Path:
    root = Path(settings.BASE_DIR) / 'private_secure_vault'
    root.mkdir(parents=True, exist_ok=True)
    return root


def validate_and_store_upload(uploaded_file, company_id: int) -> dict:
    raw_name = os.path.basename(getattr(uploaded_file, 'name', '') or '')
    if not raw_name or '..' in raw_name or '/' in raw_name or '\\' in raw_name:
        raise ValidationError("Invalid filename or path traversal detected.")

    parts = raw_name.lower().split('.')
    if len(parts) < 2:
        raise ValidationError("File must have an explicit allowed extension.")
    if len(parts) > 2 and any(ext in parts[1:-1] for ext in ('exe', 'php', 'js', 'sh', 'bat', 'ps1', 'html', 'svg')):
        raise ValidationError("Executable or script double-extension blocked.")

    ext = '.' + parts[-1]
    if ext not in ALLOWED_EXTENSIONS:
        raise ValidationError(f"File extension '{ext}' is not permitted.")

    size = int(getattr(uploaded_file, 'size', 0) or 0)
    if size <= 0 or size > MAX_FILE_SIZE_BYTES:
        raise ValidationError(f"File size must be between 1 byte and {MAX_FILE_SIZE_BYTES // (1024 * 1024)} MB.")

    content_type = (getattr(uploaded_file, 'content_type', '') or 'application/octet-stream').split(';')[0].strip().lower()
    if content_type not in ALLOWED_EXTENSIONS[ext]:
        raise ValidationError(f"MIME type '{content_type}' does not match extension '{ext}'.")

    raw_bytes = uploaded_file.read()
    expected_magics = MAGIC_PREFIXES.get(ext)
    if expected_magics and not any(raw_bytes.startswith(sig) for sig in expected_magics):
        raise ValidationError(f"Magic-byte verification failed for '{ext}' file content.")

    sha256_hex = hashlib.sha256(raw_bytes).hexdigest()
    safe_uuid = uuid.uuid4().hex
    rel_dir = f"tenant_{int(company_id)}"
    target_dir = get_vault_root() / rel_dir
    target_dir.mkdir(parents=True, exist_ok=True)
    stored_filename = f"{safe_uuid}{ext}"
    target_path = (target_dir / stored_filename).resolve()

    if not str(target_path).startswith(str(get_vault_root().resolve())):
        raise ValidationError("Storage path escape blocked.")

    with open(target_path, 'wb') as fh:
        fh.write(raw_bytes)

    return {
        'original_filename': raw_name[:255],
        'stored_relpath': f"{rel_dir}/{stored_filename}",
        'content_type': content_type,
        'size_bytes': len(raw_bytes),
        'sha256_checksum': sha256_hex,
    }


def issue_signed_download_token(file_uuid: str, user_id: int, company_id: int) -> str:
    payload = {'file_uuid': str(file_uuid), 'user_id': int(user_id), 'company_id': int(company_id)}
    return signing.dumps(payload, salt='globsuite.sec.file.download')


def verify_signed_download_token(token: str, max_age_seconds: int = 300) -> dict:
    return signing.loads(token, salt='globsuite.sec.file.download', max_age=max_age_seconds)

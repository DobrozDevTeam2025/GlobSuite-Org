"""
GlobSuite Enterprise Password Complexity Validator & RFC 6238 TOTP MFA Engine.
"""
import base64
import hashlib
import hmac
import re
import secrets
import struct
import time
from django.core.exceptions import ValidationError


class EnterpriseComplexityPasswordValidator:
    """Enforces international strong password standards: upper, lower, digit, special char."""
    def __init__(self, min_length=10):
        self.min_length = min_length

    def validate(self, password, user=None):
        errors = []
        if len(password or '') < self.min_length:
            errors.append(f"Password must be at least {self.min_length} characters long.")
        if not re.search(r'[A-Z]', password or ''):
            errors.append("Password must contain at least one uppercase letter.")
        if not re.search(r'[a-z]', password or ''):
            errors.append("Password must contain at least one lowercase letter.")
        if not re.search(r'\d', password or ''):
            errors.append("Password must contain at least one numeric digit.")
        if not re.search(r'[^A-Za-z0-9]', password or ''):
            errors.append("Password must contain at least one special character.")
        if errors:
            raise ValidationError(errors)

    def get_help_text(self):
        return (
            f"Your password must be at least {self.min_length} characters and include uppercase, "
            "lowercase, numeric, and special characters."
        )


class SecTotpService:
    """Pure-stdlib RFC 6238 TOTP authenticator support (compatible with Google/Microsoft Authenticator)."""
    @staticmethod
    def generate_secret() -> str:
        return base64.b32encode(secrets.token_bytes(20)).decode('ascii').rstrip('=')

    @staticmethod
    def get_provisioning_uri(secret: str, account_email: str, issuer: str = 'GlobSuite') -> str:
        return f"otpauth://totp/{issuer}:{account_email}?secret={secret}&issuer={issuer}&algorithm=SHA1&digits=6&period=30"

    @staticmethod
    def _hotp(secret: str, counter: int, digits: int = 6) -> str:
        padded = secret.upper() + '=' * ((8 - len(secret) % 8) % 8)
        key = base64.b32decode(padded, casefold=True)
        msg = struct.pack('>Q', counter)
        digest = hmac.new(key, msg, hashlib.sha1).digest()
        offset = digest[-1] & 0x0F
        code = (struct.unpack('>I', digest[offset:offset + 4])[0] & 0x7FFFFFFF) % (10 ** digits)
        return str(code).zfill(digits)

    @classmethod
    def current_code(cls, secret: str, for_time: int = None) -> str:
        t = int(for_time if for_time is not None else time.time())
        return cls._hotp(secret, t // 30)

    @classmethod
    def verify_code(cls, secret: str, code: str, window: int = 1) -> bool:
        if not secret or not code or not str(code).strip().isdigit():
            return False
        candidate = str(code).strip()
        counter = int(time.time()) // 30
        for delta in range(-window, window + 1):
            if secrets.compare_digest(cls._hotp(secret, counter + delta), candidate):
                return True
        return False

import base64
import json
import hashlib
import time
from datetime import datetime, timezone
from cryptography.hazmat.primitives.asymmetric import ed25519
from cryptography.hazmat.primitives import serialization
from django.conf import settings


class LicenseCryptoEngine:
    """
    Cryptographic Authority for GlobSuite Online & Offline Licensing.
    Supports Ed25519 digital signatures, hardware fingerprint verification,
    and anti-tamper packaging.
    """

    @classmethod
    def generate_ed25519_keypair(cls):
        """Generates a fresh Ed25519 private/public keypair in PEM format."""
        private_key = ed25519.Ed25519PrivateKey.generate()
        public_key = private_key.public_key()

        private_bytes = private_key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.PKCS8,
            encryption_algorithm=serialization.NoEncryption(),
        )
        public_bytes = public_key.public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo,
        )
        return private_bytes.decode('utf-8'), public_bytes.decode('utf-8')

    @classmethod
    def get_server_private_key(cls):
        """Retrieves server signing private key from settings or generates a persistent test key."""
        key_pem = getattr(settings, 'GLOBSUITE_SIGNING_PRIVATE_KEY', None)
        if not key_pem:
            # Fallback deterministic key for development if not explicitly configured in environment
            # In production, this is loaded strictly from secure env / vault
            from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
            seed = hashlib.sha256(b"GLOBSUITE_ENTERPRISE_ROOT_SEED_2026").digest()
            return Ed25519PrivateKey.from_private_bytes(seed)
        
        return serialization.load_pem_private_key(key_pem.encode('utf-8'), password=None)

    @classmethod
    def get_server_public_key(cls):
        """Retrieves server public key for client embedding and verification."""
        private_key = cls.get_server_private_key()
        return private_key.public_key()

    @classmethod
    def get_public_key_pem(cls):
        public_key = cls.get_server_public_key()
        return public_key.public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo,
        ).decode('utf-8')

    @classmethod
    def sign_payload(cls, payload_dict: dict) -> dict:
        """
        Signs the JSON serialized payload with the server Ed25519 private key.
        Returns a complete signed license package.
        """
        private_key = cls.get_server_private_key()
        # Canonical JSON string with sorted keys
        canonical_json = json.dumps(payload_dict, sort_keys=True, separators=(',', ':')).encode('utf-8')
        signature_bytes = private_key.sign(canonical_json)
        signature_b64 = base64.b64encode(signature_bytes).decode('utf-8')

        return {
            "version": "1.0",
            "signature_algorithm": "Ed25519",
            "payload": payload_dict,
            "signature": signature_b64,
        }

    @classmethod
    def verify_license_package(cls, license_package: dict, public_key_pem: str = None) -> tuple[bool, str, dict]:
        """
        Verifies the cryptographic integrity and signature of a license package.
        Returns (is_valid, reason, payload).
        """
        try:
            if not isinstance(license_package, dict):
                return False, "License package must be a JSON object", {}

            payload = license_package.get("payload")
            signature_b64 = license_package.get("signature")
            algorithm = license_package.get("signature_algorithm")

            if not payload or not signature_b64:
                return False, "Missing payload or signature in license package", {}

            if algorithm != "Ed25519":
                return False, f"Unsupported signature algorithm: {algorithm}", {}

            signature_bytes = base64.b64decode(signature_b64)
            canonical_json = json.dumps(payload, sort_keys=True, separators=(',', ':')).encode('utf-8')

            if public_key_pem:
                public_key = serialization.load_pem_public_key(public_key_pem.encode('utf-8'))
            else:
                public_key = cls.get_server_public_key()

            # Verify Ed25519 signature
            public_key.verify(signature_bytes, canonical_json)
            return True, "Signature valid", payload

        except Exception as e:
            return False, f"Cryptographic verification failed: {str(e)}", {}

    @classmethod
    def compute_machine_fingerprint(cls, cpu_id: str, motherboard_uuid: str, mac_address: str) -> str:
        """
        Generates an immutable machine fingerprint hash based on core physical hardware specs.
        """
        raw = f"{cpu_id.strip().upper()}||{motherboard_uuid.strip().upper()}||{mac_address.strip().lower()}"
        return hashlib.sha256(raw.encode('utf-8')).hexdigest()

    @classmethod
    def validate_clock_rollback(cls, current_timestamp: float, last_known_timestamp: float) -> bool:
        """
        Checks if system clock has been rolled back.
        """
        if current_timestamp < (last_known_timestamp - 30.0): # 30s jitter allowance
            return False
        return True


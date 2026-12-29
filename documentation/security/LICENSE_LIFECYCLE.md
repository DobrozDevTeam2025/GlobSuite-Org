# GlobSuite - License Lifecycle & Cryptographic Validation

## 1. Complete License Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Admin or Distributor creates
    DRAFT --> ALLOCATED : Quota assigned to downstream
    ALLOCATED --> ACTIVE : Online Activation / Offline File Applied
    ACTIVE --> VALIDATED : Regular Heartbeat / Validation API
    VALIDATED --> ACTIVE
    ACTIVE --> GRACE_PERIOD : Expiry reached but grace period active
    GRACE_PERIOD --> EXPIRED : Grace period elapsed without renewal
    ACTIVE --> RENEWED : Renewal payment & date extended
    RENEWED --> ACTIVE
    ACTIVE --> SUSPENDED : Admin suspension
    SUSPENDED --> ACTIVE : Reactivated
    ACTIVE --> REVOKED : Explicit revocation / Fraud
    EXPIRED --> [*]
    REVOKED --> [*]
```

---

## 2. Online vs Offline Licensing Architecture

```mermaid
sequenceDiagram
    autonumber
    participant ClientApp as Edge / Installed Product
    participant Portal as GlobSuite Central Server
    participant DB as Central Database
    participant HSM as Ed25519 Cryptographic Authority

    Note over ClientApp, Portal: Online Activation Flow
    ClientApp->>Portal: POST /api/v1/license-validation/activate/ (License Key, Fingerprint, Hostname)
    Portal->>DB: Check key validity, quota, allowed modules, company status
    DB-->>Portal: Valid
    Portal->>ClientApp: Return 200 OK + JWT Activation Token + Permitted Modules
    ClientApp->>Portal: Periodic Heartbeat (/api/v1/license-validation/heartbeat/)

    Note over ClientApp, Portal: Offline Air-Gapped Activation Flow
    ClientApp->>ClientApp: 1. Generate Hardware Fingerprint (CPU, Motherboard, MAC)
    ClientApp->>ClientApp: 2. Export offline_request.gsreq (Base64 JSON)
    Note over ClientApp, Portal: Operator transfers .gsreq to internet-connected PC
    Portal->>Portal: Operator uploads .gsreq in GlobSuite Portal
    Portal->>HSM: Sign Payload with Server Ed25519 Private Key
    HSM-->>Portal: Ed25519 Signature + Encrypted Envelope
    Portal->>Portal: Generate signed license file (globsuite_license.lic)
    Note over ClientApp, Portal: Operator transfers .lic file back to Air-Gapped Node
    ClientApp->>ClientApp: 3. Verify Signature using embedded Ed25519 Public Key
    ClientApp->>ClientApp: 4. Verify Local Machine Fingerprint matches signed hardware hash
    ClientApp->>ClientApp: 5. Verify local monotonic clock >= last_recorded_time
    ClientApp->>ClientApp: 6. Unlock Permitted Modules
```

---

## 3. Cryptographic Implementation Details

### 3.1 Signature Algorithm: Ed25519
- **Public-Key Cryptography**: High-speed, high-security Ed25519 (RFC 8032) Edwards-curve Digital Signature Algorithm.
- **Key Storage**: The Ed25519 Private Key is stored securely on the GlobSuite Central Licensing Server environment (never committed to repository, loaded from environment variable `GLOBSUITE_SIGNING_PRIVATE_KEY`).
- **Client Embed**: The client applications contain solely the public verification key `GLOBSUITE_VERIFYING_PUBLIC_KEY`.

### 3.2 Offline License File (`.lic`) Structure
The offline license file is a structured, Base64-encoded, digitally signed JSON payload:

```json
{
  "version": "1.0",
  "payload": {
    "license_id": "LIC-2026-TMS-884920",
    "product_code": "GLOBSUITE_TMS",
    "product_name": "GlobSuite Transport Management System",
    "company_uuid": "c56a4180-65aa-42ec-a945-5fd21dec0538",
    "company_name": "TransGlobal Logistics Corp",
    "tier": "enterprise",
    "max_users": 250,
    "max_devices": 500,
    "allowed_modules": [
      "SHIPMENT_MANAGEMENT",
      "FREIGHT_MANAGEMENT",
      "FLEET_MANAGEMENT",
      "CONTAINER_TRACKING",
      "DELIVERY_DISPATCH"
    ],
    "machine_fingerprint_sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "issued_at": "2026-11-19T10:00:00Z",
    "expires_at": "2027-11-19T10:00:00Z",
    "grace_period_days": 14,
    "offline_validity_days": 365,
    "nonce": "a7f62b489d31"
  },
  "signature_algorithm": "Ed25519",
  "signature": "MEYCIQC3Z18...base64_ed25519_signature..."
}
```

---

## 4. Anti-Tamper & Security Defenses

1. **Hardware Fingerprint Matching**:
   - SHA-256 hash derived from: Motherboard UUID, Primary CPU serial ID, MAC address of primary physical NIC.
   - If imported to a cloned VM or different hardware, the local verifier detects mismatch and halts execution.

2. **Clock Rollback Detection**:
   - The local client writes an encrypted timestamp log (`.gs_time_seal`) on every execution and operation.
   - If `current_system_time < max(recorded_historical_timestamps)`, clock rollback is detected and modules are locked until time is corrected.

3. **Cryptographic Tamper Detection**:
   - Any single-byte modification in the payload causes signature verification to fail immediately.

4. **Revocation Clarity**:
   - Online installations validate status during daily heartbeats and can be revoked instantaneously.
   - Disconnected offline installations run until their cryptographically signed `expires_at` date; renewals require importing a newly signed `.lic` file issued by GlobSuite.


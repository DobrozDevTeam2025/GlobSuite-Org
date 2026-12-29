# GlobSuite - Authentication & Session Architecture

## 1. Authentication Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    participant User as Web / Mobile User
    participant Gateway as Nginx / API Endpoint
    participant AuthEngine as Django SimpleJWT & Auth Engine
    participant Cache as Redis Session & Brute-Force Tracker
    participant DB as MySQL DB

    User->>Gateway: POST /api/v1/auth/login/ (username/email, password)
    Gateway->>AuthEngine: Validate Payload
    AuthEngine->>Cache: Check lockout status for IP & User
    alt Account is Locked
        Cache-->>AuthEngine: Lockout active (remaining seconds)
        AuthEngine-->>User: 429 Too Many Requests (Account locked)
    else Account is Active
        AuthEngine->>DB: Query User & Verify Argon2 / PBKDF2 Password
        alt Invalid Password
            AuthEngine->>Cache: Increment failed_attempts counter
            AuthEngine->>DB: Increment failed_login_attempts
            AuthEngine-->>User: 401 Unauthorized (Invalid credentials)
        else Valid Password
            AuthEngine->>Cache: Reset failed attempts
            alt MFA Enabled
                AuthEngine->>AuthEngine: Generate temporary MFA Token (5-minute TTL)
                AuthEngine-->>User: 200 OK { mfa_required: true, mfa_token: "..." }
                User->>AuthEngine: POST /api/v1/auth/mfa/verify/ (mfa_token, code)
                AuthEngine->>AuthEngine: Validate TOTP / SMS Code
            end
            AuthEngine->>DB: Record last_login_at & IP
            AuthEngine->>AuthEngine: Issue Access Token (15m) + Refresh Token (7d)
            AuthEngine-->>User: 200 OK { access, refresh, user, company, portal_type }
        end
    end

    Note over User, AuthEngine: Token Refresh Cycle
    User->>Gateway: POST /api/v1/auth/token/refresh/ (refresh)
    Gateway->>AuthEngine: Validate Refresh Token & Blacklist
    AuthEngine->>DB: Issue new Access Token + Rotated Refresh Token
    AuthEngine->>DB: Blacklist previous Refresh Token
    AuthEngine-->>User: 200 OK { access, refresh }
```

---

## 2. Security Controls

1. **Brute Force & Lockout Policy**:
   - 5 consecutive failed attempts trigger a 15-minute account lockout.
   - Lockout state is stored in Redis cache for instantaneous evaluation with fallback to MySQL `lockout_until`.

2. **Role-Based Portal Routing**:
   - `is_platform_admin = True` -> Automatically routed to `/admin/dashboard` (GlobSuite Central Management).
   - `is_company_admin = True` -> Routed to `/portal/dashboard` (Company Enterprise Portal).
   - Distributor roles -> Routed to `/distributor/dashboard`.
   - Employee roles -> Routed to `/tenant/workspace` (scoped to their assigned department/branch).

3. **Cross-Platform Token Storage**:
   - **Web**: Stored in HTTP-only Secure Cookies or Redux in-memory with encrypted local refresh storage.
   - **Mobile**: Encrypted storage via `Expo SecureStore` (hardware keystore on Android / Keychain on iOS).


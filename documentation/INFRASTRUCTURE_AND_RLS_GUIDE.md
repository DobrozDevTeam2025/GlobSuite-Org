# GlobSuite Server, Infrastructure, Database RLS & OWASP Testing Guide

## 1. Environment & Secret Management
- Never commit `.env` with production credentials. Rotate `DJANGO_SECRET_KEY` (>= 50 cryptographically random chars) and set `DJANGO_DEBUG=False` in production.
- Set `CORS_ALLOWED_ORIGINS=https://app.yourdomain.com`, `CORS_ALLOW_ALL_ORIGINS=False`, and `CSRF_TRUSTED_ORIGINS=https://app.yourdomain.com`.
- Store secrets in AWS Secrets Manager / HashiCorp Vault / Azure Key Vault / Kubernetes Sealed Secrets.

## 2. Firewall, SSH & Reverse Proxy (Production Linux Baseline)
```bash
# UFW Firewall: Allow only SSH (restricted), HTTP (redirect) & HTTPS
ufw default deny incoming
ufw default allow outgoing
ufw allow from <OPS_BASTION_IP> to any port 22 proto tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```
- **SSH Hardening (`/etc/ssh/sshd_config`):** `PasswordAuthentication no`, `PermitRootLogin no`, `PubkeyAuthentication yes`, `AllowUsers deploy`.
- **Cloudflare / Nginx WAF:** Terminate TLS 1.2/1.3, enable Cloudflare Managed OWASP Ruleset + Bot Fight / Rate Limiting on `/api/v1/auth/*` (10 req/min per IP), forward `X-Forwarded-Proto: https` and `CF-Connecting-IP`.

## 3. Database Security & Least Privilege
### PostgreSQL Row-Level Security (RLS) Template
```sql
ALTER TABLE freight_master_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_policy ON freight_master_jobs
  USING (company_id = current_setting('app.current_company_id', true)::int);
```
### MySQL 8 Least-Privilege Grant Template
```sql
CREATE USER 'globsuite_app'@'10.0.%' IDENTIFIED WITH caching_sha2_password BY '<STRONG_RANDOM_SECRET>';
GRANT SELECT, INSERT, UPDATE, DELETE ON globsuite.* TO 'globsuite_app'@'10.0.%';
REVOKE DROP, ALTER, SUPER, FILE ON *.* FROM 'globsuite_app'@'10.0.%';
FLUSH PRIVILEGES;
```
- **Backups:** Encrypt daily snapshots (`pg_dump | gpg` or KMS-encrypted EBS/RDS snapshots), store offsite/immutable for retention window, and record verification checksums in the Security Admin -> Backup & Recovery module.

## 4. Automated Security Verification Commands
```powershell
# 1. Django OWASP Security Unit & Integration Tests
$env:DB_ENGINE='sqlite'; $env:DB_NAME='local_dev.sqlite3'
.\backend\venv\Scripts\python.exe .\backend\manage.py test apps.security.sec_tests -v 2

# 2. Django Deployment Security Check
.\backend\venv\Scripts\python.exe .\backend\manage.py check --deploy

# 3. Frontend Type Check & Production Build
Set-Location frontend-web; npx tsc --noEmit; npm run build
```

### OWASP ZAP Baseline Scan (Docker — Staging/Local Only)
```bash
docker run --rm -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://host.docker.internal:8000/api/docs/
```

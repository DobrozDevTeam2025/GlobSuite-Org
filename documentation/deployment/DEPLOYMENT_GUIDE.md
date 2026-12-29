# GlobSuite - Production Deployment & Operations Guide

## 1. Prerequisites
- Docker Engine 24+ & Docker Compose v2+
- Python 3.12+ (if deploying natively)
- Node.js v20+ / npm 10+
- MySQL 8.x with `utf8mb4_unicode_ci`
- Redis 7.x
- Domain names configured with SSL (Let's Encrypt or Cloudflare)

---

## 2. Environment Variables Specification

Create `.env` in the project root:

```env
# Django Core
DJANGO_SECRET_KEY=production-secure-random-256-bit-key
DJANGO_DEBUG=False
ALLOWED_HOSTS=api.globsuite.io,portal.globsuite.io,localhost

# Database Configuration (MySQL 8.x)
DB_NAME=globsuite
DB_USER=globsuite_user
DB_PASSWORD=VeryStrongProductionPassword123!
DB_HOST=127.0.0.1
DB_PORT=3306

# Asynchronous Tasks & Caching
CELERY_BROKER_URL=redis://127.0.0.1:6379/0
CELERY_RESULT_BACKEND=redis://127.0.0.1:6379/0

# Cryptographic License Authority
# Store your Ed25519 root signing private key in Vault or base64 format here
GLOBSUITE_SIGNING_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"

# Web Client Configuration
VITE_API_URL=https://api.globsuite.io/api/v1
```

---

## 3. Deployment with Docker Compose

1. Clone repository:
   ```bash
   git clone https://github.com/globsuite/globsuite.git
   cd globsuite
   ```

2. Build and launch services:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.yml up -d --build
   ```

3. Run database migrations:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.yml exec backend python manage.py migrate
   ```

4. Seed default enterprise data (products, superadmin, plans, tiers):
   ```bash
   docker compose -f infrastructure/docker/docker-compose.yml exec backend python manage.py seed_globsuite
   ```

5. Verify services status:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.yml ps
   ```

---

## 4. Native Linux / Systemd Setup

### 4.1 Gunicorn Systemd Service (`/etc/systemd/system/globsuite-backend.service`)
```ini
[Unit]
Description=GlobSuite Gunicorn Backend
After=network.target mysql.service redis.service

[Service]
User=globsuite
WorkingDirectory=/opt/globsuite/backend
ExecStart=/opt/globsuite/venv/bin/gunicorn config.wsgi:application \
          --workers 4 \
          --bind 127.0.0.1:8000 \
          --access-logfile /var/log/globsuite/access.log \
          --error-logfile /var/log/globsuite/error.log
Restart=always

[Install]
WantedBy=multi-user.target
```

### 4.2 Celery Worker Systemd Service (`/etc/systemd/system/globsuite-celery.service`)
```ini
[Unit]
Description=GlobSuite Celery Workers
After=network.target redis.service

[Service]
User=globsuite
WorkingDirectory=/opt/globsuite/backend
ExecStart=/opt/globsuite/venv/bin/celery -A config worker --loglevel=INFO --concurrency=4
Restart=always

[Install]
WantedBy=multi-user.target
```

### 4.3 Celery Beat Scheduler Systemd Service (`/etc/systemd/system/globsuite-beat.service`)
```ini
[Unit]
Description=GlobSuite Celery Beat Scheduler
After=network.target redis.service

[Service]
User=globsuite
WorkingDirectory=/opt/globsuite/backend
ExecStart=/opt/globsuite/venv/bin/celery -A config beat --loglevel=INFO
Restart=always

[Install]
WantedBy=multi-user.target
```

---

## 5. Automated Backup Schedule (Cron)

Edit crontab (`crontab -e`):
```cron
# Run daily database backup at 02:00 AM UTC
0 2 * * * /opt/globsuite/infrastructure/scripts/backup_mysql.sh >> /var/log/globsuite/backup.log 2>&1
```


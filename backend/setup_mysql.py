import os
import sys
import subprocess
from pathlib import Path
import pymysql

BASE_DIR = Path(__file__).resolve().parent

passwords = [
    os.environ.get('DB_PASSWORD', 'root'),
    'root',
    '',
    'admin',
    '123456',
    'Admin@123456'
]

seen = set()
tested_passwords = [p for p in passwords if not (p in seen or seen.add(p))]

print("=" * 60)
print("Connecting to MySQL Server (127.0.0.1:3306)...")
print("=" * 60)

conn = None
working_password = None

for pw in tested_passwords:
    try:
        conn = pymysql.connect(
            host='127.0.0.1',
            port=3306,
            user='root',
            password=pw,
            charset='utf8mb4'
        )
        working_password = pw
        display_pw = '[EMPTY]' if pw == '' else pw
        print(f"✓ Connected successfully to MySQL! (root password: {display_pw})")
        break
    except pymysql.MySQLError as e:
        if e.args[0] == 2003:
            print("❌ Cannot connect to MySQL on 127.0.0.1:3306.")
            print("   The MySQL80 service is currently STOPPED.")
            print("   Please start the service:")
            print("   -> Open Task Manager > Services > Right-click 'MySQL80' > Start")
            print("   -> OR run 'net start MySQL80' in an Administrator PowerShell/CMD.")
            sys.exit(1)
        continue

if not conn:
    print("❌ Could not connect with tested passwords.")
    print("   Please edit DB_PASSWORD in backend/.env to match your MySQL root password.")
    sys.exit(1)

# Create database globsuite if not exists
try:
    with conn.cursor() as cur:
        cur.execute("CREATE DATABASE IF NOT EXISTS globsuite CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
        print("✓ Database 'globsuite' is ready.")
    conn.close()
except Exception as e:
    print(f"❌ Error creating database: {e}")
    sys.exit(1)

# Update .env with working password
env_file = BASE_DIR / '.env'
env_content = f"""# Database Configuration (MySQL 8.x)
DB_ENGINE=mysql
DB_NAME=globsuite
DB_USER=root
DB_PASSWORD={working_password}
DB_HOST=127.0.0.1
DB_PORT=3306

# Django Settings
DJANGO_SECRET_KEY=globsuite-insecure-enterprise-master-key-2026-prod-ready-salt
DJANGO_DEBUG=True
"""
env_file.write_text(env_content, encoding='utf-8')
print("✓ Updated backend/.env with verified MySQL credentials.")

# Run migrations
print("\n" + "=" * 60)
print("Running Django migrations on MySQL...")
print("=" * 60)
python_exe = sys.executable
res_migrate = subprocess.run([python_exe, "manage.py", "migrate"], cwd=BASE_DIR)
if res_migrate.returncode != 0:
    print("❌ Migration failed.")
    sys.exit(res_migrate.returncode)

# Run seed
print("\n" + "=" * 60)
print("Seeding GlobSuite platform data into MySQL...")
print("=" * 60)
res_seed = subprocess.run([python_exe, "manage.py", "seed_globsuite"], cwd=BASE_DIR)
if res_seed.returncode != 0:
    print("❌ Seeding failed.")
    sys.exit(res_seed.returncode)

print("\n" + "=" * 60)
print("🎉 SUCCESS! Database 'globsuite' configured and populated in MySQL!")
print("=" * 60)


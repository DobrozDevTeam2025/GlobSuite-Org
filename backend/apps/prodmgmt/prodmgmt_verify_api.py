import os
import sys
import django

sys.path.insert(0, os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from rest_framework.test import APIClient
from django.contrib.auth import get_user_model

User = get_user_model()
admin = User.objects.filter(email='admin@globsuite.io').first()

client = APIClient()
client.force_authenticate(user=admin)

endpoints = [
    '/api/v1/prodmgmt/categories/tree/',
    '/api/v1/prodmgmt/groups/',
    '/api/v1/prodmgmt/products/navigation-overview/',
    '/api/v1/prodmgmt/products/',
    '/api/v1/prodmgmt/modules/',
    '/api/v1/prodmgmt/allocations/',
]

print("--- PRODMGMT API ENDPOINT TEST ---")
all_ok = True
for ep in endpoints:
    res = client.get(ep)
    if res.status_code == 200:
        data = res.data
        count = len(data.get('tree', [])) if 'tree' in data else len(data.get('results', [])) if isinstance(data, dict) and 'results' in data else len(data) if isinstance(data, list) else 1
        print(f"{ep}: 200 OK (count={count})")
    else:
        print(f"{ep}: FAILED ({res.status_code}) {getattr(res, 'data', '')}")
        all_ok = False

# Test filtering products by category_code
filter_res = client.get('/api/v1/prodmgmt/products/?category_code=SUB_AIR_CARGO')
print(f"Filter by category_code=SUB_AIR_CARGO: status={filter_res.status_code}, count={len(filter_res.data.get('results', filter_res.data))}")

print(f"OVERALL BACKEND STATUS: {'ALL PASSED' if all_ok and filter_res.status_code == 200 else 'SOME FAILED'}")

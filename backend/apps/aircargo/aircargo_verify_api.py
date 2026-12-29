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
    '/api/v1/aircargo/metrics/executive/',
    '/api/v1/aircargo/executive-metrics/',
    '/api/v1/aircargo/stations/',
    '/api/v1/aircargo/partners/',
    '/api/v1/aircargo/enquiries/',
    '/api/v1/aircargo/quotations/',
    '/api/v1/aircargo/bookings/',
    '/api/v1/aircargo/cargo-lines/',
    '/api/v1/aircargo/flight-schedules/',
    '/api/v1/aircargo/capacity-allotments/',
    '/api/v1/aircargo/mawbs/',
    '/api/v1/aircargo/hawbs/',
    '/api/v1/aircargo/warehouse-receipts/',
    '/api/v1/aircargo/screenings/',
    '/api/v1/aircargo/dangerous-goods/',
    '/api/v1/aircargo/ulds/',
    '/api/v1/aircargo/manifests/',
    '/api/v1/aircargo/flight-events/',
    '/api/v1/aircargo/customs-declarations/',
    '/api/v1/aircargo/delivery-pods/',
    '/api/v1/aircargo/irregularities/',
    '/api/v1/aircargo/charge-lines/',
    '/api/v1/aircargo/documents/',
]

results = []
all_passed = True
for ep in endpoints:
    res = client.get(ep)
    if res.status_code == 200:
        count = len(res.data.get('results', [])) if isinstance(res.data, dict) and 'results' in res.data else len(res.data) if isinstance(res.data, list) else 1
        results.append(f"{ep}: 200 OK (count={count})")
    else:
        results.append(f"{ep}: FAILED ({res.status_code}) {getattr(res, 'data', '')}")
        all_passed = False

# Test POST actions: calculate_weight and validate_mawb
w_res = client.post('/api/v1/aircargo/bookings/calculate-weight/', {
    'piece_count': 4,
    'length_cm': 120,
    'width_cm': 80,
    'height_cm': 160,
    'gross_weight_kg': 500
}, format='json')

m_res = client.post('/api/v1/aircargo/mawbs/validate-mawb/', {
    'mawb_number': '020-91823415'
}, format='json')

print('--- AIR CARGO API VERIFICATION ---')
for r in results:
    print(r)
print(f'/api/v1/aircargo/bookings/calculate-weight/: {w_res.status_code} -> {w_res.data}')
print(f'/api/v1/aircargo/mawbs/validate-mawb/: {m_res.status_code} -> {m_res.data}')
is_everything_good = all_passed and w_res.status_code == 200 and m_res.status_code == 200
print(f'OVERALL STATUS: {"ALL PASSED" if is_everything_good else "SOME FAILED"}')

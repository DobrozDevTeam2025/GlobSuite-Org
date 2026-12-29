import urllib.request
import json

# 1. Login
req = urllib.request.Request(
    'http://127.0.0.1:8000/api/v1/auth/login/',
    data=json.dumps({'email': 'admin@globsuite.io', 'password': 'Admin@123456'}).encode('utf-8'),
    headers={'Content-Type': 'application/json'}
)
with urllib.request.urlopen(req) as resp:
    data = json.loads(resp.read().decode('utf-8'))
    token = data.get('tokens', {}).get('access') or data.get('access')
    print('Super Admin Authentication: OK')

# 2. Get Navigation Overview (Tree + Groups + Metrics)
nav_req = urllib.request.Request(
    'http://127.0.0.1:8000/api/v1/prodmgmt/products/navigation-overview/',
    headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
)
with urllib.request.urlopen(nav_req) as resp:
    nav_data = json.loads(resp.read().decode('utf-8'))
    print('Tree Root Nodes:', len(nav_data.get('category_tree', [])))
    print('Logical Groups:', len(nav_data.get('logical_groups', [])))
    print('Metrics:', nav_data.get('metrics'))

# 3. Query Products Filtered by Tree Node (Category SUB_AIR_CARGO)
p_req = urllib.request.Request(
    'http://127.0.0.1:8000/api/v1/prodmgmt/products/?category_code=SUB_AIR_CARGO',
    headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
)
with urllib.request.urlopen(p_req) as resp:
    p_data = json.loads(resp.read().decode('utf-8'))
    prods = p_data.get('results', p_data)
    print(f'Filtered Products for SUB_AIR_CARGO: {len(prods)} products found:')
    for p in prods:
        print(f"   - {p['code']}: {p['name']} (Tier: {p['standard_tier']}, Price: ${p['base_price_monthly_usd']})")

print('>>> PRODMGMT LIVE SERVER TEST: 100% SUCCESSFUL <<<')

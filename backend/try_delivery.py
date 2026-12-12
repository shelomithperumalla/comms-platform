import getpass
import time

import requests

BASE = "http://127.0.0.1:8000/api"
email = input("Email: ")
password = getpass.getpass("Password: ")
r = requests.post(f"{BASE}/auth/login/", json={"email": email, "password": password})
if r.status_code != 200:
    raise SystemExit(f"Login failed: {r.status_code} {r.text}")
H = {"Authorization": f"Bearer {r.json()['access']}"}

r = requests.post(f"{BASE}/campaigns/4/send/", headers=H)
print("send ->", r.status_code, r.json())

time.sleep(25)
r = requests.get(f"{BASE}/deliveries/", headers=H, params={"campaign": 4})
data = r.json()
rows = data["results"] if isinstance(data, dict) else data
for d in rows:
    print(d["member_name"], d["channel"], d["status"], "attempts:", d["attempts"], d["error"])

failed = [d for d in rows if d["status"] == "failed"]
if failed:
    r = requests.post(f"{BASE}/deliveries/{failed[0]['id']}/retry/", headers=H)
    print("retry ->", r.status_code, r.json()["status"])
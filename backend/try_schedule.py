import getpass
import requests

BASE = "http://127.0.0.1:8000/api"
email = input("Email: ")
password = getpass.getpass("Password: ")

r = requests.post(f"{BASE}/auth/login/", json={"email": email, "password": password})
H = {"Authorization": f"Bearer {r.json()['access']}"}

r = requests.patch(
    f"{BASE}/campaigns/4/",
    headers=H,
    json={"status": "active", "scheduled_at": "2026-12-20T10:00:00Z"},
)
print(r.status_code, r.json())
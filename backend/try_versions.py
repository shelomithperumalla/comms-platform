import getpass
import requests

BASE = "http://127.0.0.1:8000/api"

email = input("Email: ")
password = getpass.getpass("Password: ")


def show(title, r):
    print(f"\n--- {title} -> {r.status_code}")
    try:
        print(r.json())
    except Exception:
        print(r.text[:300])


# 1. Login
r = requests.post(f"{BASE}/auth/login/", json={"email": email, "password": password})
show("login", r)
if r.status_code != 200:
    raise SystemExit("Login failed")
H = {"Authorization": f"Bearer {r.json()['access']}"}

# 2. Pick the first existing campaign
r = requests.get(f"{BASE}/campaigns/", headers=H)
data = r.json()
campaigns = data["results"] if isinstance(data, dict) else data
if not campaigns:
    raise SystemExit("No campaigns found. Create one in the UI first.")
cid = campaigns[0]["id"]
print("\nUsing campaign id:", cid)

# 3. Create a version
r = requests.post(
    f"{BASE}/message-versions/",
    headers=H,
    json={
        "campaign": cid,
        "language": "hi",
        "tone": "informative",
        "body": "Free health camp this Sunday at the community hall, 9 AM to 1 PM. Everyone is welcome.",
    },
)
show("create version", r)
if r.status_code != 201:
    raise SystemExit("Create failed")
vid = r.json()["id"]

# 4. AI review (this was timing out before, so wait up to 90s)
r = requests.post(f"{BASE}/message-versions/{vid}/review/", headers=H, timeout=90)
show("AI review", r)

# 5. Approve
r = requests.post(f"{BASE}/message-versions/{vid}/approve/", headers=H)
show("approve", r)

# 6. Try to schedule the campaign
r = requests.patch(
    f"{BASE}/campaigns/{cid}/",
    headers=H,
    json={"status": "active", "scheduled_at": "2026-12-20T10:00:00Z"},
)
show("schedule campaign", r)
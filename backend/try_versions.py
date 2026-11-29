from rest_framework.test import APIClient
from accounts.models import User
from campaigns.models import Campaign

admin = User.objects.filter(role="administrator").first()
org = admin.organization
staff = User.objects.create_user(
    email="tmp-staff@example.com", password="x",
    role="communication_team", organization=org,
)
camp = Campaign.objects.create(
    organization=org, title="TEST campaign", objective="Test objective",
    key_message="Test message", created_by=admin,
)


def client_for(user):
    c = APIClient(HTTP_HOST="127.0.0.1")
    c.force_authenticate(user)
    return c


a, s = client_for(admin), client_for(staff)
msg = (
    "Health Department: Free polio drops for children under five this Sunday, "
    "6 December, 9 am to 5 pm at your nearest health centre. "
    "Please bring the child's immunisation card. Helpline: 104."
)
try:
    r = s.post("/api/message-versions/", {"campaign": camp.id, "language": "en", "tone": "informative", "body": msg}, format="json")
    print("1 staff creates version ->", r.status_code)
    vid = r.json()["id"]
    r = a.patch(f"/api/campaigns/{camp.id}/", {"status": "active"}, format="json")
    print("2 activate before approval ->", r.status_code, r.json())
    r = s.post(f"/api/message-versions/{vid}/approve/")
    print("3 staff tries to approve ->", r.status_code)
    r = a.post(f"/api/message-versions/{vid}/approve/")
    print("4 admin approves before review ->", r.status_code, r.json())
    r = a.post(f"/api/message-versions/{vid}/review/")
    body = r.json() 
    if r.status_code != 200:
        print("     detail:", body)
    v = body.get("version", {})
    print("5 AI review ->", r.status_code, "passed:", v.get("review_passed"), "score:", v.get("review_score"))
    for i in body.get("issues", []):
        print("     -", i["severity"], "|", i["source"], "|", i["text"])
    r = a.post(f"/api/message-versions/{vid}/approve/")
    print("6 admin approves ->", r.status_code)
    r = a.patch(f"/api/campaigns/{camp.id}/", {"status": "active"}, format="json")
    print("7 activate after approval ->", r.status_code)
finally:
    camp.delete()
    staff.delete()
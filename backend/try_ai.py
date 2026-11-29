from rest_framework.test import APIClient
from accounts.models import User

user = User.objects.first()
print("Testing as role:", user.role)

anon = APIClient(HTTP_HOST="127.0.0.1")
r = anon.post("/api/ai/translate/", {"text": "Wash your hands.", "source": "en", "target": "ta"}, format="json")
print("Not logged in ->", r.status_code)

client = APIClient(HTTP_HOST="127.0.0.1")
client.force_authenticate(user)

r = client.post("/api/ai/translate/", {"text": "Wash your hands with soap.", "source": "en", "target": "ta"}, format="json")
print("Translate ->", r.status_code, r.json())

r = client.post("/api/ai/translate/", {"text": "x" * 5000, "source": "en", "target": "ta"}, format="json")
print("Too long ->", r.status_code)
from fastapi import FastAPI

app = FastAPI(
    title="Comms Platform AI Service",
    description="AI content generation, translation, personalization, "
    "sentiment analysis and content quality validation.",
    version="0.1.0",
)


@app.get("/health")
def health_check():
    """Tiny endpoint Django (and we) can call to check the AI service is alive."""
    return {"status": "ok", "service": "ai_service"}
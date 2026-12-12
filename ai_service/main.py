from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from sentiment import router as sentiment_router
from translator import SUPPORTED_LANGUAGES, translate_text
from m2_routes import router as m2_router  # NEW

app = FastAPI(
    title="Comms Platform AI Service",
    description="AI content generation, translation, personalization, "
    "sentiment analysis and content quality validation.",
    version="0.1.0",
)

app.include_router(sentiment_router)
app.include_router(m2_router)  # NEW


class TranslateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    target_language: str


class TranslateResponse(BaseModel):
    original_text: str
    target_language: str
    translated_text: str
    provider: str


@app.get("/health")
def health_check():
    """Tiny endpoint Django (and we) can call to check the AI service is alive."""
    return {"status": "ok", "service": "ai_service"}


@app.get("/languages")
def list_languages():
    """The languages the platform can translate into."""
    return SUPPORTED_LANGUAGES


@app.post("/translate", response_model=TranslateResponse)
def translate(request: TranslateRequest):
    if request.target_language not in SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported language. Use one of: "
            + ", ".join(SUPPORTED_LANGUAGES),
        )
    try:
        translated, provider = translate_text(
            request.text, request.target_language
        )
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Translation service is unavailable. Try again later.",
        )
    return TranslateResponse(
        original_text=request.text,
        target_language=request.target_language,
        translated_text=translated,
        provider=provider,
    )
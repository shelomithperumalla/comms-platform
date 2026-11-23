from deep_translator import GoogleTranslator

# Languages the platform supports (code -> name)
SUPPORTED_LANGUAGES = {
    "en": "English",
    "te": "Telugu",
    "hi": "Hindi",
    "ta": "Tamil",
}


def translate_text(text: str, target_language: str) -> tuple[str, str]:
    """Translate text into the target language.

    Returns (translated_text, provider_name).
    """
    translator = GoogleTranslator(source="auto", target=target_language)
    return translator.translate(text), "google"
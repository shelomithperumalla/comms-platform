# Languages the platform supports (code -> name)
SUPPORTED_LANGUAGES = {
    "en": "English",
    "te": "Telugu",
    "hi": "Hindi",
    "ta": "Tamil",
}


def translate_text(text: str, target_language: str) -> tuple[str, str]:
    """Placeholder translator. Step 2 replaces this with a real provider.

    Returns (translated_text, provider_name).
    """
    language_name = SUPPORTED_LANGUAGES[target_language]
    return f"[{language_name}] {text}", "placeholder"
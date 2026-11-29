import os
from google import genai
from google.genai import types

_client = None


class GeminiUnavailable(Exception):
    pass


class GeminiQuotaExceeded(Exception):
    pass


def _model() -> str:
    return os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")


def _get_client():
    global _client
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise GeminiUnavailable("GEMINI_API_KEY belum diatur")
    if _client is None:
        timeout_ms = int(os.getenv("GEMINI_TIMEOUT_MS", "15000"))
        _client = genai.Client(api_key=key, http_options=types.HttpOptions(timeout=timeout_ms))
    return _client


def generate(prompt: str) -> str:
    """Panggil Gemini. Melempar GeminiQuotaExceeded atau GeminiUnavailable bila gagal."""
    try:
        resp = _get_client().models.generate_content(
            model=_model(), contents=prompt,
            config=types.GenerateContentConfig(temperature=0.2))
        return (resp.text or "").strip()
    except GeminiUnavailable:
        raise
    except Exception as e:  # SDK melempar beberapa jenis error; dipetakan sederhana
        msg = str(e).lower()
        code = getattr(e, "code", None)
        if code == 429 or "429" in msg or "quota" in msg or "resource_exhausted" in msg:
            raise GeminiQuotaExceeded(str(e)) from e
        raise GeminiUnavailable(str(e)) from e

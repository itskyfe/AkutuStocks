"""Pembungkus Gemini: generasi jawaban dan embedding, dengan percobaan ulang dan model cadangan."""
import logging
import os
import time

import numpy as np
from google import genai
from google.genai import types

log = logging.getLogger("akutustocks.gemini")
_client = None


class GeminiUnavailable(Exception):
    pass


class GeminiQuotaExceeded(Exception):
    pass


def _model() -> str:
    return os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")


def _fallback_model():
    v = os.getenv("GEMINI_MODEL_FALLBACK", "").strip()
    return v or None


def _embed_model() -> str:
    return os.getenv("GEMINI_EMBED_MODEL", "gemini-embedding-001")


def embed_dim() -> int:
    return int(os.getenv("GEMINI_EMBED_DIM", "768"))


def _get_client():
    global _client
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise GeminiUnavailable("GEMINI_API_KEY belum diatur")
    if _client is None:
        timeout_ms = int(os.getenv("GEMINI_TIMEOUT_MS", "15000"))
        _client = genai.Client(api_key=key, http_options=types.HttpOptions(timeout=timeout_ms))
    return _client


def _is_quota(e: Exception) -> bool:
    msg = str(e).lower()
    return getattr(e, "code", None) == 429 or "429" in msg or "quota" in msg or "resource_exhausted" in msg


def _is_transient(e: Exception) -> bool:
    msg = str(e).lower()
    code = getattr(e, "code", None)
    return (code in (500, 502, 503, 504) or "503" in msg or "unavailable" in msg or "overloaded" in msg
            or "timeout" in msg or "timed out" in msg or "deadline" in msg)


def generate(prompt: str) -> str:
    """Panggil Gemini. Satu kali percobaan ulang untuk gangguan sementara (mis. 503), lalu model cadangan
    bila GEMINI_MODEL_FALLBACK diisi. Total waktu dibatasi GEMINI_TOTAL_BUDGET_S.
    Melempar GeminiQuotaExceeded atau GeminiUnavailable bila semuanya gagal."""
    budget = float(os.getenv("GEMINI_TOTAL_BUDGET_S", "25"))
    delay = float(os.getenv("GEMINI_RETRY_DELAY_S", "1.5"))
    start = time.monotonic()
    models = [_model()]
    if _fallback_model() and _fallback_model() != _model():
        models.append(_fallback_model())
    last: Exception = GeminiUnavailable("Gemini tidak merespons")
    for m in models:
        for attempt in range(2):
            if time.monotonic() - start > budget:
                raise last
            try:
                resp = _get_client().models.generate_content(
                    model=m, contents=prompt, config=types.GenerateContentConfig(temperature=0.2))
                text = (resp.text or "").strip()
                if text:
                    return text
                last = GeminiUnavailable("Respons kosong")
                break
            except GeminiUnavailable:
                raise
            except Exception as e:  # SDK melempar beberapa jenis error
                log.warning("Gemini %s gagal (percobaan %d): %s", m, attempt + 1, type(e).__name__)
                if _is_quota(e):
                    last = GeminiQuotaExceeded(str(e))
                    break
                last = GeminiUnavailable(str(e))
                if _is_transient(e) and attempt == 0:
                    time.sleep(delay)
                    continue
                break
    raise last


def embed(texts: list[str], task_type: str) -> np.ndarray:
    """Embedding teks (L2-ternormalisasi). task_type: RETRIEVAL_DOCUMENT atau RETRIEVAL_QUERY."""
    try:
        resp = _get_client().models.embed_content(
            model=_embed_model(), contents=list(texts),
            config=types.EmbedContentConfig(task_type=task_type, output_dimensionality=embed_dim()))
        vecs = [e.values for e in resp.embeddings]
    except GeminiUnavailable:
        raise
    except Exception as e:
        log.warning("Embedding gagal: %s", type(e).__name__)
        if _is_quota(e):
            raise GeminiQuotaExceeded(str(e)) from e
        raise GeminiUnavailable(str(e)) from e
    if len(vecs) != len(texts):
        raise GeminiUnavailable("Jumlah embedding tidak sesuai")
    a = np.asarray(vecs, dtype="float32")
    return a / np.clip(np.linalg.norm(a, axis=1, keepdims=True), 1e-12, None)

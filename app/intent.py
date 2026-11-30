import logging
import os
import sys
from pathlib import Path

from app.schemas import INTENTS  # noqa: F401  (dipakai modul lain)

log = logging.getLogger("akutustocks.intent")

# preprocess.py ada di folder utama dan harus bisa di-import,
# karena model .joblib memanggilnya saat memuat dan memprediksi.
ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

THRESHOLD = float(os.getenv("INTENT_THRESHOLD", "0.4"))
_MODEL = None
_LOAD_ERROR = ""


class ModelNotLoaded(RuntimeError):
    """Model intent tidak dapat dimuat (berkas hilang atau versi library tidak cocok)."""


def _load_model():
    global _MODEL, _LOAD_ERROR
    if _MODEL is not None:
        return _MODEL
    path = os.getenv("MODEL_PATH", str(ROOT / "models" / "intent_model.joblib"))
    if not os.path.isabs(path):
        path = str(ROOT / path)
    if not os.path.exists(path):
        _LOAD_ERROR = f"Berkas model tidak ditemukan: {path}"
        return None
    try:
        import joblib
        _MODEL = joblib.load(path)
    except Exception as e:  # versi scikit-learn tidak cocok, berkas rusak, preprocess.py tidak ditemukan
        _LOAD_ERROR = f"Model gagal dimuat: {type(e).__name__}: {e}"
        log.error(_LOAD_ERROR)
        return None
    return _MODEL


def model_loaded() -> bool:
    return _load_model() is not None


def load_error() -> str:
    return _LOAD_ERROR


def predict_intent(text: str) -> tuple[str, float]:
    model = _load_model()
    if model is not None:
        proba = model.predict_proba([text])[0]
        i = int(proba.argmax())
        intent, score = str(model.classes_[i]), float(proba[i])
    elif os.getenv("ALLOW_STUB") == "1":
        intent, score = _stub(text)  # hanya untuk pengembangan tanpa model
    else:
        raise ModelNotLoaded(_LOAD_ERROR or "Model intent belum dimuat")
    if score < THRESHOLD:
        return "di_luar_konteks", score
    return intent, score


def _stub(text: str) -> tuple[str, float]:
    t = text.lower()
    rules = [
        ("status_selisih", ["selisih", "beda", "tidak sesuai"]),
        ("riwayat_aktivitas", ["riwayat", "histori", "kemarin", "aktivitas"]),
        ("prosedur_stok", ["prosedur", "sop", "cara", "langkah"]),
        ("cek_stok", ["stok", "stock", "sisa", "ada berapa", "gudang"]),
    ]
    for intent, words in rules:
        if any(w in t for w in words):
            return intent, 0.9
    return "di_luar_konteks", 0.9

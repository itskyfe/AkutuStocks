import os
import sys
from pathlib import Path
from app.schemas import INTENTS

# preprocess.py (dari Farris) ada di folder utama dan harus bisa di-import,
# karena model .joblib memanggilnya saat memuat dan memprediksi.
ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

THRESHOLD = float(os.getenv("INTENT_THRESHOLD", "0.4"))
_MODEL = None  # diisi saat model Farris sudah ada


def _load_model():
    global _MODEL
    path = os.getenv("MODEL_PATH", str(ROOT / "models" / "intent_model.joblib"))
    if _MODEL is None and os.path.exists(path):
        import joblib
        _MODEL = joblib.load(path)
    return _MODEL


def predict_intent(text: str) -> tuple[str, float]:
    model = _load_model()
    if model is not None:
        # Asumsi: pipeline scikit-learn (TF-IDF + klasifikator) dengan predict_proba.
        proba = model.predict_proba([text])[0]
        i = int(proba.argmax())
        intent, score = str(model.classes_[i]), float(proba[i])
    else:
        intent, score = _stub(text)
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
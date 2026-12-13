"""Uji contoh klasifikasi intent dengan model asli.

Jalankan dari folder utama repositori: python tests/test_model.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from dotenv import load_dotenv

load_dotenv(ROOT / ".env")

from app.intent import THRESHOLD, predict_intent

print(f"Ambang aktif: {THRESHOLD}")

kasus = json.loads((Path(__file__).parent / "contoh_uji.json").read_text(encoding="utf-8"))
cocok = 0
for k in kasus:
    intent, skor = predict_intent(k["text"])
    benar = intent == k["intent_diharapkan"]
    cocok += benar
    print(f"{'OK ' if benar else 'XX '} {k["intent_diharapkan"]} -> {intent} {skor:.3f} | {k['text']}")
print(f"{cocok}/{len(kasus)} sesuai")

"""Cek koneksi ke Gemini dengan satu pertanyaan contoh. Butuh GEMINI_API_KEY di .env.

Jalankan dari folder utama repositori: python scripts/cek_gemini.py
"""
import os
import sys
import time

from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv(override=True)

key = os.getenv("GEMINI_API_KEY")
if not key:
    sys.exit("GEMINI_API_KEY belum diisi di .env")

model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
timeout_ms = int(os.getenv("GEMINI_TIMEOUT_MS", "15000"))
prompt = (
    "Kamu asisten stok toko kaos kaki. Dari data berikut, jawab singkat dalam bahasa Indonesia.\n"
    'Data: [{"barang": "Kaos kaki Sakura", "gudang": "Gudang 2", "stok": 3}]\n'
    "Pertanyaan: stok kaos kaki sakura di gudang 2 berapa?"
)

client = genai.Client(api_key=key, http_options=types.HttpOptions(timeout=timeout_ms))
print(f"Menghubungi {model} (batas waktu {timeout_ms // 1000} dtk)...", flush=True)
mulai = time.time()
try:
    hasil = client.models.generate_content(model=model, contents=prompt)
    print(f"[OK] {model} ({time.time() - mulai:.1f} dtk)\n{hasil.text}")
except Exception as e:
    print(f"[GAGAL] model={model} | {type(e).__name__}: {e}")

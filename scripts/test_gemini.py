import os, sys, time
from dotenv import load_dotenv
load_dotenv(override=True)
from google import genai
from google.genai import types

key = os.getenv("GEMINI_API_KEY")
if not key:
    sys.exit("GEMINI_API_KEY belum diisi di .env")
model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
prompt = ("Kamu asisten stok toko kaos kaki. Dari data berikut, jawab singkat dalam bahasa Indonesia.\n"
          "Data: [{\"barang\": \"Kaos kaki Sakura\", \"gudang\": \"Gudang 2\", \"stok\": 3}]\n"
          "Pertanyaan: stok kaos kaki sakura di gudang 2 berapa?")

timeout_ms = int(os.getenv("GEMINI_TIMEOUT_MS", "15000"))
client = genai.Client(api_key=key, http_options=types.HttpOptions(timeout=timeout_ms))   # simpan client di variabel agar tidak tertutup
print(f"Menghubungi {model} (batas waktu {timeout_ms // 1000} dtk)...", flush=True)
t = time.time()
try:
    r = client.models.generate_content(model=model, contents=prompt)
    print(f"[OK] {model} ({time.time()-t:.1f} dtk)\n{r.text}")
except Exception as e:
    print(f"[GAGAL] model={model} | {type(e).__name__}: {e}")
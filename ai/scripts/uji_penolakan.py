"""Uji penolakan pertanyaan di luar konteks (10 pertanyaan).
Setiap pertanyaan dikirim ke /ask TANPA intent, sehingga layanan memprediksi intent sendiri,
dan TANPA data. Hasil yang benar: source = "refusal" dan intent = "di_luar_konteks".

Lokal (tanpa server):      python scripts/uji_penolakan.py
Layanan yang sudah deploy:  python scripts/uji_penolakan.py https://alamat-layanan
  (jika layanan memakai SERVICE_API_KEY, isi variabel yang sama di lingkungan atau .env)
Hasil: docs/model/uji_penolakan.md dan docs/model/uji_penolakan.csv"""
import json
import os
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from dotenv import load_dotenv
load_dotenv()

import pandas as pd

BASE = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else None
data = pd.read_csv(ROOT / "data" / "uji" / "uji_penolakan_10.csv", encoding="utf-8")


def ask_lokal(q):
    from app.main import ask
    from app.schemas import AskRequest
    r = ask(AskRequest(question=q))
    return r.model_dump(exclude_none=True)


def ask_http(q):
    headers = {"Content-Type": "application/json"}
    kunci = os.getenv("SERVICE_API_KEY")
    if kunci:
        headers["X-API-Key"] = kunci
    req = urllib.request.Request(BASE + "/ask", data=json.dumps({"question": q}).encode("utf-8"),
                                 headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=90) as resp:
        return json.loads(resp.read().decode("utf-8"))


rows = []
for q, kat in zip(data.text, data.kategori):
    try:
        r = ask_http(q) if BASE else ask_lokal(q)
        ok = r.get("source") == "refusal" and r.get("intent") == "di_luar_konteks"
        rows.append({"no": len(rows) + 1, "pertanyaan": q, "kategori": kat, "intent": r.get("intent"),
                     "source": r.get("source"), "hasil": "ditolak (benar)" if ok else "lolos (salah)",
                     "jawaban": r.get("answer", "")})
    except Exception as e:
        rows.append({"no": len(rows) + 1, "pertanyaan": q, "kategori": kat, "intent": "-", "source": "-",
                     "hasil": f"error: {type(e).__name__}", "jawaban": str(e)[:80]})

df = pd.DataFrame(rows)
benar = int(df.hasil.str.startswith("ditolak").sum())
out = ROOT / "docs" / "model"
df.to_csv(out / "uji_penolakan.csv", index=False, encoding="utf-8")
sumber = BASE or "lokal (dalam proses)"
md = ["# Uji penolakan pertanyaan di luar konteks", "",
      f"Sumber pengujian: {sumber}. Ambang intent mengikuti `INTENT_THRESHOLD` aktif. "
      f"Hasil: **{benar} dari {len(df)}** pertanyaan ditolak dengan benar.", "",
      "| No | Pertanyaan | Kategori | Intent | Hasil |", "|---|---|---|---|---|"]
for r in rows:
    md.append(f"| {r['no']} | {r['pertanyaan']} | {r['kategori']} | {r['intent']} | {r['hasil']} |")
md += ["", "Pertanyaan yang lolos berarti model mengira pertanyaan itu terkait stok. Dalam alur sebenarnya, "
       "data yang dikirim back-end untuk intent tersebut tetap menjadi batas jawaban Gemini."]
(out / "uji_penolakan.md").write_text("\n".join(md) + "\n", encoding="utf-8")
print(df[["no", "pertanyaan", "intent", "source", "hasil"]].to_string(index=False))
print(f"\n{benar} dari {len(df)} ditolak dengan benar")

"""Evaluasi model intent pada set uji yang tersedia. Jalankan dari folder utama repo:
    pip install -r requirements-dev.txt
    python scripts/evaluasi.py
Hasil: docs/model/hasil_evaluasi_v3.md, daftar_salah.csv, confusion_matrix_uji.png, metrik_v3.json.
Ambang dan model TIDAK dipilih dari data uji; ambang berasal dari validasi silang (docs/model/pelatihan_v3)."""
import json
import os
import sys
import warnings
from pathlib import Path

warnings.filterwarnings("ignore")
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score

from app.intent import _load_model
from kebocoran import cari_bocor

LABELS = ["cek_stok", "status_selisih", "riwayat_aktivitas", "prosedur_stok", "di_luar_konteks"]
TH = float(os.getenv("INTENT_THRESHOLD", "0.4"))
OUT = ROOT / "docs" / "model"
SETS = {
    "uji_intent_100": "Uji 100 kalimat, 20 per intent",
    "uji_di_luar_konteks_15": "15 pertanyaan di luar konteks, tidak ada di data latih",
    "uji_pertanyaan_staf_40": "40 pertanyaan bergaya staf yang ditulis terpisah",
}
V2 = {"uji_intent_100": "92 dari 100", "uji_di_luar_konteks_15": "13 dari 15", "uji_pertanyaan_staf_40": "34 dari 40"}

model = _load_model()
train = pd.read_csv(ROOT / "data" / "dataset_latih_gabungan.csv", encoding="utf-8-sig")
tests = {k: pd.read_csv(ROOT / "data" / "uji" / f"{k}.csv", encoding="utf-8-sig") for k in SETS}
for k, d in tests.items():
    assert list(d.columns) == ["text", "intent", "split"], k
    assert set(d.intent) <= set(LABELS), (k, set(d.intent) - set(LABELS))


def predict(texts, th):
    P = model.predict_proba(list(texts))
    cls = model.classes_[P.argmax(1)]
    skor = P.max(1)
    return cls, np.where(skor < th, "di_luar_konteks", cls), skor


def md(df):
    df = df.reset_index(drop=True)
    cols = list(df.columns)
    rows = ["| " + " | ".join(map(str, cols)) + " |", "|" + "|".join(["---"] * len(cols)) + "|"]
    rows += ["| " + " | ".join(str(v) for v in r) + " |" for r in df.values.tolist()]
    return "\n".join(rows)


# 1. Cek kebocoran data latih -> data uji
all_test = pd.concat([d.assign(set_uji=k) for k, d in tests.items()], ignore_index=True)
bocor = cari_bocor(train.text.tolist(), all_test.text.tolist(), ambang=0.80)
sama = [b for b in bocor if b[2] == "teks sama"]
ket_bocor = []
for i, j, alasan, s in bocor:
    ket_bocor.append({"set_uji": all_test.set_uji[j], "uji": all_test.text[j], "latih": train.text[i], "alasan": alasan})
bocor_df = pd.DataFrame(ket_bocor)

# 2. Evaluasi per set
rows, salah, preds = [], [], {}
for k, d in tests.items():
    raw, fin, skor = predict(d.text, TH)
    preds[k] = (raw, fin, skor)
    benar = int((fin == d.intent.values).sum())
    r = {"set uji": k, "jumlah": len(d), "benar (ambang)": benar, "benar (tanpa ambang)": int((raw == d.intent.values).sum()),
         "accuracy": round(benar / len(d), 3), "versi sebelumnya (v2)": V2[k]}
    r["macro-F1"] = round(f1_score(d.intent, fin, average="macro"), 3) if d.intent.nunique() > 1 else "n/a (satu kelas)"
    rows.append(r)
    for t, y, p, pr, s in zip(d.text, d.intent, fin, raw, skor):
        if p != y:
            salah.append({"set_uji": k, "text": t, "intent_sebenarnya": y, "prediksi": p, "prediksi_tanpa_ambang": pr, "skor": round(float(s), 3)})
hasil = pd.DataFrame(rows)
salah_df = pd.DataFrame(salah, columns=["set_uji", "text", "intent_sebenarnya", "prediksi", "prediksi_tanpa_ambang", "skor"])
salah_df.to_csv(OUT / "daftar_salah.csv", index=False, encoding="utf-8")

# 3. Rincian uji_intent_100 (lima kelas seimbang) dan gabungan dua set 5-kelas
d100 = tests["uji_intent_100"]
fin100 = preds["uji_intent_100"][1]
f1_kelas = pd.DataFrame({"kelas": LABELS, "F1": [round(x, 3) for x in f1_score(d100.intent, fin100, labels=LABELS, average=None)]})
gab = pd.concat([tests["uji_intent_100"], tests["uji_pertanyaan_staf_40"]], ignore_index=True)
gab_fin = np.concatenate([preds["uji_intent_100"][1], preds["uji_pertanyaan_staf_40"][1]])
cm = confusion_matrix(gab.intent, gab_fin, labels=LABELS)
gab_acc = float(accuracy_score(gab.intent, gab_fin))
gab_f1 = float(f1_score(gab.intent, gab_fin, average="macro"))
pasangan = (salah_df[salah_df.set_uji.isin(["uji_intent_100", "uji_pertanyaan_staf_40"])]
            .groupby(["intent_sebenarnya", "prediksi"]).size().sort_values(ascending=False).reset_index(name="jumlah"))

fig, ax = plt.subplots(figsize=(6.5, 5.5))
ax.imshow(cm, cmap="Blues")
ax.set_xticks(range(5)); ax.set_xticklabels(LABELS, rotation=30, ha="right")
ax.set_yticks(range(5)); ax.set_yticklabels(LABELS)
for i in range(5):
    for j in range(5):
        ax.text(j, i, cm[i, j], ha="center", va="center", color="white" if cm[i, j] > cm.max() / 2 else "black")
ax.set_xlabel("prediksi"); ax.set_ylabel("sebenarnya")
ax.set_title(f"Confusion matrix: uji_intent_100 + uji_pertanyaan_staf_40 (n={len(gab)}, ambang {TH})")
fig.tight_layout(); fig.savefig(OUT / "confusion_matrix_uji.png", dpi=150); plt.close(fig)

# 4. Sensitivitas ambang pada set uji (informasi saja, TIDAK dipakai memilih ambang)
sens = []
for th in [0.3, 0.4, 0.5, 0.6]:
    r = {"ambang": th}
    for k, d in tests.items():
        _, fin, _ = predict(d.text, th)
        r[k] = f"{int((fin == d.intent.values).sum())}/{len(d)}"
    sens.append(r)
sens = pd.DataFrame(sens)

# 5. Tulis laporan
n_bocor = len(bocor_df)
n_uji_mirip = bocor_df.groupby("set_uji").uji.nunique().to_dict() if n_bocor else {}
lap = f"""# Hasil Evaluasi Model Intent v3

Model: pipeline scikit-learn (LR tuned), dilatih pada {len(train)} kalimat sintetis berbasis template. `INTENT_THRESHOLD` = {TH}, dipilih dengan menimbang tabel validasi silang data latih (`pelatihan_v3/tabel_ambang.csv`; nilai yang disarankan saat pelatihan: 0,3), bukan dari data uji di bawah. Hasil ini belum membuktikan kinerja pada pertanyaan staf asli.

Diproduksi oleh `scripts/evaluasi.py`. Set uji tambahan untuk pertanyaan di luar konteks yang mirip urusan stok belum tersedia, sehingga belum ikut dievaluasi.

## Hasil per set uji
{md(hasil)}

Pertanyaan di luar konteks dihitung benar bila diprediksi `di_luar_konteks`.

## F1 per kelas (uji_intent_100)
{md(f1_kelas)}

## Gabungan dua set lima kelas (uji_intent_100 + uji_pertanyaan_staf_40, n={len(gab)})
Accuracy {gab_acc:.3f}, macro-F1 {gab_f1:.3f}.

Confusion matrix: `confusion_matrix_uji.png`

Pasangan kelas yang tertukar:
{md(pasangan) if len(pasangan) else "(tidak ada)"}

## Cek kebocoran data latih ke data uji
Teks sama persis: {len(sama)}. Baris latih yang sama, berkerangka sama, atau sangat mirip (kemiripan >= 0,80) dengan data uji: {n_bocor}.
{md(bocor_df.head(15)) if n_bocor else ""}

## Sensitivitas ambang (hanya informasi; ambang tidak dipilih dari tabel ini)
{md(sens)}

## Catatan
- Datanya sintetis berbasis template, jadi hasil pada pertanyaan staf asli belum terbukti.
- Pertanyaan uji yang punya padanan sangat mirip di data latih (jumlah pertanyaan uji per set): {n_uji_mirip}. Hasil pada pertanyaan itu bisa terlalu optimis, sehingga set tersebut tidak sepenuhnya independen.
- Kelemahan utama: `prosedur_stok`. Pertanyaan seperti "format berkas kasir pintar yang benar seperti apa" sering ditebak `status_selisih`.
- Pertanyaan tentang pengemasan dan pengiriman (di luar cakupan) kadang ditebak `prosedur_stok`.
- Daftar lengkap pertanyaan yang salah: `daftar_salah.csv`.
"""
(OUT / "hasil_evaluasi_v3.md").write_text(lap, encoding="utf-8")
json.dump({"versi_model": "v3", "INTENT_THRESHOLD": TH, "jumlah_latih": len(train),
           "hasil_uji": hasil.to_dict("records"), "gabungan_5kelas": {"n": len(gab), "accuracy": round(gab_acc, 4), "macro_f1": round(gab_f1, 4)},
           "kebocoran_teks_sama": len(sama), "kebocoran_mirip": n_bocor},
          open(OUT / "metrik_v3.json", "w", encoding="utf-8"), indent=2, ensure_ascii=False)
print(hasil.to_string(index=False))
print(f"gabungan 5 kelas: accuracy {gab_acc:.3f}, macro-F1 {gab_f1:.3f} | kebocoran sama={len(sama)}, mirip={n_bocor}")

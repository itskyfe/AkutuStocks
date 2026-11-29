# AkutuStocks AI Service

Layanan AI untuk **AkutuStocks**, aplikasi pemantauan stok per gudang dan penanganan selisih barang untuk UMKM AkutuSocks (ritel kaos kaki dan aksesori, Samarinda). Proyek capstone Asah 2026, tim A26-CS047.

Layanan ini berupa REST API (FastAPI) dengan dua kemampuan:

1. **Klasifikasi intent** pertanyaan pengguna dengan model machine learning yang dilatih sendiri.
2. **Penyusunan jawaban** dengan Gemini, hanya dari data yang sudah diambil back-end dari database.

Layanan hanya dipanggil oleh back-end (Express), bukan langsung oleh front-end, sehingga API key tetap berada di sisi server.

## Latar belakang

- **Pengguna:** Owner, SPV, dan staf AkutuSocks yang mengelola stok di tiga gudang.
- **Masalah:** stok yang tercatat di aplikasi kasir (Kasir Pintar) sering berbeda dengan stok fisik. Memeriksa stok, selisih, atau riwayat perubahan menuntut pencarian manual.
- **Cara sebelumnya:** pencatatan lewat Kasir Pintar, penghitungan fisik manual, dan pertanyaan lewat chat kepada orang yang memegang data.
- **Solusi:** pengguna bertanya dengan bahasa sehari-hari, dan sistem menjawab dari data stok terkini.

## Arsitektur

```
Pengguna -> Front-end (React) -> Back-end (Express) -> Layanan AI (FastAPI)
                                       |                   |-- model intent (scikit-learn)
                                       v                   '-- Gemini API
                                   PostgreSQL
```

Alur untuk satu pertanyaan:

1. Back-end memanggil `POST /predict-intent` dengan teks pertanyaan.
2. Model menentukan satu dari lima intent. Skor di bawah `INTENT_THRESHOLD` diperlakukan sebagai `di_luar_konteks`.
3. Back-end mengambil data dari database sesuai intent, lalu memanggil `POST /ask` dengan `{question, intent, data}`.
4. Gemini hanya merangkai kalimat dari `data`. Angka tidak pernah berasal dari model bahasa.
5. Jika Gemini gagal atau kuota habis, layanan membalas dengan data apa adanya (`source: "fallback"`) beserta `notice_code`. Pertanyaan di luar konteks ditolak dengan sopan tanpa memanggil Gemini.

| Intent | Arti |
|---|---|
| `cek_stok` | jumlah dan lokasi stok barang |
| `status_selisih` | selisih stok tercatat dan fisik beserta tindak lanjutnya |
| `riwayat_aktivitas` | riwayat perubahan stok |
| `prosedur_stok` | prosedur pengelolaan stok (menunggu RAG) |
| `di_luar_konteks` | di luar urusan stok, ditolak |

## API

Dokumentasi interaktif tersedia di `/docs` (Swagger). Kontrak lengkap, termasuk kode error: [`docs/KONTRAK_API.md`](docs/KONTRAK_API.md).

**`POST /predict-intent`**
```json
{ "text": "stok kaos kaki sakura di gudang 2 berapa?" }
```
```json
{ "intent": "cek_stok", "confidence": 0.998 }
```

**`POST /ask`**
```json
{
  "question": "stok kaos kaki sakura di gudang 2 berapa?",
  "intent": "cek_stok",
  "data": [{ "barang": "Kaos kaki Sakura", "gudang": "Gudang 2", "stok": 3 }]
}
```
```json
{ "answer": "Stok Kaos kaki Sakura di Gudang 2 saat ini adalah 3.", "intent": "cek_stok", "source": "database" }
```

`source` bernilai `database`, `refusal`, atau `fallback`. Input tidak valid menghasilkan HTTP 400 dengan `{"code": "INVALID_INPUT", "message": "..."}`.

## Menjalankan secara lokal

Butuh **Python 3.13** dan **scikit-learn 1.6.1** (versi yang dipakai saat model dilatih).

```
python -m venv .venv
.venv\Scripts\activate            # Linux/macOS: source .venv/bin/activate
python -m pip install -r requirements.txt
copy .env.example .env            # Linux/macOS: cp .env.example .env
python -m uvicorn app.main:app --reload
```

Swagger: http://127.0.0.1:8000/docs

### Konfigurasi (`.env`)

| Variabel | Fungsi | Contoh |
|---|---|---|
| `GEMINI_API_KEY` | API key Gemini (jangan di-commit) | - |
| `GEMINI_MODEL` | model Gemini | `gemini-3.5-flash-lite` |
| `GEMINI_TIMEOUT_MS` | batas waktu panggilan Gemini | `15000` |
| `INTENT_THRESHOLD` | skor minimum intent | `0.4` |
| `MODEL_PATH` | lokasi model | `models/intent_model.joblib` |

### Pengujian

```
python tests_model.py              # contoh intent
python tests_ask.py                # logika /ask (Gemini ditiru)
python scripts/test_gemini.py      # koneksi Gemini asli (butuh key)
python -m pip install -r requirements-dev.txt
python scripts/evaluasi.py         # evaluasi model pada data uji
```

## Model intent

**Data.** Seluruh data berupa kalimat sintetis berbasis template, dengan nama barang dari data retail contoh. Data ini bukan data operasional AkutuSocks.

| Berkas | Isi |
|---|---|
| `data/dataset_latih_gabungan.csv` | 1.752 kalimat latih berlabel (`text, intent, split`), duplikat sudah dibuang |
| `data/uji/uji_intent_100.csv` | 100 kalimat uji, 20 per intent |
| `data/uji/uji_di_luar_konteks_15.csv` | 15 pertanyaan di luar konteks yang tidak ada di data latih |
| `data/uji/uji_pertanyaan_staf_40.csv` | 40 pertanyaan bergaya staf yang ditulis terpisah |
| `data/arsip_v2/` | data versi sebelumnya (arsip) |

Distribusi kelas seimbang (rasio kelas terbesar terhadap terkecil 1,19), sehingga tidak diperlukan penanganan ketidakseimbangan khusus.

**Pra-pemrosesan.** `preprocess.py` melakukan huruf kecil, pembersihan karakter, dan normalisasi singkatan serta salah ketik umum, lalu TF-IDF di dalam pipeline. Modul ini harus berada di folder utama karena model yang tersimpan mereferensikannya.

**Perbandingan model.** Dipilih dengan validasi silang `GroupKFold` pada data latih, dengan metrik macro-F1. Kalimat berpola sama dikelompokkan agar tidak bocor antar lipatan.

| Model | CV macro-F1 |
|---|---|
| Logistic Regression, baseline (C=1) | 0,9379 |
| SVM, baseline (C=1, dikalibrasi) | 0,9508 |
| **Logistic Regression, tuned (C=100, class_weight=balanced)** | **0,9547** |
| SVM, tuned (dikalibrasi) | 0,9508 |
| Complement Naive Bayes, tuned | 0,8981 |

Logistic Regression tuned dipilih karena macro-F1 validasi silang tertinggi. Penyetelan hyperparameter dengan grid search menaikkan macro-F1 dari 0,9379 (baseline) menjadi 0,9547. Hanya model terpilih yang disimpan, sehingga model lain belum diuji pada data uji. Detail: [`docs/model/pelatihan_v3/`](docs/model/pelatihan_v3).

**Ambang intent.** `INTENT_THRESHOLD` = 0,4, dipilih dari prediksi out-of-fold data latih sebagai kompromi antara pertanyaan stok yang ditolak keliru (1,25%) dan pertanyaan di luar konteks yang lolos (4,57%). Macro-F1 validasi silang pada ambang ini 0,9556, dibanding 0,9583 pada ambang 0,3. Selisihnya kecil dan hasil pada data uji sama. Tabel lengkap: [`tabel_ambang.csv`](docs/model/pelatihan_v3/tabel_ambang.csv).

### Hasil pada data uji

Dihasilkan oleh `python scripts/evaluasi.py`. Laporan lengkap: [`docs/model/hasil_evaluasi_v3.md`](docs/model/hasil_evaluasi_v3.md).

| Set uji | Benar | Macro-F1 | Versi sebelumnya (v2) |
|---|---|---|---|
| Uji intent (100) | 88 dari 100 | 0,876 | 92 dari 100 |
| Di luar konteks (15) | 12 dari 15 ditolak | - | 13 dari 15 |
| Pertanyaan staf (40) | 35 dari 40 | 0,872 | 34 dari 40 |

Gabungan uji intent dan pertanyaan staf (140 pertanyaan): accuracy 0,879, macro-F1 0,876. Confusion matrix: [`docs/model/confusion_matrix_uji.png`](docs/model/confusion_matrix_uji.png).

### Keterbatasan

- Data sintetis berbasis template. Kinerja pada pertanyaan staf yang sebenarnya belum terbukti.
- Kelas terlemah adalah `prosedur_stok`, yang sering tertukar dengan `status_selisih`.
- Beberapa pertanyaan di set pertanyaan staf punya padanan sangat mirip di data latih, sehingga hasil set itu bisa terlalu optimis.
- Set uji tambahan untuk pertanyaan di luar konteks yang mirip urusan stok belum tersedia.
- Intent `prosedur_stok` belum dijawab karena sistem RAG belum dibuat. Layanan membalas bahwa informasi prosedur belum tersedia.

## Struktur repositori

```
app/            kode layanan (main, intent, gemini, prompts, schemas)
models/         model intent (joblib)
data/           data latih, data uji, arsip
docs/           kontrak API, spesifikasi model, hasil evaluasi
scripts/        evaluasi dan uji koneksi Gemini
notebooks/      notebook pelatihan model
preprocess.py   pra-pemrosesan teks (wajib di folder utama)
render.yaml     konfigurasi deploy Render
```

## Deploy

Layanan dideploy ke Render dengan `render.yaml` (start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, health check `/health`). `GEMINI_API_KEY` diisi manual di dashboard dan tidak disimpan di repositori. Pada free tier, layanan tidur saat sepi sehingga permintaan pertama bisa lambat.

## Status

- [x] Model intent, `/predict-intent`, `/ask` dengan penanganan kegagalan dan kuota, Swagger
- [ ] Deploy publik dan integrasi dengan back-end beserta log inferensi
- [ ] Pengujian penolakan pertanyaan di luar konteks (10 pertanyaan) dan pencatatan hasilnya
- [ ] Sistem RAG untuk `prosedur_stok`

## Sumber dan library

FastAPI, Uvicorn, Pydantic, python-dotenv, scikit-learn, joblib, google-genai (Gemini API untuk menyusun jawaban), pandas dan matplotlib (hanya untuk evaluasi). Model intent dilatih sendiri; Gemini tidak menggantikannya.

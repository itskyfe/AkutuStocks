# Layanan AI AkutuStocks

Layanan FastAPI untuk capstone Asah 2026 (tim A26-CS047, UMKM AkutuSocks, Samarinda). Layanan ini hanya dipanggil oleh back-end Express, bukan oleh front-end, sehingga API key tetap di sisi server.

- `POST /predict-intent`: klasifikasi maksud pertanyaan (model buatan sendiri).
- `POST /ask`: menyusun jawaban dari data yang dikirim back-end, memakai Gemini. Angka selalu dari database.
- Kontrak lengkap: `docs/KONTRAK_API.md`.

## 1. Masalah, pengguna, dan cara sebelum solusi
- **Pengguna:** Owner, SPV, dan staf AkutuSocks yang mengelola stok di tiga gudang.
- **Masalah:** stok di Kasir Pintar sering berbeda dengan stok fisik, dan menanyakan stok, selisih, atau riwayat harus membuka dan memeriksa data manual.
- **Sebelum solusi:** pencatatan lewat Kasir Pintar, pengecekan fisik manual, dan pertanyaan lewat chat ke orang yang memegang data. *(Samakan kalimat ini dengan Project Plan dan hasil wawancara.)*

## 2. Cara kerja
1. Express memanggil `/predict-intent` dengan pertanyaan pengguna.
2. Model menentukan satu dari lima intent: `cek_stok`, `status_selisih`, `riwayat_aktivitas`, `prosedur_stok`, `di_luar_konteks`. Skor di bawah `INTENT_THRESHOLD` dianggap `di_luar_konteks`.
3. Express mengambil data dari database sesuai intent, lalu memanggil `/ask` dengan `{question, intent, data}`.
4. Gemini hanya merangkai kalimat dari `data` (prompt terstruktur, aturan tanpa mengarang angka). Jika Gemini gagal atau kuota habis, layanan membalas data apa adanya dengan `source: "fallback"` dan `notice_code`.
5. `di_luar_konteks` ditolak dengan sopan tanpa memanggil Gemini. `prosedur_stok` menunggu RAG (belum dibuat).

## 3. Data
| Berkas | Isi |
|---|---|
| `data/dataset_latih_gabungan.csv` | 1.752 kalimat latih berlabel (`text, intent, split`) |
| `data/uji/uji_rini_100.csv` | 100 kalimat uji, 20 per intent |
| `data/uji/uji_holdout_ooc_15.csv` | 15 pertanyaan di luar konteks, tidak ada di data latih |
| `data/uji/uji_mandiri_40.csv` | 40 pertanyaan bergaya staf |
| `data/arsip_v2/` | data versi sebelumnya, hanya arsip |

**Sumber dan keterbatasan:** semua kalimat sintetis, dibuat tim dari template dengan nama barang dari data retail contoh, bukan data operasional nyata AkutuSocks. Hasil model belum terbukti pada pertanyaan staf asli. Dataset latih adalah gabungan beberapa pembuatan data tim, dengan duplikat dibuang.

## 4. Pra-pemrosesan
`preprocess.py` (di folder utama, wajib bisa di-import karena model memanggilnya): huruf kecil, pembersihan, normalisasi singkatan dan salah ketik umum, lalu TF-IDF di dalam pipeline.

## 5. Perbandingan model
Dipilih dengan validasi silang `GroupKFold` pada data latih (macro-F1), kalimat berpola sama dikelompokkan agar tidak bocor antar fold.

| Model | CV macro-F1 |
|---|---|
| LR baseline (C=1) | 0,9379 |
| SVM baseline (C=1, dikalibrasi) | 0,9508 |
| **LR tuned (C=100, class_weight=balanced)** | **0,9547** |
| SVM tuned (dikalibrasi) | 0,9508 |
| ComplementNB tuned | 0,8981 |

Model terpilih: LR tuned, karena CV macro-F1 tertinggi. Hanya model terpilih yang disimpan, jadi model lain belum diuji pada data uji. Tabel dari tim: `docs/model/farris_v3/tabel_perbandingan_model.csv`.

**Penanganan kelas dan peningkatan:** rasio kelas terbesar/terkecil 1,19 (cukup seimbang); penyetelan hyperparameter dengan grid search (LR dari C=1 ke C=100). **Ambang `INTENT_THRESHOLD` = 0,4**, dipilih sebagai kompromi antara pertanyaan stok sah yang ditolak keliru (1,25%) dan pertanyaan di luar konteks yang lolos (4,57%) pada prediksi out-of-fold data latih (`docs/model/farris_v3/tabel_ambang.csv`). Macro-F1 validasi silang pada 0,4 adalah 0,9556, sedikit di bawah 0,9583 pada 0,3 yang disarankan tim model; selisihnya kecil dan hasil pada data uji sama.

## 6. Hasil pada data uji
Dijalankan dengan `python scripts/evaluasi.py`. Detail: `docs/model/hasil_evaluasi_v3.md`.

| Set uji | Benar | Macro-F1 | Pembanding v2 |
|---|---|---|---|
| uji_rini_100 | 88 dari 100 | 0,876 | 92 dari 100 |
| uji_holdout_ooc_15 (di luar konteks) | 12 dari 15 ditolak | - | 13 dari 15 |
| uji_mandiri_40 | 35 dari 40 | 0,872 | 34 dari 40 |

Gabungan dua set lima kelas (n=140): accuracy 0,879, macro-F1 0,876.

**Catatan jujur:**
- Data sintetis berbasis template; hasil pada pertanyaan staf asli belum terbukti.
- Kelemahan utama: `prosedur_stok` (sering ditebak `status_selisih`).
- Beberapa pertanyaan di `uji_mandiri_40` punya padanan sangat mirip di data latih, jadi hasilnya bisa terlalu optimis.
- Set `uji_220` dan `uji_ooc_baru_30` yang disebut notebook v3 belum tersedia.

## 7. Uji penolakan di luar konteks
*(Belum dilakukan.)* Jalankan 10 pertanyaan di luar konteks lewat `/ask` dan catat hasilnya di sini.

## 8. Menjalankan
```
python -m venv .venv
.venv\Scripts\activate          # Linux/macOS: source .venv/bin/activate
python -m pip install -r requirements.txt
copy .env.example .env          # isi GEMINI_API_KEY (jangan di-commit)
uvicorn app.main:app --reload
```
Swagger: http://127.0.0.1:8000/docs

Uji: `python tests_model.py` (contoh intent), `python tests_ask.py` (/ask, Gemini ditiru), `python scripts/test_gemini.py` (Gemini asli, butuh key).
Evaluasi: `python -m pip install -r requirements-dev.txt` lalu `python scripts/evaluasi.py`.

Wajib `scikit-learn==1.6.1` dan Python 3.13 (model dilatih dengan versi ini).

## 9. Sumber dan library
FastAPI, Uvicorn, Pydantic, python-dotenv, scikit-learn, joblib, google-genai (Gemini API untuk penyusunan jawaban), pandas dan matplotlib (hanya evaluasi). Model intent dilatih sendiri; Gemini tidak menggantikan model itu.

## 10. Status
- [x] Model intent v3, `/predict-intent`, `/ask` + fallback kuota, Swagger
- [ ] Deploy (Render atau Hugging Face Spaces)
- [ ] Integrasi dengan Express + log inferensi
- [ ] Uji 10 pertanyaan di luar konteks
- [ ] RAG untuk `prosedur_stok`
- [ ] Evaluasi `uji_220` dan `uji_ooc_baru_30` (menunggu dari tim)

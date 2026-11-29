# Serah-terima model intent (Farris -> Rizky)

Berkas dan fungsi yang dibutuhkan agar model dapat dipasang ke layanan FastAPI tanpa mengubah kontrak API.

## 1. Berkas model
- Format: `intent_model.joblib` (hasil `joblib.dump`), diletakkan di `models/`.
- Isi: **satu pipeline scikit-learn** yang sudah memuat pra-pemrosesan vektor (mis. TfidfVectorizer) dan klasifikator
  (Logistic Regression atau Linear SVM) sehingga bisa dipanggil langsung dengan teks mentah.
- Jika memakai Linear SVM (tidak punya `predict_proba`), bungkus dengan `CalibratedClassifierCV` agar ada skor,
  karena layanan memakai skor untuk ambang `di_luar_konteks`.
- Jika pra-pemrosesan kustom dipakai (stemming Sastrawi, normalisasi), jadikan fungsi/transformer di dalam pipeline
  atau kirim berkas modulnya ikut serta (mis. `preprocess.py`) agar bisa di-import.

## 2. Fungsi prediksi
```python
def predict_intent(text: str) -> tuple[str, float]:
    """Mengembalikan (intent, skor 0-1). Teks mentah masuk, pra-pemrosesan dilakukan di dalam."""
```
Layanan memakai `model.predict_proba([text])` dan `model.classes_`; kalau Farris menyediakan fungsi sendiri, kirim berkasnya
dan Rizky yang menyesuaikan pemanggilannya.

## 3. Kelas (label) yang harus sama persis
`cek_stok`, `status_selisih`, `riwayat_aktivitas`, `prosedur_stok`, `di_luar_konteks`

## 4. Yang ikut diserahkan
- [ ] Versi library: `scikit-learn`, `joblib`, `sastrawi` (jika dipakai) dan versi Python (model joblib sensitif versi).
- [ ] 5 contoh teks beserta intent yang diharapkan, untuk uji cepat setelah dipasang.
- [ ] Metrik di data uji (akurasi, macro-F1) untuk README.
- [ ] Jadwal: versi awal akhir Minggu 1/awal Minggu 2, versi final Minggu 3.

## 5. Pesan singkat untuk dikirim
> Far, untuk pemasangan ke FastAPI: tolong kirim model sebagai satu pipeline sklearn (`.joblib`) yang menerima teks mentah dan
> punya `predict_proba` (kalau SVM, dikalibrasi), dengan 5 label: cek_stok, status_selisih, riwayat_aktivitas, prosedur_stok,
> di_luar_konteks. Sertakan versi library dan Python, plus 5 contoh uji. Versi awal boleh kasar dulu (akhir Minggu 1/awal
> Minggu 2) supaya integrasi bisa mulai; saya pakai stub sambil menunggu.

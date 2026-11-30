# Kontrak API Layanan AI AkutuStocks

Versi 0.3. Layanan AI (FastAPI) **hanya dipanggil oleh back-end Express**. Front-end tidak memanggilnya langsung,
sehingga API key dan URL layanan tetap berada di server. Panduan integrasi lengkap: [`panduan-integrasi-fullstack.md`](panduan-integrasi-fullstack.md).

## Alur
1. Back-end menerima pertanyaan Staff dari front-end.
2. Back-end memanggil `POST /predict-intent` dan mendapat `intent`.
3. Back-end mengambil data dari database sesuai intent (query terparameter):
   - `cek_stok`: stok barang per gudang. `status_selisih`: selisih beserta status tindak lanjut. `riwayat_aktivitas`: riwayat aktivitas.
   - `prosedur_stok`: **tidak perlu data**. Layanan mencari sendiri di korpus panduan (RAG).
   - `di_luar_konteks`: tidak perlu data.
4. Back-end memanggil `POST /ask` dengan `question`, `intent`, dan `data`, lalu mendapat `answer`.
5. Back-end menyimpan pertanyaan, intent, confidence, jawaban, dan `source` ke tabel log inferensi.

Angka selalu berasal dari database. Gemini hanya merangkai kalimat dari `data` (atau dari potongan panduan untuk `prosedur_stok`).

## Aturan umum
- Format JSON, `Content-Type: application/json`.
- `text` / `question`: 1-500 karakter, tidak boleh hanya spasi.
- `data`: maksimal 200 baris dan 100.000 karakter JSON. Gemini hanya memakai 30 baris pertama, jadi kirim baris yang paling relevan.
- Intent valid: `cek_stok`, `status_selisih`, `riwayat_aktivitas`, `prosedur_stok`, `di_luar_konteks`.
- **Autentikasi:** jika layanan dijalankan dengan `SERVICE_API_KEY`, setiap panggilan ke `/predict-intent` dan `/ask` wajib membawa header `X-API-Key` dengan nilai yang sama. `/health` dan `/docs` tidak memerlukannya.
- **Batas waktu:** layanan di free tier bisa tertidur. Panggilan pertama setelah tidur dapat memakan waktu hingga satu menit. Gunakan batas waktu 30 detik, dan 60 detik untuk panggilan pertama atau setelah `/health` gagal.

## GET /health
200 bila model intent termuat, 503 bila tidak:
```json
{ "status": "ok", "model_loaded": true, "rag": { "potongan": 15, "vektor_siap": true, "faiss": true, "alasan_vektor": null } }
```

## POST /predict-intent
Request: `{ "text": "stok kaos kaki motif X di gudang 2 berapa?" }`

200: `{ "intent": "cek_stok", "confidence": 0.91 }`

Jika skor tertinggi di bawah `INTENT_THRESHOLD` (default 0,4), `intent` = `di_luar_konteks`.

## POST /ask
Request:
```json
{
  "question": "stok kaos kaki motif X di gudang 2 berapa?",
  "intent": "cek_stok",
  "data": [ { "barang": "Kaos kaki motif X", "gudang": "Gudang 2", "stok": 3 } ]
}
```
`intent` opsional (jika kosong, layanan memprediksi sendiri). `data` opsional.

200:
```json
{ "answer": "Stok kaos kaki motif X di Gudang 2 saat ini 3.", "intent": "cek_stok", "source": "database" }
```

| `source` | Arti |
|---|---|
| `database` | Disusun Gemini dari `data`. Juga dipakai saat `data` kosong ("Data yang diminta belum ditemukan.") |
| `rag` | Jawaban prosedur dari korpus panduan. `references` memuat judul bagian panduan yang dipakai. Jika panduan hanya memuat sebagian jawaban, `answer` menyampaikan bagian itu dan menyarankan bertanya ke SPV. Jika tidak ada bagian yang relevan, `answer` berisi pesan belum tersedia dan `references` kosong |
| `refusal` | Pertanyaan di luar konteks, ditolak dengan sopan. Gemini tidak dipanggil |
| `fallback` | Gemini tidak tersedia. `answer` berisi data atau potongan panduan apa adanya, disertai `notice` dan `notice_code` (`QUOTA_EXCEEDED` atau `AI_UNAVAILABLE`). Status HTTP tetap 200 |

Contoh `prosedur_stok` (tanpa `data`):
```json
{ "answer": "Perpindahan antar gudang mengurangi stok gudang asal dan menambah stok gudang tujuan.",
  "intent": "prosedur_stok", "source": "rag", "references": ["Memindahkan barang antar gudang"] }
```

## Kode error
Semua error berbentuk `{ "code": "...", "message": "..." }`.

| HTTP | code | Kapan | Yang ditampilkan front-end |
|---|---|---|---|
| 400 | INVALID_INPUT | Teks kosong atau terlalu panjang, intent tidak dikenal, `data` terlalu besar | "Pertanyaan tidak valid, periksa kembali." |
| 401 | UNAUTHORIZED | Header `X-API-Key` salah atau tidak ada | (kesalahan konfigurasi server, bukan untuk pengguna) |
| 500 | INTERNAL_ERROR | Kesalahan tak terduga di layanan | "Layanan AI bermasalah. Fitur lain tetap dapat dipakai." |
| 503 | MODEL_UNAVAILABLE | Model intent tidak termuat | "Layanan AI belum tersedia. Fitur lain tetap dapat dipakai." |

Kegagalan Gemini (kuota habis, sibuk, timeout) **bukan error HTTP**: layanan membalas 200 dengan `source: "fallback"`.
Jika layanan tidak terjangkau sama sekali (timeout atau koneksi putus), back-end menampilkan pesan yang sama seperti 503.

# Kontrak API Layanan AI AkutuStocks (usulan, untuk disepakati dengan Full-Stack)

Versi: 0.2 | Pemilik: layanan AI | Pengguna: back-end (Express)
Layanan AI (FastAPI) **hanya dipanggil oleh back-end Express**. Front-end tidak memanggilnya langsung
(API key dan URL layanan tetap di server).

## Alur
1. Back-end menerima pertanyaan staf dari front-end.
2. Back-end memanggil `POST /predict-intent` -> mendapat `intent`.
3. Back-end mengambil data dari database sesuai intent (query terparameter):
   - `cek_stok` -> stok barang/gudang; `status_selisih` -> selisih; `riwayat_aktivitas` -> riwayat.
   - `prosedur_stok` -> data dikosongkan (dijawab dari korpus lewat RAG, dikerjakan terakhir).
   - `di_luar_konteks` -> tidak perlu data.
4. Back-end memanggil `POST /ask` dengan `question`, `intent`, dan `data` -> mendapat `answer`.
5. Back-end menyimpan pertanyaan, intent, confidence, dan jawaban ke tabel log inferensi.

Angka selalu berasal dari database. Gemini hanya merangkai kalimat dari `data` yang dikirim.

## Aturan umum
- Format: JSON, `Content-Type: application/json`.
- Batas panjang `text`/`question`: 1-500 karakter.
- Intent yang valid: `cek_stok`, `status_selisih`, `riwayat_aktivitas`, `prosedur_stok`, `di_luar_konteks`.
- Batas waktu yang disarankan untuk back-end: 15 detik per panggilan.

## GET /health
200: `{ "status": "ok" }`

## POST /predict-intent
Request:
```json
{ "text": "stok kaos kaki motif X di gudang 2 berapa?" }
```
200:
```json
{ "intent": "cek_stok", "confidence": 0.91 }
```
Jika skor tertinggi di bawah ambang (default 0,4), `intent` = `di_luar_konteks`.

## POST /ask
Request:
```json
{
  "question": "stok kaos kaki motif X di gudang 2 berapa?",
  "intent": "cek_stok",
  "data": [ { "barang": "Kaos kaki motif X", "gudang": "Gudang 2", "stok": 3 } ]
}
```
- `intent` opsional (jika kosong, layanan memprediksi sendiri). `data` opsional.

200:
```json
{ "answer": "Stok kaos kaki motif X di Gudang 2 saat ini 3 pasang.", "intent": "cek_stok", "source": "database" }
```
`source`: `database` (disusun Gemini dari data), `refusal` (di luar konteks, ditolak sopan),
`fallback` (Gemini tidak tersedia; jawaban dirangkai dari data tanpa Gemini).

## Kode error
Semua error berbentuk `{ "code": "...", "message": "..." }`.

| HTTP | code | Kapan | Yang ditampilkan front-end |
|---|---|---|---|
| 400 | INVALID_INPUT | Teks kosong, tidak ada, atau lebih dari 500 karakter | "Pertanyaan tidak valid, periksa kembali." |
| 429 | QUOTA_EXCEEDED | Kuota Gemini habis | "Layanan AI sedang sibuk, coba lagi nanti." |
| 503 | AI_UNAVAILABLE | Layanan/Gemini tidak merespons | "Layanan AI belum tersedia. Fitur lain tetap dapat dipakai." |

## Yang perlu disepakati dengan Full-Stack
- [ ] Nama field dan intent di atas (termasuk apakah `data` dikirim sebagai array objek).
- [ ] Kolom tabel log inferensi: `id`, `user_id`, `question`, `intent`, `confidence`, `answer`, `source`, `created_at`.
- [ ] URL layanan AI (diisi setelah deploy awal, Minggu 2) disimpan di `.env` back-end.

## Perubahan /ask (v0.2.0)
Respons `/ask` dapat memuat dua field opsional saat ringkasan Gemini gagal (`source: "fallback"`):
- `notice` : pesan untuk pengguna
- `notice_code` : `QUOTA_EXCEEDED` | `AI_UNAVAILABLE`
Status HTTP tetap 200; `answer` berisi data apa adanya. Tanpa data: "Data yang diminta belum ditemukan." (source `database`). Intent tidak dikenal: 400 `INVALID_INPUT`.

# Panduan deploy layanan AI ke Vercel

Layanan AI (FastAPI) dideploy sebagai satu Vercel Function. Vercel mengenali `app/main.py` sebagai entrypoint, dan `requirements.txt` serta `.python-version` (3.13) dibaca otomatis.

## Sebelum deploy

- Pastikan `python tests/test_ask.py` menampilkan `SEMUA UJI LULUS`.
- Pastikan `data/indeks/` ikut ter-commit (indeks vektor RAG).
- Pastikan `.env` tidak ter-commit. Key diisi di dashboard Vercel, bukan di repositori.

## Langkah

1. Buka vercel.com, masuk dengan akun GitHub, lalu **Add New > Project**.
2. Pilih repositori `AkutuStocks`. Framework akan terdeteksi sebagai FastAPI. Biarkan _Build Command_ dan _Output Directory_ kosong.
3. Pada **Environment Variables**, tambahkan:

   | Nama               | Nilai                                                                 |
   | ------------------ | --------------------------------------------------------------------- |
   | `GEMINI_API_KEY`   | key Gemini                                                            |
   | `SERVICE_API_KEY`  | string acak panjang (dibagikan ke tim Back-end lewat saluran pribadi) |
   | `GEMINI_MODEL`     | `gemini-3.5-flash-lite`                                               |
   | `INTENT_THRESHOLD` | `0.4`                                                                 |

   Variabel lain memakai nilai bawaan (lihat `.env.example`).

4. Tekan **Deploy**. Setelah selesai, catat URL production (bukan URL preview).

## Pemeriksaan setelah deploy

1. Buka `https://<url>/health`. Hasil yang benar:
   ```json
   {
     "status": "ok",
     "model_loaded": true,
     "rag": {
       "potongan": 15,
       "vektor_siap": true,
       "faiss": true,
       "alasan_vektor": null
     }
   }
   ```
   `faiss` dan `vektor_siap` harus `true`. Jika `false`, lihat Runtime Logs di Vercel.
2. Buka `https://<url>/docs`, klik **Authorize**, isi `SERVICE_API_KEY`, lalu coba `/ask`.
3. Dari komputer lokal, isi `SERVICE_API_KEY` di `.env` lokal dengan nilai yang sama seperti di Vercel (sementara, untuk pengujian), lalu jalankan `python scripts/uji_penolakan.py https://<url>`. Skrip mengirimnya sebagai header `X-API-Key`. Hasil yang benar: 10 dari 10 ditolak.

## Hal yang perlu diketahui

- **Cold start.** Instance baru memuat model dan indeks RAG, jadi permintaan pertama setelah sepi bisa lebih lambat. Back-end memakai batas waktu 30 detik dan satu kali coba ulang.
- **Proteksi deployment.** URL preview dapat diproteksi login Vercel dan menjawab 401. Back-end harus memakai URL production.
- **Batas.** Ukuran bundel maksimal 500 MB (Python), memori 2 GB, durasi 300 detik pada plan Hobby. Anggaran waktu Gemini layanan ini 25 detik.
- **Mengubah variabel** di dashboard tidak berlaku sampai redeploy.
- **Mengubah korpus panduan:** jalankan `python scripts/bangun_indeks.py`, commit `data/indeks/`, lalu push. Vercel akan deploy ulang otomatis.

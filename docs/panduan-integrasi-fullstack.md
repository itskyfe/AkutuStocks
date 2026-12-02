# Panduan integrasi layanan AI untuk tim Full-stack

Untuk: back-end (Express) dan front-end. Kontrak lengkap ada di [`kontrak-api.md`](kontrak-api.md). Panduan ini menjelaskan cara memakainya.

**Ringkasnya:** back-end memanggil dua endpoint secara berurutan, `/predict-intent` lalu `/ask`, dengan header `X-API-Key`. Back-end bertugas mengambil data dari database sesuai intent. Layanan AI hanya merangkai jawaban dari data itu.

**Yang perlu disepakati dengan tim AI sebelum integrasi:**
1. Nama kunci `data` per intent (bagian 4).
2. Nilai `AI_SERVICE_URL` dan `SERVICE_API_KEY` (diberikan lewat saluran pribadi, bukan di repo).
3. Cara mencocokkan barang dan gudang dari teks pertanyaan (bagian 4).

## 1. Gambaran

```
Front-end (React)  ->  POST /api/v1/ai/ask  ->  Express  ->  Layanan AI (FastAPI)
                                                    |
                                                    +-> PostgreSQL (data stok, selisih, riwayat, log inferensi)
```

- Front-end hanya memanggil API Express. URL dan kunci layanan AI hanya ada di `.env` Express.
- Layanan AI tidak mengakses database. **Express yang mengambil datanya**, lalu mengirimnya ke `/ask`.
- Angka dalam jawaban selalu dari data yang Anda kirim. Jika data salah atau kurang, jawaban ikut salah atau kurang.

## 2. Konfigurasi di Express

```
AI_SERVICE_URL=https://<alamat-layanan-ai>
AI_SERVICE_KEY=<sama dengan SERVICE_API_KEY di layanan AI>
```

Jangan commit nilainya. Jangan teruskan ke front-end.

## 3. Alur satu pertanyaan

1. Front-end mengirim pertanyaan Staff ke Express, misalnya `POST /api/v1/ai/ask` dengan `{ "question": "..." }`. Validasi dengan Joi (1-500 karakter, bukan hanya spasi).
2. Express memanggil `POST {AI_SERVICE_URL}/predict-intent` dengan `{ "text": question }`.
3. Berdasarkan `intent`, Express menyiapkan `data` (bagian 4).
4. Express memanggil `POST {AI_SERVICE_URL}/ask` dengan `{ question, intent, data }`.
5. Express menyimpan satu baris log inferensi (bagian 7), lalu mengirim `answer` ke front-end.

## 4. Data yang dikirim per intent

`data` adalah array objek. Gemini hanya menyebut hal yang ada di dalamnya, jadi nama kunci harus jelas dan konsisten. Format di bawah adalah **usulan tim AI** untuk disepakati; kalau skema database berbeda, cukup petakan kolomnya ke kunci ini.

### Aturan umum
- Satu objek per baris data, tanpa objek atau array bersarang.
- Nama kunci memakai `snake_case` Bahasa Indonesia, sama persis di semua baris.
- Angka dikirim sebagai angka (`3`, bukan `"3"`). Waktu dikirim sebagai teks `YYYY-MM-DD HH:mm` dalam WIB.
- Kunci yang nilainya kosong dihilangkan, bukan diisi `null`.
- Jangan kirim ID internal (UUID), email, kata sandi, atau data pribadi lain. Kirim nama yang dibaca manusia.
- Maksimal 30 baris, urut dari yang paling relevan.

### `cek_stok`
| Kunci | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `barang` | teks | ya | nama barang |
| `gudang` | teks | ya | nama gudang |
| `stok` | angka | ya | jumlah stok saat ini |
| `satuan` | teks | tidak | misalnya `pasang`, `pcs` |
| `kategori` | teks | tidak | kategori barang |

```json
{ "barang": "Kaos kaki Sakura", "gudang": "Gudang 2", "stok": 3, "satuan": "pasang" }
```

### `status_selisih`
| Kunci | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `barang` | teks | ya | nama barang |
| `gudang` | teks | ya | nama gudang |
| `stok_tercatat` | angka | ya | stok menurut sistem |
| `stok_fisik` | angka | ya | hasil hitung fisik |
| `selisih` | angka | ya | `stok_fisik - stok_tercatat` (negatif berarti kurang) |
| `status` | teks | ya | status tindak lanjut, misalnya `Belum ditindaklanjuti`, `Sedang diperiksa`, `Selesai` |
| `tindak_lanjut` | teks | tidak | catatan atau keputusan tindak lanjut |
| `tanggal_hitung` | teks | tidak | waktu hitung fisik |

```json
{ "barang": "Kaos kaki Sakura", "gudang": "Gudang 2", "stok_tercatat": 10, "stok_fisik": 8, "selisih": -2, "status": "Belum ditindaklanjuti", "tanggal_hitung": "2026-12-01 09:00" }
```

### `riwayat_aktivitas`
| Kunci | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `waktu` | teks | ya | waktu aktivitas |
| `pengguna` | teks | ya | nama pengguna yang mencatat |
| `aktivitas` | teks | ya | `Barang masuk`, `Barang keluar`, `Pemindahan`, `Hitung fisik`, atau `Penyesuaian` |
| `barang` | teks | ya | nama barang |
| `gudang` | teks | ya* | nama gudang. *Untuk `Pemindahan`, pakai `gudang_asal` dan `gudang_tujuan` |
| `jumlah_sebelum` | angka | ya | stok sebelum aktivitas |
| `jumlah_sesudah` | angka | ya | stok sesudah aktivitas |
| `alasan` | teks | tidak | alasan yang dicatat pengguna |
| `status` | teks | ya | status pemeriksaan: `Menunggu`, `Diterima`, atau `Ditolak` |
| `diperiksa_oleh` | teks | tidak | nama SPV yang memeriksa |

```json
{ "waktu": "2026-12-01 10:15", "pengguna": "Staff A", "aktivitas": "Barang keluar", "barang": "Kaos kaki Sakura", "gudang": "Gudang 2", "jumlah_sebelum": 5, "jumlah_sesudah": 3, "alasan": "Penjualan", "status": "Diterima" }
```

### Intent lain
| Intent | Data |
|---|---|
| `prosedur_stok` | tidak perlu; kirim tanpa `data`, layanan mencari sendiri di korpus panduan |
| `di_luar_konteks` | tidak perlu; kirim tanpa `data` |

Jika tidak ada baris yang cocok, kirim `data: []`. Layanan akan menjawab bahwa data belum ditemukan.

### Menentukan barang dan gudang yang ditanyakan

Model hanya mengenali **maksud** pertanyaan (intent), bukan **barang atau gudang** yang disebut. Express perlu mencarinya sendiri sebelum query. Usulan sederhana untuk MVP:

- **Gudang:** cocokkan pola seperti `gudang 1/2/3`, `gudang a/b/c`, `gdg 2` pada teks pertanyaan (huruf kecil), lalu ubah ke nama gudang di database.
- **Barang:** cari baris yang namanya mirip kata-kata pertanyaan, misalnya dengan `ILIKE` per kata atau `pg_trgm` (`similarity(nama, pertanyaan)`), ambil 5-10 teratas.
- Jika tidak ada barang yang cocok, kirim `data: []`.
- Untuk `status_selisih` tanpa nama barang (misalnya "selisih apa yang belum selesai?"), kirim daftar selisih berstatus belum selesai, paling banyak 30.

Brief lengkapnya (aturan, query `pg_trgm`, contoh uji, kriteria selesai): [`brief-pencocokan-barang-gudang.md`](brief-pencocokan-barang-gudang.md).

## 5. Contoh kode Express

```js
// services/aiService.js
const axios = require('axios');

const ai = axios.create({
  baseURL: process.env.AI_SERVICE_URL,
  timeout: 30000, // cold start: permintaan pertama setelah sepi bisa lebih lama
  headers: { 'X-API-Key': process.env.AI_SERVICE_KEY },
});

async function panggil(fn, ulang = 1) {
  try {
    return await fn();
  } catch (e) {
    const sementara = !e.response || e.response.status >= 500; // timeout, koneksi putus, 5xx
    if (sementara && ulang > 0) return panggil(fn, ulang - 1); // satu kali coba ulang (layanan baru bangun)
    throw e;
  }
}

exports.prediksiIntent = (text) =>
  panggil(() => ai.post('/predict-intent', { text })).then((r) => r.data);

exports.tanya = (question, intent, data) =>
  panggil(() => ai.post('/ask', { question, intent, ...(data?.length ? { data } : {}) })).then((r) => r.data);
```

```js
// controllers/aiController.js
const { prediksiIntent, tanya } = require('../services/aiService');

const PESAN_GAGAL = 'Layanan AI belum tersedia. Fitur lain tetap dapat dipakai.';

exports.ask = async (req, res) => {
  const { question } = req.body; // sudah divalidasi Joi
  try {
    const { intent, confidence } = await prediksiIntent(question);
    const data = await ambilData(intent, question); // bagian 4: query ke database sesuai intent
    const hasil = await tanya(question, intent, data);

    await simpanLog({ userId: req.user.id, question, intent, confidence,
                      answer: hasil.answer, source: hasil.source, notice_code: hasil.notice_code });
    return res.json(hasil); // { answer, intent, source, references?, notice?, notice_code? }
  } catch (e) {
    console.error('AI gagal:', e.response?.status || e.code || e.message); // jangan log isi pertanyaan atau kunci
    await simpanLog({ userId: req.user.id, question, intent: null, answer: null, source: 'error' }).catch(() => {});
    const invalid = e.response?.status === 400;
    return res.status(invalid ? 400 : 503).json({
      message: invalid ? 'Pertanyaan tidak valid, periksa kembali.' : PESAN_GAGAL });
  }
};
```

`ambilData(intent, question)` adalah bagian Anda: query terparameter ke PostgreSQL sesuai intent (bagian 4). Selalu pakai query terparameter, jangan menyambung string.

## 6. Menangani hasil dan kegagalan

| Respons layanan AI | Yang dilakukan Express / front-end |
|---|---|
| 200, `source` = `database` atau `rag` | tampilkan `answer`. Untuk `rag`, `references` berisi judul bagian panduan yang dipakai (urut dari yang paling relevan) dan boleh ditampilkan sebagai "Sumber panduan"; kosong bila panduan tidak membahas pertanyaan itu |
| 200, `source` = `refusal` | tampilkan `answer` apa adanya (penolakan sopan) |
| 200, `source` = `fallback` | tampilkan `answer` dan `notice` (misalnya sebagai catatan kecil). Aplikasi tetap berfungsi |
| 400 `INVALID_INPUT` | "Pertanyaan tidak valid, periksa kembali." |
| 401 `UNAUTHORIZED` | kesalahan konfigurasi `AI_SERVICE_KEY`. Catat di log server, tampilkan pesan umum ke pengguna |
| 500 / 503 / timeout / koneksi putus | "Layanan AI belum tersedia. Fitur lain tetap dapat dipakai." Tombol coba lagi |

Front-end menampilkan keadaan **memuat** (misalnya "Sedang mencari jawaban..."), **berhasil**, dan **gagal**, sesuai checklist umpan balik aksi.

## 7. Log inferensi (Side Quest: riwayat hasil inferensi)

Usulan tabel:

```sql
CREATE TABLE ai_inference_log (
  id          BIGSERIAL PRIMARY KEY,
  user_id     UUID REFERENCES users(id),
  question    TEXT NOT NULL,
  intent      TEXT,
  confidence  NUMERIC(5,4),
  answer      TEXT,
  source      TEXT,          -- database | rag | refusal | fallback | error
  notice_code TEXT,          -- QUOTA_EXCEEDED | AI_UNAVAILABLE | NULL
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

Jangan menyimpan `X-API-Key` atau data pribadi pelanggan di log. Pertanyaan Staff boleh disimpan.

## 8. Cold start

Layanan AI berjalan di Vercel. Setelah sepi, instance baru perlu memuat model dan indeks panduan, sehingga permintaan pertama bisa memakan waktu beberapa detik. Usulan:
- Saat halaman asisten AI dibuka, Express memanggil `GET {AI_SERVICE_URL}/health` di latar belakang untuk menyiapkan layanan.
- Pakai batas waktu 30 detik dan satu kali coba ulang seperti pada contoh kode.
- Gunakan URL production, bukan URL preview, karena URL preview bisa diproteksi login Vercel dan menjawab 401.
- Untuk demo, buka `/health` beberapa menit sebelumnya.

## 9. Mencoba tanpa front-end

```
curl -X POST "$AI_SERVICE_URL/predict-intent" -H "Content-Type: application/json" -H "X-API-Key: $AI_SERVICE_KEY" \
  -d '{"text":"stok kaos kaki sakura di gudang 2 berapa?"}'

curl -X POST "$AI_SERVICE_URL/ask" -H "Content-Type: application/json" -H "X-API-Key: $AI_SERVICE_KEY" \
  -d '{"question":"stok kaos kaki sakura di gudang 2 berapa?","intent":"cek_stok","data":[{"barang":"Kaos kaki Sakura","gudang":"Gudang 2","stok":3}]}'

curl -X POST "$AI_SERVICE_URL/ask" -H "Content-Type: application/json" -H "X-API-Key: $AI_SERVICE_KEY" \
  -d '{"question":"gimana cara memindahkan barang antar gudang?","intent":"prosedur_stok"}'
```

Swagger interaktif: `{AI_SERVICE_URL}/docs` (tombol **Authorize** untuk mengisi `X-API-Key`).

## 10. Daftar periksa integrasi

- [ ] `AI_SERVICE_URL` dan `AI_SERVICE_KEY` ada di `.env` Express, tidak di repo.
- [ ] Kunci `data` per intent sudah disepakati dengan tim AI (bagian 4).
- [ ] Pencocokan barang dan gudang dari teks pertanyaan sudah ada (bagian 4).
- [ ] Semua nilai `source` ditangani, termasuk `fallback` dan `notice`.
- [ ] Kegagalan layanan AI tidak membuat halaman lain rusak.
- [ ] Log inferensi tersimpan untuk setiap pertanyaan, termasuk yang gagal.
- [ ] Diuji lewat URL deploy, di ponsel.

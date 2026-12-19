# AkutuStocks

Aplikasi web pemantauan stok per gudang dan penanganan selisih barang untuk UMKM **AkutuSocks** (ritel kaos kaki dan aksesori, Samarinda), dilengkapi dashboard analisis stok dan asisten AI yang menjawab pertanyaan dari data nyata di database.

Proyek capstone **Asah 2026 led by Dicoding**, tim **A26-CS047**. Repositori ini adalah monorepo yang menggabungkan seluruh hasil kerja tim.

## Daftar isi

1. [Masalah yang diselesaikan](#masalah-yang-diselesaikan)
2. [Fitur utama](#fitur-utama)
3. [Struktur repositori](#struktur-repositori)
4. [Arsitektur](#arsitektur)
5. [Tech stack](#tech-stack)
6. [Menjalankan secara lokal](#menjalankan-secara-lokal)
7. [Deploy](#deploy)
8. [Kesesuaian dengan ketentuan Asah](#kesesuaian-dengan-ketentuan-asah)
9. [Pengujian](#pengujian)
10. [Keamanan dan data](#keamanan-dan-data)
11. [Tim](#tim)

## Masalah yang diselesaikan

UMKM AkutuSocks mengelola stok di beberapa gudang, sementara stok pada aplikasi kasir (Kasir Pintar) sering tidak sama dengan stok asli di rak. Akibatnya pemilik tidak tahu stok sebenarnya: barang bisa terbaca habis padahal ada, belanja ulang dilakukan padahal tidak perlu, dan selisih sulit ditelusuri.

AkutuStocks memusatkan stok fisik per gudang dan rak, membandingkannya dengan data kasir, mencatat dan menindaklanjuti selisih, serta menyediakan asisten AI agar pengguna cukup bertanya (mis. stok menipis, selisih suatu barang, atau prosedur penggunaan aplikasi).

## Fitur utama

- Pemantauan stok per gudang dan rak, dengan peringatan stok menipis
- Transaksi stok (masuk, keluar, pindah, penyesuaian) dan stock opname dengan validasi supervisor
- Impor data kasir dan pencocokan terhadap stok fisik untuk menemukan selisih
- Notifikasi dan pengingat pemeriksaan stok, laporan, dan riwayat aktivitas
- Dashboard analisis stok (Streamlit)
- Asisten AI berbahasa Indonesia: klasifikasi intent, jawaban dari data lewat Gemini, dan panduan prosedur lewat RAG

## Struktur repositori

```
AkutuStocks/
├── frontend/
│   └── akutustocks-frontend/   Aplikasi React + Vite (antarmuka pengguna)
├── backend/                    REST API Express (/api/v1) dengan PostgreSQL
├── ai/                         Layanan AI FastAPI (model intent, Gemini, RAG)
├── data-science/               Dataset, analisis, dan dashboard Streamlit
│   ├── notebooks/              Pembuatan dataset dan analisis pertanyaan bisnis
│   ├── App.py                  Dashboard Streamlit
│   └── dataset/                Dataset siap pakai untuk tim lain
├── package.json                Skrip pembantu menjalankan frontend dan backend
└── .gitignore
```

Setiap bagian punya README, dependensi, dan contoh konfigurasi sendiri. Frontend dan backend memiliki `package.json` masing-masing; `package.json` di akar hanya berisi skrip pembantu tanpa dependensi.

| Bagian                  | Jalur belajar                 | Penanggung jawab                                 | Dokumentasi                                                                                                                    |
| ----------------------- | ----------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `frontend/`, `backend/` | AI Full-Stack                 | Ravina Eka Adiya, Zahra Aurellya Herdiansyah     | [`backend/README.md`](backend/README.md), [`frontend/akutustocks-frontend/README.md`](frontend/akutustocks-frontend/README.md) |
| `ai/`                   | Next-Gen AI Engineer (Gen AI) | Muhammad Rizky Febrianto, Moch Farris Alfiansyah | [`ai/README.md`](ai/README.md)                                                                                                 |
| `data-science/`         | Data Science                  | Rini Wulandari, Nur Ihsan                        | [`data-science/README.md`](data-science/README.md)                                                                             |

## Arsitektur

```
Pengguna -> Frontend (React + Vite)
                |  HTTPS, JWT
                v
            Backend (Express 5, /api/v1) ---- PostgreSQL (Supabase)
                |  X-API-Key                        ^
                v                                   |
            Layanan AI (FastAPI, Vercel)            |  DATABASE_URL
              1. POST /predict-intent               |
              2. Backend mengambil data intent      |
              3. POST /ask -> jawaban Gemini        |
                 dari data tersebut (prosedur       |
                 lewat RAG)                  Dashboard Streamlit (data-science/App.py)

Dataset dan analisis (data-science/) -> data uji untuk database, dataset intent untuk layanan AI
```

Frontend hanya memanggil backend. URL dan kunci layanan AI hanya ada di `.env` backend. Kontrak API layanan AI: [`ai/docs/kontrak-api.md`](ai/docs/kontrak-api.md).

## Tech stack

| Lapisan      | Teknologi                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------- |
| Frontend     | React, Vite, Tailwind CSS 4, React Router, Axios, TanStack Query, react-hook-form + zod, Recharts  |
| Backend      | Node.js, Express 5, PostgreSQL (Supabase), Joi, JWT, bcryptjs, multer, xlsx, Upstash Redis         |
| Layanan AI   | Python 3.13, FastAPI, scikit-learn (model intent), Gemini API (jawaban dan embedding), FAISS (RAG) |
| Data Science | Python, pandas, Plotly, Streamlit, Jupyter (Google Colab)                                          |

## Menjalankan secara lokal

Butuh Node.js dan Python 3.13. Salin `.env.example` menjadi `.env` di setiap folder yang memilikinya dan isi nilainya.

```bash
# Backend dan frontend (dari akar repositori)
npm run install:all
npm run dev:backend          # terminal 1
npm run dev:frontend         # terminal 2

# Layanan AI
cd ai
python -m venv .venv && source .venv/bin/activate    # Windows: .venv\Scripts\activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload              # Swagger: http://127.0.0.1:8000/docs

# Dashboard Streamlit
cd data-science
python -m pip install -r requirements.txt
cp .streamlit/secrets.toml.example .streamlit/secrets.toml    # isi DATABASE_URL
streamlit run App.py
```

Langkah rinci tiap bagian ada di README masing-masing.

## Deploy

| Bagian              | Platform                                      | Pengaturan                                      |
| ------------------- | --------------------------------------------- | ----------------------------------------------- |
| Layanan AI          | Vercel                                        | Root Directory: `ai`                            |
| Frontend            | Vercel                                        | Root Directory: `frontend/akutustocks-frontend` |
| Backend             | Vercel                                        |                                                 |
| Dashboard Streamlit | Streamlit Community Cloud                     | Main file path: `data-science/App.py`           |

Tautan produksi:

- Aplikasi web: https://akutustocks.vercel.app/
- Backend API: https://akutustocks-backend.vercel.app/ (base URL `/api/v1`)
- Layanan AI: https://akutustocks-ai.vercel.app/ (Swagger di `/docs`)
- Dashboard Streamlit: https://akutusocks-dashboard.streamlit.app/

## Kesesuaian dengan ketentuan Asah

Pemenuhan ketentuan minimal (Main Quest) dan opsional (Side Quest) dari checklist tech stack Asah 2026 dijelaskan per jalur beserta buktinya.

| Jalur        | Ringkasan                                                                                                     | Rincian                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Gen AI       | Main Quest terpenuhi; Side Quest terpenuhi kecuali model sentimen, integrasi Telegram/WhatsApp, dan LLM lokal | [`ai/README.md`](ai/README.md#kesesuaian-dengan-ketentuan-asah)                     |
| Data Science | Main Quest dan Side Quest dasbor serta penyediaan data terpenuhi; model prediksi belum dikerjakan             | [`data-science/README.md`](data-science/README.md#kesesuaian-dengan-ketentuan-asah) |
| Full-Stack   | Main Quest terpenuhi kecuali panduan penggunaan yang jelas (sebagian: empty state sudah ada, guidebook per peran disusun terpisah); Side Quest terpenuhi kecuali integrasi dasbor Streamlit dan deploy gratis yang berstatus sebagian                                           | [`backend/README.md`](backend/README.md), [`frontend/akutustocks-frontend/README.md`](frontend/akutustocks-frontend/README.md) |

Struktur monorepo mengikuti arahan Capstone Briefing: folder frontend dan backend terpisah dengan `package.json` masing-masing, serta skrip pembantu untuk menjalankannya bersama.

## Pengujian

Pengujian dilakukan pada 18 dan 19 Desember 2026 terhadap aplikasi yang sudah deploy, dengan akun demo Owner, SPV, dan Staff. Hasil lengkap, temuan, dan tindak lanjut: [`docs/pengujian.md`](docs/pengujian.md).

| Jalur | Skenario | Lulus | Lulus sebagian | Belum diuji |
|---|---|---|---|---|
| Full-Stack | 22 | 19 | 3 | 0 |
| Gen AI | 16 | 14 | 2 | 0 |

Yang masih terbuka: tata letak ponsel dan pesan galat jaringan perlu dirapikan, dan jumlah kasus selisih di dashboard berbeda dengan halaman Manajemen Data Barang pada peran SPV. Panduan penggunaan (guidebook) sedang dikerjakan. Log inferensi tercatat di `ai_inference_logs` (AE-16), tetapi belum menyimpan sumber jawaban.

## Keamanan dan data

- Jangan commit `.env`, `.streamlit/secrets.toml`, kunci API, atau kata sandi. Yang boleh hanya `.env.example` dan `secrets.toml.example` berisi placeholder.
- Seluruh data di repositori adalah **data contoh** yang diolah dari dataset publik, bukan data operasional AkutuSocks.
- Kunci layanan AI (`SERVICE_API_KEY`) dibagikan lewat saluran pribadi, bukan di repositori atau grup. Tangkapan layar uji API yang memperlihatkan header `X-API-Key` tidak boleh dimasukkan ke repositori atau laporan; setelah terlanjur terlihat, ganti kunci di Vercel.

## Tim

Tim **A26-CS047**, Asah 2026. PIC UMKM: Fakhrul Huda. Advisor: Dipta Laksmana Baswara Dwiyantoro.

| Jalur                | Anggota                                                           |
| -------------------- | ----------------------------------------------------------------- |
| AI Full-Stack        | Ravina Eka Adiya, Zahra Aurellya Herdiansyah                      |
| Data Science         | Rini Wulandari, Nur Ihsan                                         |
| Next-Gen AI Engineer | Muhammad Rizky Febrianto (Project Leader), Moch Farris Alfiansyah |
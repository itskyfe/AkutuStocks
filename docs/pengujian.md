# Hasil pengujian AkutuStocks

Pengujian dilakukan tim terhadap aplikasi yang sudah deploy (frontend, dan layanan AI di vercel, serta backend dan database produksi) dengan akun demo Owner, SPV, dan Staff. Seluruh data adalah data contoh, bukan data operasional AkutuSocks.

Bukti berupa tangkapan layar tersimpan pada folder Dokumentasi Pengujian milik tim (satu berkas per skenario). Kunci layanan pada tangkapan layar uji API sudah disamarkan; tangkapan layar tetap tidak dimasukkan ke repositori, dan kunci yang sempat terlihat sebaiknya dirotasi.

| Jalur | Total skenario | Lulus | Lulus sebagian | Gagal | Belum diuji |
|---|---|---|---|---|---|
| Full-Stack (FS) | 22 | 19 | 3 | 0 | 0 |
| Gen AI (AE) | 16 | 14 | 2 | 0 | 0 |

## Uji Full-Stack

| ID | Skenario | Hasil | Status |
|---|---|---|---|
| FS-01 | Masuk sebagai Owner, SPV, dan Staff | Ketiga akun masuk ke `/dashboard`, menu sesuai peran | Lulus |
| FS-02 | Kata sandi salah | Tetap di `/login`, muncul pesan "Password salah" | Lulus |
| FS-03 | Staff membuka halaman khusus lewat URL | `/akun`, `/aktivitas-staff`, `/import`, `/laporan`, `/barang`, `/barang/selisih` dialihkan ke `/403` | Lulus |
| FS-04 | Catat barang masuk 10 unit | Stok berubah 10 unit dan tercatat di riwayat | Lulus |
| FS-05 | Barang keluar 15 saat stok 10 | Ditolak: "Jumlah barang keluar melebihi stok tersedia di gudang ini" | Lulus |
| FS-06 | Perpindahan antar gudang | Stok asal berkurang, tujuan bertambah, riwayat tercatat | Lulus |
| FS-07 | Jumlah kosong atau negatif pada perpindahan | Ditolak: "Masukkan jumlah (bilangan bulat, minimal 1)", stok tidak berubah | Lulus |
| FS-08 | Impor berkas Kasir Pintar yang benar | Data terimpor, ringkasan jumlah baris tampil | Lulus |
| FS-09 | Impor berkas berformat salah | Ditolak: "Format file harus .csv atau .xlsx" | Lulus |
| FS-10 | Impor berkas tanpa kolom wajib | Ditolak dengan rincian kolom wajib yang tidak ada | Lulus |
| FS-11 | Impor berkas dengan kode barang tidak dikenal | Baris ditandai "Tidak ditemukan", baris lain tetap diproses | Lulus |
| FS-12 | Selisih stok (tercatat 5, fisik 3) | Selisih 2 terdeteksi, status tampil, dapat diteruskan ke pengecekan ulang staf | Lulus |
| FS-13 | Staff catat keluar, SPV menerima | Status berubah, stok sesuai | Lulus |
| FS-14 | SPV menolak dengan catatan | Penolakan tersimpan dengan catatan, stok dikoreksi lewat penyesuaian | Lulus |
| FS-15 | Tanya stok satu barang ke asisten AI | Jumlah per gudang sama dengan data stok | Lulus |
| FS-16 | Pertanyaan di luar konteks | Ditolak sopan | Lulus |
| FS-17 | Layanan AI tidak terjangkau | Aplikasi tetap berjalan, muncul pesan "Tidak dapat terhubung ke server" | Lulus |
| FS-18 | Dashboard analisis (Streamlit) dari aplikasi | Dashboard terbuka dengan data | Lulus |
| FS-19 | Tampilan ponsel | Tata letak terbaca, tombol berfungsi | Lulus sebagian |
| FS-20 | Jaringan terputus | Pesan galat muncul, tetapi hanya di sebagian fitur | Lulus sebagian |
| FS-21 | Aktivasi akun lewat tautan | Tautan muncul di pop-up, Owner menyalin dan mengirim manual, akun aktif | Lulus |
| FS-22 | Alur menyeluruh di URL publik (`VITE_USE_MOCK=false`) | Seluruh alur selesai tanpa galat | Lulus sebagian |

Temuan dan tindak lanjut:

- **FS-19:** dashboard Streamlit pada menu Analisis sedikit terpotong di ponsel. Tabel, dashboard, dan pop-up yang berpotensi terpotong perlu dirapikan.
- **FS-20:** teks galat jaringan belum seragam. Perlu satu pesan yang konsisten ("tidak ada koneksi internet atau tidak terhubung ke server") di setiap menu.
- **FS-21:** aktivasi dilakukan lewat tautan yang muncul di pop-up setelah Owner membuat akun. Owner menyalin tautan dan mengirimnya manual. Email otomatis (Resend) sudah dikodekan tetapi belum aktif karena domain pengirim belum diverifikasi; di luar cakupan MVP.
- **FS-22:** pada peran SPV, jumlah kasus selisih di dashboard (0) berbeda dengan Manajemen Data Barang (78 kasus). Sumber hitungan kedua halaman perlu disamakan.

## Uji Gen AI

Pengujian layanan memakai Swagger dan PowerShell terhadap https://akutustocks-ai.vercel.app. Uji AE-12 dijalankan lokal agar layanan produksi tidak terganggu.

| ID | Skenario | Hasil | Status |
|---|---|---|---|
| AE-01 | Evaluasi 100 kalimat uji | 88 dari 100 benar, macro-F1 0,876; hasil layanan deploy sama dengan lokal | Lulus |
| AE-02 | 40 kalimat gaya Staff | 35 dari 40 benar (macro-F1 0,872 lokal); deploy sama | Lulus |
| AE-03 | 15 kalimat di luar konteks | 12 dari 15 ditolak benar, deploy sama | Lulus sebagian |
| AE-04 | 10 pertanyaan di luar konteks lewat `/ask` | 10 dari 10 ditolak (`source: refusal`) pada layanan deploy | Lulus |
| AE-05 | Kebocoran data latih | 0 kalimat sama persis, 8 mirip | Lulus |
| AE-06 | Uji otomatis `test_model.py` dan `test_ask.py` | 5 dari 5 contoh sesuai, seluruh uji lulus | Lulus |
| AE-07 | Retrieval RAG lewat `/ask` (deploy) | Bagian benar ada di `references` pada 14 dari 14, peringkat pertama pada 12 dari 14 | Lulus |
| AE-08 | Pertanyaan di luar panduan | 5 dari 6 ditolak | Lulus sebagian |
| AE-09 | Cadangan TF-IDF saat Gemini gagal | `/ask` tetap menjawab, `source: fallback`, `AI_UNAVAILABLE`, `references` terisi | Lulus |
| AE-10 | Jawaban hanya dari data | Stok 3 dijawab "Stok Kaos kaki Sakura di Gudang 2 adalah 3." (`source: database`) | Lulus |
| AE-11 | Input tidak valid | Body kosong, pertanyaan kosong, hanya spasi, tipe angka, data bukan daftar: 400 `INVALID_INPUT`; intent tidak dikenal: 400; tanpa kunci: 401 `UNAUTHORIZED` | Lulus |
| AE-12 | Gemini gagal (lokal, kunci tidak valid) | HTTP 200, `source: fallback`, `notice_code: AI_UNAVAILABLE`, data ditampilkan apa adanya | Lulus |
| AE-13 | `/health` dan `/docs` | `status: ok`, `model_loaded: true`, 15 potongan, `vektor_siap: true`, `faiss: true` | Lulus |
| AE-14 | Backend memanggil layanan AI dari aplikasi | Pertanyaan stok dijawab dari data (Gudang 1: 1, Gudang 2: 22, Gudang 3: 10), sumber "Data database" | Lulus |
| AE-15 | Pertanyaan prosedur dari aplikasi | Dijawab dari panduan (RAG), sumber "Panduan AkutuStocks" | Lulus |
| AE-16 | Log inferensi tersimpan di database | Jumlah baris `ai_inference_logs` naik dari 142 ke 145 setelah beberapa pertanyaan dari aplikasi; baris terbaru memuat intent, score, dan answer | Lulus |

Temuan dan tindak lanjut:

- **AE-01 sampai AE-03:** sembilan kalimat "format berkas kasir pintar yang benar seperti apa" tertukar ke `status_selisih` dan tiga kalimat "cara mengemas dan mengirim paket" tertukar ke `prosedur_stok`. Pada set di luar konteks, "berapa tinggi gunung everest" terbaca `cek_stok`, serta "bagaimana cara memasak rendang" dan "cara kirim barang ke luar negeri" terbaca `prosedur_stok`. Perlu tinjauan data latih atau ambang 0,4.
- **AE-07:** dua pertanyaan tidak di peringkat pertama (tetap ada di `references`): "apakah catatan riwayat bisa dihapus atau diubah" dan "apa isi satu catatan di riwayat aktivitas". Pengujian lewat `/ask`, bukan `scripts/uji_rag.py`.
- **AE-08:** "apakah sistem bisa mencetak struk penjualan" mengembalikan bagian "Hal yang tidak ditangani sistem". Jawabannya tetap jujur dan tidak mengarang langkah.
- **AE-10:** hanya kasus stok 3 yang didokumentasikan. Variasi stok 7, data kosong, dan pertanyaan di luar data belum didokumentasikan.
- **AE-11:** kode galat validasi adalah 400, bukan 422, sesuai kontrak API. Kasus 501 karakter dan kunci salah belum didokumentasikan.
- **AE-12:** `QUOTA_EXCEEDED` tidak diuji langsung (butuh kuota habis). Cabangnya dicakup `tests/test_ask.py`.
- **AE-15:** jawaban belum memuat langkah menu atau tombol karena korpus belum diperluas dengan panduan penggunaan (dalam proses).
- **AE-16:** tabel sudah ada dan sesuai kode (kolom `id`, `user_id`, `question`, `intent`, `score`, `answer`, `created_at`). Kolom `source` dan `notice_code` tidak disimpan, jadi log tidak membedakan jawaban database, RAG, atau fallback. Kolom `question` disamarkan pada tangkapan layar.
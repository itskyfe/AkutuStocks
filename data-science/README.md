# AkutuStocks Data Science

Bagian Data Science dari monorepo [AkutuStocks](../README.md), proyek capstone **Asah 2026 led by Dicoding**, tim **A26-CS047**. Folder ini berisi proses pengolahan data, analisis pertanyaan bisnis, dataset yang dipakai tim lain, dan dashboard Streamlit untuk memantau stok.

> **Seluruh data di folder ini adalah DATA CONTOH**, diolah dari dataset publik, bukan data operasional UMKM AkutuSocks. Temuan analisis tidak boleh diklaim sebagai kondisi nyata AkutuSocks.

## Daftar isi

1. [Masalah dan peran data](#masalah-dan-peran-data)
2. [Struktur folder](#struktur-folder)
3. [Tech stack](#tech-stack)
4. [Alur kerja](#alur-kerja)
5. [Kesesuaian dengan ketentuan Asah](#kesesuaian-dengan-ketentuan-asah)
6. [Dataset untuk tim lain](#dataset-untuk-tim-lain)
7. [Analisis pertanyaan bisnis](#analisis-pertanyaan-bisnis)
8. [Dashboard Streamlit](#dashboard-streamlit)
9. [Menjalankan notebook](#menjalankan-notebook)
10. [Kualitas dan validasi data](#kualitas-dan-validasi-data)
11. [Keterbatasan](#keterbatasan)
12. [Sumber data dan library](#sumber-data-dan-library)

## Masalah dan peran data

Stok pada aplikasi kasir (Kasir Pintar) sering tidak sama dengan stok asli di rak dan gudang. Pemilik jadi tidak tahu stok sebenarnya: barang bisa terbaca habis padahal ada, belanja ulang dilakukan padahal tidak perlu, dan angka stok tidak bisa dipercaya. Solusi tim adalah website AkutuStocks yang mencatat stok fisik per gudang dan per rak, lalu membandingkannya dengan data kasir.

Peran tim Data Science dalam solusi ini:

| Peran | Hasil |
|---|---|
| Menyediakan data yang realistis untuk website | `dataset/dataset_website/` (CSV dan SQL siap pakai) |
| Menyediakan data untuk tim Gen AI | `dataset/ai/` (dataset intent, kamus intent, uji di luar konteks) |
| Menjawab pertanyaan bisnis dengan data | `notebooks/02_analisis_pertanyaan_bisnis.ipynb` |
| Memantau bisnis lewat dasbor | `App.py` (Streamlit) |

## Struktur folder

```
data-science/
├── README.md                  Dokumen ini
├── App.py                     Dashboard Streamlit
├── requirements.txt           Dependensi dashboard
├── .streamlit/
│   └── secrets.toml.example   Contoh konfigurasi koneksi database dashboard
├── notebooks/
│   ├── 01_pembuatan_dataset.ipynb            Gathering, assessing, cleaning, sampai dataset siap pakai
│   └── 02_analisis_pertanyaan_bisnis.ipynb   Enam pertanyaan bisnis, temuan, dan rekomendasi
└── dataset/                   Hasil olahan notebook 01 (lihat dataset/README.md)
    ├── dataset_website/       Data untuk website + tabel database (CSV dan SQL)
    ├── dataset_kasir_import/  Contoh ekspor Kasir Pintar dan berkas uji impor
    ├── ai/                    Dataset intent untuk tim Gen AI
    ├── 01_gathering/          Profil dataset sumber
    ├── 02_assessing/          Temuan kualitas data
    ├── 03_cleaning/           Catatan setiap langkah pembersihan
    └── dokumentasi/           Kamus data, profil kolom, hasil validasi
```

## Tech stack

| Kebutuhan | Teknologi |
|---|---|
| Bahasa dan pengolahan data | Python, pandas |
| Notebook | Jupyter di Google Colab |
| Visualisasi | Plotly |
| Dashboard | Streamlit |
| Sumber data dashboard | PostgreSQL aplikasi (psycopg2) |
| Data contoh | Tiga dataset publik (Mendeley Data dan Kaggle, lihat [Sumber data](#sumber-data-dan-library)) |

## Alur kerja

```
Dataset publik (3)  ->  Gathering  ->  Assessing  ->  Cleaning  ->  Dataset siap pakai
                         (profil)      (28 temuan)    (17 langkah)    dataset/
                                                                         |
                  +------------------+------------------+----------------+
                  v                  v                  v
            Website (Full-Stack)  Intent (Gen AI)   Analisis bisnis -> Rekomendasi
            SQL + CSV             dataset/ai/       notebook 02
                                                         |
                                       Dashboard Streamlit <- database aplikasi
```

## Kesesuaian dengan ketentuan Asah

Ketentuan jalur Data Science dari checklist tech stack Asah 2026 beserta bukti pada repositori ini.

### Main Quest

| Ketentuan | Status | Bukti |
|---|---|---|
| Mengidentifikasi masalah UMKM dan menjelaskan peran data | Ada | [Masalah dan peran data](#masalah-dan-peran-data); notebook 02, bagian 1 |
| Merumuskan pertanyaan bisnis yang bisa dijawab dengan data | Ada | Notebook 02, bagian 2 (enam pertanyaan format SMART) |
| Seluruh tahapan pengolahan data (data wrangling) | Ada | Notebook 01 (gathering, assessing, cleaning); `dataset/01_gathering`, `02_assessing`, `03_cleaning` |
| Pengolahan dan analisis untuk menjawab pertanyaan, disertai penjelasan proses dan hasil | Ada | Notebook 02, Pertanyaan 1 sampai 6 |
| Temuan dan rekomendasi yang mudah dipahami dan relevan dengan solusi tim | Ada | Notebook 02, ringkasan temuan dan rekomendasi; [ringkasan di bawah](#analisis-pertanyaan-bisnis) |
| Data atau hasil analisis dapat dipakai anggota tim lain, disertai cara penggunaan | Ada | [Dataset untuk tim lain](#dataset-untuk-tim-lain); `dataset/README.md` |
| Memeriksa ketepatan data dan hasil analisis sebelum dipakai | Ada | Notebook 01, bagian 9; `dataset/dokumentasi/hasil_validasi.csv` (36 pemeriksaan, semua lulus) |

### Side Quest

| Ketentuan | Status | Bukti |
|---|---|---|
| **Dasbor untuk memantau bisnis** | | |
| Dasbor interaktif dengan Streamlit | Ada | `App.py`, enam tab |
| Indikator bisnis dan filter yang relevan | Ada | Lima indikator (total stok, jenis barang, stok habis, stok menipis, belum dicek lebih dari 30 hari); filter periode, gudang, kategori, subkategori, dan pencarian produk |
| Pembaruan data lewat unggahan atau koneksi ke sumber data | Ada | Koneksi ke database aplikasi lewat `DATABASE_URL`; tombol "Muat ulang data" |
| Memprioritaskan data primer; data dummy atau publik diberi label jelas, sumber, dan keterbatasan | Ada | Banner "DATA CONTOH" di atas, [Sumber data](#sumber-data-dan-library), [Keterbatasan](#keterbatasan) |
| Dasbor terintegrasi ke aplikasi web | Ada | Tab Analisis pada frontend menautkan dasbor lewat `VITE_STREAMLIT_URL` |
| **Penyediaan data untuk model AI** | | |
| Kebutuhan dan format data disepakati dengan tim Gen AI | Ada | `dataset/ai/kamus_intent.csv` (lima intent, sumber jawaban, contoh) |
| Pelabelan, transformasi, atau feature engineering | Ada | Dataset intent berlabel; transformasi dan pembersihan pada notebook 01 |
| Kamus data atau penjelasan isi dataset | Ada | `dataset/README.md` (kolom setiap berkas), `dataset/dokumentasi/profil_kolom.csv`, `kamus_data_produk_data_master.csv` (kamus tabel gabungan awal) |
| Pembagian latih dan uji, mencegah kebocoran data | Ada | `dataset_intent_latih.csv` (880) dan `dataset_intent_uji.csv` (220), dipisah per template; `uji_di_luar_konteks_holdout.csv` |
| **Model prediksi untuk fitur aplikasi** | Belum | Tidak dikerjakan pada capstone ini |

## Dataset untuk tim lain

| Pengguna | Berkas | Cara pakai |
|---|---|---|
| Full-Stack (database) | `dataset/dataset_website/database/sql/` | Jalankan berurutan: `00_schema.sql`, `01_*` dan seterusnya, terakhir `99_reset_sequences.sql` |
| Full-Stack (tabel database) | `dataset/dataset_website/database/csv/` | Tabel turunan dari data yang sama |
| Full-Stack (uji impor) | `dataset/dataset_kasir_import/` | `data_import_kasir.xlsx` dan berkas uji negatif untuk fitur impor |
| Gen AI | `dataset/ai/` | Dataset intent latih/uji (1.100 kalimat, 5 kelas), kamus intent, uji di luar konteks |
| Semua | `dataset/dokumentasi/` | Kamus data dan hasil validasi |

Kunci seragam di semua berkas: `kode_barang` (ID produk) dan `id_gudang` (1 = Gudang A, 2 = Gudang B, 3 = Gudang C). Penjelasan lengkap, ringkasan hasil, dan asumsi ada di [`dataset/README.md`](dataset/README.md).

## Analisis pertanyaan bisnis

Analisis ada di [`notebooks/02_analisis_pertanyaan_bisnis.ipynb`](notebooks/02_analisis_pertanyaan_bisnis.ipynb). Notebook membandingkan stok fisik (website) dengan stok kasir (Kasir Pintar) memakai teknik drill-down: dari gambaran umum ke segmen, kategori, produk, gudang, dan rak.

| No | Pertanyaan bisnis | Temuan utama (data contoh) |
|---|---|---|
| 1 | Di bagian mana selisih stok paling banyak? | 34 dari 300 produk (11,3%) berselisih, 66 unit atau 1,04% dari stok fisik. 21 produk (7%) menyumbang 80% selisih unit. |
| 2 | Ciri apa yang sering dimiliki produk berselisih? | Stok kasir nol atau negatif 8,8 kali lebih sering berselisih. Dugaan "lama tidak dicek lebih sering berselisih" tidak didukung data. |
| 3 | Apa akibat selisih bagi keputusan toko? | 12 produk ada di rak tetapi terbaca habis di kasir; 4 dari 73 peringatan belanja kasir keliru; potensi belanja berlebih 40 unit. |
| 4 | Produk mana yang berisiko kehabisan? | 69 produk (23%) berisiko menurut stok fisik; kasir salah membaca risiko 16 produk. |
| 5 | Bagaimana pola dan tingkat selisih per produk dan gudang? | Rata-rata 1,9 unit per produk berselisih; 94% hanya 1 sampai 3 unit; semua selisih berarah fisik lebih banyak dari kasir. |
| 6 | Seberapa bisa dipercaya data stok fisik? | 57% baris stok berusia lebih dari 30 hari atau belum pernah dicek (36% nilai stok fisik). |

Rekomendasi untuk website AkutuStocks: hitung ulang mulai dari area dengan selisih terbanyak, pasang peringatan dini untuk produk dengan stok kasir nol atau negatif, tampilkan kebutuhan belanja menurut stok fisik, tampilkan risiko kehabisan, dan tetapkan aturan frekuensi pengecekan (mis. sebulan sekali dengan pengingat). Rinciannya ada pada bagian rekomendasi notebook 02.

Batasan analisis: tidak ada data penjualan (risiko kehabisan memakai minimum stok sebagai pengganti), kasir hanya menyimpan satu angka stok per produk (tanpa rincian gudang), dan pola pada Pertanyaan 2 menunjukkan keterkaitan, bukan sebab-akibat. Semua angka berasal dari data contoh.

## Dashboard Streamlit

[`App.py`](App.py) menampilkan kondisi stok dari database aplikasi.

| Tab | Isi |
|---|---|
| Ringkasan | Indikator utama dan gambaran stok |
| Gudang & Rak | Sebaran stok per gudang dan rak |
| Stok Menipis | Barang yang habis atau di bawah batas minimum |
| Kategori | Stok per kategori dan subkategori |
| Cocokkan Kasir | Perbandingan stok fisik dengan berkas impor kasir |
| Selisih Stok | Daftar dan status selisih stok |

Filter: periode pengecekan (7, 30, 90 hari, kustom), gudang, kategori, subkategori, dan pencarian produk atau kode.

Menjalankan dari folder `data-science/`:

```bash
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
python -m pip install -r requirements.txt
cp .streamlit/secrets.toml.example .streamlit/secrets.toml   # lalu isi DATABASE_URL
streamlit run App.py
```

`DATABASE_URL` juga bisa diberikan sebagai variabel lingkungan. Berkas `secrets.toml` tidak boleh di-commit. Setelah dasbor dideploy, isi alamatnya pada `VITE_STREAMLIT_URL` di `.env` frontend agar tampil di tab Analisis aplikasi.

Jika dasbor dideploy dari monorepo (mis. Streamlit Community Cloud), **Main file path** adalah `data-science/App.py` dan berkas dependensinya `data-science/requirements.txt`.

## Menjalankan notebook

Kedua notebook dijalankan di Google Colab dengan mengunggah berkas saat diminta.

| Notebook | Berkas yang diunggah | Keluaran |
|---|---|---|
| `01_pembuatan_dataset.ipynb` | Tiga CSV sumber (lihat [Sumber data](#sumber-data-dan-library)) | ZIP dataset hasil olahan. Data untuk website pada `dataset/` kemudian dipisah menjadi master barang dan stok barang |
| `02_analisis_pertanyaan_bisnis.ipynb` | `dataset/dataset_website/barang_master_akutustocks.csv`, `dataset/dataset_website/stok_barang_akutustocks.csv`, `dataset/dataset_kasir_import/data_import_kasir.csv` | Analisis dan berkas Excel hasil |

## Kualitas dan validasi data

| Tahap | Hasil | Berkas |
|---|---|---|
| Gathering | Profil tiga dataset sumber | `dataset/01_gathering/profil_dataset.csv` |
| Assessing | 28 temuan (kelengkapan, validitas, konsistensi, keunikan, integritas, relevansi) | `dataset/02_assessing/temuan_assessing.csv` |
| Cleaning | 17 langkah tercatat beserta jumlah baris sebelum dan sesudah | `dataset/03_cleaning/catatan_cleaning.csv` |
| Validasi | 36 pemeriksaan otomatis, semua lulus, termasuk keterlacakan ke data mentah | `dataset/dokumentasi/hasil_validasi.csv` |

## Keterbatasan

Daftar lengkap ada di [`dataset/README.md`](dataset/README.md#asumsi-dan-keterbatasan). Yang paling penting:

- Data retail yang dipakai bertema sepatu dan pakaian anak, bukan kaos kaki. Hanya 33 produk kaos kaki asli dari Flipkart, dan **stok serta penjualan kaos kaki bersifat sintetis**.
- Skala harga retail (dikali 1.000) dan konversi harga Flipkart dari INR (dikali 190) adalah asumsi kasar.
- Penerimaan barang tidak ada di sumber, sehingga saldo awal, penerimaan, dan penyesuaian diestimasi.
- Format ekspor Kasir Pintar yang asli belum tersedia dari PIC, sehingga diasumsikan sama dengan `TEMPLATE_BARANG`.
- Akun, riwayat validasi, dan letak rak bersifat sintetis. Akun contoh (`@contoh.test`) hanya untuk pengujian.

## Sumber data dan library

### Dataset

| Dataset | Dipakai untuk | Tautan dan lisensi |
|---|---|---|
| `retail_sales_ml_apl` | Penjualan retail (hanya kuantitas) | Smith, Jimmy (2026), "Retail Transactions and Stocks Data", Mendeley Data, V1, doi: 10.17632/27x8mjm8k4.1: https://data.mendeley.com/datasets/27x8mjm8k4/1. Lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `retail_inventory_ml_apl` | Snapshot stok retail | Dataset yang sama dengan di atas. Lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `flipkart_com-ecommerce_sample` | Nama, gambar, harga, dan diskon produk kaos kaki; acuan produk retail | "Flipkart Products" oleh PromptCloud, di Kaggle: [PromptCloudHQ/flipkart-products](https://www.kaggle.com/datasets/PromptCloudHQ/flipkart-products). Lisensi [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

**Lisensi data turunan:** dataset retail berlisensi CC BY 4.0 (wajib mencantumkan sumber) dan dataset Flipkart berlisensi CC BY-SA 4.0 (wajib mencantumkan sumber, dan hasil adaptasinya harus dibagikan dengan lisensi yang sama). Data pada `dataset/` memuat nama, harga, diskon, dan tautan gambar dari dataset tersebut, sehingga dibagikan dengan lisensi CC BY-SA 4.0 dengan atribusi di atas. Perubahan yang dilakukan: pemilihan produk kaos kaki, pembersihan, konversi harga INR ke rupiah, dan penggabungan dengan data retail. Rincian ada di [`dataset/README.md`](dataset/README.md#lisensi-dan-atribusi).

### Library

| Library | Fungsi | Tautan |
|---|---|---|
| pandas | Pengolahan data | https://pandas.pydata.org |
| Plotly | Grafik interaktif | https://plotly.com/python |
| Streamlit | Dashboard | https://streamlit.io |
| psycopg2 | Koneksi PostgreSQL | https://www.psycopg.org |
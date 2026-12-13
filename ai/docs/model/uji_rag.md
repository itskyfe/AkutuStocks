# Uji pencarian RAG

Korpus: 15 potongan. Ambang skor: TF-IDF 0.2, vektor 0.65.

- **tfidf**: potongan benar di peringkat 1 pada 12 dari 14, di 3 teratas pada 12 dari 14; pertanyaan di luar panduan dikembalikan kosong pada 5 dari 6.
- **vektor**: potongan benar di peringkat 1 pada 12 dari 14, di 3 teratas pada 14 dari 14; pertanyaan di luar panduan dikembalikan kosong pada 5 dari 6.

| Metode | Pertanyaan | Diharapkan | Teratas | Skor | Hasil |
|---|---|---|---|---|---|
| tfidf | gimana cara nyatet barang yang baru datang dari supplier | Mencatat barang masuk | Mencatat barang keluar | 0.23 | tidak |
| tfidf | kalau mau ngeluarin barang tapi stoknya kurang, apa yang terjadi | Mencatat barang keluar | Mencatat barang keluar | 0.28 | ya |
| tfidf | barang dari gudang 1 mau dipindah ke gudang 3 caranya gimana | Memindahkan barang antar gudang | Memindahkan barang antar gudang | 0.34 | ya |
| tfidf | kapan stok fisik dicatat dan buat apa | Mencatat hasil hitung stok fisik | Mencatat hasil hitung stok fisik | 0.28 | ya |
| tfidf | apakah catatan riwayat bisa dihapus atau diubah | Riwayat aktivitas stok | Riwayat aktivitas stok | 0.29 | ya |
| tfidf | apa isi satu catatan di riwayat aktivitas | Riwayat aktivitas stok | Riwayat aktivitas stok | 0.36 | ya |
| tfidf | siapa yang berhak menerima aktivitas staff | Pemeriksaan aktivitas oleh SPV | Pemeriksaan aktivitas oleh SPV | 0.34 | ya |
| tfidf | kalau SPV menolak, stoknya langsung dibalikin nggak | Jika SPV menolak aktivitas | Jika SPV menolak aktivitas | 0.26 | ya |
| tfidf | salah input stok, benerinnya gimana | Penyesuaian stok untuk mengoreksi kesalahan | (tidak ada) | - | tidak |
| tfidf | cara upload berkas dari kasir pintar | Mengimpor berkas ekspor Kasir Pintar | Mengimpor berkas ekspor Kasir Pintar | 0.49 | ya |
| tfidf | apa yang dimaksud selisih stok dan siapa yang menanganinya | Selisih stok dan tindak lanjutnya | Selisih stok dan tindak lanjutnya | 0.28 | ya |
| tfidf | siapa yang bisa bikin akun baru untuk staff | Akun baru dan aktivasi lewat email | Akun baru dan aktivasi lewat email | 0.37 | ya |
| tfidf | kenapa akun saya belum bisa dipakai login setelah dibuatkan | Akun baru dan aktivasi lewat email | Akun baru dan aktivasi lewat email | 0.23 | ya |
| tfidf | apa saja tugas masing-masing peran owner spv staff | Peran pengguna dan alur kerja | Peran pengguna dan alur kerja | 0.35 | ya |
| tfidf | (di luar panduan) bagaimana cara membuat nasi goreng | - | (tidak ada) | - | benar (kosong) |
| tfidf | (di luar panduan) berapa gaji karyawan toko per bulan | - | (tidak ada) | - | benar (kosong) |
| tfidf | (di luar panduan) cara mengemas paket supaya aman dikirim | - | (tidak ada) | - | benar (kosong) |
| tfidf | (di luar panduan) apakah sistem bisa mencetak struk penjualan | - | Hal yang tidak ditangani sistem | 0.28 | lolos |
| tfidf | (di luar panduan) siapa pemenang piala dunia terakhir | - | (tidak ada) | - | benar (kosong) |
| tfidf | (di luar panduan) kapan jadwal buka toko cabang Stickoo | - | (tidak ada) | - | benar (kosong) |
| vektor | gimana cara nyatet barang yang baru datang dari supplier | Mencatat barang masuk | Mencatat barang masuk | 0.78 | ya |
| vektor | kalau mau ngeluarin barang tapi stoknya kurang, apa yang terjadi | Mencatat barang keluar | Mencatat barang keluar | 0.77 | ya |
| vektor | barang dari gudang 1 mau dipindah ke gudang 3 caranya gimana | Memindahkan barang antar gudang | Memindahkan barang antar gudang | 0.79 | ya |
| vektor | kapan stok fisik dicatat dan buat apa | Mencatat hasil hitung stok fisik | Mencatat hasil hitung stok fisik | 0.81 | ya |
| vektor | apakah catatan riwayat bisa dihapus atau diubah | Riwayat aktivitas stok | Penyesuaian stok untuk mengoreksi kesalahan | 0.71 | top-3 |
| vektor | apa isi satu catatan di riwayat aktivitas | Riwayat aktivitas stok | Mencatat hasil hitung stok fisik | 0.74 | top-3 |
| vektor | siapa yang berhak menerima aktivitas staff | Pemeriksaan aktivitas oleh SPV | Pemeriksaan aktivitas oleh SPV | 0.80 | ya |
| vektor | kalau SPV menolak, stoknya langsung dibalikin nggak | Jika SPV menolak aktivitas | Jika SPV menolak aktivitas | 0.81 | ya |
| vektor | salah input stok, benerinnya gimana | Penyesuaian stok untuk mengoreksi kesalahan | Penyesuaian stok untuk mengoreksi kesalahan | 0.77 | ya |
| vektor | cara upload berkas dari kasir pintar | Mengimpor berkas ekspor Kasir Pintar | Mengimpor berkas ekspor Kasir Pintar | 0.78 | ya |
| vektor | apa yang dimaksud selisih stok dan siapa yang menanganinya | Selisih stok dan tindak lanjutnya | Selisih stok dan tindak lanjutnya | 0.80 | ya |
| vektor | siapa yang bisa bikin akun baru untuk staff | Akun baru dan aktivasi lewat email | Akun baru dan aktivasi lewat email | 0.78 | ya |
| vektor | kenapa akun saya belum bisa dipakai login setelah dibuatkan | Akun baru dan aktivasi lewat email | Akun baru dan aktivasi lewat email | 0.70 | ya |
| vektor | apa saja tugas masing-masing peran owner spv staff | Peran pengguna dan alur kerja | Peran pengguna dan alur kerja | 0.78 | ya |
| vektor | (di luar panduan) bagaimana cara membuat nasi goreng | - | (tidak ada) | - | benar (kosong) |
| vektor | (di luar panduan) berapa gaji karyawan toko per bulan | - | (tidak ada) | - | benar (kosong) |
| vektor | (di luar panduan) cara mengemas paket supaya aman dikirim | - | (tidak ada) | - | benar (kosong) |
| vektor | (di luar panduan) apakah sistem bisa mencetak struk penjualan | - | Hal yang tidak ditangani sistem | 0.68 | lolos |
| vektor | (di luar panduan) siapa pemenang piala dunia terakhir | - | (tidak ada) | - | benar (kosong) |
| vektor | (di luar panduan) kapan jadwal buka toko cabang Stickoo | - | (tidak ada) | - | benar (kosong) |

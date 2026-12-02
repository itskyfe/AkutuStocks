# Brief: mencari barang dan gudang dari teks pertanyaan

Untuk: tim Back-end (Express). Bagian dari alur di [`panduan-integrasi-fullstack.md`](panduan-integrasi-fullstack.md).

## Mengapa perlu
Model AI hanya mengenali **maksud** pertanyaan (`cek_stok`, `status_selisih`, `riwayat_aktivitas`, `prosedur_stok`, `di_luar_konteks`). Model tidak tahu **barang** atau **gudang** yang disebut. Express yang harus menemukannya sebelum query database, lalu mengirim hasil query sebagai `data` ke `POST /ask`.

```
"stok kaos kaki sakura di gudang 2 berapa?"
   |  /predict-intent  ->  cek_stok
   |  (tugas ini)      ->  barang = Kaos kaki Sakura, gudang = Gudang 2
   |  SQL              ->  [{ barang, gudang, stok }]
   |  /ask             ->  "Stok Kaos kaki Sakura di Gudang 2 saat ini adalah 3."
```

## Yang diminta
Satu fungsi di back-end, misalnya `cariEntitas(pertanyaan)`, dengan keluaran:

```json
{ "barang": ["Kaos kaki Sakura"], "gudang": ["Gudang 2"], "semuaGudang": false, "ambigu": false }
```

| Kolom | Arti |
|---|---|
| `barang` | nama (atau id) barang yang cocok, paling banyak 5, urut dari yang paling mirip |
| `gudang` | nama gudang yang disebut, urut sesuai kemunculan di kalimat |
| `semuaGudang` | `true` bila pertanyaan menyebut "semua gudang", "seluruh gudang", dan sejenisnya |
| `ambigu` | `true` bila lebih dari satu barang cocok dengan kemiripan berdekatan |

Fungsi ini tidak perlu memanggil layanan AI. Cukup teks pertanyaan dan data dari database sendiri.

## Aturan gudang
- Cocokkan pola `gudang X`, `gdg X`, atau `gd X` pada teks huruf kecil. `X` bisa angka (`1`, `2`), huruf (`a`, `b`), atau kata bilangan (`satu`, `dua`, `tiga`).
- Ubah ke nama gudang di database (misalnya `gdg dua` menjadi `Gudang 2`). Abaikan kata yang bukan nama gudang: `gudang mana`, `gudang yang`, `gudang itu`.
- Pertanyaan pemindahan menyebut dua gudang (`dari gudang 1 ke gudang 3`). Kembalikan keduanya sesuai urutan.
- `semua gudang` atau `seluruh gudang` berarti tidak ada filter gudang.
- Tidak ada gudang disebut berarti tidak ada filter gudang.

## Aturan barang
Nama barang di pertanyaan sering singkat atau salah ketik (`sakra`, `kaos kaki sakura nya`, `quencher`). Usulan memakai PostgreSQL `pg_trgm`:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

SELECT id, nama, word_similarity(nama, $1) AS skor
FROM barang
WHERE nama <% $1
ORDER BY skor DESC, nama
LIMIT 5;
```

`$1` adalah pertanyaan yang sudah dihuruf-kecilkan, dengan tanda baca dibuang. `word_similarity(nama, pertanyaan)` mengukur seberapa mirip nama barang dengan bagian mana pun dari kalimat, sehingga tidak turun nilainya hanya karena kalimatnya panjang. Ambang bawaannya 0,6 (`pg_trgm.word_similarity_threshold`) dan boleh disesuaikan setelah dicoba pada data asli.

Aturan tambahan:
- Hanya ambil hasil yang skornya dekat dengan skor tertinggi (misalnya selisih paling besar 0,2). Jika lebih dari satu yang tersisa, `ambigu = true`.
- Pertanyaan yang hanya menyebut kategori (`stok kaos kaki berapa`) akan cocok ke banyak barang. Itu wajar: kirim sampai 30 baris stok sebagai `data`, atau minta pengguna memperjelas.
- Jika kode barang (SKU) ikut disebut, cocokkan persis lebih dulu.

## Dari entitas ke query
| Intent | Filter |
|---|---|
| `cek_stok` | barang yang cocok, dan gudang jika ada. Tanpa barang dan tanpa gudang: kirim `data: []`. Hanya gudang: stok semua barang di gudang itu, maksimal 30 baris |
| `status_selisih` | barang dan gudang jika ada. Tanpa barang: selisih yang belum selesai, maksimal 30 baris |
| `riwayat_aktivitas` | barang dan gudang jika ada, urut dari yang terbaru, maksimal 10 baris. Kata `masuk`, `keluar`, `pindah` pada pertanyaan bisa dipakai sebagai filter jenis aktivitas |
| `prosedur_stok`, `di_luar_konteks` | tidak perlu entitas dan tidak perlu `data` |

Gunakan query terparameter. Jangan menyusun SQL dari teks pertanyaan.

## Jika tidak ketemu
- Tidak ada barang yang cocok: kirim `data: []`. Layanan AI menjawab bahwa data belum ditemukan, jadi tidak perlu pesan khusus dari Express.
- `ambigu = true`: boleh kirim semua kandidat sebagai `data` (AI akan merangkumnya), atau tampilkan pilihan ke pengguna. Putuskan bersama tim front-end.

## Contoh uji (isi tabel sesuai data Anda)
Asumsikan barang: Kaos kaki Sakura, Kaos kaki Stance, Kaos kaki kucing, Topi New Era, Sarung tangan rajut, Stanley Quencher. Gudang: Gudang 1, 2, 3.

| Pertanyaan | Barang | Gudang | Catatan |
|---|---|---|---|
| kaos kaki sakura masih ada di gudang 1 nggak? | Kaos kaki Sakura | Gudang 1 | |
| tolong cek sisa stok sarung tangan rajut semua gudang | Sarung tangan rajut | - | `semuaGudang = true` |
| brp pcs kaos kaki kucing yg ready | Kaos kaki kucing | - | |
| stok sakra di gdg dua | Kaos kaki Sakura | Gudang 2 | salah ketik dan kata bilangan |
| pindah topi new era dari gudang 1 ke gudang 3 | Topi New Era | Gudang 1, Gudang 3 | urutan dipertahankan |
| cek stok quencher | Stanley Quencher | - | nama sebagian |
| stok kaos kaki berapa | semua kaos kaki | - | `ambigu = true` |
| siapa presiden pertama indonesia | - | - | tidak ada entitas |

## Kriteria selesai
- Delapan contoh di atas menghasilkan keluaran seperti tabel.
- Pencarian tetap cepat (di bawah 100 ms) pada jumlah barang sebenarnya.
- Hasil query, bukan teks pertanyaan, yang dikirim sebagai `data` (format kunci di bagian 4 panduan integrasi).
- Tim AI membantu menyesuaikan jika ada pertanyaan nyata yang sering meleset. Kirim daftar pertanyaannya.

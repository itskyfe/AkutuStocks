"""Uji pencarian RAG: apakah potongan panduan yang benar muncul untuk pertanyaan prosedur,
dan apakah pertanyaan di luar panduan tidak mengembalikan apa pun.
    python scripts/uji_rag.py
Metode TF-IDF selalu diuji. Metode vektor diuji bila indeks ada dan GEMINI_API_KEY terisi.
Hasil: docs/model/uji_rag.md"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from dotenv import load_dotenv
load_dotenv(override=True)

from app import gemini, rag

# (pertanyaan, judul potongan yang diharapkan)
ADA = [
    ("gimana cara nyatet barang yang baru datang dari supplier", "Mencatat barang masuk"),
    ("kalau mau ngeluarin barang tapi stoknya kurang, apa yang terjadi", "Mencatat barang keluar"),
    ("barang dari gudang 1 mau dipindah ke gudang 3 caranya gimana", "Memindahkan barang antar gudang"),
    ("kapan stok fisik dicatat dan buat apa", "Mencatat hasil hitung stok fisik"),
    ("apakah catatan riwayat bisa dihapus atau diubah", "Riwayat aktivitas stok"),
    ("apa isi satu catatan di riwayat aktivitas", "Riwayat aktivitas stok"),
    ("siapa yang berhak menerima aktivitas staff", "Pemeriksaan aktivitas oleh SPV"),
    ("kalau SPV menolak, stoknya langsung dibalikin nggak", "Jika SPV menolak aktivitas"),
    ("salah input stok, benerinnya gimana", "Penyesuaian stok untuk mengoreksi kesalahan"),
    ("cara upload berkas dari kasir pintar", "Mengimpor berkas ekspor Kasir Pintar"),
    ("apa yang dimaksud selisih stok dan siapa yang menanganinya", "Selisih stok dan tindak lanjutnya"),
    ("siapa yang bisa bikin akun baru untuk staff", "Akun baru dan aktivasi lewat email"),
    ("kenapa akun saya belum bisa dipakai login setelah dibuatkan", "Akun baru dan aktivasi lewat email"),
    ("apa saja tugas masing-masing peran owner spv staff", "Peran pengguna dan alur kerja"),
]
TIDAK_ADA = [
    "bagaimana cara membuat nasi goreng",
    "berapa gaji karyawan toko per bulan",
    "cara mengemas paket supaya aman dikirim",
    "apakah sistem bisa mencetak struk penjualan",
    "siapa pemenang piala dunia terakhir",
    "kapan jadwal buka toko cabang Stickoo",
]

r = rag.get_retriever()
metode_list = ["tfidf"] + (["vektor"] if r.status()["vektor_siap"] else [])
baris, ringkas = [], []
for metode in metode_list:
    hit1 = hit3 = bersih = 0
    for q, ok in ADA:
        try:
            ps = r._cari_tfidf(q, 3) if metode == "tfidf" else r._cari_vektor(q, 3)
        except (gemini.GeminiUnavailable, gemini.GeminiQuotaExceeded) as e:
            print(f"[{metode}] dilewati: {type(e).__name__}"); break
        judul = [p.judul for p in ps]
        h1 = bool(judul) and judul[0] == ok
        h3 = ok in judul
        hit1 += h1; hit3 += h3
        baris.append(f"| {metode} | {q} | {ok} | {judul[0] if judul else '(tidak ada)'} | {ps[0].skor:.2f} | {'ya' if h1 else ('top-3' if h3 else 'tidak')} |" if ps
                     else f"| {metode} | {q} | {ok} | (tidak ada) | - | tidak |")
    else:
        for q in TIDAK_ADA:
            ps = r._cari_tfidf(q, 3) if metode == "tfidf" else r._cari_vektor(q, 3)
            bersih += (len(ps) == 0)
            baris.append(f"| {metode} | (di luar panduan) {q} | - | {ps[0].judul if ps else '(tidak ada)'} | {ps[0].skor:.2f} | {'benar (kosong)' if not ps else 'lolos'} |" if ps
                         else f"| {metode} | (di luar panduan) {q} | - | (tidak ada) | - | benar (kosong) |")
        ringkas.append(f"- **{metode}**: potongan benar di peringkat 1 pada {hit1} dari {len(ADA)}, di 3 teratas pada {hit3} dari {len(ADA)}; "
                       f"pertanyaan di luar panduan dikembalikan kosong pada {bersih} dari {len(TIDAK_ADA)}.")

out = ["# Uji pencarian RAG", "",
       f"Korpus: {r.status()['potongan']} potongan. Ambang skor: TF-IDF {rag.MIN_TFIDF}, vektor {rag.MIN_VEKTOR}.", ""] + ringkas + [
       "", "| Metode | Pertanyaan | Diharapkan | Teratas | Skor | Hasil |", "|---|---|---|---|---|---|"] + baris
(ROOT / "docs" / "model" / "uji_rag.md").write_text("\n".join(out) + "\n", encoding="utf-8")
print("\n".join(ringkas))

# Hasil Evaluasi Model Intent v3

Model: pipeline scikit-learn (LR tuned), dilatih pada 1752 kalimat sintetis berbasis template. `INTENT_THRESHOLD` = 0.4, dipilih dengan menimbang tabel validasi silang data latih (`pelatihan_v3/tabel_ambang.csv`; nilai yang disarankan saat pelatihan: 0,3), bukan dari data uji di bawah. Hasil ini belum membuktikan kinerja pada pertanyaan staf asli.

Diproduksi oleh `scripts/evaluasi.py`. Set uji tambahan untuk pertanyaan di luar konteks yang mirip urusan stok belum tersedia, sehingga belum ikut dievaluasi.

## Hasil per set uji
| set uji | jumlah | benar (ambang) | benar (tanpa ambang) | accuracy | versi sebelumnya (v2) | macro-F1 |
|---|---|---|---|---|---|---|
| uji_intent_100 | 100 | 88 | 88 | 0.88 | 92 dari 100 | 0.876 |
| uji_di_luar_konteks_15 | 15 | 12 | 12 | 0.8 | 13 dari 15 | n/a (satu kelas) |
| uji_pertanyaan_staf_40 | 40 | 35 | 35 | 0.875 | 34 dari 40 | 0.872 |

Pertanyaan di luar konteks dihitung benar bila diprediksi `di_luar_konteks`.

## F1 per kelas (uji_intent_100)
| kelas | F1 |
|---|---|
| cek_stok | 1.0 |
| status_selisih | 0.816 |
| riwayat_aktivitas | 1.0 |
| prosedur_stok | 0.647 |
| di_luar_konteks | 0.919 |

## Gabungan dua set lima kelas (uji_intent_100 + uji_pertanyaan_staf_40, n=140)
Accuracy 0.879, macro-F1 0.876.

Confusion matrix: `confusion_matrix_uji.png`

Pasangan kelas yang tertukar:
| intent_sebenarnya | prediksi | jumlah |
|---|---|---|
| prosedur_stok | status_selisih | 9 |
| di_luar_konteks | prosedur_stok | 3 |
| cek_stok | di_luar_konteks | 1 |
| cek_stok | riwayat_aktivitas | 1 |
| cek_stok | prosedur_stok | 1 |
| prosedur_stok | riwayat_aktivitas | 1 |
| status_selisih | riwayat_aktivitas | 1 |

## Cek kebocoran data latih ke data uji
Teks sama persis: 0. Baris latih yang sama, berkerangka sama, atau sangat mirip (kemiripan >= 0,80) dengan data uji: 8.
| set_uji | uji | latih | alasan |
|---|---|---|---|
| uji_pertanyaan_staf_40 | catatan perpindahan antar gudang bulan lalu | catatan perpindahan Texlon Men's Ankle Length Socks antar gudang | sangat mirip (>= 0.8) |
| uji_pertanyaan_staf_40 | catatan perpindahan antar gudang bulan lalu | catatan perpindahan Camey Men's Quarter Length Socks #5M4D3 antar gudang tolong | sangat mirip (>= 0.8) |
| uji_pertanyaan_staf_40 | ceritakan lelucon lucu | mba ceritakan lelucon lucu | kerangka sama |
| uji_pertanyaan_staf_40 | catatan perpindahan antar gudang bulan lalu | bang catatan perpindahan NBA Women's Solid Ankle Length Socks antar gudang tolong | sangat mirip (>= 0.8) |
| uji_pertanyaan_staf_40 | ceritakan lelucon lucu | bang ceritakan lelucon lucu tolong | kerangka sama |
| uji_pertanyaan_staf_40 | catatan perpindahan antar gudang bulan lalu | min catatan perpindahan Scholar Footwear Boot Collection Plushfoot antar gudang sekarang | sangat mirip (>= 0.8) |
| uji_pertanyaan_staf_40 | ceritakan lelucon lucu | kak ceritakan lelucon lucu min | kerangka sama |
| uji_pertanyaan_staf_40 | ada berapa selisih yang belum ditindaklanjuti | Berapa total kasus selisih yang belum ditindaklanjuti? | sangat mirip (>= 0.8) |

## Sensitivitas ambang (hanya informasi; ambang tidak dipilih dari tabel ini)
| ambang | uji_intent_100 | uji_di_luar_konteks_15 | uji_pertanyaan_staf_40 |
|---|---|---|---|
| 0.3 | 88/100 | 12/15 | 35/40 |
| 0.4 | 88/100 | 12/15 | 35/40 |
| 0.5 | 88/100 | 13/15 | 35/40 |
| 0.6 | 88/100 | 13/15 | 35/40 |

## Catatan
- Datanya sintetis berbasis template, jadi hasil pada pertanyaan staf asli belum terbukti.
- Pertanyaan uji yang punya padanan sangat mirip di data latih (jumlah pertanyaan uji per set): {'uji_pertanyaan_staf_40': 3}. Hasil pada pertanyaan itu bisa terlalu optimis, sehingga set tersebut tidak sepenuhnya independen.
- Kelemahan utama: `prosedur_stok`. Pertanyaan seperti "format berkas kasir pintar yang benar seperti apa" sering ditebak `status_selisih`.
- Pertanyaan tentang pengemasan dan pengiriman (di luar cakupan) kadang ditebak `prosedur_stok`.
- Daftar lengkap pertanyaan yang salah: `daftar_salah.csv`.

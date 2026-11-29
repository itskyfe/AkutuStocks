# Hasil Evaluasi Model Intent v3

Model terpilih (CV pada data latih): **LR tuned**. Data latih 1752 kalimat. Datanya sintetis berbasis template, jadi hasil ini belum membuktikan kinerja pada pertanyaan staf asli.

## Perbandingan model
| Model | CV macro-F1 | uji_220 benar | uji_220 macro-F1 | uji_holdout_15 benar | uji_ooc_baru_30 benar |
|---|---|---|---|---|---|
| LR baseline (C=1) | 0.9379 | N/A | N/A | N/A | N/A |
| SVM baseline (C=1, dikalibrasi) | 0.9508 | N/A | N/A | N/A | N/A |
| LR tuned | 0.9547 | N/A | N/A | N/A | N/A |
| SVM tuned (dikalibrasi) | 0.9508 | N/A | N/A | N/A | N/A |
| ComplementNB tuned | 0.8981 | N/A | N/A | N/A | N/A |

Parameter terbaik: `{"LR tuned": {"clf__C": 100, "clf__class_weight": null}, "SVM tuned (dikalibrasi)": {"clf__estimator__C": 1, "clf__estimator__class_weight": null}, "ComplementNB tuned": {"clf__alpha": 0.03}}`

## Ambang di_luar_konteks (dari validasi silang)
| ambang | macro-F1 OOF | akurasi OOF | % intent sah ditolak keliru | % di luar konteks lolos | total salah (%) |
|---|---|---|---|---|---|
| 0.0 | 0.9583 | 0.9583 | 0.7364 | 4.8223 | 5.5587 |
| 0.3 | 0.9583 | 0.9583 | 0.7364 | 4.8223 | 5.5587 |
| 0.35 | 0.9584 | 0.9583 | 0.81 | 4.8223 | 5.6323 |
| 0.4 | 0.9556 | 0.9555 | 1.2518 | 4.5685 | 5.8204 |
| 0.45 | 0.9546 | 0.9543 | 1.5464 | 4.5685 | 6.1149 |
| 0.5 | 0.9547 | 0.9543 | 1.8409 | 4.0609 | 5.9019 |
| 0.55 | 0.9494 | 0.9486 | 3.0191 | 3.5533 | 6.5724 |
| 0.6 | 0.9479 | 0.9469 | 3.6819 | 3.0457 | 6.7276 |
| 0.65 | 0.9433 | 0.9418 | 4.4919 | 2.7919 | 7.2838 |
| 0.7 | 0.9418 | 0.9401 | 5.081 | 2.2843 | 7.3653 |
| 0.75 | 0.9359 | 0.9332 | 6.4801 | 1.7766 | 8.2568 |
| 0.8 | 0.9241 | 0.9195 | 8.9102 | 1.269 | 10.1792 |

**INTENT_THRESHOLD = 0.3**. Dipilih dari prediksi out-of-fold data latih dengan menimbang dua kesalahan sama berat. Pada ambang 0.3: 0.7% pertanyaan stok sah ikut ditolak (tanpa ambang 0.7%) dan 4.8% pertanyaan di luar konteks masih lolos (tanpa ambang 4.8%); macro-F1 OOF 0.958 (tanpa ambang 0.958; ambang dengan macro-F1 tertinggi: 0.35). Ambang ini menukar sedikit macro-F1 dengan lebih sedikit pertanyaan di luar konteks yang lolos.

## Hasil pada set uji (dengan ambang 0.3)
| set uji | jumlah | benar (dengan ambang) | benar (tanpa ambang) | accuracy | macro-F1 | pembanding v2 |
|---|---|---|---|---|---|---|

F1 per kelas pada uji_220:

| kelas | F1 |
|---|---|

## Sensitivitas terhadap kemiripan data latih-uji
| ambang kemiripan | latih tersisa | baris dibuang |
|---|---|---|

## Confusion matrix gabungan (0 kalimat)
| asli \ prediksi | cek_stok | status_selisih | riwayat_aktivitas | prosedur_stok | di_luar_konteks |
|---|---|---|---|---|---|
| cek_stok | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| status_selisih | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| riwayat_aktivitas | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| prosedur_stok | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| di_luar_konteks | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |

## Pasangan kelas tertukar (gabungan)
| asli | prediksi | jumlah |
|---|---|---|

## Pertanyaan yang salah (0)
| set_uji | text | intent_sebenarnya | prediksi | prediksi_tanpa_ambang | skor |
|---|---|---|---|---|---|

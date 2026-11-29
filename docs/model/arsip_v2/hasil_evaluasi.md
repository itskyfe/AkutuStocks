# Hasil Evaluasi Model Intent

**Model terpilih:** LR tuned

## Distribusi kelas
| intent | jumlah |
|---|---|
| cek_stok | 253 |
| prosedur_stok | 245 |
| riwayat_aktivitas | 242 |
| di_luar_konteks | 232 |
| status_selisih | 229 |

Rasio terbesar/terkecil = 1.10

## Perbandingan konfigurasi
| Konfigurasi | CV macro-F1 | Std | Akurasi (uji) | Macro-F1 (uji) |
|---|---|---|---|---|
| LR baseline (C=1) | 0.922 | 0.017 | 0.884 | 0.884 |
| SVM baseline (C=1, dikalibrasi) | 0.931 | 0.021 | 0.896 | 0.895 |
| LR tuned | 0.932 | 0.016 | 0.9 | 0.9 |
| SVM tuned (dikalibrasi) | 0.931 | 0.021 | 0.896 | 0.895 |

Model dipilih berdasarkan CV macro-F1; data uji dipakai sekali untuk pelaporan.

## Parameter terbaik
```
{
  "LR tuned": {
    "clf__C": 100,
    "clf__class_weight": "balanced"
  },
  "SVM tuned (dikalibrasi)": {
    "clf__estimator__C": 1,
    "clf__estimator__class_weight": null
  }
}
```

## Laporan per kelas (data uji)
```
                   precision    recall  f1-score   support

         cek_stok      0.958     0.979     0.968        47
  di_luar_konteks      0.873     0.941     0.906        51
    prosedur_stok      0.818     0.882     0.849        51
riwayat_aktivitas      0.895     0.810     0.850        42
   status_selisih      0.978     0.880     0.926        50

         accuracy                          0.900       241
        macro avg      0.904     0.898     0.900       241
     weighted avg      0.904     0.900     0.901       241

```

## Confusion matrix (data uji)
| asli \ prediksi | cek_stok | status_selisih | riwayat_aktivitas | prosedur_stok | di_luar_konteks |
|---|---|---|---|---|---|
| cek_stok | 46 | 0 | 0 | 1 | 0 |
| status_selisih | 0 | 44 | 0 | 0 | 6 |
| riwayat_aktivitas | 0 | 0 | 34 | 7 | 1 |
| prosedur_stok | 2 | 1 | 3 | 45 | 0 |
| di_luar_konteks | 0 | 0 | 1 | 2 | 48 |

## Pasangan kelas yang tertukar (data uji)
| kelas sebenarnya | dibaca sebagai | jumlah | % dari kelas |
|---|---|---|---|
| riwayat_aktivitas | prosedur_stok | 7 | 16.7 |
| status_selisih | di_luar_konteks | 6 | 12.0 |
| prosedur_stok | riwayat_aktivitas | 3 | 5.9 |
| di_luar_konteks | prosedur_stok | 2 | 3.9 |
| prosedur_stok | cek_stok | 2 | 3.9 |
| cek_stok | prosedur_stok | 1 | 2.1 |
| riwayat_aktivitas | di_luar_konteks | 1 | 2.4 |
| prosedur_stok | status_selisih | 1 | 2.0 |
| di_luar_konteks | riwayat_aktivitas | 1 | 2.0 |

## Pasangan kelas yang tertukar (CV data latih)
| kelas sebenarnya | dibaca sebagai | jumlah | % dari kelas |
|---|---|---|---|
| di_luar_konteks | riwayat_aktivitas | 18 | 9.9 |
| status_selisih | cek_stok | 9 | 5.0 |
| riwayat_aktivitas | di_luar_konteks | 9 | 4.5 |
| di_luar_konteks | prosedur_stok | 6 | 3.3 |
| riwayat_aktivitas | prosedur_stok | 5 | 2.5 |
| prosedur_stok | cek_stok | 4 | 2.1 |
| di_luar_konteks | cek_stok | 3 | 1.7 |
| status_selisih | prosedur_stok | 2 | 1.1 |
| cek_stok | status_selisih | 2 | 1.0 |
| cek_stok | di_luar_konteks | 2 | 1.0 |
| cek_stok | prosedur_stok | 1 | 0.5 |
| prosedur_stok | riwayat_aktivitas | 1 | 0.5 |
| prosedur_stok | di_luar_konteks | 1 | 0.5 |
| di_luar_konteks | status_selisih | 1 | 0.6 |

## Efek ambang di_luar_konteks
| Ambang | Macro-F1 (uji) | Akurasi (uji) | % dialihkan |
|---|---|---|---|
| 0.0 | 0.9 | 0.9 | 0.0 |
| 0.3 | 0.9 | 0.9 | 0.0 |
| 0.4 | 0.9 | 0.9 | 0.4 |
| 0.5 | 0.884 | 0.884 | 4.1 |
| 0.6 | 0.872 | 0.871 | 8.3 |
| 0.7 | 0.833 | 0.826 | 16.6 |

## Uji manual
Akurasi 0.889, macro-F1 0.876. Penolakan di luar konteks: 9/10

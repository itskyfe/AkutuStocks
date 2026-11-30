# Panduan penggunaan sistem stok AkutuStocks

Status: draf buatan tim berdasarkan Project Plan, perlu divalidasi PIC AkutuSocks sebelum dipakai sebagai panduan resmi.
Isi di bawah ini bukan SOP asli toko. Setiap bagian diawali judul level dua (##) dan menjadi satu potongan untuk pencarian.

## Peran pengguna dan alur kerja
Sistem punya tiga peran: Owner, SPV, dan Staff. Owner membuat akun SPV dan Staff. Staff mencatat barang masuk, barang keluar, perpindahan antar gudang, dan hasil hitung stok fisik. SPV mengunggah berkas ekspor Kasir Pintar, menerima atau menolak aktivitas Staff, dan memantau selisih. Semua peran dapat melihat riwayat, dashboard, dan laporan sesuai hak aksesnya.

## Masuk dan keluar dari aplikasi
Pengguna masuk dengan email dan password. Menu dan aksi yang tampil menyesuaikan peran pengguna. Sesi berakhir saat pengguna keluar (logout).

## Akun baru dan aktivasi lewat email
Hanya Owner yang dapat membuat, melihat, mengubah, dan menghapus akun SPV dan Staff. Pengguna baru menerima email dan harus mengaktifkan akunnya lewat tautan di email sebelum bisa masuk. Password disimpan dalam bentuk ter-hash.

## Mencatat barang masuk
Staff mencatat barang masuk pada gudang tujuan. Stok hanya berubah lewat transaksi seperti ini, tidak lewat pengeditan angka langsung. Setiap pencatatan langsung berlaku dan masuk ke riwayat aktivitas, lalu menunggu pemeriksaan SPV.

## Mencatat barang keluar
Staff mencatat barang keluar dari gudang asal. Barang keluar yang jumlahnya melebihi stok yang tersedia ditolak oleh sistem. Pencatatan yang berhasil langsung berlaku dan masuk ke riwayat aktivitas.

## Memindahkan barang antar gudang
Perpindahan antar gudang mengurangi stok di gudang asal dan menambah stok di gudang tujuan dalam satu aktivitas. Perpindahan dicatat oleh Staff dan tampil di riwayat aktivitas.

## Mencatat hasil hitung stok fisik
Staff mencatat hasil hitung fisik barang di gudang. Hasil hitung fisik dibandingkan dengan stok yang tercatat, dan perbedaannya menjadi dasar pemeriksaan selisih. Pencatatan ini juga masuk ke riwayat aktivitas.

## Riwayat aktivitas stok
Setiap perubahan stok tercatat otomatis sebagai satu aktivitas, seperti commit di GitHub. Satu aktivitas memuat ID unik, pengguna, waktu, gudang, jumlah sebelum dan sesudah, serta alasan. Riwayat tidak dapat diubah atau dihapus. Riwayat dapat difilter menurut kategori barang, gudang, jenis aktivitas, pengguna, dan tanggal.

## Pemeriksaan aktivitas oleh SPV
Aktivitas Staff langsung berlaku dan masuk ke daftar laporan SPV dengan status Diajukan. SPV memeriksa aktivitas itu lalu menerima (Diterima) atau menolaknya (Ditolak). Aktivitas yang diterima menjadi stok terverifikasi.

## Jika SPV menolak aktivitas
Penolakan memberi status Ditolak beserta catatan dari SPV. Penolakan tidak otomatis membalik stok. Staff menindaklanjuti dengan membuat aktivitas penyesuaian stok. Aktivitas awal dan koreksinya sama-sama tetap terlihat di riwayat.

## Penyesuaian stok untuk mengoreksi kesalahan
Kesalahan pencatatan dikoreksi lewat aktivitas penyesuaian stok yang disertai alasan, seperti commit perbaikan. Aktivitas yang salah tidak dihapus atau diedit, jadi riwayat tetap utuh dan dapat ditelusuri.

## Mengimpor berkas ekspor Kasir Pintar
SPV mengunggah secara manual berkas hasil ekspor dari aplikasi Kasir Pintar. Sistem membaca berkas itu, mencocokkannya dengan stok yang tercatat di sistem, dan mendeteksi selisih secara otomatis. Berkas yang formatnya tidak sesuai akan ditolak dengan pesan kesalahan. Integrasi langsung dengan Kasir Pintar tidak termasuk dalam sistem ini.

## Selisih stok dan tindak lanjutnya
Selisih adalah perbedaan antara stok yang tercatat dan stok fisik. Sistem mendeteksi selisih otomatis setelah berkas Kasir Pintar diimpor dan mencocokkannya. Staff dan SPV menindaklanjuti selisih, dan status tindak lanjut dapat dipantau di sistem.

## Mencari barang dan melihat laporan
Sistem menyediakan pencarian barang dan stok per gudang, serta laporan visual. Pengguna dapat memfilter riwayat menurut kategori, gudang, jenis aktivitas, pengguna, dan tanggal.

## Hal yang tidak ditangani sistem
Sistem ini hanya mengelola stok. Pencatatan transaksi penjualan, keuangan, pengemasan dan pengiriman, serta stok cabang lain tidak termasuk. Untuk hal di luar itu, pengguna perlu menanyakannya kepada SPV atau Owner.

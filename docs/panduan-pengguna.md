# Panduan pengguna

Aplikasi ini menghitung untung bersih angkringan dari jumlah barang yang dibawa dan sisanya. Bisa dipakai di ponsel maupun laptop, dan perlu internet.

Alamat: https://angkringan-pak-kece.vercel.app

Isi aplikasinya saat ini adalah data demo, 1 Juli sampai 30 November 2026.

## 1. Masuk

1. Buka alamat di atas.
2. Isi username dan password, lalu tekan **Masuk**. Tombol **Lihat** menampilkan password yang diketik.

Setelah masuk, kamu tetap masuk di perangkat itu sampai menekan tombol keluar di kanan atas (ponsel) atau kiri bawah (laptop). Di perangkat milik orang lain, selalu keluar setelah selesai.

Lima kali salah dalam semenit membuat percobaan berikutnya ditahan sebentar. Tunggu satu menit.

## 2. Mencatat jualan hari ini

![Formulir Catat Harian](bukti/04-catat-harian-terisi.png)

1. Pastikan cabang di bagian atas sudah benar.
2. Buka **Catat Harian**. Tanggalnya otomatis hari ini.
3. Pada tiap menu yang dibawa, isi **Bawa** dan **Sisa**. Kalau habis terjual, isi Sisa dengan 0. Menu yang tidak dibawa dibiarkan kosong.
4. Periksa **Upah harian**. Angkanya sudah terisi dan bisa diubah.
5. Kalau ada pengeluaran, isi **Pengeluaran lain** dan **Untuk apa**. Lebih dari satu? Tekan **Tambah pengeluaran**.
6. Kalau mau mencocokkan uang, isi **Uang QRIS** dan **Uang tunai**. Kalau tidak ada pembayaran QRIS, isi 0. Kalau dikosongkan, statusnya "Belum diperiksa".
7. Lihat **Rincian hasil**, lalu tekan **Simpan**.

Kalau libur, tidak perlu menyimpan apa-apa. Upah hari itu tidak dihitung.

Tutup lapak lewat tengah malam? Formulir yang sudah dibuka tetap di hari yang tadi diisi. Kalau baru dibuka setelah pukul 00.00, tekan panah kiri untuk kembali ke tanggal kemarin.

## 3. Membetulkan atau menghapus catatan

1. Buka **Catat Harian**, lalu pilih tanggalnya dengan panah atau dengan menekan tanggalnya.
2. Ubah angkanya, lalu tekan **Simpan**. Catatan lama diganti, tidak menjadi dua.
3. Untuk menghapus, tekan tombol tempat sampah di sebelah Simpan.

Harga pada catatan lama tidak berubah walau harga menu sudah diganti.

## 4. Melihat hasil

- **Beranda:** untung hari ini, minggu ini, bulan ini, tahun ini, dan grafik tujuh hari terakhir.
- **Analisis, bagian Per bulan & hari:** untung tiap bulan, menu paling laku, hari libur, dan rincian per tanggal. Tekan satu bulan untuk melihat rinciannya.
- **Analisis, bagian Rekap mingguan / tahunan:** pilih Harian, Mingguan, Bulanan, atau Tahunan. Pada rekap harian, tekan satu baris untuk membuka catatannya.

Rekap mingguan mengikuti bulan yang dipilih. Minggu yang melewati batas bulan hanya menghitung tanggal di bulan itu.

## 5. Mengunduh ke Excel

1. Buka Rekap atau Analisis, lalu pilih periodenya.
2. Tekan **Unduh CSV**, lalu buka berkasnya di Excel.
3. Supaya semua teks terbaca, tekan Ctrl+A, lalu klik dua kali garis antara kolom A dan B.

Isi berkasnya berurutan: hasil akhir, rincian, asal omzet per menu, asal pengeluaran, pemeriksaan, dan arti tanda. Kalau baris "Pemeriksaan" di atas tertulis SEMUA COCOK, setiap total sudah dihitung ulang dan sama.

## 6. Mengatur data

Semua ada di menu **Data**.

| Bagian | Kegunaan |
|---|---|
| Menu | Menambah menu, mengganti harga, dan memilih gambar. Menu yang pernah dicatat tidak bisa dihapus |
| Kategori | Mengelompokkan menu |
| Cabang | Menambah cabang dan mengatur upah harian bawaannya. Catatan tiap cabang terpisah |
| Admin | Menambah akun untuk orang lain. Semua akun punya hak yang sama |

## 7. Bila ada masalah

| Yang terlihat | Yang perlu dilakukan |
|---|---|
| Tombol berubah menjadi **Coba lagi** | Internet terputus. Isianmu masih ada. Sambungkan lagi, lalu tekan Coba lagi. Catatan tidak akan menjadi dua |
| "Catatan sudah berubah" | Ada orang lain yang mengubah catatan tanggal itu. Tekan **Muat isi terbaru**, lalu isi lagi perubahanmu |
| "Isian belum disimpan" | Kamu mau pindah sebelum menyimpan. **Batal** untuk kembali, **Buang isian** kalau memang tidak dipakai |
| Tombol Simpan tidak bisa ditekan | Belum ada menu yang dibawa, atau ada Sisa yang lebih besar dari Bawa. Kotaknya berwarna merah |
| "Isi sisa. Ketik 0 bila habis." | Ada menu yang Bawa-nya terisi tetapi Sisa-nya kosong |
| Diminta masuk lagi | Sesi berakhir, atau password akun itu baru diganti |

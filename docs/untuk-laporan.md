# Catatan untuk laporan

Hasil mencocokkan laporan "UAS RPL – Perencanaan dan Perancangan Sistem Keuangan Angkringan Pak Kece" (dibaca 28 Desember 2026) dengan kode akhir. Dokumen laporannya tidak diubah. Bagian ini berisi apa yang perlu tim ubah sendiri.

## Ringkasan

- Ketiga belas fungsi KF-01 sampai KF-13 sudah ada di aplikasi.
- Rumus, contoh hitungan, dan aturan data di laporan sama dengan kode.
- ERD cocok: dua belas tabel dengan kolom yang sama, kecuali satu kolom tambahan.
- Lima hal di laporan perlu disesuaikan dengan aplikasi (bagian 1).
- Beberapa bagian masih menulis bahwa aplikasi belum ada, jadi perlu diperbarui (bagian 2).
- Dua hal di aplikasi tadinya tidak sesuai laporan dan sudah diperbaiki (bagian 3).

## 1. Yang berbeda dan perlu diubah di laporan

| Bagian laporan | Tertulis | Kenyataannya | Saran |
|---|---|---|---|
| Gambar 3.3, layar Rekap | Satu minggu dirinci per hari, dengan kolom Laba dan Kas | Rekap mingguan menampilkan semua minggu dalam satu bulan. Rincian per hari ada di Rekap harian dan Analisis | Ganti gambar kanan dengan `docs/bukti/09-rekap-mingguan.png`, atau beri keterangan "rancangan awal" |
| 2.8 dan 3.7 | Tanda "Libur" dan "Belum ada catatan" ada di halaman rekap | Tandanya ada di tabel harian halaman Analisis dan di CSV analisis. Rekap harian hanya memuat tanggal yang dicatat | Ganti "halaman rekap" menjadi "halaman analisis" untuk kalimat tentang tanda itu |
| 3.9, "membatasi tanggal dari Senin hingga Minggu" | Minggu selalu utuh | Rekap mingguan mengikuti bulan yang dipilih. Minggu yang terpotong hanya menghitung tanggal di bulan itu | Tambahkan: "Minggu yang melewati batas bulan hanya menjumlahkan tanggal di bulan yang dipilih." |
| 4.1, "menguji transaksi Drizzle pada Neon khusus uji" | Diuji di Neon | Diuji di PostgreSQL 16 lokal dan di GitHub Actions. Neon hanya dipakai versi online | Ganti menjadi "pada PostgreSQL khusus uji" |
| 3.3, "menguji versi pratinjau di Vercel sebelum rilis" | Pratinjau dipakai menguji | Pratinjau dibuat, tetapi tidak bisa dipakai masuk karena rahasianya hanya ada di Production | Ganti menjadi "menjalankan pengujian otomatis di GitHub Actions sebelum rilis" |

Perbedaan kecil pada diagram. Boleh diubah, boleh dijelaskan dalam satu kalimat:

- **Gambar 3.2 (ERD):** tabel `admin` punya satu kolom lagi, `dibuat_pada`. Hubungan `penjualan` ke `detail_penjualan` di kode adalah 1 ke 1..*, karena menu yang dibawa tetapi tidak laku tetap ditulis dengan jumlah 0 supaya harganya tidak hilang.
- **Gambar 3.4 (penyimpanan):** sebelum menyimpan, server mengunci tanggal itu dan membandingkan `diubah_pada`. Bila berbeda, ada cabang ketiga: "catatan berubah", server menolak dengan kode 409 dan formulir menawarkan memuat isi terbaru. Laba dihitung setelah tersimpan, dari data yang dibaca ulang.
- **Gambar 3.1 dan 3.5:** sesuai.

Istilah: laporan memakai "laba kotor", "laba bersih", dan "setoran". Di layar tertulis "Untung barang", "Untung bersih", dan "Setor ke pusat". Cukup dijelaskan sekali di bagian 3.7.

## 2. Yang perlu diperbarui karena aplikasinya sudah jadi

Bagian 3.10, 4.6, 5.2, 5.4, 7.1, 7.2, 7.4, dan 8.1 masih menulis "belum dibuat" atau "belum diuji". Isi berikut siap disalin.

### Tabel 3.3 Status pengembangan

| Bagian | Status |
|---|---|
| Kebutuhan dan rumus | Selesai. Aturan barang rusak masih menunggu jawaban pemilik |
| Basis data | Selesai, dua belas tabel usaha ditambah lima tabel akun dan sesi |
| Antarmuka | Selesai untuk KF-01 sampai KF-13 |
| Akses akun dan API | Selesai |
| Perhitungan dan rekap | Selesai |
| Pengujian | 19 dari 21 kasus lulus. U-12 menunggu pengelola, U-17 menunggu dibuka di Excel |

### Tabel 4.4 Hasil uji

Seluruh baris U-01 sampai U-21 ada di [hasil-uji.md](tests/hasil-uji.md), lengkap dengan tanggal, versi, dan metrik. Tangkapan layarnya ada di [bukti](bukti/README.md).

### Bagian 4.6 Defect

| Nomor | Masalah | Ditemukan lewat | Status |
|---|---|---|---|
| D-01 | "Buang isian" malah menyimpan isian yang dibuang | Tes layar yang gagal sesekali | Ditutup |
| D-02 | Halaman berhenti memuat bila pindah tanggal selagi menyimpan | Penelusuran D-01 | Ditutup |
| D-03 | Layar berganti ke hari baru yang kosong saat menyimpan lewat tengah malam | Pencarian cacat | Ditutup |
| D-04 | Tanggal setelah catatan terakhir bertuliskan "Belum dicatat", bukan "Belum ada catatan" | Pencocokan dengan laporan 2.8 | Ditutup |
| D-05 | Pengeluaran lain tanpa keterangan diterima | Pencocokan dengan laporan 3.5 | Ditutup |
| D-06 | Grafik keluar dari kartunya di ponsel selebar 360 piksel | Pencarian cacat | Ditutup |
| D-07 | Teks berisi karakter kosong membuat server menjawab kesalahan 500 | Kiriman acak ke API | Ditutup |

Semuanya diuji ulang setelah diperbaiki dan dijaga tes otomatis.

### Tabel 5.2 Temuan review rancangan

| Temuan | Status baru |
|---|---|
| Kolom kas yang kosong dapat terbaca sebagai nol | Selesai, U-06 lulus |
| Barang rusak ikut terhitung sebagai barang laku | Masih menunggu jawaban pemilik |
| Biaya dapat berlipat saat digabung dengan beberapa menu | Selesai, U-05 lulus |

### Tabel 5.4 Nilai aktual

| Metrik | Aktual |
|---|---|
| M1 | 100% |
| M2 | Belum diukur, menunggu U-12 |
| M3 | 100%, diukur di aplikasi lokal |
| M4 | 100% |
| M5 | 100% |
| M6 | 100% dari 19 kasus yang selesai dijalankan |

### Tabel 7.1 Evaluasi

| Masalah | Status |
|---|---|
| Laba tercampur selisih kas | Teratasi di aplikasi. U-06, U-11, dan U-16 lulus |
| Hari kosong tampil rugi | Teratasi di aplikasi. Hari libur bernilai kosong dan tidak mengurangi laba |
| Catatan terpisah per hari | Sebagian. U-09 dan U-10 lulus, U-17 menunggu dibuka di Excel |

Manfaat bagi pengelola (bagian 7.4) tetap ditulis sebagai harapan sampai U-12 dijalankan.

## 3. Yang tadinya tidak sesuai dan sudah diperbaiki di aplikasi

- Laporan 2.8 menulis "Belum ada catatan" untuk tanggal setelah catatan terakhir. Aplikasi sempat menulis "Belum dicatat" (D-04).
- Laporan 3.5 mewajibkan uraian pada pengeluaran lain. Aplikasi sempat mengisinya sendiri dengan "Pengeluaran lain" (D-05).

## 4. Yang hanya bisa diisi tim

Bagian ini menyangkut kejujuran laporan, jadi tidak diisi otomatis.

- **Lampiran C, penggunaan AI.** Tabelnya baru menyebut ChatGPT dan Claude untuk naskah. Seluruh kode, tes, dan dokumen teknis aplikasi ini ditulis dengan Claude Code, dan itu perlu disebut. Usulan baris:

  | Waktu | Alat | Bagian yang dibantu | Pemeriksaan |
  |---|---|---|---|
  | 28 Desember 2026 | Claude Code | Kode aplikasi, pengujian otomatis, dan dokumen teknis (rincian di `docs/ai-log.md`) | Diisi tim sesuai yang benar-benar diperiksa |

- **5.1, "setiap perubahan kode diperiksa oleh anggota yang tidak menulisnya".** Kolom pemeriksaan manusia di `docs/ai-log.md` masih "menunggu". Isi setelah kodenya benar-benar dibaca, atau ubah kalimatnya.
- **6.1, 6.2, dan 6.4, jadwal dan pembagian kerja.** Pengembangan yang dijadwalkan 31 Desember sampai 2 Januari selesai pada 28 Desember dengan bantuan AI. Sesuaikan jadwal, jam kerja, dan kontribusi dengan yang sebenarnya terjadi.
- **Izin data, ringkasan wawancara, foto lapak, dan tautan video.**
- **U-12, M2, dan U-17.** Lembar U-12 ada di [lembar-uji-pengelola.md](tests/lembar-uji-pengelola.md).

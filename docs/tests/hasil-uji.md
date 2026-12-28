# Hasil uji

Pengujian menyeluruh, dijalankan 28 Desember 2026. Diulang seluruhnya setelah perbaikan pada Milestone 10, dan angka di bawah adalah hasil yang terakhir.

| Hal | Keterangan |
|---|---|
| Kode yang diuji | Commit `421c151` pada PR Milestone 10. Sesudahnya hanya tes U-13 dan dokumen yang berubah |
| Tempat | Aplikasi lokal di Claude Code cloud: Node 22.24.0, PostgreSQL 16, Chromium (Playwright 1.63) |
| Lebar layar | 390 piksel (ponsel) dan 1280 piksel (desktop) |
| Data | Database uji terpisah, dibuat ulang setiap kali dijalankan. Tiap kasus memakai cabang sendiri |
| Dijalankan oleh | Claude Code, otomatis lewat `pnpm test:e2e`. Pemeriksaan manusia: menunggu |

Cara mengulang: `pnpm db:lokal`, lalu `pnpm test:e2e`. Nama tesnya diawali kode kasus, misalnya "U-04".

## Kasus uji

| Kode | Yang diuji | Hasil yang didapat | Status |
|---|---|---|---|
| U-01 | Masuk, keluar, buka ulang rekap | Diminta masuk, data tidak tampil | Lulus |
| U-02 | Kode menu yang sama dipakai dua kali | Yang kedua ditolak, hanya ada satu menu | Lulus |
| U-03 | Sisa 41 dari bawa 40, lalu tanggal besok | Keduanya ditolak dan kolomnya ditandai | Lulus |
| U-04 | Contoh PRD bagian 6 | Omzet 190.000, setoran 130.000, laba 28.000 | Lulus |
| U-05 | Pengeluaran dipecah menjadi dua | Dua rincian, biaya 32.000, laba 28.000 | Lulus |
| U-06 | QRIS kosong, lalu diisi 0 | "Belum diperiksa", lalu "Pas Rp190.000" | Lulus |
| U-07 | Sisa sate dikoreksi menjadi 12 | Satu catatan, laku 28, laba 26.000 | Lulus |
| U-08 | Harga jual sate diubah menjadi 3.500 | Catatan lama tetap 3.000 dan 26.000 | Lulus |
| U-09 | Rekap mingguan | Minggu pertama 40.000, minggu kedua 8.000 | Lulus |
| U-10 | Pergantian tahun 2025 ke 2026 | 10.000 dan 15.000 terpisah pada hari, bulan, dan tahun | Lulus |
| U-11 | Sepuluh nilai sisa | Sepuluh laba tepat, di layar dan di server | Lulus |
| U-12 | Pengelola mengisi formulir di ponsel | Hanya boleh diisi dari pengujian dengan pengelola sungguhan (Milestone 10) | Belum dijalankan |
| U-13 | Rekap 365 hari dibuka sepuluh kali | Paling lama 0,9 detik di ponsel dan 0,2 detik di desktop | Lulus |
| U-14 | Membaca dan menyimpan tanpa sesi | Empat percobaan ditolak, data utuh | Lulus |
| U-15 | Jaringan putus setelah mengirim, lima tanggal | Setelah dikirim ulang, lima tanggal masing-masing satu catatan utuh | Lulus |
| U-16 | Catatan 26 Oktober 2026 | Omzet 350.000, setoran 241.000, laba 9.000, uang lebih 105.000 | Lulus |
| U-17 | CSV empat periode dibuka di Excel | Isi keempat berkas sama dengan layar, minggu pertama 40.000, dan terbuka rapi di LibreOffice. Belum dibuka di Microsoft Excel | **Menunggu** |
| U-18 | Beranda setelah menyimpan hari ini | Hari, minggu, bulan, dan tahun ini masing-masing 28.000 | Lulus |
| U-19 | Catatan di cabang kedua | 28.000 hanya di cabang kedua | Lulus |
| U-20 | Akun baru masuk dan mencoba menghapus diri sendiri | Bisa masuk, penghapusan ditolak | Lulus |
| U-21 | 1 dan 3 Januari 2027 | Laba 56.000, 2 Januari Libur, sate 60 porsi | Lulus |

Catatan U-21: tanggalnya belum terjadi, jadi catatannya disimpan lewat layanan yang sama dengan API memakai jam tes 4 Januari 2027. Tampilannya diperiksa lewat layar.

## Metrik

| Metrik | Hasil | Target | Status |
|---|---|---|---|
| M1 Akurasi | 10 ÷ 10 = 100% | 100% | Tercapai |
| M2 Durasi pencatatan | Menunggu U-12 | ≤ 300 detik | Belum diukur |
| M3 Waktu tampil rekap | 10 ÷ 10 = 100%, di kedua lebar | ≥ 90% | Tercapai |
| M4 Penolakan akses | 4 ÷ 4 = 100% | 100% | Tercapai |
| M5 Keutuhan catatan | 5 ÷ 5 = 100% | 100% | Tercapai |
| M6 Kelulusan uji | 19 ÷ 19 = 100% dari kasus yang selesai dijalankan. U-12 dan U-17 belum termasuk | 100% | Sementara tercapai |

Waktu M3 dalam milidetik, sejak periode dipilih sampai angka terakhir terlihat (laporan 4.4):

- Ponsel: 941, 929, 109, 152, 228, 153, 89, 103, 59, 88
- Desktop: 162, 116, 106, 88, 68, 86, 71, 73, 67, 61

Waktu server saja sekitar 14 sampai 26 milidetik. Dua angka pertama di ponsel lebih lama karena tes lain sedang berjalan bersamaan.

Cara ukurnya sempat keliru. Mula-mula waktunya dihitung dari membuka halaman dan layar diperiksa dengan jeda sampai satu detik, sehingga di mesin CI yang lambat hanya 3 dari 10 percobaan yang masuk batas. Setelah mengikuti definisi di laporan dan layar diperiksa setiap frame, batas 3 detiknya tetap sama.

M3 diukur di aplikasi lokal. Di versi online belum diukur, karena database online hanya berisi 134 hari data demo.

## Tes otomatis

| Tes | Hasil |
|---|---|
| Tes unit | 186 dari 186 |
| Tes integrasi dengan PostgreSQL | 160 dari 160, termasuk 18 jawaban API aplikasi Java |
| Tes layar | 150 dari 150 |
| Lint, pemeriksaan tipe, dan build | Lulus |

## Pencarian cacat secara acak

Dijalankan pada Milestone 10, di luar tes tetap.

| Cara | Jumlah | Temuan |
|---|---|---|
| Kiriman ngawur ke semua rute API | 2.149 kiriman, empat putaran | D-07. Setelah diperbaiki tidak ada lagi |
| Simpan, koreksi, hapus, dan ganti harga secara acak, lalu dibandingkan dengan model hitungan terpisah | 898 simpanan, sekitar 2.900 hasil | Tidak ada selisih. Versi ringkasnya menjadi tes tetap (`simulasi.test.ts`) |
| Pemakaian Catat Harian secara acak di layar, lalu dicocokkan dengan database | 768 langkah, 205 pencocokan | Tidak ada setelah perbaikan |
| Nama panjang dan angka besar pada lebar 320 sampai 1280 piksel | 9 halaman, 5 lebar | D-06 |

## Perbandingan dengan aplikasi Java

Semua halaman dibandingkan pada 390 dan 1280 piksel dengan mencocokkan posisi, ukuran, warna, dan teks setiap elemen, sekitar 220 ribu nilai. Yang berbeda hanya butir di PRD bagian 3 dan yang tercatat di `docs/progress.md`.

## Keamanan

| Yang diperiksa | Hasil |
|---|---|
| Rute API tanpa sesi: semua yang terdaftar di aplikasi lokal, dan yang sudah terpasang di versi online | Ditolak dengan 401 |
| Pendaftaran dan rute akun bawaan pustaka, online | Ditolak |
| Permintaan dari situs lain, online | Ditolak dengan 403 |
| Rahasia di berkas yang dikirim ke peramban | Tidak ada, diperiksa dengan nilai umpan saat build dan di versi online |
| Rahasia di riwayat git | Tidak ditemukan, dicari dengan pola alamat database, token, dan kunci |
| Pesan kesalahan server | Tidak memuat rincian database |
| Pustaka dengan celah yang diketahui | Satu, tingkat sedang: `esbuild` lama yang dibawa `drizzle-kit`. Hanya alat pembuat migrasi, tidak ikut berjalan di versi online |

## Cacat yang ditemukan dan diperbaiki

| Nomor | Masalah | Status |
|---|---|---|
| D-01 | "Buang isian" malah menyimpan isian yang dibuang | Ditutup |
| D-02 | Halaman berhenti memuat bila pindah tanggal selagi menyimpan | Ditutup |
| D-03 | Layar berganti ke hari baru yang kosong saat menyimpan lewat tengah malam | Ditutup |
| D-04 | Tanggal setelah catatan terakhir bertuliskan "Belum dicatat", seharusnya "Belum ada catatan" | Ditutup |
| D-05 | Pengeluaran lain tanpa keterangan diterima, padahal laporan mewajibkannya | Ditutup |
| D-06 | Grafik keluar dari kartunya di ponsel selebar 360 piksel | Ditutup |
| D-07 | Teks berisi karakter kosong membuat server menjawab 500 | Ditutup |

Setiap perbaikan dijaga tes otomatis. Tidak ada yang mengubah rumus laba.

### Rincian D-01 dan D-02

- **Gejala:** satu tes layar gagal sesekali di CI. Setelah menekan "Buang isian", formulir tanggal berikutnya tidak muncul.
- **Penyebab:** dialog penjaga berada di dalam formulir catatan, dan React meneruskan `submit` dari dialog ke formulir induknya. Akibatnya isian yang mau dibuang ikut tersimpan. Bila jawaban simpan datang setelah halaman pindah tanggal, halaman baru berhenti memuat.
- **Dampak:** catatan yang tidak diinginkan bisa tersimpan, dan koreksi yang dibatalkan bisa menimpa catatan lama. Ada sejak Milestone 6. Database online diperiksa dan tidak terdampak.
- **Mengapa lolos:** tesnya hanya memeriksa bahwa formulir baru kosong, tidak memeriksa bahwa tidak ada yang tersimpan.
- **Perbaikan:** modal tidak lagi meneruskan `submit`, penjaganya dipindah ke luar formulir, dan jawaban untuk alamat lama diabaikan.
- **Bukti:** sebelum diperbaiki, 441 dari 441 percobaan tersimpan. Sesudahnya 0 dari 217. Tiga tes baru menjaga supaya tidak terulang.

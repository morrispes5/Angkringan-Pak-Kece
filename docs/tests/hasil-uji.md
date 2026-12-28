# Hasil uji

Pengujian menyeluruh Milestone 9, dijalankan 28 Desember 2026.

| Hal | Keterangan |
|---|---|
| Kode yang diuji | Commit `ef06d10` pada PR Milestone 9 |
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
| U-13 | Rekap 365 hari dibuka sepuluh kali | Paling lama 2,0 detik di ponsel dan 1,6 detik di desktop | Lulus |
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

Waktu M3 dalam milidetik, dari membuka halaman sampai angka setahun tampil:

- Ponsel: 1949, 1454, 1999, 1793, 1927, 1922, 2003, 1858, 1733, 1673
- Desktop: 1140, 1005, 1103, 1088, 1040, 1069, 1602, 1027, 1045, 1066

M3 diukur di aplikasi lokal. Di versi online belum diukur, karena database online hanya berisi 134 hari data demo.

## Tes otomatis

| Tes | Hasil |
|---|---|
| Tes unit | 186 dari 186 |
| Tes integrasi dengan PostgreSQL | 156 dari 156, termasuk 18 jawaban API aplikasi Java |
| Tes layar | 144 dari 144 |
| Lint, pemeriksaan tipe, dan build | Lulus |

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

### "Buang isian" malah menyimpan

- **Gejala:** satu tes layar gagal sesekali di CI. Setelah menekan "Buang isian", formulir tanggal berikutnya tidak muncul.
- **Penyebab:** dialog penjaga berada di dalam formulir catatan, dan React meneruskan `submit` dari dialog ke formulir induknya. Akibatnya isian yang mau dibuang ikut tersimpan. Bila jawaban simpan datang setelah halaman pindah tanggal, halaman baru berhenti memuat.
- **Dampak:** catatan yang tidak diinginkan bisa tersimpan, dan koreksi yang dibatalkan bisa menimpa catatan lama. Ada sejak Milestone 6. Database online diperiksa dan tidak terdampak.
- **Mengapa lolos:** tesnya hanya memeriksa bahwa formulir baru kosong, tidak memeriksa bahwa tidak ada yang tersimpan.
- **Perbaikan:** modal tidak lagi meneruskan `submit`, penjaganya dipindah ke luar formulir, dan jawaban untuk alamat lama diabaikan.
- **Bukti:** sebelum diperbaiki, 441 dari 441 percobaan tersimpan. Sesudahnya 0 dari 217. Tiga tes baru menjaga supaya tidak terulang.

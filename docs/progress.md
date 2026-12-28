# Progres

Terakhir diperbarui: 28 Desember 2026.

| Milestone | Status |
|---|---|
| 1. Fondasi dan kerangka | Selesai, PR #2 digabung 28 Desember 2026 |
| 2. Rumus dan tanggal | Selesai dikerjakan, menunggu PR digabung |
| 3. Database dan layanan | Belum dimulai |
| 4. Akun, cabang, dan versi online pertama | Belum dimulai |
| 5. Data menu | Belum dimulai |
| 6. Catat Harian | Belum dimulai |
| 7. Beranda, rekap, dan CSV | Belum dimulai |
| 8. Analisis dan Tutorial | Belum dimulai |
| 9. Uji menyeluruh | Belum dimulai |
| 10. Uji pengelola, rilis, dan bahan laporan | Belum dimulai |

## Hasil tes terakhir

Dijalankan 28 Desember 2026 di Claude Code cloud (Node 22.24.0, PostgreSQL 16).

| Pemeriksaan | Hasil |
|---|---|
| `pnpm lint`, `pnpm typecheck`, `pnpm build` | Lulus |
| `pnpm test` | 156 dari 156 lulus |
| `pnpm driver:rumus` | 14 angka contoh PRD bagian 6 cocok |
| `pnpm test:integration` | 2 dari 2 lulus |
| `pnpm test:e2e` | 44 dari 44 lulus (22 kasus pada 390 dan 1280 piksel) |
| Rumus dibanding `referensi/pembanding/` | 840 nilai dari 134 hari jualan sama semua |
| Tes tanggal dan periode pada zona UTC, Los Angeles, dan Kiritimati | 52 dari 52 lulus di setiap zona |

Pembanding dijalankan dengan skrip sementara. Tes pembanding yang menetap di repo dibuat pada Milestone 3, karena di sana hasilnya datang dari database.

Contoh 28.000 dan 26.000, sepuluh nilai U-11, U-16, U-09, U-10, dan penolakan U-03 baru diuji pada tingkat rumus dan skema. U-01 sampai U-21 lewat aplikasi belum dijalankan karena layarnya belum ada.

Cara membandingkan layar dengan acuan: berkas `static/` di `referensi/` dibuka di Playwright dengan jawaban API tiruan dari `referensi/pembanding/`, jam dan huruf yang sama, lalu posisi dan gaya setiap elemen dicocokkan dengan versi React pada `data-tema="acuan"`. Cara ini lebih teliti daripada membandingkan gambar, karena tangkapan layar di `referensi/layar/` memakai huruf cadangan (mirip Inter), bukan Plus Jakarta Sans seperti yang tertulis di `app.css`. Milestone 2 tidak mengubah layar.

## Keputusan pada Milestone 2

- **`uangQris` dan `uangTunai` pada ringkasan bernilai `null` bila tidak ada satu hari pun yang terisi.** `uangMasuk` tetap angka. Ada dua kolom baru: `selisihKas` dan `hariBelumDiperiksa`.
- **Pesan kesalahan sama dengan acuan.** Kolom yang salah bentuk menghasilkan "Validasi gagal" ditambah pesan per kolom. Pelanggaran aturan, misalnya harga jual di bawah harga beli, memakai pesannya sendiri.
- **Tanggal dibatasi tahun 2000 sampai 2100.** Nomor transaksi hanya memuat dua angka tahun, jadi 1926 dan 2026 akan bentrok.
- **Keterangan pengeluaran yang kosong menjadi "Pengeluaran lain"**, sama dengan acuan. Baris dengan nominal 0 ditolak, supaya keterangan yang sudah diketik tidak hilang diam-diam.
- **QRIS dan tunai wajib dikirim formulir**, boleh `null`. Kolom yang tidak dikirim ditolak supaya nilai lama tidak terhapus tanpa sengaja.
- **Pustaka tambahan:** `tsx`, untuk menjalankan skrip TypeScript di `scripts/`.

## Keputusan pada Milestone 1

- **TypeScript 6.0.3, bukan 7.** `typescript-eslint` 8.77 baru mendukung sampai di bawah 6.1.
- **`app.css` acuan dipindah utuh** dengan nama kelas yang sama, dan semua warnanya diganti variabel `tema.css`. Tailwind dan komponen bergaya shadcn/ui memakai variabel yang sama.
- **Warna yang tidak ada di tabel PRD bagian 7** (teks, garis, tabel, bayangan) dipilihkan padanannya untuk palet baru. Teks redupnya sedikit lebih gelap daripada acuan supaya lebih mudah dibaca. Palet acuan memakai nilai aslinya.
- **Ikon** memakai gambar dari `icons.js` acuan yang dibungkus Lucide. Ikon yang tidak ada di acuan diambil dari Lucide.
- **Header di ponsel** tidak lagi melar pada halaman yang isinya pendek. Pada acuan tingginya bisa menjadi 205 piksel, normalnya 67. Disetujui pemilik repo dan dicatat di PRD bagian 3.
- **Target sentuh 44 piksel** dipenuhi dengan memperluas daerah sentuh. Ukuran tombol yang terlihat tetap seperti acuan.
- **Pustaka tambahan:** `react-router` (rute dan nanti konfirmasi pindah halaman), `radix-ui` (modal yang ramah papan ketik), `class-variance-authority`, `clsx`, `tailwind-merge` (dipakai komponen shadcn/ui), `@hono/node-server` (menjalankan API di `pnpm dev`), `jsdom` dan `@testing-library` (tes komponen).
- **`/komponen`** berisi contoh komponen dasar. Hanya ada saat `pnpm dev`.

## Tertunda

- Nama admin dan cabang di kerangka masih data demo dari `src/lib/data-sementara.ts`. Diganti pada Milestone 4 bersama formulir masuk dan penghapusan sesi pada tombol Keluar.
- `/api/sehat` terbuka tanpa sesi. Isinya hanya `{ "status": "sehat" }`. Perlu diputuskan pada Milestone 4 karena AGENTS.md meminta semua rute selain masuk memeriksa sesi.

## Langkah berikutnya

Milestone 3 setelah PR Milestone 2 digabung: skema Drizzle, migrasi, data demo, repositori, layanan, dan tes pembanding. Yang perlu diingat:

- Server memanggil `skemaCatatan(hariIni())`, lalu memeriksa sendiri hal yang memerlukan database: menu ada, harga lama, dan `diubahPada`.
- Layanan rekap mengisi `dari` dan `sampai` yang kosong, lalu menolak tanggal akhir sebelum tanggal awal dan rentang di atas 10 tahun, seperti `RekapService` acuan.

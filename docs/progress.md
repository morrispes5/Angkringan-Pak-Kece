# Progres

Terakhir diperbarui: 28 Desember 2026.

| Milestone | Status |
|---|---|
| 1. Fondasi dan kerangka | Selesai, PR #2 digabung 28 Desember 2026 |
| 2. Rumus dan tanggal | Selesai, PR #3 digabung 28 Desember 2026 |
| 3. Database dan layanan | Selesai dikerjakan, menunggu PR digabung |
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
| `pnpm test:integration` | 68 dari 68 lulus |
| `pnpm test:e2e` | 44 dari 44 lulus (22 kasus pada 390 dan 1280 piksel) |
| 18 berkas `tests/pembanding/` (jawaban API aplikasi Java) | Semua cocok |
| Data demo dibanding tabel PRD bagian 8 | 134 hari jualan, 19 libur, untung bersih 12.882.500 |

Tes integrasi menghapus isi database uji lalu menjalankan semua migrasi dari awal. Kegagalan di tengah penyimpanan diuji dengan pemicu database yang sengaja gagal saat menulis tabel terakhir. Simpanan bersamaan diuji dengan lima simpanan sekaligus.

U-04 sampai U-10, U-15, U-16, U-18, U-19, dan U-21 baru diuji pada tingkat layanan. U-01 sampai U-21 lewat aplikasi belum dijalankan karena layarnya belum ada.

Cara membandingkan layar dengan acuan: berkas `static/` di `referensi/` dibuka di Playwright dengan jawaban API tiruan dari `referensi/pembanding/`, jam dan huruf yang sama, lalu posisi dan gaya setiap elemen dicocokkan dengan versi React pada `data-tema="acuan"`. Cara ini lebih teliti daripada membandingkan gambar, karena tangkapan layar di `referensi/layar/` memakai huruf cadangan (mirip Inter), bukan Plus Jakarta Sans seperti yang tertulis di `app.css`. Milestone 2 dan 3 tidak mengubah layar.

## Keputusan pada Milestone 3

- **Rincian penjualan ditulis untuk semua menu yang dibawa**, termasuk yang laku 0, supaya harga jualnya tidak hilang saat dikoreksi.
- **Kolom `total` dan `subtotal` dari acuan tidak dipakai**, sesuai tabel di PRD bagian 8. Nilainya selalu dihitung dari porsi dan harga.
- **Kiriman ulang** dikenali dari isi yang sama persis: bawa, sisa, upah, pengeluaran lain beserta urutannya, QRIS, dan tunai. Pencatat tidak ikut dibandingkan.
- **Koreksi atas catatan yang sudah dihapus perangkat lain ditolak** dengan status 409, sama seperti catatan yang sudah diubah.
- **Kolom `id_autentikasi` di tabel `admin` belum ada.** Dibuat pada Milestone 4 bersama tabel Better Auth yang dirujuknya.
- **`collate "C"`** dipakai saat mengurutkan nama dan kode supaya urutannya sama di PostgreSQL lokal dan Neon.
- **Skrip data demo** menolak bila `IZINKAN_DATA_DEMO` bukan `ya`, atau bila sudah ada cabang, menu, atau catatan dan `--reset` tidak ditulis.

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

Milestone 4 setelah PR Milestone 3 digabung: Better Auth, halaman masuk, Admin, Cabang, dan versi online pertama. Yang perlu diingat:

- Layanan melempar `GalatLayanan` dengan status dan pesan. `server/app.ts` perlu mengubahnya menjadi jawaban `{ pesan }`, dan pelanggaran kunci dari PostgreSQL menjadi status 409.
- Pesan kesalahan Drizzle memuat isi kueri dan nilainya. Jangan dicatat mentah di log produksi.
- Pemilik repo menyiapkan akun Neon dan Vercel. Nama variabelnya ada di PRD bagian 11.

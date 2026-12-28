# Progres

Terakhir diperbarui: 28 Desember 2026.

| Milestone | Status |
|---|---|
| 1. Fondasi dan kerangka | Selesai dikerjakan, menunggu PR digabung |
| 2. Rumus dan tanggal | Belum dimulai |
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
| `pnpm test` | 36 dari 36 lulus |
| `pnpm test:integration` | 2 dari 2 lulus |
| `pnpm test:e2e` | 42 dari 42 lulus (21 kasus pada 390 dan 1280 piksel) |
| Clone baru, `pnpm install` lalu `pnpm dev` | Halaman dan `/api/sehat` terbuka |
| Kerangka dibanding acuan pada 390 dan 1280 piksel | Posisi, ukuran, gaya, dan teks sama |

Cara membandingkan dengan acuan: berkas `static/` di `referensi/` dibuka di Playwright dengan jawaban API tiruan dari `referensi/pembanding/`, jam dan huruf yang sama, lalu posisi dan gaya setiap elemen dicocokkan dengan versi React pada `data-tema="acuan"`. Cara ini lebih teliti daripada membandingkan gambar, karena tangkapan layar di `referensi/layar/` memakai huruf cadangan (mirip Inter), bukan Plus Jakarta Sans seperti yang tertulis di `app.css`.

U-01 sampai U-21 belum dijalankan karena fungsinya belum ada.

## Keputusan pada Milestone 1

- **TypeScript 6.0.3, bukan 7.** `typescript-eslint` 8.77 baru mendukung sampai di bawah 6.1.
- **`app.css` acuan dipindah utuh** dengan nama kelas yang sama, dan semua warnanya diganti variabel `tema.css`. Tailwind dan komponen bergaya shadcn/ui memakai variabel yang sama.
- **Warna yang tidak ada di tabel PRD bagian 7** (teks, garis, tabel, bayangan) dipilihkan padanannya untuk palet baru. Teks redupnya sedikit lebih gelap daripada acuan supaya lebih mudah dibaca. Palet acuan memakai nilai aslinya.
- **Ikon** memakai gambar dari `icons.js` acuan yang dibungkus Lucide. Ikon yang tidak ada di acuan diambil dari Lucide.
- **Target sentuh 44 piksel** dipenuhi dengan memperluas daerah sentuh. Ukuran tombol yang terlihat tetap seperti acuan.
- **Pustaka tambahan:** `react-router` (rute dan nanti konfirmasi pindah halaman), `radix-ui` (modal yang ramah papan ketik), `class-variance-authority`, `clsx`, `tailwind-merge` (dipakai komponen shadcn/ui), `@hono/node-server` (menjalankan API di `pnpm dev`), `jsdom` dan `@testing-library` (tes komponen).
- **`/komponen`** berisi contoh komponen dasar. Hanya ada saat `pnpm dev`.

## Tertunda

- Header di ponsel melar pada halaman yang isinya pendek, misalnya Kategori (205 piksel, normalnya 67). Aplikasi acuan juga begitu (`referensi/layar/hp-kategori.jpg`) dan tidak tercantum di PRD bagian 3, jadi untuk sekarang ditiru. Menunggu keputusan pemilik repo.
- Nama admin dan cabang di kerangka masih data demo dari `src/lib/data-sementara.ts`. Diganti pada Milestone 4 bersama formulir masuk dan penghapusan sesi pada tombol Keluar.
- `/api/sehat` terbuka tanpa sesi. Isinya hanya `{ "status": "sehat" }`. Perlu diputuskan pada Milestone 4 karena AGENTS.md meminta semua rute selain masuk memeriksa sesi.

## Langkah berikutnya

Milestone 2 setelah PR Milestone 1 digabung: rumus, tanggal, pembulatan, dan skema Zod. `shared/domain/tanggal.ts` sudah berisi `hariIni()`, `tanggalHari()`, dan `salam()`.

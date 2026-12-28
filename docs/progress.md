# Progres

Terakhir diperbarui: 28 Desember 2026.

| Milestone | Status |
|---|---|
| 1. Fondasi dan kerangka | Selesai, PR #2 digabung 28 Desember 2026 |
| 2. Rumus dan tanggal | Selesai, PR #3 digabung 28 Desember 2026 |
| 3. Database dan layanan | Selesai, PR #4 digabung 28 Desember 2026 |
| 4. Akun, cabang, dan versi online pertama | Selesai, PR #5 digabung 28 Desember 2026. Satu pemeriksaan tersisa, lihat "Tertunda" |
| 5. Data menu | Selesai, PR #6 digabung 28 Desember 2026 |
| 6. Catat Harian | Selesai dikerjakan, menunggu PR digabung |
| 7. Beranda, rekap, dan CSV | Belum dimulai |
| 8. Analisis dan Tutorial | Belum dimulai |
| 9. Uji menyeluruh | Belum dimulai |
| 10. Uji pengelola, rilis, dan bahan laporan | Belum dimulai |

## Hasil tes terakhir

Dijalankan 28 Desember 2026 di Claude Code cloud (Node 22.24.0, PostgreSQL 16).

| Pemeriksaan | Hasil |
|---|---|
| `pnpm lint`, `pnpm typecheck`, `pnpm build` | Lulus |
| `pnpm test` | 175 dari 175 lulus |
| `pnpm driver:rumus` | 14 angka contoh PRD bagian 6 cocok |
| `pnpm test:integration` | 130 dari 130 lulus, termasuk 18 berkas pembanding aplikasi Java |
| `pnpm test:e2e` | 106 dari 106 lulus (53 kasus pada 390 dan 1280 piksel) |
| Halaman Masuk, Catat Harian, Menu, Kategori, Cabang, dan Admin dibanding acuan | Sama, kecuali perbedaan yang tertulis di PRD bagian 3 |

Versi online di https://angkringan-pak-kece.vercel.app diperiksa pada commit Milestone 4:

| Pemeriksaan | Hasil |
|---|---|
| Halaman pada 390 dan 1280 piksel | Terbuka tanpa kesalahan JavaScript |
| Database Neon | 17 tabel, 134 hari data demo, untung bersih 12.882.500, dua akun |
| API tanpa sesi, pendaftaran, dan permintaan dari situs lain | Ditolak |
| Masuk dengan akun yang tidak ada | Ditolak dengan pesan yang benar |
| Masuk dengan akun demo | **Belum dicoba** |

| Kasus uji | Hasil lewat aplikasi lokal, 390 dan 1280 piksel |
|---|---|
| U-01, U-02 | Lulus |
| U-03 sampai U-08 | Lulus |
| U-14 | Lulus, diulang setelah rute `/api/harian` ada |
| U-15 | Lulus. Lima tanggal, masing-masing satu catatan utuh |
| U-16 | Lulus |
| U-19, U-20 | Lulus |

U-09, U-10, U-18, dan U-21 baru diuji pada tingkat layanan. U-12, U-13, dan U-17 belum dijalankan. Pencatatan resmi di `docs/tests/hasil-uji.md` dilakukan pada Milestone 9.

Cara membandingkan layar dengan acuan: berkas `static/` di `referensi/` dibuka di Playwright dengan jawaban API tiruan dari `referensi/pembanding/`, jam dan huruf yang sama, lalu posisi dan gaya setiap elemen dicocokkan dengan versi React pada `data-tema="acuan"`. Cara ini lebih teliti daripada membandingkan gambar, karena tangkapan layar di `referensi/layar/` memakai huruf cadangan (mirip Inter), bukan Plus Jakarta Sans seperti yang tertulis di `app.css`.

## Keputusan pada Milestone 6

- **Rincian hasil** (omzet, setor, untung barang, pengeluaran, untung bersih) ditaruh di kartu sendiri tepat di atas bilah simpan. Bilahnya sendiri tetap sama dengan acuan supaya tidak menutupi formulir di ponsel.
- **Baris pengeluaran pertama** menempati susunan yang sama dengan acuan. Baris berikutnya muncul lewat tombol "Tambah pengeluaran". Baris yang kosong sama sekali tidak dikirim.
- **Sisa kosong:** tombol Simpan tetap bisa ditekan, lalu kotak yang kurang ditandai dan dipilih. Selama belum lengkap, menu itu tidak ikut dihitung dan bilahnya bertuliskan "Sisa belum lengkap".
- **Tombol kurang pada kotak Sisa yang kosong menulis 0**, sebagai cara cepat menandai habis.
- **Pada catatan lama, menu yang baru ditambahkan** tetap ditanya sisanya. Angka 0 yang tampil di sana bukan isian pengguna.
- **Bagian cek uang selalu terbuka**, sama seperti tampilan acuan.
- **Kotak angka memakai `type="text"` dengan papan ketik angka**, bukan `type="number"` seperti acuan, karena roda tetikus bisa mengubah nilainya tanpa sengaja.
- **"Coba lagi"** muncul bila jawaban server tidak sampai, server sedang bermasalah, atau belum menjawab dalam 35 detik.
- **Mengganti cabang dan keluar** juga ditanya dulu bila ada isian yang belum disimpan.
- **Cabang aktif diingat per tab.** Di acuan, mengganti cabang di satu tab membuat tab lain menyimpan ke cabang yang salah.

## Keputusan pada Milestone 5

- **Kode menu otomatis** melanjutkan nomor terbesar dari kode berbentuk `MN-` dan angka. Kode buatan sendiri seperti `ES-001` tidak ikut dihitung.
- **Penulisan kategori pada menu** selalu disamakan dengan yang tersimpan, walau dikirim dengan huruf besar yang berbeda.
- **Mengubah huruf besar dan kecil** pada nama menu atau kategori yang sama tetap boleh.

## Keputusan pada Milestone 4

- **Hanya dua rute Better Auth yang dibuka:** `sign-in/username` dan `sign-out`. Pendaftaran, ganti kata sandi, cek username, dan rute bawaan lain tidak bisa dipanggil dari luar. Data akun yang sedang masuk dibaca lewat `GET /api/saya`.
- **`/api/sehat` ikut memerlukan sesi**, sesuai aturan AGENTS.md. Tanpa sesi jawabannya 401, dan itu sudah membuktikan bahwa fungsinya hidup.
- **Sesi diperpanjang paling sering sekali sehari.** Pengguna yang membuka aplikasi minimal sekali dalam 90 hari tidak perlu masuk lagi.
- **Percobaan masuk dibatasi lima kali per menit** untuk setiap alamat IP, dihitung di database.
- **Permintaan yang mengubah data ditolak bila datang dari situs lain.** Better Auth hanya memeriksanya saat sudah ada cookie, jadi ditambah pemeriksaan sendiri untuk semua rute.
- **Akun ditulis langsung ke tabel Better Auth** di dalam transaksi yang sama dengan tabel `admin`, supaya tidak pernah ada setengah akun. Kata sandinya di-hash dengan fungsi milik Better Auth.
- **`BETTER_AUTH_SECRET` tidak perlu diisi di GitHub Actions**, berbeda dari PRD bagian 11, karena pembuatan akun demo tidak memakainya.
- **Setelah masuk, halaman yang tadinya dituju langsung dibuka**, sama seperti acuan yang tetap di halaman yang sama.
- **Pustaka tambahan:** `@vercel/functions`, untuk menutup sambungan database sebelum fungsi dibekukan.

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

- **Masuk dengan akun demo di versi online.** Kata sandinya hanya diketahui pemilik repo, jadi perlu dicoba olehnya: masuk sebagai `admin`, tutup peramban, lalu buka lagi. Di aplikasi lokal dan CI hal ini sudah lulus.

## Langkah berikutnya

Milestone 7 setelah PR Milestone 6 digabung: Beranda, Rekap, dan CSV. Yang perlu diingat:

- Layanannya sudah ada di `server/layanan/rekap.ts`. Yang kurang adalah rute, CSV, dan layarnya.
- `useData` sudah mengabaikan jawaban lama, jadi mengganti periode dengan cepat aman.
- Label periode memakai tanda pisah panjang. Di CSV harus diganti tanda hubung biasa.

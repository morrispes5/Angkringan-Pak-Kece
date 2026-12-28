# Aturan kerja agent: Angkringan Pak Kece

Berlaku untuk seluruh repo. Spesifikasi lengkap ada di [PRD.md](PRD.md). Baca PRD sebelum mengubah kode.

## Tujuan

Membangun aplikasi web pencatatan harian Angkringan Pak Kece dari Milestone 1 sampai Milestone 10 di PRD, dengan fitur, alur, teks, dan hasil hitungan yang sama dengan aplikasi acuan di folder `referensi/`. Tenggat UAS 8 Januari 2027 pukul 23.59 WIB, target internal 7 Januari.

Kalau ada perbedaan, urutan yang berlaku: permintaan terbaru pemilik repo, PRD.md, lalu `referensi/`. Perbedaan yang memang disengaja tercantum di PRD bagian 3. Di luar daftar itu, ikuti acuan. Jangan menambah fitur sendiri.

## Memulai sesi

1. Baca `docs/progress.md` untuk mengetahui milestone yang aktif. Kalau belum ada, mulai dari Milestone 1.
2. Ambil acuan bila folder `referensi/` belum ada:

   ```bash
   git fetch --depth 1 origin referensi && git archive FETCH_HEAD | tar -x
   ```

   Baca `referensi/BACA-DULU.md`. Folder ini ada di `.gitignore` dan tidak boleh ikut ter-commit. Kalau branch `referensi` tidak ditemukan, berhenti dan beri tahu pemilik repo. Jangan menebak tampilan atau aturan aplikasi acuan.
3. Untuk layar yang dikerjakan, buka berkas `views/` dan tangkapan layarnya sebelum menulis komponen.

## Cara mengerjakan

- Kerjakan satu milestone sampai syarat selesainya terpenuhi, lalu buat satu PR. Jangan melompati urutan. Pakai branch sesi yang tersedia dan jangan push langsung ke `main`.
- Jangan mulai milestone berikutnya sebelum PR sebelumnya digabung, kecuali pemilik repo meminta lanjut.
- Kalau ada pilihan kecil yang mudah diubah, putuskan sendiri dan catat. Tanyakan hanya bila pilihannya mengubah rumus, data, biaya, atau cakupan.
- Kalau terhalang akun atau rahasia yang belum tersedia, sebutkan nama variabel dan tempat mengisinya, lalu lanjutkan bagian yang tidak bergantung padanya.
- API pustaka berubah cepat. Periksa dokumentasi resmi versi yang terpasang untuk Better Auth, Drizzle, dan Vercel sebelum memakainya.

## Stack

React, Vite, TypeScript strict, Tailwind CSS, shadcn/ui, Lucide React, Recharts, Vercel Functions (Node.js), Hono, Better Auth, Zod, Drizzle ORM dengan driver `pg`, Neon PostgreSQL, Vitest, Playwright, dan pnpm. Tanyakan dulu sebelum mengganti salah satunya. Pustaka kecil pendukung boleh ditambah bila alasannya ditulis di PR.

## Aturan yang tidak boleh dilanggar

- Untung bersih = omzet − setoran − upah − pengeluaran lain. Uang QRIS dan tunai tidak pernah masuk ke rumus laba.
- Server menghitung ulang semua nilai. Angka dari browser hanya pratinjau.
- Uang berupa bilangan bulat rupiah. Tanggal usaha memakai zona Asia/Jakarta, bukan zona server.
- QRIS atau tunai yang kosong disimpan sebagai `null`, berbeda dari 0.
- Harga pada catatan lama tidak berubah saat harga menu diubah.
- Satu cabang punya paling banyak satu catatan per tanggal. Penyimpanan berhasil seluruhnya atau batal seluruhnya.
- Setiap rute `/api/*` selain masuk memeriksa sesi. Tidak ada pendaftaran publik.
- Tidak ada rahasia di kode, log, tangkapan layar, PR, atau variabel `VITE_*`. Sebut namanya saja.
- Data demo hanya untuk database demo. Skrip isi data dan reset harus menolak berjalan di database lain.

## Pemeriksaan sebelum PR

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

Tambahkan `pnpm test:integration` bila menyentuh API atau database, dan `pnpm test:e2e` bila menyentuh alur layar. Setelah gagal, jalankan ulang yang gagal saja sampai lulus, lalu jalankan semuanya sekali sebelum PR.

Untuk layar, ambil tangkapan pada lebar 390 dan 1280 piksel, lalu bandingkan dengan `referensi/layar/`. Susunan, teks, dan urutannya harus sama. Warna mengikuti PRD bagian 7.

Jangan menghapus atau melemahkan tes supaya lulus. Jangan menulis "lulus" untuk tes yang tidak dijalankan.

## Catatan yang wajib diperbarui

Cukup dua berkas, diperbarui sekali per PR:

- `docs/progress.md`: status tiap milestone, hasil tes terakhir, hal yang tertunda, dan langkah berikutnya.
- `docs/ai-log.md`: satu baris per sesi berisi tanggal, alat, tugas, hasil yang dipakai, dan pemeriksaan manusia. Tulis "menunggu" bila belum diperiksa. Log ini diperlukan untuk komponen dokumentasi AI pada UAS.

Hasil U-01 sampai U-21 dicatat di `docs/tests/hasil-uji.md`. Jangan mengarang hasil uji, wawancara, persetujuan pemilik, atau kontribusi anggota. U-12 hanya boleh diisi dari pengujian dengan pengelola sungguhan.

## Laporan akhir sesi

Tutup sesi dengan ringkasan berbahasa Indonesia: milestone yang selesai, tes yang benar-benar dijalankan beserta hasilnya, tautan PR, hal yang perlu dilakukan pemilik repo, dan langkah berikutnya. Jelaskan dari gambaran sederhana dulu, baru bagian teknisnya.

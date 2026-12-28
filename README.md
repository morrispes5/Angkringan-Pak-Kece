# Angkringan Pak Kece

Aplikasi web untuk mencatat jualan harian Angkringan Pak Kece: berapa yang dibawa, berapa sisanya, dan berapa untung bersihnya per hari, minggu, bulan, dan tahun. Dibuat untuk UAS Rekayasa Perangkat Lunak KP146.

- Spesifikasi lengkap: [PRD.md](PRD.md)
- Cara memakai: [docs/panduan-pengguna.md](docs/panduan-pengguna.md)
- Status pengerjaan: [docs/progress.md](docs/progress.md)
- Hasil uji: [docs/tests/hasil-uji.md](docs/tests/hasil-uji.md) dan [tangkapan layar](docs/bukti/README.md)
- Catatan untuk laporan UAS: [docs/untuk-laporan.md](docs/untuk-laporan.md)
- Aturan kerja agent AI: [AGENTS.md](AGENTS.md)

## Menjalankan di komputer sendiri

Yang dibutuhkan: Node.js 22 (minimal 22.22), pnpm, dan PostgreSQL 16 atau lebih baru. Bila pnpm belum ada, pasang dengan `npm install -g pnpm@10.28.0`.

**1. Pasang pustaka.**

```bash
pnpm install
```

**2. Nyalakan PostgreSQL dan buat databasenya.** Di Windows atau Mac dengan Docker, jalankan tiga perintah ini:

```bash
docker run -d --name angkringan -p 5432:5432 -e POSTGRES_USER=angkringan -e POSTGRES_PASSWORD=angkringan -e POSTGRES_DB=angkringan postgres:16
```

```bash
docker exec angkringan createdb -U angkringan angkringan_uji
```

```bash
docker exec angkringan createdb -U angkringan angkringan_layar_uji
```

Di Linux dan Claude Code cloud cukup satu:

```bash
pnpm db:lokal
```

**3. Isi pengaturan.** Salin `.env.example` menjadi `.env.local`. Isi `BETTER_AUTH_SECRET` dan `SANDI_AKUN_DEMO`, lalu hapus tanda pagar di depan `IZINKAN_DATA_DEMO=ya`.

**4. Buat tabel dan isi data demo.**

```bash
pnpm db:migrasi
```

```bash
pnpm db:data-demo
```

**5. Jalankan aplikasinya.**

```bash
pnpm dev
```

Buka http://localhost:5173 dan masuk sebagai `admin` dengan kata sandi yang tadi ditulis di `SANDI_AKUN_DEMO`. Satu perintah itu menjalankan halaman dan API sekaligus.

`pnpm db:data-demo --reset` menghapus semua isi database itu, lalu mengisinya lagi dari awal. Untuk memulai tanpa data demo, lewati `pnpm db:data-demo` dan buat akun pertama dengan `pnpm db:akun-pertama admin "Nama Lengkap"`. Kata sandinya diambil dari `SANDI_AKUN_PERTAMA` di `.env.local`.

Cara memasang versi online ada di [docs/panduan-deploy.md](docs/panduan-deploy.md).

## Perintah

| Perintah | Kegunaan |
|---|---|
| `pnpm dev` | Menjalankan aplikasi untuk pengembangan |
| `pnpm build` | Membuat berkas siap rilis di `dist/` |
| `pnpm lint` | Memeriksa gaya dan kesalahan umum kode |
| `pnpm typecheck` | Memeriksa tipe TypeScript |
| `pnpm test` | Tes unit |
| `pnpm driver:rumus` | Mencetak contoh hitungan 28.000 dan 26.000 dari PRD bagian 6 |
| `pnpm test:integration` | Tes yang memakai PostgreSQL |
| `pnpm test:e2e` | Tes lewat browser pada lebar 390 dan 1280 piksel |
| `pnpm db:lokal` | Menyiapkan database lokal di Linux |
| `pnpm db:migrasi` | Membuat atau memperbarui tabel di database pada `DATABASE_URL` |
| `pnpm db:data-demo` | Mengisi data demo, 134 hari jualan. Hanya untuk database demo |
| `pnpm db:akun-pertama` | Membuat akun pertama di database yang belum punya akun |
| `pnpm db:buat-migrasi` | Membuat berkas migrasi setelah `server/db/skema.ts` diubah |

Tes e2e memerlukan browser sekali pasang: `pnpm exec playwright install chromium`.

Tes integrasi dan e2e **menghapus isi** database `angkringan_uji` dan `angkringan_layar_uji`. Untuk memakai database lain, isi `DATABASE_URL_UJI` atau `DATABASE_URL_LAYAR`. Nama databasenya harus berakhiran `_uji`.

## Susunan folder

```text
api/index.ts        pintu masuk satu fungsi Vercel
server/rute/        rute HTTP, masuk, dan pemeriksaan sesi
server/db/          skema tabel, migrasi, dan sambungan database
server/repositori/  kueri ke database
server/layanan/     aturan simpan, rekap, beranda, analisis, cabang, dan akun
drizzle/            berkas migrasi SQL
shared/domain/      rumus, pembulatan, tanggal, dan periode, dipakai browser dan server
shared/kontrak/     aturan isian (Zod) dan pesan kesalahannya, dipakai browser dan server
src/halaman/        satu berkas per halaman
src/components/     kerangka, modal, toast, isian, gambar menu, dan ikon
src/styles/         tema.css berisi semua warna, app.css berisi ukuran dan susunan
scripts/            database lokal, migrasi, data demo, dan driver rumus
tests/              unit, integrasi, dan e2e
docs/               progres, log AI, dan panduan deploy
```

Saat `pnpm dev`, contoh semua komponen dasar bisa dilihat di http://localhost:5173/komponen. Halaman ini tidak ikut ke hasil build.

Untuk melihat warna aplikasi lama, ubah `data-tema="baru"` menjadi `data-tema="acuan"` di `index.html`.

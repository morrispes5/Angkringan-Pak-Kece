# Angkringan Pak Kece

Aplikasi web untuk mencatat jualan harian Angkringan Pak Kece: berapa yang dibawa, berapa sisanya, dan berapa untung bersihnya per hari, minggu, bulan, dan tahun. Dibuat untuk UAS Rekayasa Perangkat Lunak KP146.

- Spesifikasi lengkap: [PRD.md](PRD.md)
- Status pengerjaan: [docs/progress.md](docs/progress.md)
- Aturan kerja agent AI: [AGENTS.md](AGENTS.md)

## Menjalankan di komputer sendiri

Yang dibutuhkan: Node.js 22 (minimal 22.22) dan pnpm. Bila pnpm belum ada, pasang dengan `npm install -g pnpm@10.28.0`.

```bash
pnpm install
```

```bash
pnpm dev
```

Buka http://localhost:5173. Satu perintah itu menjalankan halaman dan API sekaligus. Untuk memeriksa API, buka http://localhost:5173/api/sehat.

Sampai Milestone 3 aplikasi berjalan tanpa database. Isi halamannya masih kosong dan nama pengguna serta cabang yang tampil adalah data demo.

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
| `pnpm db:buat-migrasi` | Membuat berkas migrasi setelah `server/db/skema.ts` diubah |

Tes e2e memerlukan browser sekali pasang: `pnpm exec playwright install chromium`.

Tes integrasi memerlukan PostgreSQL 16. Di Linux dan Claude Code cloud, jalankan `pnpm db:lokal`. Di Windows atau Mac dengan Docker:

```bash
docker run -d --name angkringan-uji -p 5432:5432 -e POSTGRES_USER=angkringan -e POSTGRES_PASSWORD=angkringan -e POSTGRES_DB=angkringan_uji postgres:16
```

Untuk memakai database lain, isi variabel `DATABASE_URL_UJI`. Nama databasenya harus berakhiran `_uji` karena isinya boleh dihapus oleh tes.

## Database dengan data demo

Salin `.env.example` menjadi `.env.local`, lalu hapus tanda pagar di depan `IZINKAN_DATA_DEMO=ya`. Di Linux, `pnpm db:lokal` sudah membuat databasenya. Dengan Docker, buat dulu di wadah tadi:

```bash
docker exec angkringan-uji createdb -U angkringan angkringan
```

```bash
pnpm db:migrasi
```

```bash
pnpm db:data-demo
```

`pnpm db:data-demo --reset` menghapus semua isi database itu, lalu mengisinya lagi dari awal.

## Susunan folder

```text
api/index.ts        pintu masuk satu fungsi Vercel
server/db/          skema tabel, migrasi, dan sambungan database
server/repositori/  kueri ke database
server/layanan/     aturan simpan, rekap, beranda, dan analisis
drizzle/            berkas migrasi SQL
shared/domain/      rumus, pembulatan, tanggal, dan periode, dipakai browser dan server
shared/kontrak/     aturan isian (Zod) dan pesan kesalahannya, dipakai browser dan server
src/halaman/        satu berkas per halaman
src/components/     kerangka, modal, toast, isian, gambar menu, dan ikon
src/styles/         tema.css berisi semua warna, app.css berisi ukuran dan susunan
scripts/            database lokal, migrasi, data demo, dan driver rumus
tests/              unit, integrasi, dan e2e
docs/               progres dan log AI
```

Saat `pnpm dev`, contoh semua komponen dasar bisa dilihat di http://localhost:5173/komponen. Halaman ini tidak ikut ke hasil build.

Untuk melihat warna aplikasi lama, ubah `data-tema="baru"` menjadi `data-tema="acuan"` di `index.html`.

# Angkringan Pak Kece • PRD aplikasi keuangan satu cabang

**UAS Rekayasa Perangkat Lunak KP146 · 27 Desember 2026 · v1.1 · Cloud dan GitHub**

Target internal 7 Januari 2027. Batas pengumpulan 8 Januari 2027 pukul 23.59 WIB. Dokumen ini menetapkan pekerjaan dan kriteria penerimaan. Implementasi, pengujian dan rilis perlu dibuktikan per versi.

[Rancangan Bab I–IX dan tabel acuan](https://docs.google.com/document/d/1vz01JBTbDjxyISHAn-Bfsy6koOqCota-mLgMBw63HbM/edit) · [Instruksi UAS](https://drive.google.com/file/d/153ORBb42JzuMuAdOeDthuQRXOmC71isf/view)

## 0. Cara kerja cloud dan GitHub

**Keputusan proyek.** Seluruh pengembangan, pengujian, review dan deployment harus bisa dilakukan dari browser atau agent cloud tanpa instalasi di komputer pribadi. GitHub menjadi sumber resmi kode, migrasi, keputusan, status dan bukti teknis. Google Drive menyimpan soal, naskah laporan, presentasi dan bukti lapangan berizin. Simpan tautan ke bukti privat di indeks terbatas. Jangan unggah data sensitif ke repo atau PR.

**Status awal.** Ini spesifikasi implementasi. Isi URL repo, cabang utama, URL preview dan produksi di README setelah diverifikasi. Instruksi GitHub berikut adalah pilihan tim untuk menghasilkan bukti UAS. Dosen tidak mewajibkan vendor tertentu.

### Mulai dari workspace kosong

1. Pilih repo GitHub privat yang benar dan pastikan anggota yang berhak dapat mengaksesnya. Tempatkan PRD.md dan AGENTS.md di root. Catat URL repo di README. Periksa remote dan cabang default sebelum menulis. Gunakan nama cabang default aktual jika berbeda dari main.
2. Gunakan Codespaces sebagai lingkungan browser acuan atau agent cloud terhubung ke repo yang sama. Buat .devcontainer/devcontainer.json dengan Node LTS dan pnpm yang dipatok sesuai package.json. Sediakan scripts/bootstrap.sh yang aman dijalankan berulang. Saat repo baru belum memiliki manifest, jelaskan tahap inisialisasi di README. Setelah scaffold, gunakan pnpm install --frozen-lockfile. Jangan menjalankan migrasi atau seed otomatis saat workspace dibuka.
3. Sediakan pnpm dev:cloud untuk UI dan API Node dalam workspace cloud melalui satu origin atau proxy /api. Gunakan port privat yang diteruskan, URL HTTPS aktual workspace untuk autentikasi dan origin eksplisit. Jangan mengekspos port basis data. Bila preview privat tidak mendukung sesi di perangkat lain, pakai deployment preview terproteksi dengan data simulasi.
4. Setup wajib berhasil untuk build dan unit test tanpa kredensial produksi. Jika agent tidak memiliki akses DB, gunakan PostgreSQL sementara di CI dan laporkan integrasi Neon yang belum diuji. Jangan menganggap secret dari satu layanan tersedia di layanan lain.
5. **Uji penerimaan cloud** — mulai workspace kedua dari branch yang sudah didorong ke GitHub. Ikuti README tanpa file dari sesi pertama. Jalankan bootstrap, lint, typecheck, unit test, build dan smoke test UI/API. Buktikan agent lain dapat melanjutkan dari handoff dengan hasil konsisten. Catat SHA, URL run dan kendala.

### Pembagian konfigurasi dan rahasia

| Tempat | Isi yang diperlukan | Batas akses |
|---|---|---|
| GitHub Actions Variables | NODE_VERSION, PNPM_VERSION, nilai konfigurasi publik bila diperlukan | Selaraskan dengan versi dalam repo. Gunakan vars untuk nilai nonrahasia |
| Actions repository secrets | Hanya token layanan uji bersama yang benar-benar diperlukan | Mulai tanpa token tambahan. Gunakan GITHUB_TOKEN bawaan dengan contents: read untuk checkout |
| Actions Environment test | TEST_DATABASE_URL bila memakai Neon uji, kredensial akun E2E simulasi bila dibutuhkan | Petakan ke DATABASE_URL hanya di langkah integrasi tepercaya. CI umum memakai DB sementara |
| Actions Environment production | MIGRATION_DATABASE_URL dengan hak migrasi terbatas bila migrasi dijalankan oleh Actions | Hanya job rilis yang dilindungi. Batasi ke ref tepercaya dan approval bila tersedia |
| Codespaces Secrets atau secret store agent | DATABASE_URL dev dan BETTER_AUTH_SECRET dev | Batasi ke repo ini. Sediakan BETTER_AUTH_URL sesuai port privat. Jangan gunakan akun produksi |
| Vercel Preview | DATABASE_URL preview, BETTER_AUTH_SECRET preview, BETTER_AUTH_URL preview | Dataset simulasi terpisah. Jangan mengirim secret ke preview kode tak tepercaya |
| Vercel Production | DATABASE_URL runtime dengan hak minimum, BETTER_AUTH_SECRET produksi, BETTER_AUTH_URL produksi | Hanya fungsi server produksi. Pisahkan hak runtime dari migrasi |

Jangan simpan token GitHub pribadi untuk checkout biasa. Gunakan integrasi Git Vercel agar token deploy tidak perlu disalin ke Actions. Untuk tiap nama, dokumentasikan pemilik, lingkup, konsumen, waktu rotasi dan cara memeriksa ketersediaan tanpa menampilkan nilainya. Simpan contoh kosong di .env.example. Abaikan .env*, kecuali .env.example, serta .vercel/, dump, sesi browser, trace mentah dan log sensitif. Jangan kirim nilai rahasia ke browser, VITE_*, prompt, artifact, screenshot atau output debug. Bila bocor, hentikan job, cabut atau rotasi, tinjau akses dan catat insiden tanpa nilainya.

### Siklus Issue → perubahan → bukti → rilis

- Buat delapan GitHub Milestones sesuai bagian 5. Satu Issue per tujuan yang dapat diverifikasi. Gunakan template fitur dan bug berisi KF, U, WBS, kriteria selesai, PIC manusia dan risiko. GitHub Projects memakai kolom Backlog, Ready, In progress, Review, Blocked, Done. Bila Projects tidak tersedia, gunakan label status pada Issues.
- Gunakan cabang m04/123-simpan-harian untuk contoh Issue 123. Buka draft PR saat pekerjaan belum lengkap. Isi .github/pull_request_template.md dengan Issue, dampak bisnis, perubahan skema, tes, bukti, handoff, log AI dan rollback. Simpan keputusan lintas sesi di docs/decisions/. GitHub mencatat kontribusi manusia melalui Issue, review dan commit. Jangan mengatribusikan keluaran AI sebagai kerja mandiri anggota.
- Konfigurasi ruleset main bila didukung dengan PR, status checks dan review anggota lain. Larang force push. Tambahkan CODEOWNERS untuk workflow, autentikasi dan migrasi setelah username diverifikasi. Bila fitur berbayar tidak tersedia, catat review manual dan URL checks sebelum merge. Aktifkan secret scanning, push protection dan Dependabot bila tersedia.
- **ci.yml** pada pull_request dan push ke main menjalankan lint, typecheck, unit test, build, integrasi dengan PostgreSQL sementara dan pemeriksaan dokumentasi. Pisahkan tahap yang belum tersedia sebagai pekerjaan terbuka. Gunakan permissions minimum, timeout, versi action yang dipatok ke SHA tepercaya dan batalkan run PR usang. Jangan menjalankan kode PR dengan pull_request_target atau secret produksi.
- **docs-check** membandingkan base dan head PR dengan riwayat Git yang cukup. Jika ada perubahan di luar dokumentasi, wajib ada entri baru docs/handoffs/ dan pembaruan docs/progress.md. Validasi kolom, referensi Issue dan bukti atau alasan belum diuji. Periksa log AI untuk perubahan berbantuan AI. Kecualikan PR murni dokumentasi dari kewajiban handoff berulang. Uji aturan dengan contoh PR kode tanpa handoff yang harus gagal dan PR lengkap yang harus lolos.
- **integration.yml** pada ref tepercaya menjalankan migrasi di DB uji, tes Neon dan E2E dengan akun simulasi. Isolasi data per run atau antrekan dengan concurrency. Bersihkan fixture uji setelah job, termasuk saat gagal. Simpan ringkasan tes tersamarkan dan tautan run. Arsipkan bukti penting sebelum artifact kedaluwarsa.
- **release.yml** dipicu manual dari main untuk SHA yang sudah ditinjau. Jalankan preflight, migrasi kompatibel bila perlu, dan verifikasi rilis. Gunakan satu jalur deploy melalui Vercel Git. Atur branch produksi khusus release yang hanya dimajukan ke SHA lolos uji setelah migrasi berhasil. Jangan membiarkan merge main memicu produksi lebih awal. Jika perpindahan branch dilakukan manual oleh maintainer, workflow cukup memeriksa SHA dan mencatat persetujuan. Jangan memberikan hak tulis pada CI umum. Antrekan rilis tanpa membatalkan migrasi aktif.
- Catat tag, commit, URL deployment, hasil smoke test dan rollback di GitHub Releases serta docs/releases/. Uji akses penilai tanpa memberi hak admin. Bila repository privat, siapkan akses terotorisasi atau arsip sumber bersih sesuai instruksi dosen.

Referensi teknis tim — [GitHub Actions Secrets](https://docs.github.com/en/actions/concepts/security/secrets), [Codespaces Secrets](https://docs.github.com/en/codespaces/managing-your-codespaces/managing-your-account-specific-secrets-for-github-codespaces), [lingkungan Vercel](https://vercel.com/docs/deployments/environments).

## 1. Tujuan dan batas produk

Saat tutup lapak pengelola tahu berapa makanan yang dibawa dan dikembalikan. Ia perlu mengetahui setoran ke pusat, laba setelah biaya dan kecocokan uang yang diterima. Satu formulir ponsel menggantikan perhitungan rumus manual. Pemilik dapat menelusuri angka rekap sampai rincian hari asalnya.

**Sasaran utama** — pengelola mampu menyimpan lima menu, upah dan satu biaya dalam 300 detik tanpa arahan. Hasil harus cocok dengan hitungan independen. Ukur waktu kerja lama secara terpisah sebelum menyatakan ada penghematan.

**Keputusan yang perlu konfirmasi lapangan** — siapa boleh mengoreksi, tanggal kerja setelah tengah malam, rusak atau konsumsi sendiri, pembulatan harga, jenis pembayaran dan kestabilan koneksi. Catat peran, tanggal, izin, jawaban, keputusan dan KF terkait. Untuk simulasi gunakan hari buka lapak WIB dan asumsi seluruh selisih bawa dengan sisa adalah penjualan. Jika ada barang rusak, hentikan penggunaan angka tersebut untuk setoran riil sampai rumus disepakati dan diuji ulang.

**Cakupan rilis** — satu lapak, akun undangan, rupiah utuh dan koneksi internet. Tunda transaksi per pembeli, pembayaran otomatis, sinkronisasi offline, gambar produk, banyak cabang, impor arsip, peringkat menu dan ekspor spreadsheet.

## 2. Alur pengguna dan syarat penerimaan

| ID | Tindakan | Hasil yang harus terlihat | Uji |
|---|---|---|---|
| KF-01 | Masuk dan keluar | Sesi diperlukan di halaman dan API. Keluar membersihkan data privat | U-01, U-14 |
| KF-02 | Buat, ubah, nonaktifkan menu | Kode unik setelah trim dan kapitalisasi. Nama, kategori, harga jual dan setor wajib. Riwayat tetap utuh | U-02, U-08 |
| KF-03 | Pilih tanggal, isi bawa dan sisa | Laku dihitung otomatis. Kesalahan menunjuk baris dan kolom | U-03 |
| KF-04 | Isi upah dan daftar biaya | Setiap biaya punya keterangan dan nominal. Upah dihitung sekali | U-05 |
| KF-05 | Periksa hasil | Tampilkan omzet, setoran, laba kotor, biaya dan laba bersih termasuk rugi | U-04, U-11 |
| KF-06 | Cocokkan penerimaan | Kosong berbeda dari nol. Selisih ditunjukkan tanpa mengubah laba | U-06 |
| KF-07 | Simpan atau koreksi | Satu catatan per tanggal, versi dan harga historis terlindungi | U-07, U-15 |
| KF-08 | Telusuri rekap | Hari, minggu, bulan, tahun dan rincian tanggal konsisten | U-09, U-10, U-13 |

### Rancangan layar

- **Masuk** — email, kata sandi, tombol masuk, pesan gagal yang tidak membocorkan daftar akun. Tidak ada pendaftaran publik. Usulan peran awal adalah pengelola dengan hak tulis dan pemilik dengan hak baca. Konfirmasi sebelum memberikan akun nyata.
- **Beranda** — tanggal WIB, status pencatatan, laba bersih dan setoran. Aksi utama berubah dari “Catat hari ini” menjadi “Buka catatan” bila sudah ada data.
- **Menu** — cari nama atau kode, filter aktif, tampilkan kedua harga, beri penjelasan saat menonaktifkan. Tanggal baru hanya menawarkan menu aktif.
- **Catat** — pilih tanggal dahulu. Muat catatan tersimpan sebelum membuat isian baru. Kartu per menu berisi dua input numerik sejajar dan laku otomatis. Lanjutkan ke upah, tambah biaya, tunai dan QRIS opsional. Ringkasan tetap terlihat saat menggulir. Setelah simpan tampilkan hasil server dan waktu simpan. Konfirmasi sebelum meninggalkan perubahan.
- **Rekap** — tombol periode, pemilih tanggal acuan, total, grafik laba dan daftar hari yang bisa dibuka. Tampilkan nol hanya pada hari tercatat. Hari tanpa transaksi tersimpan bertuliskan “Belum ada catatan”. Grafik memiliki alternatif tabel.
- Uji pada lebar 360, 390, 768 dan 1280 piksel. Label tetap terlihat saat mengetik, target sentuh minimal 44 px, fokus keyboard jelas. Tampilkan kesalahan dengan teks. Saat jaringan putus, pertahankan formulir di memori dan tawarkan “Coba lagi”. Jangan tampilkan sukses sebelum ada konfirmasi.

## 3. Perhitungan dan data pembanding

Gunakan integer rupiah dengan pemeriksaan batas aman pada input, hasil kali dan total. Simpan uang sebagai BIGINT, jumlah sebagai integer nonnegatif. Tolak pecahan, tanggal tidak valid atau melewati hari ini di Asia/Jakarta, menu ganda, baris kosong dan sisa di atas bawa. Jangan otomatis menjadikan isian yang belum lengkap sebagai nol.

- Laku per menu = bawa − sisa. Omzet = Σ(laku × harga jual). Setoran = Σ(laku × harga setor).
- Laba kotor = omzet − setoran. Biaya = upah + Σ(rincian biaya). Laba bersih = laba kotor − biaya.
- Bila salah satu pembayaran null, selisih juga null dan status “Belum diperiksa”. Selain itu selisih = tunai + QRIS − omzet. Tampilkan “Sesuai”, “Kurang” atau “Lebih” beserta nominal.
- Rekap menjumlahkan hasil setiap hari. Agregasikan detail dan biaya secara terpisah sebelum digabung. Tunjukkan jumlah hari dengan kas belum diperiksa. Minggu dimulai Senin. Gunakan batas awal inklusif dan awal periode berikutnya eksklusif.

| Contoh | Bawa | Sisa | Laku | Jual | Setor | Omzet | Setoran |
|---|---:|---:|---:|---:|---:|---:|---:|
| Sate | 40 | 10 | 30 | 3.000 | 2.000 | 90.000 | 60.000 |
| Nasi | 25 | 5 | 20 | 5.000 | 3.500 | 100.000 | 70.000 |

Omzet Rp190.000 dan setoran Rp130.000 menyisakan Rp60.000. Kurangi upah Rp25.000 dan arang Rp7.000 sehingga laba Rp28.000. Tunai Rp120.000 dan QRIS Rp68.000 berarti kurang Rp2.000. Setelah sisa sate menjadi 12, omzet Rp184.000, setoran Rp126.000 dan laba Rp26.000. Dengan kas yang sama ada kelebihan Rp4.000.

## 4. Arsitektur dan kontrak implementasi

Satu repositori GitHub dengan pnpm dan TypeScript strict. React + Vite untuk antarmuka. Tailwind CSS, shadcn/ui dan Lucide React membentuk komponen. Muat Recharts hanya pada halaman rekap. Vercel menyajikan aset dan Vercel Functions Node.js pada origin yang sama. API REST menggunakan Better Auth, Zod, Drizzle ORM dan Neon PostgreSQL.

```mermaid
flowchart TD
  P["Ponsel pengelola"] --> UI["React dan Vite"]
  UI -->|HTTPS| API["Vercel Functions"]
  API --> A["Better Auth"]
  API --> V["Zod dan layanan keuangan"]
  V --> D["Drizzle ORM"]
  A --> D
  D --> N["Neon PostgreSQL"]
```

Pisahkan src/features untuk layar, shared/domain untuk rumus murni, shared/contracts untuk skema, api untuk handler, server untuk akses sesi dan repositori, drizzle untuk migrasi, tests untuk unit, integrasi dan E2E, docs untuk bukti yang sudah disamarkan. Jangan impor modul server ke browser.

### Model relasional usulan

```mermaid
erDiagram
  ACCOUNT ||--|| PROFILE : memiliki
  PROFILE ||--o{ DAILY : mencatat
  DAILY ||--|{ ITEM : memuat
  MENU ||--o{ ITEM : dirujuk
  DAILY ||--o{ EXPENSE : membebankan
  DAILY ||--o{ REVISION : merekam
```

ACCOUNT di diagram mewakili identitas pengguna Better Auth. PROFILE.user_id merujuk user.id, unik, dengan role dan active. Kelola skema autentikasi melalui adapter dan migrasinya.

| Tabel | Kolom dan batasan utama |
|---|---|
| menu | id PK, code unik, name, category, sell, remit, active, version |
| daily | id PK, business_date DATE unik, wage, cash dan qris nullable, version, created_by FK, updated_by FK, updated_at |
| item | daily_id dan menu_id FK sekaligus PK gabungan, brought, remaining, snapshot nama dan dua harga, CHECK 0 ≤ remaining ≤ brought |
| expense | id PK, daily_id FK berindeks, label, amount positif |
| revision | id PK, daily_id FK, actor_id FK, version, waktu, perubahan, request_key unik per aktor, payload_hash, hasil simpan. Unik per daily_id dan version |

Semua FK bisnis wajib terisi. Lindungi data historis dari penghapusan menu. Tambahkan CHECK nonnegatif untuk upah, harga dan pembayaran terisi. Laba boleh negatif. Gunakan transaksi yang mendukung beberapa kueri berturut-turut pada satu koneksi. Verifikasi rollback pada basis data uji.

### REST API

| Metode dan rute | Kontrak |
|---|---|
| /api/auth/* | Handler Better Auth untuk masuk, keluar dan pemeriksaan sesi |
| GET /api/menus | Daftar menu dengan filter aktif dan pencarian |
| POST /api/menus dan PATCH /api/menus/:id | Buat, ubah harga atau nonaktifkan. Tolak kode duplikat |
| GET /api/days/:date | Kembalikan catatan, versi dan ringkasan, atau data null bila kosong |
| PUT /api/days/:date | Kirim semua baris dengan Idempotency-Key dan expectedVersion. Kembalikan versi serta total resmi |
| GET /api/reports?period=week&date=2026-12-21 | period menerima day, week, month, year. Kembalikan batas, total, rincian per hari dan jumlah hari yang belum diperiksa |

Contoh isi PUT untuk data simulasi dengan ID menu dari seed.

```json
{
  "expectedVersion": 0,
  "items": [
    {"menuId":"sate","brought":40,"remaining":10,"menuVersion":1},
    {"menuId":"nasi","brought":25,"remaining":5,"menuVersion":1}
  ],
  "wage":25000,
  "expenses":[{"label":"Arang","amount":7000}],
  "cash":120000,
  "qris":68000
}
```

Akun aktif wajib untuk semua data. Batasi mutasi berdasarkan peran, periksa origin, lindungi cookie sesi dan hindari cache respons privat. Gunakan 401 untuk sesi tidak valid, 403 untuk hak kurang, 409 untuk konflik versi atau kode, 422 untuk isian salah dan 500 untuk kegagalan internal. Kembalikan code, message, fieldErrors dan requestId tanpa detail basis data.

### Alur A • simpan dan koreksi

```mermaid
sequenceDiagram
  actor P as Pengelola
  participant F as Formulir
  participant A as API
  participant D as PostgreSQL
  P->>F: Isi bawa dan sisa
  F->>A: PUT dengan kunci dan versi
  activate A
  A->>A: Periksa sesi, peran dan isian
  alt Sisa melebihi bawa
    A-->>F: 422 dan lokasi kesalahan
    F-->>P: Pertahankan isian untuk koreksi
  else Isian sah
    A->>D: Mulai transaksi dan periksa kunci serta versi
    alt Versi tertinggal
      D-->>A: Batalkan perubahan
      A-->>F: 409, tawarkan muat ulang
    else Perubahan baru
      A->>D: Simpan catatan, detail, biaya dan revisi
      D-->>A: Commit atau rollback
      A-->>F: Hasil resmi atau pesan gagal
    end
  end
  deactivate A
```

Dalam transaksi, cek kunci ulang sebelum memeriksa versi. Kunci dan payload identik mengembalikan hasil tersimpan. Kunci lama dengan payload berbeda menghasilkan 409. Tangani balapan insert dengan constraint unik dan baca ulang setelah rollback. Versi nol hanya untuk pembuatan. Kunci baris sebelum koreksi, cocokkan versi dan naikkan satu kali. Pertahankan harga detail lama. Untuk menu baru ambil harga basis data dan tolak versi menu usang. Hitung ulang seluruh nilai di server. Bila ada kegagalan, batalkan seluruh transaksi. Setelah jaringan putus coba ulang dengan kunci sama. Gunakan kunci baru saat isi diubah.

### Alur B • rekap

```mermaid
sequenceDiagram
  actor P as Pemilik
  participant U as Rekap
  participant A as API
  participant D as PostgreSQL
  P->>U: Pilih periode
  U->>A: GET reports
  activate A
  alt Sesi habis
    A-->>U: 401
    U-->>P: Bersihkan angka dan minta masuk
  else Sesi aktif
    A->>D: Ambil subtotal menu dan biaya per hari
    D-->>A: Hasil dalam rentang WIB
    A-->>U: Total dan rincian
    U-->>P: Grafik dan tabel atau periode kosong
  end
  deactivate A
```

## 5. Milestone dari nol sampai rilis

Ikuti urutan integrasi Bottom-Up. Kerjakan satu milestone per iterasi. Sebelum mulai, baca PRD, status Git dan catatan keputusan terakhir. Setiap perubahan kode wajib mengikuti AGENTS.md, memperbarui docs/progress.md dan membuat handoff di docs/handoffs/ pada PR yang sama, termasuk saat terblokir. Jangan menandai tes yang belum berjalan sebagai lulus. Tanggal mengikuti rencana WBS dan perlu disesuaikan dengan realisasi.

### Milestone 1 — Validasi dan ruang lingkup · 25–28 Des · WBS 1–2

- Mulai dari repo GitHub dan struktur pelacakan pada bagian 0. Buat indeks bukti serta Issue validasi kebutuhan.
- Lengkapi profil usaha, izin dan bukti lapangan. Uji pemahaman dengan pertanyaan “Bawa 40, kembali 10 dan rusak 2, berapa yang disetor?” Catat jawaban asli.
- Hubungkan masalah dengan KF, penanggung jawab dan indikator. Tinjau tim dan anggaran. Dokumentasikan kebijakan koreksi.
- **Selesai bila** keputusan, asumsi terbuka dan data simulasi bisa dibedakan. Pengembangan simulasi boleh berjalan selama validasi tertunda.

### Milestone 2 — Fondasi proyek dan desain · 29–30 Des · WBS 3

- Konfigurasi devcontainer, bootstrap, template GitHub, CI dan docs-check sesuai bagian 0. Siapkan Node.js LTS yang kompatibel dengan Vercel, pnpm dan lockfile. Inisialisasi React TypeScript via Vite. Konfigurasi Tailwind, shadcn/ui, lint dan pemeriksaan tipe.
- Siapkan .env.example tanpa nilai rahasia. Pisahkan basis data dev, uji dan produksi. Buat rancangan layar, migrasi awal, dua sequence diagram dan keputusan kontrak API.
- **Selesai bila** workspace cloud baru dari GitHub dapat menginstal dependensi, membuka kerangka antarmuka dan membangun dist. Simpan tangkapan layar ponsel.

### Milestone 3 — Rumus dan validasi · 30–31 Des · WBS 4.2

- Implementasikan fungsi murni untuk nilai per menu, total harian, kas dan rentang tanggal. Satukan skema Zod dengan kontrak API. Jalankan driver TypeScript dan Vitest tanpa jaringan.
- **Selesai bila** contoh dua menu dan sepuluh pembanding manual cocok, rugi tampil benar, serta sisa berlebih dan duplikasi ditolak.

### Milestone 4 — Database, transaksi dan akun · 31 Des–1 Jan · WBS 4.1

- Terapkan migrasi Drizzle di Neon uji. Seed dua menu, tiga menu tambahan simulasi serta akun uji terpisah. Buat layanan simpan dan baca. Uji rollback sebelum menghubungkan sesi.
- Hubungkan Better Auth, middleware peran dan endpoint menu serta catatan. Uji konflik versi, kirim ulang dan akses langsung tanpa sesi.
- **Selesai bila** U-01, U-02, U-07, U-08 dan U-14 lulus pada lapisan yang tersedia. Ulangi melalui UI setelah integrasi.

### Milestone 5 — Pencatatan ponsel · 1–2 Jan · WBS 4.2

- Buat layar masuk, beranda, menu dan catatan. Tampilkan pratinjau hitungan di browser dan hasil resmi. Pertahankan beda nol dan kosong saat data dibaca kembali. Sediakan aksi ulang dan koreksi konflik.
- **Selesai bila** U-03 sampai U-08 dapat diperagakan dari ponsel tanpa mengubah data melalui konsol.

### Milestone 6 — Rekap dan integrasi · 2–3 Jan · WBS 5.1

- Hubungkan rekap dengan rincian dan grafik. Batalkan respons usang saat pengguna mengganti periode dengan cepat. Siapkan preview Vercel dengan data simulasi.
- **Selesai bila** U-09 dan U-10 cocok, total tidak berlipat saat jumlah biaya bertambah dan halaman privat tidak terbuka setelah keluar.

### Milestone 7 — Pengujian dan validasi UMKM · 3–6 Jan · WBS 5.2 dan 6.1

- Jalankan seluruh matriks di bawah pada versi teridentifikasi. Amati pengelola pada 5 Januari bila tersedia. Catat waktu, hambatan dan bantuan tanpa mengarahkan interaksi pertama.
- **Selesai bila** hasil, bukti, interpretasi dan uji ulang tersedia. Tunda penggunaan riil jika terdapat salah hitung, kehilangan data, akses tanpa izin atau aturan usaha belum pasti.

### Milestone 8 — Deployment dan serah terima · 6–7 Jan · WBS 6.2

1. Verifikasi skrip pnpm dev:cloud untuk UI beserta API di workspace cloud, typecheck, lint, test, test:integration, test:e2e, build dan db:migrate. Dokumentasikan di README. CI GitHub menjalankan instalasi frozen-lockfile, pemeriksaan tipe, lint, tes dan build. Gunakan DB khusus uji.
2. Verifikasi integrasi Git Vercel dari Milestone 6 dengan branch produksi release sesuai bagian 0. Pilih Vite, perintah pnpm build dan keluaran dist. Pertahankan /api/* sebagai fungsi Node.js. Pastikan refresh rute aplikasi membuka SPA tanpa mengubah respons API menjadi HTML.
3. Isi DATABASE_URL, BETTER_AUTH_SECRET dan BETTER_AUTH_URL per lingkungan di server. Tetapkan origin sesuai URL. Jangan gunakan awalan VITE_ untuk rahasia. Gunakan domain preview stabil untuk autentikasi uji.
4. Periksa target database sebelum migrasi. Cadangkan data dan uji pemulihan di lingkungan terpisah. Terapkan migrasi kompatibel satu kali melalui langkah rilis terkontrol. Jangan menjalankan seed uji pada data usaha.
5. Setelah preview dan migrasi lolos, majukan branch release ke SHA yang sama dan verifikasi deployment Vercel. Uji dari perangkat lain dengan akun demo dan data simulasi terisolasi. Coba login, simpan, koreksi, rekap, refresh, logout dan penolakan akses. Simpan URL, SHA, waktu WIB dan bukti.
6. Jika ada regresi, hentikan penulisan yang terdampak, pulihkan deployment stabil yang kompatibel, periksa data dan perbaiki skema lewat migrasi teruji. Pemulihan aplikasi tidak otomatis memulihkan database.
7. **Selesai bila** pengguna kedua dapat mengikuti README dan mendemokan seluruh alur dari URL rilis. Serahkan panduan dan kredensial lewat jalur privat. Tandai versi rilis dan dokumentasikan keterbatasan.

## 6. Matriks pengujian dan SQA

**Status awal seluruh kasus adalah belum diuji.** Reset fixture sebelum tiap kasus kecuali rantai U-07 → U-08. Pakai tanggal relatif WIB untuk pengujian masa depan. Simpan hasil dalam docs/tests dengan kolom ID, SHA, waktu, perangkat, input, harapan, aktual, status, tautan bukti, defect dan penguji.

| ID | Langkah | Harapan |
|---|---|---|
| U-01 | Masuk, keluar, buka ulang rekap | Masuk kembali diperlukan, data tidak tampak |
| U-02 | Buat SAT lalu masukkan kode “ sat ” | Satu menu, duplikat ditolak |
| U-03 | Bawa 40 sisa 41, lalu tanggal besok dengan isian sah | Kedua percobaan ditolak tanpa perubahan |
| U-04 | Simpan contoh bagian 3 | Omzet 190.000, setor 130.000, laba 28.000 |
| U-05 | Ganti arang dengan arang 5.000 dan parkir 2.000 | Biaya 32.000, laba 28.000 |
| U-06 | Tunai 190.000, QRIS kosong, simpan dan buka ulang. Ulangi dengan nol | Belum diperiksa kemudian sesuai, null dan 0 tetap berbeda |
| U-07 | Koreksi sisa sate ke 12 dan muat ulang | Satu catatan, 28 sate laku, laba 26.000 |
| U-08 | Setelah U-07 ubah harga sate ke 3.500 | Riwayat tetap 3.000 dan laba 26.000 |
| U-09 | Laba Senin 26.000, Selasa 14.000, Senin berikut 8.000 | Minggu pertama 40.000, berikut 8.000 |
| U-10 | Laba 31 Des 2025 sebesar 10.000 dan 1 Jan 2026 sebesar 15.000 | Hari, bulan dan tahun memisahkan nilainya |
| U-11 | Sate 40, jual 3.000, setor 2.000, upah 10.000. Sisa 0,5,10,15,20,25,30,35,39,40 | Laba ribuan berturut-turut 30,25,20,15,10,5,0,−5,−9,−10. Cocokkan juga omzet dan setoran |
| U-12 | Pengelola mengisi lima menu, upah dan satu biaya di HP | Tersimpan ≤300 detik tanpa bantuan |
| U-13 | Rekap 365 hari, ulang sepuluh kali dari klik hingga angka terakhir | Minimal sembilan selesai ≤3 detik |
| U-14 | Tanpa sesi coba baca dan tulis dari UI serta API | Empat penolakan, data utuh |
| U-15 | Putus jaringan setelah kirim, sambungkan dan ulangi pada lima tanggal | Tiap tanggal punya satu catatan lengkap |
| U-16 | Paksa error setelah detail tersimpan sebelum biaya di DB uji | Seluruh perubahan batal, versi awal utuh |
| U-17 | Kirim dua baris dengan menu sama | 422, transaksi tidak tersimpan |
| U-18 | Dua tab mengoreksi versi sama dengan kunci berbeda | Satu sukses, satu konflik tanpa menimpa |
| U-19 | Akun baca mencoba mengubah menu dan catatan | 403 dan data tetap |
| U-20 | Gunakan kunci sama dengan payload berbeda | 409 tanpa perubahan kedua |

### Dasbor evaluasi yang perlu diisi per versi

| Metrik | Rumus, sumber dan frekuensi | Target | Aktual | Jika gagal |
|---|---|---|---|---|
| M1 Akurasi | U-11 benar seluruh komponen / 10 × 100%, lembar manual setiap rumus berubah | 100% | — | Telusuri subtotal menu |
| M2 Kemandirian | Detik simpan dikurangi detik formulir siap, catatan bantuan tiap observasi U-12 | ≤300 tanpa bantuan | — | Perbaiki langkah lambat dan uji ulang |
| M3 Kecepatan | U-13 selesai ≤3 detik / 10 × 100%, catatan peramban per versi | ≥90% | — | Pisahkan durasi kueri dan render |
| M4 Akses | Penolakan U-14 / 4 × 100%, log tiap perubahan sesi | 100% | — | Blokir rilis dan periksa izin |
| M5 Keutuhan | Tanggal utuh U-15 / 5 × 100%, baca ulang setelah perubahan simpan | 100% | — | Periksa transaksi dan kunci ulang |

Untuk setiap aspek, pemeriksa kedua menandai sesuai atau perlu perbaikan. Catat ID temuan, dampak, langkah reproduksi, PIC, bukti awal, perubahan, hasil uji ulang dan status penutupan. Simpan screenshot tanpa cookie, kata sandi atau identitas pihak yang belum memberi izin.

## 7. Pengelolaan tim dan penyerahan

Rencana awal mencatat Rizki 44 jam orang dan Fazle 46 jam orang. **Tim wajib 4–5 mahasiswa.** Tambahkan anggota yang benar-benar bergabung, susun ulang pembagian jam dan RACI pada tabel 1.2. Pemilik berperan sebagai narasumber. Rizki memimpin validasi dan arsitektur, Fazle memimpin antarmuka dan rekap. Keduanya saling meninjau pekerjaan. Laporkan progres dan kendala tiap malam, tinjau bukti kontribusi setiap milestone. Putuskan rumus bersama pemilik dan selesaikan perbedaan teknis melalui hasil uji yang terdokumentasi.

Estimasi awal 90 jam orang × Rp15.000 ditambah Rp150.000 transportasi dan internet = Rp1.500.000. Skenario optimistis 72 jam Rp1.230.000 dan pesimistis 114 jam Rp1.860.000. Gunakan rincian 12 pekerjaan di tabel 3.1 dan 3.3. Bedakan alokasi harga paket dari biaya aktual dan hitung operasional hosting secara terpisah.

Perkiraan awal kemungkinan dan dampak perlu ditinjau tim setiap milestone.

| Risiko | Kemungkinan | Dampak | Pemicu | Respons dan PIC awal |
|---|---|---|---|---|
| Setoran keliru | Sedang | Tinggi, nilai setoran salah | Ada barang rusak atau konsumsi sendiri | Rizki validasi aturan dan revisi pembanding |
| Pencatatan ganda | Sedang | Tinggi, laba terdistorsi | Koneksi hilang saat menyimpan | Rizki periksa U-15 dan kunci unik |
| Pengelola kesulitan | Sedang | Tinggi, aplikasi ditinggalkan | Perlu bantuan atau melebihi lima menit | Fazle sederhanakan input dan ulang U-12 |
| Bukti belum lengkap | Sedang | Tinggi, manfaat sulit dibuktikan | Jadwal pemilik bergeser | Fazle atur sesi pengganti dengan izin, tandai data belum ada |
| Waktu menipis | Tinggi | Tinggi, demo tertunda | Alur utama belum lulus 4 Januari | Tim tunda fitur tambahan dan prioritaskan koreksi data |

### Paket yang harus tersedia sebelum pengumpulan

- [ ] Laporan PDF sesuai urutan delapan bab dosen. Gabungkan perencanaan Bab I–IX ke pendahuluan, analisis kebutuhan, perancangan, integrasi dan pengujian, SQA dan metrik, estimasi dan tim, hasil dan evaluasi, kesimpulan dan saran. Sertakan pustaka serta lampiran.
- [ ] PPTX atau PDF presentasi, pembagian bicara seluruh anggota dan peer review sesuai arahan dosen.
- [ ] URL MVP, cara akses, panduan ponsel, source code, link repo dan tag rilis. Jangan sertakan rahasia.
- [ ] Diagram arsitektur, ERD, dua sequence diagram, layar aktual dan urutan integrasi. Ekspor diagram Mermaid menjadi gambar monokrom dan cocokkan dengan kode.
- [ ] Checklist SQA, log defect, bukti uji dan dasbor M1–M5 dengan interpretasi. Pisahkan target dari manfaat terukur.
- [ ] WBS, jadwal, biaya, RACI, kontribusi, komunikasi dan mitigasi yang sudah disesuaikan.
- [ ] Bukti observasi atau wawancara dengan izin. Simpan data sensitif terpisah dari dokumen yang dapat diakses lewat link.
- [ ] Log AI berisi tanggal, alat, tugas, bagian yang digunakan, pemeriksaan manusia, perubahan dan bukti. Catat bantuan ChatGPT pada 27 Desember 2026 untuk revisi rancangan dan penyusunan PRD. Cantumkan asal artefak terdahulu dan batas penggunaan ulang.

**Urutan demo** — masuk, buka dua menu, simpan contoh Rp28.000, tunjukkan kurang kas Rp2.000, koreksi menjadi Rp26.000, coba sisa 41, buktikan catatan tetap utuh, buka rekap mingguan, keluar dan cek proteksi halaman.

## 8. Peta penilaian dan bukti UAS

Gunakan bagian 5–12 [soal dosen di Drive](https://drive.google.com/file/d/153ORBb42JzuMuAdOeDthuQRXOmC71isf/view) sebagai acuan akademik. Daftar lokasi ini merupakan target isi repo. Tandai bukti sebagai tersedia hanya setelah dibuka dan dicocokkan dengan versi yang dinilai.

| Rubrik | Bobot | Bukti minimum dan tujuan laporan |
|---|---:|---|
| Profil dan masalah | 15% | Bab I. docs/requirements/ memuat profil, proses sekarang, dampak, rumusan, tujuan, manfaat dan indeks observasi atau wawancara berizin |
| Pemilihan teknologi | 15% | Bab II. Profil pengguna, KF, kebutuhan mutu dan perbandingan alternatif terhadap kebutuhan lapak |
| Perancangan dan sequence | 10% | Bab III, pertemuan 10. docs/design/ berisi arsitektur, ERD, layar, dua sequence dengan penjelasan dan cakupan yang benar-benar selesai |
| Integrasi dan pengujian | 10% | Bab IV, pertemuan 9. docs/tests/ memuat urutan Bottom-Up, alasan, driver, skenario, hasil, defect, perbaikan, uji ulang dan bukti |
| SQA dan metrik | 15% | Bab V, pertemuan 11–12. docs/quality/ memuat rencana, checklist review, tindakan, M1–M5, dasbor, interpretasi dan keputusan |
| Estimasi dan tim | 10% | Bab VI, pertemuan 13–14. docs/management/ berisi WBS tingkat 2, seluruh estimasi, RACI, komunikasi, kontribusi dan risiko |
| MVP dan demo | 10% | Bab VII. docs/releases/ memuat URL, panduan, demo, kesesuaian kebutuhan, kondisi sebelum dan sesudah jika tersedia, keterbatasan dan manfaat |
| Laporan dan presentasi | 10% | Bab VIII menjawab tujuan dengan bukti dan saran. Periksa PDF lengkap, slide, lampiran dan partisipasi seluruh anggota |
| Peer review | 5% | Setiap mahasiswa menilai satu teman kelompok sesuai arahan dosen. Nilai kontribusi, tanggung jawab, komunikasi, kolaborasi dan ketepatan waktu secara pribadi |

### Keputusan, pelacakan dan pengendalian

- Bandingkan spreadsheet, aplikasi desktop dan web cloud dari sisi perangkat, kemudahan pengisian, koneksi, biaya dan pemeliharaan. Spreadsheet fleksibel tetapi rumus rawan terganti. Desktop dapat bekerja tanpa internet tetapi membutuhkan pemasangan. Web mendukung ponsel dan pembaruan terpusat dengan konsekuensi ketergantungan jaringan. Konfirmasi pilihan lewat uji pengguna.
- Gunakan docs/traceability.md dengan satu baris per kebutuhan berisi kode bukti masalah, KF atau atribut mutu, WBS, Issue, PR, diagram, U, M bila relevan, versi, hasil, bukti serta bab. Contoh rencana hubungan KF-05 → WBS 4.2 → U-04 dan U-11 → M1 → Bab IV–V. Jangan mengarang nomor Issue atau bukti.
- Pertemuan 9 mendahulukan rumus karena semua rekap bergantung pada kebenarannya. Panggil rumus melalui driver sebelum integrasi penyimpanan, akses, formulir dan rekap. Untuk kegagalan, reproduksi dengan fixture minimal, isolasi lapisan pertama yang berbeda, buat Issue, tambahkan tes regresi, perbaiki dan ulangi pada SHA baru.
- Pertemuan 10 menghubungkan diagram A dengan KF-03–07 dan diagram B dengan KF-01 serta KF-08. Diagram A menjelaskan penolakan sebelum mutasi dan koreksi konflik. Diagram B menjelaskan izin baca, agregasi dan hasil kosong. Tinjau aktor, lifeline, pesan, aktivasi serta cabang alternatif terhadap implementasi setiap kali kontrak berubah.
- Pertemuan 11–12 memeriksa kebenaran perhitungan (M1), kemudahan penggunaan (M2), efisiensi (M3), integritas akses (M4) dan keandalan penyimpanan (M5). Sebelum coding, tinjau aturan. Setiap PR, lakukan review dan tes. Sebelum rilis, ukur dan tindak lanjuti. Gunakan checklist per atribut dengan reviewer, tanggal, hasil, temuan, PIC, tenggat dan bukti penutupan. Contoh interpretasi simulasi M3 sebesar 8/10 = 80% berarti target gagal dan dua permintaan lambat perlu ditelusuri.
- Pertemuan 13–14 memakai WBS 1.1–6.2 pada tabel 3.1 dan 3.3 rancangan. Salin ke docs/management/ dengan kegiatan, ketergantungan, durasi kalender, tanggal, jam orang, PIC, biaya dan realisasi. Tiga pemicu biaya awal adalah jam kerja, transportasi dan internet. Catat biaya cloud terpisah sesuai pemakaian aktual. Tim memperbarui RACI dengan satu pihak akuntabel per kegiatan. Seluruh anggota melaporkan progres tiap malam di WhatsApp dan meninjau Issue melalui Google Meet di akhir milestone. Catat konflik, pilihan dan alasan keputusan koordinator.
- Paket akhir mencakup sampul, identitas, daftar isi, Bab I–VIII, pustaka dan lampiran. Susun 10–12 slide sesuai rekomendasi bagian 7. Urutan 12 slide adalah tim, profil, masalah, pengguna, alternatif, arsitektur dan fitur, sequence dan integrasi, demo dan uji, SQA dan metrik, estimasi dan tim, manfaat, lalu kesimpulan. Semua anggota berlatih demo dan tanya jawab.
- Sebelum mengumpulkan, cocokkan seluruh komponen bagian 10 dan checklist bagian 11. Buat docs/submission.md dengan nama berkas, versi, tautan, izin akses, pemeriksa dan status. Sertakan log AI yang menjelaskan alat, tujuan, hasil yang dipakai dan validasi manusia. Pisahkan bukti privat dan penilaian antaranggota dari repo publik.

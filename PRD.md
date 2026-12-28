# PRD: Angkringan Pak Kece, pencatatan jualan harian

UAS Rekayasa Perangkat Lunak KP146 · versi 2.0 · 28 Desember 2026
Tim: Mochammad Rizki Anugrah dan Fazle Azka Machvianto
Target internal 7 Januari 2027. Batas pengumpulan 8 Januari 2027 pukul 23.59 WIB.

Dokumen terkait: [laporan](https://docs.google.com/document/d/1vz01JBTbDjxyISHAn-Bfsy6koOqCota-mLgMBw63HbM/edit) dan [soal UAS](https://drive.google.com/file/d/153ORBb42JzuMuAdOeDthuQRXOmC71isf/view). Kode KF, KN, U, dan M di sini sama dengan kode di laporan. Aturan kerja agent ada di [AGENTS.md](AGENTS.md).

## 1. Ringkasan produk

Angkringan Pak Kece Cabang Arya Putra mengambil makanan dari pusat, menjualnya, lalu mengembalikan sisanya. Yang disetor ke pusat hanya harga barang yang laku, jadi sisa bukan kerugian cabang. Catatan selama ini dibuat di Excel, padahal pengelola kesulitan memakainya.

Aplikasi ini menggantikan Excel dengan satu formulir per hari. Pengelola mengisi Bawa, Sisa, dan biaya. Aplikasi menghitung laku, setoran, dan untung bersih, lalu menyusun rekap harian, mingguan, bulanan, dan tahunan yang bisa diunduh sebagai CSV.

Ukuran keberhasilan: pengelola menyimpan lima menu, upah, dan satu pengeluaran lewat ponsel dalam lima menit tanpa bantuan, dan semua angka cocok dengan hitungan manual.

**Di luar cakupan:** transaksi per pembeli, pembayaran otomatis, mutasi QRIS dari bank, mode offline, stok berjalan, impor arsip Excel, unggah foto menu, dan perbedaan hak akses antarakun.

## 2. Aplikasi acuan

Folder `referensi/` berisi aplikasi acuan yang sudah berjalan. Aplikasi baru harus menghasilkan fitur, susunan layar, teks, dan angka yang sama. Cara mengambilnya ada di AGENTS.md.

| Yang ditiru | Lihat di |
|---|---|
| Tampilan dan perilaku tiap halaman | `referensi/kode/src/main/resources/static/js/views/` dan `referensi/layar/` |
| Ukuran, jarak, dan susunan di ponsel | `referensi/kode/src/main/resources/static/css/app.css` |
| Gambar menu dan ikon lampu | `js/gambar.js` dan `js/icons.js` di folder yang sama |
| Aturan bisnis dan pesan kesalahan | `referensi/kode/src/main/java/.../service/` |
| Angka yang benar | `referensi/pembanding/*.json` |

## 3. Perbedaan yang disengaja

Hanya butir di tabel ini yang boleh berbeda dari acuan.

| Bagian | Acuan | Aplikasi baru | Alasan |
|---|---|---|---|
| Stack | Java dan MySQL | React dan Neon PostgreSQL | Keputusan tim |
| Unduhan | Excel (.xlsx) | CSV. Tombol dan teks Tutorial ikut berubah menjadi "Unduh CSV". Setiap angka di berkas disertai asalnya, tanda, dan pemeriksaan | Kebutuhan pengelola, KF-09, dan permintaan pemilik repo |
| Teks Tutorial | Satu pengeluaran lain, sisa boleh kosong | Menyebut "Tambah pengeluaran", sisa diisi 0 bila habis, dan isi berkas CSV | Mengikuti perbedaan lain di tabel ini |
| Masuk | Sesi 8 jam | Tetap masuk di perangkat yang sama | Permintaan pemilik repo |
| Pengeluaran lain | Satu baris per hari | Beberapa baris, masing-masing punya keterangan dan nominal | KF-04 |
| Keterangan pengeluaran lain | Boleh kosong, lalu ditulis "Pengeluaran lain" | Wajib diisi | Laporan 3.5 |
| QRIS dan tunai kosong | Disimpan sebagai 0 | Disimpan kosong dengan status "Belum diperiksa" | KF-06 |
| Rincian hasil di formulir | Bawa, sisa, laku, setor, untung bersih | Ditambah omzet, untung barang, dan total pengeluaran di atas tombol simpan | KF-05 |
| Koreksi bersamaan | Simpanan terakhir menimpa | Ditolak bila catatan sudah diubah dari perangkat lain | Laporan 3.6 |
| Harga historis saat laku 0 | Harga jual lama hilang, sehingga koreksi memakai harga baru | Harga jual tetap tersimpan walau laku 0 | Memperbaiki cacat di acuan, lihat bagian 6 |
| Tanggal kosong setelah catatan terakhir | "Belum dicatat" | "Belum ada catatan" | Laporan 2.8 |
| Sisa yang belum diisi | Dianggap 0 | Wajib diisi bila Bawa terisi | Laporan 2.5 |
| Isian yang belum tersimpan | Hilang saat pindah tanggal | Ada konfirmasi, dan tombol "Coba lagi" saat jaringan putus | KN-05 |
| Akun | Kata sandi minimal 6 karakter, nama pengguna sampai 50 karakter | Kata sandi minimal 8, nama pengguna sampai 30 | Aplikasi terbuka di internet dan mengikuti batas Better Auth |
| Header di ponsel | Melar sampai sekitar 200 piksel bila isi halaman pendek | Tingginya selalu mengikuti isi header | Memperbaiki cacat di acuan, keputusan pemilik repo |
| Warna | Oranye dan cokelat | Palet baru di bagian 7, bisa dikembalikan lewat satu berkas | Keputusan pemilik repo |

## 4. Fungsi dan syarat penerimaan

| Kode | Fungsi | Syarat penerimaan | Uji |
|---|---|---|---|
| KF-01 | Masuk dan keluar | Masuk dengan nama pengguna dan kata sandi. Tetap masuk setelah peramban ditutup. Setelah keluar, halaman dan API meminta masuk lagi | U-01, U-14 |
| KF-02 | Kelola menu dan kategori | Gambar, kode, nama, kategori, harga jual, harga setor. Kode dan nama unik. Menu yang pernah dicatat dan kategori yang dipakai tidak bisa dihapus | U-02, U-08 |
| KF-03 | Catat Bawa dan Sisa | Laku muncul otomatis. Tanggal mendatang, menu ganda, dan sisa berlebih ditolak | U-03 |
| KF-04 | Catat upah dan pengeluaran lain | Upah terisi dari cabang dan bisa diubah. Setiap pengeluaran lain dikurangkan satu kali | U-05 |
| KF-05 | Hitung hasil | Omzet, setoran, untung barang, dan untung bersih tampil. Rugi tampil negatif | U-04, U-11, U-16 |
| KF-06 | Cocokkan uang | Tampil kurang, lebih, atau pas. Selisih tidak mengubah laba | U-06, U-16 |
| KF-07 | Simpan, koreksi, hapus catatan | Membuka tanggal yang sama memuat isian lama. Selalu satu catatan per cabang per tanggal | U-07, U-15 |
| KF-08 | Rekap | Harian, mingguan, bulanan, tahunan. Baris harian bisa diklik untuk membuka catatannya | U-09, U-10, U-13 |
| KF-09 | Unduh CSV | Empat periode terbuka rapi di Excel dan jumlahnya sama dengan layar | U-17 |
| KF-10 | Beranda | Untung bersih hari ini, minggu ini, bulan ini, tahun ini, dan grafik tujuh hari | U-18 |
| KF-11 | Kelola dan pilih cabang | Catatan dan upah bawaan terpisah per cabang. Pilihan terakhir diingat | U-19 |
| KF-12 | Kelola akun | Nama pengguna unik. Akun yang sedang dipakai atau pernah mencatat tidak bisa dihapus | U-20 |
| KF-13 | Analisis | Untung per bulan dan per tanggal, hari libur, hari terbaik, menu paling laku | U-21 |

Istilah "laba" di laporan sama dengan "untung" di layar. Laba kotor sama dengan untung barang. Layar memakai kata "untung" seperti acuan.

## 5. Halaman

Navigasi berada di sisi kiri pada layar lebar dan di bawah pada ponsel: Beranda, Catat Harian, Analisis, Data, Tutorial. Pemilih cabang selalu terlihat di atas. Di bawah 900 piksel susunan berubah ke mode ponsel seperti di `app.css`.

| Rute | Halaman | Isi pokok |
|---|---|---|
| `/masuk` | Masuk | Nama pengguna, kata sandi dengan tombol Lihat, ilustrasi lampu dan makanan |
| `/beranda` | Beranda | Salam, kartu hari ini (untung atau "Belum dicatat"), tiga kartu periode, grafik tujuh hari |
| `/catat?tanggal=` | Catat Harian | Navigasi tanggal, kartu per menu dengan tombol tambah dan kurang, upah, daftar pengeluaran lain, cek uang, bilah ringkasan, simpan, hapus |
| `/analisis?bulan=` | Per bulan & hari | Pilih tahun, kartu ringkasan, untung per bulan, menu paling laku, lalu rincian satu bulan per tanggal |
| `/rekap` | Rekap mingguan / tahunan | Pilih periode, kartu ringkasan, tabel dengan baris TOTAL, tabel per menu, Unduh CSV |
| `/data/menu` | Menu | Daftar bergambar, tambah, ubah, hapus, pratinjau untung per porsi |
| `/data/kategori` | Kategori | Tambah, ubah, hapus. Mengubah nama ikut mengubah menu yang memakainya |
| `/data/cabang` | Cabang | Tambah, ubah, hapus, pakai |
| `/data/admin` | Admin | Tambah, ubah nama atau kata sandi, hapus |
| `/tutorial` | Tutorial | Delapan langkah, contoh hitungan, arti kolom, tanya jawab |

Perilaku penting:

- Bawa kosong untuk semua menu berarti libur. Tombol Simpan mati dan upah tidak dihitung.
- Sisa lebih besar dari bawa menandai kotaknya merah dan mematikan Simpan.
- Tombol Enter pindah ke isian berikutnya dan tidak menyimpan.
- Bila Bawa terisi dan Sisa masih kosong, minta pengguna mengisinya. Ketik 0 bila habis. Jangan menganggapnya 0 diam-diam.
- Bila simpan gagal karena jaringan, isian tetap ada dan muncul tombol "Coba lagi". Pesan berhasil hanya muncul setelah server menjawab.
- Berpindah tanggal atau halaman saat ada isian yang belum disimpan meminta konfirmasi.
- Target sentuh minimal 44 piksel. Fokus papan ketik terlihat. Grafik punya tabel sebagai pendamping.

## 6. Aturan bisnis

### Rumus

- Laku = bawa − sisa
- Omzet = jumlah laku × harga jual
- Setoran = jumlah laku × harga setor
- Untung barang = omzet − setoran
- Pengeluaran = upah + jumlah pengeluaran lain
- **Untung bersih = untung barang − pengeluaran**
- Uang masuk = QRIS + tunai. Selisih kas = uang masuk − omzet

Selisih kas hanya informasi. Bila QRIS atau tunai kosong, selisihnya kosong dan statusnya "Belum diperiksa". Untuk rekap, uang masuk menjumlahkan nilai yang terisi, selisih kas hanya memakai hari yang keduanya terisi, dan jumlah hari yang belum diperiksa ikut ditampilkan.

### Contoh wajib

| Menu | Bawa | Sisa | Laku | Jual | Setor |
|---|---:|---:|---:|---:|---:|
| Sate | 40 | 10 | 30 | 3.000 | 2.000 |
| Nasi | 25 | 5 | 20 | 5.000 | 3.500 |

Omzet 190.000, setoran 130.000, untung barang 60.000. Upah 25.000 dan arang 7.000 membuat untung bersih **28.000**. Tunai 120.000 dan QRIS 68.000 berarti kurang 2.000. Setelah sisa sate dikoreksi menjadi 12, untung bersih menjadi **26.000**.

### Tanggal dan periode

- Hari ini dihitung di zona Asia/Jakarta. Server Vercel berjalan dalam UTC, jadi jangan memakai tanggal server langsung. Buat satu fungsi `hariIni()` yang jamnya bisa diganti saat tes.
- Minggu dimulai Senin. Bulan dan tahun mengikuti kalender.
- Rekap mingguan dibatasi bulan yang dipilih. Minggu yang terpotong hanya menjumlahkan tanggal di bulan itu, sama seperti acuan.
- Tanggal kosong di antara catatan pertama dan terakhir berstatus LIBUR. Tanggal di luar rentang itu berstatus NANTI. Keduanya tidak mengurangi laba.
- Rata-rata dibagi jumlah hari jualan. Pembulatan memakai setengah menjauhi nol, termasuk untuk nilai negatif. `Math.round` di JavaScript membulatkan −2,5 menjadi −2, jadi perlu fungsi sendiri.

### Menyimpan catatan

1. Periksa sesi dan isian. Minimal satu menu punya bawa lebih dari 0. Menu dengan bawa 0 tidak disimpan.
2. Buka transaksi database dan kunci pasangan cabang dan tanggal, misalnya dengan `pg_advisory_xact_lock`.
3. Bandingkan `diubahPada` dari formulir dengan yang tersimpan. Bila berbeda, bandingkan isinya. Isi yang sama persis berarti kiriman ulang setelah jaringan putus, jadi kembalikan catatan yang ada dengan status 200. Isi yang berbeda ditolak dengan status 409.
4. Pakai harga yang sudah tersimpan untuk menu yang sebelumnya ada di catatan itu. Pakai harga menu saat ini untuk baris baru.
5. Tulis pembelian, penjualan, retur, dan pengeluaran. Satu kegagalan membatalkan semuanya.
6. Kembalikan catatan hasil baca ulang dari database.

**Harga saat laku 0.** Simpan baris `detail_penjualan` untuk semua menu yang dibawa, termasuk yang laku 0. Dengan begitu harga jualnya tidak hilang saat catatan dikoreksi. Uji kasusnya: simpan sate bawa 10 sisa 10, naikkan harga menjadi 3.500, lalu koreksi sisa menjadi 6. Omzet harus 12.000, bukan 14.000.

### Data master

- Kode menu dibuat otomatis `MN-001` dan seterusnya, boleh diganti saat menambah, dan disimpan dalam huruf besar. Setelah itu kode tidak bisa diubah.
- Harga jual tidak boleh lebih kecil dari harga setor.
- Pilihan gambar: nasi, sate, bacem, gorengan, kepala, sosis, mie, telur, minuman, lainnya.
- Kode cabang 2 sampai 5 huruf atau angka. Cabang terakhir dan cabang yang punya catatan tidak bisa dihapus.
- Nama pengguna 3 sampai 30 karakter berisi huruf kecil, angka, titik, dan garis bawah.
- Nama menu, kategori, cabang, dan akun dianggap sama walau huruf besar dan kecilnya berbeda. PostgreSQL membedakannya secara bawaan, jadi pakai indeks unik pada `lower(...)`.

## 7. Tampilan

Pakai huruf Plus Jakarta Sans dari paket `@fontsource`, sudut kartu 18 piksel, dan ukuran dari `app.css`. Semua warna ditaruh di satu berkas `src/styles/tema.css` sebagai variabel. Komponen dan grafik hanya memakai variabel itu.

| Variabel | Palet baru | Palet acuan |
|---|---|---|
| `--bg` | `#F4F8F9` | `#FAF6F1` |
| `--surface-2` | `#E8F0F2` | `#F5EEE6` |
| `--line` | `#D9E5E8` | `#EDE4D9` |
| `--accent` | `#0E6E83` | `#E2700E` |
| `--accent-2` | `#0A5667` | `#C95F06` |
| `--accent-soft` | `#DDF0F4` | `#FDEEDD` |
| `--accent-terang` (menu aktif di latar gelap) | `#4FC3D9` | `#E2700E` |
| `--dark` | `#10242B` | `#221B16` |
| `--dark-2` | `#1B343D` | `#30271F` |

Hijau untung `#23884F`, merah rugi `#C63D2F`, dan warna gambar makanan sama di kedua palet. Sediakan keduanya lewat atribut `data-tema="baru"` atau `data-tema="acuan"` pada elemen `<html>`. Bawaannya `baru`. Tidak perlu tombol ganti tema di layar.

## 8. Arsitektur

```mermaid
flowchart TD
  P["Ponsel pengelola"] --> UI["React + Vite"]
  UI -->|HTTPS /api| API["Vercel Function + Hono"]
  API --> A["Better Auth: sesi"]
  API --> V["Zod + layanan keuangan"]
  V --> D["Drizzle ORM"]
  A --> D
  D --> N["Neon PostgreSQL"]
```

```text
api/index.ts          satu fungsi Vercel yang menjalankan aplikasi Hono
server/               rute, layanan, repositori, sesi, dan skema Drizzle
shared/domain/        rumus, tanggal, pembulatan. Tanpa akses jaringan atau database
shared/kontrak/       skema Zod dan tipe yang dipakai klien dan server
src/                  halaman, komponen, tema, dan klien API
drizzle/              migrasi
scripts/              isi data demo, buat akun, data uji 365 hari
tests/                unit, integrasi, e2e
docs/                 progres, log AI, hasil uji, panduan
```

Keputusan teknis:

- **Satu fungsi Vercel.** Semua rute lewat `api/index.ts`, karena paket Hobby membatasi jumlah fungsi per deployment. `vercel.json` mengarahkan `/api/*` ke fungsi itu dan rute lain ke `index.html`.
- **Driver `pg` lewat TCP.** Driver yang sama dipakai di PostgreSQL lokal, CI, dan Neon. Driver HTTP Neon tidak dipakai karena tidak mendukung transaksi interaktif. Runtime memakai alamat Neon yang ber-pool, migrasi memakai alamat langsung.
- **Pengembangan tanpa Neon.** Mesin Claude Code cloud sudah membawa PostgreSQL 16 yang dinyalakan dengan `service postgresql start`. Semua tes dan pengembangan memakai database lokal ini. Jaringannya belum tentu membuka Neon, jadi jangan bergantung padanya.
- **Wilayah.** Fungsi Vercel dan Neon sama-sama di Singapura.
- **Impor modul server.** Fungsi Vercel berjalan sebagai ESM. Tulis akhiran `.js` pada impor relatif di `api/`, `server/`, dan `shared/`, dan jangan memakai alias path di sana. Periksa dengan deployment sungguhan di Milestone 4.

### Database

Dua belas tabel usaha dengan kunci alami, sama seperti acuan, ditambah tabel milik Better Auth.

| Tabel | Kunci utama | Kolom lain |
|---|---|---|
| `cabang` | `kode_cabang` | `nama_cabang` unik, `alamat` |
| `pengaturan` | `kode_cabang` FK | `upah_harian` bawaan 50.000 |
| `admin` | `username` | `nama_lengkap`, `id_autentikasi` FK unik ke pengguna Better Auth, `dibuat_pada` |
| `kategori_menu` | `nama_kategori` | |
| `menu` | `kode_menu` | `nama_kategori` FK, `nama_menu` unik, `harga_beli`, `harga_jual`, `gambar` |
| `pembelian` | `no_pembelian` | `kode_cabang`, `username`, `tanggal` |
| `detail_pembelian` | `no_pembelian`, `kode_menu` | `qty` > 0, `harga_beli` |
| `penjualan` | `no_nota` | `kode_cabang`, `username`, `tanggal`, `uang_qris` dan `uang_tunai` boleh NULL, `diubah_pada` |
| `detail_penjualan` | `no_nota`, `kode_menu` | `qty` ≥ 0, `harga_jual`, `harga_beli` |
| `retur` | `no_retur` | `kode_cabang`, `username`, `tanggal` |
| `detail_retur` | `no_retur`, `kode_menu` | `qty` > 0, `harga_beli` |
| `pengeluaran` | `no_pengeluaran` | `kode_cabang`, `username`, `tanggal`, `kategori` UPAH atau LAINNYA, `keterangan`, `nominal` > 0 |

- `harga_beli` adalah harga setor ke pusat. Uang disimpan sebagai BIGINT.
- `pembelian`, `penjualan`, dan `retur` punya UNIQUE (`kode_cabang`, `tanggal`). `pengeluaran` berindeks pada pasangan yang sama.
- Nomor transaksi: `PB-ARP-261204`, `PJ-ARP-261204`, `RT-ARP-261204`, dan `KL-ARP-261204-1`. Urutkan pengeluaran menurut angka terakhirnya, bukan sebagai teks, karena `-10` akan mendahului `-2`.
- Semua FK memakai ON UPDATE CASCADE. FK dari detail ke induknya ON DELETE CASCADE. FK ke master ON DELETE RESTRICT.
- `diubah_pada` berpresisi milidetik supaya nilainya tidak berubah saat melewati JavaScript.
- Kolom `tanggal` dibaca sebagai teks `YYYY-MM-DD`. Hasil `SUM` dari PostgreSQL datang sebagai teks, jadi ubah ke angka di repositori.
- Jumlahkan pengeluaran per hari sebelum digabung dengan rincian menu supaya biaya tidak berlipat.

### API

Semua respons JSON memakai nama kolom acuan. Cabang aktif dikirim lewat header `X-Cabang`. Bila kosong, dipakai cabang pertama.

| Metode dan rute | Fungsi |
|---|---|
| `/api/auth/*` | Better Auth: masuk, keluar, sesi |
| `GET /api/saya` | Akun yang sedang masuk |
| `GET /api/beranda` | Data beranda |
| `GET, PUT, DELETE /api/harian?tanggal=` | Baca, simpan, hapus catatan satu hari |
| `GET /api/rekap?periode=&dari=&sampai=` | `harian`, `mingguan`, `bulanan`, `tahunan` |
| `GET /api/rekap/csv` | Parameter sama dengan rekap |
| `GET /api/analisis?tahun=` dan `GET /api/analisis/bulan?bulan=2026-11` | Analisis tahun dan bulan |
| `GET /api/analisis/csv?bulan=` | Tabel harian satu bulan |
| `/api/menu`, `/api/kategori`, `/api/cabang`, `/api/admin` | GET, POST, PUT `/:kunci`, DELETE `/:kunci` |
| `GET /api/menu/kode-berikutnya` | Kode menu otomatis |

Isi `PUT /api/harian`:

```json
{
  "tanggal": "2026-12-29",
  "diubahPada": null,
  "items": [
    { "kodeMenu": "MN-002", "bawa": 40, "sisa": 10 },
    { "kodeMenu": "MN-001", "bawa": 25, "sisa": 5 }
  ],
  "upahHarian": 25000,
  "pengeluaranLain": [{ "keterangan": "Arang", "nominal": 7000 }],
  "uangTunai": 120000,
  "uangQris": 68000
}
```

Kesalahan berbentuk `{ "pesan": "...", "kesalahan": { "namaKolom": "..." } }`. Kode 400 untuk isian salah, 401 tanpa sesi, 404 tidak ditemukan, 409 untuk bentrok atau aturan hapus, dan 500 tanpa rincian internal.

### Masuk dan akun

- Better Auth dengan plugin username. Plugin ini tetap meminta email, jadi server mengisi alamat internal yang tidak ditampilkan, misalnya `admin@angkringan.invalid`.
- Sesi berlaku 90 hari dan diperpanjang otomatis setiap dipakai. Pengguna yang rutin membuka aplikasi tidak perlu masuk lagi. Yang disimpan di perangkat adalah cookie sesi HttpOnly dan Secure, bukan kata sandi.
- Pendaftaran publik mati. Permintaan ke rute pendaftaran bawaan harus ditolak, dan tesnya wajib ada. Akun hanya dibuat lewat halaman Admin oleh pengguna yang sudah masuk, atau lewat skrip akun pertama.
- Data `admin` dan akun Better Auth dibuat, diubah, dan dihapus bersama. Bila salah satu gagal, tidak boleh ada sisa.
- Mengganti kata sandi atau menghapus akun mengakhiri semua sesi akun itu. Jangan menyalakan cache sesi di cookie supaya pencabutan langsung berlaku.
- Batasi percobaan masuk, dengan penghitung di database karena memori fungsi tidak menetap.
- Pesan gagal masuk selalu "Username atau password salah."

### Berkas CSV

- Baris pertama `sep=;`, pemisah titik koma, akhir baris CRLF, dan UTF-8 dengan BOM.
- Isi label memakai tanda hubung biasa, misalnya `23-29 Nov 2026`, karena Excel dapat salah membaca tanda pisah panjang.
- Angka tanpa titik ribuan dan tanpa "Rp". Nilainya angka jadi, bukan rumus Excel, supaya sama di semua aplikasi.
- Setiap angka harus jelas asalnya. Berkas rekap dan analisis bulan memakai susunan yang sama:
  - Kepala: judul, cabang, periode, sumber, waktu dibuat, satuan, dan hasil pemeriksaan.
  - A. Hasil akhir: omzet sampai untung bersih, dengan cara menghitungnya di dalam kurung. Rekap ditambah cek uang, analisis ditambah ringkasan bulan.
  - B. Rincian per periode atau per tanggal, dengan baris "Cara hitung" di atas judul kolom, baris terakhir TOTAL, serta kolom Tanda dan Keterangan.
  - C. Asal omzet dan setoran per menu, memakai harga saat dicatat. Menu yang harganya pernah berubah ditulis sekali untuk tiap harga, sehingga laku dikali harga selalu tepat.
  - D. Asal upah dan pengeluaran lain. Pengeluaran lain ditulis satu per satu beserta tanggalnya.
  - E. Pemeriksaan: setiap total dihitung ulang dari bagian lain, lalu ditulis COCOK atau TIDAK COCOK.
  - F. Arti tanda yang muncul di berkas itu.
- Kolom rekap: periode, Hari dicatat, Bawa, Sisa, Laku, Omzet, Setor ke pusat, Untung barang, Upah, Pengeluaran lain, Untung bersih, Uang QRIS, Uang tunai, Uang masuk, Selisih kas, Tanda, Keterangan.
- Kolom analisis bulan: Tanggal, Status, jumlah laku tiap menu, Total laku, Omzet, Setor ke pusat, Untung barang, Upah, Pengeluaran lain, Untung bersih, Tanda, Keterangan. Hari libur dikosongkan, bukan 0.
- CSV tidak bisa menyimpan warna, huruf tebal, atau lebar kolom. Penjelasan panjang ditaruh di kolom pertama dan terakhir supaya kolom angka tetap sempit.
- Nama berkas: `rekap-mingguan-arp-2026-11-01_sd_2026-11-30.csv` dan `analisis-arp-2026-11.csv`.
- Teks yang diawali `=`, `+`, `-`, atau `@` diberi tanda kutip tunggal di depan supaya tidak dijalankan sebagai rumus. Begitu juga teks seperti `10-12`, supaya tidak diubah menjadi tanggal. Angka negatif tetap angka.

### Data demo

Isi dari `referensi/database/data-demo-mysql.sql`: 134 hari jualan, 1 Juli sampai 30 November 2026. Salin datanya ke berkas seed di repo supaya aplikasi tidak bergantung pada folder referensi. Data ini adalah data demo, kecuali 26 Oktober yang berasal dari catatan Excel. Tulis "data demo" di mana pun angkanya dipakai.

| Bulan 2026 | Hari jualan | Libur | Untung bersih |
|---|---:|---:|---:|
| Juli | 28 | 3 | 2.245.500 |
| Agustus | 27 | 4 | 2.532.500 |
| September | 25 | 5 | 2.299.000 |
| Oktober | 28 | 3 | 2.941.500 |
| November | 26 | 4 | 2.864.000 |
| **Jumlah** | **134** | **19** | **12.882.500** |

Akun demo bernama `admin` dan `pengelola`. Kata sandinya diambil dari variabel saat skrip dijalankan dan tidak ditulis di repo.

## 9. Milestone

Kerjakan berurutan. Satu milestone menghasilkan satu PR. Tanggal adalah target dan boleh lebih cepat. Bila terlambat, dahulukan Milestone 1 sampai 7 karena mencakup alur utama yang dinilai.

### Milestone 1: Fondasi dan kerangka (28–29 Desember)

- Siapkan proyek dengan stack di AGENTS.md, struktur folder bagian 8, `.gitignore` (termasuk `/referensi/` dan `.env*` kecuali `.env.example`), dan versi Node serta pnpm yang dipatok.
- Buat `tema.css`, komponen dasar (tombol, kartu, isian, modal, toast, konfirmasi, keadaan memuat, kosong, dan gagal), serta gambar menu sebagai komponen.
- Buat kerangka navigasi dan semua rute dengan halaman kosong berjudul benar. Tambahkan rute `GET /api/sehat`.
- Buat CI GitHub Actions: instal, lint, typecheck, tes, build, dan PostgreSQL sebagai layanan tes.
- Mulai `docs/progress.md` dan `docs/ai-log.md`. Tulis cara menjalankan di README.

**Selesai bila** clone baru bisa menjalankan `pnpm install && pnpm dev`, CI lulus, dan kerangka pada 390 serta 1280 piksel cocok dengan acuan.

### Milestone 2: Rumus dan tanggal (29 Desember)

- Tulis `shared/domain`: hitungan per menu, ringkasan hari, penjumlahan periode, selisih kas, status hari, label periode, dan pembulatan.
- Tulis skema Zod untuk semua isian.
- Tulis driver kecil `pnpm driver:rumus` yang mencetak contoh bagian 6. Ini dipakai sebagai bukti integrasi bottom-up di laporan.

**Selesai bila** contoh 28.000 dan 26.000, sepuluh nilai U-11, U-16, hari rugi, pergantian tahun, dan pembulatan negatif lulus sebagai tes unit.

### Milestone 3: Database dan layanan (29–30 Desember)

- Tulis skema Drizzle, migrasi, skrip data demo, dan repositori.
- Tulis layanan simpan, baca, hapus, rekap, beranda, dan analisis. Belum perlu rute HTTP.
- Tulis tes pembanding yang mencocokkan hasil layanan dengan `referensi/pembanding/*.json`. Salin berkas pembandingnya ke `tests/pembanding/` supaya CI bisa memakainya.

**Selesai bila** semua pembanding cocok, kegagalan paksa di tengah penyimpanan tidak meninggalkan data, simpan bersamaan menghasilkan satu catatan, dan kasus harga saat laku 0 lulus.

### Milestone 4: Akun, cabang, dan versi online pertama (30–31 Desember)

- Pasang Better Auth, halaman masuk, keluar, dan pelindung semua rute API.
- Buat halaman Admin, halaman Cabang, dan pemilih cabang.
- Siapkan `vercel.json`, skrip akun pertama, dan workflow manual `data-demo.yml` untuk mengisi database demo.
- Migrasi dijalankan pada build produksi Vercel sebelum `pnpm build`.
- Tulis langkah pemilik repo di `docs/panduan-deploy.md`: membuat proyek Neon dan Vercel, mengisi variabel bagian 11, lalu menjalankan workflow data demo.

**Selesai bila** U-01, U-14, U-19 bagian cabang, dan U-20 lulus, pendaftaran publik ditolak, sesi bertahan setelah peramban ditutup, dan alamat produksi bisa dipakai masuk. Bila akun Vercel atau Neon belum siap, tandai bagian online sebagai tertunda dan lanjutkan.

### Milestone 5: Data menu (31 Desember)

- Buat halaman Menu dan Kategori beserta rutenya, termasuk pilihan gambar dan pratinjau untung.
- Terapkan semua larangan hapus dan pesan kesalahannya.

**Selesai bila** U-02 lulus, dan tambah, ubah, serta hapus bisa dilakukan dari ponsel.

### Milestone 6: Catat Harian (1–2 Januari)

- Buat halaman Catat Harian lengkap dengan pratinjau hitungan, daftar pengeluaran, cek uang, koreksi, hapus, konflik, dan kirim ulang.

**Selesai bila** U-03 sampai U-08, U-15, U-16, dan U-19 lulus lewat layar pada lebar ponsel.

### Milestone 7: Beranda, rekap, dan CSV (2–3 Januari)

- Buat Beranda dengan grafik, Rekap empat periode, dan unduhan CSV.
- Abaikan respons lama bila pengguna mengganti periode dengan cepat.

**Selesai bila** U-09, U-10, U-17, dan U-18 lulus, serta jumlah di CSV sama dengan layar.

### Milestone 8: Analisis dan Tutorial (3 Januari)

- Buat halaman Analisis tahun dan bulan, unduhan CSV bulanan, dan halaman Tutorial dengan teks yang sudah disesuaikan.

**Selesai bila** U-21 lulus dan angka data demo sama dengan tabel bagian 8.

### Milestone 9: Uji menyeluruh (4 Januari)

- Jalankan U-01 sampai U-21 kecuali U-12 pada versi online atau lokal yang sama commit-nya. Catat di `docs/tests/hasil-uji.md`.
- Ukur U-13 dengan data 365 hari pada database uji. Isi M1, M3, M4, M5, dan M6.
- Bandingkan setiap halaman dengan acuan pada 390 dan 1280 piksel. Perbaiki yang berbeda di luar bagian 3.
- Periksa keamanan: rute tanpa sesi, pendaftaran, rahasia di bundel browser, dan pesan kesalahan.

**Selesai bila** tidak ada kesalahan laba, kehilangan data, atau akses tanpa izin yang masih terbuka.

### Milestone 10: Uji pengelola, rilis, dan bahan laporan (5–7 Januari)

- Siapkan lembar U-12 dan M2. Pengujiannya dilakukan manusia bersama pengelola. Bila belum bisa, tulis "belum diuji".
- Perbaiki temuan, lalu ulangi uji yang terkait.
- Tulis `docs/panduan-pengguna.md` dan ambil tangkapan layar setiap fungsi dengan data demo ke `docs/bukti/`.
- Cocokkan ERD, arsitektur, dan dua sequence diagram di laporan dengan kode akhir. Tulis perbedaannya di `docs/untuk-laporan.md`.
- Buat tag `v1.0.0` pada commit yang sudah online dan lulus uji cepat.

**Selesai bila** orang lain bisa membuka alamat aplikasi, masuk, mencatat, mengoreksi, melihat rekap, mengunduh CSV, dan keluar dengan mengikuti panduan.

## 10. Kasus uji

Pakai database uji yang terpisah dari data demo. Kembalikan data awal sebelum tiap kasus, kecuali U-08 yang melanjutkan U-07.

| Kode | Langkah | Hasil yang diharapkan |
|---|---|---|
| U-01 | Masuk, keluar, buka ulang rekap | Diminta masuk. Data tidak tampil |
| U-02 | Buat menu sate, lalu pakai kode yang sama | Hanya ada satu menu dengan kode itu |
| U-03 | Bawa 40 sisa 41. Lalu tanggal besok dengan isian sah | Keduanya ditolak dan kolomnya ditandai |
| U-04 | Simpan contoh bagian 6 | Omzet 190.000, setoran 130.000, laba 28.000 |
| U-05 | Ganti arang 7.000 menjadi arang 5.000 dan parkir 2.000 | Dua rincian, biaya 32.000, laba 28.000 |
| U-06 | Tunai 190.000 dan QRIS kosong, simpan, buka ulang. Lalu isi QRIS 0 | Dari belum diperiksa menjadi pas |
| U-07 | Koreksi sisa sate menjadi 12 | Satu catatan, 28 sate laku, laba 26.000 |
| U-08 | Setelah U-07, ubah harga jual sate menjadi 3.500 | Catatan lama tetap 3.000 dan laba 26.000 |
| U-09 | Laba Senin 26.000, Selasa 14.000, Senin berikutnya 8.000 dalam bulan yang sama | Minggu pertama 40.000, minggu kedua 8.000 |
| U-10 | Laba 31 Desember 2025 10.000 dan 1 Januari 2026 15.000 | Hari, bulan, dan tahun terpisah |
| U-11 | Sate 40, jual 3.000, setor 2.000, upah 10.000. Sisa 0, 5, 10, 15, 20, 25, 30, 35, 39, 40 | Laba dalam ribuan: 30, 25, 20, 15, 10, 5, 0, −5, −9, −10 |
| U-12 | Pengelola mengisi lima menu, upah, dan satu biaya di ponsel | Tersimpan dalam 300 detik tanpa bantuan |
| U-13 | Buka rekap 365 hari sepuluh kali | Minimal sembilan kali selesai dalam 3 detik |
| U-14 | Tanpa sesi, baca dan simpan lewat halaman dan API | Empat percobaan ditolak dan data utuh |
| U-15 | Putuskan jaringan setelah mengirim, lalu kirim ulang. Lima tanggal | Satu catatan lengkap per tanggal |
| U-16 | Masukkan catatan 26 Oktober 2026 | Omzet 350.000, setoran 241.000, laba 9.000, uang lebih 105.000 |
| U-17 | Unduh CSV empat periode dari data U-09, buka di Excel | Empat berkas terbuka. Minggu pertama 40.000 |
| U-18 | Simpan contoh bagian 6 untuk hari ini, buka beranda | Hari, minggu, bulan, dan tahun ini masing-masing 28.000 |
| U-19 | Tambah cabang kedua, simpan contoh di sana | Laba 28.000 hanya di cabang kedua |
| U-20 | Tambah akun, masuk dengan akun itu, coba hapus akun sendiri | Bisa masuk. Penghapusan ditolak |
| U-21 | Simpan contoh pada 1 dan 3 Januari 2027, buka analisis Januari | Laba 56.000, 2 Januari Libur, sate 60 porsi |

U-21 memakai tanggal yang mungkin belum terjadi. Jalankan dengan jam tes yang diatur ke 4 Januari 2027 bila perlu.

| Metrik | Rumus | Target |
|---|---|---|
| M1 Akurasi | Hasil tepat U-11 ÷ 10 | 100% |
| M2 Durasi pencatatan | Detik dari halaman siap sampai tersimpan pada U-12 | ≤ 300 |
| M3 Waktu tampil rekap | Percobaan U-13 ≤ 3 detik ÷ 10 | ≥ 90% |
| M4 Penolakan akses | Penolakan U-14 ÷ percobaan | 100% |
| M5 Keutuhan catatan | Tanggal utuh U-15 ÷ 5 | 100% |
| M6 Kelulusan uji | Kasus lulus ÷ kasus dijalankan | 100% |

## 11. Lingkungan dan rahasia

| Nama | Tempat | Isi |
|---|---|---|
| `DATABASE_URL` | Vercel Production | Alamat Neon ber-pool |
| `DATABASE_URL_MIGRASI` | Vercel Production, GitHub Actions Secrets | Alamat Neon langsung |
| `BETTER_AUTH_SECRET` | Vercel Production, GitHub Actions Secrets | Teks acak minimal 32 karakter. Nilainya sama di keduanya |
| `BETTER_AUTH_URL` | Vercel Production | Alamat produksi |
| `SANDI_AKUN_DEMO` | GitHub Actions Secrets | Kata sandi akun demo |
| `IZINKAN_DATA_DEMO` | GitHub Actions Variables | `ya` hanya untuk database demo |

- Lingkungan Claude Code cloud tidak perlu rahasia produksi. Pengembangan memakai database lokal dan rahasia acak di `.env.local`.
- Skrip data demo menolak berjalan bila `IZINKAN_DATA_DEMO` bukan `ya` atau database sudah berisi catatan. Mengosongkan ulang memerlukan pilihan reset yang ditulis jelas pada workflow.
- Vercel Hobby hanya menerima commit yang dibuat pemilik akun Vercel bila repo private. Deployment pratinjau dari commit agent bisa terblokir. Itu bukan kesalahan kode. Yang perlu berhasil adalah deployment produksi setelah PR digabung oleh pemilik repo. Bila masih terblokir, periksa penulis commit dan sambungan GitHub di akun Vercel.
- Vercel Hobby untuk pemakaian pribadi dan nonkomersial. Cukup untuk tugas kuliah, tetapi tidak untuk operasional usaha.

## 12. Setelah UAS

Sebelum dipakai usaha sungguhan: buat database baru tanpa data demo, ganti semua akun demo, pilih hosting yang mengizinkan pemakaian komersial, siapkan cadangan rutin yang sudah dicoba dipulihkan, dan sepakati aturan barang rusak, konsumsi sendiri, serta lapak yang tutup lewat tengah malam. Bagian ini tidak dikerjakan pada Milestone 1 sampai 10.

## 13. Bahan pengumpulan UAS

| Bagian laporan | Bukti dari repo |
|---|---|
| Bab III, perancangan | Skema Drizzle, tangkapan layar, `docs/untuk-laporan.md` |
| Bab IV, integrasi dan pengujian | Driver rumus, tes pembanding, `docs/tests/hasil-uji.md` |
| Bab V, kualitas dan metrik | Nilai M1 sampai M6 dan hasil CI |
| Bab VI, pengelolaan proyek | Riwayat PR, `docs/progress.md` |
| Bab VII, hasil | Alamat aplikasi, tangkapan layar, panduan pengguna |
| Dokumentasi AI | `docs/ai-log.md` |

Urutan demo: masuk, catat contoh hari ini, tunjukkan kurang kas, koreksi, coba sisa melebihi bawa, buka rekap dan unduh CSV, buka analisis tahun 2026, lalu keluar. Pada Januari 2027 Beranda dan Analisis membuka tahun 2027 yang masih kosong, jadi pilih tahun 2026 untuk memperlihatkan data demo.

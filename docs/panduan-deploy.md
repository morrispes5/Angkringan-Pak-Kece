# Panduan memasang versi online

Dikerjakan sekali oleh pemilik repo, sekitar tiga puluh menit. Setelah itu, setiap PR yang digabung ke `main` otomatis naik ke versi online.

**Jangan menempelkan alamat database atau kata sandi di chat, PR, issue, atau tangkapan layar.** Repo ini bisa dibaca umum. Nilainya hanya diisi di halaman pengaturan Vercel dan GitHub.

## 1. Buat database di Neon

1. Masuk ke https://console.neon.tech lalu pilih **New project**.
2. Region: **AWS Asia Pacific 1 (Singapore)**. Harus sama dengan wilayah Vercel supaya aplikasinya cepat.
3. Setelah proyek jadi, tekan **Connect**. Salin dua alamat ke catatan pribadi:
   - Dengan **Connection pooling menyala**. Alamatnya memuat `-pooler`. Ini untuk `DATABASE_URL`.
   - Dengan **Connection pooling mati**. Ini untuk `DATABASE_URL_MIGRASI`.

## 2. Siapkan dua nilai lain

- `BETTER_AUTH_SECRET`: teks acak minimal 32 karakter, untuk menandatangani cookie masuk. Buat dengan pengelola kata sandi atau perintah ini:

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
  ```

- `SANDI_AKUN_DEMO`: kata sandi untuk akun `admin` dan `pengelola`, minimal 8 karakter. Aplikasinya terbuka di internet, jadi pilih yang sulit ditebak.

## 3. Pasang di Vercel

1. Masuk ke https://vercel.com memakai akun GitHub pemilik repo, pilih **Add New → Project**, lalu impor repo ini.
2. Jangan ubah pengaturan build. Semuanya sudah ditulis di `vercel.json`.
3. Buka **Environment Variables**. Isi empat baris ini, dan centang **Production saja**:

   | Nama | Isi |
   |---|---|
   | `DATABASE_URL` | Alamat Neon dengan pooling |
   | `DATABASE_URL_MIGRASI` | Alamat Neon tanpa pooling |
   | `BETTER_AUTH_SECRET` | Teks acak dari langkah 2 |
   | `BETTER_AUTH_URL` | Alamat aplikasinya, misalnya `https://angkringan-pak-kece.vercel.app` |

4. Tekan **Deploy**. Tabel di database dibuat otomatis sebelum aplikasi dibangun.
5. Lihat alamat di bagian **Domains**. Bila berbeda dari `BETTER_AUTH_URL`, betulkan nilainya di **Settings → Environment Variables**, lalu buka **Deployments** dan pilih **Redeploy**.

## 4. Isi data demo lewat GitHub

1. Di repo, buka **Settings → Secrets and variables → Actions**.
2. Pada tab **Secrets**, tambahkan `DATABASE_URL_MIGRASI` dan `SANDI_AKUN_DEMO`.
3. Pada tab **Variables**, tambahkan `IZINKAN_DATA_DEMO` dengan isi `ya`.
4. Buka tab **Actions → Data demo → Run workflow**. Biarkan pilihannya "Isi database yang masih kosong", lalu jalankan.

Untuk mengulang dari awal, misalnya sebelum presentasi, pilih "HAPUS SEMUA ISI database, lalu isi ulang" dan ketik `HAPUS`. Semua catatan, menu, cabang, dan akun yang pernah ditambahkan ikut hilang.

Bila database itu nanti dipakai untuk catatan sungguhan, hapus variabel `IZINKAN_DATA_DEMO` supaya isinya tidak bisa terhapus lewat workflow ini.

## 5. Periksa hasilnya

- [ ] Alamat aplikasi menampilkan halaman Masuk.
- [ ] Masuk sebagai `admin` berhasil, dan pemilih cabang menampilkan Cabang Arya Putra.
- [ ] Tutup peramban, buka lagi, dan aplikasinya tidak meminta masuk.
- [ ] Setelah keluar, membuka `/rekap` kembali ke halaman Masuk.

## Bila ada masalah

| Yang terlihat | Penyebab yang paling mungkin |
|---|---|
| "Terjadi kesalahan pada server" saat masuk | Ada variabel yang belum diisi. Namanya tertulis di Vercel, bagian **Logs** |
| "Permintaan ditolak karena alamat aplikasi tidak sesuai dengan pengaturan server" | `BETTER_AUTH_URL` tidak sama dengan alamat yang dibuka. Betulkan, lalu Redeploy |
| "Username atau password salah" padahal benar | Data demo belum diisi. Kerjakan langkah 4 |
| "Terlalu banyak percobaan masuk" | Lima kali mencoba dalam semenit. Tunggu satu menit |
| Build gagal pada `pnpm db:migrasi` | `DATABASE_URL_MIGRASI` salah atau belum dicentang untuk Production |
| Deployment pratinjau dari PR tidak bisa dipakai masuk | Memang begitu. Variabelnya hanya untuk Production |
| PR sudah digabung tetapi versi online belum berubah | Di Vercel buka **Deployments**, cari yang bertanda Production untuk commit terbaru di `main`. Bila tidak ada, buka deployment commit itu, tekan menu titik tiga, lalu **Promote to Production** |
| Setelah `BETTER_AUTH_SECRET` diganti semua orang diminta masuk lagi | Memang begitu. Cookie lama tidak berlaku lagi |

Vercel Hobby hanya untuk pemakaian pribadi dan nonkomersial. Cukup untuk tugas kuliah, tetapi tidak untuk operasional usaha.

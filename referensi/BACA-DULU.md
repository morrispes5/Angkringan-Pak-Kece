# Paket referensi

Salinan aplikasi Java (Spring Boot + MySQL) buatan Morriz yang ditulis ulang ke React dan Neon. Folder ini hanya acuan. Jangan dijalankan sebagai bagian aplikasi baru, jangan diimpor, dan jangan masuk ke branch `main`.

| Folder | Isi | Dipakai untuk |
|---|---|---|
| `kode/src/main/resources/static/` | Antarmuka asli: `css/app.css`, `js/views/*.js`, `js/gambar.js` (10 ilustrasi SVG), `js/icons.js` | Tampilan, teks, dan perilaku layar |
| `kode/src/main/java/` | Controller, service, repository | Aturan bisnis, urutan data, pesan kesalahan |
| `kode/src/test/` | Tes integrasi asli | Kasus uji yang perlu ditulis ulang |
| `database/data-demo-mysql.sql` | Skema MySQL 12 tabel dan data demo 134 hari, 1 Juli sampai 30 November 2026 | Sumber seed |
| `pembanding/*.json` | Respons API aplikasi asli terhadap data demo itu | Tes pembanding angka |
| `layar/hp-*.jpg`, `layar/desktop-*.jpg` | Tangkapan layar tiap halaman, lebar 390 dan 1280 piksel | Pembanding tampilan |

Yang sudah dibuang: pembuat berkas .xlsx (aplikasi baru memakai CSV), hash kata sandi, nama orang, dan dokumen lama. PRD lama sengaja tidak disertakan karena rumus untung bersihnya sudah tidak dipakai.

## Membaca berkas pembanding

- Berkas `harian-*`, `rekap-*`, dan `analisis-*` dibuat dengan data demo saja, cabang `ARP`.
- `rekap-*` memakai `dari` dan `sampai` yang tertulis di dalam berkasnya.
- Perbedaan bentuk yang disengaja di aplikasi baru: `pengeluaranLain` dan `keteranganLain` pada catatan harian menjadi daftar, ada `diubahPada`, dan uang yang kosong bernilai `null`. Bandingkan nilai lain persis sama.
- `dibuatPada` di `admin.json` adalah waktu impor. Abaikan.
- Teks "Excel" di layar asli menjadi "CSV" di aplikasi baru.
- Kalau berkas ini berbeda dari PRD.md, PRD.md yang berlaku.

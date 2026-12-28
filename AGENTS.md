# Aturan agent • UAS RPL Angkringan Pak Kece

Berlaku untuk seluruh repository. Baca sebelum mengubah apa pun. Tujuannya agar anggota atau agent lain dapat melanjutkan pekerjaan dari GitHub tanpa riwayat chat dan setiap perubahan memiliki bukti untuk UAS.

## 1. Acuan dan batas

- [Soal UAS di Drive](https://drive.google.com/file/d/153ORBb42JzuMuAdOeDthuQRXOmC71isf/view) adalah acuan akademik, khususnya bagian 5–12. Baca [PRD.md](PRD.md) untuk spesifikasi, milestone, matriks uji dan peta rubrik. [Rancangan awal](https://docs.google.com/document/d/1vz01JBTbDjxyISHAn-Bfsy6koOqCota-mLgMBw63HbM/edit) memuat WBS dan konteks. Jika soal tidak bisa dibuka, gunakan peta PRD dan tandai pemeriksaan sumber yang tertunda.
- Bedakan kewajiban dosen, pilihan tim dan asumsi bisnis. Laporkan konflik beserta dampaknya. Jangan mengubah kebutuhan, rumus setoran, stack, akses, anggaran atau cakupan diam-diam.
- Seluruh pekerjaan teknis harus dapat diulang di cloud dari GitHub. Gunakan React, Vite, TypeScript strict, Tailwind, shadcn/ui, Lucide, Recharts, Vercel Functions Node.js, REST, Better Auth, Zod, Drizzle, Neon PostgreSQL dan pnpm. Pertahankan satu repo dan satu cabang usaha.
- Tenggat 8 Januari 2027 pukul 23.59 WIB. Target internal 7 Januari. Jangan mengarang wawancara, anggota, kontribusi, hasil pengujian, status deployment atau persetujuan. Validasi UMKM dan peer review harus dilakukan manusia.

## 2. Sebelum coding

1. Verifikasi repo, remote, branch, HEAD, status perubahan dan PR yang sudah ada. Jangan menimpa pekerjaan orang lain. Jangan mencetak URL remote yang menyertakan kredensial.
2. Baca README, docs/progress.md, handoff terbaru untuk Issue terkait, keputusan dan hasil CI terakhir. Cocokkan catatan dengan keadaan kode. Jika repo baru, buat struktur minimum pada PR pertama. Jika file hilang dalam repo berjalan, periksa riwayat Git sebelum membangun ulang.
3. Pilih Issue dan milestone aktif. Pastikan tujuan, kriteria penerimaan, WBS, KF, kasus U dan risiko jelas. Gunakan referensi yang benar-benar ada. Bila GitHub tidak dapat ditulis, dokumentasikan kendala, jangan membuat nomor fiktif.
4. Gunakan branch terpisah seperti m04/123-simpan-harian dan satu tujuan per PR. Bila melanjutkan PR yang sama, gunakan branch tersebut. Jangan commit langsung ke main atau release. Hormati perubahan pengguna, hindari reset destruktif dan force push.
5. Gunakan devcontainer atau agent cloud dengan lockfile repo. Cek skrip yang tersedia di package.json. Setelah scaffold, gunakan pnpm install --frozen-lockfile. Untuk perubahan dependensi sertakan lockfile dan alasan. Jangan mensyaratkan aplikasi atau file di laptop pengguna.

## 3. Setiap kali kode berubah

**Satu perubahan logis yang menyentuh kode, tes, migration, dependensi, workflow atau konfigurasi wajib disertai handoff dan pembaruan progres dalam commit yang sama.** Buat entri baru untuk setiap perubahan logis, termasuk perbaikan lanjutan. Jangan menunggu akhir milestone. Perubahan dokumentasi murni tidak perlu membuat handoff berantai.

- Buat docs/handoffs/YYYY-MM-DD-HHmm-issue-slug.md dengan waktu WIB dan nama unik. Jangan menimpa handoff lama. Jika dua pekerjaan bersamaan, gunakan suffix berbeda.
- Perbarui docs/progress.md sebagai indeks singkat per Issue, dengan status, milestone, branch, handoff terbaru, tes, penghambat dan langkah selanjutnya. Pertahankan entri pekerjaan paralel.
- Tambah baris docs/ai-log.md untuk setiap sesi berbantuan AI. Tulis tanggal, alat, tujuan atau ringkasan prompt, hasil yang dipakai, perubahan, pemeriksa manusia dan bukti. Tandai pemeriksaan manusia yang belum terjadi sebagai tertunda.
- Sinkronkan docs/traceability.md bila hubungan kebutuhan, implementasi, tes atau bukti berubah. Bila kontrak atau struktur berubah, perbarui README, docs/design/ atau docs/decisions/ serta diagram dan migrasi yang relevan. Bila perilaku berubah, tambahkan atau sesuaikan tes.
- Sebelum pindah sesi, buat checkpoint meski pekerjaan belum selesai. Jika akses tersedia dalam lingkup tugas, push branch ke GitHub dan tautkan draft PR. Jika push gagal, simpan perubahan dan handoff di workspace, laporkan bahwa perubahan belum ada di GitHub serta penyebabnya. Jangan menganggap workspace sementara sebagai penyimpanan permanen.
- Catat SHA dasar sebelum commit. Setelah push, cantumkan SHA hasil dan URL CI di PR atau komentar Issue. Jangan memasukkan SHA commit ke dalam commit itu sendiri. Jangan memicu loop commit untuk memperbarui SHA.

## 4. Template handoff wajib

Salin isi blok ini ke file handoff baru. Ganti setiap isian. Tulis alasan bila suatu bagian tidak relevan. Tanpa bukti, jangan menandai pekerjaan selesai.

```md
# Handoff — judul perubahan

- Waktu WIB dan pelaksana atau alat —
- Milestone, WBS, Issue, KF, U, M dan bab UAS —
- Branch, SHA dasar dan PR jika tersedia —
- Status — IN_PROGRESS | BLOCKED | IN_REVIEW | DONE
- Tujuan dan kriteria penerimaan —
- Kondisi awal dan perubahan per file —
- Keputusan dan alasan —
- Dampak pada API, data, migrasi dan nama variabel lingkungan —
- Verifikasi — perintah, lingkungan, hasil aktual, status dan lokasi bukti
- Belum diuji, alasan dan cara mengujinya —
- Defect, risiko, cara rollback dan kendala akses —
- Bukti UAS dan entri log AI —
- Langkah pertama sesi berikutnya — perintah atau file spesifik dan hasil yang diharapkan
```

Format satu baris progres per Issue

```md
| Milestone | Issue | Status | Branch | Handoff | Tes dan bukti | Kendala | Berikutnya |
|---|---|---|---|---|---|---|---|
```

## 5. GitHub, rahasia dan rilis

- Ikuti pemisahan lingkungan pada PRD bagian 0. GitHub Actions Secrets untuk workflow, Codespaces Secrets atau secret store cloud untuk pengembangan, Vercel Environment Variables untuk runtime. Jangan mengasumsikan ketiganya saling menyalin.
- Catat hanya nama dan lingkup variabel. Jangan meminta nilai rahasia lewat chat. Jangan mencetak env, token, cookie, URL DB, data pengguna atau isi .env ke log, dokumentasi, issue, screenshot maupun artifact. Bila nilai belum tersedia, sebutkan nama dan lokasi konfigurasi yang diperlukan lalu lanjutkan pekerjaan independen.
- Gunakan hak minimum. CI PR biasa menggunakan DB sementara tanpa rahasia produksi. Jangan eksekusi kode PR tak tepercaya dengan akses istimewa. Tinjau perubahan workflow dan dependensi sebelum menjalankannya dengan rahasia.
- Pastikan target database benar sebelum migrasi. Dilarang menjalankan reset, seed, tes destruktif atau data simulasi pada data usaha. Jangan mengubah migrasi yang sudah diterapkan. Buat migrasi baru dan jelaskan pemulihannya.
- Jangan mengubah izin repo, menerbitkan data privat, melakukan merge atau rilis produksi tanpa kewenangan untuk tindakan tersebut. Ikuti alur rilis PRD. Konfirmasi keberhasilan dari status deployment dan smoke test. Commit atau build sukses saja belum membuktikan aplikasi dapat diakses.

## 6. Aturan bisnis dan tes

- Periksa sesi dan hak akses di server. Hitung ulang dari data sah, gunakan rupiah bulat dan tanggal usaha Asia/Jakarta. Tolak sisa berlebih, tanggal masa depan dan menu duplikat. Pertahankan null untuk pembayaran kosong, harga historis, transaksi atomik, versi dan keamanan kirim ulang.
- Jalankan pemeriksaan yang relevan setiap perubahan. Sebelum merge, jalankan pnpm lint, pnpm typecheck, pnpm test dan pnpm build setelah tersedia. Tambahkan pnpm test:integration untuk API, DB, sesi dan migrasi, serta pnpm test:e2e untuk alur pengguna. Catat perintah aktual bila nama skrip berbeda. Skrip yang belum tersedia berstatus BELUM DIUJI disertai tindak lanjut.
- Untuk perubahan finansial, validasi contoh omzet Rp190.000, setoran Rp130.000, laba Rp28.000, koreksi Rp26.000 dan kasus rugi. Untuk integrasi, uji rollback, perubahan serentak, akses tanpa sesi dan pengiriman ulang. U-12 memerlukan pengelola nyata.
- Catat kasus, SHA yang diuji, waktu, perangkat, input, ekspektasi, aktual, status dan bukti tersamarkan di docs/tests/. Gunakan LULUS, GAGAL, BELUM DIUJI atau TERBLOKIR. Buka defect untuk kegagalan dengan reproduksi, dampak, PIC, perbaikan dan uji ulang. Jangan menghapus tes gagal untuk meloloskan CI.

## 7. Pemeriksaan UAS sebelum menyelesaikan PR

- [ ] Pertemuan 9–10. Urutan integrasi, driver, defect dan dua sequence diagram sesuai kode, termasuk jalur alternatif.
- [ ] Pertemuan 11–12. Atribut yang terpengaruh ditinjau. Catat bukti review, tindak lanjut, metrik terkait serta interpretasinya jika ada pengukuran.
- [ ] Pertemuan 13–14. Perubahan usaha, biaya, jadwal, RACI, risiko dan kontribusi dicatat jika terpengaruh.
- [ ] Tautkan Issue, handoff, progres, catatan AI, hasil CI dan bukti UAS di PR. Tulis bagian yang tidak relevan beserta alasannya. Untuk perubahan di luar docs, docs-check harus memeriksa handoff dan progres.
- [ ] Sebelum penyerahan, periksa seluruh rubrik PRD bagian 8 dan bagian 10–11 soal. Pastikan akses penilai, sumber, panduan, PDF, slide, demo, bukti lapangan, pengujian, log AI serta peer review satu teman.
- [ ] Tandai DONE setelah kriteria terpenuhi, pemeriksaan yang diwajibkan lulus dan perubahan terintegrasi. Jika belum, gunakan IN_PROGRESS, BLOCKED atau IN_REVIEW. Akhiri sesi dengan ringkasan Bahasa Indonesia, lokasi handoff, branch, SHA atau PR, tes yang benar-benar dijalankan dan langkah berikutnya.

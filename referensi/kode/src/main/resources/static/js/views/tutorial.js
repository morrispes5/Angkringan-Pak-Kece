import { icons } from '../icons.js';
import { gambar } from '../gambar.js';

// Semua penjelasan cara pakai dikumpulkan di sini, supaya halaman lain tetap bersih.
const LANGKAH = [
    {
        icon: icons.cabang,
        judul: 'Pilih cabang',
        isi: 'Di kiri atas ada pilihan cabang. Pastikan yang terpilih <b>Cabang Arya Putra</b> (atau cabang tempat kamu jaga).'
    },
    {
        icon: icons.catat,
        judul: 'Buka Catat Harian',
        isi: 'Klik menu <b>Catat Harian</b>. Tanggal otomatis hari ini. Mau isi hari lain? Pakai panah kiri/kanan atau klik tanggalnya.'
    },
    {
        pic: 'sate',
        judul: 'Isi Bawa',
        isi: '<b>Bawa</b> = berapa porsi yang diambil dari pusat. Contoh: Sate 400, Nasi 100. Ketik angkanya atau tekan tombol + / −.'
    },
    {
        pic: 'nasi',
        judul: 'Isi Sisa',
        isi: '<b>Sisa</b> = porsi yang tidak terjual (dibalikin ke pusat). Laku langsung dihitung sendiri: <b>Laku = Bawa − Sisa</b>.'
    },
    {
        icon: icons.pengeluaran,
        judul: 'Upah & pengeluaran',
        isi: 'Upah harian sudah terisi otomatis (bisa diubah). Kalau ada beli areng atau lainnya, isi di <b>Pengeluaran lain</b>. Uang QRIS & tunai boleh dikosongkan, gunanya buat cek uangnya pas atau kurang.'
    },
    {
        icon: icons.simpan,
        judul: 'Simpan',
        isi: 'Tekan <b>Simpan</b>. Untung bersih hari itu langsung muncul di bawah dan di Beranda.'
    },
    {
        icon: icons.laporan,
        judul: 'Lihat analisis',
        isi: 'Buka <b>Analisis</b>. Klik satu bulan untuk lihat untung <b>hari ke-1, ke-2, dst.</b>, hari libur, dan menu yang paling laku (sate, nasi, kulit, ...).'
    },
    {
        icon: icons.excel,
        judul: 'Download Excel',
        isi: 'Di <b>Analisis</b> tekan <b>Download Excel</b> untuk rincian satu bulan. Rekap mingguan / tahunan ada di tab <b>Rekap</b>.'
    }
];

const KOLOM = [
    ['Bawa', 'Porsi yang diambil dari pusat.'],
    ['Sisa dibalikin', 'Porsi yang tidak terjual. Dikembalikan ke pusat, tidak dibayar.'],
    ['Laku', 'Bawa − Sisa. Porsi yang terjual, dihitung otomatis.'],
    ['Setor ke pusat', 'Laku × harga setor. Uang yang diserahkan ke pusat.'],
    ['Omzet', 'Laku × harga jual. Uang yang seharusnya diterima dari pembeli.'],
    ['Untung barang', 'Laku × (harga jual − harga setor).'],
    ['Uang masuk', 'QRIS + tunai yang benar-benar diterima (boleh kosong).'],
    ['Pengeluaran', 'Upah harian + pengeluaran lain (areng, dll).'],
    ['Untung bersih', 'Untung barang − pengeluaran.']
];

const FAQ = [
    ['Salah isi angka, gimana?', 'Buka Catat Harian di tanggal yang salah, betulkan angkanya, lalu Simpan lagi. Catatan lama langsung diganti, tidak dobel.'],
    ['Mau hapus catatan satu hari?', 'Buka tanggalnya di Catat Harian, tekan tombol tempat sampah di sebelah Simpan.'],
    ['Harga dari pusat naik?', 'Ubah di Data → Menu. Catatan hari-hari sebelumnya tetap pakai harga lama, jadi rekap lama tidak berubah.'],
    ['Ada menu baru?', 'Data → Menu → Tambah menu. Pilih gambarnya, isi harga jual dan harga setor ke pusat.'],
    ['Buka cabang baru?', 'Data → Cabang → Tambah cabang. Setelah itu pilih cabangnya di kiri atas. Catatan tiap cabang terpisah.'],
    ['Teman mau ikut pakai?', 'Data → Admin → Tambah admin. Kasih username & password ke teman kamu.'],
    ['Menu tidak dibawa hari ini?', 'Biarkan kosong saja. Yang kosong dianggap 0.']
];

export function renderTutorial(page) {
    page.innerHTML = `
        <header class="page-head">
            <div><p class="eyebrow">Cara pakai</p><h1>Tutorial</h1></div>
        </header>

        <section class="steps">
            ${LANGKAH.map((l, i) => `
            <article class="step">
                <span class="step-no">${i + 1}</span>
                <span class="step-pic ${l.pic ? 'is-food' : ''}">${l.pic ? gambar(l.pic) : l.icon}</span>
                <h3>${l.judul}</h3>
                <p>${l.isi}</p>
            </article>`).join('')}
        </section>

        <section class="card contoh">
            <div class="card-head"><h2>Contoh hitungan</h2></div>
            <div class="contoh-flow">
                <div class="contoh-box">
                    <span class="contoh-pics"><span>${gambar('sate')}</span><span>${gambar('nasi')}</span></span>
                    <strong>Bawa 500</strong>
                    <span class="muted">400 sate + 100 nasi</span>
                </div>
                <span class="contoh-arrow">${icons.kanan}</span>
                <div class="contoh-box ok-box">
                    <strong>Laku 300</strong>
                    <span class="muted">untung Rp1.000 / porsi</span>
                    <span class="big ok">+Rp300.000</span>
                </div>
                <span class="contoh-arrow">${icons.kanan}</span>
                <div class="contoh-box">
                    <span class="contoh-icon">${icons.retur}</span>
                    <strong>Sisa 200</strong>
                    <span class="muted">dibalikin ke pusat</span>
                </div>
                <span class="contoh-arrow">${icons.kanan}</span>
                <div class="contoh-box">
                    <strong>Untung bersih</strong>
                    <span class="muted">Rp300.000 − upah Rp50.000</span>
                    <span class="big ok">Rp250.000</span>
                </div>
            </div>
        </section>

        <div class="grid grid-2 tutorial-bottom">
            <section class="card">
                <div class="card-head"><h2>Arti kolom</h2></div>
                <dl class="kolom-list">
                    ${KOLOM.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}
                </dl>
            </section>
            <section class="card">
                <div class="card-head"><h2>Tanya jawab</h2></div>
                <div class="faq">
                    ${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
                </div>
            </section>
        </div>`;
}

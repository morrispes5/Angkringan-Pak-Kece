import type { ReactNode } from 'react';
import { GambarMenu } from '@/components/gambar-menu';
import {
  IkonAnalisis, IkonCabang, IkonCatat, IkonKanan, IkonLembar, IkonPengeluaran, IkonRetur, IkonSimpan,
} from '@/components/ikon';
import { KepalaHalaman } from '@/components/kepala-halaman';
import { Card, CardHead } from '@/components/ui/card';
import { cn } from '@/lib/cn';

// Semua penjelasan cara pakai dikumpulkan di sini, supaya halaman lain tetap bersih.
const LANGKAH: { gambar?: string; Ikon?: typeof IkonCabang; judul: string; isi: ReactNode }[] = [
  {
    Ikon: IkonCabang, judul: 'Pilih cabang',
    isi: <>Di kiri atas ada pilihan cabang. Pastikan yang terpilih <b>Cabang Arya Putra</b> (atau cabang tempat kamu jaga).</>,
  },
  {
    Ikon: IkonCatat, judul: 'Buka Catat Harian',
    isi: <>Klik menu <b>Catat Harian</b>. Tanggal otomatis hari ini. Mau isi hari lain? Pakai panah kiri/kanan atau klik tanggalnya.</>,
  },
  {
    gambar: 'sate', judul: 'Isi Bawa',
    isi: <><b>Bawa</b> = berapa porsi yang diambil dari pusat. Contoh: Sate 400, Nasi 100. Ketik angkanya atau tekan tombol + / −.</>,
  },
  {
    gambar: 'nasi', judul: 'Isi Sisa',
    isi: <><b>Sisa</b> = porsi yang tidak terjual (dibalikin ke pusat). Kalau habis, isi 0. Laku langsung dihitung sendiri: <b>Laku = Bawa − Sisa</b>.</>,
  },
  {
    Ikon: IkonPengeluaran, judul: 'Upah & pengeluaran',
    isi: <>Upah harian sudah terisi otomatis (bisa diubah). Kalau ada beli areng atau lainnya, isi di <b>Pengeluaran lain</b>. Lebih dari satu? Tekan <b>Tambah pengeluaran</b>. Uang QRIS & tunai boleh dikosongkan, gunanya buat cek uangnya pas atau kurang.</>,
  },
  {
    Ikon: IkonSimpan, judul: 'Simpan',
    isi: <>Tekan <b>Simpan</b>. Untung bersih hari itu langsung muncul di bawah dan di Beranda.</>,
  },
  {
    Ikon: IkonAnalisis, judul: 'Lihat analisis',
    isi: <>Buka <b>Analisis</b>. Klik satu bulan untuk lihat untung <b>hari ke-1, ke-2, dst.</b>, hari libur, dan menu yang paling laku (sate, nasi, kulit, ...).</>,
  },
  {
    Ikon: IkonLembar, judul: 'Unduh CSV',
    isi: <>Di <b>Analisis</b> tekan <b>Unduh CSV</b> untuk rincian satu bulan. Rekap mingguan / tahunan ada di tab <b>Rekap</b>. Berkasnya dibuka di Excel, lengkap dengan asal setiap angkanya.</>,
  },
];

const KOLOM: [string, string][] = [
  ['Bawa', 'Porsi yang diambil dari pusat.'],
  ['Sisa dibalikin', 'Porsi yang tidak terjual. Dikembalikan ke pusat, tidak dibayar.'],
  ['Laku', 'Bawa − Sisa. Porsi yang terjual, dihitung otomatis.'],
  ['Setor ke pusat', 'Laku × harga setor. Uang yang diserahkan ke pusat.'],
  ['Omzet', 'Laku × harga jual. Uang yang seharusnya diterima dari pembeli.'],
  ['Untung barang', 'Laku × (harga jual − harga setor).'],
  ['Uang masuk', 'QRIS + tunai yang benar-benar diterima (boleh kosong).'],
  ['Pengeluaran', 'Upah harian + pengeluaran lain (areng, dll).'],
  ['Untung bersih', 'Untung barang − pengeluaran.'],
];

const TANYA: [string, string][] = [
  ['Salah isi angka, gimana?', 'Buka Catat Harian di tanggal yang salah, betulkan angkanya, lalu Simpan lagi. Catatan lama langsung diganti, tidak dobel.'],
  ['Mau hapus catatan satu hari?', 'Buka tanggalnya di Catat Harian, tekan tombol tempat sampah di sebelah Simpan.'],
  ['Harga dari pusat naik?', 'Ubah di Data → Menu. Catatan hari-hari sebelumnya tetap pakai harga lama, jadi rekap lama tidak berubah.'],
  ['Ada menu baru?', 'Data → Menu → Tambah menu. Pilih gambarnya, isi harga jual dan harga setor ke pusat.'],
  ['Buka cabang baru?', 'Data → Cabang → Tambah cabang. Setelah itu pilih cabangnya di kiri atas. Catatan tiap cabang terpisah.'],
  ['Teman mau ikut pakai?', 'Data → Admin → Tambah admin. Kasih username & password ke teman kamu.'],
  ['Menu tidak dibawa hari ini?', 'Biarkan Bawa-nya kosong saja. Yang kosong dianggap 0.'],
];

export function Tutorial() {
  return (
    <>
      <KepalaHalaman judul="Tutorial" atas="Cara pakai" />

      <section className="steps">
        {LANGKAH.map(({ gambar, Ikon, judul, isi }, i) => (
          <article key={judul} className="step">
            <span className="step-no">{i + 1}</span>
            <span className={cn('step-pic', gambar && 'is-food')}>
              {gambar ? <GambarMenu kunci={gambar} /> : Ikon && <Ikon />}
            </span>
            <h3>{judul}</h3>
            <p>{isi}</p>
          </article>
        ))}
      </section>

      <Card className="contoh">
        <CardHead>
          <h2>Contoh hitungan</h2>
        </CardHead>
        <div className="contoh-flow">
          <div className="contoh-box">
            <span className="contoh-pics">
              <span><GambarMenu kunci="sate" /></span>
              <span><GambarMenu kunci="nasi" /></span>
            </span>
            <strong>Bawa 500</strong>
            <span className="muted">400 sate + 100 nasi</span>
          </div>
          <span className="contoh-arrow"><IkonKanan /></span>
          <div className="contoh-box ok-box">
            <strong>Laku 300</strong>
            <span className="muted">untung Rp1.000 / porsi</span>
            <span className="big ok">+Rp300.000</span>
          </div>
          <span className="contoh-arrow"><IkonKanan /></span>
          <div className="contoh-box">
            <span className="contoh-icon"><IkonRetur /></span>
            <strong>Sisa 200</strong>
            <span className="muted">dibalikin ke pusat</span>
          </div>
          <span className="contoh-arrow"><IkonKanan /></span>
          <div className="contoh-box">
            <strong>Untung bersih</strong>
            <span className="muted">Rp300.000 − upah Rp50.000</span>
            <span className="big ok">Rp250.000</span>
          </div>
        </div>
      </Card>

      <div className="grid grid-2 tutorial-bottom">
        <Card>
          <CardHead>
            <h2>Arti kolom</h2>
          </CardHead>
          <dl className="kolom-list">
            {KOLOM.map(([nama, arti]) => <div key={nama}><dt>{nama}</dt><dd>{arti}</dd></div>)}
          </dl>
        </Card>
        <Card>
          <CardHead>
            <h2>Tanya jawab</h2>
          </CardHead>
          <div className="faq">
            {TANYA.map(([tanya, jawab]) => <details key={tanya}><summary>{tanya}</summary><p>{jawab}</p></details>)}
          </div>
        </Card>
      </div>
    </>
  );
}

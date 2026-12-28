// Isi berkas CSV (PRD bagian 8). Setiap angka ditulis bersama asalnya, lalu dihitung ulang dari jalur lain dan dicocokkan.
// Nilainya angka jadi, bukan rumus Excel, supaya hasilnya sama di Excel, Google Sheets, dan ponsel.
// CSV tidak menyimpan lebar kolom. Karena itu semua penjelasan ada di kolom A, dan kolom lainnya berisi angka.
import { jumlahkan, type Ringkasan } from '../../shared/domain/hitung.js';
import { periodeUtuh, tanggalBulan, type Periode } from '../../shared/domain/periode.js';
import { hariIni, namaBulan, tambahHari, tanggalHari, tanggalPanjang, waktuJakarta } from '../../shared/domain/tanggal.js';
import type { AnalisisBulan, Cabang, HariAnalisis, RincianPengeluaran } from '../../shared/kontrak/jawaban.js';
import type { KueriRekap } from '../../shared/kontrak/kueri.js';
import { bacaSerentak, type Database } from '../db/koneksi.js';
import { menuPerHarga, rincianPengeluaran, type MenuPerHarga } from '../repositori/rekap.js';
import { susunAnalisisBulan } from './analisis.js';
import { tulisCsv, type Sel } from './csv.js';
import { susunRekap } from './rekap.js';

export interface BerkasCsv {
  nama: string;
  isi: string;
}

type Baris = Sel[];

/** Satu kolom tabel: judul, cara menghitungnya, dan isinya. */
interface Kolom<T> {
  judul: string;
  cara: string;
  isi: (data: T) => Sel;
}

const angka = (nilai: number) => nilai.toLocaleString('id-ID');
const jumlah = <T>(daftar: Iterable<T>, nilai: (isi: T) => number) => [...daftar].reduce((total, isi) => total + nilai(isi), 0);
const tanggalSingkat = (tanggal: string) => `${tanggalBulan(tanggal)} ${tanggal.slice(0, 4)}`;
const tanggalPendek = (tanggal: string) => `${tanggalHari(tanggal).slice(0, 3)}, ${tanggalSingkat(tanggal)}`;

const DARI_CATATAN = 'dari catatan';

export async function unduhRekap(db: Database, cabang: Cabang, kueri: KueriRekap, jam = new Date()): Promise<BerkasCsv> {
  const { rekap, harian, menu, pengeluaran } = await bacaSerentak(db, async (tx) => {
    const hasil = await susunRekap(tx, cabang, kueri, hariIni(jam));
    const rentang = { kodeCabang: cabang.kodeCabang, dari: hasil.rekap.dari, sampai: hasil.rekap.sampai };
    return { ...hasil, menu: await menuPerHarga(tx, rentang), pengeluaran: await rincianPengeluaran(tx, rentang) };
  });
  const { periode, dari, sampai, baris, total } = rekap;
  const lainPerTanggal = kelompokLain(pengeluaran);

  const rincian = baris.map(({ label, mulai, akhir, ringkasan }) => {
    const { tanda, keterangan } = tandaiRekap(ringkasan, periode, mulai, akhir);
    if (periode === 'harian') keterangan.push(...sebutLain(lainPerTanggal.get(mulai)));
    return { label: labelTeks(periode, label), ringkasan, tanda, keterangan };
  });
  const periksa = periksaSilang(total, menu, pengeluaran, baris.map((b) => b.ringkasan));

  type Isi = { label: string; ringkasan: Ringkasan; tanda: string[]; keterangan: string[] };
  const kolom: Kolom<Isi>[] = [
    { judul: JUDUL_PERIODE[periode], cara: 'Cara hitung', isi: (b) => b.label },
    ...(periode === 'harian' ? [] : [
      { judul: 'Hari dicatat', cara: DARI_CATATAN, isi: (b: Isi) => b.ringkasan.hariDicatat },
    ]),
    { judul: 'Bawa', cara: DARI_CATATAN, isi: (b) => b.ringkasan.bawa },
    { judul: 'Sisa', cara: DARI_CATATAN, isi: (b) => b.ringkasan.sisa },
    { judul: 'Laku', cara: 'Bawa - Sisa', isi: (b) => b.ringkasan.laku },
    ...kolomUang((b: Isi) => b.ringkasan),
    { judul: 'Uang QRIS', cara: DARI_CATATAN, isi: (b) => uangAtau(b.ringkasan, b.ringkasan.uangQris, 'belum diisi') },
    { judul: 'Uang tunai', cara: DARI_CATATAN, isi: (b) => uangAtau(b.ringkasan, b.ringkasan.uangTunai, 'belum diisi') },
    { judul: 'Uang masuk', cara: 'QRIS + Tunai', isi: (b) => b.ringkasan.uangMasuk },
    { judul: 'Selisih kas', cara: 'Uang masuk - Omzet', isi: (b) => uangAtau(b.ringkasan, b.ringkasan.selisihKas, 'belum dicek') },
    { judul: 'Tanda', cara: 'arti di bagian F', isi: (b) => b.tanda.join(' + ') },
    { judul: 'Keterangan', cara: '', isi: (b) => b.keterangan.join('. ') },
  ];
  const barisTotal: Isi = { label: 'TOTAL', ringkasan: total, tanda: [], keterangan: [] };

  return {
    nama: `rekap-${periode}-${cabang.kodeCabang.toLowerCase()}-${dari}_sd_${sampai}.csv`,
    isi: tulisCsv([
      ...kepala(`REKAP ${periode.toUpperCase()}`, cabang, dari, sampai, total.hariDicatat, periksa, jam),
      ...hasilAkhir(total),
      ...hasilKas(total, harian.values()),
      [],
      [`B. RINCIAN ${RINCIAN_PERIODE[periode]}`],
      ...(rincian.length ? tabel(kolom, [...rincian, barisTotal]) : [['Belum ada catatan di periode ini.']]),
      [],
      ...asalOmzet(menu),
      ...asalPengeluaran(pengeluaran),
      ...hasilPemeriksaan(periksa),
      ...artiTanda(rincian.flatMap((b) => b.tanda)),
    ]),
  };
}

export async function unduhAnalisis(db: Database, cabang: Cabang, bulan: string, jam = new Date()): Promise<BerkasCsv> {
  const { a, menu } = await bacaSerentak(db, async (tx) => {
    const hasil = await susunAnalisisBulan(tx, cabang, bulan);
    return {
      a: hasil,
      menu: await menuPerHarga(tx, { kodeCabang: cabang.kodeCabang, dari: hasil.dari, sampai: hasil.sampai }),
    };
  });
  const lainPerTanggal = kelompokLain(a.rincianPengeluaran);
  const dibawa = a.menu.map((m, i) => ({ ...m, i })).filter(({ i }) => a.hari.some((h) => (h.laku[i] ?? 0) > 0));
  const lakuMenu = (i: number) => jumlah(a.hari, (h) => h.laku[i] ?? 0);

  type Isi = { label: string; status: string; laku: (i: number) => number; ringkasan: Ringkasan | null; tanda: string[]; keterangan: string[] };
  const rincian = a.hari.map((h): Isi => {
    const { tanda, keterangan } = tandaiHari(h, a);
    keterangan.push(...sebutLain(lainPerTanggal.get(h.tanggal)));
    return {
      label: h.label, status: STATUS[h.status], laku: (i) => h.laku[i] ?? 0,
      // Hari tanpa jualan dikosongkan, supaya tidak ikut terhitung bila dirata-rata di Excel.
      ringkasan: h.status === 'JUALAN' ? h.ringkasan : null, tanda, keterangan,
    };
  });
  const periksa = periksaSilang(a.total, menu, a.rincianPengeluaran, a.hari.map((h) => h.ringkasan));
  periksa.push({
    apa: 'Hari jualan + Libur + Belum ada catatan = hari di bulan',
    kiri: a.hariJualan + a.hariLibur + a.hari.filter((h) => h.status === 'NANTI').length,
    kanan: Number(a.sampai.slice(8)),
  });

  const kolom: Kolom<Isi>[] = [
    { judul: 'Tanggal', cara: 'Cara hitung', isi: (b) => b.label },
    { judul: 'Status', cara: DARI_CATATAN, isi: (b) => b.status },
    ...dibawa.map(({ namaMenu, i }): Kolom<Isi> => ({
      judul: namaMenu, cara: 'porsi laku', isi: (b) => (b.ringkasan ? b.laku(i) : null),
    })),
    { judul: 'Total laku', cara: 'jumlah semua menu', isi: (b) => b.ringkasan?.laku ?? null },
    ...kolomUang((b: Isi) => b.ringkasan),
    { judul: 'Tanda', cara: 'arti di bagian F', isi: (b) => b.tanda.join(' + ') },
    { judul: 'Keterangan', cara: '', isi: (b) => b.keterangan.join('. ') },
  ];
  const barisTotal: Isi = {
    label: 'TOTAL', status: `${a.hariJualan} hari jualan`, laku: lakuMenu, ringkasan: a.total, tanda: [], keterangan: [],
  };

  return {
    nama: `analisis-${cabang.kodeCabang.toLowerCase()}-${bulan}.csv`,
    isi: tulisCsv([
      ...kepala(`ANALISIS ${a.label.toUpperCase()}`, cabang, a.dari, a.sampai, a.hariJualan, periksa, jam),
      ...hasilAkhir(a.total),
      ...hasilBulan(a),
      [],
      ['B. RINCIAN PER TANGGAL'],
      ...tabel(kolom, [...rincian, barisTotal]),
      [],
      ...asalOmzet(menu),
      ...asalPengeluaran(a.rincianPengeluaran),
      ...hasilPemeriksaan(periksa),
      ...artiTanda(rincian.flatMap((b) => b.tanda)),
    ]),
  };
}

const JUDUL_PERIODE: Record<Periode, string> = { harian: 'Tanggal', mingguan: 'Minggu', bulanan: 'Bulan', tahunan: 'Tahun' };
const RINCIAN_PERIODE: Record<Periode, string> = {
  harian: 'PER TANGGAL', mingguan: 'PER MINGGU', bulanan: 'PER BULAN', tahunan: 'PER TAHUN',
};
const STATUS: Record<HariAnalisis['status'], string> = { JUALAN: 'Jualan', LIBUR: 'Libur', NANTI: 'Belum ada catatan' };

/** Tanpa kata depan, Excel mengubah "November 2026" menjadi tanggal "Nov-26". */
function labelTeks(periode: Periode, label: string): string {
  if (periode === 'bulanan') return `Bulan ${label}`;
  return periode === 'tahunan' ? `Tahun ${label}` : label;
}

function kepala(
  judul: string, cabang: Cabang, dari: string, sampai: string, hariDicatat: number, periksa: Pemeriksaan[], jam: Date,
): Baris[] {
  const cocok = periksa.filter(sama).length;
  return [
    [`${judul} - ANGKRINGAN PAK KECE`],
    [`Cabang: ${cabang.namaCabang} (${cabang.kodeCabang})`],
    [`Periode: ${tanggalPanjang(dari)} sampai ${tanggalPanjang(sampai)}`],
    [`Sumber: Catatan Harian di aplikasi, ${angka(hariDicatat)} hari dicatat`],
    [`Dibuat: ${waktuJakarta(jam)}`],
    ['Satuan: uang dalam rupiah, jumlah barang dalam porsi'],
    [cocok === periksa.length
      ? `Pemeriksaan: SEMUA COCOK (${cocok} dari ${periksa.length}), lihat bagian E`
      : `Pemeriksaan: ADA ${periksa.length - cocok} YANG TIDAK COCOK, lihat bagian E`],
    ['Tips: tekan Ctrl+A, lalu klik dua kali garis antara kolom A dan B'],
    [],
  ];
}

/** Nama angkanya diikuti asalnya di dalam kurung. Angka yang dipakai menghitung selalu ada di atasnya. */
function hasilAkhir(t: Ringkasan): Baris[] {
  return [
    ['A. HASIL AKHIR'],
    ['Nama angka (asalnya)', 'Jumlah'],
    ['Omzet (Laku x Harga jual semua menu, bagian C)', t.omzet],
    ['Setor ke pusat (Laku x Harga setor semua menu, bagian C)', t.setor],
    ['Untung barang (Omzet - Setor ke pusat)', t.untungBarang],
    ['Upah (dari catatan, bagian D)', t.upah],
    ['Pengeluaran lain (dari catatan, bagian D)', t.pengeluaranLain],
    ['UNTUNG BERSIH (Untung barang - Upah - Pengeluaran lain)', t.untungBersih],
  ];
}

/** Uang yang diterima. Hanya pembanding, tidak pernah mengubah untung bersih. */
function hasilKas(t: Ringkasan, harian: Iterable<Ringkasan>): Baris[] {
  const dicek = jumlahkan([...harian].filter((r) => r.selisihKas !== null));
  const sebagian = t.selisihKas !== null && t.hariBelumDiperiksa > 0;
  return [
    [],
    ['Cek uang (hanya pembanding, tidak mengubah untung bersih)', 'Jumlah'],
    ['Uang QRIS (dari catatan)', uangAtau(t, t.uangQris, 'belum diisi')],
    ['Uang tunai (dari catatan)', uangAtau(t, t.uangTunai, 'belum diisi')],
    ['Uang masuk (Uang QRIS + Uang tunai)', t.uangMasuk],
    ...(sebagian ? [
      ['Hari yang sudah dicek (QRIS dan tunainya terisi)', dicek.hariDicatat],
      ['Uang masuk di hari yang sudah dicek', dicek.uangMasuk],
      ['Omzet di hari yang sudah dicek', dicek.omzet],
    ] : []),
    [sebagian ? 'Selisih kas (Uang masuk - Omzet di hari yang sudah dicek)' : 'Selisih kas (Uang masuk - Omzet)',
      uangAtau(t, t.selisihKas, 'belum dicek')],
  ];
}

function hasilBulan({ total, hariJualan, hariLibur, rataRataUntung, hariTerbaik, hariTerendah, bulanLalu, dari }: AnalisisBulan): Baris[] {
  const akhirLalu = tambahHari(dari, -1);
  const namaLalu = `${namaBulan(akhirLalu)} ${akhirLalu.slice(0, 4)}`;
  return [
    [],
    ['Ringkasan bulan (asalnya)', 'Jumlah'],
    ['Hari jualan (tanggal berstatus Jualan di bagian B)', hariJualan],
    ['Hari libur (tanggal berstatus Libur di bagian B)', hariLibur],
    ...(hariTerbaik && hariTerendah ? [
      ['Rata-rata sehari (Untung bersih : Hari jualan, dibulatkan)', rataRataUntung],
      [`Paling untung (${tanggalHari(hariTerbaik.tanggal)})`, hariTerbaik.ringkasan.untungBersih],
      [`Paling sepi (${tanggalHari(hariTerendah.tanggal)})`, hariTerendah.ringkasan.untungBersih],
    ] : []),
    ...(bulanLalu.hariDicatat > 0 ? [
      [`Bulan lalu (Untung bersih ${namaLalu})`, bulanLalu.untungBersih],
      ['Naik atau turun (Untung bersih - Bulan lalu)', total.untungBersih - bulanLalu.untungBersih],
    ] : [[`Bulan lalu (${namaLalu})`, 'tidak ada catatan']]),
  ];
}

/** Omzet sampai untung bersih, berurutan seperti cara menghitungnya. */
function kolomUang<T>(ringkasan: (isi: T) => Ringkasan | null): Kolom<T>[] {
  const nilai = (kunci: 'omzet' | 'setor' | 'untungBarang' | 'upah' | 'pengeluaranLain' | 'untungBersih') =>
    (isi: T) => ringkasan(isi)?.[kunci] ?? null;
  return [
    { judul: 'Omzet', cara: 'Laku x Harga jual', isi: nilai('omzet') },
    { judul: 'Setor ke pusat', cara: 'Laku x Harga setor', isi: nilai('setor') },
    { judul: 'Untung barang', cara: 'Omzet - Setor', isi: nilai('untungBarang') },
    { judul: 'Upah', cara: DARI_CATATAN, isi: nilai('upah') },
    { judul: 'Pengeluaran lain', cara: DARI_CATATAN, isi: nilai('pengeluaranLain') },
    { judul: 'UNTUNG BERSIH', cara: 'Untung barang - Upah - Lain', isi: nilai('untungBersih') },
  ];
}

/** Cara hitung ditaruh di atas judul kolom, supaya judulnya menempel ke data dan bisa disaring di Excel. */
function tabel<T>(kolom: Kolom<T>[], isi: T[]): Baris[] {
  return [kolom.map((k) => k.cara), kolom.map((k) => k.judul), ...isi.map((data) => kolom.map((k) => k.isi(data)))];
}

/** Uang yang kosong ditulis dengan kata, supaya tidak dikira 0. Periode tanpa catatan dibiarkan kosong. */
const uangAtau = (r: Ringkasan, nilai: number | null, pengganti: string): Sel =>
  nilai ?? (r.hariDicatat > 0 ? pengganti : null);

function asalOmzet(menu: MenuPerHarga[]): Baris[] {
  const kolom: Kolom<MenuPerHarga>[] = [
    { judul: 'Menu', cara: 'Cara hitung', isi: (m) => namaDanHarga(m, menu) },
    { judul: 'Harga jual', cara: 'saat dicatat', isi: (m) => m.hargaJual },
    { judul: 'Harga setor', cara: 'saat dicatat', isi: (m) => m.hargaBeli },
    { judul: 'Bawa', cara: DARI_CATATAN, isi: (m) => m.bawa },
    { judul: 'Sisa', cara: DARI_CATATAN, isi: (m) => m.sisa },
    { judul: 'Laku', cara: 'Bawa - Sisa', isi: (m) => m.laku },
    { judul: 'Omzet', cara: 'Laku x Harga jual', isi: (m) => m.laku * m.hargaJual },
    { judul: 'Setor ke pusat', cara: 'Laku x Harga setor', isi: (m) => m.laku * m.hargaBeli },
    { judul: 'Untung barang', cara: 'Omzet - Setor', isi: (m) => m.laku * m.hargaJual - m.laku * m.hargaBeli },
  ];
  if (menu.length === 0) return [['C. ASAL OMZET DAN SETORAN'], ['Tidak ada menu yang dibawa.'], []];
  const total = kolom.map(({ judul, isi }, i) => {
    if (i === 0) return 'TOTAL';
    return judul.startsWith('Harga') ? null : jumlah(menu, (m) => Number(isi(m)));
  });
  return [['C. ASAL OMZET DAN SETORAN'], ...tabel(kolom, menu), total, []];
}

/** Menu yang harganya pernah berubah ditulis sekali untuk tiap harga, beserta tanggal pemakaiannya. */
function namaDanHarga({ kodeMenu, namaMenu, pertama, terakhir }: MenuPerHarga, semua: MenuPerHarga[]): string {
  if (semua.filter((m) => m.kodeMenu === kodeMenu).length === 1) return namaMenu;
  const tanggal = pertama === terakhir ? tanggalSingkat(pertama) : `${tanggalSingkat(pertama)} sampai ${tanggalSingkat(terakhir)}`;
  return `${namaMenu}, harga ${tanggal}`;
}

/** Upah yang sama digabung menjadi satu baris. Pengeluaran lain ditulis satu per satu beserta tanggalnya. */
function asalPengeluaran(daftar: RincianPengeluaran[]): Baris[] {
  if (daftar.length === 0) return [['D. ASAL UPAH DAN PENGELUARAN LAIN'], ['Tidak ada upah atau pengeluaran lain.'], []];
  const upah = new Map<string, { keterangan: string; nominal: number; kali: number }>();
  for (const { kategori, keterangan, nominal } of daftar) {
    if (kategori !== 'UPAH') continue;
    const kunci = `${nominal} ${keterangan}`;
    upah.set(kunci, { keterangan, nominal, kali: (upah.get(kunci)?.kali ?? 0) + 1 });
  }
  const totalUpah = biaya(daftar, 'UPAH');
  const totalLain = biaya(daftar, 'LAINNYA');
  return [
    ['D. ASAL UPAH DAN PENGELUARAN LAIN'],
    ['Cara hitung', DARI_CATATAN, DARI_CATATAN, 'Kali x Nominal'],
    ['Untuk apa', 'Kali', 'Nominal', 'Jumlah'],
    ...[...upah.values()].map((u) => [`Upah tiap hari jualan: ${u.keterangan}`, u.kali, u.nominal, u.kali * u.nominal]),
    ['Jumlah upah', null, null, totalUpah],
    ...daftar.filter((p) => p.kategori === 'LAINNYA')
      .map((p) => [`${tanggalPendek(p.tanggal)}: ${p.keterangan}`, 1, p.nominal, p.nominal]),
    ['Jumlah pengeluaran lain', null, null, totalLain],
    ['TOTAL', null, null, totalUpah + totalLain],
    [],
  ];
}

const biaya = (daftar: RincianPengeluaran[], kategori: RincianPengeluaran['kategori']) =>
  jumlah(daftar.filter((p) => p.kategori === kategori), (p) => p.nominal);

interface Pemeriksaan {
  apa: string;
  kiri: number;
  kanan: number;
}

const sama = ({ kiri, kanan }: Pemeriksaan) => kiri === kanan;

/** Setiap total dihitung lagi dari sumber lain: rincian per menu, daftar pengeluaran, dan jumlah baris tabel. */
function periksaSilang(t: Ringkasan, menu: MenuPerHarga[], pengeluaran: RincianPengeluaran[], baris: Ringkasan[]): Pemeriksaan[] {
  const hasil = [
    { apa: 'Bawa - Sisa = Laku', kiri: t.bawa - t.sisa, kanan: t.laku },
    { apa: 'Laku di bagian C = Laku di bagian B', kiri: jumlah(menu, (m) => m.bawa - m.sisa), kanan: t.laku },
    { apa: 'Omzet di bagian C = Omzet di bagian B', kiri: jumlah(menu, (m) => m.laku * m.hargaJual), kanan: t.omzet },
    { apa: 'Setoran di bagian C = Setoran di bagian B', kiri: jumlah(menu, (m) => m.laku * m.hargaBeli), kanan: t.setor },
    { apa: 'Upah di bagian D = Upah di bagian B', kiri: biaya(pengeluaran, 'UPAH'), kanan: t.upah },
    { apa: 'Pengeluaran lain di bagian D = Pengeluaran lain di bagian B', kiri: biaya(pengeluaran, 'LAINNYA'), kanan: t.pengeluaranLain },
    { apa: 'Omzet - Setor - Upah - Lain = Untung bersih', kiri: t.omzet - t.setor - t.upah - t.pengeluaranLain, kanan: t.untungBersih },
    { apa: 'Untung semua baris di bagian B = TOTAL', kiri: jumlah(baris, (r) => r.untungBersih), kanan: t.untungBersih },
  ];
  const salah = hasil.filter((p) => !sama(p));
  if (salah.length > 0) console.error('Pemeriksaan CSV tidak cocok:', salah.map((p) => p.apa).join(' | '));
  return hasil;
}

function hasilPemeriksaan(periksa: Pemeriksaan[]): Baris[] {
  return [
    ['E. PEMERIKSAAN'],
    ['Yang dicocokkan', 'Hitungan ulang', 'Angka di berkas', 'Beda', 'Hasil'],
    ...periksa.map((p) => [p.apa, p.kiri, p.kanan, p.kiri - p.kanan, sama(p) ? 'COCOK' : 'TIDAK COCOK']),
    [],
  ];
}

const ARTI: Record<string, string> = {
  OK: 'tidak ada yang perlu dicek',
  RUGI: 'untung bersih di bawah 0',
  'KAS KURANG': 'uang yang diterima lebih sedikit dari omzet',
  'KAS LEBIH': 'uang yang diterima lebih banyak dari omzet',
  'KAS BELUM DICEK': 'uang QRIS atau tunai belum diisi',
  KOSONG: 'tidak ada catatan',
  TERPOTONG: 'hari di luar periode berkas ini tidak ikut dihitung',
  'PALING UNTUNG': 'untung bersih tertinggi bulan ini',
  'PALING SEPI': 'untung bersih terendah bulan ini',
  LIBUR: 'tidak jualan, tidak dibayar upah',
  'BELUM ADA CATATAN': 'tidak dihitung sebagai libur',
};

/** Hanya tanda yang muncul di berkas itu, supaya daftarnya pendek. */
function artiTanda(dipakai: string[]): Baris[] {
  const muncul = Object.entries(ARTI).filter(([tanda]) => dipakai.includes(tanda));
  return muncul.length === 0 ? [] : [['F. ARTI TANDA'], ...muncul.map(([tanda, arti]) => [`${tanda}: ${arti}`])];
}

function tandaiRekap(r: Ringkasan, periode: Periode, mulai: string, akhir: string) {
  const tanda: string[] = [];
  const keterangan: string[] = [];
  const beri = (nama: string, alasan: string) => {
    tanda.push(nama);
    keterangan.push(alasan);
  };
  if (!periodeUtuh(periode, mulai, akhir)) {
    const tanggal = mulai === akhir ? tanggalBulan(mulai) : `${tanggalBulan(mulai)} sampai ${tanggalBulan(akhir)}`;
    beri('TERPOTONG', `Yang dihitung hanya ${tanggal}`);
  }
  if (r.hariDicatat === 0) beri('KOSONG', 'Tidak ada catatan');
  if (r.untungBersih < 0) beri('RUGI', alasanRugi(r));
  if (r.selisihKas !== null && r.selisihKas !== 0) {
    const kurang = r.selisihKas < 0;
    beri(kurang ? 'KAS KURANG' : 'KAS LEBIH',
      `Uang masuk ${kurang ? 'kurang' : 'lebih'} ${angka(Math.abs(r.selisihKas))} dari omzet${r.hariBelumDiperiksa > 0 ? ' hari yang sudah dicek' : ''}`);
  }
  if (r.hariBelumDiperiksa > 0) {
    beri('KAS BELUM DICEK', `${periode === 'harian' ? '' : `${r.hariBelumDiperiksa} hari `}QRIS atau tunai belum diisi`);
  }
  if (tanda.length === 0) tanda.push('OK');
  return { tanda, keterangan };
}

function tandaiHari(h: HariAnalisis, { hariTerbaik, hariTerendah }: AnalisisBulan) {
  if (h.status === 'LIBUR') return { tanda: ['LIBUR'], keterangan: ['Libur, tidak jualan'] };
  if (h.status === 'NANTI') return { tanda: ['BELUM ADA CATATAN'], keterangan: ['Belum ada catatan'] };
  const tanda: string[] = [];
  const keterangan: string[] = [];
  if (h.tanggal === hariTerbaik?.tanggal) tanda.push('PALING UNTUNG');
  else if (h.tanggal === hariTerendah?.tanggal) tanda.push('PALING SEPI');
  if (h.ringkasan.untungBersih < 0) {
    tanda.push('RUGI');
    keterangan.push(alasanRugi(h.ringkasan));
  }
  if (tanda.length === 0) tanda.push('OK');
  return { tanda, keterangan };
}

const alasanRugi = (r: Ringkasan) =>
  `Untung barang ${angka(r.untungBarang)} tidak cukup menutup upah dan pengeluaran ${angka(r.pengeluaran)}`;

function kelompokLain(daftar: RincianPengeluaran[]): Map<string, RincianPengeluaran[]> {
  const hasil = new Map<string, RincianPengeluaran[]>();
  for (const p of daftar) if (p.kategori === 'LAINNYA') hasil.set(p.tanggal, [...(hasil.get(p.tanggal) ?? []), p]);
  return hasil;
}

function sebutLain(daftar: RincianPengeluaran[] | undefined): string[] {
  return daftar ? [`Pengeluaran lain: ${daftar.map((p) => `${p.keterangan} ${angka(p.nominal)}`).join(', ')}`] : [];
}

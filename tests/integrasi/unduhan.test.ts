// Isi berkas CSV. Setiap baris dihitung ulang di sini, lalu dicocokkan dengan jawaban aplikasi Java.
import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { isiDataDemo } from '../../scripts/data-demo';
import { detailPembelian, menu } from '../../server/db/skema';
import { cabangAktif } from '../../server/layanan/cabang';
import { unduhAnalisis, unduhRekap } from '../../server/layanan/unduhan';
import type { Ringkasan } from '../../shared/domain/hitung';
import type { AnalisisBulan, Cabang, Rekap } from '../../shared/kontrak/jawaban';
import { bacaCsv, type BarisTabel, type IsiCsv } from '../baca-csv';
import { contoh, db, isiDataDasar, NASI, SATE, simpan } from './alat';

const JAM = new Date('2026-12-28T07:05:00Z');
const NOVEMBER = { dari: '2026-11-01', sampai: '2026-11-30' };
const n = (baris: BarisTabel | undefined, kolom: string) => {
  const teks = baris?.[kolom] ?? '';
  // Angka harus polos: tanpa Rp, tanpa titik ribuan, dan tidak kosong.
  expect(teks, `${kolom} pada ${JSON.stringify(baris)}`).toMatch(/^-?\d+$/);
  return Number(teks);
};
const jumlah = (baris: BarisTabel[], kolom: string) => baris.reduce((total, b) => total + n(b, kolom), 0);

let cabang: Cabang;
const rekap = async (periode: Rekap['periode'], rentang: { dari?: string; sampai?: string } = {}) =>
  bacaCsv((await unduhRekap(db, cabang, { periode, ...rentang }, JAM)).isi);
const analisis = async (bulan: string) => bacaCsv((await unduhAnalisis(db, cabang, bulan, JAM)).isi);

/** Menghitung ulang setiap angka turunan di berkas dari angka asalnya. */
function hitungUlang({ kepala, hasil, bagian, tabel: { B, C, D } }: IsiCsv) {
  const isiB = B.slice(0, -1).filter((b) => b.Omzet !== '');
  const totalB = B.at(-1);
  for (const b of [...isiB, totalB]) {
    if (b && 'Bawa' in b) expect(n(b, 'Laku')).toBe(n(b, 'Bawa') - n(b, 'Sisa'));
    expect(n(b, 'Untung barang')).toBe(n(b, 'Omzet') - n(b, 'Setor ke pusat'));
    expect(n(b, 'UNTUNG BERSIH')).toBe(n(b, 'Untung barang') - n(b, 'Upah') - n(b, 'Pengeluaran lain'));
  }
  for (const kolom of ['Omzet', 'Setor ke pusat', 'Untung barang', 'Upah', 'Pengeluaran lain', 'UNTUNG BERSIH']) {
    expect(jumlah(isiB, kolom), kolom).toBe(n(totalB, kolom));
    expect(hasil[kolom], kolom).toBe(totalB?.[kolom]);
  }
  for (const c of C.slice(0, -1)) {
    expect(n(c, 'Laku')).toBe(n(c, 'Bawa') - n(c, 'Sisa'));
    expect(n(c, 'Omzet')).toBe(n(c, 'Laku') * n(c, 'Harga jual'));
    expect(n(c, 'Setor ke pusat')).toBe(n(c, 'Laku') * n(c, 'Harga setor'));
    expect(n(c, 'Untung barang')).toBe(n(c, 'Omzet') - n(c, 'Setor ke pusat'));
  }
  for (const kolom of ['Omzet', 'Setor ke pusat', 'Untung barang']) {
    expect(jumlah(C.slice(0, -1), kolom)).toBe(n(totalB, kolom));
    expect(C.at(-1)?.[kolom]).toBe(totalB?.[kolom]);
  }
  const rincianD = D.filter((d) => d.Kali !== '');
  for (const d of rincianD) expect(n(d, 'Jumlah')).toBe(n(d, 'Kali') * n(d, 'Nominal'));
  const upah = rincianD.filter((d) => d['Untuk apa']?.startsWith('Upah tiap hari jualan: '));
  expect(jumlah(upah, 'Jumlah')).toBe(n(totalB, 'Upah'));
  expect(jumlah(rincianD, 'Jumlah') - jumlah(upah, 'Jumlah')).toBe(n(totalB, 'Pengeluaran lain'));
  expect(n(D.at(-1), 'Jumlah')).toBe(jumlah(rincianD, 'Jumlah'));
  expect(kepala.Pemeriksaan).toMatch(/^SEMUA COCOK/);
  expect((bagian.E ?? []).slice(1).map((e) => e[4])).toEqual(Array((bagian.E?.length ?? 0) - 1).fill('COCOK'));
}

/** Angka satu baris B, dibandingkan dengan ringkasan dari aplikasi Java. */
const dariJava = (r: Ringkasan) => ({
  Omzet: String(r.omzet), 'Setor ke pusat': String(r.setor), 'Untung barang': String(r.untungBarang), Upah: String(r.upah),
  'Pengeluaran lain': String(r.pengeluaranLain), 'UNTUNG BERSIH': String(r.untungBersih),
});
const pembanding = <T>(nama: string) =>
  JSON.parse(readFileSync(new URL(`../pembanding/${nama}.json`, import.meta.url), 'utf8')) as T;

describe('data demo dibanding aplikasi Java', () => {
  beforeAll(async () => {
    await isiDataDemo(db, { izin: 'ya', sandi: 'sandi-demo', reset: true });
    cabang = await cabangAktif(db, 'ARP');
  });

  it.each(['rekap-harian-2026-10', 'rekap-mingguan-2026-11', 'rekap-bulanan-2026', 'rekap-tahunan-2026'])('%s', async (nama) => {
    const java = pembanding<Rekap>(nama);
    const berkas = await rekap(nama.split('-')[1] as Rekap['periode'], { dari: java.dari, sampai: java.sampai });
    hitungUlang(berkas);
    expect(berkas.tabel.B).toHaveLength(java.baris.length + 1);
    java.baris.forEach((baris, i) => expect(berkas.tabel.B[i]).toMatchObject({
      ...dariJava(baris.ringkasan), Bawa: String(baris.ringkasan.bawa), Laku: String(baris.ringkasan.laku), Sisa: String(baris.ringkasan.sisa),
    }));
    expect(berkas.tabel.B.at(-1)).toMatchObject(dariJava(java.total));
    // Harga di data demo tidak pernah berubah, jadi per menu juga harus sama dengan layar aplikasi Java.
    expect(berkas.tabel.C.slice(0, -1).map((c) => [c.Menu, c.Laku, c['Untung barang']]))
      .toEqual(java.perMenu.filter((m) => m.bawa > 0).map((m) => [m.namaMenu, String(m.laku), String(m.untung)]));
  });

  it.each(['07', '08', '09', '10', '11'])('analisis bulan 2026-%s', async (bulan) => {
    const java = pembanding<AnalisisBulan>(`analisis-bulan-2026-${bulan}`);
    const berkas = await analisis(`2026-${bulan}`);
    hitungUlang(berkas);
    expect(berkas.tabel.B).toHaveLength(java.hari.length + 1);
    java.hari.forEach((hari, i) => {
      const baris = berkas.tabel.B[i];
      if (hari.status !== 'JUALAN') {
        expect(baris).toMatchObject({ Omzet: '', 'UNTUNG BERSIH': '', Keterangan: 'Libur, tidak jualan', Tanda: 'LIBUR' });
        return;
      }
      expect(baris).toMatchObject({ ...dariJava(hari.ringkasan), Status: 'Jualan', 'Total laku': String(hari.ringkasan.laku) });
      java.menu.forEach((m, j) => m.namaMenu in (baris ?? {}) && expect(baris?.[m.namaMenu]).toBe(String(hari.laku[j])));
    });
    expect(berkas.hasil).toMatchObject({
      'Hari jualan': String(java.hariJualan), 'Hari libur': String(java.hariLibur), 'Rata-rata sehari': String(java.rataRataUntung),
      'Paling untung': String(java.hariTerbaik?.ringkasan.untungBersih), 'Paling sepi': String(java.hariTerendah?.ringkasan.untungBersih),
    });
  });
});

describe('penandaan dan asal angka', () => {
  beforeEach(async () => {
    await isiDataDasar();
    cabang = await cabangAktif(db, 'ARP');
  });

  it('kepala berkas menyebut cabang, periode, waktu, sumber, dan hasil pemeriksaan', async () => {
    await simpan(contoh('2026-11-09'));
    const { judul, kepala, bagian, hasil } = await rekap('mingguan', NOVEMBER);
    expect(judul).toBe('REKAP MINGGUAN - ANGKRINGAN PAK KECE');
    expect(kepala).toEqual({
      Cabang: 'Cabang Arya Putra (ARP)', Periode: '1 November 2026 sampai 30 November 2026',
      Dibuat: '28 Desember 2026 pukul 14.05 WIB', Sumber: 'Catatan Harian di aplikasi, 1 hari dicatat',
      Satuan: 'uang dalam rupiah, jumlah barang dalam porsi',
      Pemeriksaan: 'SEMUA COCOK (8 dari 8), lihat bagian E',
      Tips: 'tekan Ctrl+A, lalu klik dua kali garis antara kolom A dan B',
    });
    expect(bagian.A).toContainEqual(['UNTUNG BERSIH (Untung barang - Upah - Pengeluaran lain)', '28000']);
    expect(hasil).toMatchObject({ Omzet: '190000', 'Uang masuk': '188000', 'Selisih kas': '-2000' });
  });

  it('harga yang pernah berubah dipisah, sehingga laku x harga tetap tepat', async () => {
    await simpan(contoh('2026-11-09'));
    await db.update(menu).set({ hargaJual: 3500 }).where(eq(menu.kodeMenu, SATE));
    await simpan(contoh('2026-11-12'));
    await simpan(contoh('2026-11-13'));
    const berkas = await rekap('harian', NOVEMBER);
    hitungUlang(berkas);
    expect(berkas.tabel.C.map((c) => [c.Menu, c['Harga jual'], c.Laku, c.Omzet])).toEqual([
      ['Nasi', '5000', '60', '300000'],
      ['Sate, harga 9 Nov 2026', '3000', '30', '90000'],
      ['Sate, harga 12 Nov 2026 sampai 13 Nov 2026', '3500', '60', '210000'],
      ['TOTAL', '', '150', '600000'],
    ]);
  });

  it('setiap keadaan diberi tanda dan alasannya', async () => {
    await simpan(contoh('2026-11-01', { uangTunai: 122_000 }));
    await simpan(contoh('2026-11-03', { uangQris: null }));
    await simpan(contoh('2026-11-04', { uangTunai: 125_000, pengeluaranLain: [] }));
    await simpan(contoh('2026-11-05', { items: [{ kodeMenu: SATE, bawa: 40, sisa: 39 }], uangTunai: 3000, uangQris: 0 }));
    const harian = await rekap('harian', NOVEMBER);
    hitungUlang(harian);
    expect(harian.tabel.B.map((b) => [b.Tanda, b.Keterangan])).toEqual([
      ['OK', 'Pengeluaran lain: Arang 7.000'],
      ['KAS BELUM DICEK', 'QRIS atau tunai belum diisi. Pengeluaran lain: Arang 7.000'],
      ['KAS LEBIH', 'Uang masuk lebih 3.000 dari omzet'],
      ['RUGI', 'Untung barang 1.000 tidak cukup menutup upah dan pengeluaran 32.000. Pengeluaran lain: Arang 7.000'],
      ['', ''],
    ]);
    expect(harian.tabel.B[1]).toMatchObject({ 'Uang QRIS': 'belum diisi', 'Uang tunai': '120000', 'Selisih kas': 'belum dicek' });

    const mingguan = await rekap('mingguan', NOVEMBER);
    hitungUlang(mingguan);
    expect(mingguan.tabel.B.slice(0, 3).map((b) => [b.Minggu, b.Tanda, b.Keterangan])).toEqual([
      ['26 Okt - 1 Nov 2026', 'TERPOTONG', 'Yang dihitung hanya 1 Nov'],
      ['2-8 Nov 2026', 'KAS LEBIH + KAS BELUM DICEK',
        'Uang masuk lebih 3.000 dari omzet hari yang sudah dicek. 1 hari QRIS atau tunai belum diisi'],
      ['9-15 Nov 2026', 'KOSONG', 'Tidak ada catatan'],
    ]);
    // Selisih kas bisa ditelusuri walau sebagian hari belum dicek: 386.000 - 383.000.
    expect(mingguan.hasil).toMatchObject({
      'Hari yang sudah dicek': '3', 'Uang masuk di hari yang sudah dicek': '386000', 'Omzet di hari yang sudah dicek': '383000', 'Selisih kas': '3000',
    });
    // Semua tanda yang dipakai dijelaskan, dan tidak ada penjelasan yang menganggur.
    const dipakai = new Set(mingguan.tabel.B.flatMap((b) => (b.Tanda ? b.Tanda.split(' + ') : [])));
    expect(new Set(mingguan.bagian.F?.map(([baris]) => baris?.split(': ')[0]))).toEqual(dipakai);
  });

  it('analisis menandai hari paling untung, paling sepi, libur, dan yang belum dicatat', async () => {
    await simpan(contoh('2026-10-20'));
    await simpan(contoh('2026-11-01'));
    await simpan(contoh('2026-11-03', { items: [{ kodeMenu: NASI, bawa: 2, sisa: 0 }] }));
    const berkas = await analisis('2026-11');
    hitungUlang(berkas);
    expect(berkas.judul).toBe('ANALISIS NOVEMBER 2026 - ANGKRINGAN PAK KECE');
    expect(berkas.tabel.B.slice(0, 4).map((b) => [b.Tanggal, b.Status, b.Tanda])).toEqual([
      ['Min, 1 Nov 2026', 'Jualan', 'PALING UNTUNG'], ['Sen, 2 Nov 2026', 'Libur', 'LIBUR'],
      ['Sel, 3 Nov 2026', 'Jualan', 'PALING SEPI + RUGI'], ['Rab, 4 Nov 2026', 'Belum ada catatan', 'BELUM ADA CATATAN'],
    ]);
    expect(berkas.hasil).toMatchObject({ 'UNTUNG BERSIH': '-1000', 'Rata-rata sehari': '-500', 'Bulan lalu': '28000', 'Naik atau turun': '-29000' });
    expect(berkas.bagian.A).toContainEqual(['Paling sepi (Selasa, 3 November 2026)', '-29000']);
  });

  it('beberapa pengeluaran dan upah yang berbeda dirinci satu per satu', async () => {
    await simpan(contoh('2026-11-09', { pengeluaranLain: [{ keterangan: '=SUM(A1)', nominal: 5000 }, { keterangan: 'Parkir; motor', nominal: 2000 }] }));
    await simpan(contoh('2026-11-10', { upahHarian: 30_000 }));
    await simpan(contoh('2026-11-11'));
    const berkas = await rekap('bulanan', { dari: '2026-01-01', sampai: '2026-12-31' });
    hitungUlang(berkas);
    expect(berkas.tabel.D.map((d) => [d['Untuk apa'], d.Kali, d.Nominal, d.Jumlah])).toEqual([
      [expect.stringMatching(/^Upah tiap hari jualan: ./), '2', '25000', '50000'],
      [expect.stringMatching(/^Upah tiap hari jualan: ./), '1', '30000', '30000'],
      ['Jumlah upah', '', '', '80000'],
      ['Sen, 9 Nov 2026: =SUM(A1)', '1', '5000', '5000'],
      ['Sen, 9 Nov 2026: Parkir; motor', '1', '2000', '2000'],
      ['Sel, 10 Nov 2026: Arang', '1', '7000', '7000'],
      ['Rab, 11 Nov 2026: Arang', '1', '7000', '7000'],
      ['Jumlah pengeluaran lain', '', '', '21000'],
      ['TOTAL', '', '', '101000'],
    ]);
    expect(berkas.tabel.B[10]?.Bulan).toBe('Bulan November 2026');
  });

  it('penjelasan panjang hanya di kolom pertama dan terakhir, supaya kolom angkanya tidak melebar', async () => {
    await simpan(contoh('2026-11-09', { uangQris: null }));
    for (const { isi } of [
      await unduhRekap(db, cabang, { periode: 'mingguan', ...NOVEMBER }, JAM), await unduhAnalisis(db, cabang, '2026-11', JAM),
    ]) {
      const baris = isi.split('\r\n').map((b) => b.split(';'));
      const terakhir = Math.max(...baris.map((b) => b.length)) - 1;
      for (const sel of baris) {
        expect(sel[0]?.length).toBeLessThanOrEqual(65);
        for (const teks of sel.slice(1, terakhir)) expect(teks.length, teks).toBeLessThanOrEqual(30);
      }
    }
  });

  it('catatan cabang lain tidak masuk ke bagian mana pun', async () => {
    await simpan(contoh('2026-11-09'));
    await simpan(contoh('2026-11-09', { upahHarian: 90_000 }), { kodeCabang: 'BSD' });
    await simpan(contoh('2026-11-10'), { kodeCabang: 'BSD' });
    for (const berkas of [await rekap('harian', NOVEMBER), await analisis('2026-11')]) {
      hitungUlang(berkas);
      expect(berkas.hasil).toMatchObject({ Omzet: '190000', 'UNTUNG BERSIH': '28000' });
      expect(berkas.tabel.C.at(-1)).toMatchObject({ Bawa: '65', Laku: '50' });
      expect(berkas.tabel.D.at(-1)?.Jumlah).toBe('32000');
    }
  });

  it('periode tanpa catatan tetap menjadi berkas yang jelas', async () => {
    const { bagian, kepala } = await rekap('harian', NOVEMBER);
    expect(kepala.Sumber).toBe('Catatan Harian di aplikasi, 0 hari dicatat');
    expect([bagian.B, bagian.C, bagian.D]).toEqual([
      [['Belum ada catatan di periode ini.']], [['Tidak ada menu yang dibawa.']], [['Tidak ada upah atau pengeluaran lain.']],
    ]);
    expect((await analisis('2026-11')).kepala.Pemeriksaan).toMatch(/^SEMUA COCOK/);
  });

  it('data yang rusak ditandai TIDAK COCOK, bukan diam-diam lolos', async () => {
    const catat = vi.spyOn(console, 'error').mockImplementation(() => {});
    await simpan(contoh('2026-11-09'));
    await db.update(detailPembelian).set({ qty: 41 }).where(eq(detailPembelian.kodeMenu, SATE));
    const { kepala, bagian } = await rekap('harian', NOVEMBER);
    expect(kepala.Pemeriksaan).toBe('ADA 2 YANG TIDAK COCOK, lihat bagian E');
    expect(bagian.E?.slice(1, 3)).toEqual([
      ['Bawa - Sisa = Laku', '51', '50', '1', 'TIDAK COCOK'],
      ['Laku di bagian C = Laku di bagian B', '51', '50', '1', 'TIDAK COCOK'],
    ]);
    expect(catat).toHaveBeenCalledOnce();
    catat.mockRestore();
  });
});

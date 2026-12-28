import { beforeEach, describe, expect, it } from 'vitest';
import { analisisBulan, analisisTahun } from '../../server/layanan/analisis';
import { cabangAktif } from '../../server/layanan/cabang';
import { buatBeranda, buatRekap } from '../../server/layanan/rekap';
import type { Cabang } from '../../shared/kontrak/jawaban';
import { skemaKueriRekap } from '../../shared/kontrak/kueri';
import { contoh, db, isiDataDasar, SATE, simpan } from './alat';

let arp: Cabang;

beforeEach(async () => {
  await isiDataDasar();
  arp = await cabangAktif(db, 'ARP');
});

const rekap = (kueri: Record<string, string>, hariIni = '2026-12-29') =>
  buatRekap(db, arp, skemaKueriRekap.parse(kueri), hariIni);
/** Hari yang untung barangnya 1.000 per porsi, tanpa biaya. */
const hariUntung = (tanggal: string, porsi: number) =>
  simpan(contoh(tanggal, { items: [{ kodeMenu: SATE, bawa: porsi, sisa: 0 }], upahHarian: 0, pengeluaranLain: [] }));

describe('rekap', () => {
  it('U-09: minggu pertama 40.000 dan minggu kedua 8.000', async () => {
    await hariUntung('2026-11-09', 26);
    await hariUntung('2026-11-10', 14);
    await hariUntung('2026-11-16', 8);
    const { baris, total } = await rekap({ periode: 'mingguan', dari: '2026-11-01', sampai: '2026-11-30' });
    expect(baris.map((b) => [b.label, b.ringkasan.untungBersih])).toEqual([
      ['26 Okt – 1 Nov 2026', 0],
      ['2–8 Nov 2026', 0],
      ['9–15 Nov 2026', 40_000],
      ['16–22 Nov 2026', 8000],
      ['23–29 Nov 2026', 0],
      ['30 Nov – 6 Des 2026', 0],
    ]);
    expect(total.untungBersih).toBe(48_000);
  });

  it('U-10: pergantian tahun terpisah, dan rekap tahunan mulai dari tahun catatan pertama', async () => {
    await hariUntung('2025-12-31', 10);
    await hariUntung('2026-01-01', 15);
    const { dari, sampai, baris } = await rekap({ periode: 'tahunan' });
    expect([dari, sampai]).toEqual(['2025-01-01', '2026-12-31']);
    expect(baris.map((b) => [b.label, b.ringkasan.untungBersih])).toEqual([['2025', 10_000], ['2026', 15_000]]);
  });

  it.each([
    ['harian', '2026-12-01', '2026-12-31'],
    ['mingguan', '2026-12-01', '2026-12-31'],
    ['bulanan', '2026-01-01', '2026-12-31'],
    ['tahunan', '2026-01-01', '2026-12-31'],
  ])('rentang bawaan %s pada cabang tanpa catatan', async (periode, dari, sampai) => {
    expect(await rekap({ periode })).toMatchObject({ dari, sampai, total: { hariDicatat: 0 } });
  });

  it('menolak rentang terbalik dan rentang di atas 10 tahun', async () => {
    await expect(rekap({ dari: '2026-12-31', sampai: '2026-01-01' }))
      .rejects.toMatchObject({ status: 400, message: 'Tanggal akhir tidak boleh sebelum tanggal awal.' });
    await expect(rekap({ dari: '2010-01-01', sampai: '2026-01-01' }))
      .rejects.toMatchObject({ status: 400, message: 'Rentang rekap maksimal 10 tahun.' });
  });

  it('banyak menu dan banyak pengeluaran tidak melipatgandakan biaya', async () => {
    await simpan(contoh('2026-12-29', {
      pengeluaranLain: [{ keterangan: 'Arang', nominal: 5000 }, { keterangan: 'Parkir', nominal: 2000 }],
    }));
    const { total, perMenu } = await rekap({ periode: 'harian' });
    expect(total).toMatchObject({ omzet: 190_000, upah: 25_000, pengeluaranLain: 7000, untungBersih: 28_000 });
    expect(perMenu.map((m) => [m.namaMenu, m.laku, m.untung])).toEqual([['Nasi', 20, 30_000], ['Sate', 30, 30_000]]);
  });

  it('menghitung hari yang uangnya belum diperiksa', async () => {
    await simpan(contoh('2026-12-28'));
    await simpan(contoh('2026-12-29', { uangQris: null }));
    expect((await rekap({ periode: 'harian' })).total)
      .toMatchObject({ uangQris: 68_000, uangTunai: 240_000, uangMasuk: 308_000, selisihKas: -2000, hariBelumDiperiksa: 1 });
  });
});

it('U-19: rekap, beranda, dan analisis tidak mencampur catatan cabang lain', async () => {
  await simpan(contoh('2026-12-29'), { kodeCabang: 'BSD' });
  await simpan(contoh('2026-12-31'), { kodeCabang: 'BSD' });
  await hariUntung('2026-12-28', 3);
  const { total, baris, perMenu } = await rekap({ periode: 'harian' });
  expect(total).toMatchObject({ hariDicatat: 1, bawa: 3, laku: 3, sisa: 0, pengeluaran: 0, untungBersih: 3000 });
  expect(baris.map((b) => b.mulai)).toEqual(['2026-12-28']);
  expect(perMenu.map((m) => m.bawa)).toEqual([0, 3]);

  const b = await buatBeranda(db, arp, '2026-12-29');
  expect([b.hariIniDicatat, b.tahunIni.untungBersih]).toEqual([false, 3000]);

  const bulan = await analisisBulan(db, arp, '2026-12');
  expect(bulan).toMatchObject({ hariJualan: 1, rincianPengeluaran: [], total: { untungBersih: 3000 } });
  expect(bulan.hari[28]).toMatchObject({ status: 'NANTI', laku: [0, 0] });

  const bsd = await cabangAktif(db, 'BSD');
  expect((await analisisTahun(db, bsd, 2026, '2026-12-29')).total.untungBersih).toBe(56_000);
});

describe('beranda', () => {
  it('U-18: hari, minggu, bulan, dan tahun ini masing-masing 28.000', async () => {
    await simpan(contoh('2026-12-29'));
    const b = await buatBeranda(db, arp, '2026-12-29');
    expect(b.hariIniDicatat).toBe(true);
    expect([b.hariIni, b.mingguIni, b.bulanIni, b.tahunIni].map((r) => r.untungBersih)).toEqual(Array(4).fill(28_000));
    expect(b.tujuhHari.map((h) => h.ringkasan.untungBersih)).toEqual([0, 0, 0, 0, 0, 0, 28_000]);
    expect(b.tujuhHari[0]?.label).toBe('Rab, 23 Des 2026');
  });

  it('minggu dan tujuh hari terakhir tetap utuh saat berganti tahun', async () => {
    await hariUntung('2026-12-26', 1);
    await hariUntung('2026-12-27', 2);
    await hariUntung('2026-12-28', 4);
    await hariUntung('2027-01-01', 8);
    const b = await buatBeranda(db, arp, '2027-01-01');
    expect(b.mingguIni.untungBersih).toBe(12_000);
    expect(b.bulanIni.untungBersih).toBe(8000);
    expect(b.tahunIni.untungBersih).toBe(8000);
    expect(b.tujuhHari.map((h) => h.ringkasan.untungBersih)).toEqual([1000, 2000, 4000, 0, 0, 0, 8000]);
  });
});

describe('analisis', () => {
  it('U-21: 1 dan 3 Januari 2027', async () => {
    await simpan(contoh('2027-01-01'));
    await simpan(contoh('2027-01-03'));
    const a = await analisisBulan(db, arp, '2027-01');
    expect(a).toMatchObject({
      label: 'Januari 2027', hariJualan: 2, hariLibur: 1, rataRataUntung: 28_000, total: { untungBersih: 56_000 },
    });
    expect(a.hari.slice(0, 4).map((h) => h.status)).toEqual(['JUALAN', 'LIBUR', 'JUALAN', 'NANTI']);
    expect(a.perMenu[0]).toMatchObject({ namaMenu: 'Sate', laku: 60, persenLaku: 60, persenTerjual: 75, rataRataLaku: 30 });
    // Dua hari sama untungnya, jadi yang dipilih tanggal lebih awal.
    expect([a.hariTerbaik?.tanggal, a.hariTerendah?.tanggal]).toEqual(['2027-01-01', '2027-01-01']);
    expect(a.rincianPengeluaran.map((p) => p.noPengeluaran))
      .toEqual(['KL-ARP-270101-1', 'KL-ARP-270101-2', 'KL-ARP-270103-1', 'KL-ARP-270103-2']);
  });

  it('bulan tanpa catatan tetap bisa dibuka', async () => {
    expect(await analisisBulan(db, arp, '2026-02')).toMatchObject({
      hariJualan: 0, hariLibur: 0, rataRataUntung: 0, hariTerbaik: null, hariTerendah: null, rincianPengeluaran: [],
    });
  });

  it('analisis tahun memuat 12 bulan dan tahun berjalan', async () => {
    await hariUntung('2025-11-30', 5);
    const a = await analisisTahun(db, arp, 2025, '2026-12-29');
    expect(a.tahunTersedia).toEqual([2026, 2025]);
    expect(a.bulan).toHaveLength(12);
    expect(a.bulan[10]).toMatchObject({ bulan: '2025-11', hariJualan: 1, menuTerlaris: 'Sate', nanti: false });
    expect(a.bulan[9]).toMatchObject({ hariJualan: 0, menuTerlaris: null });
    expect((await analisisTahun(db, arp, 2026, '2026-11-15')).bulan.map((b) => b.nanti).lastIndexOf(false)).toBe(10);
  });
});

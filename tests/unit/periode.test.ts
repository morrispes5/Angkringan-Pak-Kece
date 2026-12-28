import { describe, expect, it } from 'vitest';
import { jumlahkan, ringkasanHari } from '../../shared/domain/hitung';
import {
  labelPeriode, pecahPeriode, rekapPeriode, statusHari, periodeUtuh,
} from '../../shared/domain/periode';

/** Hari dengan laba tertentu. Hanya labanya yang penting di sini. */
const laba = (omzet: number) => ringkasanHari({
  bawa: 1, laku: 1, sisa: 0, omzet, setor: 0, upah: 0, pengeluaranLain: 0, uangQris: null, uangTunai: null,
});
const ringkas = (baris: ReturnType<typeof rekapPeriode>) =>
  baris.map(({ label, ringkasan }) => [label, ringkasan.untungBersih]);

describe('labelPeriode', () => {
  it.each([
    ['harian', '2026-11-24', 'Sel, 24 Nov 2026'],
    ['harian', '2026-08-02', 'Min, 2 Agu 2026'],
    ['mingguan', '2026-11-24', '23–29 Nov 2026'],
    ['mingguan', '2026-11-01', '26 Okt – 1 Nov 2026'],
    ['mingguan', '2027-01-01', '28 Des – 3 Jan 2027'],
    ['bulanan', '2026-11-24', 'November 2026'],
    ['tahunan', '2026-11-24', '2026'],
  ] as const)('%s %s: %s', (periode, tanggal, label) => {
    expect(labelPeriode(periode, tanggal)).toBe(label);
  });
});

describe('pecahPeriode', () => {
  it('memotong minggu di ujung bulan, labelnya tetap minggu utuh', () => {
    expect(pecahPeriode('mingguan', '2026-11-01', '2026-11-30')).toEqual([
      { label: '26 Okt – 1 Nov 2026', mulai: '2026-11-01', akhir: '2026-11-01' },
      { label: '2–8 Nov 2026', mulai: '2026-11-02', akhir: '2026-11-08' },
      { label: '9–15 Nov 2026', mulai: '2026-11-09', akhir: '2026-11-15' },
      { label: '16–22 Nov 2026', mulai: '2026-11-16', akhir: '2026-11-22' },
      { label: '23–29 Nov 2026', mulai: '2026-11-23', akhir: '2026-11-29' },
      { label: '30 Nov – 6 Des 2026', mulai: '2026-11-30', akhir: '2026-11-30' },
    ]);
  });

  it('membagi setahun menjadi 12 bulan utuh', () => {
    const bulan = pecahPeriode('bulanan', '2028-01-01', '2028-12-31');
    expect(bulan).toHaveLength(12);
    expect(bulan[1]).toEqual({ label: 'Februari 2028', mulai: '2028-02-01', akhir: '2028-02-29' });
    expect(bulan[11]?.akhir).toBe('2028-12-31');
  });
});

describe('rekapPeriode', () => {
  it('U-09: minggu dimulai Senin', () => {
    const harian = new Map([
      ['2026-11-09', laba(26_000)],
      ['2026-11-10', laba(14_000)],
      ['2026-11-16', laba(8000)],
    ]);
    const mingguan = rekapPeriode('mingguan', '2026-11-01', '2026-11-30', harian);
    expect(ringkas(mingguan).filter(([, untung]) => untung !== 0)).toEqual([
      ['9–15 Nov 2026', 40_000],
      ['16–22 Nov 2026', 8000],
    ]);
    expect(mingguan[0]?.ringkasan).toEqual(jumlahkan([]));
  });

  it('minggu yang terpotong hanya menjumlahkan tanggal di bulan itu', () => {
    const harian = new Map([
      ['2026-10-31', laba(5000)],
      ['2026-11-01', laba(7000)],
    ]);
    expect(ringkas(rekapPeriode('mingguan', '2026-11-01', '2026-11-30', harian))[0]).toEqual(['26 Okt – 1 Nov 2026', 7000]);
  });

  it('U-10: pergantian tahun memisahkan hari, bulan, dan tahun', () => {
    const harian = new Map([
      ['2025-12-31', laba(10_000)],
      ['2026-01-01', laba(15_000)],
    ]);
    const rekap = (periode: Parameters<typeof rekapPeriode>[0]) =>
      ringkas(rekapPeriode(periode, '2025-12-01', '2026-01-31', harian));
    expect(rekap('harian')).toEqual([['Rab, 31 Des 2025', 10_000], ['Kam, 1 Jan 2026', 15_000]]);
    expect(rekap('bulanan')).toEqual([['Desember 2025', 10_000], ['Januari 2026', 15_000]]);
    expect(rekap('tahunan')).toEqual([['2025', 10_000], ['2026', 15_000]]);
  });
});

describe('statusHari', () => {
  it.each([
    ['2026-11-22', false, 'NANTI'],
    ['2026-11-23', true, 'JUALAN'],
    ['2026-11-25', false, 'LIBUR'],
    ['2026-11-30', true, 'JUALAN'],
    ['2026-12-01', false, 'NANTI'],
  ])('catatan 23 sampai 30 November, tanggal %s: %s %s', (tanggal, dicatat, status) => {
    expect(statusHari(tanggal, dicatat, '2026-11-23', '2026-11-30')).toBe(status);
  });

  it('tanpa catatan sama sekali semuanya NANTI', () => {
    expect(statusHari('2026-11-25', false, null, null)).toBe('NANTI');
  });
});

it('mengenali periode yang terpotong', () => {
  expect(periodeUtuh('mingguan', '2026-11-02', '2026-11-08')).toBe(true);
  expect(periodeUtuh('mingguan', '2026-11-01', '2026-11-01')).toBe(false);
  expect(periodeUtuh('mingguan', '2026-11-30', '2026-11-30')).toBe(false);
  expect(periodeUtuh('bulanan', '2026-02-01', '2026-02-28')).toBe(true);
  expect(periodeUtuh('bulanan', '2026-02-02', '2026-02-28')).toBe(false);
  expect(periodeUtuh('harian', '2026-11-01', '2026-11-01')).toBe(true);
});

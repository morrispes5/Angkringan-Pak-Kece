import { describe, expect, it } from 'vitest';
import {
  akhirBulan, awalMinggu, hariIni, salam, tambahHari, tanggalHari, tanggalSah, tanggalPanjang, waktuJakarta,
} from '../../shared/domain/tanggal';

describe('hariIni', () => {
  it('memakai tanggal Jakarta, bukan tanggal UTC', () => {
    // Pukul 23.59 dan 00.00 di Jakarta sama-sama masih tanggal 28 di UTC.
    expect(hariIni(new Date('2026-12-28T16:59:59Z'))).toBe('2026-12-28');
    expect(hariIni(new Date('2026-12-28T17:00:00Z'))).toBe('2026-12-29');
  });

  it('berganti tahun pada tengah malam Jakarta', () => {
    expect(hariIni(new Date('2026-12-31T17:00:00Z'))).toBe('2027-01-01');
  });
});

describe('tanggalHari', () => {
  it.each([
    ['2026-12-28', 'Senin, 28 Desember 2026'],
    ['2026-11-01', 'Minggu, 1 November 2026'],
    ['2028-02-29', 'Selasa, 29 Februari 2028'],
  ])('%s menjadi %s', (tanggal, teks) => {
    expect(tanggalHari(tanggal)).toBe(teks);
  });
});

describe('tanggalSah', () => {
  it.each(['2026-12-28', '2028-02-29', '2000-01-01', '2100-12-31'])('menerima %s', (tanggal) => {
    expect(tanggalSah(tanggal)).toBe(true);
  });

  it.each(['2026-02-29', '2026-11-31', '2026-13-01', '2026-1-1', '1999-12-31', '2101-01-01', '28-12-2026', '', 'besok'])(
    'menolak "%s"',
    (tanggal) => {
      expect(tanggalSah(tanggal)).toBe(false);
    },
  );
});

describe('tambahHari', () => {
  it.each([
    ['2026-12-31', 1, '2027-01-01'],
    ['2027-01-01', -1, '2026-12-31'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-02-28', 1, '2026-03-01'],
    ['2026-11-01', 0, '2026-11-01'],
  ])('%s digeser %d hari menjadi %s', (tanggal, jumlah, hasil) => {
    expect(tambahHari(tanggal, jumlah)).toBe(hasil);
  });
});

describe('awalMinggu', () => {
  it('Senin sampai Minggu memiliki awal yang sama', () => {
    const seminggu = Array.from({ length: 7 }, (_, i) => tambahHari('2026-12-28', i));
    expect(seminggu.at(-1)).toBe('2027-01-03');
    expect(new Set(seminggu.map(awalMinggu))).toEqual(new Set(['2026-12-28']));
    expect(awalMinggu('2027-01-04')).toBe('2027-01-04');
  });
});

describe('akhirBulan', () => {
  it.each([
    ['2026-12-05', '2026-12-31'],
    ['2026-02-01', '2026-02-28'],
    ['2028-02-10', '2028-02-29'],
    ['2026-04-30', '2026-04-30'],
  ])('%s berakhir %s', (tanggal, hasil) => {
    expect(akhirBulan(tanggal)).toBe(hasil);
  });
});

describe('salam', () => {
  it.each([
    ['00:00', 'Selamat pagi'],
    ['10:59', 'Selamat pagi'],
    ['11:00', 'Selamat siang'],
    ['15:00', 'Selamat sore'],
    ['18:00', 'Selamat malam'],
    ['23:59', 'Selamat malam'],
  ])('pukul %s WIB: %s', (pukul, teks) => {
    expect(salam(new Date(`2026-12-28T${pukul}:00+07:00`))).toBe(teks);
  });
});

it('tanggal panjang dan waktu Jakarta untuk kepala berkas CSV', () => {
  expect(tanggalPanjang('2026-12-28')).toBe('28 Desember 2026');
  // Pukul 18.05 UTC sudah masuk tanggal berikutnya di Jakarta.
  expect(waktuJakarta(new Date('2026-12-31T18:05:00Z'))).toBe('1 Januari 2027 pukul 01.05 WIB');
});

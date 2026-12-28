import { describe, expect, it } from 'vitest';
import { hariIni, salam, tanggalHari } from '../../shared/domain/tanggal';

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

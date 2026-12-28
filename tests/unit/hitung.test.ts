import { describe, expect, it } from 'vitest';
import {
  hitungMenu, jumlahkan, jumlahMenu, ringkasanHari, statusKas, type AngkaHari, type IsiMenu,
} from '../../shared/domain/hitung';

const SATE: IsiMenu = { bawa: 40, sisa: 10, hargaJual: 3000, hargaBeli: 2000 };
const NASI: IsiMenu = { bawa: 25, sisa: 5, hargaJual: 5000, hargaBeli: 3500 };

function hari(menu: IsiMenu[], lain: Partial<Omit<AngkaHari, 'bawa' | 'laku' | 'sisa' | 'omzet' | 'setor'>> = {}) {
  return ringkasanHari({
    ...jumlahMenu(menu), upah: 0, pengeluaranLain: 0, uangQris: null, uangTunai: null, ...lain,
  });
}

describe('contoh wajib PRD bagian 6', () => {
  const uang = { upah: 25_000, pengeluaranLain: 7000, uangTunai: 120_000, uangQris: 68_000 };

  it('untung bersih 28.000 dan uang kurang 2.000', () => {
    const hasil = hari([SATE, NASI], uang);
    expect(hasil).toEqual({
      hariDicatat: 1,
      bawa: 65,
      laku: 50,
      sisa: 15,
      omzet: 190_000,
      setor: 130_000,
      untungBarang: 60_000,
      upah: 25_000,
      pengeluaranLain: 7000,
      pengeluaran: 32_000,
      untungBersih: 28_000,
      uangQris: 68_000,
      uangTunai: 120_000,
      uangMasuk: 188_000,
      selisihKas: -2000,
      hariBelumDiperiksa: 0,
    });
    expect(statusKas(hasil.selisihKas)).toBe('KURANG');
  });

  it('untung bersih 26.000 setelah sisa sate dikoreksi menjadi 12', () => {
    const hasil = hari([{ ...SATE, sisa: 12 }, NASI], uang);
    expect(hasil.laku).toBe(48);
    expect(hasil.untungBersih).toBe(26_000);
  });
});

describe('U-11: sate bawa 40, upah 10.000', () => {
  it.each([
    [0, 30_000],
    [5, 25_000],
    [10, 20_000],
    [15, 15_000],
    [20, 10_000],
    [25, 5000],
    [30, 0],
    [35, -5000],
    [39, -9000],
    [40, -10_000],
  ])('sisa %d menghasilkan laba %d', (sisa, laba) => {
    expect(hari([{ ...SATE, sisa }], { upah: 10_000 }).untungBersih).toBe(laba);
  });
});

it('U-16: catatan 26 Oktober 2026', () => {
  const hasil = hari([
    { bawa: 35, sisa: 12, hargaJual: 4000, hargaBeli: 3000 },
    { bawa: 105, sisa: 39, hargaJual: 3000, hargaBeli: 2000 },
    { bawa: 15, sisa: 9, hargaJual: 2000, hargaBeli: 1500 },
    { bawa: 10, sisa: 0, hargaJual: 2000, hargaBeli: 1000 },
    { bawa: 5, sisa: 2, hargaJual: 4000, hargaBeli: 3000 },
    { bawa: 15, sisa: 7, hargaJual: 2000, hargaBeli: 1500 },
  ], { upah: 50_000, pengeluaranLain: 50_000, uangQris: 320_000, uangTunai: 135_000 });
  expect(hasil).toMatchObject({
    laku: 116, omzet: 350_000, setor: 241_000, untungBersih: 9000, uangMasuk: 455_000, selisihKas: 105_000,
  });
  expect(statusKas(hasil.selisihKas)).toBe('LEBIH');
});

describe('hitungMenu', () => {
  it('menghitung satu menu', () => {
    expect(hitungMenu(SATE)).toEqual({ laku: 30, untungPerPorsi: 1000, omzet: 90_000, setor: 60_000, untung: 30_000 });
  });

  it('menolak sisa yang lebih dari bawa', () => {
    expect(() => hitungMenu({ ...SATE, sisa: 41 })).toThrow('Sisa tidak boleh lebih dari bawa.');
  });
});

describe('uang masuk dan selisih kas', () => {
  it('tidak pernah mengubah untung bersih', () => {
    const laba = [
      { uangQris: null, uangTunai: null },
      { uangQris: 0, uangTunai: 0 },
      { uangQris: 68_000, uangTunai: 120_000 },
      { uangQris: 9_000_000, uangTunai: 0 },
    ].map((uang) => hari([SATE, NASI], { upah: 25_000, pengeluaranLain: 7000, ...uang }).untungBersih);
    expect(laba).toEqual([28_000, 28_000, 28_000, 28_000]);
  });

  it('QRIS kosong berarti belum diperiksa, QRIS 0 berarti pas', () => {
    const kosong = hari([SATE, NASI], { uangTunai: 190_000 });
    expect(kosong).toMatchObject({ uangQris: null, uangMasuk: 190_000, selisihKas: null, hariBelumDiperiksa: 1 });
    expect(statusKas(kosong.selisihKas)).toBe('BELUM');

    const nol = hari([SATE, NASI], { uangTunai: 190_000, uangQris: 0 });
    expect(nol).toMatchObject({ uangQris: 0, uangMasuk: 190_000, selisihKas: 0, hariBelumDiperiksa: 0 });
    expect(statusKas(nol.selisihKas)).toBe('PAS');
  });
});

describe('jumlahkan', () => {
  it('daftar kosong bernilai nol, dan uangnya kosong', () => {
    expect(jumlahkan([])).toMatchObject({
      hariDicatat: 0, omzet: 0, untungBersih: 0, uangQris: null, uangMasuk: 0, selisihKas: null, hariBelumDiperiksa: 0,
    });
  });

  it('selisih kas hanya dari hari yang QRIS dan tunainya terisi', () => {
    const total = jumlahkan([
      hari([SATE, NASI], { uangQris: 68_000, uangTunai: 120_000 }),
      hari([SATE], { uangTunai: 50_000 }),
      hari([NASI]),
    ]);
    expect(total).toMatchObject({
      hariDicatat: 3, uangQris: 68_000, uangTunai: 170_000, uangMasuk: 238_000, selisihKas: -2000, hariBelumDiperiksa: 2,
    });
  });

  it('hari rugi mengurangi jumlahnya', () => {
    const total = jumlahkan([
      hari([SATE], { upah: 10_000 }),
      hari([{ ...SATE, sisa: 40 }], { upah: 50_000, pengeluaranLain: 5000 }),
    ]);
    expect(total.untungBersih).toBe(20_000 - 55_000);
    expect(total.untungBersih).toBe(total.omzet - total.setor - total.upah - total.pengeluaranLain);
  });

  it('tidak mengubah ringkasan aslinya', () => {
    const satu = hari([SATE]);
    const salinan = { ...satu };
    jumlahkan([satu, satu]);
    expect(satu).toEqual(salinan);
  });
});

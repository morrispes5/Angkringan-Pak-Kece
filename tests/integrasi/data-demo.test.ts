import { beforeEach, describe, expect, it } from 'vitest';
import { isiDataDemo } from '../../scripts/data-demo';
import { analisisTahun } from '../../server/layanan/analisis';
import { cabangAktif } from '../../server/layanan/cabang';
import { contoh, db, isiDataDasar, jumlahBaris, simpan } from './alat';

const sandi = 'sandi-demo';

beforeEach(async () => {
  await isiDataDasar();
  await simpan(contoh('2026-12-29'));
});

describe('data demo', () => {
  it.each([undefined, '', 'tidak', 'YA'])('menolak bila IZINKAN_DATA_DEMO "%s", walau reset diminta', async (izin) => {
    const sebelum = await jumlahBaris();
    await expect(isiDataDemo(db, { izin, sandi, reset: true })).rejects.toThrow('Ditolak');
    expect(await jumlahBaris()).toEqual(sebelum);
  });

  it.each([undefined, '', 'pendek7'])('menolak kata sandi akun demo "%s"', async (kosong) => {
    await expect(isiDataDemo(db, { izin: 'ya', sandi: kosong, reset: true })).rejects.toThrow('SANDI_AKUN_DEMO');
    expect((await jumlahBaris()).penjualan).toBe(1);
  });

  it('menolak database yang sudah berisi bila reset tidak diminta', async () => {
    const sebelum = await jumlahBaris();
    await expect(isiDataDemo(db, { izin: 'ya', sandi, reset: false })).rejects.toThrow('Database sudah berisi data');
    expect(await jumlahBaris()).toEqual(sebelum);
  });

  it('hasilnya sama dengan tabel PRD bagian 8', async () => {
    expect(await isiDataDemo(db, { izin: 'ya', sandi, reset: true })).toBe(134);
    const { bulan, total, hariLibur } = await analisisTahun(db, await cabangAktif(db), 2026, '2026-12-28');
    expect(bulan.filter((b) => b.hariJualan > 0).map((b) => [b.label, b.hariJualan, b.hariLibur, b.ringkasan.untungBersih]))
      .toEqual([
        ['Juli 2026', 28, 3, 2_245_500],
        ['Agustus 2026', 27, 4, 2_532_500],
        ['September 2026', 25, 5, 2_299_000],
        ['Oktober 2026', 28, 3, 2_941_500],
        ['November 2026', 26, 4, 2_864_000],
      ]);
    expect([total.hariDicatat, hariLibur, total.untungBersih]).toEqual([134, 19, 12_882_500]);
  });
});

// Mencocokkan hasil layanan dengan jawaban API aplikasi Java terhadap data demo yang sama.
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { isiDataDemo } from '../../scripts/data-demo';
import { analisisBulan, analisisTahun } from '../../server/layanan/analisis';
import { cabangAktif } from '../../server/layanan/cabang';
import { ambilCatatan } from '../../server/layanan/catatan';
import { buatRekap } from '../../server/layanan/rekap';
import { daftarAdmin } from '../../server/repositori/admin';
import { daftarCabang } from '../../server/repositori/cabang';
import { daftarKategori, daftarMenu } from '../../server/repositori/master';
import type { Periode } from '../../shared/domain/periode';
import type { Cabang, CatatanHarian } from '../../shared/kontrak/jawaban';
import { db } from './alat';

const HARI_INI = '2026-12-28';
const pembanding = (nama: string): unknown =>
  JSON.parse(readFileSync(new URL(`../pembanding/${nama}.json`, import.meta.url), 'utf8'));

/**
 * Menyamakan bentuk, bukan angka. Ringkasan baru punya dua kolom tambahan, dan uang yang kosong bernilai null
 * sedangkan acuan menulis 0 (referensi/BACA-DULU.md).
 */
function bentukAcuan(nilai: unknown): unknown {
  if (Array.isArray(nilai)) return nilai.map(bentukAcuan);
  if (typeof nilai !== 'object' || nilai === null) return nilai;
  const isi = Object.fromEntries(Object.entries(nilai).map(([k, v]) => [k, bentukAcuan(v)]));
  delete isi.selisihKas;
  delete isi.hariBelumDiperiksa;
  if ('uangQris' in isi) isi.uangQris ??= 0;
  if ('uangTunai' in isi) isi.uangTunai ??= 0;
  return isi;
}

/** Acuan hanya mengenal satu pengeluaran lain per hari dan tidak punya `diubahPada`. */
function catatanAcuan({ diubahPada, pengeluaranLain, ...catatan }: CatatanHarian) {
  expect(diubahPada === null).toBe(!catatan.sudahDicatat);
  return bentukAcuan({
    ...catatan,
    pengeluaranLain: pengeluaranLain.reduce((total, p) => total + p.nominal, 0),
    keteranganLain: pengeluaranLain.map((p) => p.keterangan).join(', '),
  });
}

let arp: Cabang;

beforeAll(async () => {
  await isiDataDemo(db, { izin: 'ya', sandi: 'sandi-demo', reset: true });
  arp = await cabangAktif(db);
});

it.each(['2026-07-01', '2026-10-26', '2026-11-18', '2026-11-30'])('catatan harian %s', async (tanggal) => {
  expect(catatanAcuan(await ambilCatatan(db, arp, tanggal))).toEqual(pembanding(`harian-${tanggal}`));
});

it.each(['rekap-harian-2026-10', 'rekap-mingguan-2026-11', 'rekap-bulanan-2026', 'rekap-tahunan-2026'])('%s', async (nama) => {
  const acuan = pembanding(nama) as { periode: Periode; dari: string; sampai: string };
  const { periode, dari, sampai } = acuan;
  expect(bentukAcuan(await buatRekap(db, arp, { periode, dari, sampai }, HARI_INI))).toEqual(acuan);
});

it('rekap tahunan tanpa rentang sama dengan acuan', async () => {
  expect(bentukAcuan(await buatRekap(db, arp, { periode: 'tahunan' }, HARI_INI))).toEqual(pembanding('rekap-tahunan-2026'));
});

it('analisis tahun 2026', async () => {
  expect(bentukAcuan(await analisisTahun(db, arp, 2026, HARI_INI))).toEqual(pembanding('analisis-2026'));
});

it.each(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11'])('analisis bulan %s', async (bulan) => {
  expect(bentukAcuan(await analisisBulan(db, arp, bulan))).toEqual(pembanding(`analisis-bulan-${bulan}`));
});

describe('data master', () => {
  it('cabang, kategori, dan menu', async () => {
    expect(await daftarCabang(db)).toEqual(pembanding('cabang'));
    expect(await daftarKategori(db)).toEqual(pembanding('kategori'));
    expect(await daftarMenu(db)).toEqual(pembanding('menu'));
  });

  it('admin, selain waktu dibuatnya', async () => {
    const tanpaWaktu = (daftar: object[]) => daftar.map((a) => ({ ...a, dibuatPada: null }));
    expect(tanpaWaktu(await daftarAdmin(db))).toEqual(tanpaWaktu(pembanding('admin') as object[]));
  });
});

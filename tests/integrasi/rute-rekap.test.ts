// Rute /api/beranda, /api/rekap, dan berkas CSV-nya. Hitungannya diuji di rekap.test.ts.
import { beforeEach, describe, expect, it } from 'vitest';
import { buatApp } from '../../server/app';
import { buatAutentikasi } from '../../server/autentikasi';
import { hariIni } from '../../shared/domain/tanggal';
import type { Ringkasan } from '../../shared/domain/hitung';
import type { Beranda, Rekap } from '../../shared/kontrak/jawaban';
import { bacaCsv } from '../baca-csv';
import { contoh, db, isiDataDasar, SANDI, SATE, simpan } from './alat';

const ALAMAT = 'http://localhost:5173';
const app = buatApp({ db, autentikasi: buatAutentikasi(db, { alamat: ALAMAT, rahasia: 'rahasia-khusus-tes-minimal-32-karakter' }) });
let kuki = '';

const minta = (jalur: string, cabang?: string) =>
  app.request(`${ALAMAT}/api${jalur}`, { headers: { cookie: kuki, ...(cabang && { 'X-Cabang': cabang }) } });

beforeEach(async () => {
  await isiDataDasar();
  const masuk = await app.request(`${ALAMAT}/api/auth/sign-in/username`, {
    method: 'POST', headers: { 'content-type': 'application/json', origin: ALAMAT },
    body: JSON.stringify({ username: 'admin', password: SANDI }),
  });
  kuki = masuk.headers.getSetCookie()[0]?.split(';')[0] ?? '';
});

describe('/api/rekap/csv', () => {
  it.each([
    ['harian', 'dari=2026-11-01&sampai=2026-11-30', 'rekap-harian-arp-2026-11-01_sd_2026-11-30.csv'],
    ['mingguan', 'dari=2026-11-01&sampai=2026-11-30', 'rekap-mingguan-arp-2026-11-01_sd_2026-11-30.csv'],
    ['bulanan', 'dari=2026-01-01&sampai=2026-12-31', 'rekap-bulanan-arp-2026-01-01_sd_2026-12-31.csv'],
    ['tahunan', '', `rekap-tahunan-arp-2026-01-01_sd_${hariIni().slice(0, 4)}-12-31.csv`],
  ])('%s: setiap angkanya sama dengan data layar', async (periode, rentang, nama) => {
    await simpan(contoh('2026-11-09'));
    await simpan(contoh('2026-11-10', { uangQris: null }));
    await simpan(contoh('2026-11-16', { items: [{ kodeMenu: SATE, bawa: 5, sisa: 5 }] }));
    await simpan(contoh('2026-11-09'), { kodeCabang: 'BSD' });

    const csv = await minta(`/rekap/csv?periode=${periode}&${rentang}`);
    expect(csv.status).toBe(200);
    expect(csv.headers.get('content-type')).toBe('text/csv; charset=utf-8');
    expect(csv.headers.get('content-disposition')).toBe(`attachment; filename="${nama}"`);
    expect(csv.headers.get('cache-control')).toBe('no-store');

    const layar = await (await minta(`/rekap?periode=${periode}&${rentang}`)).json() as Rekap;
    // response.text() membuang BOM, jadi byte-nya diperiksa terpisah.
    const isi = await csv.bytes();
    expect([...isi.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const { B } = bacaCsv(new TextDecoder().decode(isi)).tabel;
    const angka = (r: Ringkasan) => [
      r.bawa, r.sisa, r.laku, r.omzet, r.setor, r.untungBarang, r.upah, r.pengeluaranLain, r.untungBersih, r.uangMasuk,
    ].map(String);
    expect(B.map((b) => [
      'Bawa', 'Sisa', 'Laku', 'Omzet', 'Setor ke pusat', 'Untung barang', 'Upah', 'Pengeluaran lain', 'UNTUNG BERSIH', 'Uang masuk',
    ].map((k) => b[k]))).toEqual([...layar.baris.map((b) => angka(b.ringkasan)), angka(layar.total)]);
    expect(layar.total).toMatchObject({ hariDicatat: 3, hariBelumDiperiksa: 1, untungBersih: 28_000 * 2 - 32_000 });
  });

  it('pilihan yang salah ditolak dengan pesan', async () => {
    expect((await minta('/rekap/csv?periode=windu')).status).toBe(400);
    expect(await (await minta('/rekap?dari=2026-02-30')).json())
      .toMatchObject({ pesan: "Parameter 'dari' tidak sesuai format yang diharapkan." });
    expect((await minta('/rekap?dari=2026-02-02&sampai=2026-02-01')).status).toBe(400);
    expect((await minta('/rekap', 'XXX')).status).toBe(404);
  });
});

it('/api/beranda memakai cabang dari header dan tanggal Jakarta', async () => {
  await simpan(contoh(hariIni()), { kodeCabang: 'BSD' });
  const bsd = await (await minta('/beranda', 'BSD')).json() as Beranda;
  expect(bsd).toMatchObject({ tanggal: hariIni(), hariIniDicatat: true, tahunIni: { untungBersih: 28_000 } });
  expect(await (await minta('/beranda')).json()).toMatchObject({ cabang: { kodeCabang: 'ARP' }, hariIniDicatat: false });
});

it('/api/analisis: tahun, bulan, dan CSV-nya', async () => {
  await simpan(contoh('2026-11-09'));
  await simpan(contoh('2026-11-09'), { kodeCabang: 'BSD' });
  expect(await (await minta('/analisis?tahun=2026')).json()).toMatchObject({ tahun: 2026, total: { hariDicatat: 1 } });
  expect(await (await minta('/analisis')).json()).toMatchObject({ tahun: Number(hariIni().slice(0, 4)) });
  expect(await (await minta('/analisis/bulan?bulan=2026-11')).json()).toMatchObject({ label: 'November 2026', hariJualan: 1 });
  expect(await (await minta('/analisis/bulan')).json()).toMatchObject({ bulan: hariIni().slice(0, 7) });
  const csv = await minta('/analisis/csv?bulan=2026-11', 'BSD');
  expect(csv.headers.get('content-disposition')).toBe('attachment; filename="analisis-bsd-2026-11.csv"');
  expect(await csv.text()).toContain('Cabang BSD (BSD)');
  expect((await minta('/analisis?tahun=26')).status).toBe(400);
  expect((await minta('/analisis/csv?bulan=2026-13')).status).toBe(400);
});

it('teks dengan karakter kosong ditolak rapi, bukan menjadi kesalahan server', async () => {
  for (const [metode, jalur, isi] of [
    ['POST', '/kategori', { namaKategori: 'a\u0000b' }], ['DELETE', '/menu/%00', undefined],
    ['PUT', '/harian', { ...contoh(hariIni()), pengeluaranLain: [{ keterangan: '\u0000', nominal: 1 }] }],
  ] as const) {
    const jawaban = await app.request(`${ALAMAT}/api${jalur}`, {
      method: metode, headers: { cookie: kuki, origin: ALAMAT, 'content-type': 'application/json' }, body: isi && JSON.stringify(isi),
    });
    expect([jawaban.status, await jawaban.json()], jalur)
      .toEqual([400, { pesan: 'Format data tidak valid. Periksa kembali isian angka, tanggal, dan JSON.' }]);
  }
});

it('tanpa sesi semuanya ditolak', async () => {
  kuki = '';
  for (const jalur of ['/beranda', '/rekap', '/rekap/csv', '/analisis', '/analisis/bulan', '/analisis/csv']) expect((await minta(jalur)).status).toBe(401);
});

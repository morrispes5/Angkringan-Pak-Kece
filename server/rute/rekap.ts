import { Hono, type Context } from 'hono';
import { hariIni } from '../../shared/domain/tanggal.js';
import { skemaKueriBulan, skemaKueriRekap, skemaKueriTahun } from '../../shared/kontrak/kueri.js';
import type { Database } from '../db/koneksi.js';
import { cabangAktif } from '../layanan/cabang.js';
import { analisisBulan, analisisTahun } from '../layanan/analisis.js';
import { buatBeranda, buatRekap } from '../layanan/rekap.js';
import { unduhAnalisis, unduhRekap, type BerkasCsv } from '../layanan/unduhan.js';
import { bacaKueri, type Lingkup } from './bantu.js';

export function ruteRekap(db: Database) {
  const cabang = (c: Context) => cabangAktif(db, c.req.header('X-Cabang'));
  return new Hono<Lingkup>()
    .get('/', async (c) => c.json(await buatRekap(db, await cabang(c), bacaKueri(c, skemaKueriRekap), hariIni())))
    .get('/csv', async (c) => kirimCsv(c, await unduhRekap(db, await cabang(c), bacaKueri(c, skemaKueriRekap))));
}

export function ruteAnalisis(db: Database) {
  const cabang = (c: Context) => cabangAktif(db, c.req.header('X-Cabang'));
  const bulan = (c: Context) => bacaKueri(c, skemaKueriBulan).bulan ?? hariIni().slice(0, 7);
  return new Hono<Lingkup>()
    .get('/', async (c) => {
      const { tahun = Number(hariIni().slice(0, 4)) } = bacaKueri(c, skemaKueriTahun);
      return c.json(await analisisTahun(db, await cabang(c), tahun, hariIni()));
    })
    .get('/bulan', async (c) => c.json(await analisisBulan(db, await cabang(c), bulan(c))))
    .get('/csv', async (c) => kirimCsv(c, await unduhAnalisis(db, await cabang(c), bulan(c))));
}

export function ruteBeranda(db: Database) {
  return new Hono<Lingkup>()
    .get('/', async (c) => c.json(await buatBeranda(db, await cabangAktif(db, c.req.header('X-Cabang')), hariIni())));
}

function kirimCsv(c: Context, { nama, isi }: BerkasCsv): Response {
  return c.body(isi, 200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${nama}"`,
  });
}

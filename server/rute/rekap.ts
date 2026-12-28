import { Hono, type Context } from 'hono';
import { hariIni } from '../../shared/domain/tanggal.js';
import { skemaKueriRekap } from '../../shared/kontrak/kueri.js';
import type { Database } from '../db/koneksi.js';
import { cabangAktif } from '../layanan/cabang.js';
import { csvRekap, type BerkasCsv } from '../layanan/csv.js';
import { buatBeranda, buatRekap } from '../layanan/rekap.js';
import { bacaKueri, type Lingkup } from './bantu.js';

export function ruteRekap(db: Database) {
  const susun = async (c: Context) =>
    buatRekap(db, await cabangAktif(db, c.req.header('X-Cabang')), bacaKueri(c, skemaKueriRekap), hariIni());
  return new Hono<Lingkup>()
    .get('/', async (c) => c.json(await susun(c)))
    // Memakai hasil yang sama dengan layar, jadi jumlahnya tidak mungkin berbeda.
    .get('/csv', async (c) => kirimCsv(c, csvRekap(await susun(c))));
}

export function ruteBeranda(db: Database) {
  return new Hono<Lingkup>()
    .get('/', async (c) => c.json(await buatBeranda(db, await cabangAktif(db, c.req.header('X-Cabang')), hariIni())));
}

export function kirimCsv(c: Context, { nama, isi }: BerkasCsv): Response {
  return c.body(isi, 200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${nama}"`,
  });
}

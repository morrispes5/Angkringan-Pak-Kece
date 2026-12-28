import { Hono } from 'hono';
import { hariIni } from '../../shared/domain/tanggal.js';
import { skemaCatatan } from '../../shared/kontrak/catatan.js';
import { skemaKueriHapus, skemaKueriHarian } from '../../shared/kontrak/kueri.js';
import type { Database } from '../db/koneksi.js';
import { cabangAktif } from '../layanan/cabang.js';
import { ambilCatatan, hapusCatatanHari, simpanCatatan } from '../layanan/catatan.js';
import { bacaIsi, bacaKueri, type Lingkup } from './bantu.js';

export function ruteHarian(db: Database) {
  return new Hono<Lingkup>()
    .get('/', async (c) => {
      const { tanggal = hariIni() } = bacaKueri(c, skemaKueriHarian);
      return c.json(await ambilCatatan(db, await cabangAktif(db, c.req.header('X-Cabang')), tanggal));
    })
    .put('/', async (c) => {
      const isian = await bacaIsi(c, skemaCatatan(hariIni()));
      const cabang = await cabangAktif(db, c.req.header('X-Cabang'));
      return c.json(await simpanCatatan(db, cabang, isian, c.get('admin').username));
    })
    .delete('/', async (c) => {
      const { tanggal } = bacaKueri(c, skemaKueriHapus);
      await hapusCatatanHari(db, await cabangAktif(db, c.req.header('X-Cabang')), tanggal);
      return c.body(null, 204);
    });
}

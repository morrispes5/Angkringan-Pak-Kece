import { Hono } from 'hono';
import { skemaCabang, skemaUbahCabang } from '../../shared/kontrak/master.js';
import type { Database } from '../db/koneksi.js';
import { hapusCabangKosong, tambahCabang, ubahCabang } from '../layanan/cabang.js';
import { daftarCabang } from '../repositori/cabang.js';
import { bacaIsi, type Lingkup } from './bantu.js';

export function ruteCabang(db: Database) {
  return new Hono<Lingkup>()
    .get('/', async (c) => c.json(await daftarCabang(db)))
    .post('/', async (c) => c.json(await tambahCabang(db, await bacaIsi(c, skemaCabang)), 201))
    .put('/:kode', async (c) => c.json(await ubahCabang(db, c.req.param('kode'), await bacaIsi(c, skemaUbahCabang))))
    .delete('/:kode', async (c) => {
      await hapusCabangKosong(db, c.req.param('kode'));
      return c.body(null, 204);
    });
}

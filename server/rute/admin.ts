import { Hono } from 'hono';
import { skemaAdmin, skemaUbahAdmin } from '../../shared/kontrak/akun.js';
import type { Database } from '../db/koneksi.js';
import { hapusAkun, tambahAdmin, ubahAdmin } from '../layanan/admin.js';
import { daftarAdmin } from '../repositori/admin.js';
import { bacaIsi, type Lingkup } from './bantu.js';

export function ruteAdmin(db: Database) {
  return new Hono<Lingkup>()
    .get('/', async (c) => c.json(await daftarAdmin(db)))
    .post('/', async (c) => c.json(await tambahAdmin(db, await bacaIsi(c, skemaAdmin)), 201))
    .put('/:username', async (c) => c.json(await ubahAdmin(db, c.req.param('username'), await bacaIsi(c, skemaUbahAdmin))))
    .delete('/:username', async (c) => {
      await hapusAkun(db, c.req.param('username'), c.get('admin').username);
      return c.body(null, 204);
    });
}

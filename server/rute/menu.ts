import { Hono } from 'hono';
import { skemaKategori, skemaMenu, skemaUbahMenu } from '../../shared/kontrak/master.js';
import type { Database } from '../db/koneksi.js';
import { hapusKategoriKosong, tambahKategori, ubahKategori } from '../layanan/kategori.js';
import { hapusMenuBaru, kodeMenuBerikutnya, tambahMenu, ubahMenu } from '../layanan/menu.js';
import { daftarKategori, daftarMenu } from '../repositori/master.js';
import { bacaIsi, type Lingkup } from './bantu.js';

export function ruteMenu(db: Database) {
  return new Hono<Lingkup>()
    .get('/', async (c) => c.json(await daftarMenu(db)))
    .get('/kode-berikutnya', async (c) => c.json({ kodeMenu: await kodeMenuBerikutnya(db) }))
    .post('/', async (c) => c.json(await tambahMenu(db, await bacaIsi(c, skemaMenu)), 201))
    .put('/:kode', async (c) => c.json(await ubahMenu(db, c.req.param('kode'), await bacaIsi(c, skemaUbahMenu))))
    .delete('/:kode', async (c) => {
      await hapusMenuBaru(db, c.req.param('kode'));
      return c.body(null, 204);
    });
}

export function ruteKategori(db: Database) {
  return new Hono<Lingkup>()
    .get('/', async (c) => c.json(await daftarKategori(db)))
    .post('/', async (c) => c.json(await tambahKategori(db, await bacaIsi(c, skemaKategori)), 201))
    .put('/:nama', async (c) => c.json(await ubahKategori(db, c.req.param('nama'), await bacaIsi(c, skemaKategori))))
    .delete('/:nama', async (c) => {
      await hapusKategoriKosong(db, c.req.param('nama'));
      return c.body(null, 204);
    });
}

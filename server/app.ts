import { Hono } from 'hono';
import type { Autentikasi } from './autentikasi.js';
import type { Database } from './db/koneksi.js';
import { jawabGalat } from './galat.js';
import { ruteAdmin } from './rute/admin.js';
import type { Lingkup } from './rute/bantu.js';
import { ruteCabang } from './rute/cabang.js';
import { ruteHarian } from './rute/harian.js';
import { ruteKategori, ruteMenu } from './rute/menu.js';
import { ruteAnalisis, ruteBeranda, ruteRekap } from './rute/rekap.js';
import { periksaSesi, ruteAkunSaya, ruteMasuk, tolakSitusLain } from './rute/sesi.js';

interface Kebutuhan {
  db: Database;
  autentikasi: Autentikasi;
}

export function buatApp({ db, autentikasi }: Kebutuhan) {
  const app = new Hono<Lingkup>().basePath('/api');
  app.onError(jawabGalat);
  app.notFound((c) => c.json({ pesan: 'Alamat yang diminta tidak ditemukan.' }, 404));
  app.use(async (c, next) => {
    c.header('Cache-Control', 'no-store');
    await next();
  });

  app.use(tolakSitusLain(autentikasi.options.baseURL));

  app.route('/', ruteMasuk(db, autentikasi));
  // Semua yang ditulis di bawah baris ini wajib punya sesi, termasuk alamat yang tidak ada.
  app.use(periksaSesi(db, autentikasi));

  app.get('/sehat', (c) => c.json({ status: 'sehat' }));
  app.route('/', ruteAkunSaya(autentikasi));
  app.route('/cabang', ruteCabang(db));
  app.route('/admin', ruteAdmin(db));
  app.route('/menu', ruteMenu(db));
  app.route('/kategori', ruteKategori(db));
  app.route('/harian', ruteHarian(db));
  app.route('/beranda', ruteBeranda(db));
  app.route('/rekap', ruteRekap(db));
  app.route('/analisis', ruteAnalisis(db));
  return app;
}

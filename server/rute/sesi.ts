// Masuk, keluar, dan pemeriksaan sesi. Rute bawaan Better Auth yang lain sengaja tidak dibuka,
// termasuk pendaftaran, ganti kata sandi, dan pemeriksaan username.
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { skemaMasuk } from '../../shared/kontrak/akun.js';
import type { Autentikasi } from '../autentikasi.js';
import type { Database } from '../db/koneksi.js';
import { GalatLayanan } from '../layanan/galat.js';
import { cariAdminDariSesi } from '../repositori/admin.js';
import { bacaIsi, salinKuki, type Lingkup } from './bantu.js';

const PESAN_MASUK_SALAH = 'Username atau password salah.';
const PESAN_SESI = 'Sesi berakhir. Silakan login terlebih dahulu.';

/**
 * Browser selalu mengirim header Origin saat mengubah data. Bila isinya bukan alamat aplikasi ini,
 * permintaannya datang dari situs lain, atau BETTER_AUTH_URL belum diisi dengan benar.
 */
export function tolakSitusLain(alamat: string): MiddlewareHandler {
  return async (c, next) => {
    const asal = c.req.header('origin');
    if (asal && asal !== alamat && c.req.method !== 'GET') {
      throw new GalatLayanan(403, 'Permintaan ditolak karena alamat aplikasi tidak sesuai dengan pengaturan server.');
    }
    await next();
  };
}

/** Satu-satunya rute yang bisa dipakai tanpa sesi. */
export function ruteMasuk(db: Database, autentikasi: Autentikasi) {
  return new Hono().post('/auth/sign-in/username', async (c) => {
    const { username, password } = await bacaIsi(c, skemaMasuk);
    const jawaban = await teruskan(autentikasi, c, { username, password });
    if (jawaban.status === 429) {
      throw new GalatLayanan(429, 'Terlalu banyak percobaan masuk. Tunggu satu menit, lalu coba lagi.');
    }
    if (jawaban.status >= 500) throw new Error(`Better Auth menjawab status ${jawaban.status} saat masuk.`);
    if (!jawaban.ok) throw new GalatLayanan(401, PESAN_MASUK_SALAH);

    const { user } = await jawaban.json() as { user: { id: string } };
    const admin = await cariAdminDariSesi(db, user.id);
    if (!admin) throw new GalatLayanan(401, PESAN_MASUK_SALAH);
    salinKuki(jawaban.headers, c);
    // Jawaban asli Better Auth memuat token sesi. Browser cukup menerima cookie dan data akunnya.
    return c.json(admin);
  });
}

export function periksaSesi(db: Database, autentikasi: Autentikasi): MiddlewareHandler<Lingkup> {
  return async (c, next) => {
    const { headers, response: sesi } = await autentikasi.api.getSession({ headers: c.req.raw.headers, returnHeaders: true });
    // Saat masa sesi diperpanjang, masa berlaku cookie di perangkat harus ikut diperpanjang.
    salinKuki(headers, c);
    const admin = sesi && await cariAdminDariSesi(db, sesi.user.id);
    if (!admin) throw new GalatLayanan(401, PESAN_SESI);
    c.set('admin', admin);
    await next();
  };
}

export function ruteAkunSaya(autentikasi: Autentikasi) {
  return new Hono<Lingkup>()
    .get('/saya', (c) => c.json(c.get('admin')))
    .post('/auth/sign-out', async (c) => {
      const jawaban = await teruskan(autentikasi, c, {});
      if (!jawaban.ok) throw new Error(`Better Auth menjawab status ${jawaban.status} saat keluar.`);
      salinKuki(jawaban.headers, c);
      return c.body(null, 204);
    });
}

/** Meneruskan permintaan ke Better Auth hanya dengan isi yang sudah diperiksa. */
function teruskan(autentikasi: Autentikasi, c: Context, isi: object): Promise<Response> {
  const headers = new Headers(c.req.raw.headers);
  headers.delete('content-length');
  headers.set('content-type', 'application/json');
  return autentikasi.handler(new Request(c.req.url, { method: 'POST', headers, body: JSON.stringify(isi) }));
}

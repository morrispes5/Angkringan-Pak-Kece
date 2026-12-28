// Masuk, sesi, dan akun lewat API yang sama dengan yang dijalankan Vercel.
import { getAuthTables } from 'better-auth/db';
import { eq, getTableColumns, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { buatApp } from '../../server/app';
import { buatAutentikasi } from '../../server/autentikasi';
import { account, admin, cabang, penjualan, rateLimit, session, user, verification } from '../../server/db/skema';
import { contoh, db, isiDataDasar, jumlahBaris, SANDI, simpan } from './alat';

const ALAMAT = 'https://angkringan.example';
const autentikasi = buatAutentikasi(db, { alamat: ALAMAT, rahasia: 'rahasia-khusus-tes-minimal-32-karakter' });
const app = buatApp({ db, autentikasi });
const SEHARI = 24 * 60 * 60 * 1000;

interface Pilihan {
  metode?: string;
  isi?: unknown;
  kuki?: string;
  ip?: string;
  asal?: string;
}

function minta(jalur: string, { metode = 'GET', isi, kuki, ip = '10.0.0.1', asal = ALAMAT }: Pilihan = {}) {
  return app.request(`${ALAMAT}/api${jalur}`, {
    method: metode,
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip, origin: asal, ...(kuki && { cookie: kuki }) },
    body: isi === undefined ? undefined : JSON.stringify(isi),
  });
}

const cobaMasuk = (username: string, password: string, lain: Pilihan = {}) =>
  minta('/auth/sign-in/username', { metode: 'POST', isi: { username, password }, ...lain });

const kukiDari = (jawaban: Response) => jawaban.headers.getSetCookie().map((k) => k.split(';')[0]).join('; ');

async function masuk(username = 'admin', password = SANDI): Promise<string> {
  const jawaban = await cobaMasuk(username, password, { ip: `10.1.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
  expect(jawaban.status).toBe(200);
  return kukiDari(jawaban);
}

beforeEach(isiDataDasar);

describe('masuk', () => {
  it('memberi cookie sesi HttpOnly 90 hari dan data akun tanpa token', async () => {
    const jawaban = await cobaMasuk(' ADMIN ', SANDI);
    expect(jawaban.status).toBe(200);
    expect(await jawaban.json()).toEqual({
      username: 'admin', namaLengkap: 'Admin Demo', dibuatPada: expect.any(String), jumlahCatatan: 0,
    });
    const [kuki, ...lain] = jawaban.headers.getSetCookie();
    expect(lain).toEqual([]);
    expect(kuki).toMatch(/^__Secure-better-auth\.session_token=/);
    for (const sifat of ['Max-Age=7776000', 'Path=/', 'HttpOnly', 'Secure', 'SameSite=Lax']) expect(kuki).toContain(sifat);
    expect(jawaban.headers.get('cache-control')).toBe('no-store');
  });

  it.each([
    ['admin', 'salah-sekali'],
    ['tidak.ada', SANDI],
    ['ab', SANDI],
    ['nama salah!', SANDI],
  ])('menolak %s dengan pesan yang sama', async (username, password) => {
    const jawaban = await cobaMasuk(username, password);
    expect(jawaban.status).toBe(401);
    expect(await jawaban.json()).toEqual({ pesan: 'Username atau password salah.' });
    expect(jawaban.headers.getSetCookie()).toEqual([]);
  });

  it('memeriksa isian kosong dan isi yang bukan JSON', async () => {
    const kosong = await cobaMasuk('', '');
    expect(kosong.status).toBe(400);
    expect(await kosong.json()).toEqual({
      pesan: 'Validasi gagal', kesalahan: { username: 'Username wajib diisi', password: 'Password wajib diisi' },
    });
    const rusak = await app.request(`${ALAMAT}/api/auth/sign-in/username`, { method: 'POST', body: '{' });
    expect(rusak.status).toBe(400);
  });

  it('percobaan keenam dalam semenit ditolak, juga dengan kata sandi yang benar', async () => {
    for (let i = 0; i < 5; i += 1) expect((await cobaMasuk('admin', 'tebakan-salah')).status).toBe(401);
    const ditahan = await cobaMasuk('admin', SANDI);
    expect(ditahan.status).toBe(429);
    expect(await ditahan.json()).toEqual({ pesan: 'Terlalu banyak percobaan masuk. Tunggu satu menit, lalu coba lagi.' });
    // Penghitungnya di database, dan perangkat dengan alamat lain tidak ikut tertahan.
    expect((await db.select().from(rateLimit)).map((r) => r.count)).toEqual([5]);
    expect((await cobaMasuk('admin', SANDI, { ip: '10.0.0.2' })).status).toBe(200);
    // Setelah satu menit boleh mencoba lagi.
    await db.update(rateLimit).set({ lastRequest: sql`${rateLimit.lastRequest} - 61000` });
    expect((await cobaMasuk('admin', SANDI)).status).toBe(200);
  });

  it.each(['https://situs-lain.example', 'http://angkringan.example', 'null'])('permintaan dari %s ditolak', async (asal) => {
    const jawaban = await cobaMasuk('admin', SANDI, { asal });
    expect(jawaban.status).toBe(403);
    expect(jawaban.headers.getSetCookie()).toEqual([]);
    // Cookie yang sah pun tidak membantu situs lain mengubah data.
    const hapus = await minta('/cabang/BSD', { metode: 'DELETE', kuki: await masuk(), asal });
    expect(hapus.status).toBe(403);
    expect(await db.$count(cabang)).toBe(2);
  });
});

describe('tanpa sesi', () => {
  it('setiap rute yang terdaftar menolak, kecuali masuk', async () => {
    const rute = app.routes.filter((r) => r.method !== 'ALL' && r.path !== '/api/auth/sign-in/username');
    expect(rute.length).toBeGreaterThanOrEqual(11);
    for (const { method, path } of rute) {
      const jawaban = await minta(path.replace('/api', '').replace(/:\w+/, 'ARP'), { metode: method, isi: method === 'GET' ? undefined : {} });
      expect([method, path, jawaban.status]).toEqual([method, path, 401]);
      expect(await jawaban.json()).toEqual({ pesan: 'Sesi berakhir. Silakan login terlebih dahulu.' });
    }
  });

  it('U-14: membaca dan menyimpan catatan ditolak, dan data tetap utuh', async () => {
    await simpan(contoh('2026-12-29'));
    const sebelum = [await jumlahBaris(), await db.select().from(penjualan)];
    expect((await minta('/harian?tanggal=2026-12-29')).status).toBe(401);
    expect((await minta('/harian', { metode: 'PUT', isi: contoh('2026-12-29', { uangQris: 0 }) })).status).toBe(401);
    expect((await minta('/harian?tanggal=2026-12-29', { metode: 'DELETE' })).status).toBe(401);
    expect([await jumlahBaris(), await db.select().from(penjualan)]).toEqual(sebelum);
  });

  it.each([
    '/auth/sign-up/email', '/auth/sign-in/email', '/auth/is-username-available', '/auth/request-password-reset',
    '/auth/reset-password', '/auth/get-session', '/auth/update-user', '/auth/change-password', '/auth/delete-user',
    '/auth/list-sessions', '/auth/ok', '/AUTH/sign-up/email', '/auth//sign-up/email', '/auth/sign-in/username/../../sign-up/email',
  ])('rute bawaan %s tidak bisa dipakai', async (jalur) => {
    const isi = { email: 'penyusup@contoh.id', name: 'Penyusup', username: 'penyusup', password: 'sandi-penyusup', newPassword: 'x' };
    expect((await minta(jalur, { metode: 'POST', isi })).status).toBe(401);
    expect((await minta(jalur)).status).toBe(401);
    // Setelah masuk pun rute itu tidak ada.
    const kuki = await masuk();
    expect((await minta(jalur, { metode: 'POST', isi, kuki })).status).toBe(404);
    expect(await db.$count(user)).toBe(2);
    expect(await db.$count(admin)).toBe(2);
  });

  it('pendaftaran tetap mati walau rute Better Auth dipanggil langsung', async () => {
    const jawaban = await autentikasi.handler(new Request(`${ALAMAT}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: ALAMAT },
      body: JSON.stringify({ email: 'penyusup@contoh.id', name: 'Penyusup', username: 'penyusup', password: 'sandi-penyusup' }),
    }));
    expect(jawaban.status).toBe(400);
    expect(await db.$count(user)).toBe(2);
  });

  it('cookie palsu atau yang diubah ditolak', async () => {
    const kuki = await masuk();
    for (const palsu of ['__Secure-better-auth.session_token=abc.def', kuki.replace(/=./, '=x'), `${kuki.slice(0, -4)}AAAA`]) {
      expect((await minta('/saya', { kuki: palsu })).status).toBe(401);
    }
  });
});

describe('sesi', () => {
  it('membuka data setelah masuk, dan tertutup lagi setelah keluar', async () => {
    const kuki = await masuk();
    expect(await (await minta('/saya', { kuki })).json()).toMatchObject({ username: 'admin' });
    expect(await (await minta('/sehat', { kuki })).json()).toEqual({ status: 'sehat' });
    expect((await minta('/tidak-ada', { kuki })).status).toBe(404);

    const keluar = await minta('/auth/sign-out', { metode: 'POST', isi: {}, kuki });
    expect(keluar.status).toBe(204);
    expect(keluar.headers.getSetCookie().join()).toContain('Max-Age=0');
    // Cookie lama yang disalin sebelum keluar juga tidak berlaku lagi.
    expect((await minta('/saya', { kuki })).status).toBe(401);
    expect(await db.$count(session)).toBe(0);
  });

  it('diperpanjang menjadi 90 hari lagi saat dipakai di hari berikutnya', async () => {
    const kuki = await masuk();
    expect((await minta('/saya', { kuki })).headers.getSetCookie()).toEqual([]);

    await db.update(session).set({ expiresAt: new Date(Date.now() + 40 * SEHARI) });
    const jawaban = await minta('/saya', { kuki });
    expect(jawaban.status).toBe(200);
    expect(jawaban.headers.getSetCookie().join()).toContain('Max-Age=7776000');
    const [sesi] = await db.select().from(session);
    expect(Math.round(((sesi?.expiresAt.getTime() ?? 0) - Date.now()) / SEHARI)).toBe(90);
  });

  it('sesi yang sudah lewat masa berlakunya ditolak', async () => {
    const kuki = await masuk();
    await db.update(session).set({ expiresAt: new Date(Date.now() - 1000) });
    expect((await minta('/saya', { kuki })).status).toBe(401);
  });
});

describe('akun', () => {
  const BARU = { username: 'Kasir.1', namaLengkap: 'Kasir Baru', password: 'sandi-kasir' };
  let kuki: string;
  beforeEach(async () => {
    kuki = await masuk();
  });

  it('U-20: akun baru bisa masuk, dan akun yang sedang dipakai tidak bisa dihapus', async () => {
    const jawaban = await minta('/admin', { metode: 'POST', isi: BARU, kuki });
    expect(jawaban.status).toBe(201);
    expect(await jawaban.json()).toMatchObject({ username: 'kasir.1', namaLengkap: 'Kasir Baru', jumlahCatatan: 0 });

    const kukiKasir = await masuk('kasir.1', BARU.password);
    const ditolak = await minta('/admin/kasir.1', { metode: 'DELETE', kuki: kukiKasir });
    expect(ditolak.status).toBe(409);
    expect(await ditolak.json()).toEqual({ pesan: 'Akun yang sedang dipakai login tidak bisa dihapus.' });
    expect((await minta('/saya', { kuki: kukiKasir })).status).toBe(200);
  });

  it('kata sandi disimpan sebagai hash', async () => {
    const daftar = await db.select().from(account);
    for (const { password } of daftar) expect(password).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
  });

  it('username yang sama ditolak walau huruf besarnya berbeda, tanpa sisa data', async () => {
    const jawaban = await minta('/admin', { metode: 'POST', isi: { ...BARU, username: 'ADMIN' }, kuki });
    expect(jawaban.status).toBe(409);
    expect(await jawaban.json()).toEqual({ pesan: "Username 'admin' sudah dipakai." });
    expect([await db.$count(user), await db.$count(account), await db.$count(admin)]).toEqual([2, 2, 2]);
  });

  it('dua pendaftaran bersamaan dengan username yang sama hanya menghasilkan satu akun', async () => {
    const hasil = await Promise.all([1, 2, 3].map(() => minta('/admin', { metode: 'POST', isi: BARU, kuki })));
    expect(hasil.map((h) => h.status).sort()).toEqual([201, 409, 409]);
    expect([await db.$count(user), await db.$count(account), await db.$count(admin)]).toEqual([3, 3, 3]);
  });

  it('gagal di tengah tidak meninggalkan setengah akun', async () => {
    await db.execute(sql`create function uji_gagal() returns trigger language plpgsql as $$ begin raise exception 'sengaja gagal'; end $$`);
    await db.execute(sql`create trigger uji_gagal before insert or delete on ${admin} for each row execute function uji_gagal()`);
    const { error } = console;
    console.error = () => undefined;
    try {
      const gagal = await minta('/admin', { metode: 'POST', isi: BARU, kuki });
      expect(gagal.status).toBe(500);
      // Rincian dari database tidak boleh sampai ke pengguna.
      expect(await gagal.json()).toEqual({ pesan: 'Terjadi kesalahan pada server. Silakan coba lagi.' });
      expect((await minta('/admin/pengelola', { metode: 'DELETE', kuki })).status).toBe(500);
    } finally {
      console.error = error;
      await db.execute(sql`drop function uji_gagal() cascade`);
    }
    expect([await db.$count(user), await db.$count(account), await db.$count(admin)]).toEqual([2, 2, 2]);
  });

  it('mengganti nama tidak mengubah kata sandi atau mengakhiri sesi', async () => {
    const jawaban = await minta('/admin/admin', { metode: 'PUT', isi: { namaLengkap: 'Admin Baru', password: '' }, kuki });
    expect(await jawaban.json()).toMatchObject({ username: 'admin', namaLengkap: 'Admin Baru' });
    expect(await (await minta('/saya', { kuki })).json()).toMatchObject({ namaLengkap: 'Admin Baru' });
    await masuk('admin', SANDI);
  });

  it('mengganti kata sandi mengakhiri semua sesi akun itu saja', async () => {
    const [hp, laptop] = [await masuk('pengelola'), await masuk('pengelola')];
    const isi = { namaLengkap: 'Pengelola Demo', password: 'sandi-pengganti' };
    expect((await minta('/admin/pengelola', { metode: 'PUT', isi, kuki })).status).toBe(200);
    for (const lama of [hp, laptop]) expect((await minta('/saya', { kuki: lama })).status).toBe(401);
    expect((await minta('/saya', { kuki })).status).toBe(200);
    expect((await cobaMasuk('pengelola', SANDI)).status).toBe(401);
    await masuk('pengelola', 'sandi-pengganti');
  });

  it('menghapus akun mengakhiri sesinya, tetapi akun yang pernah mencatat tidak bisa dihapus', async () => {
    const kukiPengelola = await masuk('pengelola');
    await simpan(contoh('2026-12-29'), { username: 'pengelola' });
    const ditolak = await minta('/admin/pengelola', { metode: 'DELETE', kuki });
    expect(ditolak.status).toBe(409);
    expect(await ditolak.json()).toEqual({ pesan: "Admin 'pengelola' tidak bisa dihapus karena sudah mencatat 1 hari jualan." });

    await db.delete(penjualan);
    await db.execute(sql`truncate pembelian, retur, pengeluaran cascade`);
    expect((await minta('/admin/pengelola', { metode: 'DELETE', kuki })).status).toBe(204);
    expect((await minta('/saya', { kuki: kukiPengelola })).status).toBe(401);
    expect(await db.$count(user, eq(user.username, 'pengelola'))).toBe(0);
    expect((await minta('/admin/pengelola', { metode: 'DELETE', kuki })).status).toBe(404);
  });
});

it('tabel Better Auth di skema sesuai dengan versi pustaka yang terpasang', () => {
  const punyaKita = { user, session, account, verification, rateLimit };
  const diharapkan = getAuthTables(autentikasi.options);
  expect(Object.keys(diharapkan).sort()).toEqual(Object.keys(punyaKita).sort());
  for (const [nama, tabel] of Object.entries(punyaKita)) {
    const kolom = getTableColumns(tabel) as Record<string, { notNull: boolean }>;
    const isi = Object.entries(diharapkan[nama]?.fields ?? {});
    expect([nama, Object.keys(kolom).sort()]).toEqual([nama, ['id', ...isi.map(([k]) => k)].sort()]);
    for (const [k, { required }] of isi) expect([nama, k, kolom[k]?.notNull]).toEqual([nama, k, required !== false]);
  }
});

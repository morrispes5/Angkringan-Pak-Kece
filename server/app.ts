import { Hono } from 'hono';

export const app = new Hono().basePath('/api');

app.get('/sehat', (c) => c.json({ status: 'sehat' }));

app.notFound((c) => c.json({ pesan: 'Alamat yang diminta tidak ditemukan.' }, 404));

app.onError((galat, c) => {
  // Rincian hanya masuk log server. Pengguna menerima pesan umum.
  console.error(galat);
  return c.json({ pesan: 'Terjadi kesalahan pada server. Silakan coba lagi.' }, 500);
});

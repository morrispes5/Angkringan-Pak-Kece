import { mkdirSync } from 'node:fs';
import { request } from '@playwright/test';
import { isiDataDemo } from '../../scripts/data-demo';
import { buatDatabase, buatKolam } from '../../server/db/koneksi';
import { jalankanMigrasi } from '../../server/db/migrasi';
import { ALAMAT, DATABASE_LAYAR, KEADAAN_MASUK, SANDI_LAYAR } from './pengaturan';

/** Mengisi database tes layar dengan data demo, lalu masuk sekali. Cookie-nya dipakai semua tes yang memerlukan sesi. */
export default async function siapkan() {
  if (!new URL(DATABASE_LAYAR).pathname.endsWith('_uji')) {
    throw new Error('Database tes layar harus berakhiran "_uji" karena isinya dihapus.');
  }
  const kolam = buatKolam(DATABASE_LAYAR);
  try {
    await kolam.query('DROP SCHEMA IF EXISTS drizzle CASCADE; DROP SCHEMA public CASCADE; CREATE SCHEMA public');
    await jalankanMigrasi(DATABASE_LAYAR);
    await isiDataDemo(buatDatabase(kolam), { izin: 'ya', sandi: SANDI_LAYAR, reset: false });
  } finally {
    await kolam.end();
  }

  const klien = await request.newContext({ baseURL: ALAMAT, extraHTTPHeaders: { origin: ALAMAT } });
  const jawaban = await klien.post('/api/auth/sign-in/username', { data: { username: 'admin', password: SANDI_LAYAR } });
  if (!jawaban.ok()) throw new Error(`Gagal masuk sebelum tes layar: ${jawaban.status()} ${await jawaban.text()}`);
  mkdirSync('test-results', { recursive: true });
  await klien.storageState({ path: KEADAAN_MASUK });
  await klien.dispose();
}

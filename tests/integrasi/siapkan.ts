import { buatKolam } from '../../server/db/koneksi';
import { jalankanMigrasi } from '../../server/db/migrasi';
import { alamatDatabaseUji } from './alamat';

/** Mengosongkan database uji lalu menjalankan semua migrasi dari awal, sekali sebelum seluruh tes integrasi. */
export default async function siapkan() {
  const alamat = alamatDatabaseUji();
  const kolam = buatKolam(alamat);
  try {
    await kolam.query('DROP SCHEMA IF EXISTS drizzle CASCADE; DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  } finally {
    await kolam.end();
  }
  await jalankanMigrasi(alamat);
  // Migrasi yang sudah jalan tidak boleh diulang.
  await jalankanMigrasi(alamat);
}

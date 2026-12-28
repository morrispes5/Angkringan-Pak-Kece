import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { buatKolam } from './koneksi.js';

const FOLDER_MIGRASI = fileURLToPath(new URL('../../drizzle', import.meta.url));

/** Menjalankan migrasi yang belum pernah dijalankan. Aman diulang. */
export async function jalankanMigrasi(alamat: string): Promise<void> {
  const kolam = buatKolam(alamat);
  try {
    await migrate(drizzle({ client: kolam }), { migrationsFolder: FOLDER_MIGRASI });
  } finally {
    await kolam.end();
  }
}

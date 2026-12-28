// Menyamakan susunan tabel di database dengan folder drizzle/. Jalankan dengan `pnpm db:migrasi`.
import { jalankanMigrasi } from '../server/db/migrasi.js';
import { alamatDatabase, namaDatabase } from './lingkungan.js';

const alamat = alamatDatabase();
await jalankanMigrasi(alamat);
console.log(`Migrasi selesai: ${namaDatabase(alamat)}`);

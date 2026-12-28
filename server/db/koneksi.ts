import { drizzle, type NodePgQueryResultHKT } from 'drizzle-orm/node-postgres';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import * as skema from './skema.js';

/** Database biasa atau transaksi yang sedang berjalan. Repositori menerima keduanya. */
export type Database = PgDatabase<NodePgQueryResultHKT, typeof skema>;

/** Kumpulan sambungan PostgreSQL. Driver yang sama dipakai untuk database lokal, CI, dan Neon. */
export function buatKolam(alamat: string): Pool {
  const kolam = new Pool({ connectionString: alamat, max: 5 });
  // Tanpa penangan ini, sambungan menganggur yang diputus Neon akan mematikan seluruh proses.
  kolam.on('error', (galat) => console.error('Sambungan database terputus:', galat.message));
  return kolam;
}

export function buatDatabase(kolam: Pool): Database {
  return drizzle({ client: kolam, schema: skema });
}

/** Semua bacaan di dalam `kerja` melihat keadaan database pada saat yang sama, walau ada simpanan lain yang masuk. */
export function bacaSerentak<T>(db: Database, kerja: (tx: Database) => Promise<T>): Promise<T> {
  return db.transaction(kerja, { isolationLevel: 'repeatable read', accessMode: 'read only' });
}

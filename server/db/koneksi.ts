import { Pool } from 'pg';

/** Kumpulan sambungan PostgreSQL. Driver yang sama dipakai untuk database lokal, CI, dan Neon. */
export function buatKolam(alamat: string): Pool {
  return new Pool({ connectionString: alamat, max: 5 });
}

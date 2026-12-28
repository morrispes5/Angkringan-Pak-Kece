import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buatKolam } from '../../server/db/koneksi';
import { alamatDatabaseUji } from './alamat';

let kolam: Pool;

beforeAll(() => {
  kolam = buatKolam(alamatDatabaseUji());
});

afterAll(async () => {
  await kolam.end();
});

describe('sambungan PostgreSQL', () => {
  it('tersambung ke PostgreSQL 16 atau lebih baru', async () => {
    const { rows } = await kolam.query<{ versi: number }>("SELECT current_setting('server_version_num')::int AS versi");
    expect(rows[0]?.versi).toBeGreaterThanOrEqual(160000);
  });

  it('transaksi yang dibatalkan tidak meninggalkan apa pun', async () => {
    const klien = await kolam.connect();
    try {
      await klien.query('BEGIN');
      await klien.query('CREATE TABLE uji_batal (nilai bigint)');
      await klien.query('ROLLBACK');
      const { rows } = await klien.query<{ tabel: string | null }>("SELECT to_regclass('uji_batal')::text AS tabel");
      expect(rows[0]?.tabel).toBeNull();
    } finally {
      klien.release();
    }
  });
});

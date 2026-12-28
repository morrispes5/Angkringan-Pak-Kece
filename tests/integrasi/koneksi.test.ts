import { describe, expect, it } from 'vitest';
import { bacaSerentak } from '../../server/db/koneksi';
import { penjualan } from '../../server/db/skema';
import { contoh, db, isiDataDasar, kolam, simpan } from './alat';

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

  it('bacaan serentak tidak terpengaruh simpanan yang masuk di tengahnya', async () => {
    await isiDataDasar();
    await bacaSerentak(db, async (tx) => {
      expect(await tx.$count(penjualan)).toBe(0);
      await simpan(contoh('2026-12-29'));
      expect(await tx.$count(penjualan)).toBe(0);
    });
    expect(await db.$count(penjualan)).toBe(1);
  });
});

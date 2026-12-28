import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { admin, cabang, kategoriMenu, menu, pengeluaran, penjualan } from '../../server/db/skema';
import { tulisAdmin } from '../../server/repositori/admin';
import { contoh, db, isiDataDasar, SATE, simpan } from './alat';

/** Kode kesalahan PostgreSQL: 23505 ganda, 23503 atau 23001 masih dirujuk, 23514 melanggar aturan kolom. */
async function kodeGalat(kerja: Promise<unknown>): Promise<string | undefined> {
  try {
    await kerja;
    return undefined;
  } catch (galat) {
    return ((galat as Error).cause as { code?: string } | undefined)?.code;
  }
}

beforeEach(isiDataDasar);

describe('aturan di database', () => {
  it('nama yang hanya berbeda huruf besar dianggap ganda', async () => {
    const isi = { namaKategori: 'Nasi', hargaBeli: 1, hargaJual: 1 };
    expect(await kodeGalat(db.insert(menu).values({ ...isi, kodeMenu: 'MN-009', namaMenu: 'SATE' }))).toBe('23505');
    expect(await kodeGalat(db.insert(kategoriMenu).values({ namaKategori: 'nasi' }))).toBe('23505');
    expect(await kodeGalat(db.insert(cabang).values({ kodeCabang: 'XX', namaCabang: 'cabang bsd', alamat: '-' }))).toBe('23505');
    expect(await kodeGalat(tulisAdmin(db, { username: 'ADMIN', namaLengkap: '-', hashSandi: '-' }))).toBe('23505');
  });

  it('menolak nilai yang tidak masuk akal', async () => {
    expect(await kodeGalat(db.update(menu).set({ hargaJual: 1999 }).where(eq(menu.kodeMenu, SATE)))).toBe('23514');
    await simpan(contoh('2026-12-29'));
    expect(await kodeGalat(db.update(penjualan).set({ uangQris: -1 }))).toBe('23514');
    expect(await kodeGalat(db.update(pengeluaran).set({ nominal: 0 }))).toBe('23514');
    expect(await kodeGalat(db.execute(sql`update ${pengeluaran} set kategori = 'LAIN'`))).toBe('23514');
  });

  it('satu cabang hanya punya satu nota per tanggal', async () => {
    await simpan(contoh('2026-12-29'));
    const ganda = { noNota: 'PJ-LAIN', kodeCabang: 'ARP', username: 'admin', tanggal: '2026-12-29' };
    expect(await kodeGalat(db.insert(penjualan).values(ganda))).toBe('23505');
  });

  it('data master yang sudah dipakai catatan tidak bisa dihapus', async () => {
    await simpan(contoh('2026-12-29'));
    expect(await kodeGalat(db.delete(menu).where(eq(menu.kodeMenu, SATE)))).toMatch(/^23(503|001)$/);
    expect(await kodeGalat(db.delete(cabang).where(eq(cabang.kodeCabang, 'ARP')))).toMatch(/^23(503|001)$/);
    expect(await kodeGalat(db.delete(admin).where(eq(admin.username, 'admin')))).toMatch(/^23(503|001)$/);
  });

  it('mengganti nama kategori ikut mengganti kategori di menu', async () => {
    await db.update(kategoriMenu).set({ namaKategori: 'Lauk' }).where(eq(kategoriMenu.namaKategori, 'Sate & Lauk'));
    const [sate] = await db.select().from(menu).where(eq(menu.kodeMenu, SATE));
    expect(sate?.namaKategori).toBe('Lauk');
  });
});

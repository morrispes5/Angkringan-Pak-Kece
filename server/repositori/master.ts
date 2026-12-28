// Bacaan kategori dan menu. Urutannya sama dengan aplikasi acuan.
import { eq, exists, sql } from 'drizzle-orm';
import type { Kategori, Menu } from '../../shared/kontrak/jawaban.js';
import type { Database } from '../db/koneksi.js';
import { detailPembelian, kategoriMenu, menu } from '../db/skema.js';

// Collation "C" membuat urutan teks sama di semua server, lokal maupun Neon.

export function daftarKategori(db: Database): Promise<Kategori[]> {
  return db.select().from(kategoriMenu).orderBy(sql`lower(${kategoriMenu.namaKategori}) collate "C"`);
}

export async function daftarMenu(db: Database): Promise<Menu[]> {
  const pemakaian = db.select().from(detailPembelian).where(eq(detailPembelian.kodeMenu, menu.kodeMenu));
  const baris = await db.select({
    kodeMenu: menu.kodeMenu,
    namaKategori: menu.namaKategori,
    namaMenu: menu.namaMenu,
    hargaBeli: menu.hargaBeli,
    hargaJual: menu.hargaJual,
    gambar: menu.gambar,
    pernahDijual: sql<boolean>`${exists(pemakaian)}`,
  }).from(menu).orderBy(sql`${menu.kodeMenu} collate "C"`);
  return baris.map((m) => ({ ...m, untungPerPorsi: m.hargaJual - m.hargaBeli }));
}

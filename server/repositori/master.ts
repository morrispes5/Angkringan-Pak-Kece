// Kategori dan menu. Urutannya sama dengan aplikasi acuan. Collation "C" membuatnya sama di semua server.
import { and, eq, exists, ne, sql } from 'drizzle-orm';
import type { Kategori, Menu } from '../../shared/kontrak/jawaban.js';
import type { IsianMenu, IsianUbahMenu } from '../../shared/kontrak/master.js';
import type { Database } from '../db/koneksi.js';
import { detailPembelian, kategoriMenu, menu } from '../db/skema.js';

export function daftarKategori(db: Database): Promise<Kategori[]> {
  return db.select().from(kategoriMenu).orderBy(sql`lower(${kategoriMenu.namaKategori}) collate "C"`);
}

/** Huruf besar dan kecil dianggap sama. Yang dikembalikan adalah penulisan yang tersimpan. */
export async function cariKategori(db: Database, nama: string): Promise<Kategori | null> {
  const [hasil] = await db.select().from(kategoriMenu)
    .where(sql`lower(${kategoriMenu.namaKategori}) = lower(${nama})`);
  return hasil ?? null;
}

export async function tulisKategori(tx: Database, namaKategori: string): Promise<void> {
  await tx.insert(kategoriMenu).values({ namaKategori });
}

/** Menu yang memakainya ikut berganti lewat ON UPDATE CASCADE. */
export async function gantiKategori(tx: Database, namaLama: string, namaBaru: string): Promise<void> {
  await tx.update(kategoriMenu).set({ namaKategori: namaBaru }).where(eq(kategoriMenu.namaKategori, namaLama));
}

export function jumlahMenuKategori(db: Database, namaKategori: string): Promise<number> {
  return db.$count(menu, eq(menu.namaKategori, namaKategori));
}

export async function hapusKategori(tx: Database, namaKategori: string): Promise<void> {
  await tx.delete(kategoriMenu).where(eq(kategoriMenu.namaKategori, namaKategori));
}

function pilihMenu(db: Database) {
  const pemakaian = db.select().from(detailPembelian).where(eq(detailPembelian.kodeMenu, menu.kodeMenu));
  return db.select({
    kodeMenu: menu.kodeMenu,
    namaKategori: menu.namaKategori,
    namaMenu: menu.namaMenu,
    hargaBeli: menu.hargaBeli,
    hargaJual: menu.hargaJual,
    untungPerPorsi: sql<number>`${menu.hargaJual} - ${menu.hargaBeli}`.mapWith(Number),
    gambar: menu.gambar,
    pernahDijual: sql<boolean>`${exists(pemakaian)}`,
  }).from(menu).$dynamic();
}

export function daftarMenu(db: Database): Promise<Menu[]> {
  return pilihMenu(db).orderBy(sql`${menu.kodeMenu} collate "C"`);
}

export async function cariMenu(db: Database, kodeMenu: string): Promise<Menu | null> {
  const [hasil] = await pilihMenu(db).where(eq(menu.kodeMenu, kodeMenu));
  return hasil ?? null;
}

/** Angka terbesar dari kode berbentuk MN-001. Kode buatan sendiri tidak ikut dihitung. */
export async function nomorMenuTerbesar(db: Database): Promise<number> {
  const [hasil] = await db.select({
    nomor: sql<number>`coalesce(max(substring(${menu.kodeMenu} from 4)::int), 0)`.mapWith(Number),
  }).from(menu).where(sql`${menu.kodeMenu} ~ '^MN-[0-9]{1,9}$'`);
  return hasil?.nomor ?? 0;
}

/** Apakah nama itu dipakai menu lain. Huruf besar dan kecil dianggap sama. */
export async function namaMenuDipakai(db: Database, nama: string, kecualiKode = ''): Promise<boolean> {
  return await db.$count(menu, and(sql`lower(${menu.namaMenu}) = lower(${nama})`, ne(menu.kodeMenu, kecualiKode))) > 0;
}

export async function tulisMenu(tx: Database, isi: IsianMenu): Promise<void> {
  await tx.insert(menu).values(isi);
}

export async function gantiMenu(tx: Database, kodeMenu: string, isi: IsianUbahMenu): Promise<void> {
  await tx.update(menu).set(isi).where(eq(menu.kodeMenu, kodeMenu));
}

export async function hapusMenu(tx: Database, kodeMenu: string): Promise<void> {
  await tx.delete(menu).where(eq(menu.kodeMenu, kodeMenu));
}

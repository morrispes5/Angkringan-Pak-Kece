// Bacaan data master: cabang, kategori, menu, dan admin. Urutannya sama dengan aplikasi acuan.
import { asc, eq, exists, sql, type AnyColumn } from 'drizzle-orm';
import type { Admin, Cabang, Kategori, Menu } from '../../shared/kontrak/jawaban.js';
import type { Database } from '../db/koneksi.js';
import { admin, cabang, detailPembelian, kategoriMenu, menu, pengaturan, penjualan } from '../db/skema.js';

/** Collation "C" membuat urutan teks sama di semua server, lokal maupun Neon. */
const urutKode = (kolom: AnyColumn) => sql`${kolom} collate "C"`;
const urutNama = (kolom: AnyColumn) => sql`lower(${kolom}) collate "C"`;

function pilihCabang(db: Database) {
  return db.select({
    kodeCabang: cabang.kodeCabang,
    namaCabang: cabang.namaCabang,
    alamat: cabang.alamat,
    upahHarian: pengaturan.upahHarian,
    jumlahHari: db.$count(penjualan, eq(penjualan.kodeCabang, cabang.kodeCabang)),
  }).from(cabang).innerJoin(pengaturan, eq(pengaturan.kodeCabang, cabang.kodeCabang)).$dynamic();
}

/** Cabang Arya Putra selalu paling atas. */
export function daftarCabang(db: Database): Promise<Cabang[]> {
  return pilihCabang(db).orderBy(sql`${cabang.kodeCabang} = 'ARP' desc`, urutNama(cabang.namaCabang));
}

export async function cariCabang(db: Database, kodeCabang: string): Promise<Cabang | null> {
  const [hasil] = await pilihCabang(db).where(eq(cabang.kodeCabang, kodeCabang));
  return hasil ?? null;
}

export function daftarKategori(db: Database): Promise<Kategori[]> {
  return db.select().from(kategoriMenu).orderBy(urutNama(kategoriMenu.namaKategori));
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
  }).from(menu).orderBy(urutKode(menu.kodeMenu));
  return baris.map((m) => ({ ...m, untungPerPorsi: m.hargaJual - m.hargaBeli }));
}

export async function daftarAdmin(db: Database): Promise<Admin[]> {
  const baris = await db.select({
    username: admin.username,
    namaLengkap: admin.namaLengkap,
    dibuatPada: admin.dibuatPada,
    jumlahCatatan: db.$count(penjualan, eq(penjualan.username, admin.username)),
  }).from(admin).orderBy(asc(admin.dibuatPada), urutKode(admin.username));
  return baris.map((a) => ({ ...a, dibuatPada: a.dibuatPada.toISOString() }));
}

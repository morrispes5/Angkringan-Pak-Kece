import { and, eq, ne, sql } from 'drizzle-orm';
import type { Cabang } from '../../shared/kontrak/jawaban.js';
import type { IsianCabang, IsianUbahCabang } from '../../shared/kontrak/master.js';
import type { Database } from '../db/koneksi.js';
import { cabang, pengaturan, penjualan } from '../db/skema.js';

function pilihCabang(db: Database) {
  return db.select({
    kodeCabang: cabang.kodeCabang,
    namaCabang: cabang.namaCabang,
    alamat: cabang.alamat,
    upahHarian: pengaturan.upahHarian,
    jumlahHari: db.$count(penjualan, eq(penjualan.kodeCabang, cabang.kodeCabang)),
  }).from(cabang).innerJoin(pengaturan, eq(pengaturan.kodeCabang, cabang.kodeCabang)).$dynamic();
}

/** Cabang Arya Putra selalu paling atas. Collation "C" membuat urutannya sama di semua server. */
export function daftarCabang(db: Database): Promise<Cabang[]> {
  return pilihCabang(db).orderBy(sql`${cabang.kodeCabang} = 'ARP' desc`, sql`lower(${cabang.namaCabang}) collate "C"`);
}

export async function cariCabang(db: Database, kodeCabang: string): Promise<Cabang | null> {
  const [hasil] = await pilihCabang(db).where(eq(cabang.kodeCabang, kodeCabang));
  return hasil ?? null;
}

/** Apakah nama itu dipakai cabang lain. Huruf besar dan kecil dianggap sama. */
export async function namaCabangDipakai(db: Database, nama: string, kecualiKode = ''): Promise<boolean> {
  return await db.$count(cabang, and(
    sql`lower(${cabang.namaCabang}) = lower(${nama})`, ne(cabang.kodeCabang, kecualiKode),
  )) > 0;
}

export async function tulisCabang(tx: Database, { upahHarian, ...isi }: IsianCabang): Promise<void> {
  await tx.insert(cabang).values(isi);
  await tx.insert(pengaturan).values({ kodeCabang: isi.kodeCabang, upahHarian });
}

export async function gantiCabang(tx: Database, kodeCabang: string, { upahHarian, ...isi }: IsianUbahCabang): Promise<void> {
  await tx.update(cabang).set(isi).where(eq(cabang.kodeCabang, kodeCabang));
  await tx.update(pengaturan).set({ upahHarian }).where(eq(pengaturan.kodeCabang, kodeCabang));
}

/** Menahan penghapusan cabang lain sampai transaksi ini selesai, lalu menghitung cabang yang masih ada. */
export async function kunciSemuaCabang(tx: Database): Promise<number> {
  return (await tx.select({ kode: cabang.kodeCabang }).from(cabang).for('update')).length;
}

export async function hapusCabang(tx: Database, kodeCabang: string): Promise<void> {
  await tx.delete(cabang).where(eq(cabang.kodeCabang, kodeCabang));
}

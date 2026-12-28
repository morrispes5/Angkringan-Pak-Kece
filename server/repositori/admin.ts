// Data admin dan pasangannya di tabel Better Auth. Keduanya selalu ditulis di dalam satu transaksi.
import { randomUUID } from 'node:crypto';
import { and, asc, eq, sql } from 'drizzle-orm';
import type { Admin } from '../../shared/kontrak/jawaban.js';
import type { Database } from '../db/koneksi.js';
import { account, admin, penjualan, session, user } from '../db/skema.js';

function pilihAdmin(db: Database) {
  return db.select({
    username: admin.username,
    namaLengkap: admin.namaLengkap,
    dibuatPada: admin.dibuatPada,
    jumlahCatatan: db.$count(penjualan, eq(penjualan.username, admin.username)),
  }).from(admin).$dynamic();
}

type BarisAdmin = Awaited<ReturnType<typeof pilihAdmin>>[number];
const keJawaban = (a: BarisAdmin): Admin => ({ ...a, dibuatPada: a.dibuatPada.toISOString() });

export async function daftarAdmin(db: Database): Promise<Admin[]> {
  return (await pilihAdmin(db).orderBy(asc(admin.dibuatPada), sql`${admin.username} collate "C"`)).map(keJawaban);
}

export async function cariAdmin(db: Database, username: string): Promise<Admin | null> {
  const [hasil] = await pilihAdmin(db).where(eq(admin.username, username));
  return hasil ? keJawaban(hasil) : null;
}

/** Admin pemilik sesi Better Auth. */
export async function cariAdminDariSesi(db: Database, idAutentikasi: string): Promise<Admin | null> {
  const [hasil] = await pilihAdmin(db).where(eq(admin.idAutentikasi, idAutentikasi));
  return hasil ? keJawaban(hasil) : null;
}

export interface AdminBaru {
  username: string;
  namaLengkap: string;
  /** Hasil `hashPassword` dari Better Auth. */
  hashSandi: string;
}

export async function tulisAdmin(tx: Database, { username, namaLengkap, hashSandi }: AdminBaru): Promise<void> {
  const id = randomUUID();
  // Better Auth mewajibkan email. Domain .invalid tidak pernah bisa menerima surat.
  await tx.insert(user).values({
    id, name: namaLengkap, email: `${username}@angkringan.invalid`, username, displayUsername: username,
  });
  await tx.insert(account).values({
    id: randomUUID(), accountId: id, providerId: 'credential', userId: id, password: hashSandi,
  });
  await tx.insert(admin).values({ username, namaLengkap, idAutentikasi: id });
}

export async function gantiNamaAdmin(tx: Database, username: string, namaLengkap: string): Promise<void> {
  await tx.update(admin).set({ namaLengkap }).where(eq(admin.username, username));
  await tx.update(user).set({ name: namaLengkap, updatedAt: new Date() }).where(eq(user.username, username));
}

/** Mengganti kata sandi sekaligus mengakhiri semua sesi akun itu, termasuk yang sedang dipakai. */
export async function gantiSandiAdmin(tx: Database, username: string, hashSandi: string): Promise<void> {
  const pemilik = tx.select({ id: user.id }).from(user).where(eq(user.username, username));
  await tx.update(account).set({ password: hashSandi, updatedAt: new Date() })
    .where(and(eq(account.userId, pemilik), eq(account.providerId, 'credential')));
  await tx.delete(session).where(eq(session.userId, pemilik));
}

/** Sesi dan kata sandinya ikut terhapus lewat ON DELETE CASCADE. */
export async function hapusAdmin(tx: Database, username: string): Promise<void> {
  await tx.delete(admin).where(eq(admin.username, username));
  await tx.delete(user).where(eq(user.username, username));
}

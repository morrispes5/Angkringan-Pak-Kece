import { hashPassword } from 'better-auth/crypto';
import type { IsianAdmin, IsianUbahAdmin } from '../../shared/kontrak/akun.js';
import type { Admin } from '../../shared/kontrak/jawaban.js';
import type { Database } from '../db/koneksi.js';
import { cariAdmin, gantiNamaAdmin, gantiSandiAdmin, hapusAdmin, tulisAdmin } from '../repositori/admin.js';
import { GalatLayanan } from './galat.js';

export async function tambahAdmin(db: Database, { username, namaLengkap, password }: IsianAdmin): Promise<Admin> {
  const hashSandi = await hashPassword(password);
  return db.transaction(async (tx) => {
    if (await cariAdmin(tx, username)) throw new GalatLayanan(409, `Username '${username}' sudah dipakai.`);
    await tulisAdmin(tx, { username, namaLengkap, hashSandi });
    return wajibAda(tx, username);
  });
}

/** Username tidak bisa diubah. Password kosong berarti password lama tetap dipakai. */
export async function ubahAdmin(db: Database, username: string, { namaLengkap, password }: IsianUbahAdmin): Promise<Admin> {
  const hashSandi = password && await hashPassword(password);
  return db.transaction(async (tx) => {
    await wajibAda(tx, username);
    await gantiNamaAdmin(tx, username, namaLengkap);
    if (hashSandi) await gantiSandiAdmin(tx, username, hashSandi);
    return wajibAda(tx, username);
  });
}

export function hapusAkun(db: Database, username: string, usernameMasuk: string): Promise<void> {
  return db.transaction(async (tx) => {
    const { jumlahCatatan } = await wajibAda(tx, username);
    if (username === usernameMasuk) throw new GalatLayanan(409, 'Akun yang sedang dipakai login tidak bisa dihapus.');
    if (jumlahCatatan > 0) {
      throw new GalatLayanan(409, `Admin '${username}' tidak bisa dihapus karena sudah mencatat ${jumlahCatatan} hari jualan.`);
    }
    await hapusAdmin(tx, username);
  });
}

async function wajibAda(db: Database, username: string): Promise<Admin> {
  const admin = await cariAdmin(db, username);
  if (!admin) throw new GalatLayanan(404, `Admin '${username}' tidak ditemukan.`);
  return admin;
}

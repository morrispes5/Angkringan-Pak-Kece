// Alat bersama tes integrasi: sambungan, data dasar, dan isian contoh PRD bagian 6.
import { hashPassword } from 'better-auth/crypto';
import { sql } from 'drizzle-orm';
import { afterAll } from 'vitest';
import { buatDatabase, buatKolam } from '../../server/db/koneksi';
import {
  admin, cabang, detailPembelian, detailPenjualan, detailRetur, kategoriMenu, menu, pembelian, pengaturan,
  pengeluaran, penjualan, rateLimit, retur, user,
} from '../../server/db/skema';
import { cabangAktif } from '../../server/layanan/cabang';
import { simpanCatatan } from '../../server/layanan/catatan';
import { tulisAdmin } from '../../server/repositori/admin';
import { skemaCatatan, type KirimanCatatan } from '../../shared/kontrak/catatan';
import { alamatDatabaseUji } from './alamat';

export const kolam = buatKolam(alamatDatabaseUji());
export const db = buatDatabase(kolam);
afterAll(() => kolam.end());

export const SATE = 'MN-002';
export const NASI = 'MN-001';

/** Kata sandi kedua akun uji. */
export const SANDI = 'sandi-uji-123';
const HASH_SANDI = await hashPassword(SANDI);

/** Dua cabang, dua akun, dan dua menu dengan harga contoh PRD. */
export async function isiDataDasar(): Promise<void> {
  await db.execute(sql`truncate ${cabang}, ${admin}, ${user}, ${kategoriMenu}, ${rateLimit} cascade`);
  await db.insert(cabang).values([
    { kodeCabang: 'BSD', namaCabang: 'Cabang BSD', alamat: 'BSD' },
    { kodeCabang: 'ARP', namaCabang: 'Cabang Arya Putra', alamat: 'Pamulang' },
  ]);
  await db.insert(pengaturan).values([{ kodeCabang: 'ARP' }, { kodeCabang: 'BSD', upahHarian: 60_000 }]);
  for (const [username, namaLengkap] of [['admin', 'Admin Demo'], ['pengelola', 'Pengelola Demo']] as const) {
    await tulisAdmin(db, { username, namaLengkap, hashSandi: HASH_SANDI });
  }
  await db.insert(kategoriMenu).values([{ namaKategori: 'Nasi' }, { namaKategori: 'Sate & Lauk' }]);
  await db.insert(menu).values([
    { kodeMenu: SATE, namaKategori: 'Sate & Lauk', namaMenu: 'Sate', hargaBeli: 2000, hargaJual: 3000, gambar: 'sate' },
    { kodeMenu: NASI, namaKategori: 'Nasi', namaMenu: 'Nasi', hargaBeli: 3500, hargaJual: 5000, gambar: 'nasi' },
  ]);
}

/** Contoh PRD bagian 6 dengan laba 28.000. Bagian yang berbeda ditulis di `ubah`. */
export function contoh(tanggal: string, ubah: Partial<KirimanCatatan> = {}): KirimanCatatan {
  return {
    tanggal,
    diubahPada: null,
    items: [{ kodeMenu: SATE, bawa: 40, sisa: 10 }, { kodeMenu: NASI, bawa: 25, sisa: 5 }],
    upahHarian: 25_000,
    pengeluaranLain: [{ keterangan: 'Arang', nominal: 7000 }],
    uangTunai: 120_000,
    uangQris: 68_000,
    ...ubah,
  };
}

/** Menyimpan lewat skema dan layanan yang sama dengan yang akan dipakai rute API. */
export async function simpan(kiriman: KirimanCatatan, { kodeCabang = 'ARP', username = 'admin' } = {}) {
  const isian = skemaCatatan('2027-12-31').parse(kiriman);
  return simpanCatatan(db, await cabangAktif(db, kodeCabang), isian, username);
}

/** Jumlah baris setiap tabel transaksi. */
export async function jumlahBaris() {
  return {
    pembelian: await db.$count(pembelian),
    detailPembelian: await db.$count(detailPembelian),
    penjualan: await db.$count(penjualan),
    detailPenjualan: await db.$count(detailPenjualan),
    retur: await db.$count(retur),
    detailRetur: await db.$count(detailRetur),
    pengeluaran: await db.$count(pengeluaran),
  };
}

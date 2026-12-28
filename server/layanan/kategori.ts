import type { Kategori } from '../../shared/kontrak/jawaban.js';
import type { IsianKategori } from '../../shared/kontrak/master.js';
import type { Database } from '../db/koneksi.js';
import {
  cariKategori, gantiKategori, hapusKategori, jumlahMenuKategori, tulisKategori,
} from '../repositori/master.js';
import { GalatLayanan } from './galat.js';

export function tambahKategori(db: Database, { namaKategori }: IsianKategori): Promise<Kategori> {
  return db.transaction(async (tx) => {
    if (await cariKategori(tx, namaKategori)) throw new GalatLayanan(409, `Kategori menu '${namaKategori}' sudah ada.`);
    await tulisKategori(tx, namaKategori);
    return { namaKategori };
  });
}

/** Mengganti nama ikut mengganti kategori di semua menu yang memakainya. */
export function ubahKategori(db: Database, nama: string, { namaKategori }: IsianKategori): Promise<Kategori> {
  return db.transaction(async (tx) => {
    const lama = await wajibAda(tx, nama);
    const pemilik = await cariKategori(tx, namaKategori);
    // Mengubah huruf besar dan kecil dari nama yang sama tetap boleh.
    if (pemilik && pemilik.namaKategori !== lama.namaKategori) {
      throw new GalatLayanan(409, `Kategori menu '${namaKategori}' sudah digunakan kategori lain.`);
    }
    await gantiKategori(tx, lama.namaKategori, namaKategori);
    return { namaKategori };
  });
}

export function hapusKategoriKosong(db: Database, nama: string): Promise<void> {
  return db.transaction(async (tx) => {
    const { namaKategori } = await wajibAda(tx, nama);
    const dipakai = await jumlahMenuKategori(tx, namaKategori);
    if (dipakai > 0) {
      throw new GalatLayanan(409, `Kategori '${namaKategori}' tidak dapat dihapus karena masih digunakan oleh ${dipakai} menu.`);
    }
    await hapusKategori(tx, namaKategori);
  });
}

async function wajibAda(db: Database, nama: string): Promise<Kategori> {
  const kategori = await cariKategori(db, nama.trim());
  if (!kategori) throw new GalatLayanan(404, `Kategori menu '${nama}' tidak ditemukan.`);
  return kategori;
}

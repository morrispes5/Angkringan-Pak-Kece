import type { Menu } from '../../shared/kontrak/jawaban.js';
import type { IsianMenu, IsianUbahMenu } from '../../shared/kontrak/master.js';
import type { Database } from '../db/koneksi.js';
import {
  cariKategori, cariMenu, gantiMenu, hapusMenu, namaMenuDipakai, nomorMenuTerbesar, tulisMenu,
} from '../repositori/master.js';
import { GalatLayanan } from './galat.js';

/** MN-001, MN-002, dan seterusnya. Hanya usulan, pengguna boleh menggantinya saat menambah menu. */
export async function kodeMenuBerikutnya(db: Database): Promise<string> {
  return `MN-${String(await nomorMenuTerbesar(db) + 1).padStart(3, '0')}`;
}

export function tambahMenu(db: Database, isian: IsianMenu): Promise<Menu> {
  const { kodeMenu } = isian;
  return db.transaction(async (tx) => {
    if (await cariMenu(tx, kodeMenu)) throw new GalatLayanan(409, `Kode menu '${kodeMenu}' sudah dipakai.`);
    await tulisMenu(tx, await periksa(tx, isian));
    return wajibAda(tx, kodeMenu);
  });
}

/** Kode menu tidak bisa diubah. Harga pada catatan lama tidak ikut berubah karena disimpan di catatannya. */
export function ubahMenu(db: Database, kode: string, isian: IsianUbahMenu): Promise<Menu> {
  return db.transaction(async (tx) => {
    const { kodeMenu } = await wajibAda(tx, kode);
    await gantiMenu(tx, kodeMenu, await periksa(tx, isian, kodeMenu));
    return wajibAda(tx, kodeMenu);
  });
}

export function hapusMenuBaru(db: Database, kode: string): Promise<void> {
  return db.transaction(async (tx) => {
    const { kodeMenu, namaMenu, pernahDijual } = await wajibAda(tx, kode);
    if (pernahDijual) {
      throw new GalatLayanan(409, `Menu '${namaMenu}' tidak bisa dihapus karena sudah ada di catatan jualan.`);
    }
    await hapusMenu(tx, kodeMenu);
  });
}

/** Nama belum dipakai menu lain, dan kategorinya ada. Nama kategori disamakan dengan penulisan yang tersimpan. */
async function periksa<T extends IsianUbahMenu>(tx: Database, isian: T, kecualiKode?: string): Promise<T> {
  if (await namaMenuDipakai(tx, isian.namaMenu, kecualiKode)) {
    throw new GalatLayanan(409, `Menu '${isian.namaMenu}' sudah ada.`);
  }
  const kategori = await cariKategori(tx, isian.namaKategori);
  if (!kategori) throw new GalatLayanan(400, 'Kategori yang dipilih tidak ditemukan.');
  return { ...isian, ...kategori };
}

async function wajibAda(db: Database, kode: string): Promise<Menu> {
  const menu = await cariMenu(db, kode.trim().toUpperCase());
  if (!menu) throw new GalatLayanan(404, `Menu '${kode}' tidak ditemukan.`);
  return menu;
}

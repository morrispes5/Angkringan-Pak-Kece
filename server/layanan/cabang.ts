import type { Cabang } from '../../shared/kontrak/jawaban.js';
import type { IsianCabang, IsianUbahCabang } from '../../shared/kontrak/master.js';
import type { Database } from '../db/koneksi.js';
import {
  cariCabang, daftarCabang, gantiCabang, hapusCabang, kunciSemuaCabang, namaCabangDipakai, tulisCabang,
} from '../repositori/cabang.js';
import { GalatLayanan } from './galat.js';

/** Cabang yang dipilih di aplikasi (header X-Cabang). Bila kosong, dipakai cabang pertama. */
export async function cabangAktif(db: Database, kodeCabang?: string | null): Promise<Cabang> {
  if (kodeCabang?.trim()) return wajibAda(db, kodeCabang);
  const [pertama] = await daftarCabang(db);
  if (!pertama) throw new GalatLayanan(404, 'Belum ada cabang. Tambahkan cabang dulu.');
  return pertama;
}

export function tambahCabang(db: Database, isian: IsianCabang): Promise<Cabang> {
  const { kodeCabang, namaCabang } = isian;
  return db.transaction(async (tx) => {
    if (await cariCabang(tx, kodeCabang)) throw new GalatLayanan(409, `Kode cabang '${kodeCabang}' sudah dipakai.`);
    if (await namaCabangDipakai(tx, namaCabang)) throw new GalatLayanan(409, `Nama cabang '${namaCabang}' sudah ada.`);
    await tulisCabang(tx, isian);
    return wajibAda(tx, kodeCabang);
  });
}

/** Kode cabang tidak bisa diubah. */
export function ubahCabang(db: Database, kode: string, isian: IsianUbahCabang): Promise<Cabang> {
  return db.transaction(async (tx) => {
    const { kodeCabang } = await wajibAda(tx, kode);
    if (await namaCabangDipakai(tx, isian.namaCabang, kodeCabang)) {
      throw new GalatLayanan(409, `Nama cabang '${isian.namaCabang}' sudah dipakai cabang lain.`);
    }
    await gantiCabang(tx, kodeCabang, isian);
    return wajibAda(tx, kodeCabang);
  });
}

export function hapusCabangKosong(db: Database, kode: string): Promise<void> {
  return db.transaction(async (tx) => {
    const banyak = await kunciSemuaCabang(tx);
    const cabang = await wajibAda(tx, kode);
    if (banyak <= 1) throw new GalatLayanan(409, 'Minimal harus ada satu cabang.');
    if (cabang.jumlahHari > 0) {
      throw new GalatLayanan(409, `Cabang '${cabang.namaCabang}' tidak bisa dihapus karena sudah punya catatan jualan.`);
    }
    await hapusCabang(tx, cabang.kodeCabang);
  });
}

async function wajibAda(db: Database, kode: string): Promise<Cabang> {
  const cabang = await cariCabang(db, kode.trim().toUpperCase());
  if (!cabang) throw new GalatLayanan(404, `Cabang '${kode}' tidak ditemukan.`);
  return cabang;
}

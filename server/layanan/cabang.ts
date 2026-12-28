import type { Cabang } from '../../shared/kontrak/jawaban.js';
import type { Database } from '../db/koneksi.js';
import { cariCabang, daftarCabang } from '../repositori/master.js';
import { GalatLayanan } from './galat.js';

/** Cabang yang dipilih di aplikasi (header X-Cabang). Bila kosong, dipakai cabang pertama. */
export async function cabangAktif(db: Database, kodeCabang?: string | null): Promise<Cabang> {
  const kode = kodeCabang?.trim().toUpperCase();
  if (!kode) {
    const [pertama] = await daftarCabang(db);
    if (!pertama) throw new GalatLayanan(404, 'Belum ada cabang. Tambahkan cabang dulu.');
    return pertama;
  }
  const cabang = await cariCabang(db, kode);
  if (!cabang) throw new GalatLayanan(404, `Cabang '${kodeCabang}' tidak ditemukan.`);
  return cabang;
}

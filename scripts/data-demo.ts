// Data demo dari aplikasi Java: 134 hari jualan, 1 Juli sampai 30 November 2026. Hanya untuk database demo.
import { readFileSync } from 'node:fs';
import { hashPassword } from 'better-auth/crypto';
import { sql } from 'drizzle-orm';
import type { Database } from '../server/db/koneksi.js';
import { admin, cabang, kategoriMenu, menu, pengaturan, penjualan, user } from '../server/db/skema.js';
import { cariAdmin, tulisAdmin } from '../server/repositori/admin.js';
import { tulisCatatan, type PengeluaranTercatat } from '../server/repositori/catatan.js';
import { SANDI_TERPENDEK } from '../shared/kontrak/batas.js';

interface PilihanIsi {
  /** Isi variabel IZINKAN_DATA_DEMO. */
  izin: string | undefined;
  /** Kata sandi kedua akun demo, dari variabel SANDI_AKUN_DEMO. */
  sandi: string | undefined;
  /** Hapus semua isi database lebih dulu. */
  reset: boolean;
}

interface BerkasDemo {
  cabang: (typeof cabang.$inferInsert & { upahHarian: number })[];
  admin: { username: string; namaLengkap: string }[];
  kategori: string[];
  menu: (typeof menu.$inferInsert)[];
  catatan: {
    tanggal: string;
    username: string;
    uangQris: number;
    uangTunai: number;
    /** Kode, bawa, sisa, harga jual, harga beli. */
    menu: [string, number, number, number, number][];
    /** Kategori, keterangan, nominal. */
    pengeluaran: [PengeluaranTercatat['kategori'], string, number][];
  }[];
}

/**
 * Mengisi database dengan data demo dalam satu transaksi. Mengembalikan jumlah hari yang ditulis.
 * Menolak bila `IZINKAN_DATA_DEMO` bukan "ya", atau bila database sudah berisi dan `reset` tidak diminta.
 */
export async function isiDataDemo(db: Database, { izin, sandi, reset }: PilihanIsi): Promise<number> {
  if (izin !== 'ya') {
    throw new Error('Ditolak. Data demo hanya untuk database demo, dan IZINKAN_DATA_DEMO harus berisi "ya".');
  }
  if (!sandi || sandi.length < SANDI_TERPENDEK) {
    throw new Error(`SANDI_AKUN_DEMO wajib diisi, minimal ${SANDI_TERPENDEK} karakter.`);
  }
  const hashSandi = await hashPassword(sandi);
  const demo = JSON.parse(readFileSync(new URL('./data-demo.json', import.meta.url), 'utf8')) as BerkasDemo;

  return db.transaction(async (tx) => {
    if (reset) {
      await tx.execute(sql`truncate ${menu}, ${kategoriMenu}, ${admin}, ${user}, ${pengaturan}, ${cabang} cascade`);
    } else if (await tx.$count(penjualan) > 0 || await tx.$count(menu) > 0 || await tx.$count(cabang) > 0) {
      throw new Error('Ditolak. Database sudah berisi data. Pakai pilihan reset bila isinya memang boleh dihapus.');
    }

    await tx.insert(cabang).values(demo.cabang);
    await tx.insert(pengaturan).values(demo.cabang);
    for (const akun of demo.admin) {
      // Akun pertama boleh sudah dibuat lebih dulu. Kata sandinya tidak diganti.
      if (!await cariAdmin(tx, akun.username)) await tulisAdmin(tx, { ...akun, hashSandi });
    }
    await tx.insert(kategoriMenu).values(demo.kategori.map((namaKategori) => ({ namaKategori })));
    await tx.insert(menu).values(demo.menu);
    await tulisCatatan(tx, demo.catatan.map((c) => ({
      ...c,
      kodeCabang: 'ARP',
      menu: c.menu.map(([kodeMenu, bawa, sisa, hargaJual, hargaBeli]) => ({ kodeMenu, bawa, sisa, hargaJual, hargaBeli })),
      pengeluaran: c.pengeluaran.map(([kategori, keterangan, nominal]) => ({ kategori, keterangan, nominal })),
    })));
    return demo.catatan.length;
  });
}

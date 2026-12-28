// Data demo dari aplikasi Java: 134 hari jualan, 1 Juli sampai 30 November 2026. Hanya untuk database demo.
import { readFileSync } from 'node:fs';
import { sql } from 'drizzle-orm';
import type { Database } from '../server/db/koneksi.js';
import { admin, cabang, kategoriMenu, menu, pengaturan, penjualan } from '../server/db/skema.js';
import { tulisCatatan, type PengeluaranTercatat } from '../server/repositori/catatan.js';

interface BerkasDemo {
  cabang: (typeof cabang.$inferInsert & { upahHarian: number })[];
  admin: (typeof admin.$inferInsert)[];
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
export async function isiDataDemo(
  db: Database, { izin, reset }: { izin: string | undefined; reset: boolean },
): Promise<number> {
  if (izin !== 'ya') {
    throw new Error('Ditolak. Data demo hanya untuk database demo, dan IZINKAN_DATA_DEMO harus berisi "ya".');
  }
  const demo = JSON.parse(readFileSync(new URL('./data-demo.json', import.meta.url), 'utf8')) as BerkasDemo;

  return db.transaction(async (tx) => {
    if (reset) {
      await tx.execute(sql`truncate ${penjualan}, ${menu}, ${kategoriMenu}, ${admin}, ${pengaturan}, ${cabang} cascade`);
    } else if (await tx.$count(penjualan) > 0 || await tx.$count(menu) > 0 || await tx.$count(cabang) > 0) {
      throw new Error('Ditolak. Database sudah berisi data. Pakai pilihan reset bila isinya memang boleh dihapus.');
    }

    await tx.insert(cabang).values(demo.cabang);
    await tx.insert(pengaturan).values(demo.cabang);
    // Akun pertama boleh sudah dibuat lebih dulu.
    await tx.insert(admin).values(demo.admin).onConflictDoNothing();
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

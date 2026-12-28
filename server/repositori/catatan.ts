// Catatan satu hari tersebar di pembelian (bawa), penjualan (laku dan uang), retur (sisa), dan pengeluaran.
// Berkas ini satu-satunya tempat yang menulis ke tabel-tabel itu.
import { and, eq, sql } from 'drizzle-orm';
import type { Database } from '../db/koneksi.js';
import {
  detailPembelian, detailPenjualan, detailRetur, pembelian, pengeluaran, penjualan, retur,
} from '../db/skema.js';

export interface MenuTercatat {
  kodeMenu: string;
  bawa: number;
  sisa: number;
  hargaJual: number;
  hargaBeli: number;
}

export interface PengeluaranTercatat {
  kategori: 'UPAH' | 'LAINNYA';
  keterangan: string;
  nominal: number;
}

export interface CatatanBaru {
  kodeCabang: string;
  tanggal: string;
  username: string;
  uangQris: number | null;
  uangTunai: number | null;
  /** Hanya menu yang dibawa. */
  menu: MenuTercatat[];
  pengeluaran: PengeluaranTercatat[];
}

export interface CatatanTersimpan extends CatatanBaru {
  diubahPada: string;
}

/**
 * Menahan simpanan lain untuk cabang dan tanggal yang sama sampai transaksi ini selesai.
 * Bacaan sesudahnya harus memakai isolasi bawaan (read committed) supaya melihat simpanan yang baru selesai.
 */
export async function kunciCatatan(tx: Database, kodeCabang: string, tanggal: string): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`catatan:${kodeCabang}:${tanggal}`}, 0))`);
}

export async function bacaCatatan(db: Database, kodeCabang: string, tanggal: string): Promise<CatatanTersimpan | null> {
  const [nota] = await db.select().from(penjualan)
    .where(and(eq(penjualan.kodeCabang, kodeCabang), eq(penjualan.tanggal, tanggal)));
  if (!nota) return null;

  const menu = await db.select({
    kodeMenu: detailPenjualan.kodeMenu,
    bawa: detailPembelian.qty,
    laku: detailPenjualan.qty,
    hargaJual: detailPenjualan.hargaJual,
    hargaBeli: detailPenjualan.hargaBeli,
  }).from(detailPenjualan)
    .innerJoin(pembelian, and(eq(pembelian.kodeCabang, kodeCabang), eq(pembelian.tanggal, tanggal)))
    .innerJoin(detailPembelian, and(
      eq(detailPembelian.noPembelian, pembelian.noPembelian),
      eq(detailPembelian.kodeMenu, detailPenjualan.kodeMenu),
    ))
    .where(eq(detailPenjualan.noNota, nota.noNota));

  const biaya = await db.select({
    kategori: pengeluaran.kategori, keterangan: pengeluaran.keterangan, nominal: pengeluaran.nominal,
  }).from(pengeluaran)
    .where(and(eq(pengeluaran.kodeCabang, kodeCabang), eq(pengeluaran.tanggal, tanggal)))
    .orderBy(urutanPengeluaran);

  return {
    kodeCabang,
    tanggal,
    username: nota.username,
    uangQris: nota.uangQris,
    uangTunai: nota.uangTunai,
    diubahPada: nota.diubahPada.toISOString(),
    menu: menu.map(({ laku, ...m }) => ({ ...m, sisa: m.bawa - laku })),
    pengeluaran: biaya,
  };
}

/** Angka terakhir nomor pengeluaran. Diurutkan sebagai angka karena sebagai teks "-10" mendahului "-2". */
export const urutanPengeluaran = sql`split_part(${pengeluaran.noPengeluaran}, '-', 4)::int`;

/** Menulis satu hari atau banyak hari sekaligus. Harus dipanggil di dalam transaksi. */
export async function tulisCatatan(tx: Database, daftar: CatatanBaru[]): Promise<void> {
  const hari = daftar.map((c) => ({
    ...c,
    // Akhiran nomor transaksi, misalnya ARP-261204.
    akhiran: `${c.kodeCabang}-${c.tanggal.slice(2).replaceAll('-', '')}`,
    pemilik: { kodeCabang: c.kodeCabang, username: c.username, tanggal: c.tanggal },
  }));

  await tx.insert(pembelian).values(hari.map((c) => ({ noPembelian: `PB-${c.akhiran}`, ...c.pemilik })));
  await tx.insert(detailPembelian).values(hari.flatMap((c) => c.menu.map((m) => ({
    noPembelian: `PB-${c.akhiran}`, kodeMenu: m.kodeMenu, qty: m.bawa, hargaBeli: m.hargaBeli,
  }))));

  await tx.insert(penjualan).values(hari.map((c) => ({
    noNota: `PJ-${c.akhiran}`, ...c.pemilik, uangQris: c.uangQris, uangTunai: c.uangTunai,
  })));
  // Menu yang laku 0 tetap ditulis supaya harga jualnya tidak hilang saat catatan dikoreksi.
  await tx.insert(detailPenjualan).values(hari.flatMap((c) => c.menu.map((m) => ({
    noNota: `PJ-${c.akhiran}`, kodeMenu: m.kodeMenu, qty: m.bawa - m.sisa, hargaJual: m.hargaJual, hargaBeli: m.hargaBeli,
  }))));

  const bersisa = hari.map((c) => ({ ...c, menu: c.menu.filter((m) => m.sisa > 0) })).filter((c) => c.menu.length > 0);
  if (bersisa.length > 0) {
    await tx.insert(retur).values(bersisa.map((c) => ({ noRetur: `RT-${c.akhiran}`, ...c.pemilik })));
    await tx.insert(detailRetur).values(bersisa.flatMap((c) => c.menu.map((m) => ({
      noRetur: `RT-${c.akhiran}`, kodeMenu: m.kodeMenu, qty: m.sisa, hargaBeli: m.hargaBeli,
    }))));
  }

  const biaya = hari.flatMap((c) => c.pengeluaran.map((p, i) => ({
    noPengeluaran: `KL-${c.akhiran}-${i + 1}`, ...c.pemilik, ...p,
  })));
  if (biaya.length > 0) await tx.insert(pengeluaran).values(biaya);
}

/** Rincian menu ikut terhapus lewat ON DELETE CASCADE. Mengembalikan false bila tanggal itu belum dicatat. */
export async function hapusCatatan(tx: Database, kodeCabang: string, tanggal: string): Promise<boolean> {
  for (const tabel of [pembelian, retur, pengeluaran]) {
    await tx.delete(tabel).where(and(eq(tabel.kodeCabang, kodeCabang), eq(tabel.tanggal, tanggal)));
  }
  const terhapus = await tx.delete(penjualan)
    .where(and(eq(penjualan.kodeCabang, kodeCabang), eq(penjualan.tanggal, tanggal)))
    .returning({ noNota: penjualan.noNota });
  return terhapus.length > 0;
}

// Penjumlahan catatan dalam rentang tanggal. SUM dari PostgreSQL datang sebagai teks, jadi diubah ke angka di sini.
import { and, asc, between, desc, eq, max, min, sql, type SQL, type SQLWrapper } from 'drizzle-orm';
import type { AngkaHari, JumlahMenu } from '../../shared/domain/hitung.js';
import type { RincianPengeluaran } from '../../shared/kontrak/jawaban.js';
import type { Database } from '../db/koneksi.js';
import {
  detailPembelian, detailPenjualan, detailRetur, menu, pembelian, pengeluaran, penjualan, retur,
} from '../db/skema.js';
import { urutanPengeluaran } from './catatan.js';

export interface Rentang {
  kodeCabang: string;
  dari: string;
  sampai: string;
}

type TabelHari = typeof pembelian | typeof penjualan | typeof retur | typeof pengeluaran;

const dalam = (tabel: TabelHari, r: Rentang) =>
  and(eq(tabel.kodeCabang, r.kodeCabang), between(tabel.tanggal, r.dari, r.sampai));

const jumlah = (isi: SQLWrapper) => sql<number>`sum(${isi})`.mapWith(Number);
/** Nilai dari tabel yang mungkin tidak punya pasangan, misalnya hari tanpa sisa. */
const atauNol = (isi: SQL.Aliased<number>) => sql<number>`coalesce(${isi}, 0)`.mapWith(Number);

const omzet = sql`${detailPenjualan.qty} * ${detailPenjualan.hargaJual}`;
const setor = sql`${detailPenjualan.qty} * ${detailPenjualan.hargaBeli}`;

/** Angka pokok tiap tanggal yang dicatat. Setiap tabel dijumlahkan dulu per tanggal supaya biaya tidak berlipat. */
export function angkaPerTanggal(db: Database, r: Rentang): Promise<(AngkaHari & { tanggal: string })[]> {
  const jual = db.select({
    tanggal: penjualan.tanggal,
    laku: jumlah(detailPenjualan.qty).as('laku'),
    omzet: jumlah(omzet).as('omzet'),
    setor: jumlah(setor).as('setor'),
  }).from(penjualan).innerJoin(detailPenjualan, eq(detailPenjualan.noNota, penjualan.noNota))
    .where(dalam(penjualan, r)).groupBy(penjualan.tanggal).as('jual');
  const ambil = db.select({ tanggal: pembelian.tanggal, bawa: jumlah(detailPembelian.qty).as('bawa') })
    .from(pembelian).innerJoin(detailPembelian, eq(detailPembelian.noPembelian, pembelian.noPembelian))
    .where(dalam(pembelian, r)).groupBy(pembelian.tanggal).as('ambil');
  const balik = db.select({ tanggal: retur.tanggal, sisa: jumlah(detailRetur.qty).as('sisa') })
    .from(retur).innerJoin(detailRetur, eq(detailRetur.noRetur, retur.noRetur))
    .where(dalam(retur, r)).groupBy(retur.tanggal).as('balik');
  const biaya = db.select({
    tanggal: pengeluaran.tanggal,
    upah: sql<number>`sum(${pengeluaran.nominal}) filter (where ${pengeluaran.kategori} = 'UPAH')`.as('upah'),
    lain: sql<number>`sum(${pengeluaran.nominal}) filter (where ${pengeluaran.kategori} = 'LAINNYA')`.as('lain'),
  }).from(pengeluaran).where(dalam(pengeluaran, r)).groupBy(pengeluaran.tanggal).as('biaya');

  return db.select({
    tanggal: penjualan.tanggal,
    bawa: atauNol(ambil.bawa),
    laku: atauNol(jual.laku),
    sisa: atauNol(balik.sisa),
    omzet: atauNol(jual.omzet),
    setor: atauNol(jual.setor),
    upah: atauNol(biaya.upah),
    pengeluaranLain: atauNol(biaya.lain),
    uangQris: penjualan.uangQris,
    uangTunai: penjualan.uangTunai,
  }).from(penjualan)
    .leftJoin(jual, eq(jual.tanggal, penjualan.tanggal))
    .leftJoin(ambil, eq(ambil.tanggal, penjualan.tanggal))
    .leftJoin(balik, eq(balik.tanggal, penjualan.tanggal))
    .leftJoin(biaya, eq(biaya.tanggal, penjualan.tanggal))
    .where(dalam(penjualan, r))
    .orderBy(asc(penjualan.tanggal));
}

/** Jumlah tiap menu dalam rentang. Menu yang tidak pernah dibawa tidak ada di hasilnya. */
export async function jumlahPerMenu(db: Database, r: Rentang): Promise<Map<string, JumlahMenu>> {
  const bawa = await db.select({ kodeMenu: detailPembelian.kodeMenu, bawa: jumlah(detailPembelian.qty) })
    .from(pembelian).innerJoin(detailPembelian, eq(detailPembelian.noPembelian, pembelian.noPembelian))
    .where(dalam(pembelian, r)).groupBy(detailPembelian.kodeMenu);
  const jual = await db.select({
    kodeMenu: detailPenjualan.kodeMenu, laku: jumlah(detailPenjualan.qty), omzet: jumlah(omzet), setor: jumlah(setor),
  }).from(penjualan).innerJoin(detailPenjualan, eq(detailPenjualan.noNota, penjualan.noNota))
    .where(dalam(penjualan, r)).groupBy(detailPenjualan.kodeMenu);
  const sisa = await db.select({ kodeMenu: detailRetur.kodeMenu, sisa: jumlah(detailRetur.qty) })
    .from(retur).innerJoin(detailRetur, eq(detailRetur.noRetur, retur.noRetur))
    .where(dalam(retur, r)).groupBy(detailRetur.kodeMenu);

  const hasil = new Map<string, JumlahMenu>();
  for (const { kodeMenu, ...angka } of [...bawa, ...jual, ...sisa]) {
    hasil.set(kodeMenu, { bawa: 0, laku: 0, sisa: 0, omzet: 0, setor: 0, ...hasil.get(kodeMenu), ...angka });
  }
  return hasil;
}

export interface MenuPerHarga {
  kodeMenu: string;
  namaMenu: string;
  hargaJual: number;
  hargaBeli: number;
  bawa: number;
  sisa: number;
  laku: number;
  /** Tanggal pertama dan terakhir harga ini dipakai dalam rentang. */
  pertama: string;
  terakhir: string;
}

/** Jumlah tiap menu, dipisah menurut harga saat dicatat. Dengan begitu laku kali harga selalu tepat sama dengan omzetnya. */
export function menuPerHarga(db: Database, r: Rentang): Promise<MenuPerHarga[]> {
  const hariSama = (tabel: typeof pembelian | typeof retur) =>
    and(eq(tabel.kodeCabang, penjualan.kodeCabang), eq(tabel.tanggal, penjualan.tanggal));
  const pertama = sql<string>`min(${penjualan.tanggal})::text`;
  return db.select({
    kodeMenu: detailPenjualan.kodeMenu,
    namaMenu: menu.namaMenu,
    hargaJual: detailPenjualan.hargaJual,
    hargaBeli: detailPenjualan.hargaBeli,
    bawa: jumlah(detailPembelian.qty),
    sisa: sql<number>`coalesce(sum(${detailRetur.qty}), 0)`.mapWith(Number),
    laku: jumlah(detailPenjualan.qty),
    pertama,
    terakhir: sql<string>`max(${penjualan.tanggal})::text`,
  }).from(penjualan)
    .innerJoin(detailPenjualan, eq(detailPenjualan.noNota, penjualan.noNota))
    .innerJoin(menu, eq(menu.kodeMenu, detailPenjualan.kodeMenu))
    .innerJoin(pembelian, hariSama(pembelian))
    .innerJoin(detailPembelian, and(
      eq(detailPembelian.noPembelian, pembelian.noPembelian), eq(detailPembelian.kodeMenu, detailPenjualan.kodeMenu),
    ))
    .leftJoin(retur, hariSama(retur))
    .leftJoin(detailRetur, and(eq(detailRetur.noRetur, retur.noRetur), eq(detailRetur.kodeMenu, detailPenjualan.kodeMenu)))
    .where(dalam(penjualan, r))
    .groupBy(detailPenjualan.kodeMenu, menu.namaMenu, detailPenjualan.hargaJual, detailPenjualan.hargaBeli)
    .orderBy(asc(detailPenjualan.kodeMenu), asc(pertama));
}

/** Porsi laku tiap menu pada tiap tanggal. */
export function lakuPerTanggal(db: Database, r: Rentang): Promise<{ tanggal: string; kodeMenu: string; laku: number }[]> {
  return db.select({ tanggal: penjualan.tanggal, kodeMenu: detailPenjualan.kodeMenu, laku: detailPenjualan.qty })
    .from(penjualan).innerJoin(detailPenjualan, eq(detailPenjualan.noNota, penjualan.noNota))
    .where(dalam(penjualan, r));
}

export function rincianPengeluaran(db: Database, r: Rentang): Promise<RincianPengeluaran[]> {
  return db.select({
    noPengeluaran: pengeluaran.noPengeluaran,
    tanggal: pengeluaran.tanggal,
    kategori: pengeluaran.kategori,
    keterangan: pengeluaran.keterangan,
    nominal: pengeluaran.nominal,
  }).from(pengeluaran).where(dalam(pengeluaran, r)).orderBy(asc(pengeluaran.tanggal), urutanPengeluaran);
}

/** Tanggal catatan pertama dan terakhir. Keduanya null bila cabang belum punya catatan. */
export async function batasCatatan(db: Database, kodeCabang: string) {
  const [batas] = await db.select({ pertama: min(penjualan.tanggal), terakhir: max(penjualan.tanggal) })
    .from(penjualan).where(eq(penjualan.kodeCabang, kodeCabang));
  return batas ?? { pertama: null, terakhir: null };
}

export async function tahunTercatat(db: Database, kodeCabang: string): Promise<number[]> {
  const tahun = sql<number>`extract(year from ${penjualan.tanggal})`.mapWith(Number);
  const baris = await db.selectDistinct({ tahun }).from(penjualan)
    .where(eq(penjualan.kodeCabang, kodeCabang)).orderBy(desc(tahun));
  return baris.map((b) => b.tahun);
}

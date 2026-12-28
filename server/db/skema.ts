// Dua belas tabel usaha (PRD bagian 8). Kuncinya kunci alami, sama seperti aplikasi acuan.
// harga_beli adalah harga setor ke pusat. Uang bilangan bulat rupiah, tanggal teks YYYY-MM-DD.
// Setelah mengubah berkas ini, jalankan `pnpm db:buat-migrasi`.
import { sql } from 'drizzle-orm';
import {
  bigint, check, date, index, integer, pgTable, primaryKey, timestamp, unique, uniqueIndex, varchar,
  text, type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { user } from './skema-autentikasi.js';

export * from './skema-autentikasi.js';

const rupiah = () => bigint({ mode: 'number' });
const tanggalUsaha = () => date({ mode: 'string' });

const keInduk = { onUpdate: 'cascade', onDelete: 'cascade' } as const;
const keMaster = { onUpdate: 'cascade', onDelete: 'restrict' } as const;

/** Nama dianggap sama walau huruf besar dan kecilnya berbeda. PostgreSQL membedakannya secara bawaan. */
const unikTanpaHurufBesar = (nama: string, kolom: AnyPgColumn) => uniqueIndex(nama).on(sql`lower(${kolom})`);

export const cabang = pgTable('cabang', {
  kodeCabang: varchar('kode_cabang', { length: 5 }).primaryKey(),
  namaCabang: varchar('nama_cabang', { length: 100 }).notNull(),
  alamat: varchar({ length: 255 }).notNull(),
}, (t) => [unikTanpaHurufBesar('uk_cabang_nama', t.namaCabang)]);

export const pengaturan = pgTable('pengaturan', {
  kodeCabang: varchar('kode_cabang', { length: 5 }).primaryKey().references(() => cabang.kodeCabang, keInduk),
  upahHarian: bigint('upah_harian', { mode: 'number' }).notNull().default(50_000),
}, (t) => [check('chk_pengaturan_upah', sql`${t.upahHarian} >= 0`)]);

/** Satu admin selalu berpasangan dengan satu pengguna Better Auth. Keduanya ditulis di layanan admin. */
export const admin = pgTable('admin', {
  username: varchar({ length: 30 }).primaryKey(),
  namaLengkap: varchar('nama_lengkap', { length: 100 }).notNull(),
  idAutentikasi: text('id_autentikasi').notNull().unique('uk_admin_autentikasi').references(() => user.id, keMaster),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true, precision: 3 }).notNull().defaultNow(),
}, (t) => [unikTanpaHurufBesar('uk_admin_username', t.username)]);

export const kategoriMenu = pgTable('kategori_menu', {
  namaKategori: varchar('nama_kategori', { length: 50 }).primaryKey(),
}, (t) => [unikTanpaHurufBesar('uk_kategori_nama', t.namaKategori)]);

export const menu = pgTable('menu', {
  kodeMenu: varchar('kode_menu', { length: 20 }).primaryKey(),
  namaKategori: varchar('nama_kategori', { length: 50 }).notNull().references(() => kategoriMenu.namaKategori, keMaster),
  namaMenu: varchar('nama_menu', { length: 100 }).notNull(),
  hargaBeli: bigint('harga_beli', { mode: 'number' }).notNull(),
  hargaJual: bigint('harga_jual', { mode: 'number' }).notNull(),
  gambar: varchar({ length: 20 }).notNull().default('lainnya'),
}, (t) => [
  unikTanpaHurufBesar('uk_menu_nama', t.namaMenu),
  index('idx_menu_kategori').on(t.namaKategori),
  check('chk_menu_harga_beli', sql`${t.hargaBeli} >= 0`),
  check('chk_menu_harga_jual', sql`${t.hargaJual} >= ${t.hargaBeli}`),
]);

/** Kolom yang sama di semua tabel transaksi: cabang, pencatat, dan tanggal. */
const milikHari = () => ({
  kodeCabang: varchar('kode_cabang', { length: 5 }).notNull().references(() => cabang.kodeCabang, keMaster),
  username: varchar({ length: 30 }).notNull().references(() => admin.username, keMaster),
  tanggal: tanggalUsaha().notNull(),
});
const rujukanMenu = () => varchar('kode_menu', { length: 20 }).notNull().references(() => menu.kodeMenu, keMaster);
const hargaBeliTercatat = () => bigint('harga_beli', { mode: 'number' }).notNull();

// Bawa: barang yang diambil dari pusat.
export const pembelian = pgTable('pembelian', {
  noPembelian: varchar('no_pembelian', { length: 20 }).primaryKey(),
  ...milikHari(),
}, (t) => [unique('uk_pembelian_hari').on(t.kodeCabang, t.tanggal), index('idx_pembelian_admin').on(t.username)]);

export const detailPembelian = pgTable('detail_pembelian', {
  noPembelian: varchar('no_pembelian', { length: 20 }).notNull().references(() => pembelian.noPembelian, keInduk),
  kodeMenu: rujukanMenu(),
  qty: integer().notNull(),
  hargaBeli: hargaBeliTercatat(),
}, (t) => [
  primaryKey({ name: 'pk_detail_pembelian', columns: [t.noPembelian, t.kodeMenu] }),
  index('idx_detail_pembelian_menu').on(t.kodeMenu),
  check('chk_detail_pembelian', sql`${t.qty} > 0 and ${t.hargaBeli} >= 0`),
]);

// Laku dan uang masuk. Satu baris penjualan menandai bahwa hari itu sudah dicatat.
export const penjualan = pgTable('penjualan', {
  noNota: varchar('no_nota', { length: 20 }).primaryKey(),
  ...milikHari(),
  /** NULL berarti belum diperiksa, berbeda dari 0. */
  uangQris: bigint('uang_qris', { mode: 'number' }),
  uangTunai: bigint('uang_tunai', { mode: 'number' }),
  /** Berpresisi milidetik supaya nilainya tidak berubah saat melewati JavaScript. */
  diubahPada: timestamp('diubah_pada', { withTimezone: true, precision: 3 }).notNull().default(sql`clock_timestamp()`),
}, (t) => [
  unique('uk_penjualan_hari').on(t.kodeCabang, t.tanggal),
  index('idx_penjualan_admin').on(t.username),
  check('chk_penjualan_uang', sql`${t.uangQris} >= 0 and ${t.uangTunai} >= 0`),
]);

export const detailPenjualan = pgTable('detail_penjualan', {
  noNota: varchar('no_nota', { length: 20 }).notNull().references(() => penjualan.noNota, keInduk),
  kodeMenu: rujukanMenu(),
  /** Boleh 0. Baris menu yang dibawa tetapi tidak laku menyimpan harga jual hari itu. */
  qty: integer().notNull(),
  hargaJual: bigint('harga_jual', { mode: 'number' }).notNull(),
  hargaBeli: hargaBeliTercatat(),
}, (t) => [
  primaryKey({ name: 'pk_detail_penjualan', columns: [t.noNota, t.kodeMenu] }),
  index('idx_detail_penjualan_menu').on(t.kodeMenu),
  check('chk_detail_penjualan', sql`${t.qty} >= 0 and ${t.hargaJual} >= 0 and ${t.hargaBeli} >= 0`),
]);

// Sisa yang dikembalikan ke pusat.
export const retur = pgTable('retur', {
  noRetur: varchar('no_retur', { length: 20 }).primaryKey(),
  ...milikHari(),
}, (t) => [unique('uk_retur_hari').on(t.kodeCabang, t.tanggal), index('idx_retur_admin').on(t.username)]);

export const detailRetur = pgTable('detail_retur', {
  noRetur: varchar('no_retur', { length: 20 }).notNull().references(() => retur.noRetur, keInduk),
  kodeMenu: rujukanMenu(),
  qty: integer().notNull(),
  hargaBeli: hargaBeliTercatat(),
}, (t) => [
  primaryKey({ name: 'pk_detail_retur', columns: [t.noRetur, t.kodeMenu] }),
  index('idx_detail_retur_menu').on(t.kodeMenu),
  check('chk_detail_retur', sql`${t.qty} > 0 and ${t.hargaBeli} >= 0`),
]);

export const pengeluaran = pgTable('pengeluaran', {
  noPengeluaran: varchar('no_pengeluaran', { length: 20 }).primaryKey(),
  ...milikHari(),
  kategori: varchar({ length: 10, enum: ['UPAH', 'LAINNYA'] }).notNull(),
  keterangan: varchar({ length: 100 }).notNull(),
  nominal: rupiah().notNull(),
}, (t) => [
  index('idx_pengeluaran_hari').on(t.kodeCabang, t.tanggal),
  index('idx_pengeluaran_admin').on(t.username),
  check('chk_pengeluaran_kategori', sql`${t.kategori} in ('UPAH', 'LAINNYA')`),
  check('chk_pengeluaran_nominal', sql`${t.nominal} > 0`),
]);

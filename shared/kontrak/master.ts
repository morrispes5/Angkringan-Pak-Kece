// Isian data master: menu, kategori, dan cabang.
import { z } from 'zod';
import { isian, teksWajib, uang } from './dasar.js';

export const KUNCI_GAMBAR = [
  'nasi', 'sate', 'bacem', 'gorengan', 'kepala', 'sosis', 'mie', 'telur', 'minuman', 'lainnya',
] as const;
export type KunciGambar = (typeof KUNCI_GAMBAR)[number];

const isiMenu = {
  namaKategori: teksWajib('Kategori wajib dipilih', 50, 'Kategori tidak valid'),
  namaMenu: teksWajib('Nama menu wajib diisi', 100, 'Nama menu maksimal 100 karakter'),
  hargaBeli: uang('harga beli'),
  hargaJual: uang('harga jual'),
  /** Gambar yang tidak dikenal menjadi "lainnya", sama seperti acuan. */
  gambar: z.string().trim().toLowerCase().pipe(z.enum(KUNCI_GAMBAR)).catch('lainnya'),
};
const kodeMenu = teksWajib('Kode menu wajib diisi', 20, 'Kode menu maksimal 20 karakter')
  .regex(/^[A-Za-z0-9-]+$/, 'Kode menu hanya huruf, angka, dan tanda minus').toUpperCase();

const hargaWajar = (menu: { hargaJual: number; hargaBeli: number }) => menu.hargaJual >= menu.hargaBeli;
const PESAN_HARGA = 'Harga jual tidak boleh lebih kecil dari harga beli.';

export const skemaMenu = isian({ kodeMenu, ...isiMenu }).refine(hargaWajar, PESAN_HARGA);
/** Kode menu tidak bisa diubah, jadi tidak ikut dibaca. */
export const skemaUbahMenu = isian(isiMenu).refine(hargaWajar, PESAN_HARGA);

export const skemaKategori = isian({
  namaKategori: teksWajib('Nama kategori wajib diisi', 50, 'Nama kategori maksimal 50 karakter')
    .regex(/^[^/\\]*$/, 'Nama kategori tidak boleh memakai garis miring'),
});

const isiCabang = {
  namaCabang: teksWajib('Nama cabang wajib diisi', 100, 'Nama cabang maksimal 100 karakter'),
  alamat: teksWajib('Alamat wajib diisi', 255, 'Alamat maksimal 255 karakter'),
  upahHarian: uang('upah harian'),
};
const PESAN_KODE_CABANG = 'Kode cabang 2 sampai 5 huruf/angka, contoh ARP';

export const skemaCabang = isian({
  kodeCabang: teksWajib('Kode cabang wajib diisi', 5, PESAN_KODE_CABANG)
    .regex(/^[A-Za-z0-9]{2,5}$/, PESAN_KODE_CABANG).toUpperCase(),
  ...isiCabang,
});
/** Kode cabang tidak bisa diubah, jadi tidak ikut dibaca. */
export const skemaUbahCabang = isian(isiCabang);

export type IsianMenu = z.output<typeof skemaMenu>;
export type IsianUbahMenu = z.output<typeof skemaUbahMenu>;
export type IsianKategori = z.output<typeof skemaKategori>;
export type IsianCabang = z.output<typeof skemaCabang>;
export type IsianUbahCabang = z.output<typeof skemaUbahCabang>;

import { createLucideIcon } from 'lucide-react';

// Ikon garis dari icons.js aplikasi acuan, dibungkus dengan Lucide supaya ukuran, warna, dan aria-nya seragam.
// Ikon yang tidak ada di acuan cukup diimpor langsung dari 'lucide-react'.
// Tebal garis 1.9 diatur sekali lewat LucideProvider di main.tsx.

export const IkonLampu = createLucideIcon('lampu', [
  ['path', { d: 'M9 3h6M10 3l-1.5 4h7L14 3', key: '0' }],
  ['path', { d: 'M7.5 7h9v10a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3z', key: '1' }],
  ['path', { d: 'M12 11v4', key: '2' }],
]);

export const IkonBeranda = createLucideIcon('beranda', [
  ['path', { d: 'M3 11 12 4l9 7', key: '0' }],
  ['path', { d: 'M5 10v10h14V10', key: '1' }],
  ['path', { d: 'M10 20v-6h4v6', key: '2' }],
]);

export const IkonCatat = createLucideIcon('catat', [
  ['rect', { x: '5', y: '3', width: '14', height: '18', rx: '2', key: '0' }],
  ['path', { d: 'M9 8h6M9 12h6M9 16h3', key: '1' }],
]);

export const IkonAnalisis = createLucideIcon('laporan', [
  ['path', { d: 'M4 20V10M10 20V4M16 20v-7M22 20H2', key: '0' }],
]);

export const IkonData = createLucideIcon('master', [
  ['ellipse', { cx: '12', cy: '6', rx: '8', ry: '3', key: '0' }],
  ['path', { d: 'M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6', key: '1' }],
  ['path', { d: 'M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6', key: '2' }],
]);

export const IkonTutorial = createLucideIcon('tutorial', [
  ['path', { d: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z', key: '0' }],
  ['path', { d: 'M4 19V5M9 8h6', key: '1' }],
]);

export const IkonCabang = createLucideIcon('cabang', [
  ['path', { d: 'M4 9l1.5-5h13L20 9', key: '0' }],
  ['path', { d: 'M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0', key: '1' }],
  ['path', { d: 'M5 11v9h14v-9M10 20v-5h4v5', key: '2' }],
]);

export const IkonKeluar = createLucideIcon('keluar', [
  ['path', { d: 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3', key: '0' }],
  ['path', { d: 'M10 17l5-5-5-5M15 12H3', key: '1' }],
]);

export const IkonTambah = createLucideIcon('plus', [
  ['path', { d: 'M12 5v14M5 12h14', key: '0' }],
]);

export const IkonKurang = createLucideIcon('minus', [
  ['path', { d: 'M5 12h14', key: '0' }],
]);

export const IkonUbah = createLucideIcon('edit', [
  ['path', { d: 'M4 20h4L19 9l-4-4L4 16z', key: '0' }],
  ['path', { d: 'M13.5 6.5l4 4', key: '1' }],
]);

export const IkonHapus = createLucideIcon('hapus', [
  ['path', { d: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', key: '0' }],
]);

export const IkonCek = createLucideIcon('cek', [
  ['path', { d: 'M5 12.5l4.5 4.5L19 7.5', key: '0' }],
]);

export const IkonPeringatan = createLucideIcon('peringatan', [
  ['path', { d: 'M12 3 2 20h20z', key: '0' }],
  ['path', { d: 'M12 10v4M12 17.5v.01', key: '1' }],
]);

export const IkonInfo = createLucideIcon('info', [
  ['circle', { cx: '12', cy: '12', r: '9', key: '0' }],
  ['path', { d: 'M12 11v5M12 8v.01', key: '1' }],
]);

export const IkonKalender = createLucideIcon('kalender', [
  ['rect', { x: '3', y: '5', width: '18', height: '16', rx: '2', key: '0' }],
  ['path', { d: 'M3 10h18M8 3v4M16 3v4', key: '1' }],
]);

export const IkonKiri = createLucideIcon('kiri', [
  ['path', { d: 'M15 18l-6-6 6-6', key: '0' }],
]);

export const IkonKanan = createLucideIcon('kanan', [
  ['path', { d: 'M9 18l6-6-6-6', key: '0' }],
]);

export const IkonSimpan = createLucideIcon('simpan', [
  ['path', { d: 'M5 4h11l3 3v13H5z', key: '0' }],
  ['path', { d: 'M8 4v5h7V4M8 20v-6h8v6', key: '1' }],
]);

export const IkonKosong = createLucideIcon('kosong', [
  ['circle', { cx: '11', cy: '11', r: '7', key: '0' }],
  ['path', { d: 'M20 20l-4-4', key: '1' }],
]);

export const IkonKategori = createLucideIcon('kategori', [
  ['path', { d: 'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z', key: '0' }],
  ['circle', { cx: '7.5', cy: '7.5', r: '1.5', key: '1' }],
]);

export const IkonPengeluaran = createLucideIcon('pengeluaran', [
  ['path', { d: 'M3 7a2 2 0 0 1 2-2h12v4', key: '0' }],
  ['path', { d: 'M3 7v10a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z', key: '1' }],
  ['circle', { cx: '16', cy: '14', r: '1.2', key: '2' }],
]);

export const IkonRetur = createLucideIcon('retur', [
  ['path', { d: 'M9 14 4 9l5-5', key: '0' }],
  ['path', { d: 'M4 9h11a5 5 0 0 1 0 10h-3', key: '1' }],
]);

export const IkonLembar = createLucideIcon('excel', [
  ['path', { d: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z', key: '0' }],
  ['path', { d: 'M14 3v6h6M9 13l4 5M13 13l-4 5', key: '1' }],
]);

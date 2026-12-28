// Isi formulir Catat Harian (PUT /api/harian).
import { z } from 'zod';
import { isian, porsi, tanggalIsian, uang } from './dasar.js';

const menuDibawa = isian({
  kodeMenu: z.string('Kode menu wajib diisi').trim().min(1, 'Kode menu wajib diisi').toUpperCase(),
  bawa: porsi('jumlah bawa'),
  /** null berarti kotak Sisa belum diisi. Hanya boleh bila Bawa 0. */
  sisa: porsi('jumlah sisa').nullable(),
}).superRefine(({ bawa, sisa }, ctx) => {
  if (sisa === null) {
    if (bawa > 0) ctx.addIssue({ code: 'custom', path: ['sisa'], message: 'Jumlah sisa wajib diisi' });
  } else if (sisa > bawa) {
    ctx.addIssue({ code: 'custom', path: ['sisa'], message: `Sisa (${sisa}) tidak boleh lebih dari bawa (${bawa}).` });
  }
}).transform((menu) => ({ ...menu, sisa: menu.sisa ?? 0 }));

const daftarMenu = z.array(menuDibawa, 'Isi minimal satu menu').min(1, 'Isi minimal satu menu')
  .superRefine((items, ctx) => {
    const sudah = new Set<string>();
    items.forEach(({ kodeMenu }, i) => {
      if (sudah.has(kodeMenu)) {
        ctx.addIssue({ code: 'custom', path: [i, 'kodeMenu'], message: `Menu ${kodeMenu} diisi dua kali.` });
      }
      sudah.add(kodeMenu);
    });
    if (!items.some(({ bawa }) => bawa > 0)) {
      ctx.addIssue({ code: 'custom', message: 'Isi jumlah bawa minimal untuk satu menu.' });
    }
  });

const pengeluaranLain = isian({
  // Sama seperti acuan, keterangan yang kosong menjadi "Pengeluaran lain".
  keterangan: z.string('Format keterangan tidak valid').trim().max(100, 'Keterangan maksimal 100 karakter')
    .transform((teks) => teks || 'Pengeluaran lain'),
  nominal: uang('nominal').min(1, 'Nominal harus lebih dari 0'),
});

/** `hariIni` diberikan pemanggil supaya aturan tanggal mendatang memakai jam Jakarta dan bisa diuji. */
export function skemaCatatan(hariIni: string) {
  return isian({
    tanggal: tanggalIsian().refine((tanggal) => tanggal <= hariIni, 'Tanggal tidak boleh lebih dari hari ini.'),
    /** Waktu perubahan terakhir yang dilihat formulir. null untuk catatan baru. */
    diubahPada: z.iso.datetime('Format waktu perubahan tidak valid').nullable(),
    items: daftarMenu,
    upahHarian: uang('upah harian'),
    pengeluaranLain: z.array(pengeluaranLain, 'Format pengeluaran lain tidak valid'),
    // null berarti belum diperiksa. Kolomnya wajib dikirim supaya tidak ada nilai lama yang hilang diam-diam.
    uangQris: uang('uang QRIS').nullable(),
    uangTunai: uang('uang tunai').nullable(),
  });
}

/** Yang dikirim formulir. */
export type KirimanCatatan = z.input<ReturnType<typeof skemaCatatan>>;
/** Setelah lolos pemeriksaan. */
export type IsianCatatan = z.output<ReturnType<typeof skemaCatatan>>;

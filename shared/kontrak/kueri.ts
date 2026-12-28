// Pilihan di alamat API: tanggal, periode rekap, dan bulan atau tahun analisis. Nilainya selalu datang sebagai teks.
import { z } from 'zod';
import { PERIODE } from '../domain/periode.js';
import { tanggalSah } from '../domain/tanggal.js';
import { isian } from './dasar.js';

const formatSalah = (nama: string) => `Parameter '${nama}' tidak sesuai format yang diharapkan.`;

const tanggal = (nama: string) => z.string(`Parameter '${nama}' wajib diisi.`).refine(tanggalSah, formatSalah(nama));

/** Tanpa tanggal berarti hari ini. */
export const skemaKueriHarian = isian({ tanggal: tanggal('tanggal').optional() });
export const skemaKueriHapus = isian({ tanggal: tanggal('tanggal') });

const PESAN_PERIODE = 'Periode harus harian, mingguan, bulanan, atau tahunan.';
const PESAN_BULAN = 'Format bulan harus yyyy-MM, misalnya 2026-11.';

/** `dari` dan `sampai` yang tidak dikirim diisi layanan rekap, karena bawaannya bergantung pada catatan pertama. */
export const skemaKueriRekap = isian({
  periode: z.string(PESAN_PERIODE).trim().toLowerCase().default('harian')
    .refine((nilai) => (PERIODE as readonly string[]).includes(nilai), { error: PESAN_PERIODE, abort: true })
    .pipe(z.enum(PERIODE)),
  dari: tanggal('dari').optional(),
  sampai: tanggal('sampai').optional(),
});

export const skemaKueriTahun = isian({
  tahun: z.string(formatSalah('tahun'))
    .refine((nilai) => /^\d{1,9}$/.test(nilai), { error: formatSalah('tahun'), abort: true })
    .transform(Number)
    .refine((tahun) => tahun >= 2000 && tahun <= 2100, 'Tahun tidak valid.')
    .optional(),
});

export const skemaKueriBulan = isian({
  bulan: z.string(PESAN_BULAN).trim()
    .refine((nilai) => tanggalSah(`${nilai}-01`), PESAN_BULAN)
    .optional(),
});

export type KueriRekap = z.output<typeof skemaKueriRekap>;

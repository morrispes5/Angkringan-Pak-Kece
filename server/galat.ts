// Mengubah kesalahan menjadi jawaban { pesan, kesalahan } dan mencatatnya tanpa data pengguna.
import type { Context } from 'hono';
import { PESAN_FORMAT, type JawabanKesalahan } from '../shared/kontrak/dasar.js';
import { GalatLayanan } from './layanan/galat.js';

export const PESAN_GALAT_SERVER = 'Terjadi kesalahan pada server. Silakan coba lagi.';

/** Pelanggaran aturan database yang lolos dari pemeriksaan layanan, misalnya dua simpanan pada saat yang sama. */
const PESAN_DATABASE: Record<string, string> = {
  23505: 'Data dengan kode atau nomor tersebut sudah terdaftar.',
  23503: 'Operasi ditolak karena data masih terhubung dengan data lain atau melanggar aturan database.',
  23001: 'Operasi ditolak karena data masih terhubung dengan data lain atau melanggar aturan database.',
};

export function jawabGalat(galat: Error, c: Context): Response {
  if (galat instanceof GalatLayanan) {
    const { message: pesan, kesalahan } = galat;
    return c.json<JawabanKesalahan>(kesalahan ? { pesan, kesalahan } : { pesan }, galat.status);
  }
  const kode = kodeDatabase(galat) ?? '';
  // Teks yang tidak bisa disimpan PostgreSQL, misalnya berisi karakter kosong (U+0000).
  if (kode === '22021') return c.json<JawabanKesalahan>({ pesan: PESAN_FORMAT }, 400);
  const pesan = PESAN_DATABASE[kode];
  if (pesan) return c.json<JawabanKesalahan>({ pesan }, 409);
  catatGalat(galat);
  return c.json<JawabanKesalahan>({ pesan: PESAN_GALAT_SERVER }, 500);
}

/** Pesan galat Drizzle memuat nilai isian, jadi yang dicatat adalah kueri tanpa nilainya dan pesan dari PostgreSQL. */
function catatGalat(galat: Error): void {
  if ('query' in galat && galat.cause instanceof Error) {
    console.error('Galat database:', galat.cause.message, '\n', galat.query);
  } else {
    console.error(galat);
  }
}

function kodeDatabase({ cause }: Error): string | undefined {
  return cause instanceof Error && 'code' in cause && typeof cause.code === 'string' ? cause.code : undefined;
}

import type { Context } from 'hono';
import type { z } from 'zod';
import type { Admin } from '../../shared/kontrak/jawaban.js';
import { PESAN_FORMAT, uraikanKesalahan } from '../../shared/kontrak/dasar.js';
import { GalatLayanan } from '../layanan/galat.js';

/** Isi konteks Hono setelah melewati pemeriksaan sesi. */
export interface Lingkup {
  Variables: { admin: Admin };
}

/** Membaca isi permintaan dan memeriksanya dengan skema Zod. Isian yang salah menghasilkan status 400. */
export async function bacaIsi<T extends z.ZodType>(c: Context, skema: T): Promise<z.output<T>> {
  let isi: unknown;
  try {
    isi = await c.req.json();
  } catch {
    throw new GalatLayanan(400, PESAN_FORMAT);
  }
  return periksa(skema, isi);
}

/** Membaca pilihan di alamat, misalnya ?tanggal=2026-12-29. */
export function bacaKueri<T extends z.ZodType>(c: Context, skema: T): z.output<T> {
  return periksa(skema, c.req.query());
}

function periksa<T extends z.ZodType>(skema: T, isi: unknown): z.output<T> {
  const hasil = skema.safeParse(isi);
  if (hasil.success) return hasil.data;
  const { pesan, kesalahan } = uraikanKesalahan(hasil.error);
  throw new GalatLayanan(400, pesan, kesalahan);
}

/** Menyalin cookie dari jawaban Better Auth ke jawaban kita. */
export function salinKuki(dari: Headers, c: Context): void {
  for (const kuki of dari.getSetCookie()) c.header('Set-Cookie', kuki, { append: true });
}

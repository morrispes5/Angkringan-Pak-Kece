// Potongan skema yang dipakai semua isian. Pesannya sama dengan aplikasi acuan.
import { z } from 'zod';
import { tanggalSah } from '../domain/tanggal.js';

export const PESAN_FORMAT = 'Format data tidak valid. Periksa kembali isian angka, tanggal, dan JSON.';
const PESAN_VALIDASI = 'Validasi gagal';

const NOMINAL_TERBESAR = 9_999_999_999;
const PORSI_TERBANYAK = 100_000;

/** Bentuk jawaban API untuk isian yang ditolak. Kunci `kesalahan` adalah nama kolom, misalnya `items[0].sisa`. */
export interface JawabanKesalahan {
  pesan: string;
  kesalahan?: Record<string, string>;
}

export function isian<T extends z.core.$ZodLooseShape>(bentuk: T) {
  return z.object(bentuk, PESAN_FORMAT);
}

export function teksWajib(pesanWajib: string, maksimal: number, pesanMaksimal: string) {
  return z.string(pesanWajib).trim().min(1, pesanWajib).max(maksimal, pesanMaksimal);
}

/** Uang dalam rupiah bulat. `nama` ditulis seperti di tengah kalimat, misalnya "uang QRIS". */
export function uang(nama: string) {
  return bilangan(nama).max(NOMINAL_TERBESAR, `Format ${nama} tidak valid`);
}

export function porsi(nama: string) {
  return bilangan(nama).max(PORSI_TERBANYAK, `${hurufAwalBesar(nama)} terlalu besar`);
}

export function tanggalIsian() {
  return z.string('Tanggal wajib diisi').min(1, 'Tanggal wajib diisi')
    .refine(tanggalSah, { error: 'Format tanggal tidak valid', abort: true });
}

/**
 * Mengubah kesalahan Zod menjadi isi jawaban API.
 * Kesalahan bentuk memakai pesan umum "Validasi gagal". Pelanggaran aturan (refine) memakai pesannya sendiri.
 */
export function uraikanKesalahan({ issues }: z.core.$ZodError): JawabanKesalahan {
  const kesalahan: Record<string, string> = {};
  for (const { path, message } of issues) {
    if (path.length > 0) kesalahan[namaKolom(path)] ??= message;
  }
  const bentukSalah = issues.find((i) => i.code !== 'custom');
  const pesan = bentukSalah
    ? bentukSalah.path.length === 0 ? bentukSalah.message : PESAN_VALIDASI
    : issues[0]?.message ?? PESAN_VALIDASI;
  return Object.keys(kesalahan).length > 0 ? { pesan, kesalahan } : { pesan };
}

function bilangan(nama: string) {
  return z.int({
    error: ({ input }) => (input === undefined || input === null
      ? `${hurufAwalBesar(nama)} wajib diisi`
      : `Format ${nama} tidak valid`),
  }).min(0, `${hurufAwalBesar(nama)} tidak boleh negatif`);
}

function hurufAwalBesar(teks: string): string {
  return teks.charAt(0).toUpperCase() + teks.slice(1);
}

/** ["items", 0, "sisa"] menjadi "items[0].sisa". */
function namaKolom(path: readonly PropertyKey[]): string {
  return path.reduce<string>((nama, bagian) => {
    if (typeof bagian === 'number') return `${nama}[${bagian}]`;
    return nama ? `${nama}.${String(bagian)}` : String(bagian);
  }, '');
}

// Penulisan angka dan nama gaya Indonesia, sama dengan format.js acuan.
import { bagiBulat } from '../../shared/domain/pembulatan';

/** 1250000 menjadi "Rp1.250.000", dan -5000 menjadi "-Rp5.000". */
export function rupiah(nilai: number): string {
  return `${nilai < 0 ? '-' : ''}Rp${angka(Math.abs(nilai))}`;
}

/** Untuk grafik: 1250000 menjadi "1,25 jt", dan 390000 menjadi "390 rb". */
export function rupiahRingkas(nilai: number): string {
  const besar = Math.abs(nilai);
  if (besar >= 1_000_000) return `${(nilai / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`;
  if (besar >= 1000) return `${angka(bagiBulat(nilai, 1000))} rb`;
  return angka(nilai);
}

export function angka(nilai: number): string {
  return nilai.toLocaleString('id-ID');
}

/** Dua huruf pertama untuk lingkaran nama, misalnya "Admin Demo" menjadi "AD". */
export function inisial(nama: string): string {
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((kata) => kata.charAt(0).toUpperCase())
    .join('');
}

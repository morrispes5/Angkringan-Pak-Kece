// Penulisan angka dan nama gaya Indonesia, sama dengan format.js acuan.

/** 1250000 menjadi "Rp1.250.000", dan -5000 menjadi "-Rp5.000". */
export function rupiah(nilai: number): string {
  return `${nilai < 0 ? '-' : ''}Rp${angka(Math.abs(nilai))}`;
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

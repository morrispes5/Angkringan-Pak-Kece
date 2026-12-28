/** Dua huruf pertama untuk lingkaran nama, misalnya "Admin Demo" menjadi "AD". */
export function inisial(nama: string): string {
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((kata) => kata.charAt(0).toUpperCase())
    .join('');
}

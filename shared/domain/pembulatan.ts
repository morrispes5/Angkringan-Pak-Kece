// Math.round tidak dipakai karena -2,5 dibulatkannya menjadi -2. Di sini tepat setengah selalu menjauhi nol.

/**
 * Membagi lalu membulatkan ke bilangan bulat terdekat. Pembagi 0 menghasilkan 0.
 * Dihitung dengan sisa bagi bilangan bulat supaya tidak terkena galat angka desimal.
 */
export function bagiBulat(nilai: number, pembagi: number): number {
  if (pembagi === 0) return 0;
  const duaKali = 2 * pembagi;
  const naik = 2 * Math.abs(nilai) + pembagi;
  const hasil = (naik - (naik % duaKali)) / duaKali;
  return nilai < 0 ? 0 - hasil : hasil;
}

/** Persen dengan satu angka di belakang koma, misalnya 65 dari 80 menjadi 81.3. */
export function persen(bagian: number, total: number): number {
  return bagiBulat(bagian * 1000, total) / 10;
}

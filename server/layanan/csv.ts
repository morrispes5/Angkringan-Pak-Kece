// Menulis baris menjadi CSV yang dibuka di Excel. Isi berkasnya disusun di unduhan.ts.

export type Sel = string | number | null;

/** null menjadi sel kosong, berbeda dari 0. */
export function tulisCsv(baris: Sel[][]): string {
  // BOM memberi tahu Excel bahwa isinya UTF-8. Baris sep=; membuat pemisahnya dikenali di semua pengaturan wilayah.
  return `\uFEFFsep=;\r\n${baris.map((sel) => sel.map(tulisSel).join(';')).join('\r\n')}\r\n`;
}

/** Tanda baca panjang diganti yang biasa, karena Excel dapat salah membacanya. */
const TANDA_BIASA: Record<string, string> = { '–': '-', '—': '-', '−': '-', '×': 'x', '‘': "'", '’': "'", '“': '"', '”': '"' };

function tulisSel(nilai: Sel): string {
  if (nilai === null) return '';
  if (typeof nilai === 'number') return String(nilai);
  const biasa = nilai.replace(/[–—−×‘’“”]/g, (tanda) => TANDA_BIASA[tanda] ?? tanda);
  // Teks yang diawali tanda ini bisa dijalankan Excel sebagai rumus, dan teks seperti "10-12" diubahnya menjadi tanggal.
  // Tanda kutip tunggal di depan membuatnya tetap teks.
  const aman = /^[=+\-@\t\r]/.test(biasa) || /^\d[\d\s./:,-]*$/.test(biasa) ? `'${biasa}` : biasa;
  return /[";\r\n]/.test(aman) ? `"${aman.replaceAll('"', '""')}"` : aman;
}

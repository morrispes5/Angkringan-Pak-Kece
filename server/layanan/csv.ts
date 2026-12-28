// Berkas CSV yang dibuka di Excel (PRD bagian 8, "Berkas CSV").
import type { Ringkasan } from '../../shared/domain/hitung.js';
import type { Rekap } from '../../shared/kontrak/jawaban.js';

export interface BerkasCsv {
  nama: string;
  isi: string;
}

type Sel = string | number | null;

/** null menjadi sel kosong, berbeda dari 0. */
export function tulisCsv(baris: Sel[][]): string {
  // BOM memberi tahu Excel bahwa isinya UTF-8. Baris sep=; membuat pemisahnya dikenali di semua pengaturan wilayah.
  return `\uFEFFsep=;\r\n${baris.map((sel) => sel.map(tulisSel).join(';')).join('\r\n')}\r\n`;
}

function tulisSel(nilai: Sel): string {
  if (nilai === null) return '';
  if (typeof nilai === 'number') return String(nilai);
  // Teks yang diawali tanda ini bisa dijalankan Excel sebagai rumus. Tanda kutip tunggal membuatnya tetap teks.
  const aman = /^[=+\-@\t\r]/.test(nilai) ? `'${nilai}` : nilai;
  return /[";\r\n]/.test(aman) ? `"${aman.replaceAll('"', '""')}"` : aman;
}

/** Excel dapat salah membaca tanda pisah panjang, jadi diganti tanda hubung biasa. */
export const tandaBiasa = (label: string) => label.replaceAll('–', '-');

const KOLOM_REKAP = [
  'Periode', 'Mulai', 'Akhir', 'Hari dicatat', 'Bawa', 'Laku', 'Sisa', 'Omzet', 'Setor ke pusat', 'Untung barang',
  'Uang QRIS', 'Uang tunai', 'Uang masuk', 'Selisih kas', 'Upah', 'Pengeluaran lain', 'Untung bersih',
];

function selRekap(label: string, mulai: string, akhir: string, r: Ringkasan): Sel[] {
  return [
    label, mulai, akhir, r.hariDicatat, r.bawa, r.laku, r.sisa, r.omzet, r.setor, r.untungBarang,
    r.uangQris, r.uangTunai, r.uangMasuk, r.selisihKas, r.upah, r.pengeluaranLain, r.untungBersih,
  ];
}

export function csvRekap({ periode, dari, sampai, cabang, baris, total }: Rekap): BerkasCsv {
  return {
    nama: `rekap-${periode}-${cabang.kodeCabang.toLowerCase()}-${dari}_sd_${sampai}.csv`,
    isi: tulisCsv([
      KOLOM_REKAP,
      ...baris.map((b) => selRekap(tandaBiasa(b.label), b.mulai, b.akhir, b.ringkasan)),
      selRekap('TOTAL', dari, sampai, total),
    ]),
  };
}

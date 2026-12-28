// Membagi catatan harian menjadi minggu, bulan, dan tahun, serta menentukan status tiap tanggal.
import { jumlahkan, type Ringkasan } from './hitung.js';
import {
  akhirBulan, akhirTahun, awalBulan, awalMinggu, awalTahun, namaBulan, namaHari, tambahHari,
} from './tanggal.js';

export const PERIODE = ['harian', 'mingguan', 'bulanan', 'tahunan'] as const;
export type Periode = (typeof PERIODE)[number];

export type StatusHari = 'JUALAN' | 'LIBUR' | 'NANTI';

export interface RentangPeriode {
  label: string;
  mulai: string;
  akhir: string;
}

export interface BarisRekap extends RentangPeriode {
  ringkasan: Ringkasan;
}

const AWAL: Record<Periode, (tanggal: string) => string> = {
  harian: (tanggal) => tanggal,
  mingguan: awalMinggu,
  bulanan: awalBulan,
  tahunan: awalTahun,
};

const AKHIR: Record<Periode, (tanggal: string) => string> = {
  harian: (tanggal) => tanggal,
  mingguan: (tanggal) => tambahHari(awalMinggu(tanggal), 6),
  bulanan: akhirBulan,
  tahunan: akhirTahun,
};

/** Label periode utuh yang memuat tanggal itu, misalnya "26 Okt – 1 Nov 2026" atau "November 2026". */
export function labelPeriode(periode: Periode, tanggal: string): string {
  const mulai = AWAL[periode](tanggal);
  const akhir = AKHIR[periode](tanggal);
  const tahun = akhir.slice(0, 4);
  switch (periode) {
    case 'harian':
      return `${namaHari(tanggal).slice(0, 3)}, ${tanggalBulan(tanggal)} ${tahun}`;
    case 'mingguan':
      return mulai.slice(5, 7) === akhir.slice(5, 7)
        ? `${Number(mulai.slice(8))}–${tanggalBulan(akhir)} ${tahun}`
        : `${tanggalBulan(mulai)} – ${tanggalBulan(akhir)} ${tahun}`;
    case 'bulanan':
      return `${namaBulan(tanggal)} ${tahun}`;
    case 'tahunan':
      return tahun;
  }
}

/** Salah bila bagian awal atau akhirnya terpotong, misalnya minggu yang melewati batas bulan. */
export function periodeUtuh(periode: Periode, mulai: string, akhir: string): boolean {
  return AWAL[periode](mulai) === mulai && AKHIR[periode](mulai) === akhir;
}

/** Memecah rentang menjadi periode berurutan. Periode di ujung dipotong mengikuti rentang, labelnya tetap utuh. */
export function pecahPeriode(periode: Periode, dari: string, sampai: string): RentangPeriode[] {
  const hasil: RentangPeriode[] = [];
  for (let tanggal = dari; tanggal <= sampai; ) {
    const ujung = AKHIR[periode](tanggal);
    const akhir = ujung < sampai ? ujung : sampai;
    hasil.push({ label: labelPeriode(periode, tanggal), mulai: tanggal, akhir });
    tanggal = tambahHari(akhir, 1);
  }
  return hasil;
}

/**
 * Menyusun baris rekap dari ringkasan per tanggal.
 * Rekap harian hanya memuat tanggal yang dicatat, periode lain memuat semua bagiannya walau kosong.
 */
export function rekapPeriode(
  periode: Periode, dari: string, sampai: string, harian: ReadonlyMap<string, Ringkasan>,
): BarisRekap[] {
  return pecahPeriode(periode, dari, sampai)
    .map((bagian) => ({ ...bagian, ringkasan: jumlahkan(dalamRentang(harian, bagian)) }))
    .filter((baris) => periode !== 'harian' || baris.ringkasan.hariDicatat > 0);
}

/** Tanggal kosong hanya dihitung libur bila diapit catatan pertama dan terakhir. */
export function statusHari(
  tanggal: string, dicatat: boolean, catatanPertama: string | null, catatanTerakhir: string | null,
): StatusHari {
  if (dicatat) return 'JUALAN';
  if (catatanPertama === null || catatanTerakhir === null) return 'NANTI';
  return tanggal > catatanPertama && tanggal < catatanTerakhir ? 'LIBUR' : 'NANTI';
}

function* dalamRentang(harian: ReadonlyMap<string, Ringkasan>, { mulai, akhir }: RentangPeriode) {
  for (const [tanggal, ringkasan] of harian) {
    if (tanggal >= mulai && tanggal <= akhir) yield ringkasan;
  }
}

/** "2026-11-24" menjadi "24 Nov". */
export function tanggalBulan(tanggal: string): string {
  return `${Number(tanggal.slice(8))} ${namaBulan(tanggal).slice(0, 3)}`;
}

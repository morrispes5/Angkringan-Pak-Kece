// Bentuk jawaban API. Nama kolomnya sama dengan aplikasi acuan.
import type { Ringkasan } from '../domain/hitung.js';
import type { BarisRekap, Periode, StatusHari } from '../domain/periode.js';

export interface Menu {
  kodeMenu: string;
  namaKategori: string;
  namaMenu: string;
  hargaBeli: number;
  hargaJual: number;
  untungPerPorsi: number;
  gambar: string;
  pernahDijual: boolean;
}

export interface Kategori {
  namaKategori: string;
}

export interface Cabang {
  kodeCabang: string;
  namaCabang: string;
  alamat: string;
  upahHarian: number;
  jumlahHari: number;
}

export interface Admin {
  username: string;
  namaLengkap: string;
  dibuatPada: string;
  jumlahCatatan: number;
}

/** Hasil satu menu pada satu hari atau satu periode. */
export interface HasilPerMenu {
  kodeMenu: string;
  namaMenu: string;
  gambar: string;
  hargaJual: number;
  hargaBeli: number;
  untungPerPorsi: number;
  bawa: number;
  laku: number;
  sisa: number;
  omzet: number;
  setor: number;
  untung: number;
}

export interface CatatanHarian {
  tanggal: string;
  kodeCabang: string;
  sudahDicatat: boolean;
  dicatatOleh: string | null;
  /** Dikirim balik saat menyimpan, untuk mengetahui perubahan dari perangkat lain. */
  diubahPada: string | null;
  items: HasilPerMenu[];
  uangQris: number | null;
  uangTunai: number | null;
  upahHarian: number;
  pengeluaranLain: { keterangan: string; nominal: number }[];
  ringkasan: Ringkasan;
}

export interface Rekap {
  periode: Periode;
  dari: string;
  sampai: string;
  cabang: Cabang;
  baris: BarisRekap[];
  total: Ringkasan;
  perMenu: HasilPerMenu[];
}

export interface Beranda {
  cabang: Cabang;
  tanggal: string;
  hariIniDicatat: boolean;
  hariIni: Ringkasan;
  mingguIni: Ringkasan;
  bulanIni: Ringkasan;
  tahunIni: Ringkasan;
  tujuhHari: BarisRekap[];
}

export interface StatistikMenu {
  kodeMenu: string;
  namaMenu: string;
  gambar: string;
  bawa: number;
  laku: number;
  sisa: number;
  /** Bagian menu ini dari semua porsi yang laku. */
  persenLaku: number;
  /** Bagian yang laku dari yang dibawa. */
  persenTerjual: number;
  untung: number;
  rataRataLaku: number;
}

export interface AnalisisTahun {
  tahun: number;
  cabang: Cabang;
  tahunTersedia: number[];
  bulan: {
    bulan: string;
    label: string;
    ringkasan: Ringkasan;
    hariJualan: number;
    hariLibur: number;
    rataRataUntung: number;
    menuTerlaris: string | null;
    nanti: boolean;
  }[];
  total: Ringkasan;
  hariLibur: number;
  perMenu: StatistikMenu[];
}

export interface HariAnalisis {
  tanggal: string;
  tanggalKe: number;
  hari: string;
  label: string;
  status: StatusHari;
  /** Jumlah laku tiap menu, urut sesuai `menu` pada analisis bulan. */
  laku: number[];
  ringkasan: Ringkasan;
}

export interface RincianPengeluaran {
  noPengeluaran: string;
  tanggal: string;
  kategori: 'UPAH' | 'LAINNYA';
  keterangan: string;
  nominal: number;
}

export interface AnalisisBulan {
  bulan: string;
  label: string;
  cabang: Cabang;
  dari: string;
  sampai: string;
  menu: { kodeMenu: string; namaMenu: string; gambar: string }[];
  hari: HariAnalisis[];
  total: Ringkasan;
  hariJualan: number;
  hariLibur: number;
  rataRataUntung: number;
  hariTerbaik: HariAnalisis | null;
  hariTerendah: HariAnalisis | null;
  polaHari: { hari: string; jumlahHari: number; rataRataUntung: number; rataRataLaku: number }[];
  perMenu: StatistikMenu[];
  bulanLalu: Ringkasan;
  rincianPengeluaran: RincianPengeluaran[];
}

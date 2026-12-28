// Rekap empat periode dan angka beranda. `hariIni` diberikan pemanggil supaya memakai jam Jakarta dan bisa diuji.
import { jumlahkan, ringkasanHari, type Ringkasan } from '../../shared/domain/hitung.js';
import { labelPeriode, rekapPeriode, type Periode } from '../../shared/domain/periode.js';
import { akhirBulan, akhirTahun, awalBulan, awalMinggu, awalTahun, tambahHari } from '../../shared/domain/tanggal.js';
import type { Beranda, Cabang, HasilPerMenu, Rekap } from '../../shared/kontrak/jawaban.js';
import type { KueriRekap } from '../../shared/kontrak/kueri.js';
import { bacaSerentak, type Database } from '../db/koneksi.js';
import { daftarMenu } from '../repositori/master.js';
import { angkaPerTanggal, batasCatatan, jumlahPerMenu, type Rentang } from '../repositori/rekap.js';
import { GalatLayanan } from './galat.js';

const HARI_TERBANYAK = 366 * 10;

export function buatRekap(db: Database, cabang: Cabang, kueri: KueriRekap, hariIni: string): Promise<Rekap> {
  return bacaSerentak(db, async (tx) => (await susunRekap(tx, cabang, kueri, hariIni)).rekap);
}

/** Harus dipanggil di dalam `bacaSerentak`. `harian` adalah ringkasan tiap tanggal yang dicatat. */
export async function susunRekap(
  tx: Database, cabang: Cabang, kueri: KueriRekap, hariIni: string,
): Promise<{ rekap: Rekap; harian: Map<string, Ringkasan> }> {
  const { kodeCabang } = cabang;
  const { periode } = kueri;
  let { dari, sampai } = kueri;
  if (!dari || !sampai) {
    const { pertama } = await batasCatatan(tx, kodeCabang);
    const bawaan = rentangBawaan(periode, hariIni, pertama ?? hariIni);
    dari ??= bawaan.dari;
    sampai ??= bawaan.sampai;
  }
  if (sampai < dari) throw new GalatLayanan(400, 'Tanggal akhir tidak boleh sebelum tanggal awal.');
  if (sampai > tambahHari(dari, HARI_TERBANYAK)) throw new GalatLayanan(400, 'Rentang rekap maksimal 10 tahun.');

  const rentang = { kodeCabang, dari, sampai };
  const harian = await ringkasanPerTanggal(tx, rentang);
  const rekap = {
    periode,
    dari,
    sampai,
    cabang,
    baris: rekapPeriode(periode, dari, sampai, harian),
    total: jumlahkan(harian.values()),
    perMenu: await hasilPerMenu(tx, rentang),
  };
  return { rekap, harian };
}

export async function buatBeranda(db: Database, cabang: Cabang, hariIni: string): Promise<Beranda> {
  const awalTujuhHari = tambahHari(hariIni, -6);
  // Awal minggu atau tujuh hari terakhir bisa jatuh di tahun lalu.
  const dari = [awalTahun(hariIni), awalMinggu(hariIni), awalTujuhHari].reduce((a, b) => (a < b ? a : b));
  const harian = await ringkasanPerTanggal(db, { kodeCabang: cabang.kodeCabang, dari, sampai: hariIni });
  const sejak = (awal: string) =>
    jumlahkan([...harian].filter(([tanggal]) => tanggal >= awal).map(([, ringkasan]) => ringkasan));

  return {
    cabang,
    tanggal: hariIni,
    hariIniDicatat: harian.has(hariIni),
    hariIni: sejak(hariIni),
    mingguIni: sejak(awalMinggu(hariIni)),
    bulanIni: sejak(awalBulan(hariIni)),
    tahunIni: sejak(awalTahun(hariIni)),
    tujuhHari: Array.from({ length: 7 }, (_, i) => {
      const tanggal = tambahHari(awalTujuhHari, i);
      return {
        label: labelPeriode('harian', tanggal), mulai: tanggal, akhir: tanggal,
        ringkasan: harian.get(tanggal) ?? jumlahkan([]),
      };
    }),
  };
}

export async function ringkasanPerTanggal(db: Database, rentang: Rentang): Promise<Map<string, Ringkasan>> {
  const baris = await angkaPerTanggal(db, rentang);
  return new Map(baris.map(({ tanggal, ...angka }) => [tanggal, ringkasanHari(angka)]));
}

/** Semua menu ikut tampil. Harganya harga saat ini, sedangkan omzet dan setoran memakai harga saat dicatat. */
export async function hasilPerMenu(db: Database, rentang: Rentang): Promise<HasilPerMenu[]> {
  const jumlah = await jumlahPerMenu(db, rentang);
  return (await daftarMenu(db)).map(({ kodeMenu, namaMenu, gambar, hargaJual, hargaBeli, untungPerPorsi }) => {
    const angka = jumlah.get(kodeMenu) ?? { bawa: 0, laku: 0, sisa: 0, omzet: 0, setor: 0 };
    return {
      kodeMenu, namaMenu, gambar, hargaJual, hargaBeli, untungPerPorsi, ...angka, untung: angka.omzet - angka.setor,
    };
  });
}

function rentangBawaan(periode: Periode, hariIni: string, pertama: string) {
  switch (periode) {
    case 'harian':
    case 'mingguan':
      return { dari: awalBulan(hariIni), sampai: akhirBulan(hariIni) };
    case 'bulanan':
      return { dari: awalTahun(hariIni), sampai: akhirTahun(hariIni) };
    case 'tahunan':
      return { dari: awalTahun(pertama), sampai: akhirTahun(hariIni) };
  }
}

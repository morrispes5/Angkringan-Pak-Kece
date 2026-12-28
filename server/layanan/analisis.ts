// Analisis untung per tahun (12 bulan) dan per bulan (tanggal 1 sampai akhir bulan).
import { jumlahkan } from '../../shared/domain/hitung.js';
import { bagiBulat, persen } from '../../shared/domain/pembulatan.js';
import { labelPeriode, pecahPeriode, statusHari } from '../../shared/domain/periode.js';
import { akhirBulan, awalBulan, namaHari, tambahHari } from '../../shared/domain/tanggal.js';
import type {
  AnalisisBulan, AnalisisTahun, Cabang, HariAnalisis, HasilPerMenu, StatistikMenu,
} from '../../shared/kontrak/jawaban.js';
import { bacaSerentak, type Database } from '../db/koneksi.js';
import {
  batasCatatan, lakuPerTanggal, rincianPengeluaran, tahunTercatat, type Rentang,
} from '../repositori/rekap.js';
import { hasilPerMenu, ringkasanPerTanggal } from './rekap.js';

const NAMA_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function analisisTahun(db: Database, cabang: Cabang, tahun: number, hariIni: string): Promise<AnalisisTahun> {
  const { kodeCabang } = cabang;
  const setahun: Rentang = { kodeCabang, dari: `${tahun}-01-01`, sampai: `${tahun}-12-31` };
  return bacaSerentak(db, async (tx) => {
    const batas = await batasCatatan(tx, kodeCabang);
    const harian = await ringkasanPerTanggal(tx, setahun);
    const perMenu = await hasilPerMenu(tx, setahun);
    const laku = await lakuPerTanggal(tx, setahun);

    const bulan = pecahPeriode('bulanan', setahun.dari, setahun.sampai).map(({ label, mulai, akhir }) => {
      const tanggal = pecahPeriode('harian', mulai, akhir).map((h) => h.mulai);
      const ringkasan = jumlahkan(tanggal.flatMap((t) => harian.get(t) ?? []));
      const hariJualan = ringkasan.hariDicatat;
      const lakuBulan = laku.filter((l) => l.tanggal >= mulai && l.tanggal <= akhir);
      return {
        bulan: mulai.slice(0, 7),
        label,
        ringkasan,
        hariJualan,
        hariLibur: tanggal.filter((t) => statusHari(t, harian.has(t), batas.pertama, batas.terakhir) === 'LIBUR').length,
        rataRataUntung: bagiBulat(ringkasan.untungBersih, hariJualan),
        menuTerlaris: hariJualan > 0 ? menuTerlaris(perMenu, lakuBulan) : null,
        nanti: mulai > hariIni,
      };
    });

    const tahunIni = Number(hariIni.slice(0, 4));
    const tercatat = await tahunTercatat(tx, kodeCabang);
    return {
      tahun,
      cabang,
      tahunTersedia: tercatat.includes(tahunIni) ? tercatat : [tahunIni, ...tercatat],
      bulan,
      total: jumlahkan(harian.values()),
      hariLibur: bulan.reduce((total, b) => total + b.hariLibur, 0),
      perMenu: statistikMenu(perMenu, harian.size),
    };
  });
}

/** `bulan` berbentuk "2026-11". */
export function analisisBulan(db: Database, cabang: Cabang, bulan: string): Promise<AnalisisBulan> {
  return bacaSerentak(db, (tx) => susunAnalisisBulan(tx, cabang, bulan));
}

/** Harus dipanggil di dalam `bacaSerentak`. */
export async function susunAnalisisBulan(tx: Database, cabang: Cabang, bulan: string): Promise<AnalisisBulan> {
  const { kodeCabang } = cabang;
  const dari = `${bulan}-01`;
  const sampai = akhirBulan(dari);
  const sebulan: Rentang = { kodeCabang, dari, sampai };
  const akhirLalu = tambahHari(dari, -1);
  const batas = await batasCatatan(tx, kodeCabang);
  const harian = await ringkasanPerTanggal(tx, sebulan);
  const bulanLalu = await ringkasanPerTanggal(tx, { kodeCabang, dari: awalBulan(akhirLalu), sampai: akhirLalu });
  const perMenu = await hasilPerMenu(tx, sebulan);
  const menu = perMenu.map(({ kodeMenu, namaMenu, gambar }) => ({ kodeMenu, namaMenu, gambar }));
  const laku = new Map((await lakuPerTanggal(tx, sebulan)).map((l) => [`${l.tanggal} ${l.kodeMenu}`, l.laku]));

  const hari: HariAnalisis[] = pecahPeriode('harian', dari, sampai).map(({ label, mulai: tanggal }) => ({
    tanggal,
    tanggalKe: Number(tanggal.slice(8)),
    hari: namaHari(tanggal),
    label,
    status: statusHari(tanggal, harian.has(tanggal), batas.pertama, batas.terakhir),
    laku: menu.map((m) => laku.get(`${tanggal} ${m.kodeMenu}`) ?? 0),
    ringkasan: harian.get(tanggal) ?? jumlahkan([]),
  }));
  const jualan = hari.filter((h) => h.status === 'JUALAN');
  const total = jumlahkan(harian.values());

  return {
    bulan,
    label: labelPeriode('bulanan', dari),
    cabang,
    dari,
    sampai,
    menu,
    hari,
    total,
    hariJualan: jualan.length,
    hariLibur: hari.filter((h) => h.status === 'LIBUR').length,
    rataRataUntung: bagiBulat(total.untungBersih, jualan.length),
    hariTerbaik: ujung(jualan, (a, b) => a > b),
    hariTerendah: ujung(jualan, (a, b) => a < b),
    polaHari: NAMA_HARI.map((nama) => {
      const jumlah = jumlahkan(jualan.filter((h) => h.hari === nama).map((h) => h.ringkasan));
      return {
        hari: nama,
        jumlahHari: jumlah.hariDicatat,
        rataRataUntung: bagiBulat(jumlah.untungBersih, jumlah.hariDicatat),
        rataRataLaku: bagiBulat(jumlah.laku, jumlah.hariDicatat),
      };
    }),
    perMenu: statistikMenu(perMenu, jualan.length),
    bulanLalu: jumlahkan(bulanLalu.values()),
    rincianPengeluaran: await rincianPengeluaran(tx, sebulan),
  };
}

/** Dari menu yang paling laku. Bila sama banyak, urutannya mengikuti daftar menu. */
function statistikMenu(items: HasilPerMenu[], hariJualan: number): StatistikMenu[] {
  const totalLaku = items.reduce((total, m) => total + m.laku, 0);
  return items.map(({ kodeMenu, namaMenu, gambar, bawa, laku, sisa, untung }) => ({
    kodeMenu, namaMenu, gambar, bawa, laku, sisa,
    persenLaku: persen(laku, totalLaku),
    persenTerjual: persen(laku, bawa),
    untung,
    rataRataLaku: bagiBulat(laku, hariJualan),
  })).sort((a, b) => b.laku - a.laku);
}

function menuTerlaris(items: HasilPerMenu[], laku: { kodeMenu: string; laku: number }[]): string | null {
  const jumlah = new Map<string, number>();
  for (const l of laku) jumlah.set(l.kodeMenu, (jumlah.get(l.kodeMenu) ?? 0) + l.laku);
  const banyak = (m: HasilPerMenu) => jumlah.get(m.kodeMenu) ?? 0;
  return [...items].sort((a, b) => banyak(b) - banyak(a))[0]?.namaMenu ?? null;
}

/** Hari dengan untung bersih paling ujung. Bila sama, diambil tanggal yang lebih awal. */
function ujung(hari: HariAnalisis[], lebih: (a: number, b: number) => boolean): HariAnalisis | null {
  return hari.reduce<HariAnalisis | null>(
    (pilihan, h) => (!pilihan || lebih(h.ringkasan.untungBersih, pilihan.ringkasan.untungBersih) ? h : pilihan),
    null,
  );
}

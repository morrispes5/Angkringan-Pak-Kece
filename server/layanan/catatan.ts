// Membaca, menyimpan, dan menghapus catatan satu hari (PRD bagian 6, "Menyimpan catatan").
import { hitungMenu, jumlahkan, jumlahMenu, ringkasanHari } from '../../shared/domain/hitung.js';
import type { IsianCatatan } from '../../shared/kontrak/catatan.js';
import type { Cabang, CatatanHarian, Menu } from '../../shared/kontrak/jawaban.js';
import { bacaSerentak, type Database } from '../db/koneksi.js';
import {
  bacaCatatan, hapusCatatan, kunciCatatan, tulisCatatan,
  type CatatanBaru, type CatatanTersimpan, type PengeluaranTercatat,
} from '../repositori/catatan.js';
import { daftarMenu } from '../repositori/master.js';
import { GalatLayanan } from './galat.js';

const PESAN_BENTROK = 'Catatan ini sudah diubah dari perangkat lain. Muat ulang untuk melihat isi terbarunya.';

export function ambilCatatan(db: Database, cabang: Cabang, tanggal: string): Promise<CatatanHarian> {
  return bacaSerentak(db, async (tx) =>
    susun(cabang, tanggal, await bacaCatatan(tx, cabang.kodeCabang, tanggal), await daftarMenu(tx)));
}

/**
 * Menyimpan catatan baru atau koreksi. Semuanya tersimpan atau semuanya batal.
 * `isian` sudah lolos `skemaCatatan`, jadi yang diperiksa di sini hanya hal yang memerlukan database.
 */
export function simpanCatatan(
  db: Database, cabang: Cabang, isian: IsianCatatan, username: string,
): Promise<CatatanHarian> {
  const { kodeCabang } = cabang;
  const { tanggal } = isian;
  return db.transaction(async (tx) => {
    await kunciCatatan(tx, kodeCabang, tanggal);
    const lama = await bacaCatatan(tx, kodeCabang, tanggal);
    const daftar = await daftarMenu(tx);
    const baru = susunBaru(cabang, isian, username, lama, daftar);

    if (!samaWaktu(lama?.diubahPada ?? null, isian.diubahPada)) {
      // Isi yang sama berarti kiriman ulang setelah jaringan putus. Simpanan pertama sebenarnya sudah masuk.
      if (lama && isiSama(lama, baru)) return susun(cabang, tanggal, lama, daftar);
      throw new GalatLayanan(409, PESAN_BENTROK);
    }

    if (lama) await hapusCatatan(tx, kodeCabang, tanggal);
    await tulisCatatan(tx, [baru]);
    return susun(cabang, tanggal, await bacaCatatan(tx, kodeCabang, tanggal), daftar);
  });
}

export async function hapusCatatanHari(db: Database, cabang: Cabang, tanggal: string): Promise<void> {
  await db.transaction(async (tx) => {
    await kunciCatatan(tx, cabang.kodeCabang, tanggal);
    if (!await hapusCatatan(tx, cabang.kodeCabang, tanggal)) {
      throw new GalatLayanan(404, 'Belum ada catatan di tanggal itu.');
    }
  });
}

/** Menu yang sudah ada di catatan memakai harga lamanya. Menu yang baru ditambahkan memakai harga saat ini. */
function susunBaru(
  cabang: Cabang, isian: IsianCatatan, username: string, lama: CatatanTersimpan | null, daftar: Menu[],
): CatatanBaru {
  const hargaLama = new Map(lama?.menu.map((m) => [m.kodeMenu, m]));
  const hargaSekarang = new Map(daftar.map((m) => [m.kodeMenu, m]));
  const menu = isian.items.map(({ kodeMenu, bawa, sisa }) => {
    const harga = hargaLama.get(kodeMenu) ?? hargaSekarang.get(kodeMenu);
    if (!harga) throw new GalatLayanan(404, `Menu '${kodeMenu}' tidak ditemukan.`);
    return { kodeMenu, bawa, sisa, hargaJual: harga.hargaJual, hargaBeli: harga.hargaBeli };
  });

  const pengeluaran: PengeluaranTercatat[] = isian.pengeluaranLain.map((p) => ({ kategori: 'LAINNYA', ...p }));
  if (isian.upahHarian > 0) {
    pengeluaran.unshift({ kategori: 'UPAH', keterangan: 'Upah harian', nominal: isian.upahHarian });
  }
  return {
    kodeCabang: cabang.kodeCabang,
    tanggal: isian.tanggal,
    username,
    uangQris: isian.uangQris,
    uangTunai: isian.uangTunai,
    menu: menu.filter((m) => m.bawa > 0),
    pengeluaran,
  };
}

function susun(cabang: Cabang, tanggal: string, catatan: CatatanTersimpan | null, daftar: Menu[]): CatatanHarian {
  const tercatat = new Map(catatan?.menu.map((m) => [m.kodeMenu, m]));
  // Semua menu ditampilkan. Yang tidak dibawa bernilai 0 dengan harga saat ini.
  const items = daftar.map((m) => {
    const { bawa, sisa, hargaJual, hargaBeli } = tercatat.get(m.kodeMenu) ?? { ...m, bawa: 0, sisa: 0 };
    return {
      kodeMenu: m.kodeMenu, namaMenu: m.namaMenu, gambar: m.gambar, hargaJual, hargaBeli, bawa, sisa,
      ...hitungMenu({ bawa, sisa, hargaJual, hargaBeli }),
    };
  });
  const { upah, lain } = pisahkanBiaya(catatan?.pengeluaran ?? []);
  const uangQris = catatan?.uangQris ?? null;
  const uangTunai = catatan?.uangTunai ?? null;
  return {
    tanggal,
    kodeCabang: cabang.kodeCabang,
    sudahDicatat: catatan !== null,
    dicatatOleh: catatan?.username ?? null,
    diubahPada: catatan?.diubahPada ?? null,
    items,
    uangQris,
    uangTunai,
    upahHarian: catatan ? upah : cabang.upahHarian,
    pengeluaranLain: lain.map(({ keterangan, nominal }) => ({ keterangan, nominal })),
    ringkasan: catatan
      ? ringkasanHari({ ...jumlahMenu(items), upah, pengeluaranLain: jumlahNominal(lain), uangQris, uangTunai })
      : jumlahkan([]),
  };
}

function isiSama(a: CatatanBaru, b: CatatanBaru): boolean {
  return kunciIsi(a) === kunciIsi(b);
}

/** Yang dibandingkan hanya isian pengguna. Pencatat dan keterangan upah tidak ikut. */
function kunciIsi({ uangQris, uangTunai, menu, pengeluaran }: CatatanBaru): string {
  const { upah, lain } = pisahkanBiaya(pengeluaran);
  return JSON.stringify([
    uangQris,
    uangTunai,
    upah,
    lain.map((p) => [p.keterangan, p.nominal]),
    menu.map((m) => [m.kodeMenu, m.bawa, m.sisa]).sort(([a], [b]) => (String(a) < String(b) ? -1 : 1)),
  ]);
}

function pisahkanBiaya(pengeluaran: PengeluaranTercatat[]) {
  return {
    upah: jumlahNominal(pengeluaran.filter((p) => p.kategori === 'UPAH')),
    lain: pengeluaran.filter((p) => p.kategori === 'LAINNYA'),
  };
}

const jumlahNominal = (daftar: { nominal: number }[]) => daftar.reduce((total, p) => total + p.nominal, 0);

function samaWaktu(a: string | null, b: string | null): boolean {
  if (a === null || b === null) return a === b;
  return Date.parse(a) === Date.parse(b);
}

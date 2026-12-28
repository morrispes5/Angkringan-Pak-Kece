// Isi formulir Catat Harian sebagai teks yang diketik, dan perubahannya menjadi hitungan serta kiriman ke server.
// Tidak memakai React supaya bisa diuji sendiri. Rumusnya sama dengan yang dipakai server.
import { hitungMenu, jumlahMenu, ringkasanHari, type IsiMenu, type Ringkasan } from '../../../shared/domain/hitung';
import type { KirimanCatatan } from '../../../shared/kontrak/catatan';
import type { CatatanHarian, HasilPerMenu } from '../../../shared/kontrak/jawaban';

export interface IsiPorsi {
  bawa: string;
  sisa: string;
}

export interface IsiBiaya {
  id: number;
  nominal: string;
  keterangan: string;
}

export interface IsiFormulir {
  porsi: Record<string, IsiPorsi>;
  upah: string;
  /** Selalu punya minimal satu baris, walau kosong. */
  biaya: IsiBiaya[];
  qris: string;
  tunai: string;
}

/**
 * kosong: tidak dibawa. belum: dibawa tetapi sisanya belum diisi. lebih: sisa melebihi bawa. siap: bisa dihitung.
 */
export type KeadaanMenu = 'kosong' | 'belum' | 'lebih' | 'siap';

export interface HitunganMenu {
  keadaan: KeadaanMenu;
  laku: number;
  untung: number;
}

export interface Hitungan {
  menu: Record<string, HitunganMenu>;
  ringkasan: Ringkasan;
  /** Tidak ada yang dibawa. Penjaga juga libur, jadi upah dan pengeluaran tidak dihitung. */
  libur: boolean;
  adaLebih: boolean;
  adaBelum: boolean;
}

/** Pesan salah per kolom. Kuncinya nama kolom, ditambah kode menu atau nomor baris, misalnya "sisa:MN-001". */
export type Kesalahan = Record<string, string>;

export const PESAN_SISA_KOSONG = 'Isi sisa. Ketik 0 bila habis.';

const PORSI_KOSONG: IsiPorsi = { bawa: '', sisa: '' };

/** Kotak angka hanya menerima angka. "Rp50.000" yang ditempel menjadi "50000". */
export function hanyaAngka(teks: string, terpanjang: number): string {
  return teks.replace(/\D/g, '').slice(0, terpanjang);
}

const keAngka = (teks: string) => Number(teks || 0);
const angkaAtauNull = (teks: string) => (teks === '' ? null : Number(teks));
const teksUang = (nilai: number | null) => (nilai === null ? '' : String(nilai));

export function isiAwal(catatan: CatatanHarian): IsiFormulir {
  // Pada tanggal yang belum dicatat kotaknya kosong, bukan 0.
  const { sudahDicatat } = catatan;
  return {
    porsi: Object.fromEntries(catatan.items.map(({ kodeMenu, bawa, sisa }) => [
      kodeMenu, sudahDicatat ? { bawa: String(bawa), sisa: String(sisa) } : PORSI_KOSONG,
    ])),
    upah: String(catatan.upahHarian),
    biaya: catatan.pengeluaranLain.length > 0
      ? catatan.pengeluaranLain.map(({ nominal, keterangan }, id) => ({ id, nominal: String(nominal), keterangan }))
      : [{ id: 0, nominal: '', keterangan: '' }],
    qris: teksUang(catatan.uangQris),
    tunai: teksUang(catatan.uangTunai),
  };
}

export function hitungFormulir(items: HasilPerMenu[], isi: IsiFormulir): Hitungan {
  const menu: Hitungan['menu'] = {};
  const siap: IsiMenu[] = [];
  let bawaSemua = 0;
  for (const { kodeMenu, hargaJual, hargaBeli } of items) {
    const porsi = isi.porsi[kodeMenu] ?? PORSI_KOSONG;
    const [bawa, sisa] = [keAngka(porsi.bawa), keAngka(porsi.sisa)];
    bawaSemua += bawa;
    if (sisa > bawa) {
      menu[kodeMenu] = { keadaan: 'lebih', laku: 0, untung: 0 };
    } else if (bawa === 0) {
      menu[kodeMenu] = { keadaan: 'kosong', laku: 0, untung: 0 };
    } else if (porsi.sisa === '') {
      menu[kodeMenu] = { keadaan: 'belum', laku: 0, untung: 0 };
    } else {
      const dihitung = { bawa, sisa, hargaJual, hargaBeli };
      siap.push(dihitung);
      const { laku, untung } = hitungMenu(dihitung);
      menu[kodeMenu] = { keadaan: 'siap', laku, untung };
    }
  }
  const libur = bawaSemua === 0;
  const keadaan = Object.values(menu).map((m) => m.keadaan);
  return {
    menu,
    libur,
    adaLebih: keadaan.includes('lebih'),
    adaBelum: keadaan.includes('belum'),
    ringkasan: ringkasanHari({
      ...jumlahMenu(siap),
      bawa: bawaSemua,
      upah: libur ? 0 : keAngka(isi.upah),
      pengeluaranLain: libur ? 0 : isi.biaya.reduce((total, b) => total + keAngka(b.nominal), 0),
      uangQris: angkaAtauNull(isi.qris),
      uangTunai: angkaAtauNull(isi.tunai),
    }),
  };
}

const barisTerisi = ({ nominal, keterangan }: IsiBiaya) => nominal !== '' || keterangan.trim() !== '';

/** Yang perlu dilengkapi sebelum dikirim. Pemeriksaan resminya tetap di server. */
export function periksaIsian({ menu }: Hitungan, isi: IsiFormulir): Kesalahan {
  const kesalahan: Kesalahan = {};
  for (const [kode, { keadaan }] of Object.entries(menu)) {
    if (keadaan === 'belum') kesalahan[`sisa:${kode}`] = PESAN_SISA_KOSONG;
  }
  for (const baris of isi.biaya) {
    if (!barisTerisi(baris)) continue;
    if (keAngka(baris.nominal) === 0) kesalahan[`nominal:${baris.id}`] = 'Nominal wajib diisi';
    if (baris.keterangan.trim() === '') kesalahan[`keterangan:${baris.id}`] = 'Tulis untuk apa';
  }
  return kesalahan;
}

export function susunKiriman(catatan: CatatanHarian, isi: IsiFormulir) {
  const dibawa = catatan.items.map((m) => m.kodeMenu).filter((kode) => keAngka(isi.porsi[kode]?.bawa ?? '') > 0);
  const biaya = isi.biaya.filter(barisTerisi);
  const kiriman: KirimanCatatan = {
    tanggal: catatan.tanggal,
    diubahPada: catatan.diubahPada,
    items: dibawa.map((kodeMenu) => {
      const { bawa, sisa } = isi.porsi[kodeMenu] ?? PORSI_KOSONG;
      return { kodeMenu, bawa: keAngka(bawa), sisa: angkaAtauNull(sisa) };
    }),
    upahHarian: keAngka(isi.upah),
    pengeluaranLain: biaya.map((b) => ({ keterangan: b.keterangan.trim(), nominal: keAngka(b.nominal) })),
    uangQris: angkaAtauNull(isi.qris),
    uangTunai: angkaAtauNull(isi.tunai),
  };
  return {
    kiriman,
    /** Mengubah nama kolom dari server, misalnya "items[0].sisa", menjadi nama kolom di formulir. */
    kolomFormulir(kesalahan: Record<string, string>): Kesalahan {
      return Object.fromEntries(Object.entries(kesalahan).map(([kolom, pesan]) => {
        const [, daftar, urutan, nama] = /^(\w+)\[(\d+)\]\.(\w+)$/.exec(kolom) ?? [];
        const pemilik = daftar === 'items' ? dibawa[Number(urutan)] : biaya[Number(urutan)]?.id;
        return [nama ? `${nama}:${pemilik}` : kolom, pesan];
      }));
    },
  };
}

/** Apakah isinya berbeda dari yang tersimpan. Mengetik lalu mengembalikannya tidak dianggap berubah. */
export function berubah(awal: IsiFormulir, isi: IsiFormulir): boolean {
  const ringkas = ({ porsi, upah, biaya, qris, tunai }: IsiFormulir) => JSON.stringify([
    // Menu yang tidak dibawa sama saja artinya, ditulis 0 maupun dikosongkan.
    Object.entries(porsi).map(([kode, { bawa, sisa }]) => [kode, keAngka(bawa), keAngka(bawa) > 0 ? sisa : keAngka(sisa)]),
    keAngka(upah), qris, tunai,
    biaya.filter(barisTerisi).map((b) => [b.nominal, b.keterangan]),
  ]);
  return ringkas(awal) !== ringkas(isi);
}

/**
 * Mengganti satu kotak. Pada catatan yang sudah tersimpan, menu yang tidak dibawa tampil dengan sisa 0.
 * Angka itu bukan isian pengguna, jadi dikosongkan saat menunya mulai dibawa supaya sisanya tetap ditanyakan.
 */
export function ubahPorsi(
  awal: IsiFormulir, isi: IsiFormulir, kode: string, kolom: keyof IsiPorsi, nilai: string,
): IsiFormulir {
  const lama = isi.porsi[kode] ?? PORSI_KOSONG;
  const baru = { ...lama, [kolom]: nilai };
  const mulaiDibawa = kolom === 'bawa' && keAngka(lama.bawa) === 0 && keAngka(nilai) > 0;
  if (mulaiDibawa && lama.sisa === '0' && awal.porsi[kode]?.sisa === '0') baru.sisa = '';
  return { ...isi, porsi: { ...isi.porsi, [kode]: baru } };
}

/** Tombol tambah dan kurang. Bawa 0 menjadi kosong, sedangkan sisa 0 tetap ditulis karena artinya habis. */
export function geserPorsi(kolom: keyof IsiPorsi, teks: string, langkah: number): string {
  const hasil = Math.max(0, keAngka(teks) + langkah);
  return hasil === 0 && kolom === 'bawa' ? '' : String(hasil);
}

// Semua rumus uang ada di berkas ini (PRD bagian 6). Browser memakainya untuk pratinjau, server untuk angka resmi.
// Uang selalu bilangan bulat rupiah. Harga beli adalah harga setor ke pusat.

export interface IsiMenu {
  bawa: number;
  sisa: number;
  hargaJual: number;
  hargaBeli: number;
}

export interface HasilMenu {
  laku: number;
  untungPerPorsi: number;
  omzet: number;
  setor: number;
  untung: number;
}

export interface JumlahMenu {
  bawa: number;
  laku: number;
  sisa: number;
  omzet: number;
  setor: number;
}

export interface AngkaHari extends JumlahMenu {
  upah: number;
  /** Jumlah semua baris pengeluaran lain pada hari itu. */
  pengeluaranLain: number;
  /** null berarti belum diperiksa, berbeda dari 0. */
  uangQris: number | null;
  uangTunai: number | null;
}

/** Angka satu hari, satu minggu, satu bulan, atau satu tahun. */
export interface Ringkasan extends AngkaHari {
  hariDicatat: number;
  untungBarang: number;
  pengeluaran: number;
  untungBersih: number;
  uangMasuk: number;
  /** Hanya dari hari yang QRIS dan tunainya terisi. null bila belum ada hari seperti itu. */
  selisihKas: number | null;
  hariBelumDiperiksa: number;
}

export type StatusKas = 'BELUM' | 'PAS' | 'KURANG' | 'LEBIH';

export function hitungMenu({ bawa, sisa, hargaJual, hargaBeli }: IsiMenu): HasilMenu {
  if (sisa > bawa) throw new RangeError('Sisa tidak boleh lebih dari bawa.');
  const laku = bawa - sisa;
  const omzet = laku * hargaJual;
  const setor = laku * hargaBeli;
  return { laku, untungPerPorsi: hargaJual - hargaBeli, omzet, setor, untung: omzet - setor };
}

export function jumlahMenu(menu: Iterable<IsiMenu>): JumlahMenu {
  const total: JumlahMenu = { bawa: 0, laku: 0, sisa: 0, omzet: 0, setor: 0 };
  for (const isi of menu) {
    const hasil = hitungMenu(isi);
    total.bawa += isi.bawa;
    total.sisa += isi.sisa;
    total.laku += hasil.laku;
    total.omzet += hasil.omzet;
    total.setor += hasil.setor;
  }
  return total;
}

export function ringkasanHari(hari: AngkaHari): Ringkasan {
  const { omzet, setor, upah, pengeluaranLain, uangQris, uangTunai } = hari;
  const untungBarang = omzet - setor;
  const pengeluaran = upah + pengeluaranLain;
  const uangMasuk = (uangQris ?? 0) + (uangTunai ?? 0);
  const sudahDiperiksa = uangQris !== null && uangTunai !== null;
  return {
    hariDicatat: 1,
    bawa: hari.bawa,
    laku: hari.laku,
    sisa: hari.sisa,
    omzet,
    setor,
    untungBarang,
    upah,
    pengeluaranLain,
    pengeluaran,
    // QRIS dan tunai sengaja tidak ikut di sini. Uang masuk hanya untuk mencocokkan kas.
    untungBersih: untungBarang - pengeluaran,
    uangQris,
    uangTunai,
    uangMasuk,
    selisihKas: sudahDiperiksa ? uangMasuk - omzet : null,
    hariBelumDiperiksa: sudahDiperiksa ? 0 : 1,
  };
}

/** Menjumlahkan banyak hari. Daftar kosong menghasilkan ringkasan bernilai nol. */
export function jumlahkan(daftar: Iterable<Ringkasan>): Ringkasan {
  const total: Ringkasan = {
    hariDicatat: 0,
    bawa: 0,
    laku: 0,
    sisa: 0,
    omzet: 0,
    setor: 0,
    untungBarang: 0,
    upah: 0,
    pengeluaranLain: 0,
    pengeluaran: 0,
    untungBersih: 0,
    uangQris: null,
    uangTunai: null,
    uangMasuk: 0,
    selisihKas: null,
    hariBelumDiperiksa: 0,
  };
  for (const r of daftar) {
    total.hariDicatat += r.hariDicatat;
    total.bawa += r.bawa;
    total.laku += r.laku;
    total.sisa += r.sisa;
    total.omzet += r.omzet;
    total.setor += r.setor;
    total.untungBarang += r.untungBarang;
    total.upah += r.upah;
    total.pengeluaranLain += r.pengeluaranLain;
    total.pengeluaran += r.pengeluaran;
    total.untungBersih += r.untungBersih;
    total.uangQris = tambahYangTerisi(total.uangQris, r.uangQris);
    total.uangTunai = tambahYangTerisi(total.uangTunai, r.uangTunai);
    total.uangMasuk += r.uangMasuk;
    total.selisihKas = tambahYangTerisi(total.selisihKas, r.selisihKas);
    total.hariBelumDiperiksa += r.hariBelumDiperiksa;
  }
  return total;
}

export function statusKas(selisihKas: number | null): StatusKas {
  if (selisihKas === null) return 'BELUM';
  if (selisihKas === 0) return 'PAS';
  return selisihKas < 0 ? 'KURANG' : 'LEBIH';
}

/** Tetap null selama belum ada satu pun nilai yang terisi. */
function tambahYangTerisi(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  return b === null ? a : a + b;
}

import { describe, expect, it } from 'vitest';
import {
  berubah, geserPorsi, hanyaAngka, hitungFormulir, isiAwal, periksaIsian, PESAN_SISA_KOSONG, susunKiriman, ubahPorsi,
  type IsiFormulir,
} from '../../src/halaman/catat/isian-catatan';
import { jumlahkan } from '../../shared/domain/hitung';
import { skemaCatatan } from '../../shared/kontrak/catatan';
import type { CatatanHarian } from '../../shared/kontrak/jawaban';

const menu = (kodeMenu: string, hargaJual: number, hargaBeli: number, bawa = 0, sisa = 0) => ({
  kodeMenu, namaMenu: kodeMenu, gambar: 'sate', hargaJual, hargaBeli, untungPerPorsi: hargaJual - hargaBeli,
  bawa, sisa, laku: bawa - sisa, omzet: 0, setor: 0, untung: 0,
});

const BARU: CatatanHarian = {
  tanggal: '2026-12-29', kodeCabang: 'ARP', sudahDicatat: false, dicatatOleh: null, diubahPada: null,
  items: [menu('NASI', 5000, 3500), menu('SATE', 3000, 2000), menu('ES', 3000, 1000)],
  uangQris: null, uangTunai: null, upahHarian: 25_000, pengeluaranLain: [], ringkasan: jumlahkan([]),
};
const TERSIMPAN: CatatanHarian = {
  ...BARU, sudahDicatat: true, diubahPada: '2026-12-29T10:00:00.000Z',
  items: [menu('NASI', 5000, 3500, 25, 5), menu('SATE', 3000, 2000, 40, 10), menu('ES', 3000, 1000)],
  uangTunai: 120_000, uangQris: 0, pengeluaranLain: [{ keterangan: 'Arang', nominal: 7000 }],
};

/** Contoh PRD bagian 6 yang diketik di formulir baru. */
const CONTOH: IsiFormulir = {
  ...isiAwal(BARU),
  porsi: { NASI: { bawa: '25', sisa: '5' }, SATE: { bawa: '40', sisa: '10' }, ES: { bawa: '', sisa: '' } },
  biaya: [{ id: 0, nominal: '7000', keterangan: 'Arang' }],
  tunai: '120000',
  qris: '68000',
};
const denganSate = (bawa: string, sisa: string): IsiFormulir => ({ ...CONTOH, porsi: { ...CONTOH.porsi, SATE: { bawa, sisa } } });

describe('isi awal', () => {
  it('tanggal baru: kotak kosong, upah dari cabang, uang kosong', () => {
    expect(isiAwal(BARU)).toEqual({
      porsi: { NASI: { bawa: '', sisa: '' }, SATE: { bawa: '', sisa: '' }, ES: { bawa: '', sisa: '' } },
      upah: '25000', biaya: [{ id: 0, nominal: '', keterangan: '' }], qris: '', tunai: '',
    });
  });

  it('catatan tersimpan: QRIS 0 tetap 0, bukan kosong', () => {
    expect(isiAwal(TERSIMPAN)).toMatchObject({
      porsi: { SATE: { bawa: '40', sisa: '10' }, ES: { bawa: '0', sisa: '0' } },
      qris: '0', tunai: '120000', biaya: [{ nominal: '7000', keterangan: 'Arang' }],
    });
  });
});

describe('hitungan', () => {
  it('sama dengan contoh PRD bagian 6', () => {
    const h = hitungFormulir(BARU.items, CONTOH);
    expect(h).toMatchObject({ libur: false, adaLebih: false, adaBelum: false });
    expect(h.ringkasan).toMatchObject({
      bawa: 65, laku: 50, sisa: 15, omzet: 190_000, setor: 130_000, untungBarang: 60_000, pengeluaran: 32_000,
      untungBersih: 28_000, selisihKas: -2000,
    });
    expect(h.menu.SATE).toEqual({ keadaan: 'siap', laku: 30, untung: 30_000 });
    expect(hitungFormulir(BARU.items, denganSate('40', '12')).ringkasan.untungBersih).toBe(26_000);
  });

  it('sisa yang belum diisi tidak dianggap habis terjual', () => {
    const h = hitungFormulir(BARU.items, denganSate('40', ''));
    expect(h.adaBelum).toBe(true);
    expect(h.menu.SATE).toEqual({ keadaan: 'belum', laku: 0, untung: 0 });
    expect(h.ringkasan).toMatchObject({ bawa: 65, laku: 20 });
    expect(periksaIsian(h, CONTOH)).toEqual({ 'sisa:SATE': PESAN_SISA_KOSONG });
    expect(hitungFormulir(BARU.items, denganSate('40', '0')).menu.SATE?.laku).toBe(40);
  });

  it('sisa lebih dari bawa tidak ikut dihitung', () => {
    const h = hitungFormulir(BARU.items, denganSate('40', '41'));
    expect(h.adaLebih).toBe(true);
    expect(h.ringkasan).toMatchObject({ bawa: 65, laku: 20, sisa: 5, untungBersih: -2000 });
    expect(hitungFormulir(BARU.items, denganSate('', '1')).menu.SATE?.keadaan).toBe('lebih');
  });

  it('tidak membawa apa-apa berarti libur, upah dan pengeluaran tidak dihitung', () => {
    const h = hitungFormulir(BARU.items, { ...isiAwal(BARU), biaya: CONTOH.biaya });
    expect(h.libur).toBe(true);
    expect(h.ringkasan).toMatchObject({ upah: 0, pengeluaran: 0, untungBersih: 0 });
  });

  it('QRIS kosong berbeda dari 0', () => {
    const tunai = { ...CONTOH, tunai: '190000' };
    expect(hitungFormulir(BARU.items, { ...tunai, qris: '' }).ringkasan.selisihKas).toBeNull();
    expect(hitungFormulir(BARU.items, { ...tunai, qris: '0' }).ringkasan.selisihKas).toBe(0);
  });
});

describe('kiriman', () => {
  it('lolos pemeriksaan server dan tidak memuat menu yang tidak dibawa', () => {
    const { kiriman } = susunKiriman(BARU, { ...CONTOH, qris: '', biaya: [...CONTOH.biaya, { id: 3, nominal: '', keterangan: ' ' }] });
    expect(kiriman).toEqual({
      tanggal: '2026-12-29', diubahPada: null, upahHarian: 25_000, uangTunai: 120_000, uangQris: null,
      items: [{ kodeMenu: 'NASI', bawa: 25, sisa: 5 }, { kodeMenu: 'SATE', bawa: 40, sisa: 10 }],
      pengeluaranLain: [{ keterangan: 'Arang', nominal: 7000 }],
    });
    expect(skemaCatatan('2026-12-29').safeParse(kiriman).success).toBe(true);
    expect(susunKiriman(TERSIMPAN, isiAwal(TERSIMPAN)).kiriman.diubahPada).toBe('2026-12-29T10:00:00.000Z');
  });

  it('nama kolom dari server kembali ke kotak yang benar', () => {
    const isi = {
      ...CONTOH,
      porsi: { ...CONTOH.porsi, NASI: { bawa: '', sisa: '' } },
      biaya: [{ id: 0, nominal: '', keterangan: '' }, { id: 4, nominal: '1', keterangan: 'x' }],
    };
    expect(susunKiriman(BARU, isi).kolomFormulir({
      'items[0].sisa': 'a', 'pengeluaranLain[0].nominal': 'b', uangQris: 'c', tanggal: 'd',
    })).toEqual({ 'sisa:SATE': 'a', 'nominal:4': 'b', uangQris: 'c', tanggal: 'd' });
  });

  it('pengeluaran yang ditulis tanpa nominal diminta dilengkapi', () => {
    const isi = { ...CONTOH, biaya: [{ id: 0, nominal: '', keterangan: 'Arang' }, { id: 1, nominal: '0', keterangan: '' }] };
    expect(periksaIsian(hitungFormulir(BARU.items, isi), isi))
      .toEqual({ 'nominal:0': 'Nominal wajib diisi', 'nominal:1': 'Nominal wajib diisi', 'keterangan:1': 'Tulis untuk apa' });
  });
});

describe('perubahan isian', () => {
  it('mengenali isian yang berbeda, dan mengabaikan yang dikembalikan', () => {
    const awal = isiAwal(TERSIMPAN);
    expect(berubah(awal, awal)).toBe(false);
    expect(berubah(awal, { ...awal, qris: '' })).toBe(true);
    expect(berubah(awal, ubahPorsi(awal, awal, 'SATE', 'sisa', '12'))).toBe(true);
    expect(berubah(awal, { ...awal, biaya: [...awal.biaya, { id: 9, nominal: '', keterangan: '' }] })).toBe(false);
    expect(berubah(awal, ubahPorsi(awal, awal, 'ES', 'bawa', ''))).toBe(false);
  });

  it('menu yang baru dibawa pada catatan lama tetap ditanya sisanya', () => {
    const awal = isiAwal(TERSIMPAN);
    const isi = ubahPorsi(awal, awal, 'ES', 'bawa', '1');
    expect(isi.porsi.ES).toEqual({ bawa: '1', sisa: '' });
    // Sisa 0 yang diketik sendiri tidak ikut dikosongkan.
    const habis = ubahPorsi(awal, ubahPorsi(awal, isi, 'ES', 'sisa', '0'), 'ES', 'bawa', '10');
    expect(habis.porsi.ES).toEqual({ bawa: '10', sisa: '0' });
    expect(ubahPorsi(awal, awal, 'SATE', 'bawa', '50').porsi.SATE).toEqual({ bawa: '50', sisa: '10' });
  });

  it('tombol tambah dan kurang', () => {
    expect([geserPorsi('bawa', '', 1), geserPorsi('bawa', '1', -1), geserPorsi('bawa', '', -1)]).toEqual(['1', '', '']);
    expect([geserPorsi('sisa', '1', -1), geserPorsi('sisa', '', -1), geserPorsi('sisa', '9', 1)]).toEqual(['0', '0', '10']);
  });

  it('kotak angka hanya menerima angka', () => {
    expect(['Rp50.000', '-5', '2,5', 'abc', '1234567'].map((t) => hanyaAngka(t, 6))).toEqual(['50000', '5', '25', '', '123456']);
  });
});

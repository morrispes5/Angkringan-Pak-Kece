import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { skemaAdmin, skemaMasuk, skemaUbahAdmin } from '../../shared/kontrak/akun';
import { skemaCatatan, type KirimanCatatan } from '../../shared/kontrak/catatan';
import { uraikanKesalahan } from '../../shared/kontrak/dasar';
import {
  skemaKueriBulan, skemaKueriHapus, skemaKueriHarian, skemaKueriRekap, skemaKueriTahun,
} from '../../shared/kontrak/kueri';
import {
  skemaCabang, skemaKategori, skemaMenu, skemaUbahCabang, skemaUbahMenu,
} from '../../shared/kontrak/master';

/** Isi jawaban API bila isian ditolak, atau null bila diterima. */
function tolak(skema: z.ZodType, isi: unknown) {
  const hasil = skema.safeParse(isi);
  return hasil.success ? null : uraikanKesalahan(hasil.error);
}

describe('catatan harian', () => {
  const skema = skemaCatatan('2026-12-29');
  const CONTOH: KirimanCatatan = {
    tanggal: '2026-12-29',
    diubahPada: null,
    items: [
      { kodeMenu: 'MN-002', bawa: 40, sisa: 10 },
      { kodeMenu: 'MN-001', bawa: 25, sisa: 5 },
    ],
    upahHarian: 25_000,
    pengeluaranLain: [{ keterangan: 'Arang', nominal: 7000 }],
    uangTunai: 120_000,
    uangQris: 68_000,
  };
  const denganItem = (...items: KirimanCatatan['items']) => ({ ...CONTOH, items });

  it('menerima contoh PRD tanpa mengubah isinya', () => {
    expect(skema.parse(CONTOH)).toEqual(CONTOH);
  });

  it('U-03: menandai sisa yang lebih dari bawa', () => {
    expect(tolak(skema, denganItem({ kodeMenu: 'MN-002', bawa: 40, sisa: 41 }))).toEqual({
      pesan: 'Sisa (41) tidak boleh lebih dari bawa (40).',
      kesalahan: { 'items[0].sisa': 'Sisa (41) tidak boleh lebih dari bawa (40).' },
    });
  });

  it('U-03: menandai tanggal besok', () => {
    expect(tolak(skema, { ...CONTOH, tanggal: '2026-12-30' })).toEqual({
      pesan: 'Tanggal tidak boleh lebih dari hari ini.',
      kesalahan: { tanggal: 'Tanggal tidak boleh lebih dari hari ini.' },
    });
  });

  it('sisa wajib diisi hanya bila bawa terisi', () => {
    const items = [{ kodeMenu: 'mn-001 ', bawa: 0, sisa: null }, { kodeMenu: 'MN-002', bawa: 5, sisa: 0 }];
    expect(skema.parse(denganItem(...items)).items[0]).toEqual({ kodeMenu: 'MN-001', bawa: 0, sisa: 0 });
    expect(tolak(skema, denganItem({ kodeMenu: 'MN-002', bawa: 5, sisa: null }))?.kesalahan)
      .toEqual({ 'items[0].sisa': 'Jumlah sisa wajib diisi' });
  });

  it('menolak menu ganda walau huruf kodenya berbeda', () => {
    const items = [{ kodeMenu: 'MN-002', bawa: 5, sisa: 0 }, { kodeMenu: 'mn-002', bawa: 1, sisa: 0 }];
    expect(tolak(skema, denganItem(...items))?.kesalahan)
      .toEqual({ 'items[1].kodeMenu': 'Menu MN-002 diisi dua kali.' });
  });

  it('meminta minimal satu menu yang dibawa', () => {
    expect(tolak(skema, denganItem({ kodeMenu: 'MN-002', bawa: 0, sisa: 0 }))?.pesan)
      .toBe('Isi jumlah bawa minimal untuk satu menu.');
    expect(tolak(skema, denganItem())?.kesalahan).toEqual({ items: 'Isi minimal satu menu' });
  });

  it('membedakan uang kosong dari 0 dan menolak kolom yang tidak dikirim', () => {
    expect(skema.parse({ ...CONTOH, uangQris: null, uangTunai: 0 })).toMatchObject({ uangQris: null, uangTunai: 0 });
    expect(tolak(skema, { ...CONTOH, uangQris: undefined })?.kesalahan).toEqual({ uangQris: 'Uang QRIS wajib diisi' });
  });

  it.each([
    [-1, 'Uang tunai tidak boleh negatif'],
    [1500.5, 'Format uang tunai tidak valid'],
    ['1500', 'Format uang tunai tidak valid'],
    [10_000_000_000, 'Format uang tunai tidak valid'],
  ])('menolak uang tunai %s', (uangTunai, pesan) => {
    expect(tolak(skema, { ...CONTOH, uangTunai })).toEqual({ pesan: 'Validasi gagal', kesalahan: { uangTunai: pesan } });
  });

  it('memeriksa tiap baris pengeluaran lain', () => {
    const pengeluaranLain = [{ keterangan: ' ', nominal: 5000 }, { keterangan: 'Parkir', nominal: 0 }];
    expect(tolak(skema, { ...CONTOH, pengeluaranLain })?.kesalahan)
      .toEqual({ 'pengeluaranLain[1].nominal': 'Nominal harus lebih dari 0' });
    expect(skema.parse({ ...CONTOH, pengeluaranLain: pengeluaranLain.slice(0, 1) }).pengeluaranLain)
      .toEqual([{ keterangan: 'Pengeluaran lain', nominal: 5000 }]);
  });
});

describe('data master', () => {
  const MENU = { kodeMenu: 'mn-008', namaKategori: 'Nasi', namaMenu: ' Nasi Bakar ', hargaBeli: 3000, hargaJual: 4000, gambar: 'nasi' };

  it('merapikan menu: kode huruf besar, nama tanpa spasi tepi, gambar tak dikenal menjadi lainnya', () => {
    expect(skemaMenu.parse(MENU)).toEqual({ ...MENU, kodeMenu: 'MN-008', namaMenu: 'Nasi Bakar' });
    expect(skemaMenu.parse({ ...MENU, gambar: 'pizza' }).gambar).toBe('lainnya');
    expect(skemaMenu.parse({ ...MENU, gambar: undefined }).gambar).toBe('lainnya');
  });

  it('menolak harga jual di bawah harga setor, menerima yang sama', () => {
    const pesan = 'Harga jual tidak boleh lebih kecil dari harga beli.';
    expect(tolak(skemaMenu, { ...MENU, hargaJual: 2999 })).toEqual({ pesan });
    expect(tolak(skemaUbahMenu, { ...MENU, hargaJual: 2999 })).toEqual({ pesan });
    expect(tolak(skemaMenu, { ...MENU, hargaJual: 3000 })).toBeNull();
  });

  it('kode tidak ikut dibaca saat mengubah', () => {
    expect(skemaUbahMenu.parse(MENU)).not.toHaveProperty('kodeMenu');
    expect(skemaUbahCabang.parse({ kodeCabang: 'X', namaCabang: 'Cabang BSD', alamat: 'BSD', upahHarian: 0 }))
      .toEqual({ namaCabang: 'Cabang BSD', alamat: 'BSD', upahHarian: 0 });
  });

  it('memakai pesan acuan untuk kolom kosong', () => {
    expect(tolak(skemaMenu, { kodeMenu: ' ', namaKategori: '', namaMenu: '', hargaBeli: null })).toEqual({
      pesan: 'Validasi gagal',
      kesalahan: {
        kodeMenu: 'Kode menu wajib diisi',
        namaKategori: 'Kategori wajib dipilih',
        namaMenu: 'Nama menu wajib diisi',
        hargaBeli: 'Harga beli wajib diisi',
        hargaJual: 'Harga jual wajib diisi',
      },
    });
  });

  it('kategori menolak garis miring', () => {
    expect(tolak(skemaKategori, { namaKategori: 'Es/Teh' })?.kesalahan)
      .toEqual({ namaKategori: 'Nama kategori tidak boleh memakai garis miring' });
    expect(skemaKategori.parse({ namaKategori: ' Sate & Lauk ' })).toEqual({ namaKategori: 'Sate & Lauk' });
  });

  it.each(['A', 'ABCDEF', 'A-B', 'A B'])('menolak kode cabang "%s"', (kodeCabang) => {
    expect(tolak(skemaCabang, { kodeCabang, namaCabang: 'Cabang BSD', alamat: 'BSD', upahHarian: 50_000 })?.kesalahan)
      .toEqual({ kodeCabang: 'Kode cabang 2 sampai 5 huruf/angka, contoh ARP' });
  });

  it('kode cabang menjadi huruf besar', () => {
    expect(skemaCabang.parse({ kodeCabang: 'bsd', namaCabang: 'Cabang BSD', alamat: 'BSD', upahHarian: 50_000 }).kodeCabang)
      .toBe('BSD');
  });
});

describe('akun', () => {
  const AKUN = { username: 'Pengelola.1', namaLengkap: 'Pengelola', password: 'delapan8' };

  it('username menjadi huruf kecil, password tidak diubah', () => {
    expect(skemaAdmin.parse(AKUN)).toEqual({ ...AKUN, username: 'pengelola.1' });
    expect(skemaAdmin.parse({ ...AKUN, password: ' spasi di tepi ' }).password).toBe(' spasi di tepi ');
  });

  it.each([
    ['ab', 'Username 3 sampai 30 karakter'],
    ['a'.repeat(31), 'Username 3 sampai 30 karakter'],
    ['nama saya', 'Username hanya boleh huruf, angka, titik, dan garis bawah'],
    ['', 'Username wajib diisi'],
  ])('menolak username "%s"', (username, pesan) => {
    expect(tolak(skemaAdmin, { ...AKUN, username })?.kesalahan).toEqual({ username: pesan });
  });

  it('password minimal 8 karakter, dan boleh kosong saat mengubah akun', () => {
    expect(tolak(skemaAdmin, { ...AKUN, password: 'tujuh77' })).toEqual({ pesan: 'Password minimal 8 karakter.' });
    expect(tolak(skemaAdmin, { ...AKUN, password: null })).toEqual({ pesan: 'Password minimal 8 karakter.' });
    expect(tolak(skemaUbahAdmin, { ...AKUN, password: 'tujuh77' })).toEqual({ pesan: 'Password baru minimal 8 karakter.' });
    expect(skemaUbahAdmin.parse({ namaLengkap: 'Pengelola', password: '' })).toEqual({ namaLengkap: 'Pengelola', password: '' });
  });

  it('masuk memerlukan username dan password', () => {
    expect(tolak(skemaMasuk, { username: ' ', password: '' })?.kesalahan)
      .toEqual({ username: 'Username wajib diisi', password: 'Password wajib diisi' });
  });
});

describe('pilihan di alamat', () => {
  it('rekap memakai periode harian bila tidak disebut', () => {
    expect(skemaKueriRekap.parse({})).toEqual({ periode: 'harian' });
    expect(skemaKueriRekap.parse({ periode: 'MINGGUAN', dari: '2026-11-01', sampai: '2026-11-30' }))
      .toEqual({ periode: 'mingguan', dari: '2026-11-01', sampai: '2026-11-30' });
  });

  it.each([
    [skemaKueriRekap, { periode: 'kuartal' }, 'Periode harus harian, mingguan, bulanan, atau tahunan.'],
    [skemaKueriRekap, { dari: '2026-02-30' }, "Parameter 'dari' tidak sesuai format yang diharapkan."],
    [skemaKueriHarian, { tanggal: 'kemarin' }, "Parameter 'tanggal' tidak sesuai format yang diharapkan."],
    [skemaKueriTahun, { tahun: 'abc' }, "Parameter 'tahun' tidak sesuai format yang diharapkan."],
    [skemaKueriTahun, { tahun: '1999' }, 'Tahun tidak valid.'],
    [skemaKueriBulan, { bulan: '11-2026' }, 'Format bulan harus yyyy-MM, misalnya 2026-11.'],
    [skemaKueriBulan, { bulan: '2026-13' }, 'Format bulan harus yyyy-MM, misalnya 2026-11.'],
  ])('menolak %#: %o', (skema, isi, pesan) => {
    expect(tolak(skema, isi)?.pesan).toBe(pesan);
  });

  it('tanggal wajib ada saat menghapus catatan', () => {
    expect(tolak(skemaKueriHapus, {})?.kesalahan).toEqual({ tanggal: "Parameter 'tanggal' wajib diisi." });
    expect(skemaKueriHarian.parse({})).toEqual({});
  });

  it('tahun menjadi angka', () => {
    expect(skemaKueriTahun.parse({ tahun: '2026' })).toEqual({ tahun: 2026 });
  });
});

it('tidak ada pesan bahasa Inggris bawaan Zod yang lolos ke pengguna', () => {
  const skema = {
    skemaCatatan: skemaCatatan('2026-12-29'), skemaMenu, skemaUbahMenu, skemaKategori, skemaCabang, skemaUbahCabang,
    skemaAdmin, skemaUbahAdmin, skemaMasuk, skemaKueriHarian, skemaKueriHapus, skemaKueriRekap, skemaKueriTahun, skemaKueriBulan,
  };
  // Setiap kolom diisi tipe yang salah, satu per satu.
  for (const [nama, s] of Object.entries(skema)) {
    const kolom = Object.keys(s.shape);
    const isian = [null, 'teks', ...[{}, 5, true, 'x', [5], [{ kodeMenu: 1, keterangan: 1 }]]
      .map((nilai) => Object.fromEntries(kolom.map((k) => [k, nilai])))];
    for (const isi of isian) {
      const jawaban = tolak(s, isi);
      expect(JSON.stringify(jawaban), `${nama} ${JSON.stringify(isi)}`).not.toMatch(/invalid|expected|too (small|big)/i);
    }
  }
});

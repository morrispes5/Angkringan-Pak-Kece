import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { kategoriMenu, menu } from '../../server/db/skema';
import { hapusKategoriKosong, tambahKategori, ubahKategori } from '../../server/layanan/kategori';
import { hapusMenuBaru, kodeMenuBerikutnya, tambahMenu, ubahMenu } from '../../server/layanan/menu';
import { daftarKategori, daftarMenu } from '../../server/repositori/master';
import { skemaMenu, skemaUbahMenu } from '../../shared/kontrak/master';
import { contoh, db, isiDataDasar, NASI, SATE, simpan } from './alat';

const BACEM = { kodeMenu: 'mn-003', namaKategori: 'Sate & Lauk', namaMenu: 'Bacem', hargaBeli: 1500, hargaJual: 2000, gambar: 'bacem' };
const tambah = (ubah: object = {}) => tambahMenu(db, skemaMenu.parse({ ...BACEM, ...ubah }));
const ganti = (kode: string, ubah: object = {}) => ubahMenu(db, kode, skemaUbahMenu.parse({ ...BACEM, ...ubah }));

beforeEach(isiDataDasar);

describe('menu', () => {
  it('menambah menu dengan kode huruf besar dan untung per porsi', async () => {
    expect(await tambah()).toEqual({ ...BACEM, kodeMenu: 'MN-003', untungPerPorsi: 500, pernahDijual: false });
    expect((await daftarMenu(db)).map((m) => m.kodeMenu)).toEqual(['MN-001', 'MN-002', 'MN-003']);
  });

  it('U-02: kode yang sama ditolak, dan menunya tetap satu', async () => {
    await tambah();
    await expect(tambah({ namaMenu: 'Tempe', kodeMenu: 'MN-003' }))
      .rejects.toMatchObject({ status: 409, message: "Kode menu 'MN-003' sudah dipakai." });
    expect(await db.$count(menu, eq(menu.kodeMenu, 'MN-003'))).toBe(1);
  });

  it('dua penambahan bersamaan dengan kode yang sama menyisakan satu menu', async () => {
    const hasil = await Promise.allSettled([tambah({ namaMenu: 'Bacem A' }), tambah({ namaMenu: 'Bacem B' })]);
    expect(hasil.map((h) => h.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(await db.$count(menu)).toBe(3);
  });

  it('nama yang sama ditolak walau huruf besarnya berbeda, tetapi menu itu sendiri boleh', async () => {
    await expect(tambah({ namaMenu: 'SATE' })).rejects.toMatchObject({ status: 409, message: "Menu 'SATE' sudah ada." });
    await expect(ganti(NASI, { namaMenu: 'sate' })).rejects.toMatchObject({ status: 409, message: "Menu 'sate' sudah ada." });
    expect((await ganti(SATE, { namaMenu: 'SATE' })).namaMenu).toBe('SATE');
  });

  it('kategori harus ada, dan penulisannya disamakan dengan yang tersimpan', async () => {
    await expect(tambah({ namaKategori: 'Tidak Ada' }))
      .rejects.toMatchObject({ status: 400, message: 'Kategori yang dipilih tidak ditemukan.' });
    expect((await tambah({ namaKategori: 'SATE & lauk' })).namaKategori).toBe('Sate & Lauk');
  });

  it('kode berikutnya melanjutkan nomor terbesar dan mengabaikan kode buatan sendiri', async () => {
    expect(await kodeMenuBerikutnya(db)).toBe('MN-003');
    await tambah({ kodeMenu: 'MN-041' });
    await tambah({ kodeMenu: 'ES-999', namaMenu: 'Es Teh' });
    await tambah({ kodeMenu: 'MN-99999999999999', namaMenu: 'Es Jeruk' });
    expect(await kodeMenuBerikutnya(db)).toBe('MN-042');
    await tambah({ kodeMenu: 'MN-999', namaMenu: 'Wedang' });
    expect(await kodeMenuBerikutnya(db)).toBe('MN-1000');
    await db.delete(menu);
    expect(await kodeMenuBerikutnya(db)).toBe('MN-001');
  });

  it('mengubah menu tanpa mengubah kodenya', async () => {
    expect(await ganti('mn-002', { kodeMenu: 'MN-777', namaMenu: 'Sate Ayam', hargaJual: 3500, hargaBeli: 2500 }))
      .toMatchObject({ kodeMenu: SATE, namaMenu: 'Sate Ayam', hargaJual: 3500, untungPerPorsi: 1000 });
    await expect(ganti('MN-404')).rejects.toMatchObject({ status: 404, message: "Menu 'MN-404' tidak ditemukan." });
  });

  it('menu yang pernah dicatat tidak bisa dihapus, yang belum pernah bisa', async () => {
    await simpan(contoh('2026-12-29', { items: [{ kodeMenu: SATE, bawa: 1, sisa: 1 }] }));
    await expect(hapusMenuBaru(db, SATE)).rejects.toMatchObject({
      status: 409, message: "Menu 'Sate' tidak bisa dihapus karena sudah ada di catatan jualan.",
    });
    await hapusMenuBaru(db, 'mn-001');
    expect((await daftarMenu(db)).map((m) => [m.kodeMenu, m.pernahDijual])).toEqual([[SATE, true]]);
  });
});

describe('kategori', () => {
  it('menambah kategori, dan nama yang sama ditolak', async () => {
    expect(await tambahKategori(db, { namaKategori: 'Minuman' })).toEqual({ namaKategori: 'Minuman' });
    await expect(tambahKategori(db, { namaKategori: 'nasi' }))
      .rejects.toMatchObject({ status: 409, message: "Kategori menu 'nasi' sudah ada." });
    expect((await daftarKategori(db)).map((k) => k.namaKategori)).toEqual(['Minuman', 'Nasi', 'Sate & Lauk']);
  });

  it('mengganti nama ikut mengganti menu yang memakainya', async () => {
    await ubahKategori(db, 'sate & lauk', { namaKategori: 'Lauk' });
    expect((await daftarMenu(db)).map((m) => m.namaKategori)).toEqual(['Nasi', 'Lauk']);
    expect(await ubahKategori(db, 'Lauk', { namaKategori: 'LAUK' })).toEqual({ namaKategori: 'LAUK' });
    await expect(ubahKategori(db, 'LAUK', { namaKategori: 'nasi' }))
      .rejects.toMatchObject({ status: 409, message: "Kategori menu 'nasi' sudah digunakan kategori lain." });
    await expect(ubahKategori(db, 'Hilang', { namaKategori: 'X' }))
      .rejects.toMatchObject({ status: 404, message: "Kategori menu 'Hilang' tidak ditemukan." });
  });

  it('kategori yang dipakai tidak bisa dihapus', async () => {
    await tambah();
    await expect(hapusKategoriKosong(db, 'Sate & Lauk')).rejects.toMatchObject({
      status: 409, message: "Kategori 'Sate & Lauk' tidak dapat dihapus karena masih digunakan oleh 2 menu.",
    });
    await tambahKategori(db, { namaKategori: 'Minuman' });
    await hapusKategoriKosong(db, 'minuman');
    expect(await db.$count(kategoriMenu)).toBe(2);
  });
});

import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { detailPenjualan, menu, pembelian, pengeluaran, penjualan, retur } from '../../server/db/skema';
import { cabangAktif } from '../../server/layanan/cabang';
import { ambilCatatan, hapusCatatanHari } from '../../server/layanan/catatan';
import { contoh, db, isiDataDasar, jumlahBaris, NASI, SATE, simpan } from './alat';

const TANGGAL = '2026-12-29';
const KOSONG = {
  pembelian: 0, detailPembelian: 0, penjualan: 0, detailPenjualan: 0, retur: 0, detailRetur: 0, pengeluaran: 0,
};
const ambil = async (tanggal = TANGGAL, kodeCabang = 'ARP') => ambilCatatan(db, await cabangAktif(db, kodeCabang), tanggal);
const gantiHargaSate = (hargaJual: number) => db.update(menu).set({ hargaJual }).where(eq(menu.kodeMenu, SATE));

beforeEach(isiDataDasar);

describe('menyimpan', () => {
  it('U-04: contoh PRD tersimpan di empat tabel dengan nomor transaksinya', async () => {
    const hasil = await simpan(contoh(TANGGAL));
    expect(hasil).toMatchObject({
      tanggal: TANGGAL,
      kodeCabang: 'ARP',
      sudahDicatat: true,
      dicatatOleh: 'admin',
      upahHarian: 25_000,
      pengeluaranLain: [{ keterangan: 'Arang', nominal: 7000 }],
      uangQris: 68_000,
      uangTunai: 120_000,
      ringkasan: { omzet: 190_000, setor: 130_000, untungBersih: 28_000, selisihKas: -2000 },
    });
    expect(hasil.items.map((i) => [i.namaMenu, i.bawa, i.sisa, i.laku, i.untung]))
      .toEqual([['Nasi', 25, 5, 20, 30_000], ['Sate', 40, 10, 30, 30_000]]);
    expect(await ambil()).toEqual(hasil);

    expect((await db.select().from(pembelian))[0]?.noPembelian).toBe('PB-ARP-261229');
    expect((await db.select().from(penjualan))[0]?.noNota).toBe('PJ-ARP-261229');
    expect((await db.select().from(retur))[0]?.noRetur).toBe('RT-ARP-261229');
    expect((await db.select().from(pengeluaran)).map((p) => p.noPengeluaran)).toEqual(['KL-ARP-261229-1', 'KL-ARP-261229-2']);
  });

  it('tanggal yang belum dicatat memakai upah bawaan cabang dan uang kosong', async () => {
    expect(await ambil()).toMatchObject({
      sudahDicatat: false, dicatatOleh: null, diubahPada: null, upahHarian: 50_000, pengeluaranLain: [],
      uangQris: null, uangTunai: null, ringkasan: { hariDicatat: 0, untungBersih: 0 },
    });
    expect((await ambil(TANGGAL, 'BSD')).upahHarian).toBe(60_000);
  });

  it('menu dengan bawa 0 tidak disimpan, dan tanpa sisa tidak ada retur', async () => {
    await simpan(contoh(TANGGAL, {
      items: [{ kodeMenu: SATE, bawa: 5, sisa: 0 }, { kodeMenu: NASI, bawa: 0, sisa: null }],
      upahHarian: 0,
      pengeluaranLain: [],
    }));
    expect(await jumlahBaris()).toEqual({ ...KOSONG, pembelian: 1, detailPembelian: 1, penjualan: 1, detailPenjualan: 1 });
    expect((await ambil()).upahHarian).toBe(0);
  });

  it('menolak menu yang tidak ada', async () => {
    await expect(simpan(contoh(TANGGAL, { items: [{ kodeMenu: 'MN-999', bawa: 1, sisa: 0 }] })))
      .rejects.toMatchObject({ status: 404, message: "Menu 'MN-999' tidak ditemukan." });
    expect(await jumlahBaris()).toEqual(KOSONG);
  });

  it('U-19: cabang lain punya catatan sendiri pada tanggal yang sama', async () => {
    await simpan(contoh(TANGGAL), { kodeCabang: 'BSD' });
    expect((await ambil(TANGGAL, 'BSD')).ringkasan.untungBersih).toBe(28_000);
    expect((await ambil()).sudahDicatat).toBe(false);
  });

  it('lebih dari sembilan pengeluaran tetap urut seperti saat diisi', async () => {
    const pengeluaranLain = Array.from({ length: 12 }, (_, i) => ({ keterangan: `Belanja ${i + 1}`, nominal: 1000 + i }));
    expect((await simpan(contoh(TANGGAL, { pengeluaranLain }))).pengeluaranLain).toEqual(pengeluaranLain);
  });
});

describe('mengoreksi', () => {
  it('U-07: koreksi mengganti catatan, bukan menambah', async () => {
    const { diubahPada } = await simpan(contoh(TANGGAL));
    const items = [{ kodeMenu: SATE, bawa: 40, sisa: 12 }, { kodeMenu: NASI, bawa: 25, sisa: 5 }];
    const hasil = await simpan(contoh(TANGGAL, { diubahPada, items }), { username: 'pengelola' });
    expect(hasil.ringkasan.untungBersih).toBe(26_000);
    expect(hasil.items.find((i) => i.kodeMenu === SATE)?.laku).toBe(28);
    expect(hasil.dicatatOleh).toBe('pengelola');
    expect(hasil.diubahPada).not.toBe(diubahPada);
    expect(await jumlahBaris()).toMatchObject({ penjualan: 1, pembelian: 1, retur: 1, pengeluaran: 2 });
  });

  it('U-05: satu pengeluaran dipecah menjadi dua', async () => {
    const { diubahPada } = await simpan(contoh(TANGGAL));
    const pengeluaranLain = [{ keterangan: 'Arang', nominal: 5000 }, { keterangan: 'Parkir', nominal: 2000 }];
    const hasil = await simpan(contoh(TANGGAL, { diubahPada, pengeluaranLain }));
    expect(hasil.pengeluaranLain).toEqual(pengeluaranLain);
    expect(hasil.ringkasan).toMatchObject({ pengeluaran: 32_000, untungBersih: 28_000 });
  });

  it('U-06: QRIS kosong tetap kosong setelah dibuka ulang, lalu 0 menjadi pas', async () => {
    await simpan(contoh(TANGGAL, { uangTunai: 190_000, uangQris: null }));
    const kosong = await ambil();
    expect(kosong).toMatchObject({ uangQris: null, ringkasan: { selisihKas: null, hariBelumDiperiksa: 1 } });
    const { diubahPada } = kosong;
    const pas = await simpan(contoh(TANGGAL, { diubahPada, uangTunai: 190_000, uangQris: 0 }));
    expect(pas).toMatchObject({ uangQris: 0, ringkasan: { selisihKas: 0, hariBelumDiperiksa: 0 } });
  });

  it('U-08: harga menu yang diubah tidak mengubah catatan lama, termasuk saat dikoreksi', async () => {
    await simpan(contoh(TANGGAL));
    await gantiHargaSate(3500);
    const lama = await ambil();
    expect(lama.ringkasan.untungBersih).toBe(28_000);
    const hasil = await simpan(contoh(TANGGAL, { diubahPada: lama.diubahPada }));
    expect(hasil.ringkasan).toEqual(lama.ringkasan);
    expect((await ambil('2026-12-30')).items.find((i) => i.kodeMenu === SATE)?.hargaJual).toBe(3500);
  });

  it('harga jual tetap tersimpan walau laku 0', async () => {
    const semuaSisa = contoh(TANGGAL, { items: [{ kodeMenu: SATE, bawa: 10, sisa: 10 }] });
    const { diubahPada } = await simpan(semuaSisa);
    await gantiHargaSate(3500);
    const hasil = await simpan({ ...semuaSisa, diubahPada, items: [{ kodeMenu: SATE, bawa: 10, sisa: 6 }] });
    expect(hasil.ringkasan.omzet).toBe(12_000);
  });

  it('menu yang baru ditambahkan ke catatan lama memakai harga saat ini', async () => {
    const { diubahPada } = await simpan(contoh(TANGGAL, { items: [{ kodeMenu: NASI, bawa: 1, sisa: 0 }] }));
    await gantiHargaSate(3500);
    const items = [{ kodeMenu: NASI, bawa: 1, sisa: 0 }, { kodeMenu: SATE, bawa: 1, sisa: 0 }];
    expect((await simpan(contoh(TANGGAL, { diubahPada, items }))).ringkasan.omzet).toBe(5000 + 3500);
  });
});

describe('gagal di tengah jalan', () => {
  // Pengeluaran ditulis paling akhir, jadi saat gagal tabel lain sudah terisi.
  const denganPengeluaranRusak = async (kerja: () => Promise<void>) => {
    await db.execute(sql`create function uji_gagal() returns trigger language plpgsql as $$ begin raise exception 'sengaja gagal'; end $$`);
    await db.execute(sql`create trigger uji_gagal before insert on ${pengeluaran} for each row execute function uji_gagal()`);
    try {
      await kerja();
    } finally {
      await db.execute(sql`drop function uji_gagal() cascade`);
    }
  };

  it('simpanan baru tidak meninggalkan data apa pun', async () => {
    await denganPengeluaranRusak(async () => {
      await expect(simpan(contoh(TANGGAL))).rejects.toThrow();
      expect(await jumlahBaris()).toEqual(KOSONG);
    });
  });

  it('koreksi yang gagal membiarkan catatan lama utuh', async () => {
    const lama = await simpan(contoh(TANGGAL));
    await denganPengeluaranRusak(async () => {
      const koreksi = contoh(TANGGAL, { diubahPada: lama.diubahPada, items: [{ kodeMenu: SATE, bawa: 1, sisa: 0 }] });
      await expect(simpan(koreksi)).rejects.toThrow();
      expect(await ambil()).toEqual(lama);
    });
  });
});

describe('simpanan yang bersaing', () => {
  it('lima simpanan berbeda pada saat yang sama menghasilkan satu catatan', async () => {
    const hasil = await Promise.allSettled([1, 2, 3, 4, 5].map((sisa) =>
      simpan(contoh(TANGGAL, { items: [{ kodeMenu: SATE, bawa: 40, sisa }] }))));
    const berhasil = hasil.filter((h) => h.status === 'fulfilled');
    expect(berhasil).toHaveLength(1);
    for (const h of hasil) if (h.status === 'rejected') expect(h.reason).toMatchObject({ status: 409 });
    expect(await ambil()).toEqual(berhasil[0]?.value);
    expect(await jumlahBaris()).toMatchObject({ penjualan: 1, detailPenjualan: 1, pembelian: 1, retur: 1, pengeluaran: 2 });
  });

  it('dua koreksi bersamaan dari isi yang sama: satu berhasil, satu ditolak', async () => {
    const { diubahPada } = await simpan(contoh(TANGGAL));
    const hasil = await Promise.allSettled([11, 12].map((sisa) =>
      simpan(contoh(TANGGAL, { diubahPada, items: [{ kodeMenu: SATE, bawa: 40, sisa }] }))));
    expect(hasil.map((h) => h.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(await db.$count(penjualan)).toBe(1);
  });

  it('U-15: kiriman ulang yang sama persis dianggap berhasil dan tidak menggandakan catatan', async () => {
    const pertama = await simpan(contoh(TANGGAL));
    expect(await simpan(contoh(TANGGAL))).toEqual(pertama);

    const koreksi = contoh(TANGGAL, { diubahPada: pertama.diubahPada, uangQris: 70_000 });
    const kedua = await simpan(koreksi);
    expect(await simpan(koreksi)).toEqual(kedua);
    expect(await jumlahBaris()).toMatchObject({ penjualan: 1, detailPenjualan: 2, pengeluaran: 2 });
  });

  it('menolak simpanan dari layar yang sudah kedaluwarsa', async () => {
    const { diubahPada } = await simpan(contoh(TANGGAL));
    await simpan(contoh(TANGGAL, { diubahPada, uangQris: 70_000 }));
    await expect(simpan(contoh(TANGGAL, { diubahPada, uangQris: 1000 }))).rejects.toMatchObject({ status: 409 });
    // Isi yang sama tetapi urutan pengeluaran lain berbeda tetap dianggap perubahan.
    await expect(simpan(contoh(TANGGAL, { uangQris: 70_000, pengeluaranLain: [] }))).rejects.toMatchObject({ status: 409 });
    expect((await ambil()).uangQris).toBe(70_000);
  });

  it('menolak koreksi atas catatan yang sudah dihapus perangkat lain', async () => {
    const { diubahPada } = await simpan(contoh(TANGGAL));
    await hapusCatatanHari(db, await cabangAktif(db, 'ARP'), TANGGAL);
    await expect(simpan(contoh(TANGGAL, { diubahPada }))).rejects.toMatchObject({ status: 409 });
    expect(await jumlahBaris()).toEqual(KOSONG);
  });
});

describe('menghapus', () => {
  it('menghapus satu hari saja, dan menolak tanggal yang belum dicatat', async () => {
    const arp = await cabangAktif(db, 'ARP');
    await simpan(contoh(TANGGAL));
    await simpan(contoh('2026-12-28'));
    await hapusCatatanHari(db, arp, TANGGAL);
    expect(await jumlahBaris()).toMatchObject({ penjualan: 1, pembelian: 1, retur: 1, pengeluaran: 2 });
    expect(await db.$count(detailPenjualan)).toBe(2);
    await expect(hapusCatatanHari(db, arp, TANGGAL))
      .rejects.toMatchObject({ status: 404, message: 'Belum ada catatan di tanggal itu.' });
  });

  it('mengoreksi dan menghapus tidak menyentuh catatan cabang lain pada tanggal yang sama', async () => {
    const bsd = await simpan(contoh(TANGGAL), { kodeCabang: 'BSD' });
    const { diubahPada } = await simpan(contoh(TANGGAL));
    await simpan(contoh(TANGGAL, { diubahPada, uangQris: 0 }));
    expect(await ambil(TANGGAL, 'BSD')).toEqual(bsd);
    await hapusCatatanHari(db, await cabangAktif(db, 'ARP'), TANGGAL);
    expect(await ambil(TANGGAL, 'BSD')).toEqual(bsd);
  });
});

describe('cabang aktif', () => {
  it('tanpa pilihan memakai Arya Putra, dan kode tidak peka huruf besar', async () => {
    expect((await cabangAktif(db)).kodeCabang).toBe('ARP');
    expect((await cabangAktif(db, ' bsd ')).kodeCabang).toBe('BSD');
    await expect(cabangAktif(db, 'XXX')).rejects.toMatchObject({ status: 404, message: "Cabang 'XXX' tidak ditemukan." });
  });
});

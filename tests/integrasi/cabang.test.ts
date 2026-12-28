import { beforeEach, describe, expect, it } from 'vitest';
import { cabang, pengaturan } from '../../server/db/skema';
import { cabangAktif, hapusCabangKosong, tambahCabang, ubahCabang } from '../../server/layanan/cabang';
import { daftarCabang } from '../../server/repositori/cabang';
import { contoh, db, isiDataDasar, simpan } from './alat';

const CIPUTAT = { kodeCabang: 'CTR', namaCabang: 'Cabang Ciputat', alamat: 'Ciputat', upahHarian: 60_000 };

/** Untuk mengatur urutan dua pekerjaan yang berjalan bersamaan. */
function buatPintu() {
  let buka: (nilai: undefined) => void = () => undefined;
  const menunggu = new Promise<undefined>((lanjut) => {
    buka = lanjut;
  });
  return { menunggu, buka: () => buka(undefined) };
}

beforeEach(isiDataDasar);

describe('cabang', () => {
  it('menambah cabang dengan upah bawaannya sendiri, Arya Putra tetap paling atas', async () => {
    expect(await tambahCabang(db, CIPUTAT)).toEqual({ ...CIPUTAT, jumlahHari: 0 });
    expect((await daftarCabang(db)).map((c) => c.kodeCabang)).toEqual(['ARP', 'BSD', 'CTR']);
    expect((await cabangAktif(db, 'ctr')).upahHarian).toBe(60_000);
  });

  it('menolak kode dan nama yang sudah dipakai', async () => {
    await expect(tambahCabang(db, { ...CIPUTAT, kodeCabang: 'BSD' }))
      .rejects.toMatchObject({ status: 409, message: "Kode cabang 'BSD' sudah dipakai." });
    await expect(tambahCabang(db, { ...CIPUTAT, namaCabang: 'CABANG bsd' }))
      .rejects.toMatchObject({ status: 409, message: "Nama cabang 'CABANG bsd' sudah ada." });
    await expect(ubahCabang(db, 'ARP', { ...CIPUTAT, namaCabang: 'cabang BSD' }))
      .rejects.toMatchObject({ status: 409, message: "Nama cabang 'cabang BSD' sudah dipakai cabang lain." });
    expect(await db.$count(cabang)).toBe(2);
  });

  it('mengubah nama, alamat, dan upah tanpa mengubah kode', async () => {
    const isi = { namaCabang: 'CABANG BSD', alamat: 'Serpong', upahHarian: 0 };
    expect(await ubahCabang(db, 'bsd', isi)).toEqual({ kodeCabang: 'BSD', ...isi, jumlahHari: 0 });
    await expect(ubahCabang(db, 'XXX', isi)).rejects.toMatchObject({ status: 404 });
  });

  it('cabang yang punya catatan dan cabang terakhir tidak bisa dihapus', async () => {
    await simpan(contoh('2026-12-29'));
    await expect(hapusCabangKosong(db, 'ARP')).rejects.toMatchObject({
      status: 409, message: "Cabang 'Cabang Arya Putra' tidak bisa dihapus karena sudah punya catatan jualan.",
    });
    await hapusCabangKosong(db, 'BSD');
    expect(await db.$count(pengaturan)).toBe(1);
    await expect(hapusCabangKosong(db, 'ARP')).rejects.toMatchObject({ status: 409, message: 'Minimal harus ada satu cabang.' });
  });

  it('dua cabang terakhir yang dihapus bersamaan menyisakan satu', async () => {
    const ditahan = buatPintu();
    const arpTerhapus = buatPintu();
    // Penghapusan pertama sudah jalan tetapi belum selesai saat yang kedua dimulai.
    const pertama = db.transaction(async (tx) => {
      await hapusCabangKosong(tx, 'ARP');
      arpTerhapus.buka();
      await ditahan.menunggu;
    });
    await arpTerhapus.menunggu;
    const kedua = expect(hapusCabangKosong(db, 'BSD')).rejects.toMatchObject({ status: 409, message: 'Minimal harus ada satu cabang.' });
    await new Promise((lanjut) => setTimeout(lanjut, 150));
    ditahan.buka();
    await pertama;
    await kedua;
    expect(await db.$count(cabang)).toBe(1);
  });
});

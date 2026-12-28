// Alat bersama tes layar.
import { createHash } from 'node:crypto';
import { expect, type APIRequestContext, type Page, type TestInfo } from '@playwright/test';
import { buatDatabase, buatKolam } from '../../server/db/koneksi';
import { cabangAktif } from '../../server/layanan/cabang';
import { simpanCatatan } from '../../server/layanan/catatan';
import { hariIni, tambahHari } from '../../shared/domain/tanggal';
import { skemaCatatan } from '../../shared/kontrak/catatan';
import { ALAMAT, DATABASE_LAYAR } from './pengaturan';

// Setiap tes memakai cabang sendiri supaya catatannya tidak bercampur dengan tes lain yang berjalan bersamaan.
export interface Tempat {
  cabang: string;
  namaCabang: string;
  sate: string;
  nasi: string;
}

export const kirim = (request: APIRequestContext, jalur: string, data: object) =>
  request.post(`/api${jalur}`, { data, headers: { origin: ALAMAT } });

/** Cabang baru dengan upah 25.000, dan dua menu berharga sama dengan contoh PRD bagian 6. */
export async function siapkan(request: APIRequestContext, info: TestInfo): Promise<Tempat> {
  const sidik = createHash('sha256').update(`${info.testId}${info.retry}`).digest('hex').slice(0, 10);
  const acak = parseInt(sidik, 16).toString(36).slice(-4).toUpperCase();
  const tanda = info.project.name.toUpperCase();
  const tempat = { cabang: `U${acak}`, namaCabang: `Cabang ${acak}`, sate: `Sate ${tanda}`, nasi: `Nasi ${tanda}` };
  const cabang = await kirim(request, '/cabang', {
    kodeCabang: tempat.cabang, namaCabang: tempat.namaCabang, alamat: 'Khusus tes', upahHarian: 25_000,
  });
  expect(cabang.status()).toBe(201);
  // Menunya dipakai bersama. Yang sudah ada menjawab 409.
  await kirim(request, '/menu', { kodeMenu: `CTH-${tanda}-1`, namaKategori: 'Sate & Lauk', namaMenu: tempat.sate, hargaJual: 3000, hargaBeli: 2000, gambar: 'sate' });
  await kirim(request, '/menu', { kodeMenu: `CTH-${tanda}-2`, namaKategori: 'Nasi', namaMenu: tempat.nasi, hargaJual: 5000, hargaBeli: 3500, gambar: 'nasi' });
  return tempat;
}

export const kodeSate = (info: TestInfo) => `CTH-${info.project.name.toUpperCase()}-1`;
export const kodeNasi = (info: TestInfo) => `CTH-${info.project.name.toUpperCase()}-2`;

/** Menyimpan catatan lewat API. Bawaannya hanya sate yang laku habis, tanpa biaya, jadi labanya 1.000 per porsi. */
export async function simpanLewatApi(
  request: APIRequestContext, info: TestInfo, { cabang }: Tempat, tanggal: string, porsi: number, ubah: object = {},
) {
  const jawaban = await request.put('/api/harian', {
    headers: { origin: ALAMAT, 'X-Cabang': cabang },
    data: {
      tanggal, diubahPada: null, items: [{ kodeMenu: kodeSate(info), bawa: porsi, sisa: 0 }],
      upahHarian: 0, pengeluaranLain: [], uangTunai: null, uangQris: null, ...ubah,
    },
  });
  expect(jawaban.status(), await jawaban.text()).toBe(200);
}

/** Membuka halaman dengan cabang milik tes ini. */
export async function bukaDiCabang(page: Page, { cabang, namaCabang }: Pick<Tempat, 'cabang' | 'namaCabang'>, alamat: string) {
  await page.addInitScript((kode) => localStorage.setItem('pakkece.cabang', kode), cabang);
  await page.goto(alamat);
  await expect(page.locator('.eyebrow')).toContainText(namaCabang);
}

/** Mengisi 365 hari berurutan lewat layanan yang sama dengan API. Setiap hari tujuh menu, upah, dan satu pengeluaran lain. */
export async function isiSetahun({ cabang: kode }: Tempat, mulai: string) {
  const kolam = buatKolam(DATABASE_LAYAR);
  try {
    const db = buatDatabase(kolam);
    const cabang = await cabangAktif(db, kode);
    const periksa = skemaCatatan(hariIni());
    const hari = Array.from({ length: 365 }, (_, i) => tambahHari(mulai, i));
    while (hari.length > 0) {
      await Promise.all(hari.splice(0, 5).map((tanggal) => simpanCatatan(db, cabang, periksa.parse({
        tanggal, diubahPada: null, upahHarian: 50_000, uangQris: 400_000, uangTunai: 200_000,
        items: Array.from({ length: 7 }, (_, i) => ({ kodeMenu: `MN-00${i + 1}`, bawa: 30, sisa: 5 })),
        pengeluaranLain: [{ keterangan: 'Beli areng', nominal: 7000 }],
      }), 'admin')));
    }
  } finally {
    await kolam.end();
  }
}

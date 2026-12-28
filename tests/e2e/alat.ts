// Alat bersama tes layar.
import { createHash } from 'node:crypto';
import { expect, type APIRequestContext, type Page, type TestInfo } from '@playwright/test';
import { ALAMAT } from './pengaturan';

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

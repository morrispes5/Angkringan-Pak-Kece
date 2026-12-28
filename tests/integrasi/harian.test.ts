// Rute /api/harian: isian, cabang, dan kode jawabannya. Aturan simpan sendiri diuji di catatan.test.ts.
import { beforeEach, describe, expect, it } from 'vitest';
import { buatApp } from '../../server/app';
import { buatAutentikasi } from '../../server/autentikasi';
import { hariIni, tambahHari } from '../../shared/domain/tanggal';
import type { CatatanHarian } from '../../shared/kontrak/jawaban';
import { contoh, db, isiDataDasar, jumlahBaris, SANDI, SATE } from './alat';

const ALAMAT = 'http://localhost:5173';
const app = buatApp({ db, autentikasi: buatAutentikasi(db, { alamat: ALAMAT, rahasia: 'rahasia-khusus-tes-minimal-32-karakter' }) });
const HARI_INI = hariIni();
let kuki: string;

async function minta(metode: string, jalur: string, { isi, cabang }: { isi?: unknown; cabang?: string } = {}) {
  const jawaban = await app.request(`${ALAMAT}/api${jalur}`, {
    method: metode,
    headers: { 'content-type': 'application/json', origin: ALAMAT, cookie: kuki ?? '', ...(cabang && { 'X-Cabang': cabang }) },
    body: isi === undefined ? undefined : JSON.stringify(isi),
  });
  const teks = await jawaban.text();
  return { status: jawaban.status, isi: teks ? JSON.parse(teks) as CatatanHarian & { pesan?: string; kesalahan?: object } : null, jawaban };
}

beforeEach(async () => {
  await isiDataDasar();
  kuki = '';
  const { jawaban } = await minta('POST', '/auth/sign-in/username', { isi: { username: 'pengelola', password: SANDI } });
  kuki = jawaban.headers.getSetCookie()[0]?.split(';')[0] ?? '';
});

describe('/api/harian', () => {
  it('menyimpan, membaca, dan menghapus catatan milik cabang yang dipilih', async () => {
    const simpan = await minta('PUT', '/harian', { isi: contoh(HARI_INI), cabang: 'BSD' });
    expect(simpan.status).toBe(200);
    expect(simpan.isi).toMatchObject({ kodeCabang: 'BSD', dicatatOleh: 'pengelola', ringkasan: { untungBersih: 28_000 } });

    expect((await minta('GET', `/harian?tanggal=${HARI_INI}`, { cabang: 'BSD' })).isi).toEqual(simpan.isi);
    // Tanpa header dipakai cabang pertama, dan tanpa tanggal dipakai hari ini.
    expect((await minta('GET', '/harian')).isi).toMatchObject({ kodeCabang: 'ARP', tanggal: HARI_INI, sudahDicatat: false });

    expect((await minta('DELETE', `/harian?tanggal=${HARI_INI}`)).status).toBe(404);
    expect((await minta('DELETE', `/harian?tanggal=${HARI_INI}`, { cabang: 'BSD' })).status).toBe(204);
    expect((await jumlahBaris()).penjualan).toBe(0);
  });

  it('U-03: sisa berlebih dan tanggal besok ditolak dengan nama kolomnya', async () => {
    const lebih = await minta('PUT', '/harian', { isi: contoh(HARI_INI, { items: [{ kodeMenu: SATE, bawa: 40, sisa: 41 }] }) });
    expect(lebih).toMatchObject({ status: 400, isi: { kesalahan: { 'items[0].sisa': 'Sisa (41) tidak boleh lebih dari bawa (40).' } } });
    const besok = await minta('PUT', '/harian', { isi: contoh(tambahHari(HARI_INI, 1)) });
    expect(besok).toMatchObject({ status: 400, isi: { kesalahan: { tanggal: 'Tanggal tidak boleh lebih dari hari ini.' } } });
    expect((await jumlahBaris()).penjualan).toBe(0);
  });

  it('bentrok menjawab 409, cabang yang tidak ada 404, dan alamat yang salah 400', async () => {
    await minta('PUT', '/harian', { isi: contoh(HARI_INI) });
    expect((await minta('PUT', '/harian', { isi: contoh(HARI_INI, { uangQris: 0 }) })).status).toBe(409);
    expect((await minta('GET', '/harian', { cabang: 'XXX' })).isi).toEqual({ pesan: "Cabang 'XXX' tidak ditemukan." });
    expect((await minta('GET', '/harian?tanggal=2026-02-30')).status).toBe(400);
    expect((await minta('DELETE', '/harian')).status).toBe(400);
    expect((await jumlahBaris()).penjualan).toBe(1);
  });
});

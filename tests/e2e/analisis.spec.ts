import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { buatDatabase, buatKolam } from '../../server/db/koneksi';
import { cabangAktif } from '../../server/layanan/cabang';
import { simpanCatatan } from '../../server/layanan/catatan';
import { hariIni } from '../../shared/domain/tanggal';
import { skemaCatatan } from '../../shared/kontrak/catatan';
import { bacaCsv } from '../baca-csv';
import { bukaDiCabang, kodeNasi, kodeSate, siapkan } from './alat';
import { DATABASE_LAYAR } from './pengaturan';

const ARP = { cabang: 'ARP', namaCabang: 'Cabang Arya Putra' };
const kartu = (page: Page, label: string) => page.locator('.stat').filter({ has: page.getByText(label, { exact: true }) });
const bulan = (page: Page, nama: string) => page.getByRole('button', { name: new RegExp(`^${nama}`) });
const bagian = (page: Page, judul: string) => page.locator('.card').filter({ has: page.getByRole('heading', { name: judul }) });
const tabelHarian = (page: Page) => bagian(page, 'Tabel harian').getByRole('table');
const lebih = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('U-21: 1 dan 3 Januari 2027', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  // Tanggalnya belum terjadi, jadi disimpan lewat layanan dengan jam tes 4 Januari 2027 (PRD bagian 10).
  const kolam = buatKolam(DATABASE_LAYAR);
  try {
    const db = buatDatabase(kolam);
    const cabang = await cabangAktif(db, tempat.cabang);
    for (const tanggal of ['2027-01-01', '2027-01-03']) {
      const isian = skemaCatatan('2027-01-04').parse({
        tanggal, diubahPada: null, upahHarian: 25_000, pengeluaranLain: [{ keterangan: 'Arang', nominal: 7000 }], uangTunai: 120_000, uangQris: 68_000,
        items: [{ kodeMenu: kodeSate(info), bawa: 40, sisa: 10 }, { kodeMenu: kodeNasi(info), bawa: 25, sisa: 5 }],
      });
      await simpanCatatan(db, cabang, isian, 'admin');
    }
  } finally {
    await kolam.end();
  }
  await page.clock.setFixedTime(new Date('2027-01-04T10:00:00+07:00'));
  await bukaDiCabang(page, tempat, '/analisis');
  await expect(page.getByRole('heading', { name: 'Januari 2027' })).toBeVisible();
  await expect(kartu(page, 'Untung bersih')).toContainText('Rp56.000');
  await expect(kartu(page, 'Hari jualan')).toHaveText('Hari jualan2 hari1 hari libur');
  await expect(kartu(page, 'Rata-rata sehari')).toContainText('Rp28.000');
  await expect(tabelHarian(page).getByRole('row').nth(2)).toHaveText('2SabtuLibur, tidak jualan');
  await expect(tabelHarian(page).getByRole('row').nth(4)).toHaveText('4SeninHari ini, belum dicatat');
  await expect(tabelHarian(page).getByRole('row').nth(5)).toHaveText('5SelasaBelum ada catatan');
  await expect(bagian(page, 'Menu bulan ini').getByRole('listitem').first()).toContainText('60 porsi');
  await expect(page.getByRole('row', { name: '1 Januari 2027' })).toHaveClass(/row-best/);
});

test('angka data demo sama dengan tabel PRD bagian 8', async ({ page }) => {
  await bukaDiCabang(page, ARP, '/analisis?tahun=2026');
  await expect(kartu(page, 'Untung bersih 2026')).toContainText('Rp12.882.500');
  await expect(kartu(page, 'Untung bersih 2026')).toContainText('dari 134 hari jualan');
  await expect(kartu(page, 'Rata-rata per bulan')).toContainText('Rp2.576.500');
  await expect(kartu(page, 'Hari libur')).toContainText('19 hari');
  await expect(kartu(page, 'Paling laku')).toHaveText('Paling lakuSate12.521 porsi · 55,7%');
  for (const [nama, jualan, libur, untung] of [
    ['Juli', 28, 3, 'Rp2.245.500'], ['Agustus', 27, 4, 'Rp2.532.500'], ['September', 25, 5, 'Rp2.299.000'],
    ['Oktober', 28, 3, 'Rp2.941.500'], ['November', 26, 4, 'Rp2.864.000'],
  ] as const) {
    await expect(bulan(page, nama)).toHaveText(`${nama} 2026${untung}${jualan} hari jualan · ${libur} liburTerlaris: Sate`);
  }
  // November dipilih sendiri karena bulan terakhir yang ada jualannya.
  await expect(bulan(page, 'November')).toHaveAttribute('aria-pressed', 'true');
  await expect(kartu(page, 'Untung bersih')).toContainText('▼ Rp77.500 (−3%) vs bulan lalu');
  await expect(kartu(page, 'Hari terbaik')).toHaveText('Hari terbaikRp169.000Jumat, 13 November');
  await expect(tabelHarian(page).locator('tbody tr')).toHaveCount(30);
  await expect(tabelHarian(page).locator('.row-low')).toContainText('8Minggu');
  await expect(tabelHarian(page).locator('tfoot')).toContainText('4.722Rp14.285.000Rp1.300.000Rp205.000Rp2.864.000');
  await expect(bagian(page, 'Ke mana uang keluar?')).toContainText('Total pengeluaranRp1.505.000mengurangi untung barang Rp4.369.000');
  await expect(bagian(page, 'Hari paling ramai')).toContainText('Paling sepi: Minggu 8 November, untung Rp53.500.');
  expect(await lebih(page)).toBe(0);
});

test('memilih bulan mengubah alamat, bergulir ke rincian, dan tetap terpilih setelah dimuat ulang', async ({ page }) => {
  await bukaDiCabang(page, ARP, '/analisis?tahun=2026');
  await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();
  await bulan(page, 'Agustus').click();
  await expect(page).toHaveURL(/\?bulan=2026-08$/);
  await expect(page.getByRole('heading', { name: 'Agustus 2026' })).toBeInViewport();
  await expect(kartu(page, 'Untung bersih')).toContainText('Rp2.532.500');
  await expect(page.locator('.chart').first().locator('.bar.current')).toHaveCount(1);
  await page.reload();
  await expect(bulan(page, 'Agustus')).toHaveAttribute('aria-pressed', 'true');
  await expect(kartu(page, 'Untung bersih')).toContainText('Rp2.532.500');
  // Dimuat ulang tidak ikut menggulir layar.
  expect(await page.evaluate(() => scrollY)).toBeLessThan(300);

  await tabelHarian(page).getByRole('link', { name: 'Buka catatan Sabtu, 1 Agustus 2026' }).press('Enter');
  await expect(page).toHaveURL(/\/catat\?tanggal=2026-08-01$/);
});

test('CSV bulanan sama dengan tabel harian di layar', async ({ page }) => {
  await bukaDiCabang(page, ARP, '/analisis?bulan=2026-11');
  const unduhan = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Unduh CSV' }).click();
  const berkas = await unduhan;
  expect(berkas.suggestedFilename()).toBe('analisis-arp-2026-11.csv');
  const { judul, kepala, tabel } = bacaCsv(readFileSync(await berkas.path(), 'utf8'));
  expect(judul).toBe('ANALISIS NOVEMBER 2026 - ANGKRINGAN PAK KECE');
  expect(kepala.Pemeriksaan).toBe('SEMUA COCOK (9 dari 9), lihat bagian E');

  const [nama = [], ...isi] = await Promise.all((await tabelHarian(page).getByRole('row').all()).map((r) => r.locator('th, td').allTextContents()));
  const polos = (teks: string) => (teks === '-' ? '0' : /Rp/.exec(teks) ? (/^-?Rp[\d.]+/.exec(teks)?.[0] ?? '').replace('Rp', '').replaceAll('.', '') : teks.replaceAll('.', ''));
  const kolom = nama.slice(2);
  isi.forEach((sel, i) => {
    const baris = tabel.B[i];
    if (sel.length < nama.length) expect(baris?.Keterangan).toBe(sel[2]);
    else expect(kolom.map((k) => baris?.[k === 'Untung bersih' ? 'UNTUNG BERSIH' : k])).toEqual(sel.slice(2).map(polos));
  });
  expect(tabel.B).toHaveLength(isi.length);
});

test('tahun dan bulan tanpa catatan', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await bukaDiCabang(page, tempat, '/analisis');
  await expect(page.getByText(/^Belum ada catatan jualan di \w+ \d{4}\./)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Unduh CSV' })).toHaveCount(0);
  await expect(page.locator('.bulan-card')).toContainText('Belum ada0 hari jualan');
  await page.goto('/analisis?tahun=2020');
  await expect(page.getByText('Belum ada catatan jualan di tahun 2020.')).toBeVisible();
  await expect(page.getByLabel('Pilih tahun')).toHaveValue('2020');
  await page.getByLabel('Pilih tahun').selectOption(hariIni().slice(0, 4));
  await page.getByRole('link', { name: 'Catat jualan' }).click();
  await expect(page).toHaveURL(/\/catat$/);
});

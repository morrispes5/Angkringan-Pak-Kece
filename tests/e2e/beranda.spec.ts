import { expect, test, type Page } from '@playwright/test';
import { hariIni, tambahHari } from '../../shared/domain/tanggal';
import { bukaDiCabang, kodeNasi, kodeSate, simpanLewatApi, siapkan } from './alat';

const kartu = (page: Page, label: string) => page.locator('.stat').filter({ has: page.getByText(label, { exact: true }) });
const tabelGrafik = (page: Page) => page.getByRole('table', { name: 'Untung bersih tujuh hari terakhir' }).locator('td');

test('U-18: contoh hari ini tampil di hari, minggu, bulan, dan tahun ini', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await bukaDiCabang(page, tempat, '/beranda');
  await expect(page.locator('.hero-value')).toHaveText('Belum dicatat');
  await expect(kartu(page, 'Tahun ini')).toHaveText('Tahun iniRp00 hari · 0 laku');
  await page.getByRole('link', { name: 'Catat sekarang' }).click();
  await expect(page).toHaveURL(/\/catat$/);

  await simpanLewatApi(request, info, tempat, hariIni(), 0, {
    items: [{ kodeMenu: kodeSate(info), bawa: 40, sisa: 10 }, { kodeMenu: kodeNasi(info), bawa: 25, sisa: 5 }],
    upahHarian: 25_000, pengeluaranLain: [{ keterangan: 'Arang', nominal: 7000 }],
  });
  await page.getByRole('link', { name: 'Beranda', exact: true }).click();
  await expect(page.locator('.hero-label')).toHaveText('Untung bersih hari ini');
  await expect(page.locator('.hero-value')).toHaveText('Rp28.000');
  await expect(page.locator('.chip')).toHaveText(['50 laku', '15 dibalikin', 'Setor Rp130.000']);
  for (const label of ['Minggu ini', 'Bulan ini', 'Tahun ini']) {
    await expect(kartu(page, label)).toHaveText(`${label}Rp28.0001 hari · 50 laku`);
  }
  await expect(tabelGrafik(page)).toHaveText(['Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp0', 'Rp28.000']);
  await page.getByRole('link', { name: 'Ubah' }).click();
  await expect(page).toHaveURL(/\/catat$/);
});

test('grafik tujuh hari menggambar untung, rugi, dan hari kosong', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await simpanLewatApi(request, info, tempat, tambahHari(hariIni(), -4), 90);
  await simpanLewatApi(request, info, tempat, tambahHari(hariIni(), -2), 10, { upahHarian: 40_000 });
  await simpanLewatApi(request, info, tempat, hariIni(), 45);
  await bukaDiCabang(page, tempat, '/beranda');
  await expect(tabelGrafik(page)).toHaveText(['Rp0', 'Rp0', 'Rp90.000', 'Rp0', '-Rp30.000', 'Rp0', 'Rp45.000']);
  const batang = page.locator('.chart .bar');
  await expect(batang).toHaveCount(7);
  await expect(page.locator('.chart .value-label')).toHaveText(['90 rb', '-30 rb', '45 rb']);
  const ukuran = await batang.evaluateAll((semua) => semua.map((b) => {
    const { top, bottom, height } = b.getBoundingClientRect();
    return { top, bottom, height, kelas: b.getAttribute('class') };
  }));
  expect(ukuran.map((u) => u.kelas)).toEqual(['bar dim', 'bar dim', 'bar', 'bar dim', 'bar neg', 'bar dim', 'bar current']);
  const ambil = (i: number) => ukuran[i] ?? { top: 0, bottom: 0, height: 0 };
  // Tingginya sebanding, dan batang rugi dimulai tepat di garis nol.
  expect(ambil(2).height / ambil(6).height).toBeCloseTo(2, 1);
  expect(ambil(2).height / ambil(4).height).toBeCloseTo(3, 1);
  expect(ambil(4).top).toBeCloseTo(ambil(2).bottom, 0);
  // Keterangan muncul saat batang ditunjuk.
  await expect(page.locator('.chart .recharts-bar title').nth(2)).toContainText(': 90 rb');
});

test('kartu dan tautan menuju Analisis, dan halaman tidak melebar keluar layar', async ({ page }) => {
  await page.goto('/beranda');
  await expect(kartu(page, 'Tahun ini')).toContainText('laku');
  await expect(page.locator('.chart .bar')).toHaveCount(7);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await page.getByRole('link', { name: 'Lihat analisis' }).click();
  await expect(page).toHaveURL(/\/analisis$/);
  await page.goBack();
  await kartu(page, 'Bulan ini').click();
  await expect(page).toHaveURL(/\/analisis$/);
});

test('grafik tidak keluar dari kartunya di ponsel selebar 360 piksel', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => localStorage.setItem('pakkece.cabang', 'ARP'));
  for (const alamat of ['/beranda', '/analisis?bulan=2026-11']) {
    await page.goto(alamat);
    await expect(page.locator('.chart .bar').first()).toBeVisible();
    const lebih = await page.locator('.chart').evaluateAll((semua) => semua.map((g) => {
      const kotak = g.closest('.chart-box');
      return Math.round(g.getBoundingClientRect().right - (kotak?.getBoundingClientRect().right ?? 0));
    }));
    for (const l of lebih) expect(l).toBeLessThanOrEqual(0);
  }
});

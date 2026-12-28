import { mkdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { bacaCsv } from '../baca-csv';
import { bukaDiCabang, isiSetahun, simpanLewatApi, siapkan } from './alat';

const ARP = { cabang: 'ARP', namaCabang: 'Cabang Arya Putra' };
const pilih = (page: Page, periode: string) => page.getByRole('tab', { name: periode, exact: true }).click();
const tabelRekap = (page: Page) => page.getByRole('table').first();
const badan = (page: Page) => tabelRekap(page).locator('tbody tr');
const jumlah = (page: Page) => tabelRekap(page).locator('tfoot td');
const untung = (page: Page) => page.locator('.stat-main .stat-value');
/** Kolom kedua (periode) dan kolom terakhir (untung bersih) setiap baris. */
const isiTabel = async (page: Page) =>
  (await badan(page).all()).reduce<Promise<string[][]>>(async (hasil, baris) => {
    const sel = await baris.locator('td').allInnerTexts();
    return [...await hasil, [sel[1] ?? '', sel.at(-1) ?? '']];
  }, Promise.resolve([]));

test('U-09 dan U-17: laba per minggu, lalu CSV empat periode sama dengan layar', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await simpanLewatApi(request, info, tempat, '2026-11-09', 26);
  await simpanLewatApi(request, info, tempat, '2026-11-10', 14, { uangTunai: 40_000, uangQris: 0 });
  await simpanLewatApi(request, info, tempat, '2026-11-16', 8);
  await bukaDiCabang(page, tempat, '/rekap');
  await page.getByLabel('Pilih bulan').fill('2026-11');
  await pilih(page, 'Mingguan');
  await expect(page.getByRole('heading', { name: 'Rekap mingguan' })).toBeVisible();
  await expect.poll(() => isiTabel(page)).toEqual([
    ['26 Okt – 1 Nov 2026', 'Rp0'], ['2–8 Nov 2026', 'Rp0'], ['9–15 Nov 2026', 'Rp40.000'],
    ['16–22 Nov 2026', 'Rp8.000'], ['23–29 Nov 2026', 'Rp0'], ['30 Nov – 6 Des 2026', 'Rp0'],
  ]);
  await expect(untung(page)).toHaveText('Rp48.000');
  await expect(page.locator('.card-head').first()).toContainText('Selisih kas -Rp2.000 · 2 hari belum diperiksa');

  const folder = `test-results/csv-${info.project.name}`;
  mkdirSync(folder, { recursive: true });
  for (const periode of ['Harian', 'Mingguan', 'Bulanan', 'Tahunan']) {
    await pilih(page, periode);
    await expect(page.getByRole('heading', { name: `Rekap ${periode.toLowerCase()}` })).toBeVisible();
    const unduhan = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Unduh CSV' }).click();
    const berkas = await unduhan;
    expect(berkas.suggestedFilename()).toMatch(
      new RegExp(`^rekap-${periode.toLowerCase()}-${tempat.cabang.toLowerCase()}-\\d{4}-\\d\\d-\\d\\d_sd_\\d{4}-\\d\\d-\\d\\d\\.csv$`));
    await expect(page.getByRole('status').filter({ hasText: berkas.suggestedFilename() })).toContainText('CSV diunduh');
    await berkas.saveAs(`${folder}/${periode.toLowerCase()}.csv`);

    const csv = bacaCsv(readFileSync(`${folder}/${periode.toLowerCase()}.csv`, 'utf8'));
    expect(csv.judul).toBe(`REKAP ${periode.toUpperCase()} - ANGKRINGAN PAK KECE`);
    expect(csv.kepala).toMatchObject({ Cabang: `${tempat.namaCabang} (${tempat.cabang})`, Pemeriksaan: expect.stringMatching(/^SEMUA COCOK/) });
    // Kolom yang tampil di layar, berurutan.
    const harian = periode === 'Harian';
    const kolomPeriode = { Harian: 'Tanggal', Mingguan: 'Minggu', Bulanan: 'Bulan', Tahunan: 'Tahun' }[periode] ?? '';
    const kolom = [kolomPeriode, ...(harian ? [] : ['Hari dicatat']), 'Bawa', 'Laku', 'Sisa', 'Setor ke pusat', 'Untung barang',
      'Uang masuk', 'Upah', 'Pengeluaran lain', 'UNTUNG BERSIH'];
    const dariCsv = csv.tabel.B.map((baris) => kolom.map((k) => (baris[k] ?? '').replace(/^(Bulan|Tahun) /, '')));
    const polos = (teks: string) => {
      const isi = teks.trim().replaceAll('–', '-');
      // Layar menulis tanda hubung untuk pengeluaran 0 dan uang yang belum diisi.
      if (isi === '-') return '0';
      return /^-?(Rp)?\d{1,3}(\.\d{3})*$/.test(isi) ? isi.replace('Rp', '').replaceAll('.', '') : isi;
    };
    const dariLayar = await Promise.all((await tabelRekap(page).locator('tbody tr, tfoot tr').all())
      .map(async (tr) => (await tr.locator('td').allInnerTexts()).slice(1).map(polos)));
    expect(dariCsv).toEqual(dariLayar);
    expect(dariCsv.at(-1)?.[0]).toBe('TOTAL');
    expect(dariCsv.at(-1)?.at(-1)).toBe('48000');
  }
});

test('U-13: rekap 365 hari dibuka sepuluh kali', async ({ page, request }, info) => {
  test.slow();
  const tempat = await siapkan(request, info);
  await isiSetahun(tempat, '2025-01-01');
  await bukaDiCabang(page, tempat, '/beranda');
  const lama: number[] = [];
  const denganMembuka: number[] = [];
  for (let i = 0; i < 10; i++) {
    const dibuka = performance.now();
    await page.goto('/rekap');
    await pilih(page, 'Bulanan');
    await expect(page.getByRole('heading', { name: 'Rekap bulanan' })).toBeVisible();
    // Laporan 4.4: diukur sejak periode dipilih sampai angka terakhir terlihat. Layar diperiksa setiap frame, karena
    // `expect` memeriksa dengan jeda sampai satu detik sehingga waktunya akan terbaca lebih lama.
    const dipilih = performance.now();
    await page.getByLabel('Pilih tahun').selectOption('2025');
    await page.waitForFunction(() => document.querySelector('.stat-main .stat-sub')?.textContent === '365 hari dicatat'
      && [...document.querySelectorAll('tbody tr')].some((baris) => /^Mie, Daun, Botok.*Rp4\.562\.500$/.test(baris.textContent ?? '')));
    lama.push(Math.round(performance.now() - dipilih));
    await expect(jumlah(page).last()).toHaveText('Rp33.945.000');
    denganMembuka.push(Math.round(performance.now() - dibuka));
  }
  info.annotations.push({ type: 'M3', description: `${lama.filter((l) => l <= 3000).length} dari 10 paling lama 3 detik. Milidetik: ${lama.join(', ')}` });
  info.annotations.push({ type: 'M3 dengan membuka halaman', description: denganMembuka.join(', ') });
  expect(lama.filter((l) => l <= 3000).length, lama.join(', ')).toBeGreaterThanOrEqual(9);
});

test('U-10: laba akhir dan awal tahun tidak tercampur', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await simpanLewatApi(request, info, tempat, '2025-12-31', 10);
  await simpanLewatApi(request, info, tempat, '2026-01-01', 15);
  await bukaDiCabang(page, tempat, '/rekap');
  await page.getByLabel('Pilih bulan').fill('2025-12');
  await expect.poll(() => isiTabel(page)).toEqual([['Rab, 31 Des 2025', 'Rp10.000']]);
  await page.getByLabel('Pilih bulan').fill('2026-01');
  await expect.poll(() => isiTabel(page)).toEqual([['Kam, 1 Jan 2026', 'Rp15.000']]);
  await expect(untung(page)).toHaveText('Rp15.000');

  await pilih(page, 'Bulanan');
  await page.getByLabel('Pilih tahun').selectOption('2025');
  await expect(badan(page)).toHaveCount(12);
  await expect(badan(page).nth(11).locator('td').last()).toHaveText('Rp10.000');
  await expect(untung(page)).toHaveText('Rp10.000');
  await page.getByLabel('Pilih tahun').selectOption('2026');
  await expect(untung(page)).toHaveText('Rp15.000');
  await expect(badan(page).first().locator('td').last()).toHaveText('Rp15.000');

  await pilih(page, 'Tahunan');
  await expect.poll(async () => (await isiTabel(page)).slice(0, 2)).toEqual([['2025', 'Rp10.000'], ['2026', 'Rp15.000']]);
});

test('data demo November sama dengan aplikasi acuan, dan barisnya membuka catatan', async ({ page }) => {
  await bukaDiCabang(page, ARP, '/rekap');
  await page.getByLabel('Pilih bulan').fill('2026-11');
  await expect(untung(page)).toHaveText('Rp2.864.000');
  await expect(badan(page)).toHaveCount(26);
  await expect(jumlah(page).last()).toHaveText('Rp2.864.000');
  await expect(page.locator('.stat-row')).toContainText('dari 6.109 bawa');
  await expect(page.locator('.stat-row')).toContainText('upah Rp1.300.000 · lain Rp205.000');
  await expect(page.getByRole('table').nth(1).getByRole('row', { name: /^Sate Rp/ })).toContainText('Rp2.619.000');

  // 18 November libur, jadi tidak punya baris.
  await expect(badan(page).filter({ hasText: 'Rab, 18 Nov 2026' })).toHaveCount(0);
  await badan(page).filter({ hasText: 'Kam, 19 Nov 2026' }).locator('td').nth(3).click();
  await expect(page).toHaveURL(/\/catat\?tanggal=2026-11-19$/);
  await page.goBack();
  // Pilihannya masih diingat, dan tautannya bisa dibuka dengan papan ketik.
  await expect(page.getByLabel('Pilih bulan')).toHaveValue('2026-11');
  await page.getByRole('link', { name: 'Jum, 20 Nov 2026' }).press('Enter');
  await expect(page).toHaveURL(/\/catat\?tanggal=2026-11-20$/);
});

test('jawaban lama yang datang terlambat tidak menimpa periode yang dipilih', async ({ page }) => {
  await bukaDiCabang(page, ARP, '/rekap');
  await page.getByLabel('Pilih bulan').fill('2026-11');
  await expect(untung(page)).toHaveText('Rp2.864.000');
  let lepaskan = () => {};
  const tertahan = new Promise<void>((selesai) => { lepaskan = selesai; });
  await page.route('**/api/rekap?periode=mingguan**', async (rute) => {
    const jawaban = await rute.fetch();
    await tertahan;
    await rute.fulfill({ response: jawaban });
  });
  await pilih(page, 'Mingguan');
  await pilih(page, 'Bulanan');
  await expect(page.getByRole('heading', { name: 'Rekap bulanan' })).toBeVisible();
  const terlambat = page.waitForResponse(/periode=mingguan/);
  lepaskan();
  await terlambat;
  await expect(page.getByRole('heading', { name: 'Rekap bulanan' })).toBeVisible();
  await expect(badan(page)).toHaveCount(12);
  await expect(page.getByRole('heading', { name: 'Rekap mingguan' })).toHaveCount(0);
});

test('bulan tanpa catatan, mengganti cabang, dan unduhan yang gagal', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await bukaDiCabang(page, tempat, '/rekap');
  await page.getByLabel('Pilih bulan').fill('2026-11');
  await expect(page.getByText('Belum ada catatan di periode ini.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Per menu' })).toHaveCount(0);
  await expect(page.locator('.card-head').first()).not.toContainText('belum diperiksa');
  await page.getByLabel('Pilih cabang').selectOption('ARP');
  await expect(page.locator('.eyebrow')).toHaveText('Cabang Arya Putra');
  await page.getByLabel('Pilih bulan').fill('2026-11');
  await expect(untung(page)).toHaveText('Rp2.864.000');

  await page.route('**/api/rekap/csv**', (rute) => rute.fulfill({ status: 500, json: { pesan: 'Terjadi kesalahan pada server. Silakan coba lagi.' } }));
  await page.getByRole('button', { name: 'Unduh CSV' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Terjadi kesalahan pada server.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Unduh CSV' })).toBeEnabled();
});

test('halaman rekap tidak melebar keluar layar', async ({ page }) => {
  await bukaDiCabang(page, ARP, '/rekap');
  await page.getByLabel('Pilih bulan').fill('2026-11');
  await expect(badan(page)).toHaveCount(26);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

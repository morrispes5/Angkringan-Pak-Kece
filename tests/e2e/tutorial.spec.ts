import { expect, test } from '@playwright/test';

test('Tutorial: delapan langkah, contoh hitungan, arti kolom, dan tanya jawab', async ({ page }) => {
  await page.goto('/tutorial');
  await expect(page.locator('.step h3')).toHaveText([
    'Pilih cabang', 'Buka Catat Harian', 'Isi Bawa', 'Isi Sisa', 'Upah & pengeluaran', 'Simpan', 'Lihat analisis', 'Unduh CSV',
  ]);
  await expect(page.locator('.kolom-list dt')).toHaveCount(9);
  await expect(page.getByText('Download Excel')).toHaveCount(0);
  const jawaban = page.getByText('Ubah di Data → Menu.');
  await expect(jawaban).toBeHidden();
  await page.getByText('Harga dari pusat naik?').click();
  await expect(jawaban).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/komponen');
});

test('modal menampilkan salah per kolom, lalu berhasil dan memunculkan toast', async ({ page }) => {
  await page.getByRole('button', { name: 'Tambah menu' }).first().click();
  const modal = page.getByRole('dialog', { name: 'Tambah menu' });
  const nama = modal.getByLabel('Nama menu');

  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByText('Nama menu wajib diisi')).toBeVisible();
  await expect(nama).toHaveAttribute('aria-invalid', 'true');

  await nama.fill('bentrok');
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByRole('alert')).toHaveText('Contoh pesan bentrok dari server.');
  await expect(nama).toHaveValue('bentrok');

  await nama.fill('Teh');
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal).toBeHidden();
  await expect(page.getByRole('status').filter({ hasText: 'Menu Teh ditambahkan.' })).toBeVisible();
});

test('modal tertutup lewat Escape dan klik di luar, lalu fokus kembali ke tombol pembuka', async ({ page }) => {
  const pembuka = page.getByRole('button', { name: 'Tambah menu' }).first();
  const modal = page.getByRole('dialog', { name: 'Tambah menu' });

  await pembuka.click();
  await expect(modal).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(pembuka).toBeFocused();

  await pembuka.click();
  await expect(modal).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(modal).toBeHidden();
});

test('toast bisa ditutup sebelum waktunya habis', async ({ page }) => {
  await page.getByRole('button', { name: 'Toast gagal' }).click();
  const toast = page.getByRole('alert').filter({ hasText: 'Catatan tidak tersimpan.' });
  await expect(toast).toBeVisible();
  await toast.getByRole('button', { name: 'Tutup notifikasi' }).click();
  await expect(toast).toHaveCount(0);
});

test('konfirmasi mengembalikan jawaban pengguna', async ({ page }) => {
  const jawaban = page.locator('output');
  await page.getByRole('button', { name: 'Konfirmasi' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Batal' }).click();
  await expect(jawaban).toHaveText('batal');
  await page.getByRole('button', { name: 'Konfirmasi' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Hapus' }).click();
  await expect(jawaban).toHaveText('setuju');
});

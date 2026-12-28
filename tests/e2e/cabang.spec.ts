import { expect, test, type Page } from '@playwright/test';

const kartu = (page: Page, nama: string) => page.getByRole('article').filter({ has: page.getByRole('heading', { name: nama, exact: true }) });

test('U-19 bagian cabang: menambah, memakai, mengubah, dan menghapus cabang', async ({ page }, info) => {
  // Kedua lebar layar berjalan bersamaan pada database yang sama, jadi nama cabangnya dibedakan.
  const kode = `${info.project.name === 'hp' ? 'HP' : 'DT'}${info.retry}`;
  const nama = `Cabang Uji ${kode}`;
  const pilihan = page.getByLabel('Pilih cabang');
  await page.goto('/data/cabang');
  await expect(kartu(page, 'Cabang Arya Putra')).toContainText('134');
  await expect(kartu(page, 'Cabang Arya Putra').getByText('Dipakai')).toBeVisible();

  await page.getByRole('button', { name: 'Tambah cabang' }).click();
  const modal = page.getByRole('dialog', { name: 'Tambah cabang' });
  await expect(modal.getByLabel('Upah harian')).toHaveValue('50000');
  await modal.getByLabel('Kode').fill('arp');
  await modal.getByLabel('Nama cabang').fill(nama);
  await modal.getByLabel('Upah harian').fill('');
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByText('Alamat wajib diisi')).toBeVisible();
  await expect(modal.getByText('Upah harian wajib diisi')).toBeVisible();
  await modal.getByLabel('Alamat').fill('Jl. Uji Coba');
  await modal.getByLabel('Upah harian').fill('60000');
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByRole('alert')).toHaveText("Kode cabang 'ARP' sudah dipakai.");
  await modal.getByLabel('Kode').fill(kode.toLowerCase());
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal).toBeHidden();
  await expect(kartu(page, nama)).toContainText('Rp60.000');

  // Dipakai dari kartu, dan tetap dipilih setelah halaman dimuat ulang.
  await kartu(page, nama).getByRole('button', { name: 'Pakai' }).click();
  await expect(page.getByRole('status').filter({ hasText: `Sekarang di ${nama}.` })).toBeVisible();
  await expect(pilihan).toHaveValue(kode);
  await page.reload();
  await expect(pilihan).toHaveValue(kode);
  await page.goto('/beranda');
  await expect(page.locator('.eyebrow')).toContainText(nama);

  // Berpindah lewat pemilih cabang.
  await pilihan.selectOption('ARP');
  await expect(page.locator('.eyebrow')).toContainText('Cabang Arya Putra');

  await page.goto('/data/cabang');
  await kartu(page, nama).getByRole('button', { name: 'Ubah' }).click();
  const ubah = page.getByRole('dialog', { name: `Ubah ${nama}` });
  await expect(ubah.getByLabel('Kode')).toHaveAttribute('readonly', '');
  await ubah.getByLabel('Nama cabang').fill(`${nama} Baru`);
  await ubah.getByRole('button', { name: 'Simpan' }).click();
  await expect(ubah).toBeHidden();
  await expect(pilihan.getByRole('option', { name: `${nama} Baru` })).toBeAttached();

  await kartu(page, `${nama} Baru`).getByRole('button', { name: 'Hapus' }).click();
  await page.getByRole('dialog', { name: `Hapus ${nama} Baru?` }).getByRole('button', { name: 'Hapus cabang' }).click();
  await expect(kartu(page, `${nama} Baru`)).toHaveCount(0);
  await expect(pilihan.getByRole('option', { name: `${nama} Baru` })).toHaveCount(0);
  // Cabang yang punya catatan tidak punya tombol hapus.
  await expect(kartu(page, 'Cabang Arya Putra').getByRole('button', { name: 'Hapus' })).toHaveCount(0);
});

test('cabang aktif yang sudah tidak ada diganti cabang pertama', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pakkece.cabang', 'HILANG'));
  await page.goto('/data/cabang');
  await expect(page.getByLabel('Pilih cabang')).toHaveValue('ARP');
});

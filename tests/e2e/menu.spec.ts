import { expect, test, type Page } from '@playwright/test';

const baris = (page: Page, teks: string) => page.getByRole('article').filter({ hasText: teks });
const barisKategori = (page: Page, nama: string) =>
  page.locator('.page').getByRole('listitem').filter({ has: page.getByText(nama, { exact: true }) });

// Kedua lebar layar berjalan bersamaan pada database yang sama, jadi kode dan namanya dibedakan.
const tanda = (info: { project: { name: string }; retry: number }) => `${info.project.name.toUpperCase()}${info.retry}`;

test('U-02: kode menu yang sama ditolak, lalu menu diubah dan dihapus', async ({ page }, info) => {
  const kode = `UJI-${tanda(info)}`;
  const nama = `Sate Uji ${tanda(info)}`;
  await page.goto('/data/menu');
  await expect(baris(page, 'MN-002')).toContainText('Sate & Lauk');

  await page.getByRole('button', { name: 'Tambah menu' }).click();
  const modal = page.getByRole('dialog', { name: 'Tambah menu' });
  await expect(modal.getByLabel('Kode')).toHaveValue(/^MN-\d{3}$/);
  await expect(modal.getByRole('radio', { name: 'Lainnya' })).toBeChecked();

  // Isian kosong ditandai di kolomnya.
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByText('Nama menu wajib diisi')).toBeVisible();
  await expect(modal.getByText('Harga jual wajib diisi')).toBeVisible();

  // Pratinjau untung mengikuti ketikan.
  await modal.getByTitle('Sate').click();
  await expect(modal.getByRole('radio', { name: 'Sate' })).toBeChecked();
  await modal.getByLabel('Kode').fill(kode.toLowerCase());
  await modal.getByLabel('Kategori').selectOption('Sate & Lauk');
  await modal.getByLabel('Nama menu').fill(nama);
  await modal.getByLabel('Harga jual').fill('1500');
  await modal.getByLabel('Setor ke pusat').fill('2000');
  await expect(modal.getByText('Harga jual lebih kecil dari setor')).toBeVisible();
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByRole('alert')).toHaveText('Harga jual tidak boleh lebih kecil dari harga beli.');
  await modal.getByLabel('Harga jual').fill('3000');
  await expect(modal.getByText('Untung Rp1.000 / porsi')).toBeVisible();
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal).toBeHidden();
  await expect(page.getByRole('status').filter({ hasText: `${nama} ditambahkan.` })).toBeVisible();
  await expect(baris(page, kode)).toContainText('Rp3.000');

  // Kode yang sama ditolak dan jumlah menunya tetap satu.
  await page.getByRole('button', { name: 'Tambah menu' }).click();
  await modal.getByLabel('Kode').fill(kode);
  await modal.getByLabel('Nama menu').fill(`${nama} Kedua`);
  await modal.getByLabel('Harga jual').fill('3000');
  await modal.getByLabel('Setor ke pusat').fill('2000');
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByRole('alert')).toHaveText(`Kode menu '${kode}' sudah dipakai.`);
  await modal.getByRole('button', { name: 'Batal' }).click();
  await page.reload();
  await expect(baris(page, kode)).toHaveCount(1);

  await baris(page, kode).getByRole('button', { name: 'Ubah' }).click();
  const ubah = page.getByRole('dialog', { name: `Ubah ${nama}` });
  await expect(ubah.getByLabel('Kode')).toHaveAttribute('readonly', '');
  await expect(ubah.getByLabel('Kategori')).toHaveValue('Sate & Lauk');
  await expect(ubah.getByRole('radio', { name: 'Sate' })).toBeChecked();
  await expect(ubah.getByText('Untung Rp1.000 / porsi')).toBeVisible();
  await ubah.getByLabel('Harga jual').fill('3500');
  await ubah.getByRole('button', { name: 'Simpan' }).click();
  await expect(baris(page, kode)).toContainText('Rp1.500');

  await baris(page, kode).getByRole('button', { name: `Hapus ${nama}` }).click();
  await page.getByRole('dialog', { name: `Hapus ${nama}?` }).getByRole('button', { name: 'Hapus menu' }).click();
  await expect(baris(page, kode)).toHaveCount(0);
});

test('menu yang pernah dicatat tidak punya tombol hapus, dan API menolak', async ({ page }) => {
  await page.goto('/data/menu');
  await expect(baris(page, 'MN-002').getByRole('button', { name: 'Ubah' })).toBeVisible();
  await expect(baris(page, 'MN-002').getByRole('button', { name: 'Hapus' })).toHaveCount(0);
  const jawaban = await page.evaluate(() => fetch('/api/menu/MN-002', { method: 'DELETE' }).then(async (r) => [r.status, await r.json()]));
  expect(jawaban).toEqual([409, { pesan: "Menu 'Sate' tidak bisa dihapus karena sudah ada di catatan jualan." }]);
});

test('kategori: tambah, ganti nama beserta menunya, larangan hapus, lalu hapus', async ({ page }, info) => {
  const nama = `Minuman & Es ${tanda(info)}`;
  const kode = `KAT-${tanda(info)}`;
  await page.goto('/data/kategori');
  await expect(barisKategori(page, 'Gorengan & Lainnya')).toContainText('2 menu');
  await expect(barisKategori(page, 'Gorengan & Lainnya').getByRole('button', { name: 'Hapus' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Tambah kategori' }).click();
  const modal = page.getByRole('dialog', { name: 'Tambah kategori' });
  await modal.getByLabel('Nama kategori').fill('Es/Teh');
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByText('Nama kategori tidak boleh memakai garis miring')).toBeVisible();
  await modal.getByLabel('Nama kategori').fill('NASI');
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByRole('alert')).toHaveText("Kategori menu 'NASI' sudah ada.");
  await modal.getByLabel('Nama kategori').fill(nama);
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(barisKategori(page, nama)).toContainText('0 menu');

  const buat = await page.evaluate((isi) => fetch('/api/menu', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(isi),
  }).then((r) => r.status), { kodeMenu: kode, namaKategori: nama, namaMenu: `Es ${kode}`, hargaBeli: 1000, hargaJual: 2000, gambar: 'minuman' });
  expect(buat).toBe(201);
  await page.reload();
  await expect(barisKategori(page, nama)).toContainText('1 menu');
  await expect(barisKategori(page, nama).getByRole('button', { name: 'Hapus' })).toHaveCount(0);

  await barisKategori(page, nama).getByRole('button', { name: 'Ubah' }).click();
  const ubah = page.getByRole('dialog', { name: `Ubah ${nama}` });
  await ubah.getByLabel('Nama kategori').fill(`${nama} Baru`);
  await ubah.getByRole('button', { name: 'Simpan' }).click();
  await expect(barisKategori(page, `${nama} Baru`)).toContainText('1 menu');

  await page.goto('/data/menu');
  await expect(baris(page, kode)).toContainText(`${nama} Baru`);
  await baris(page, kode).getByRole('button', { name: 'Hapus' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Hapus menu' }).click();
  await expect(baris(page, kode)).toHaveCount(0);

  await page.goto('/data/kategori');
  await barisKategori(page, `${nama} Baru`).getByRole('button', { name: 'Hapus' }).click();
  await page.getByRole('dialog', { name: `Hapus kategori ${nama} Baru?` }).getByRole('button', { name: 'Hapus' }).click();
  await expect(barisKategori(page, `${nama} Baru`)).toHaveCount(0);
});

test('halaman menu yang masih kosong mengarahkan ke kategori dulu', async ({ page }) => {
  await page.route('**/api/menu', (rute) => rute.fulfill({ json: [] }));
  await page.route('**/api/kategori', (rute) => rute.fulfill({ json: [] }));
  await page.goto('/data/menu');
  await expect(page.getByRole('heading', { name: 'Belum ada menu' })).toBeVisible();
  await page.getByRole('button', { name: 'Tambah menu' }).click();
  await expect(page.getByRole('alert')).toContainText('Buat kategori menu terlebih dahulu.');
  await page.getByRole('link', { name: 'Buat kategori dulu' }).click();
  await expect(page.getByRole('heading', { name: 'Belum ada kategori' })).toBeVisible();
});

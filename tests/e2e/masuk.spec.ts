import { expect, test, type Page } from '@playwright/test';
import { ALAMAT, SANDI_LAYAR } from './pengaturan';

// Tes di berkas ini mulai tanpa sesi. Alamat IP-nya dibedakan supaya tidak saling menghabiskan jatah percobaan masuk.
test.use({ storageState: { cookies: [], origins: [] } });
let nomor = 0;
test.beforeEach(async ({ context }, { parallelIndex, workerIndex }) => {
  nomor += 1;
  await context.setExtraHTTPHeaders({ 'x-forwarded-for': `10.${parallelIndex}.${workerIndex % 250}.${nomor}` });
});

const judul = (page: Page) => page.getByRole('heading', { level: 1 });

async function isiMasuk(page: Page, username: string, password: string) {
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
}

test('U-01: masuk, keluar, lalu rekap meminta masuk lagi', async ({ page }) => {
  await page.goto('/masuk');
  await expect(page.getByLabel('Username')).toBeFocused();
  await isiMasuk(page, 'admin', SANDI_LAYAR);
  await expect(page).toHaveURL(/\/beranda$/);
  await expect(page.getByRole('status').filter({ hasText: 'Selamat datang, Admin Demo!' })).toBeVisible();
  await page.goto('/rekap');
  await expect(judul(page)).toHaveText('Rekap Untung');

  await page.getByRole('button', { name: 'Keluar' }).click();
  await page.getByRole('button', { name: 'Ya, keluar' }).click();
  await expect(page).toHaveURL(/\/masuk$/);

  await page.goto('/rekap');
  await expect(page).toHaveURL(/\/masuk$/);
  await expect(judul(page)).toHaveText('Masuk');
  await expect(page.locator('.shell')).toHaveCount(0);
  // Setelah masuk lagi, halaman yang tadi dituju langsung terbuka.
  await isiMasuk(page, 'admin', SANDI_LAYAR);
  await expect(page).toHaveURL(/\/rekap$/);
});

test('tetap masuk setelah peramban ditutup', async ({ page, context, browser }) => {
  await page.goto('/masuk');
  await isiMasuk(page, 'pengelola', SANDI_LAYAR);
  await expect(page).toHaveURL(/\/beranda$/);

  const [kuki, ...lain] = await context.cookies();
  expect(lain).toEqual([]);
  expect(kuki).toMatchObject({ httpOnly: true, sameSite: 'Lax' });
  // Cookie tanpa masa berlaku hilang saat peramban ditutup. Yang ini bertahan 90 hari.
  const hari = ((kuki?.expires ?? 0) - Date.now() / 1000) / 86_400;
  expect(Math.round(hari)).toBe(90);
  expect(await page.evaluate(() => document.cookie)).toBe('');

  const keadaan = await context.storageState();
  await context.close();
  const baru = await browser.newContext({ storageState: keadaan, baseURL: ALAMAT });
  const halaman = await baru.newPage();
  await halaman.goto('/');
  await expect(judul(halaman)).toContainText('Pengelola Demo');
  // Alamat masuk tidak menampilkan formulir kepada yang sudah masuk.
  await halaman.goto('/masuk');
  await expect(halaman).toHaveURL(/\/beranda$/);
  await baru.close();
});

test('U-14: tanpa sesi, halaman dan API menolak membaca dan menyimpan', async ({ page, request }) => {
  for (const jalur of ['/rekap', '/catat?tanggal=2026-11-30']) {
    await page.goto(jalur);
    await expect(page).toHaveURL(/\/masuk$/);
    await expect(page.locator('.shell')).toHaveCount(0);
  }
  const baca = await request.get('/api/harian?tanggal=2026-11-30');
  const simpan = await request.put('/api/harian', { data: { tanggal: '2026-11-30' }, headers: { origin: ALAMAT } });
  expect([baca.status(), simpan.status()]).toEqual([401, 401]);
});

test('kata sandi salah: pesan muncul, kotak sandi kosong dan terpilih', async ({ page }) => {
  await page.goto('/masuk');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page.getByRole('alert')).toHaveText('Username dan password wajib diisi.');

  await isiMasuk(page, 'admin', 'salah-sekali');
  await expect(page.getByRole('alert')).toHaveText('Username atau password salah.');
  const sandi = page.getByLabel('Password', { exact: true });
  await expect(sandi).toHaveValue('');
  await expect(sandi).toBeFocused();
  await expect(page.getByLabel('Username')).toHaveValue('admin');
});

test('tombol Lihat menampilkan kata sandi', async ({ page }) => {
  await page.goto('/masuk');
  const sandi = page.getByLabel('Password', { exact: true });
  await sandi.fill('rahasia');
  await page.getByRole('button', { name: 'Tampilkan password' }).click();
  await expect(sandi).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Sembunyikan password' }).click();
  await expect(sandi).toHaveAttribute('type', 'password');
});

test('server yang tidak bisa dihubungi diberitahukan di halaman masuk', async ({ page }) => {
  await page.route('**/api/**', (rute) => rute.abort());
  await page.goto('/beranda');
  await expect(page.getByRole('alert')).toHaveText('Tidak bisa terhubung ke server. Pastikan aplikasi sedang berjalan.');
});

test('U-20: akun baru bisa masuk, dan tidak bisa menghapus akunnya sendiri', async ({ page }, info) => {
  const username = `kasir.${info.project.name}.${info.retry}`;
  await page.goto('/masuk');
  await isiMasuk(page, 'admin', SANDI_LAYAR);
  await expect(page).toHaveURL(/\/beranda$/);
  await page.goto('/data/admin');
  await page.getByRole('button', { name: 'Tambah admin' }).click();
  const modal = page.getByRole('dialog', { name: 'Tambah admin' });

  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByText('Username wajib diisi')).toBeVisible();
  await expect(modal.getByText('Nama lengkap wajib diisi')).toBeVisible();

  await modal.getByLabel('Username').fill('ADMIN');
  await modal.getByLabel('Nama lengkap').fill('Kasir Uji');
  await modal.getByLabel('Password').fill('tujuh77');
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByRole('alert')).toHaveText('Password minimal 8 karakter.');
  await modal.getByLabel('Password').fill('sandi-kasir');
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal.getByRole('alert')).toHaveText("Username 'admin' sudah dipakai.");

  await modal.getByLabel('Username').fill(username);
  await modal.getByRole('button', { name: 'Tambah' }).click();
  await expect(modal).toBeHidden();
  const baris = page.getByRole('listitem').filter({ hasText: `@${username}` });
  await expect(baris).toContainText('0 hari dicatat');

  // Masuk dengan akun baru: barisnya sendiri tidak punya tombol hapus, dan API menolak.
  await page.getByRole('button', { name: 'Keluar' }).click();
  await page.getByRole('button', { name: 'Ya, keluar' }).click();
  await isiMasuk(page, username, 'sandi-kasir');
  await expect(page).toHaveURL(/\/data\/admin$/);
  await expect(baris.getByText('Anda')).toBeVisible();
  await expect(baris.getByRole('button', { name: 'Hapus' })).toHaveCount(0);
  const hapus = await page.evaluate((u) => fetch(`/api/admin/${u}`, { method: 'DELETE' }).then(async (r) => [r.status, await r.json()]), username);
  expect(hapus).toEqual([409, { pesan: 'Akun yang sedang dipakai login tidak bisa dihapus.' }]);

  // Mengganti kata sandi sendiri mengakhiri sesi di semua perangkat, termasuk yang ini.
  await baris.getByRole('button', { name: 'Ubah' }).click();
  const ubah = page.getByRole('dialog', { name: `Ubah @${username}` });
  await expect(ubah.getByLabel('Username')).toHaveAttribute('readonly', '');
  await ubah.getByLabel('Password baru (boleh kosong)').fill('sandi-kasir-baru');
  await ubah.getByRole('button', { name: 'Simpan' }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  await expect(page.getByRole('alert').first()).toHaveText('Sesi berakhir. Silakan login terlebih dahulu.');

  // Admin lain menghapusnya.
  await isiMasuk(page, 'admin', SANDI_LAYAR);
  await baris.getByRole('button', { name: `Hapus ${username}` }).click();
  await page.getByRole('dialog', { name: `Hapus admin @${username}?` }).getByRole('button', { name: 'Hapus admin' }).click();
  await expect(baris).toHaveCount(0);
});

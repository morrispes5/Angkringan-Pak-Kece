import { expect, test, type Page } from '@playwright/test';

const HALAMAN = [
  { jalur: '/catat', judul: 'Catat Harian', nav: 'Catat Harian' },
  { jalur: '/analisis', judul: 'Analisis Untung', nav: 'Analisis', tab: 'Per bulan & hari' },
  { jalur: '/rekap', judul: 'Rekap Untung', nav: 'Analisis', tab: 'Rekap mingguan / tahunan' },
  { jalur: '/data/menu', judul: 'Menu', nav: 'Data', tab: 'Menu' },
  { jalur: '/data/kategori', judul: 'Kategori', nav: 'Data', tab: 'Kategori' },
  { jalur: '/data/cabang', judul: 'Cabang', nav: 'Data', tab: 'Cabang' },
  { jalur: '/data/admin', judul: 'Admin', nav: 'Data', tab: 'Admin' },
  { jalur: '/tutorial', judul: 'Tutorial', nav: 'Tutorial' },
];

const navUtama = (page: Page) => page.getByRole('navigation', { name: 'Menu utama' });
const judul = (page: Page) => page.getByRole('heading', { level: 1 });

for (const { jalur, judul: teks, nav, tab } of HALAMAN) {
  test(`${jalur} berjudul "${teks}" dan menyalakan menu ${nav}`, async ({ page }) => {
    await page.goto(jalur);
    await expect(judul(page)).toHaveText(teks);
    await expect(navUtama(page).locator('[aria-current=page]')).toHaveText(nav);

    const sub = page.getByRole('navigation', { name: 'Sub menu' });
    if (tab) await expect(sub.locator('[aria-current=page]')).toHaveText(tab);
    else await expect(sub).toHaveCount(0);

    const lebihLebar = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(lebihLebar).toBe(0);
  });
}

test('beranda menyapa sesuai jam Jakarta dan menampilkan tanggal serta cabang', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-28T10:00:00+07:00'));
  await page.goto('/beranda');
  await expect(judul(page)).toHaveText('Selamat pagi, Admin Demo');
  await expect(page.getByText('Senin, 28 Desember 2026 · Cabang Arya Putra')).toBeVisible();
});

test('alamat kosong dan alamat yang tidak dikenal membuka beranda', async ({ page }) => {
  for (const jalur of ['/', '/tidak-ada', '/data']) {
    await page.goto(jalur);
    await expect(page).toHaveURL(/\/beranda$/);
    await expect(judul(page)).toContainText('Selamat');
  }
});

test('semua menu utama dan sub menu bisa dibuka dengan klik', async ({ page }) => {
  await page.goto('/beranda');
  for (const [menu, teks] of [['Catat Harian', 'Catat Harian'], ['Analisis', 'Analisis Untung'], ['Data', 'Menu'], ['Tutorial', 'Tutorial']] as const) {
    await navUtama(page).getByRole('link', { name: menu }).click();
    await expect(judul(page)).toHaveText(teks);
  }
  await navUtama(page).getByRole('link', { name: 'Data' }).click();
  await page.getByRole('navigation', { name: 'Sub menu' }).getByRole('link', { name: 'Admin' }).click();
  await expect(judul(page)).toHaveText('Admin');
});

test('navigasi di kiri pada layar lebar dan di bawah pada ponsel', async ({ page, viewport }) => {
  await page.goto('/beranda');
  const kotak = await navUtama(page).boundingBox();
  if (!kotak || !viewport) throw new Error('Navigasi tidak terlihat.');
  if (viewport.width < 900) {
    expect(kotak.y + kotak.height).toBe(viewport.height);
    expect(kotak.width).toBe(viewport.width);
  } else {
    expect(kotak.x + kotak.width).toBeLessThan(248);
  }
});

test('header tidak melar walau isi halaman pendek', async ({ page, viewport }) => {
  await page.goto('/data/kategori');
  await expect(judul(page)).toHaveText('Kategori');
  const kotak = await page.locator('.side').boundingBox();
  // Di layar lebar bilah samping memang setinggi layar. Di ponsel tingginya sama dengan halaman panjang di acuan.
  if (viewport && viewport.width < 900) expect(Math.round(kotak?.height ?? 0)).toBe(67);
  else expect(kotak?.height).toBe(viewport?.height);
});

test('pilihan "Kelola cabang" membuka halaman Cabang dan pilihan cabang tidak berubah', async ({ page }) => {
  await page.goto('/beranda');
  const pilihan = page.getByLabel('Pilih cabang');
  await pilihan.selectOption({ label: '+ Kelola cabang…' });
  await expect(page).toHaveURL(/\/data\/cabang$/);
  await expect(pilihan).toHaveValue('ARP');
});

test('tombol Keluar meminta konfirmasi dulu, dan Batal tidak mengakhiri sesi', async ({ page }) => {
  await page.goto('/beranda');
  await page.getByRole('button', { name: 'Keluar' }).click();
  const dialog = page.getByRole('dialog', { name: 'Keluar?' });
  await dialog.getByRole('button', { name: 'Batal' }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(page).toHaveURL(/\/beranda$/);
  await expect(judul(page)).toContainText('Admin Demo');
  // "Ya, keluar" diuji di masuk.spec.ts (U-01), karena sesi di sini dipakai bersama tes lain.
});

test('target sentuh di kerangka minimal 44 piksel', async ({ page }) => {
  await page.goto('/data/menu');
  await expect(judul(page)).toHaveText('Menu');
  // Diukur dari daerah yang benar-benar menerima sentuhan, bukan dari ukuran yang terlihat.
  const terlaluKecil = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.shell a, .shell button, .shell select')]
      .filter((el) => el.getClientRects().length > 0)
      .filter((el) => {
        // Yang berada di luar layar perlu digulir dulu supaya titiknya bisa diperiksa.
        el.scrollIntoView({ block: 'center' });
        const { x, y, width, height } = el.getBoundingClientRect();
        const [cx, cy] = [x + width / 2, y + height / 2];
        return [[-21.5, 0], [21.5, 0], [0, -21.5], [0, 21.5]].some(([dx = 0, dy = 0]) => !el.contains(document.elementFromPoint(cx + dx, cy + dy)));
      })
      .map((el) => el.getAttribute('aria-label') ?? el.textContent),
  );
  expect(terlaluKecil).toEqual([]);
});

test('fokus papan ketik terlihat', async ({ page }) => {
  await page.goto('/beranda');
  await expect(judul(page)).toContainText('Selamat');
  await page.keyboard.press('Tab');
  const garis = await page.evaluate(() => {
    const gaya = getComputedStyle(document.activeElement ?? document.body);
    return { kelas: document.activeElement?.className, lebar: gaya.outlineWidth, jenis: gaya.outlineStyle };
  });
  expect(garis).toEqual({ kelas: 'brand', lebar: '3px', jenis: 'solid' });
});

test('memakai huruf Plus Jakarta Sans dari paket sendiri, tanpa permintaan ke luar', async ({ page, baseURL }) => {
  const keLuar: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL ?? '') && !r.url().startsWith('data:')) keLuar.push(r.url());
  });
  await page.goto('/beranda');
  await expect(judul(page)).toContainText('Selamat');
  expect(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check("800 28px 'Plus Jakarta Sans'")))).toBe(true);
  expect(keLuar).toEqual([]);
});

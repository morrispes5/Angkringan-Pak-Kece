import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { hariIni, tambahHari } from '../../shared/domain/tanggal';
import type { CatatanHarian } from '../../shared/kontrak/jawaban';
import { rupiah } from '../../src/lib/format';
import { kirim, siapkan, type Tempat } from './alat';

async function buka(page: Page, tempat: Tempat, tanggal: string) {
  await page.addInitScript((kode) => localStorage.setItem('pakkece.cabang', kode), tempat.cabang);
  await page.goto(`/catat?tanggal=${tanggal}`);
  await expect(page.locator('.eyebrow')).toHaveText(tempat.namaCabang);
  await expect(tombolSimpan(page)).toBeVisible();
}

const tombolSimpan = (page: Page) => page.getByRole('button', { name: /^(Simpan|Coba lagi)$/ });
const porsi = (page: Page, kolom: 'Bawa' | 'Sisa', menu: string) => page.getByLabel(`${kolom} ${menu}`, { exact: true });
const kartu = (page: Page, menu: string) => page.getByRole('article').filter({ has: page.getByRole('heading', { name: menu, exact: true }) });
const rincian = (page: Page, label: string) =>
  page.locator('.rincian-hasil > div').filter({ has: page.getByText(label, { exact: true }) }).locator('dd');
const bersih = (page: Page) => page.locator('.sumbar .big strong');
const lencana = (page: Page) => page.locator('.date-nav .badge');
const cekUang = (page: Page) => page.locator('.cek-uang');
const uang = (page: Page, label: string) => page.getByLabel(label, { exact: true });

async function isi(page: Page, menu: string, bawa: string, sisa: string) {
  await porsi(page, 'Bawa', menu).fill(bawa);
  await porsi(page, 'Sisa', menu).fill(sisa);
}

/** Contoh PRD bagian 6: sate 40/10, nasi 25/5, upah 25.000, arang 7.000. Laba 28.000. */
async function isiContoh(page: Page, { sate, nasi }: Tempat) {
  await isi(page, sate, '40', '10');
  await isi(page, nasi, '25', '5');
  await expect(uang(page, 'Upah harian')).toHaveValue('25000');
  await uang(page, 'Pengeluaran lain').fill('7000');
  await uang(page, 'Untuk apa').fill('Arang');
}

async function simpan(page: Page, laba: string) {
  await tombolSimpan(page).click();
  await expect(page.getByRole('status').filter({ hasText: `Untung bersih ${laba}.` }).last()).toBeVisible();
  await expect(lencana(page)).toHaveText('Tersimpan');
}

async function catatanDi(request: APIRequestContext, cabang: string, tanggal: string): Promise<CatatanHarian> {
  return (await request.get(`/api/harian?tanggal=${tanggal}`, { headers: { 'X-Cabang': cabang } })).json();
}

const jumlahHari = async (request: APIRequestContext, cabang: string) =>
  ((await (await request.get('/api/cabang')).json()) as { kodeCabang: string; jumlahHari: number }[])
    .find((c) => c.kodeCabang === cabang)?.jumlahHari;

test('U-03: sisa lebih dari bawa ditandai, dan tanggal besok ditolak', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, hariIni());
  await isi(page, tempat.sate, '40', '41');
  await expect(porsi(page, 'Sisa', tempat.sate)).toHaveAttribute('aria-invalid', 'true');
  await expect(kartu(page, tempat.sate)).toContainText('Sisa lebih dari bawa');
  await expect(tombolSimpan(page)).toBeDisabled();

  // Tanggal besok tidak bisa dibuka, baik lewat tombol maupun alamat.
  await expect(page.getByRole('button', { name: 'Hari berikutnya' })).toBeDisabled();
  await expect(page.getByLabel('Pilih tanggal')).toHaveAttribute('max', hariIni());

  // Bila jam perangkat lebih cepat sehari, server yang menolak dan kolom tanggalnya ditandai.
  await isi(page, tempat.sate, '40', '10');
  await simpan(page, 'Rp5.000');
  await page.clock.setFixedTime(new Date(Date.now() + 24 * 60 * 60 * 1000));
  await page.goto(`/catat?tanggal=${tambahHari(hariIni(), 1)}`);
  await isi(page, tempat.sate, '40', '10');
  await tombolSimpan(page).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Tanggal tidak boleh lebih dari hari ini.' })).toBeVisible();
  await expect(page.getByLabel('Pilih tanggal')).toHaveAttribute('aria-invalid', 'true');
  await expect(porsi(page, 'Bawa', tempat.sate)).toHaveValue('40');
  expect(await jumlahHari(request, tempat.cabang)).toBe(1);
});

test('U-04 dan U-05: contoh PRD, lalu satu pengeluaran dipecah dua', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-03-10');
  await expect(lencana(page)).toHaveText('Belum dicatat');
  await isiContoh(page, tempat);
  await expect(kartu(page, tempat.sate)).toContainText('Laku 30');
  await expect(kartu(page, tempat.sate)).toContainText('+Rp30.000');
  const periksa = async () => {
    await expect(rincian(page, 'Omzet')).toHaveText('Rp190.000');
    await expect(rincian(page, 'Setor ke pusat')).toHaveText('-Rp130.000');
    await expect(rincian(page, 'Untung barang')).toHaveText('Rp60.000');
    await expect(rincian(page, 'Upah dan pengeluaran lain')).toHaveText('-Rp32.000');
    await expect(rincian(page, 'Untung bersih')).toHaveText('Rp28.000');
    await expect(bersih(page)).toHaveText('Rp28.000');
  };
  await periksa();
  await simpan(page, 'Rp28.000');
  await page.reload();
  await periksa();
  await expect(porsi(page, 'Sisa', tempat.nasi)).toHaveValue('5');

  await uang(page, 'Pengeluaran lain').fill('5000');
  await page.getByRole('button', { name: 'Tambah pengeluaran' }).click();
  await uang(page, 'Pengeluaran lain 2').fill('2000');
  await uang(page, 'Untuk apa 2').fill('Parkir');
  await periksa();
  await simpan(page, 'Rp28.000');
  const { pengeluaranLain, ringkasan } = await catatanDi(request, tempat.cabang, '2025-03-10');
  expect(pengeluaranLain).toEqual([{ keterangan: 'Arang', nominal: 5000 }, { keterangan: 'Parkir', nominal: 2000 }]);
  expect(ringkasan).toMatchObject({ pengeluaran: 32_000, untungBersih: 28_000 });

  // Menghapus baris, lalu baris yang ditulis tanpa nominal diminta dilengkapi.
  await page.getByRole('button', { name: 'Hapus pengeluaran lain 1' }).click();
  await expect(uang(page, 'Untuk apa')).toHaveValue('Parkir');
  await uang(page, 'Pengeluaran lain').fill('');
  await tombolSimpan(page).click();
  await expect(page.getByText('Nominal wajib diisi').first()).toBeVisible();
  await expect(uang(page, 'Pengeluaran lain')).toBeFocused();
});

test('U-06: QRIS kosong tetap belum diperiksa, lalu QRIS 0 menjadi pas', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-03-11');
  await isiContoh(page, tempat);
  await expect(cekUang(page)).toHaveText('Belum diperiksa · harusnya ada Rp190.000');
  await uang(page, 'Uang tunai').fill('190000');
  await expect(cekUang(page)).toContainText('Belum diperiksa');
  await simpan(page, 'Rp28.000');
  await page.reload();
  await expect(uang(page, 'Uang QRIS')).toHaveValue('');
  await expect(uang(page, 'Uang tunai')).toHaveValue('190000');
  await expect(cekUang(page)).toContainText('Belum diperiksa');

  await uang(page, 'Uang QRIS').fill('0');
  await expect(cekUang(page)).toHaveText('Pas Rp190.000');
  await expect(bersih(page)).toHaveText('Rp28.000');
  await simpan(page, 'Rp28.000');
  await page.reload();
  await expect(uang(page, 'Uang QRIS')).toHaveValue('0');
  await expect(cekUang(page)).toHaveText('Pas Rp190.000');
  await uang(page, 'Uang tunai').fill('188000');
  await expect(cekUang(page)).toHaveText('Kurang Rp2.000');
});

test('U-07 dan U-08: koreksi sisa, lalu harga menu yang diubah tidak mengubah catatan lama', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  // Menu sendiri, karena harganya diubah di tengah tes.
  const sate = `Sate Harga ${info.project.name}${info.retry}`;
  const kode = `HRG-${info.project.name}${info.retry}`.toUpperCase();
  expect((await kirim(request, '/menu', { kodeMenu: kode, namaKategori: 'Sate & Lauk', namaMenu: sate, hargaJual: 3000, hargaBeli: 2000, gambar: 'sate' })).status()).toBe(201);
  await buka(page, tempat, '2025-03-12');
  await isiContoh(page, { ...tempat, sate });
  await simpan(page, 'Rp28.000');
  await porsi(page, 'Sisa', sate).fill('12');
  await expect(kartu(page, sate)).toContainText('Laku 28');
  await simpan(page, 'Rp26.000');
  expect(await jumlahHari(request, tempat.cabang)).toBe(1);

  await page.goto('/data/menu');
  await page.getByRole('article').filter({ hasText: kode }).getByRole('button', { name: 'Ubah' }).click();
  await page.getByLabel('Harga jual').fill('3500');
  await page.getByRole('dialog').getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByRole('article').filter({ hasText: kode })).toContainText('Rp3.500');

  await page.goto('/catat?tanggal=2025-03-12');
  await expect(kartu(page, sate)).toContainText('Rp3.000');
  await expect(bersih(page)).toHaveText('Rp26.000');
  await page.goto('/catat?tanggal=2025-03-13');
  await expect(kartu(page, sate)).toContainText('Rp3.500');
});

test('U-11: sepuluh nilai sisa menghasilkan sepuluh laba yang tepat, di layar dan di server', async ({ page, request }, info) => {
  test.slow();
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-03-14');
  await uang(page, 'Upah harian').fill('10000');
  await porsi(page, 'Bawa', tempat.sate).fill('40');
  const tepat: string[] = [];
  for (const [sisa, laba] of [
    [0, 30_000], [5, 25_000], [10, 20_000], [15, 15_000], [20, 10_000], [25, 5000], [30, 0], [35, -5000], [39, -9000], [40, -10_000],
  ] as const) {
    await porsi(page, 'Sisa', tempat.sate).fill(String(sisa));
    await expect(bersih(page)).toHaveText(rupiah(laba));
    const jawaban = page.waitForResponse((r) => r.request().method() === 'PUT');
    await tombolSimpan(page).click();
    const hasil = await (await jawaban).json() as CatatanHarian;
    expect(hasil.ringkasan.untungBersih, `sisa ${sisa}`).toBe(laba);
    await expect(tombolSimpan(page)).toBeEnabled();
    tepat.push(`${sisa}=${laba}`);
  }
  info.annotations.push({ type: 'M1', description: `${tepat.length} dari 10 tepat: ${tepat.join(', ')}` });
  expect(await jumlahHari(request, tempat.cabang)).toBe(1);
});

test('U-15: jaringan putus setelah mengirim, lalu kirim ulang, lima tanggal', async ({ page, request }, info) => {
  test.slow();
  const tempat = await siapkan(request, info);
  let putuskan = false;
  await page.route('**/api/harian', async (rute) => {
    if (rute.request().method() !== 'PUT' || !putuskan) return rute.continue();
    // Server sudah menerima dan menyimpan, tetapi jawabannya tidak pernah sampai.
    putuskan = false;
    await rute.fetch();
    await rute.abort('connectionreset');
  });
  for (const tanggal of ['2025-03-17', '2025-03-18', '2025-03-19', '2025-03-20', '2025-03-21']) {
    await buka(page, tempat, tanggal);
    await isiContoh(page, tempat);
    putuskan = true;
    await page.getByRole('button', { name: 'Simpan', exact: true }).click();
    await expect(page.locator('.sumbar').getByRole('alert')).toContainText('Isian masih ada di sini.');
    await expect(lencana(page)).toHaveText('Belum dicatat');
    await expect(porsi(page, 'Bawa', tempat.sate)).toHaveValue('40');
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    await expect(lencana(page)).toHaveText('Tersimpan');
    expect(await catatanDi(request, tempat.cabang, tanggal)).toMatchObject({
      pengeluaranLain: [{ keterangan: 'Arang', nominal: 7000 }],
      ringkasan: { bawa: 65, laku: 50, sisa: 15, omzet: 190_000, upah: 25_000, untungBersih: 28_000 },
    });
  }
  expect(await jumlahHari(request, tempat.cabang)).toBe(5);
});

test('U-16: catatan 26 Oktober 2026', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2026-10-26');
  for (const [menu, bawa, sisa] of [
    ['Nasi', '35', '12'], ['Sate', '105', '39'], ['Bacem', '15', '9'], ['Gorengan', '10', '0'], ['Kepala', '5', '2'],
    ['Mie, Daun, Botok', '15', '7'],
  ] as const) await isi(page, menu, bawa, sisa);
  await uang(page, 'Upah harian').fill('50000');
  await uang(page, 'Pengeluaran lain').fill('50000');
  await uang(page, 'Untuk apa').fill('Beli areng');
  await uang(page, 'Uang QRIS').fill('320000');
  await uang(page, 'Uang tunai').fill('135000');
  await expect(rincian(page, 'Omzet')).toHaveText('Rp350.000');
  await expect(rincian(page, 'Setor ke pusat')).toHaveText('-Rp241.000');
  await expect(cekUang(page)).toHaveText('Lebih Rp105.000');
  await simpan(page, 'Rp9.000');
});

test('U-19: catatan di cabang kedua tidak muncul di cabang lain', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-03-24');
  await isiContoh(page, tempat);
  await simpan(page, 'Rp28.000');
  await page.getByLabel('Pilih cabang').selectOption('ARP');
  await expect(page.locator('.eyebrow')).toHaveText('Cabang Arya Putra');
  await expect(lencana(page)).toHaveText('Belum dicatat');
  await expect(porsi(page, 'Bawa', tempat.sate)).toHaveValue('');
  await page.getByLabel('Pilih cabang').selectOption(tempat.cabang);
  await expect(bersih(page)).toHaveText('Rp28.000');
});

test('sisa yang belum diisi ditanyakan, tidak dianggap 0', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-03-25');
  await porsi(page, 'Bawa', tempat.sate).fill('40');
  await expect(kartu(page, tempat.sate)).toContainText('Sisa belum diisi');
  await expect(page.locator('.sumbar .big')).toContainText('Sisa belum lengkap');
  await tombolSimpan(page).click();
  await expect(kartu(page, tempat.sate)).toContainText('Isi sisa. Ketik 0 bila habis.');
  const sisa = porsi(page, 'Sisa', tempat.sate);
  await expect(sisa).toBeFocused();
  await expect(sisa).toHaveAttribute('aria-invalid', 'true');
  expect(await jumlahHari(request, tempat.cabang)).toBe(0);

  // Tombol kurang pada kotak kosong menulis 0, artinya habis.
  await page.getByRole('button', { name: `Kurangi sisa ${tempat.sate}` }).click();
  await expect(sisa).toHaveValue('0');
  await expect(kartu(page, tempat.sate)).toContainText('Laku 40');
  await simpan(page, 'Rp15.000');
});

test('tanpa bawa berarti libur: tidak bisa disimpan dan upah tidak dihitung', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-03-26');
  await expect(tombolSimpan(page)).toBeDisabled();
  await expect(page.locator('.sumbar .big')).toHaveText('Libur, upah tidak dihitungRp0');
  await page.getByRole('button', { name: `Tambah bawa ${tempat.sate}` }).click();
  await expect(porsi(page, 'Bawa', tempat.sate)).toHaveValue('1');
  await expect(tombolSimpan(page)).toBeEnabled();
  await page.getByRole('button', { name: `Kurangi bawa ${tempat.sate}` }).click();
  await expect(porsi(page, 'Bawa', tempat.sate)).toHaveValue('');
  await expect(tombolSimpan(page)).toBeDisabled();
});

test('Enter pindah ke kotak berikutnya dan tidak menyimpan', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-03-27');
  await porsi(page, 'Bawa', tempat.sate).fill('4');
  await page.keyboard.press('Enter');
  await expect(porsi(page, 'Sisa', tempat.sate)).toBeFocused();
  await page.keyboard.type('Rp1');
  await expect(porsi(page, 'Sisa', tempat.sate)).toHaveValue('1');
  await page.keyboard.press('Enter');
  await expect(porsi(page, 'Bawa', tempat.nasi)).toBeFocused();
  await uang(page, 'Uang tunai').press('Enter');
  await expect(lencana(page)).toHaveText('Belum dicatat');
  expect(await jumlahHari(request, tempat.cabang)).toBe(0);
});

test('isian yang belum disimpan dijaga saat pindah tanggal, halaman, dan cabang', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-03-28');
  await isi(page, tempat.sate, '7', '1');
  const tanya = page.getByRole('dialog', { name: 'Isian belum disimpan' });
  const batal = async () => {
    await expect(tanya).toBeVisible();
    await tanya.getByRole('button', { name: 'Batal' }).click();
    await expect(tanya).toBeHidden();
    await expect(porsi(page, 'Bawa', tempat.sate)).toHaveValue('7');
    await expect(page).toHaveURL(/tanggal=2025-03-28$/);
  };
  await page.getByRole('button', { name: 'Hari sebelumnya' }).click();
  await batal();
  await page.getByRole('link', { name: 'Tutorial' }).click();
  await batal();
  await page.getByLabel('Pilih cabang').selectOption('ARP');
  await batal();
  await expect(page.getByLabel('Pilih cabang')).toHaveValue(tempat.cabang);
  await page.getByRole('button', { name: 'Keluar' }).click();
  await batal();
  const dialog = page.waitForEvent('dialog');
  await page.close({ runBeforeUnload: true });
  expect((await dialog).type()).toBe('beforeunload');
  await (await dialog).dismiss();

  await page.getByRole('button', { name: 'Hari sebelumnya' }).click();
  await tanya.getByRole('button', { name: 'Buang isian' }).click();
  await expect(page).toHaveURL(/tanggal=2025-03-27$/);
  await expect(porsi(page, 'Bawa', tempat.sate)).toHaveValue('');
  // Tanpa perubahan, atau setelah perubahannya dikembalikan, tidak ada pertanyaan.
  await porsi(page, 'Bawa', tempat.sate).fill('5');
  await porsi(page, 'Bawa', tempat.sate).fill('');
  await page.getByRole('button', { name: 'Hari sebelumnya' }).click();
  await expect(page).toHaveURL(/tanggal=2025-03-26$/);
});

test('"Buang isian" benar-benar membuang: tidak menyimpan catatan baru dan tidak mengubah yang lama', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  const buang = page.getByRole('dialog', { name: 'Isian belum disimpan' }).getByRole('button', { name: 'Buang isian' });
  let kiriman = 0;
  page.on('request', (r) => {
    if (r.method() === 'PUT') kiriman += 1;
  });
  await buka(page, tempat, '2025-04-08');
  await isiContoh(page, tempat);
  await page.getByRole('button', { name: 'Hari sebelumnya' }).click();
  await buang.click();
  await expect(porsi(page, 'Bawa', tempat.sate)).toHaveValue('');
  expect(await jumlahHari(request, tempat.cabang)).toBe(0);

  // Koreksi yang dibuang juga tidak boleh menimpa catatan yang sudah tersimpan.
  await page.goto('/catat?tanggal=2025-04-08');
  await isiContoh(page, tempat);
  await simpan(page, 'Rp28.000');
  await porsi(page, 'Sisa', tempat.sate).fill('12');
  await page.getByRole('link', { name: 'Tutorial' }).click();
  await buang.click();
  await expect(page.getByRole('heading', { name: 'Tutorial' })).toBeVisible();
  expect((await catatanDi(request, tempat.cabang, '2025-04-08')).ringkasan.untungBersih).toBe(28_000);
  expect(kiriman).toBe(1);
});

test('pindah tanggal selagi menyimpan: jawaban yang datang belakangan tidak mengganggu halaman baru', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-04-10');
  await isiContoh(page, tempat);
  let lepaskan = () => {};
  const tertahan = new Promise<void>((selesai) => { lepaskan = selesai; });
  await page.route('**/api/harian', async (rute) => {
    const jawaban = await rute.fetch();
    await tertahan;
    await rute.fulfill({ response: jawaban });
  });
  await tombolSimpan(page).click();
  await page.getByRole('button', { name: 'Hari sebelumnya' }).click();
  await page.getByRole('button', { name: 'Buang isian' }).click();
  await expect(page).toHaveURL(/tanggal=2025-04-09$/);
  await expect(porsi(page, 'Bawa', tempat.sate)).toHaveValue('');
  lepaskan();
  await expect(page.getByRole('status').filter({ hasText: 'Untung bersih Rp28.000.' })).toHaveCount(1);
  await expect(porsi(page, 'Bawa', tempat.sate)).toHaveValue('');
  await expect(lencana(page)).toHaveText('Belum dicatat');
});

test('menyimpan lewat tengah malam: layar tetap di hari yang diisi', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  const hari = hariIni();
  await page.clock.install({ time: new Date(`${hari}T23:57:00+07:00`) });
  await page.addInitScript((kode) => localStorage.setItem('pakkece.cabang', kode), tempat.cabang);
  await page.goto('/catat');
  await porsi(page, 'Bawa', tempat.sate).fill('40');
  await page.clock.setFixedTime(new Date(`${tambahHari(hari, 1)}T00:06:00+07:00`));
  await porsi(page, 'Sisa', tempat.sate).fill('10');
  await tombolSimpan(page).click();
  await expect(lencana(page)).toHaveText('Tersimpan');
  await expect(page.getByLabel('Pilih tanggal')).toHaveValue(hari);
  await expect(porsi(page, 'Sisa', tempat.sate)).toHaveValue('10');
  expect((await catatanDi(request, tempat.cabang, hari)).ringkasan.laku).toBe(30);
  // Menekan menu Catat Harian lagi membuka hari yang baru.
  await page.getByRole('link', { name: 'Catat Harian' }).click();
  await expect(page.getByLabel('Pilih tanggal')).toHaveValue(tambahHari(hari, 1));
  await expect(lencana(page)).toHaveText('Belum dicatat');
});

test('pengeluaran lain tanpa keterangan diminta dilengkapi', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-04-11');
  await isiContoh(page, tempat);
  await uang(page, 'Untuk apa').fill(' ');
  await tombolSimpan(page).click();
  await expect(page.getByText('Tulis untuk apa').first()).toBeVisible();
  await expect(uang(page, 'Untuk apa')).toBeFocused();
  expect(await jumlahHari(request, tempat.cabang)).toBe(0);
  await uang(page, 'Untuk apa').fill('Arang');
  await simpan(page, 'Rp28.000');
});

test('catatan yang diubah perangkat lain tidak tertimpa', async ({ page, request, browser }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-04-01');
  await isiContoh(page, tempat);
  await simpan(page, 'Rp28.000');

  const lain = await (await browser.newContext()).newPage();
  await buka(lain, tempat, '2025-04-01');
  await porsi(lain, 'Sisa', tempat.sate).fill('12');
  await simpan(lain, 'Rp26.000');
  await lain.context().close();

  await porsi(page, 'Sisa', tempat.sate).fill('15');
  await tombolSimpan(page).click();
  const bentrok = page.getByRole('dialog', { name: 'Catatan sudah berubah' });
  await expect(bentrok).toContainText('Catatan ini sudah diubah dari perangkat lain.');
  await bentrok.getByRole('button', { name: 'Batal' }).click();
  await expect(porsi(page, 'Sisa', tempat.sate)).toHaveValue('15');
  expect((await catatanDi(request, tempat.cabang, '2025-04-01')).ringkasan.untungBersih).toBe(26_000);

  await tombolSimpan(page).click();
  await bentrok.getByRole('button', { name: 'Muat isi terbaru' }).click();
  await expect(porsi(page, 'Sisa', tempat.sate)).toHaveValue('12');
  await porsi(page, 'Sisa', tempat.sate).fill('10');
  await simpan(page, 'Rp28.000');
});

test('sesi yang berakhir saat formulir terisi membuka halaman masuk, tidak tertahan penjaga isian', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-04-05');
  await isiContoh(page, tempat);
  await page.route('**/api/**', (rute) => rute.fulfill({ status: 401, json: { pesan: 'Sesi berakhir. Silakan login terlebih dahulu.' } }));
  await tombolSimpan(page).click();
  await expect(page).toHaveURL(/\/masuk$/);
  await expect(page.getByRole('alert').filter({ hasText: 'Sesi berakhir.' }).first()).toBeVisible();
});

test('server yang bermasalah juga menawarkan coba lagi', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-04-06');
  await isiContoh(page, tempat);
  await page.route('**/api/harian', (rute) => rute.fulfill({ status: 500, json: { pesan: 'Terjadi kesalahan pada server. Silakan coba lagi.' } }), { times: 1 });
  await tombolSimpan(page).click();
  await expect(page.locator('.sumbar').getByRole('alert')).toContainText('Terjadi kesalahan pada server.');
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(lencana(page)).toHaveText('Tersimpan');
});

test('menghapus catatan mengosongkan formulir', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-04-02');
  await isiContoh(page, tempat);
  await expect(page.getByRole('button', { name: 'Hapus', exact: true })).toHaveCount(0);
  await simpan(page, 'Rp28.000');
  await page.getByRole('button', { name: 'Hapus', exact: true }).click();
  const tanya = page.getByRole('dialog', { name: 'Hapus catatan hari ini?' });
  await expect(tanya).toContainText('Rabu, 2 April 2025');
  await tanya.getByRole('button', { name: 'Hapus' }).click();
  await expect(lencana(page)).toHaveText('Belum dicatat');
  await expect(porsi(page, 'Bawa', tempat.sate)).toHaveValue('');
  expect(await jumlahHari(request, tempat.cabang)).toBe(0);
});

test('mengganti cabang di tab lain tidak membelokkan simpanan tab ini', async ({ page, request, context }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-04-03');
  await isiContoh(page, tempat);
  const tabLain = await context.newPage();
  await tabLain.goto('/beranda');
  await tabLain.getByLabel('Pilih cabang').selectOption('ARP');
  await expect(tabLain.locator('.eyebrow')).toContainText('Cabang Arya Putra');
  await simpan(page, 'Rp28.000');
  expect((await catatanDi(request, tempat.cabang, '2025-04-03')).sudahDicatat).toBe(true);
  expect((await catatanDi(request, 'ARP', '2025-04-03')).sudahDicatat).toBe(false);
});

test('berpindah tanggal lewat tombol dan pemilih tanggal', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-01-01');
  await page.getByRole('button', { name: 'Hari sebelumnya' }).click();
  await expect(page.locator('.date-pick span')).toHaveText('Selasa, 31 Desember 2024');
  await page.getByRole('button', { name: 'Hari berikutnya' }).click();
  await expect(page.locator('.date-pick span')).toHaveText('Rabu, 1 Januari 2025');
  await page.getByLabel('Pilih tanggal').fill('2025-02-14');
  await expect(page.locator('.date-pick span')).toHaveText('Jumat, 14 Februari 2025');
  await page.goto('/catat?tanggal=2025-02-30');
  await expect(page.getByLabel('Pilih tanggal')).toHaveValue(hariIni());
});

test('daerah sentuh di formulir minimal 44 piksel dan tidak ada yang melebar keluar layar', async ({ page, request }, info) => {
  const tempat = await siapkan(request, info);
  await buka(page, tempat, '2025-04-04');
  await page.getByRole('button', { name: 'Tambah pengeluaran' }).click();
  const terlaluKecil = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.page button, .page input, .page summary')]
      .filter((el) => {
        el.scrollIntoView({ block: 'center' });
        const { width, height } = el.getBoundingClientRect();
        const susulan = getComputedStyle(el, '::after');
        const lebar = Math.max(width, parseFloat(susulan.width) || 0);
        const tinggi = Math.max(height, parseFloat(susulan.height) || 0);
        return lebar < 44 || tinggi < 44;
      })
      .map((el) => el.getAttribute('aria-label') ?? el.textContent ?? el.id));
  expect(terlaluKecil).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

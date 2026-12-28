import { defineConfig } from '@playwright/test';
import { ALAMAT, DATABASE_LAYAR, KEADAAN_MASUK, PORT } from './tests/e2e/pengaturan';

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/siapkan.ts',
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: ALAMAT,
    storageState: KEADAAN_MASUK,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    trace: 'retain-on-failure',
  },
  // Dua lebar yang sama dengan tangkapan layar acuan.
  projects: [
    { name: 'hp', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 860 } } },
  ],
  webServer: {
    command: `pnpm dev --port ${PORT} --strictPort`,
    url: ALAMAT,
    env: {
      DATABASE_URL: DATABASE_LAYAR,
      BETTER_AUTH_URL: ALAMAT,
      // Hanya untuk server tes di mesin ini, bukan rahasia.
      BETTER_AUTH_SECRET: 'rahasia-tes-layar-minimal-32-karakter',
    },
    reuseExistingServer: !process.env.CI,
    // Di CI, catatan server ikut tampil di log supaya kegagalan yang jarang muncul bisa ditelusuri.
    stdout: process.env.CI ? 'pipe' : 'ignore',
  },
});

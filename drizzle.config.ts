import { defineConfig } from 'drizzle-kit';

// Hanya untuk membuat berkas migrasi. Alamat database tidak diperlukan di sini.
export default defineConfig({
  dialect: 'postgresql',
  schema: './server/db/skema.ts',
  out: './drizzle',
});

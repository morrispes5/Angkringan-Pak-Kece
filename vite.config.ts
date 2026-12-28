import { fileURLToPath } from 'node:url';
import { getRequestListener } from '@hono/node-server';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * Menjalankan api/index.ts di dalam server Vite saat `pnpm dev`, jadi cukup satu perintah dan satu alamat.
 * Di Vercel berkas yang sama dijalankan sebagai fungsi, tanpa plugin ini.
 */
function apiLokal(): Plugin {
  return {
    name: 'api-lokal',
    apply: 'serve',
    configureServer(server) {
      // Vite hanya memberikan variabel VITE_* ke kode. API memerlukan isi .env.local yang lain lewat process.env.
      for (const [nama, nilai] of Object.entries(loadEnv(server.config.mode, server.config.root, ''))) {
        process.env[nama] ??= nilai;
      }
      server.middlewares.use((req, res, next) => {
        if (!/^\/api(\/|\?|$)/.test(req.url ?? '')) {
          next();
          return;
        }
        server
          .ssrLoadModule('/api/index.ts')
          .then((modul) => getRequestListener(modul.default.fetch)(req, res))
          .catch(next);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), apiLokal()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
});

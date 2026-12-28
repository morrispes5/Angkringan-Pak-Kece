// Pintu masuk satu fungsi Vercel. Semua alamat /api/* diarahkan ke sini oleh vercel.json.
import { attachDatabasePool } from '@vercel/functions';
import { buatApp } from '../server/app.js';
import { buatAutentikasi } from '../server/autentikasi.js';
import { buatDatabase, buatKolam } from '../server/db/koneksi.js';
import { PESAN_GALAT_SERVER } from '../server/galat.js';
import { bacaLingkungan } from '../server/lingkungan.js';

let app: ReturnType<typeof buatApp> | undefined;

function siapkan() {
  const env = bacaLingkungan(process.env);
  const kolam = buatKolam(env.DATABASE_URL);
  // Menutup sambungan yang menganggur sebelum Vercel membekukan fungsi. Tidak berpengaruh di luar Vercel.
  attachDatabasePool(kolam);
  const db = buatDatabase(kolam);
  return buatApp({
    db, autentikasi: buatAutentikasi(db, { alamat: env.BETTER_AUTH_URL, rahasia: env.BETTER_AUTH_SECRET }),
  });
}

export default {
  fetch(permintaan: Request): Response | Promise<Response> {
    try {
      app ??= siapkan();
    } catch (galat) {
      // Biasanya ada variabel lingkungan yang belum diisi. Namanya hanya muncul di log server.
      console.error(galat instanceof Error ? galat.message : galat);
      return Response.json({ pesan: PESAN_GALAT_SERVER }, { status: 500 });
    }
    return app.fetch(permintaan);
  },
};

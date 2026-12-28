// Mengisi database demo. Jalankan dengan `pnpm db:data-demo`, atau `pnpm db:data-demo --reset` untuk mengosongkannya dulu.
import { buatDatabase, buatKolam } from '../server/db/koneksi.js';
import { isiDataDemo } from './data-demo.js';
import { alamatDatabase, namaDatabase } from './lingkungan.js';

const alamat = alamatDatabase();
const kolam = buatKolam(alamat);
try {
  const hari = await isiDataDemo(buatDatabase(kolam), {
    izin: process.env.IZINKAN_DATA_DEMO,
    sandi: process.env.SANDI_AKUN_DEMO,
    reset: process.argv.includes('--reset'),
  });
  console.log(`Data demo terisi: ${hari} hari jualan di ${namaDatabase(alamat)}`);
} catch (galat) {
  console.error(galat instanceof Error ? galat.message : String(galat));
  process.exitCode = 1;
} finally {
  await kolam.end();
}

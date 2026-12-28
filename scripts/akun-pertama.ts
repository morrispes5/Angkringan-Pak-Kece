// Membuat akun pertama di database yang belum punya akun. Akun berikutnya dibuat lewat halaman Admin.
// Jalankan dengan `pnpm db:akun-pertama <username> "<nama lengkap>"`. Kata sandinya dari variabel SANDI_AKUN_PERTAMA.
import { buatDatabase, buatKolam } from '../server/db/koneksi.js';
import { tambahAdmin } from '../server/layanan/admin.js';
import { daftarAdmin } from '../server/repositori/admin.js';
import { skemaAdmin } from '../shared/kontrak/akun.js';
import { uraikanKesalahan } from '../shared/kontrak/dasar.js';
import { alamatDatabase, namaDatabase } from './lingkungan.js';

const alamat = alamatDatabase();
const kolam = buatKolam(alamat);
try {
  const [username, namaLengkap] = process.argv.slice(2);
  const isian = skemaAdmin.safeParse({ username, namaLengkap, password: process.env.SANDI_AKUN_PERTAMA });
  if (!isian.success) {
    const { pesan, kesalahan } = uraikanKesalahan(isian.error);
    throw new Error([pesan, ...Object.values(kesalahan ?? {})].join('\n'));
  }
  const db = buatDatabase(kolam);
  if ((await daftarAdmin(db)).length > 0) throw new Error('Ditolak. Database ini sudah punya akun.');
  const admin = await tambahAdmin(db, isian.data);
  console.log(`Akun @${admin.username} dibuat di ${namaDatabase(alamat)}`);
} catch (galat) {
  console.error(galat instanceof Error ? galat.message : String(galat));
  process.exitCode = 1;
} finally {
  await kolam.end();
}

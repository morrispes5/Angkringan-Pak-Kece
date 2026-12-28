// Driver integrasi bottom-up: menjalankan rumus dari lapisan terbawah ke atas dengan contoh PRD bagian 6.
// Jalankan dengan `pnpm driver:rumus`. Keluar dengan kode 1 bila ada angka yang meleset.
import {
  hitungMenu, jumlahMenu, ringkasanHari, statusKas, type IsiMenu, type Ringkasan,
} from '../shared/domain/hitung.js';

const SATE: IsiMenu = { bawa: 40, sisa: 10, hargaJual: 3000, hargaBeli: 2000 };
const NASI: IsiMenu = { bawa: 25, sisa: 5, hargaJual: 5000, hargaBeli: 3500 };
const UPAH = 25_000;
const ARANG = 7_000;

let meleset = 0;

function periksa(nama: string, hasil: number | string | null, harapan: number | string | null) {
  const cocok = hasil === harapan;
  if (!cocok) meleset += 1;
  const catatan = cocok ? 'cocok' : `MELESET, seharusnya ${tulis(harapan)}`;
  console.log(`  ${nama.padEnd(22)}${tulis(hasil).padStart(12)}   ${catatan}`);
}

function tulis(nilai: number | string | null): string {
  return typeof nilai === 'number' ? nilai.toLocaleString('id-ID') : String(nilai);
}

function hitungHari(menu: IsiMenu[]): Ringkasan {
  return ringkasanHari({
    ...jumlahMenu(menu), upah: UPAH, pengeluaranLain: ARANG, uangTunai: 120_000, uangQris: 68_000,
  });
}

console.log('\nLangkah 1. hitungMenu: satu menu');
const sate = hitungMenu(SATE);
periksa('Sate laku', sate.laku, 30);
periksa('Sate omzet', sate.omzet, 90_000);
periksa('Sate setoran', sate.setor, 60_000);
const nasi = hitungMenu(NASI);
periksa('Nasi laku', nasi.laku, 20);
periksa('Nasi omzet', nasi.omzet, 100_000);
periksa('Nasi setoran', nasi.setor, 70_000);

console.log('\nLangkah 2. jumlahMenu: semua menu dalam satu hari');
const jumlah = jumlahMenu([SATE, NASI]);
periksa('Omzet', jumlah.omzet, 190_000);
periksa('Setoran', jumlah.setor, 130_000);

console.log('\nLangkah 3. ringkasanHari: ditambah upah 25.000 dan arang 7.000');
const hari = hitungHari([SATE, NASI]);
periksa('Untung barang', hari.untungBarang, 60_000);
periksa('Pengeluaran', hari.pengeluaran, 32_000);
periksa('Untung bersih', hari.untungBersih, 28_000);

console.log('\nLangkah 4. statusKas: tunai 120.000 dan QRIS 68.000');
periksa('Selisih kas', hari.selisihKas, -2_000);
periksa('Status', statusKas(hari.selisihKas), 'KURANG');

console.log('\nLangkah 5. Koreksi: sisa sate dari 10 menjadi 12');
periksa('Untung bersih', hitungHari([{ ...SATE, sisa: 12 }, NASI]).untungBersih, 26_000);

console.log(meleset === 0 ? '\nSemua angka cocok dengan PRD bagian 6.\n' : `\n${meleset} angka meleset.\n`);
process.exitCode = meleset === 0 ? 0 : 1;

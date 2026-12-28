// Tanggal usaha selalu memakai jam Jakarta, karena server Vercel berjalan dalam UTC.
// Jakarta selalu UTC+7 dan tidak mengenal pergantian jam musiman, jadi cukup menambah tujuh jam.

const SELISIH_JAKARTA = 7 * 60 * 60 * 1000;

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

/** Setelah digeser, bagian UTC dari hasilnya sama dengan jam dinding di Jakarta. */
function keJakarta(jam: Date): Date {
  return new Date(jam.getTime() + SELISIH_JAKARTA);
}

/** Tanggal hari ini di Jakarta dalam bentuk YYYY-MM-DD. */
export function hariIni(jam: Date = new Date()): string {
  return keJakarta(jam).toISOString().slice(0, 10);
}

/** "2026-12-28" menjadi "Senin, 28 Desember 2026". */
export function tanggalHari(tanggal: string): string {
  const d = new Date(`${tanggal}T00:00:00Z`);
  return `${HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function salam(jam: Date = new Date()): string {
  const pukul = keJakarta(jam).getUTCHours();
  if (pukul < 11) return 'Selamat pagi';
  if (pukul < 15) return 'Selamat siang';
  if (pukul < 18) return 'Selamat sore';
  return 'Selamat malam';
}

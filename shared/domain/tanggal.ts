// Tanggal usaha selalu memakai jam Jakarta, karena server Vercel berjalan dalam UTC.
// Tanggal disimpan sebagai teks YYYY-MM-DD. Bentuk ini bisa langsung dibandingkan dengan < dan >.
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

function keTanggal(tanggal: string): Date {
  return new Date(`${tanggal}T00:00:00Z`);
}

function keTeks(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Tanggal hari ini di Jakarta dalam bentuk YYYY-MM-DD. */
export function hariIni(jam: Date = new Date()): string {
  return keTeks(keJakarta(jam));
}

/** Benar bila tanggalnya ada di kalender dan tahunnya 2000 sampai 2100. Nomor transaksi hanya memuat dua angka tahun. */
export function tanggalSah(teks: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(teks) || teks < '2000-01-01' || teks > '2100-12-31') return false;
  const d = keTanggal(teks);
  return !Number.isNaN(d.getTime()) && keTeks(d) === teks;
}

export function tambahHari(tanggal: string, jumlah: number): string {
  const d = keTanggal(tanggal);
  d.setUTCDate(d.getUTCDate() + jumlah);
  return keTeks(d);
}

/** Senin pada minggu yang memuat tanggal itu. */
export function awalMinggu(tanggal: string): string {
  return tambahHari(tanggal, -((keTanggal(tanggal).getUTCDay() + 6) % 7));
}

export function awalBulan(tanggal: string): string {
  return `${tanggal.slice(0, 7)}-01`;
}

export function akhirBulan(tanggal: string): string {
  const d = keTanggal(tanggal);
  return keTeks(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
}

export function awalTahun(tanggal: string): string {
  return `${tanggal.slice(0, 4)}-01-01`;
}

export function akhirTahun(tanggal: string): string {
  return `${tanggal.slice(0, 4)}-12-31`;
}

/** "Senin", "Selasa", dan seterusnya. */
export function namaHari(tanggal: string): string {
  return HARI[keTanggal(tanggal).getUTCDay()] ?? '';
}

export function namaBulan(tanggal: string): string {
  return BULAN[keTanggal(tanggal).getUTCMonth()] ?? '';
}

/** "2026-12-28" menjadi "Senin, 28 Desember 2026". */
export function tanggalHari(tanggal: string): string {
  return `${namaHari(tanggal)}, ${Number(tanggal.slice(8))} ${namaBulan(tanggal)} ${tanggal.slice(0, 4)}`;
}

/** "2026-12-28" menjadi "28 Desember 2026". */
export function tanggalPanjang(tanggal: string): string {
  return tanggalHari(tanggal).replace(/^\S+ /, '');
}

/** Waktu di Jakarta, misalnya "28 Desember 2026 pukul 14.05 WIB". */
export function waktuJakarta(jam: Date): string {
  return `${tanggalPanjang(hariIni(jam))} pukul ${keJakarta(jam).toISOString().slice(11, 16).replace(':', '.')} WIB`;
}

export function salam(jam: Date = new Date()): string {
  const pukul = keJakarta(jam).getUTCHours();
  if (pukul < 11) return 'Selamat pagi';
  if (pukul < 15) return 'Selamat siang';
  if (pukul < 18) return 'Selamat sore';
  return 'Selamat malam';
}
